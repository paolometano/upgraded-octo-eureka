import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import type { AiCompanionMessage, AiDateIdea } from '../models/ourlyModels';

interface ConversationTurn {
  role: 'user' | 'model';
  text: string;
}

export interface OurlyAiState {
  dateIdeasLoading: boolean;
  dateIdeas: AiDateIdea[];
  dateIdeasError: string | null;

  sparkLoading: boolean;
  sparkText: string;
  sparkStreaming: boolean;
  sparkError: string | null;

  chatMessages: AiCompanionMessage[];
  chatStreamingText: string | null;
  chatLoading: boolean;
  chatError: string | null;

  captionLoading: boolean;
  captionText: string | null;
  captionError: string | null;
}

interface OurlyAiContextValue {
  state: OurlyAiState;
  generateDateIdeas: (params: {
    vibe: string;
    myName: string;
    partnerName: string;
    daysTogether: number;
    distanceKm: number | null;
    myMood: string;
    partnerMood: string;
  }) => Promise<void>;
  generateSpark: (params: {
    sparkType: string;
    myName: string;
    partnerName: string;
    daysTogether: number;
    partnerMood: string;
  }) => Promise<void>;
  sendCompanionPrompt: (params: {
    userText: string;
    coupleContext: string;
  }) => Promise<void>;
  clearCompanionChat: () => void;
  suggestPhotoCaption: (params: {
    imageBase64: string;
    locationHint?: string;
  }) => Promise<string | null>;
  resetCaptionState: () => void;
}

const initialState: OurlyAiState = {
  dateIdeasLoading: false,
  dateIdeas: [],
  dateIdeasError: null,
  sparkLoading: false,
  sparkText: '',
  sparkStreaming: false,
  sparkError: null,
  chatMessages: [],
  chatStreamingText: null,
  chatLoading: false,
  chatError: null,
  captionLoading: false,
  captionText: null,
  captionError: null,
};

const OurlyAiContext = createContext<OurlyAiContextValue | null>(null);

async function consumeSseStream(
  response: Response,
  onDelta: (delta: string) => void,
): Promise<string> {
  if (!response.body) {
    throw new Error('Streaming response body unavailable.');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';

    for (const rawEvent of events) {
      const line = rawEvent
        .split('\n')
        .find((l) => l.startsWith('data: '));
      if (!line) continue;
      const payloadStr = line.slice(6).trim();
      if (payloadStr === '[DONE]') continue;
      const parsed = JSON.parse(payloadStr) as { delta?: string; error?: string };
      if (parsed.error) {
        throw new Error(parsed.error);
      }
      if (parsed.delta) {
        fullText += parsed.delta;
        onDelta(fullText);
      }
    }
  }
  return fullText;
}

export const OurlyAiProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<OurlyAiState>(initialState);
  const historyRef = useRef<ConversationTurn[]>([]);

  const generateDateIdeas = useCallback(
    async (params: {
      vibe: string;
      myName: string;
      partnerName: string;
      daysTogether: number;
      distanceKm: number | null;
      myMood: string;
      partnerMood: string;
    }) => {
      setState((prev) => ({
        ...prev,
        dateIdeasLoading: true,
        dateIdeasError: null,
      }));
      try {
        const res = await fetch('/api/ai/date-ideas', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = (await res.json()) as { ideas?: AiDateIdea[]; error?: string };
        if (!res.ok) {
          throw new Error(data.error || 'Could not generate date ideas.');
        }
        const ideas = data.ideas ?? [];
        if (ideas.length === 0) {
          throw new Error('No date ideas were returned. Please try again.');
        }
        setState((prev) => ({
          ...prev,
          dateIdeasLoading: false,
          dateIdeas: ideas,
          dateIdeasError: null,
        }));
      } catch (e) {
        setState((prev) => ({
          ...prev,
          dateIdeasLoading: false,
          dateIdeasError: e instanceof Error ? e.message : String(e),
        }));
      }
    },
    [],
  );

  const generateSpark = useCallback(
    async (params: {
      sparkType: string;
      myName: string;
      partnerName: string;
      daysTogether: number;
      partnerMood: string;
    }) => {
      setState((prev) => ({
        ...prev,
        sparkLoading: true,
        sparkStreaming: false,
        sparkText: '',
        sparkError: null,
      }));
      try {
        const res = await fetch('/api/ai/spark', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(err.error || 'Could not generate spark.');
        }
        const full = await consumeSseStream(res, (accumulated) => {
          setState((prev) => ({
            ...prev,
            sparkLoading: false,
            sparkStreaming: true,
            sparkText: accumulated,
          }));
        });
        const cleaned = full.trim();
        if (!cleaned) {
          throw new Error('Gemini returned an empty response.');
        }
        setState((prev) => ({
          ...prev,
          sparkLoading: false,
          sparkStreaming: false,
          sparkText: cleaned,
        }));
      } catch (e) {
        setState((prev) => ({
          ...prev,
          sparkLoading: false,
          sparkStreaming: false,
          sparkError: e instanceof Error ? e.message : String(e),
        }));
      }
    },
    [],
  );

  const sendCompanionPrompt = useCallback(
    async (params: { userText: string; coupleContext: string }) => {
      const trimmed = params.userText.trim();
      if (!trimmed) return;

      const userMsg: AiCompanionMessage = {
        id: `u_${Date.now()}`,
        isUser: true,
        text: trimmed,
      };
      setState((prev) => ({
        ...prev,
        chatMessages: [...prev.chatMessages, userMsg],
        chatLoading: true,
        chatStreamingText: null,
        chatError: null,
      }));

      const contextualPrompt =
        historyRef.current.length === 0 && params.coupleContext
          ? `Context about this couple: ${params.coupleContext}\n\nQuestion: ${trimmed}`
          : trimmed;

      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: contextualPrompt,
            history: historyRef.current,
          }),
        });
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(err.error || 'Could not reach AI Companion.');
        }
        const reply = await consumeSseStream(res, (accumulated) => {
          setState((prev) => ({
            ...prev,
            chatStreamingText: accumulated,
          }));
        });
        const cleaned = reply.trim();
        if (!cleaned) {
          throw new Error('Gemini returned an empty reply. Please try again.');
        }
        historyRef.current = [
          ...historyRef.current,
          { role: 'user', text: contextualPrompt },
          { role: 'model', text: cleaned },
        ];
        setState((prev) => ({
          ...prev,
          chatLoading: false,
          chatStreamingText: null,
          chatMessages: [
            ...prev.chatMessages,
            {
              id: `m_${Date.now()}`,
              isUser: false,
              text: cleaned,
            },
          ],
        }));
      } catch (e) {
        setState((prev) => ({
          ...prev,
          chatLoading: false,
          chatStreamingText: null,
          chatError: e instanceof Error ? e.message : String(e),
        }));
      }
    },
    [],
  );

  const clearCompanionChat = useCallback(() => {
    historyRef.current = [];
    setState((prev) => ({
      ...prev,
      chatMessages: [],
      chatStreamingText: null,
      chatError: null,
      chatLoading: false,
    }));
  }, []);

  const suggestPhotoCaption = useCallback(
    async (params: { imageBase64: string; locationHint?: string }) => {
      setState((prev) => ({
        ...prev,
        captionLoading: true,
        captionText: null,
        captionError: null,
      }));
      try {
        const res = await fetch('/api/ai/caption', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = (await res.json()) as { caption?: string; error?: string };
        if (!res.ok) {
          throw new Error(data.error || 'Could not generate a caption.');
        }
        const caption = (data.caption ?? '').trim();
        if (!caption) {
          throw new Error('Could not generate a caption.');
        }
        setState((prev) => ({
          ...prev,
          captionLoading: false,
          captionText: caption,
        }));
        return caption;
      } catch (e) {
        setState((prev) => ({
          ...prev,
          captionLoading: false,
          captionError: e instanceof Error ? e.message : String(e),
        }));
        return null;
      }
    },
    [],
  );

  const resetCaptionState = useCallback(() => {
    setState((prev) => ({
      ...prev,
      captionLoading: false,
      captionText: null,
      captionError: null,
    }));
  }, []);

  return (
    <OurlyAiContext.Provider
      value={{
        state,
        generateDateIdeas,
        generateSpark,
        sendCompanionPrompt,
        clearCompanionChat,
        suggestPhotoCaption,
        resetCaptionState,
      }}
    >
      {children}
    </OurlyAiContext.Provider>
  );
};

export function useOurlyAi(): OurlyAiContextValue {
  const ctx = useContext(OurlyAiContext);
  if (!ctx) throw new Error('useOurlyAi must be used inside OurlyAiProvider');
  return ctx;
}
