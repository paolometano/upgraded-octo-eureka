import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:share_plus/share_plus.dart';

import '../models/ourly_models.dart';
import '../providers/ourly_providers.dart';
import '../utils/media_utils.dart';
import '../widgets/ourly_widgets.dart';

class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({
    super.key,
    required this.space,
    required this.myUid,
  });

  final CoupleSpace space;
  final String myUid;

  IconData _iconFor(String type) {
    switch (type) {
      case 'mood':
        return Icons.mood_rounded;
      case 'plan':
        return Icons.event_available_rounded;
      case 'memory':
        return Icons.photo_album_outlined;
      case 'watch':
        return Icons.movie_filter_outlined;
      case 'note':
        return Icons.sticky_note_2_outlined;
      case 'milestone':
        return Icons.cake_outlined;
      default:
        return Icons.favorite_rounded;
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final notificationsAsync = ref.watch(notificationsProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Activity & Nudges'),
        actions: [
          notificationsAsync.maybeWhen(
            data: (items) => items.any((n) => n.isUnreadFor(myUid))
                ? TextButton(
                    onPressed: () => ref
                        .read(ourlyRepositoryProvider)
                        .markAllNotificationsRead(space.id, items),
                    child: const Text('Mark all read'),
                  )
                : const SizedBox.shrink(),
            orElse: () => const SizedBox.shrink(),
          ),
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 680),
          child: notificationsAsync.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => Padding(
              padding: const EdgeInsets.all(16),
              child: ErrorBanner(message: '$e'),
            ),
            data: (items) {
              if (items.isEmpty) {
                return const OurlyEmptyState(
                  icon: Icons.notifications_none_rounded,
                  title: 'Quiet for now',
                  subtitle:
                      'Mood check-ins, warm nudges, new plans, and memories will appear here.',
                );
              }
              return ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: items.length,
                separatorBuilder: (_, __) => const SizedBox(height: 10),
                itemBuilder: (context, index) {
                  final item = items[index];
                  final unread = item.isUnreadFor(myUid);
                  return EditorialCard(
                    padding: const EdgeInsets.all(14),
                    color: unread
                        ? scheme.primaryContainer.withValues(alpha: 0.45)
                        : scheme.surface,
                    child: Row(
                      children: [
                        CircleAvatar(
                          backgroundColor: scheme.primaryContainer,
                          child: Icon(
                            _iconFor(item.type),
                            color: scheme.primary,
                            size: 20,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                item.title,
                                style: Theme.of(context).textTheme.titleSmall,
                              ),
                              if (item.body.isNotEmpty) ...[
                                const SizedBox(height: 2),
                                Text(
                                  item.body,
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                              ],
                            ],
                          ),
                        ),
                        Text(
                          formatShortTime(item.createdAt),
                          style: Theme.of(context).textTheme.labelSmall,
                        ),
                      ],
                    ),
                  );
                },
              );
            },
          ),
        ),
      ),
    );
  }
}

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({
    super.key,
    required this.space,
    required this.myUid,
  });

  final CoupleSpace space;
  final String myUid;

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  late final TextEditingController _displayNameCtrl;
  late final TextEditingController _spaceNameCtrl;
  late final TextEditingController _startDateCtrl;
  final _picker = ImagePicker();
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _displayNameCtrl =
        TextEditingController(text: widget.space.myName(widget.myUid));
    _spaceNameCtrl = TextEditingController(text: widget.space.spaceName);
    _startDateCtrl =
        TextEditingController(text: widget.space.relationshipStartDate);
  }

  @override
  void dispose() {
    _displayNameCtrl.dispose();
    _spaceNameCtrl.dispose();
    _startDateCtrl.dispose();
    super.dispose();
  }

  Future<void> _changeAvatar() async {
    try {
      final picked = await _picker.pickImage(
        source: ImageSource.gallery,
        imageQuality: 85,
      );
      if (picked == null) return;
      final bytes = await picked.readAsBytes();
      final encoded = encodeBytesToCompactBase64(bytes, maxDim: 420);
      if (encoded == null) return;
      await ref.read(ourlyRepositoryProvider).updateUserProfile(
            photoBase64: encoded,
            spaceId: widget.space.id,
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Profile photo updated!')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not update photo: $e')),
        );
      }
    }
  }

  Future<void> _saveSettings() async {
    setState(() => _saving = true);
    try {
      final repo = ref.read(ourlyRepositoryProvider);
      await repo.updateUserProfile(
        displayName: _displayNameCtrl.text,
        spaceId: widget.space.id,
      );
      await repo.updateSpaceSettings(
        spaceId: widget.space.id,
        spaceName: _spaceNameCtrl.text,
        relationshipStartDate: _startDateCtrl.text,
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Settings saved!')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not save settings: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final liveSpace =
        ref.watch(activeSpaceProvider).valueOrNull ?? widget.space;
    final themeMode = ref.watch(themeModeProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(title: const Text('Settings & Space')),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 640),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 36),
            children: [
              // Profile & Avatar
              EditorialCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        PartnerAvatar(
                          name: liveSpace.myName(widget.myUid),
                          photoBase64: liveSpace.myAvatar(widget.myUid),
                          size: 64,
                        ),
                        const SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                liveSpace.myName(widget.myUid),
                                style: Theme.of(context).textTheme.titleLarge,
                              ),
                              const SizedBox(height: 6),
                              OutlinedButton.icon(
                                onPressed: _changeAvatar,
                                icon: const Icon(
                                  Icons.photo_camera_outlined,
                                  size: 18,
                                ),
                                label: const Text('Change Photo'),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      controller: _displayNameCtrl,
                      decoration:
                          const InputDecoration(labelText: 'Your display name'),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _spaceNameCtrl,
                      decoration: const InputDecoration(labelText: 'Space name'),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _startDateCtrl,
                      decoration: const InputDecoration(
                        labelText: 'Together since (YYYY-MM-DD)',
                      ),
                    ),
                    const SizedBox(height: 16),
                    FilledButton(
                      onPressed: _saving ? null : _saveSettings,
                      child: const Text('Save Changes'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // Invite Code
              EditorialCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Partner Invite Code',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      widget.space.inviteCode,
                      style: Theme.of(context)
                          .textTheme
                          .headlineMedium
                          ?.copyWith(letterSpacing: 3, color: scheme.primary),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        OutlinedButton.icon(
                          onPressed: () {
                            Clipboard.setData(
                              ClipboardData(text: widget.space.inviteCode),
                            );
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('Invite code copied!'),
                              ),
                            );
                          },
                          icon: const Icon(Icons.copy_rounded, size: 18),
                          label: const Text('Copy'),
                        ),
                        const SizedBox(width: 10),
                        FilledButton.tonalIcon(
                          onPressed: () => Share.share(
                            'Join our Ourly space with invite code: ${widget.space.inviteCode}',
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

              // Appearance Selector
              EditorialCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Appearance',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      child: SegmentedButton<ThemeMode>(
                        segments: const [
                          ButtonSegment(
                            value: ThemeMode.system,
                            label: Text('System'),
                          ),
                          ButtonSegment(
                            value: ThemeMode.light,
                            label: Text('Linen'),
                          ),
                          ButtonSegment(
                            value: ThemeMode.dark,
                            label: Text('Plum'),
                          ),
                        ],
                        selected: {themeMode},
                        onSelectionChanged: (sel) => ref
                            .read(themeModeProvider.notifier)
                            .setThemeMode(sel.first),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // Account actions
              EditorialCard(
                child: Column(
                  children: [
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: Icon(Icons.link_off_rounded, color: scheme.error),
                      title: Text(
                        'Leave Space',
                        style: TextStyle(color: scheme.error),
                      ),
                      onTap: () async {
                        await ref
                            .read(ourlyRepositoryProvider)
                            .leaveSpace(widget.space);
                        if (context.mounted) Navigator.pop(context);
                      },
                    ),
                    const Divider(),
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: const Icon(Icons.logout_rounded),
                      title: const Text('Sign Out'),
                      onTap: () async {
                        await ref.read(ourlyRepositoryProvider).signOut();
                        if (context.mounted) Navigator.pop(context);
                      },
                    ),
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
