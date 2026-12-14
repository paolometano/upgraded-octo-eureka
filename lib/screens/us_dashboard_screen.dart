import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';

import '../models/ourly_models.dart';
import '../providers/ourly_providers.dart';
import '../widgets/ourly_widgets.dart';

/// Moved Home dashboard living on the "Us" tab — excludes "Our Home Locations"
/// because the live GPS map now anchors the Home tab.
class UsDashboardScreen extends ConsumerWidget {
  const UsDashboardScreen({
    super.key,
    required this.space,
    required this.myUid,
    required this.onOpenAnniversaries,
    required this.onOpenWatchTogether,
    required this.onOpenAiCompanion,
    required this.onOpenNotifications,
    required this.onOpenSettings,
  });

  final CoupleSpace space;
  final String myUid;
  final VoidCallback onOpenAnniversaries;
  final VoidCallback onOpenWatchTogether;
  final VoidCallback onOpenAiCompanion;
  final VoidCallback onOpenNotifications;
  final VoidCallback onOpenSettings;

  static const _moods = [
    ('Warm', '☕'),
    ('Missing you', '💌'),
    ('Cozy', '🧸'),
    ('Playful', '✨'),
    ('Busy', '🌿'),
    ('Sleepy', '🌙'),
  ];

  static const _nudges = [
    'Thinking of you right now',
    'Sending a long hug',
    'Drink some water, love',
    'Call me when you are free?',
  ];

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final anniversaries =
        ref.watch(anniversariesProvider).valueOrNull ?? const [];
    final unread = ref.watch(unreadNotificationCountProvider);

    final days = computeDaysTogether(space.relationshipStartDate);
    final milestone = computeNextMilestone(
      space.relationshipStartDate,
      anniversaries,
    );
    final partnerUid = space.partnerUidFor(myUid);
    final myMood = space.memberMoods[myUid] ?? '';
    final partnerMood =
        partnerUid != null ? (space.memberMoods[partnerUid] ?? '') : '';
    final watch = space.watchState();

    Future<void> handleMood(String mood) async {
      try {
        await ref.read(ourlyRepositoryProvider).updateMood(space, mood);
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Checked in as "$mood"')),
          );
        }
      } catch (e) {
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Could not update mood: $e')),
          );
        }
      }
    }

    Future<void> handleNudge(String nudge) async {
      try {
        await ref.read(ourlyRepositoryProvider).sendQuickNudge(space, nudge);
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Sent nudge: "$nudge"')),
          );
        }
      } catch (e) {
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Could not send nudge: $e')),
          );
        }
      }
    }

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Flexible(
              child: Text(
                space.spaceName,
                overflow: TextOverflow.ellipsis,
              ),
            ),
            const SizedBox(width: 10),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: scheme.primaryContainer,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.local_fire_department_rounded,
                    size: 15,
                    color: scheme.primary,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    '${space.streakCount}',
                    style: textTheme.labelMedium?.copyWith(
                      color: scheme.onPrimaryContainer,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Notifications',
            onPressed: onOpenNotifications,
            icon: Badge(
              isLabelVisible: unread > 0,
              label: Text('$unread'),
              child: const Icon(Icons.notifications_none_rounded),
            ),
          ),
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: GestureDetector(
              onTap: onOpenSettings,
              child: PartnerAvatar(
                name: space.myName(myUid),
                photoBase64: space.myAvatar(myUid),
                size: 36,
                borderColor: scheme.outline,
                borderWidth: 1.5,
              ),
            ),
          ),
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 680),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
            children: [
              // Solo Invite Banner
              if (space.memberUids.length < 2) ...[
                EditorialCard(
                  color: scheme.primaryContainer.withValues(alpha: 0.65),
                  borderColor: scheme.primary.withValues(alpha: 0.3),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Invite your partner to join',
                        style: textTheme.titleMedium?.copyWith(
                          color: scheme.onPrimaryContainer,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'Share code ${space.inviteCode} so you can chat, pin spots, and keep memories together.',
                        style: textTheme.bodySmall?.copyWith(
                          color: scheme.onPrimaryContainer,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          FilledButton.tonalIcon(
                            onPressed: () {
                              Clipboard.setData(
                                ClipboardData(text: space.inviteCode),
                              );
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('Invite code copied!'),
                                ),
                              );
                            },
                            icon: const Icon(Icons.copy_rounded, size: 18),
                            label: Text(space.inviteCode),
                          ),
                          const SizedBox(width: 8),
                          OutlinedButton.icon(
                            onPressed: () => Share.share(
                              'Join our private Ourly space with invite code: ${space.inviteCode}',
                            ),
                            icon: const Icon(Icons.share_rounded, size: 18),
                            label: const Text('Share'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
              ],

              // Greeting Hero Card
              EditorialCard(
                child: Row(
                  children: [
                    OverlappingCoupleAvatars(
                      myName: space.myName(myUid),
                      myAvatar: space.myAvatar(myUid),
                      partnerName: space.partnerName(myUid),
                      partnerAvatar: space.partnerAvatar(myUid),
                      size: 48,
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${greetingForTimeOfDay()}, ${space.myName(myUid)}',
                            style: textTheme.titleLarge,
                          ),
                          const SizedBox(height: 4),
                          Text(
                            partnerMood.isNotEmpty
                                ? '${space.partnerName(myUid)} is feeling $partnerMood'
                                : 'Connected with ${space.partnerName(myUid)}',
                            style: textTheme.bodySmall,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // Bento Row: Days Together + Up Next Milestone
              Row(
                children: [
                  Expanded(
                    child: EditorialCard(
                      onTap: onOpenAnniversaries,
                      color: scheme.primaryContainer.withValues(alpha: 0.45),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Icon(Icons.favorite_rounded, color: scheme.primary),
                          const SizedBox(height: 12),
                          Text(
                            '${days.totalDays}',
                            style: textTheme.displaySmall?.copyWith(
                              color: scheme.primary,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(days.subtitle, style: textTheme.bodySmall),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: EditorialCard(
                      onTap: onOpenAnniversaries,
                      color: scheme.secondaryContainer.withValues(alpha: 0.55),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Icon(Icons.cake_outlined, color: scheme.secondary),
                          const SizedBox(height: 12),
                          Text(
                            milestone.daysAway == 0
                                ? 'Today!'
                                : '${milestone.daysAway}d',
                            style: textTheme.displaySmall?.copyWith(
                              color: scheme.secondary,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            milestone.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: textTheme.bodySmall,
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // Mood & Quick Nudges Card
              EditorialCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('How are you feeling?', style: textTheme.titleMedium),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: _moods.map((entry) {
                        final selected = myMood == entry.$1;
                        return ChoiceChip(
                          selected: selected,
                          label: Text('${entry.$2} ${entry.$1}'),
                          onSelected: (_) => handleMood(entry.$1),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 16),
                    Text('Send a quick nudge', style: textTheme.titleSmall),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: _nudges
                          .map(
                            (n) => ActionChip(
                              avatar: Icon(
                                Icons.favorite_border_rounded,
                                size: 16,
                                color: scheme.primary,
                              ),
                              label: Text(n),
                              onPressed: () => handleNudge(n),
                            ),
                          )
                          .toList(),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // Watch Together & Activities Card
              EditorialCard(
                onTap: onOpenWatchTogether,
                child: Row(
                  children: [
                    Container(
                      width: 48,
                      height: 48,
                      decoration: BoxDecoration(
                        color: scheme.tertiaryContainer,
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Icon(
                        Icons.movie_filter_outlined,
                        color: scheme.tertiary,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Watch Together & Activities',
                            style: textTheme.titleMedium,
                          ),
                          const SizedBox(height: 2),
                          Text(
                            watch.title.isNotEmpty
                                ? '${watch.playing ? 'Now playing' : 'Paused'}: ${watch.title}'
                                : 'Sync movie timers and build your cozy bucket list',
                            style: textTheme.bodySmall,
                          ),
                        ],
                      ),
                    ),
                    const Icon(Icons.chevron_right_rounded),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // Ourly AI Companion Card
              EditorialCard(
                onTap: onOpenAiCompanion,
                color: scheme.tertiaryContainer.withValues(alpha: 0.45),
                borderColor: scheme.tertiary.withValues(alpha: 0.35),
                child: Row(
                  children: [
                    Container(
                      width: 48,
                      height: 48,
                      decoration: BoxDecoration(
                        color: scheme.primary,
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Icon(
                        Icons.auto_awesome_rounded,
                        color: scheme.onPrimary,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Ourly AI Companion',
                            style: textTheme.titleMedium,
                          ),
                          const SizedBox(height: 2),
                          Text(
                            'Personalized date ideas, daily love sparks, and relationship prompts',
                            style: textTheme.bodySmall,
                          ),
                        ],
                      ),
                    ),
                    const Icon(Icons.chevron_right_rounded),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
