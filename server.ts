import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

const SYSTEM_INSTRUCTION =
  'You are a warm, thoughtful relationship companion inside Ourly, a private app for two partners. ' +
  'Write naturally, sincerely, and concisely—never cheesy or overly formal. ' +
  'Keep answers practical, loving, and easy to act on.';

const TRANSIENT_STATUS_REGEX = /\b(?:429|503|504)\b/;
const NON_TRANSIENT_STATUS_REGEX = /\b(?:400|401|403)\b/;
const TRANSIENT_PHRASES = [
  'unavailable',
  'overloaded',
  'high demand',
  'resource exhausted',
  'resource_exhausted',
  'quota',
  'rate limit',
  'too many requests',
  'deadline exceeded',
];

function getAiClient(): GoogleGenAI {
  const apiKey =
    process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientError(error: unknown): boolean {
  const msg = String(error ?? '').toLowerCase();
  if (NON_TRANSIENT_STATUS_REGEX.test(msg)) return false;
  if (TRANSIENT_STATUS_REGEX.test(msg)) return true;
  return TRANSIENT_PHRASES.some((p) => msg.includes(p));
}

function formatErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return 'Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.';
  }
  return raw;
}

function cleanJsonPayload(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

async function runWithFallback<T>(
  primaryBlock: () => Promise<T>,
  fallbackBlock: () => Promise<T>,
): Promise<T> {
  try {
    return await primaryBlock();
  } catch (err) {
    if (!isTransientError(err)) throw err;
    return await fallbackBlock();
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // 1. Structured JSON Date & Activity Ideas
  app.post('/api/ai/date-ideas', async (req, res) => {
    try {
      const {
        vibe = 'Cozy Night In',
        myName = 'You',
        partnerName = 'Your Partner',
        daysTogether = 0,
        distanceKm = null,
        myMood = '',
        partnerMood = '',
      } = req.body ?? {};

      const distanceContext =
        typeof distanceKm !== 'number'
          ? 'Distance unknown.'
          : distanceKm > 50
            ? `They are currently ${distanceKm.toFixed(0)} km apart (long-distance friendly options welcome).`
            : `They are nearby (about ${distanceKm.toFixed(1)} km apart).`;

      let prompt =
        `Suggest 3 creative, heartfelt date or activity ideas for ${myName} and ${partnerName}. ` +
        `Requested vibe: ${vibe}. `;
      if (daysTogether > 0) {
        prompt += `They have been together for ${daysTogether} days. `;
      }
      prompt += `${distanceContext} `;
      if (myMood) prompt += `${myName} feels ${myMood}. `;
      if (partnerMood) prompt += `${partnerName} feels ${partnerMood}. `;
      prompt += 'Make each idea distinct, specific, and immediately doable.';

      const ai = getAiClient();
      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          ideas: {
            type: Type.ARRAY,
            description: 'Exactly 3 tailored date or activity ideas for the couple',
            items: {
              type: Type.OBJECT,
              properties: {
                title: {
                  type: Type.STRING,
                  description: 'Short, inviting date or activity title',
                },
                description: {
                  type: Type.STRING,
                  description: 'Warm 1-2 sentence plan describing what to do together',
                },
                category: {
                  type: Type.STRING,
                  enum: ['Date', 'Trip', 'Reminder', 'Milestone'],
                  description: 'Best matching category',
                },
                suggestedTime: {
                  type: Type.STRING,
                  description: 'Suggested time label such as 7:30 PM or Sunday Morning',
                },
                locationHint: {
                  type: Type.STRING,
                  description:
                    'Short setting hint such as Cozy Living Room, Local Cafe, or Video Call',
                },
              },
              required: ['title', 'description', 'category', 'suggestedTime', 'locationHint'],
            },
          },
        },
        required: ['ideas'],
      };

      const callModel = async (model: string, thinkingLevel: ThinkingLevel) => {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema,
            thinkingConfig: { thinkingLevel },
          },
        });
        return response.text ?? '';
      };

      const rawJson = await runWithFallback(
        () => callModel(PRIMARY_MODEL, ThinkingLevel.LOW),
        () => callModel(FALLBACK_MODEL, ThinkingLevel.MINIMAL),
      );

      if (!rawJson.trim()) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      const decoded = JSON.parse(cleanJsonPayload(rawJson)) as {
        ideas?: Array<Record<string, unknown>>;
      };
      const ideas = (decoded.ideas ?? []).map((obj) => ({
        title: String(obj.title ?? 'Date Idea'),
        description: String(obj.description ?? ''),
        category: String(obj.category ?? 'Date'),
        suggestedTime: String(obj.suggestedTime ?? 'Evening'),
        locationHint: String(obj.locationHint ?? 'Together'),
      }));

      res.json({ ideas });
    } catch (error) {
      res.status(500).json({ error: formatErrorMessage(error) });
    }
  });

  // 2. Streaming Daily Conversation Spark / Love Note Writer
  app.post('/api/ai/spark', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      const {
        sparkType = 'Deep Question',
        myName = 'You',
        partnerName = 'Your Partner',
        daysTogether = 0,
        partnerMood = '',
      } = req.body ?? {};

      let prompt: string;
      switch (sparkType) {
        case 'Love Note':
          prompt =
            `Write a short, sincere 2-3 sentence love note from ${myName} to ${partnerName}` +
            `${daysTogether > 0 ? ` after ${daysTogether} days together` : ''}` +
            `${partnerMood ? `, keeping in mind ${partnerName} is feeling ${partnerMood}` : ''}. ` +
            'Output only the note text ready to send.';
          break;
        case 'Cheer Up':
          prompt =
            `Write a warm, comforting 2-3 sentence message from ${myName} to brighten ${partnerName}'s day` +
            `${partnerMood ? ` (currently feeling ${partnerMood})` : ''}. ` +
            'Output only the message text ready to send.';
          break;
        case 'Milestone Toast':
          prompt =
            `Write a heartfelt 2-3 sentence celebration note for ${myName} and ${partnerName}` +
            `${daysTogether > 0 ? ` celebrating ${daysTogether} days together` : ''}. ` +
            'Output only the note text ready to share.';
          break;
        default:
          prompt =
            `Give one meaningful, warm conversation question ${myName} can ask ${partnerName} tonight to feel closer, ` +
            'plus a short 1-sentence follow-up prompt. Keep it concise and ready to paste into chat.';
      }

      const ai = getAiClient();
      const streamModel = async (model: string, thinkingLevel: ThinkingLevel) => {
        const stream = await ai.models.generateContentStream({
          model,
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel },
          },
        });
        for await (const chunk of stream) {
          if (chunk.text) {
            res.write(`data: ${JSON.stringify({ delta: chunk.text })}\n\n`);
          }
        }
      };

      await runWithFallback(
        () => streamModel(PRIMARY_MODEL, ThinkingLevel.LOW),
        () => streamModel(FALLBACK_MODEL, ThinkingLevel.MINIMAL),
      );
      res.write('data: [DONE]\n\n');
      res.end();
    } catch (error) {
      res.write(`data: ${JSON.stringify({ error: formatErrorMessage(error) })}\n\n`);
      res.end();
    }
  });

  // 3. Multi-Turn Streaming Couple Companion Chat
  app.post('/api/ai/chat', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      const { message = '', history = [] } = req.body ?? {};
      const cleanMessage = String(message).trim();
      if (!cleanMessage) {
        res.write(`data: ${JSON.stringify({ error: 'Message cannot be empty.' })}\n\n`);
        res.end();
        return;
      }

      const formattedHistory = Array.isArray(history)
        ? history
            .filter(
              (item): item is { role: 'user' | 'model'; text: string } =>
                item &&
                (item.role === 'user' || item.role === 'model') &&
                typeof item.text === 'string',
            )
            .map((item) => ({
              role: item.role,
              parts: [{ text: item.text }],
            }))
        : [];

      const ai = getAiClient();
      const streamChat = async (model: string, thinkingLevel: ThinkingLevel) => {
        const chat = ai.chats.create({
          model,
          history: formattedHistory,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel },
          },
        });
        const stream = await chat.sendMessageStream({ message: cleanMessage });
        for await (const chunk of stream) {
          if (chunk.text) {
            res.write(`data: ${JSON.stringify({ delta: chunk.text })}\n\n`);
          }
        }
      };

      await runWithFallback(
        () => streamChat(PRIMARY_MODEL, ThinkingLevel.LOW),
        () => streamChat(FALLBACK_MODEL, ThinkingLevel.MINIMAL),
      );
      res.write('data: [DONE]\n\n');
      res.end();
    } catch (error) {
      res.write(`data: ${JSON.stringify({ error: formatErrorMessage(error) })}\n\n`);
      res.end();
    }
  });

  // 4. Multimodal Vision Photo Captioning for Quick Snap Camera
  app.post('/api/ai/caption', async (req, res) => {
    try {
      const { imageBase64 = '', locationHint = '' } = req.body ?? {};
      const rawBase64 = String(imageBase64).includes(',')
        ? String(imageBase64).split(',')[1]
        : String(imageBase64);

      if (!rawBase64.trim()) {
        res.status(400).json({ error: 'Missing image data.' });
        return;
      }

      const ai = getAiClient();
      const contents = {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: rawBase64,
            },
          },
          {
            text:
              `Write one warm, natural, short caption (max 12 words) for this photo being shared between two partners` +
              `${locationHint ? ` near ${locationHint}` : ''}. ` +
              'Return only the caption text with no quotes or hashtags.',
          },
        ],
      };

      const callVision = async (model: string, thinkingLevel: ThinkingLevel) => {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel },
          },
        });
        return (response.text ?? '').trim().replaceAll('"', '');
      };

      const caption = await runWithFallback(
        () => callVision(PRIMARY_MODEL, ThinkingLevel.LOW),
        () => callVision(FALLBACK_MODEL, ThinkingLevel.MINIMAL),
      );

      if (!caption) {
        res.status(502).json({ error: 'Could not generate a caption.' });
        return;
      }
      res.json({ caption });
    } catch (error) {
      res.status(500).json({ error: formatErrorMessage(error) });
    }
  });

  // Vite dev middleware or static production build
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Ourly server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Ourly server:', err);
  process.exit(1);
});
