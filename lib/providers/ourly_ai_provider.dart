import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';
import 'package:firebase_ai/firebase_ai.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

const _primaryModelName = 'gemini-4-hydrogen';
const _fallbackModelName = 'gemini-3.5-flash-lite';
const _primaryTimeout = Duration(seconds: 25);
const _fallbackTimeout = Duration(seconds: 35);

final _transientStatusRegex = RegExp(r'\b(?:429|503|504)\b');
final _nonTransientStatusRegex = RegExp(r'\b(?:400|401|403)\b');
const _transientPhrases = [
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

class AiDateIdea {
  const AiDateIdea({
    required this.title,
    required this.description,
    required this.category,
    required this.suggestedTime,
    required this.locationHint,
  });

  final String title;
  final String description;
  final String category;
  final String suggestedTime;
  final String locationHint;
}

class AiCompanionMessage {
  const AiCompanionMessage({
    required this.id,
    required this.isUser,
    required this.text,
  });

  final String id;
  final bool isUser;
  final String text;
}

class OurlyAiState {
  const OurlyAiState({
    this.dateIdeasLoading = false,
    this.dateIdeas = const [],
    this.dateIdeasError,
    this.sparkLoading = false,
    this.sparkText = '',
    this.sparkStreaming = false,
    this.sparkError,
    this.chatMessages = const [],
    this.chatStreamingText,
    this.chatLoading = false,
    this.chatError,
    this.captionLoading = false,
    this.captionText,
    this.captionError,
  });

  final bool dateIdeasLoading;
  final List<AiDateIdea> dateIdeas;
  final String? dateIdeasError;

  final bool sparkLoading;
  final String sparkText;
  final bool sparkStreaming;
  final String? sparkError;

  final List<AiCompanionMessage> chatMessages;
  final String? chatStreamingText;
  final bool chatLoading;
  final String? chatError;

  final bool captionLoading;
  final String? captionText;
  final String? captionError;

  OurlyAiState copyWith({
    bool? dateIdeasLoading,
    List<AiDateIdea>? dateIdeas,
    String? dateIdeasError,
    bool clearDateIdeasError = false,
    bool? sparkLoading,
    String? sparkText,
    bool? sparkStreaming,
    String? sparkError,
    bool clearSparkError = false,
    List<AiCompanionMessage>? chatMessages,
    String? chatStreamingText,
    bool clearChatStreaming = false,
    bool? chatLoading,
    String? chatError,
    bool clearChatError = false,
    bool? captionLoading,
    String? captionText,
    bool clearCaptionText = false,
    String? captionError,
    bool clearCaptionError = false,
  }) {
    return OurlyAiState(
      dateIdeasLoading: dateIdeasLoading ?? this.dateIdeasLoading,
      dateIdeas: dateIdeas ?? this.dateIdeas,
      dateIdeasError:
          clearDateIdeasError ? null : (dateIdeasError ?? this.dateIdeasError),
      sparkLoading: sparkLoading ?? this.sparkLoading,
      sparkText: sparkText ?? this.sparkText,
      sparkStreaming: sparkStreaming ?? this.sparkStreaming,
      sparkError: clearSparkError ? null : (sparkError ?? this.sparkError),
      chatMessages: chatMessages ?? this.chatMessages,
      chatStreamingText: clearChatStreaming
          ? null
          : (chatStreamingText ?? this.chatStreamingText),
      chatLoading: chatLoading ?? this.chatLoading,
      chatError: clearChatError ? null : (chatError ?? this.chatError),
      captionLoading: captionLoading ?? this.captionLoading,
      captionText: clearCaptionText ? null : (captionText ?? this.captionText),
      captionError:
          clearCaptionError ? null : (captionError ?? this.captionError),
    );
  }
}

class OurlyAiNotifier extends Notifier<OurlyAiState> {
  final List<Content> _conversationHistory = [];

  static final Content _systemInstruction = Content.system(
    'You are a warm, thoughtful relationship companion inside Ourly, a private app for two partners. '
    'Write naturally, sincerely, and concisely—never cheesy or overly formal. '
    'Keep answers practical, loving, and easy to act on.',
  );

  static final Schema _dateIdeasSchema = Schema.object(
    properties: {
      'ideas': Schema.array(
        items: Schema.object(
          properties: {
            'title': Schema.string(
              description: 'Short, inviting date or activity title',
            ),
            'description': Schema.string(
              description: 'Warm 1-2 sentence plan describing what to do together',
            ),
            'category': Schema.enumString(
              enumValues: const ['Date', 'Trip', 'Reminder', 'Milestone'],
              description: 'Best matching category',
            ),
            'suggestedTime': Schema.string(
              description: 'Suggested time label such as 7:30 PM or Sunday Morning',
            ),
            'locationHint': Schema.string(
              description:
                  'Short setting hint such as Cozy Living Room, Local Cafe, or Video Call',
            ),
          },
        ),
        description: 'Exactly 3 tailored date or activity ideas for the couple',
      ),
    },
  );

  GenerativeModel _textModel(String model, ThinkingLevel level) {
    return FirebaseAI.googleAI().generativeModel(
      model: model,
      systemInstruction: _systemInstruction,
      generationConfig: GenerationConfig(
        thinkingConfig: ThinkingConfig.withThinkingLevel(level),
      ),
    );
  }

  GenerativeModel _dateIdeasModel(String model, ThinkingLevel level) {
    return FirebaseAI.googleAI().generativeModel(
      model: model,
      systemInstruction: _systemInstruction,
      generationConfig: GenerationConfig(
        responseMimeType: 'application/json',
        responseSchema: _dateIdeasSchema,
        maxOutputTokens: 4096,
        thinkingConfig: ThinkingConfig.withThinkingLevel(level),
      ),
    );
  }

  @override
  OurlyAiState build() => const OurlyAiState();

  bool _isTransientError(Object error) {
    if (error is TimeoutException) return true;
    final msg = error.toString().toLowerCase();
    if (msg.contains('app check') || _nonTransientStatusRegex.hasMatch(msg)) {
      return false;
    }
    if (_transientStatusRegex.hasMatch(msg)) return true;
    return _transientPhrases.any(msg.contains);
  }

  Future<T> _runWithFallback<T>({
    required GenerativeModel Function() primaryBuilder,
    required GenerativeModel Function() fallbackBuilder,
    required Future<T> Function(GenerativeModel model) block,
  }) async {
    try {
      return await block(primaryBuilder()).timeout(_primaryTimeout);
    } catch (e) {
      if (!_isTransientError(e)) rethrow;
    }
    return await block(fallbackBuilder()).timeout(_fallbackTimeout);
  }

  // 1. Structured JSON Date & Activity Ideas
  Future<void> generateDateIdeas({
    required String vibe,
    required String myName,
    required String partnerName,
    required int daysTogether,
    double? distanceKm,
    required String myMood,
    required String partnerMood,
  }) async {
    state = state.copyWith(
      dateIdeasLoading: true,
      clearDateIdeasError: true,
    );

    final distanceContext = distanceKm == null
        ? 'Distance unknown.'
        : distanceKm > 50.0
            ? 'They are currently ${distanceKm.toStringAsFixed(0)} km apart (long-distance friendly options welcome).'
            : 'They are nearby (about ${distanceKm.toStringAsFixed(1)} km apart).';

    final prompt = StringBuffer()
      ..write(
          'Suggest 3 creative, heartfelt date or activity ideas for $myName and $partnerName. ')
      ..write('Requested vibe: $vibe. ');
    if (daysTogether > 0) {
      prompt.write('They have been together for $daysTogether days. ');
    }
    prompt.write('$distanceContext ');
    if (myMood.isNotEmpty) prompt.write('$myName feels $myMood. ');
    if (partnerMood.isNotEmpty) prompt.write('$partnerName feels $partnerMood. ');
    prompt.write('Make each idea distinct, specific, and immediately doable.');

    try {
      final rawJson = await _runWithFallback<String>(
        primaryBuilder: () =>
            _dateIdeasModel(_primaryModelName, ThinkingLevel.low),
        fallbackBuilder: () =>
            _dateIdeasModel(_fallbackModelName, ThinkingLevel.minimal),
        block: (model) async {
          final buffer = StringBuffer();
          await for (final chunk
              in model.generateContentStream([Content.text(prompt.toString())])) {
            if (chunk.text != null) buffer.write(chunk.text);
          }
          return buffer.toString();
        },
      );

      if (rawJson.trim().isEmpty) {
        state = state.copyWith(
          dateIdeasLoading: false,
          dateIdeasError: 'Gemini returned an empty response. Please try again.',
        );
        return;
      }

      final decoded = jsonDecode(rawJson) as Map<String, dynamic>;
      final rawList = (decoded['ideas'] as List?) ?? const [];
      final parsed = rawList.whereType<Map<String, dynamic>>().map((obj) {
        return AiDateIdea(
          title: (obj['title'] as String?) ?? 'Date Idea',
          description: (obj['description'] as String?) ?? '',
          category: (obj['category'] as String?) ?? 'Date',
          suggestedTime: (obj['suggestedTime'] as String?) ?? 'Evening',
          locationHint: (obj['locationHint'] as String?) ?? 'Together',
        );
      }).toList(growable: false);

      if (parsed.isEmpty) {
        state = state.copyWith(
          dateIdeasLoading: false,
          dateIdeasError: 'No date ideas were returned. Please try again.',
        );
      } else {
        state = state.copyWith(
          dateIdeasLoading: false,
          dateIdeas: parsed,
          clearDateIdeasError: true,
        );
      }
    } on TimeoutException {
      state = state.copyWith(
        dateIdeasLoading: false,
        dateIdeasError: 'Request timed out. Please try again.',
      );
    } catch (e) {
      state = state.copyWith(
        dateIdeasLoading: false,
        dateIdeasError: e.toString(),
      );
    }
  }

  // 2. Streaming Daily Conversation Spark / Love Note Writer
  Future<void> generateSpark({
    required String sparkType,
    required String myName,
    required String partnerName,
    required int daysTogether,
    required String partnerMood,
  }) async {
    state = state.copyWith(
      sparkLoading: true,
      sparkStreaming: false,
      sparkText: '',
      clearSparkError: true,
    );

    final String prompt;
    switch (sparkType) {
      case 'Love Note':
        prompt = 'Write a short, sincere 2-3 sentence love note from $myName to $partnerName'
            '${daysTogether > 0 ? ' after $daysTogether days together' : ''}'
            '${partnerMood.isNotEmpty ? ', keeping in mind $partnerName is feeling $partnerMood' : ''}. '
            'Output only the note text ready to send.';
        break;
      case 'Cheer Up':
        prompt = 'Write a warm, comforting 2-3 sentence message from $myName to brighten $partnerName\'s day'
            '${partnerMood.isNotEmpty ? ' (currently feeling $partnerMood)' : ''}. '
            'Output only the message text ready to send.';
        break;
      case 'Milestone Toast':
        prompt = 'Write a heartfelt 2-3 sentence celebration note for $myName and $partnerName'
            '${daysTogether > 0 ? ' celebrating $daysTogether days together' : ''}. '
            'Output only the note text ready to share.';
        break;
      default:
        prompt =
            'Give one meaningful, warm conversation question $myName can ask $partnerName tonight to feel closer, '
            'plus a short 1-sentence follow-up prompt. Keep it concise and ready to paste into chat.';
    }

    try {
      final fullText = await _runWithFallback<String>(
        primaryBuilder: () => _textModel(_primaryModelName, ThinkingLevel.low),
        fallbackBuilder: () =>
            _textModel(_fallbackModelName, ThinkingLevel.minimal),
        block: (model) async {
          final buffer = StringBuffer();
          await for (final chunk
              in model.generateContentStream([Content.text(prompt)])) {
            final delta = chunk.text;
            if (delta != null && delta.isNotEmpty) {
              buffer.write(delta);
              state = state.copyWith(
                sparkLoading: false,
                sparkStreaming: true,
                sparkText: buffer.toString(),
              );
            }
          }
          return buffer.toString();
        },
      );

      if (fullText.trim().isNotEmpty) {
        state = state.copyWith(
          sparkLoading: false,
          sparkStreaming: false,
          sparkText: fullText.trim(),
        );
      } else {
        state = state.copyWith(
          sparkLoading: false,
          sparkStreaming: false,
          sparkError: 'Gemini returned an empty response.',
        );
      }
    } on TimeoutException {
      state = state.copyWith(
        sparkLoading: false,
        sparkStreaming: false,
        sparkError: 'Generation timed out. Please try again.',
      );
    } catch (e) {
      state = state.copyWith(
        sparkLoading: false,
        sparkStreaming: false,
        sparkError: e.toString(),
      );
    }
  }

  // 3. Multi-Turn Streaming Couple Companion Chat
  Future<void> sendCompanionPrompt({
    required String userText,
    required String coupleContext,
  }) async {
    final trimmed = userText.trim();
    if (trimmed.isEmpty || state.chatLoading) return;

    final userMsg = AiCompanionMessage(
      id: 'u_${DateTime.now().millisecondsSinceEpoch}',
      isUser: true,
      text: trimmed,
    );
    state = state.copyWith(
      chatMessages: [...state.chatMessages, userMsg],
      chatLoading: true,
      clearChatStreaming: true,
      clearChatError: true,
    );

    final contextualPrompt =
        (_conversationHistory.isEmpty && coupleContext.isNotEmpty)
            ? 'Context about this couple: $coupleContext\n\nQuestion: $trimmed'
            : trimmed;

    try {
      final replyText = await _runWithFallback<String>(
        primaryBuilder: () => _textModel(_primaryModelName, ThinkingLevel.low),
        fallbackBuilder: () =>
            _textModel(_fallbackModelName, ThinkingLevel.minimal),
        block: (model) async {
          final chat = model.startChat(history: List.of(_conversationHistory));
          final buffer = StringBuffer();
          await for (final chunk
              in chat.sendMessageStream(Content.text(contextualPrompt))) {
            final delta = chunk.text;
            if (delta != null && delta.isNotEmpty) {
              buffer.write(delta);
              state = state.copyWith(chatStreamingText: buffer.toString());
            }
          }
          return buffer.toString();
        },
      );

      final cleaned = replyText.trim();
      if (cleaned.isNotEmpty) {
        _conversationHistory.add(Content.text(contextualPrompt));
        _conversationHistory.add(Content.model([TextPart(cleaned)]));
        state = state.copyWith(
          chatLoading: false,
          clearChatStreaming: true,
          chatMessages: [
            ...state.chatMessages,
            AiCompanionMessage(
              id: 'm_${DateTime.now().millisecondsSinceEpoch}',
              isUser: false,
              text: cleaned,
            ),
          ],
        );
      } else {
        state = state.copyWith(
          chatLoading: false,
          clearChatStreaming: true,
          chatError: 'Gemini returned an empty reply. Please try again.',
        );
      }
    } on TimeoutException {
      state = state.copyWith(
        chatLoading: false,
        clearChatStreaming: true,
        chatError: 'Response timed out. Please try again.',
      );
    } catch (e) {
      state = state.copyWith(
        chatLoading: false,
        clearChatStreaming: true,
        chatError: e.toString(),
      );
    }
  }

  void clearCompanionChat() {
    _conversationHistory.clear();
    state = state.copyWith(
      chatMessages: const [],
      clearChatStreaming: true,
      clearChatError: true,
      chatLoading: false,
    );
  }

  // 4. Multimodal Vision Photo Captioning for Quick Snap Camera
  Future<void> suggestPhotoCaption({
    required Uint8List jpegBytes,
    String locationHint = '',
  }) async {
    state = state.copyWith(
      captionLoading: true,
      clearCaptionText: true,
      clearCaptionError: true,
    );

    final prompt = Content.multi([
      InlineDataPart('image/jpeg', jpegBytes),
      TextPart(
        'Write one warm, natural, short caption (max 12 words) for this photo being shared between two partners'
        '${locationHint.isNotEmpty ? ' near $locationHint' : ''}. '
        'Return only the caption text with no quotes or hashtags.',
      ),
    ]);

    try {
      final caption = await _runWithFallback<String>(
        primaryBuilder: () => _textModel(_primaryModelName, ThinkingLevel.low),
        fallbackBuilder: () =>
            _textModel(_fallbackModelName, ThinkingLevel.minimal),
        block: (model) async {
          final buffer = StringBuffer();
          await for (final chunk in model.generateContentStream([prompt])) {
            if (chunk.text != null) buffer.write(chunk.text);
          }
          return buffer.toString().trim().replaceAll('"', '');
        },
      );

      if (caption.isNotEmpty) {
        state = state.copyWith(
          captionLoading: false,
          captionText: caption,
        );
      } else {
        state = state.copyWith(
          captionLoading: false,
          captionError: 'Could not generate a caption.',
        );
      }
    } on TimeoutException {
      state = state.copyWith(
        captionLoading: false,
        captionError: 'Caption request timed out.',
      );
    } catch (e) {
      state = state.copyWith(
        captionLoading: false,
        captionError: e.toString(),
      );
    }
  }

  void resetCaptionState() {
    state = state.copyWith(
      captionLoading: false,
      clearCaptionText: true,
      clearCaptionError: true,
    );
  }
}

final ourlyAiProvider = NotifierProvider<OurlyAiNotifier, OurlyAiState>(
  OurlyAiNotifier.new,
);
