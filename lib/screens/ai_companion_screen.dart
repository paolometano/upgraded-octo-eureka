import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../models/ourly_models.dart';
import '../providers/ourly_ai_provider.dart';
import '../providers/ourly_providers.dart';
import '../widgets/ourly_widgets.dart';

enum _AiTab { dateIdeas, dailySpark, askAi }

class OurlyAiCompanionScreen extends ConsumerStatefulWidget {
  const OurlyAiCompanionScreen({
    super.key,
    required this.space,
    required this.myUid,
  });

  final CoupleSpace space;
  final String myUid;

  @override
  ConsumerState<OurlyAiCompanionScreen> createState() =>
      _OurlyAiCompanionScreenState();
}

class _OurlyAiCompanionScreenState
    extends ConsumerState<OurlyAiCompanionScreen> {
  _AiTab _tab = _AiTab.dateIdeas;
  String _selectedVibe = 'Cozy Night In';
  String _selectedSpark = 'Deep Question';
  final _chatCtrl = TextEditingController();

  static const _vibes = [
    'Cozy Night In',
    'Long Distance Call',
    'Weekend Adventure',
    'Coffee & Stroll',
    'Low-Budget Creative',
    'Milestone Celebration',
  ];

  static const _sparkTypes = [
    'Deep Question',
    'Love Note',
    'Cheer Up',
    'Milestone Toast',
  ];

  @override
  void dispose() {
    _chatCtrl.dispose();
    super.dispose();
  }

  double? _currentDistanceKm() {
    final pUid = widget.space.partnerUidFor(widget.myUid);
    final a = widget.space.locationFor(widget.myUid);
    final b = widget.space.locationFor(pUid);
    if (a == null || b == null) return null;
    return haversineKm(a, b);
  }

  String _coupleContext() {
    final days = computeDaysTogether(widget.space.relationshipStartDate);
    final pUid = widget.space.partnerUidFor(widget.myUid);
    final myMood = widget.space.memberMoods[widget.myUid] ?? '';
    final pMood = pUid != null ? (widget.space.memberMoods[pUid] ?? '') : '';
    final dist = _currentDistanceKm();
    return [
      'Partners: ${widget.space.myName(widget.myUid)} & ${widget.space.partnerName(widget.myUid)}',
      if (days.totalDays > 0) 'Together for ${days.totalDays} days',
      if (myMood.isNotEmpty) '${widget.space.myName(widget.myUid)} feels $myMood',
      if (pMood.isNotEmpty) '${widget.space.partnerName(widget.myUid)} feels $pMood',
      if (dist != null) 'Distance apart: ${dist.toStringAsFixed(1)} km',
    ].join('. ');
  }

  String _mapCategory(String aiCat) {
    switch (aiCat.toLowerCase()) {
      case 'trip':
        return 'trip';
      case 'reminder':
        return 'errand';
      case 'milestone':
        return 'milestone';
      default:
        return 'date';
    }
  }

  @override
  Widget build(BuildContext context) {
    final aiState = ref.watch(ourlyAiProvider);
    final notifier = ref.read(ourlyAiProvider.notifier);
    final days = computeDaysTogether(widget.space.relationshipStartDate);
    final partnerUid = widget.space.partnerUidFor(widget.myUid);
    final myMood = widget.space.memberMoods[widget.myUid] ?? '';
    final partnerMood =
        partnerUid != null ? (widget.space.memberMoods[partnerUid] ?? '') : '';

    return Scaffold(
      appBar: AppBar(
        title: const Text('Ourly AI Companion'),
        actions: [
          if (_tab == _AiTab.askAi && aiState.chatMessages.isNotEmpty)
            IconButton(
              tooltip: 'Clear conversation',
              onPressed: notifier.clearCompanionChat,
              icon: const Icon(Icons.delete_sweep_outlined),
            ),
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 720),
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
                child: SizedBox(
                  width: double.infinity,
                  child: SegmentedButton<_AiTab>(
                    segments: const [
                      ButtonSegment(
                        value: _AiTab.dateIdeas,
                        label: Text('Date Ideas'),
                        icon: Icon(Icons.auto_awesome_outlined),
                      ),
                      ButtonSegment(
                        value: _AiTab.dailySpark,
                        label: Text('Daily Spark'),
                        icon: Icon(Icons.favorite_outline_rounded),
                      ),
                      ButtonSegment(
                        value: _AiTab.askAi,
                        label: Text('Ask AI'),
                        icon: Icon(Icons.chat_outlined),
                      ),
                    ],
                    selected: {_tab},
                    onSelectionChanged: (sel) =>
                        setState(() => _tab = sel.first),
                  ),
                ),
              ),
              Expanded(
                child: switch (_tab) {
                  _AiTab.dateIdeas => _buildDateIdeasTab(
                      context,
                      aiState,
                      () => notifier.generateDateIdeas(
                        vibe: _selectedVibe,
                        myName: widget.space.myName(widget.myUid),
                        partnerName: widget.space.partnerName(widget.myUid),
                        daysTogether: days.totalDays,
                        distanceKm: _currentDistanceKm(),
                        myMood: myMood,
                        partnerMood: partnerMood,
                      ),
                    ),
                  _AiTab.dailySpark => _buildSparkTab(
                      context,
                      aiState,
                      () => notifier.generateSpark(
                        sparkType: _selectedSpark,
                        myName: widget.space.myName(widget.myUid),
                        partnerName: widget.space.partnerName(widget.myUid),
                        daysTogether: days.totalDays,
                        partnerMood: partnerMood,
                      ),
                    ),
                  _AiTab.askAi => _buildAskAiTab(context, aiState),
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildDateIdeasTab(
    BuildContext context,
    OurlyAiState state,
    VoidCallback onGenerate,
  ) {
    final repo = ref.read(ourlyRepositoryProvider);
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 28),
      children: [
        EditorialCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Pick a vibe for two',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _vibes.map((vibe) {
                  return ChoiceChip(
                    selected: _selectedVibe == vibe,
                    label: Text(vibe),
                    onSelected: (_) => setState(() => _selectedVibe = vibe),
                  );
                }).toList(),
              ),
              const SizedBox(height: 16),
              FilledButton.icon(
                onPressed: state.dateIdeasLoading ? null : onGenerate,
                icon: state.dateIdeasLoading
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.auto_awesome_rounded),
                label: Text(
                  state.dateIdeasLoading
                      ? 'Dreaming up ideas...'
                      : 'Generate 3 Tailored Ideas',
                ),
              ),
            ],
          ),
        ),
        if (state.dateIdeasError != null) ...[
          const SizedBox(height: 12),
          ErrorBanner(message: state.dateIdeasError!, onRetry: onGenerate),
        ],
        const SizedBox(height: 16),
        ...state.dateIdeas.map((idea) {
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: EditorialCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          idea.title,
                          style: Theme.of(context).textTheme.titleLarge,
                        ),
                      ),
                      Chip(label: Text(idea.category)),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(idea.description),
                  const SizedBox(height: 8),
                  Text(
                    '${idea.suggestedTime} · ${idea.locationHint}',
                    style: Theme.of(context).textTheme.labelSmall,
                  ),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      FilledButton.tonalIcon(
                        onPressed: () async {
                          await repo.addPlan(
                            space: widget.space,
                            title: idea.title,
                            description: idea.description,
                            scheduledDate: todayIsoDate(),
                            scheduledTime: idea.suggestedTime,
                            location: idea.locationHint,
                            category: _mapCategory(idea.category),
                          );
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('Saved to Shared Plans!'),
                              ),
                            );
                          }
                        },
                        icon: const Icon(Icons.event_available_rounded, size: 18),
                        label: const Text('Save Plan'),
                      ),
                      const SizedBox(width: 8),
                      OutlinedButton.icon(
                        onPressed: () async {
                          await repo.addActivity(
                            space: widget.space,
                            title: idea.title,
                            category: 'cozy',
                          );
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('Added to Couple Activities!'),
                              ),
                            );
                          }
                        },
                        icon: const Icon(Icons.add_task_rounded, size: 18),
                        label: const Text('Add Activity'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          );
        }),
      ],
    );
  }

  Widget _buildSparkTab(
    BuildContext context,
    OurlyAiState state,
    VoidCallback onGenerate,
  ) {
    final repo = ref.read(ourlyRepositoryProvider);
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 28),
      children: [
        EditorialCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'What would you like to write?',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _sparkTypes.map((type) {
                  return ChoiceChip(
                    selected: _selectedSpark == type,
                    label: Text(type),
                    onSelected: (_) => setState(() => _selectedSpark = type),
                  );
                }).toList(),
              ),
              const SizedBox(height: 16),
              FilledButton.icon(
                onPressed: state.sparkLoading ? null : onGenerate,
                icon: const Icon(Icons.auto_awesome_rounded),
                label: Text('Craft $_selectedSpark'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        if (state.sparkError != null)
          ErrorBanner(message: state.sparkError!, onRetry: onGenerate),
        if (state.sparkLoading)
          const Padding(
            padding: EdgeInsets.all(24),
            child: Center(child: CircularProgressIndicator()),
          ),
        if (state.sparkText.isNotEmpty)
          EditorialCard(
            color: Theme.of(context)
                .colorScheme
                .primaryContainer
                .withValues(alpha: 0.35),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  state.sparkText,
                  style: Theme.of(context).textTheme.bodyLarge,
                ),
                if (!state.sparkStreaming) ...[
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: FilledButton.icon(
                          onPressed: () async {
                            await repo.sendMessage(
                              space: widget.space,
                              text: state.sparkText,
                            );
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('Sent to your private chat!'),
                                ),
                              );
                            }
                          },
                          icon: const Icon(Icons.send_rounded, size: 18),
                          label: const Text('Send to Chat'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () async {
                            await repo.saveNote(
                              space: widget.space,
                              title: _selectedSpark,
                              content: state.sparkText,
                              tint: 'blush',
                            );
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('Saved to Shared Notes!'),
                                ),
                              );
                            }
                          },
                          icon: const Icon(Icons.note_add_outlined, size: 18),
                          label: const Text('Save Note'),
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
      ],
    );
  }

  Widget _buildAskAiTab(BuildContext context, OurlyAiState state) {
    final scheme = Theme.of(context).colorScheme;
    final repo = ref.read(ourlyRepositoryProvider);

    void sendPrompt() {
      final text = _chatCtrl.text.trim();
      if (text.isEmpty || state.chatLoading) return;
      _chatCtrl.clear();
      ref.read(ourlyAiProvider.notifier).sendCompanionPrompt(
            userText: text,
            coupleContext: _coupleContext(),
          );
    }

    return Column(
      children: [
        Expanded(
          child: state.chatMessages.isEmpty && state.chatStreamingText == null
              ? const OurlyEmptyState(
                  icon: Icons.auto_awesome_rounded,
                  title: 'Ask your relationship companion',
                  subtitle:
                      'Brainstorm anniversary surprises, long-distance rituals, or thoughtful replies.',
                )
              : ListView(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
                  children: [
                    ...state.chatMessages.map((m) {
                      return Align(
                        alignment: m.isUser
                            ? Alignment.centerRight
                            : Alignment.centerLeft,
                        child: Container(
                          margin: const EdgeInsets.only(bottom: 10),
                          padding: const EdgeInsets.all(14),
                          constraints: const BoxConstraints(maxWidth: 340),
                          decoration: BoxDecoration(
                            color: m.isUser ? scheme.primary : scheme.surface,
                            borderRadius: BorderRadius.circular(20),
                            border: m.isUser
                                ? null
                                : Border.all(
                                    color:
                                        scheme.outline.withValues(alpha: 0.7),
                                  ),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                m.text,
                                style: Theme.of(context)
                                    .textTheme
                                    .bodyMedium
                                    ?.copyWith(
                                      color: m.isUser
                                          ? scheme.onPrimary
                                          : scheme.onSurface,
                                    ),
                              ),
                              if (!m.isUser) ...[
                                const SizedBox(height: 8),
                                TextButton.icon(
                                  onPressed: () async {
                                    await repo.sendMessage(
                                      space: widget.space,
                                      text: m.text,
                                    );
                                    if (context.mounted) {
                                      ScaffoldMessenger.of(context)
                                          .showSnackBar(
                                        const SnackBar(
                                          content: Text('Shared to Chat!'),
                                        ),
                                      );
                                    }
                                  },
                                  icon: const Icon(Icons.send_rounded, size: 15),
                                  label: const Text('Share to Chat'),
                                ),
                              ],
                            ],
                          ),
                        ),
                      );
                    }),
                    if (state.chatStreamingText != null)
                      Align(
                        alignment: Alignment.centerLeft,
                        child: Container(
                          margin: const EdgeInsets.only(bottom: 10),
                          padding: const EdgeInsets.all(14),
                          constraints: const BoxConstraints(maxWidth: 340),
                          decoration: BoxDecoration(
                            color: scheme.surface,
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(color: scheme.primary),
                          ),
                          child: Text(state.chatStreamingText!),
                        ),
                      ),
                    if (state.chatError != null)
                      ErrorBanner(message: state.chatError!),
                  ],
                ),
        ),
        SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _chatCtrl,
                    decoration: const InputDecoration(
                      hintText: 'Ask for date ideas, gifts, or words...',
                      isDense: true,
                    ),
                    onSubmitted: (_) => sendPrompt(),
                  ),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  onPressed: state.chatLoading ? null : sendPrompt,
                  style: FilledButton.styleFrom(
                    minimumSize: const Size(48, 48),
                    padding: const EdgeInsets.all(12),
                    shape: const CircleBorder(),
                  ),
                  child: state.chatLoading
                      ? SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: scheme.onPrimary,
                          ),
                        )
                      : const Icon(Icons.send_rounded, size: 20),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
