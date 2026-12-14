import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../models/ourly_models.dart';
import '../providers/ourly_providers.dart';
import '../widgets/ourly_widgets.dart';

class WatchTogetherScreen extends ConsumerStatefulWidget {
  const WatchTogetherScreen({
    super.key,
    required this.space,
    required this.myUid,
  });

  final CoupleSpace space;
  final String myUid;

  @override
  ConsumerState<WatchTogetherScreen> createState() =>
      _WatchTogetherScreenState();
}

class _WatchTogetherScreenState extends ConsumerState<WatchTogetherScreen> {
  late final TextEditingController _titleCtrl;
  late final TextEditingController _noteCtrl;
  final _activityCtrl = TextEditingController();
  String _activityCat = 'watch';

  Timer? _ticker;
  int _displaySeconds = 0;

  static const _reactions = ['🍿', '❤️', '😂', '😭', '🔥', '🥹'];

  @override
  void initState() {
    super.initState();
    final watch = widget.space.watchState();
    _titleCtrl = TextEditingController(text: watch.title);
    _noteCtrl = TextEditingController(text: watch.mediaNote);
    _displaySeconds = watch.elapsedSeconds;
    _syncTicker(watch);
  }

  @override
  void didUpdateWidget(covariant WatchTogetherScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    final watch = widget.space.watchState();
    if (watch.title != oldWidget.space.watchState().title &&
        _titleCtrl.text != watch.title) {
      _titleCtrl.text = watch.title;
    }
    if (watch.elapsedSeconds != oldWidget.space.watchState().elapsedSeconds) {
      _displaySeconds = watch.elapsedSeconds;
    }
    _syncTicker(watch);
  }

  void _syncTicker(WatchTogetherState watch) {
    _ticker?.cancel();
    if (watch.playing) {
      _ticker = Timer.periodic(const Duration(seconds: 1), (_) {
        if (mounted) setState(() => _displaySeconds++);
      });
    }
  }

  @override
  void dispose() {
    _ticker?.cancel();
    _titleCtrl.dispose();
    _noteCtrl.dispose();
    _activityCtrl.dispose();
    super.dispose();
  }

  Future<void> _pushWatch(
    CoupleSpace liveSpace, {
    required bool playing,
    int? elapsed,
    String? reaction,
  }) async {
    final watch = liveSpace.watchState();
    await ref.read(ourlyRepositoryProvider).updateWatchTogether(
          space: liveSpace,
          title: _titleCtrl.text.trim().isNotEmpty
              ? _titleCtrl.text.trim()
              : 'Movie Night',
          mediaNote: _noteCtrl.text,
          playing: playing,
          elapsedSeconds: elapsed ?? _displaySeconds,
          reaction: reaction ?? watch.reaction,
        );
  }

  @override
  Widget build(BuildContext context) {
    final liveSpace = ref.watch(activeSpaceProvider).valueOrNull ?? widget.space;
    ref.listen<AsyncValue<CoupleSpace?>>(activeSpaceProvider, (prev, next) {
      final nextWatch = next.valueOrNull?.watchState();
      final prevWatch = prev?.valueOrNull?.watchState();
      if (nextWatch != null) {
        if (nextWatch.elapsedSeconds != prevWatch?.elapsedSeconds) {
          setState(() => _displaySeconds = nextWatch.elapsedSeconds);
        }
        _syncTicker(nextWatch);
      }
    });
    final watch = liveSpace.watchState();
    final activitiesAsync = ref.watch(activitiesProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(title: const Text('Watch Together & Activities')),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 680),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
            children: [
              // Synced Watch Room Card
              EditorialCard(
                color: scheme.tertiaryContainer.withValues(alpha: 0.45),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Icon(
                          watch.playing
                              ? Icons.play_circle_filled_rounded
                              : Icons.pause_circle_outline_rounded,
                          color: scheme.tertiary,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            watch.playing ? 'Synced & Playing' : 'Paused Room',
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                        ),
                        if (watch.reaction.isNotEmpty)
                          Text(
                            watch.reaction,
                            style: const TextStyle(fontSize: 22),
                          ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(
                      formatElapsedClock(_displaySeconds),
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.displayLarge,
                    ),
                    if (watch.updatedBy.isNotEmpty)
                      Text(
                        'Last synced by ${watch.updatedBy}',
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.labelSmall,
                      ),
                    const SizedBox(height: 16),
                    TextField(
                      controller: _titleCtrl,
                      decoration: const InputDecoration(
                        labelText: 'What are you watching?',
                        hintText: 'Studio Ghibli Marathon, Episode 4...',
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _noteCtrl,
                      decoration: const InputDecoration(
                        labelText: 'Streaming note / platform',
                        hintText: 'Netflix · Ready on 3-2-1',
                      ),
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Expanded(
                          child: FilledButton.icon(
                            onPressed: () => _pushWatch(
                              liveSpace,
                              playing: !watch.playing,
                            ),
                            icon: Icon(
                              watch.playing
                                  ? Icons.pause_rounded
                                  : Icons.play_arrow_rounded,
                            ),
                            label: Text(watch.playing ? 'Pause' : 'Play Sync'),
                          ),
                        ),
                        const SizedBox(width: 10),
                        OutlinedButton.icon(
                          onPressed: () {
                            setState(() => _displaySeconds = 0);
                            _pushWatch(liveSpace, playing: false, elapsed: 0);
                          },
                          icon: const Icon(Icons.replay_rounded, size: 18),
                          label: const Text('Reset'),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                      children: _reactions.map((emoji) {
                        return IconButton(
                          onPressed: () => _pushWatch(
                            liveSpace,
                            playing: watch.playing,
                            reaction: emoji,
                          ),
                          icon: Text(
                            emoji,
                            style: const TextStyle(fontSize: 22),
                          ),
                        );
                      }).toList(),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              // Couple Activities Checklist
              Text(
                'Cozy Bucket List',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 10),
              EditorialCard(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _activityCtrl,
                            decoration: const InputDecoration(
                              hintText: 'Add a movie, recipe, or game...',
                              isDense: true,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        FilledButton(
                          onPressed: () async {
                            if (_activityCtrl.text.trim().isEmpty) return;
                            final title = _activityCtrl.text.trim();
                            _activityCtrl.clear();
                            await ref.read(ourlyRepositoryProvider).addActivity(
                                  space: widget.space,
                                  title: title,
                                  category: _activityCat,
                                );
                          },
                          child: const Text('Add'),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      children: ['watch', 'cozy', 'outdoors', 'food', 'play']
                          .map(
                            (cat) => ChoiceChip(
                              selected: _activityCat == cat,
                              label: Text(
                                cat[0].toUpperCase() + cat.substring(1),
                              ),
                              onSelected: (_) =>
                                  setState(() => _activityCat = cat),
                            ),
                          )
                          .toList(),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              activitiesAsync.when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (e, _) => ErrorBanner(message: '$e'),
                data: (items) {
                  if (items.isEmpty) {
                    return const OurlyEmptyState(
                      icon: Icons.checklist_rounded,
                      title: 'Your bucket list is open',
                      subtitle:
                          'Collect shows to watch, recipes to cook, and cozy dates to check off together.',
                    );
                  }
                  return Column(
                    children: items.map((act) {
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: EditorialCard(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 6,
                          ),
                          child: Row(
                            children: [
                              Checkbox(
                                value: act.completed,
                                onChanged: (_) => ref
                                    .read(ourlyRepositoryProvider)
                                    .toggleActivityCompleted(
                                      widget.space.id,
                                      act,
                                    ),
                              ),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      act.title,
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleSmall
                                          ?.copyWith(
                                            decoration: act.completed
                                                ? TextDecoration.lineThrough
                                                : null,
                                          ),
                                    ),
                                    Text(
                                      '${act.category} · suggested by ${act.suggestedBy}',
                                      style:
                                          Theme.of(context).textTheme.labelSmall,
                                    ),
                                  ],
                                ),
                              ),
                              IconButton(
                                icon: const Icon(Icons.delete_outline_rounded),
                                onPressed: () => ref
                                    .read(ourlyRepositoryProvider)
                                    .deleteActivity(widget.space.id, act.id),
                              ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
