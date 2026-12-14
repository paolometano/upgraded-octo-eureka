import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import '../models/ourly_models.dart';
import '../providers/ourly_providers.dart';
import '../utils/media_utils.dart';
import '../widgets/ourly_widgets.dart';

class MemoriesSection extends ConsumerWidget {
  const MemoriesSection({
    super.key,
    required this.space,
    required this.onOpenQuickSnap,
  });

  final CoupleSpace space;
  final VoidCallback onOpenQuickSnap;

  void _openAddMemorySheet(BuildContext context, WidgetRef ref) {
    final titleCtrl = TextEditingController();
    final storyCtrl = TextEditingController();
    final locCtrl = TextEditingController();
    final dateCtrl = TextEditingController(text: todayIsoDate());
    String? photoBase64;
    final picker = ImagePicker();

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) => Padding(
          padding: EdgeInsets.fromLTRB(
            20,
            4,
            20,
            MediaQuery.of(ctx).viewInsets.bottom + 24,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Save a Keepsake Memory',
                  style: Theme.of(ctx).textTheme.titleLarge,
                ),
                const SizedBox(height: 14),
                if (photoBase64 != null) ...[
                  ClipRRect(
                    borderRadius: BorderRadius.circular(18),
                    child: Image.memory(
                      decodeBase64Bytes(photoBase64)!,
                      height: 160,
                      width: double.infinity,
                      fit: BoxFit.cover,
                    ),
                  ),
                  const SizedBox(height: 12),
                ],
                OutlinedButton.icon(
                  onPressed: () async {
                    final picked = await picker.pickImage(
                      source: ImageSource.gallery,
                      imageQuality: 85,
                    );
                    if (picked == null) return;
                    final bytes = await picked.readAsBytes();
                    final encoded = encodeBytesToCompactBase64(bytes);
                    if (encoded != null) {
                      setSheetState(() => photoBase64 = encoded);
                    }
                  },
                  icon: const Icon(Icons.photo_library_outlined),
                  label: Text(
                    photoBase64 == null ? 'Attach Photo' : 'Change Photo',
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: titleCtrl,
                  textCapitalization: TextCapitalization.sentences,
                  decoration: const InputDecoration(labelText: 'Title'),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: storyCtrl,
                  minLines: 2,
                  maxLines: 5,
                  textCapitalization: TextCapitalization.sentences,
                  decoration: const InputDecoration(labelText: 'Story'),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: dateCtrl,
                        decoration: const InputDecoration(labelText: 'Date'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: locCtrl,
                        decoration: const InputDecoration(labelText: 'Place'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                FilledButton(
                  onPressed: () async {
                    if (titleCtrl.text.trim().isEmpty) return;
                    Navigator.pop(ctx);
                    try {
                      await ref.read(ourlyRepositoryProvider).addMemory(
                            space: space,
                            title: titleCtrl.text,
                            story: storyCtrl.text,
                            dateLabel: dateCtrl.text,
                            location: locCtrl.text,
                            imageBase64: photoBase64,
                          );
                    } catch (e) {
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('Could not save memory: $e')),
                        );
                      }
                    }
                  },
                  child: const Text('Save Memory'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final memoriesAsync = ref.watch(memoriesProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      floatingActionButton: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          FloatingActionButton.small(
            heroTag: 'quick_snap_memory_fab',
            onPressed: onOpenQuickSnap,
            tooltip: 'Quick Snap Camera',
            child: const Icon(Icons.photo_camera_rounded),
          ),
          const SizedBox(height: 10),
          FloatingActionButton.extended(
            heroTag: 'add_memory_fab',
            onPressed: () => _openAddMemorySheet(context, ref),
            icon: const Icon(Icons.add_photo_alternate_outlined),
            label: const Text('Add Memory'),
          ),
        ],
      ),
      body: memoriesAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Padding(
          padding: const EdgeInsets.all(16),
          child: ErrorBanner(message: 'Memories error: $e'),
        ),
        data: (memories) {
          if (memories.isEmpty) {
            return OurlyEmptyState(
              icon: Icons.photo_album_outlined,
              assetImage: 'assets/images/memories_empty.jpg',
              title: 'Start your keepsake journal',
              subtitle:
                  'Capture candid Quick Snaps or favorite photos with stories to revisit anytime.',
              actionLabel: 'Quick Snap Now',
              onAction: onOpenQuickSnap,
            );
          }
          return ListView.separated(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 110),
            itemCount: memories.length,
            separatorBuilder: (_, __) => const SizedBox(height: 16),
            itemBuilder: (context, index) {
              final mem = memories[index];
              final Uint8List? bytes = decodeBase64Bytes(mem.imageBase64);
              return EditorialCard(
                padding: EdgeInsets.zero,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (bytes != null)
                      ClipRRect(
                        borderRadius: const BorderRadius.vertical(
                          top: Radius.circular(23),
                        ),
                        child: AspectRatio(
                          aspectRatio: 16 / 10,
                          child: Image.memory(bytes, fit: BoxFit.cover),
                        ),
                      ),
                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  mem.title,
                                  style: Theme.of(context).textTheme.titleLarge,
                                ),
                              ),
                              IconButton(
                                tooltip: 'Favorite',
                                icon: Icon(
                                  mem.favorite
                                      ? Icons.favorite_rounded
                                      : Icons.favorite_border_rounded,
                                  color: mem.favorite
                                      ? scheme.primary
                                      : scheme.onSurfaceVariant,
                                ),
                                onPressed: () => ref
                                    .read(ourlyRepositoryProvider)
                                    .toggleMemoryFavorite(space.id, mem),
                              ),
                              IconButton(
                                tooltip: 'Delete memory',
                                icon: Icon(
                                  Icons.delete_outline_rounded,
                                  color: scheme.onSurfaceVariant,
                                ),
                                onPressed: () => ref
                                    .read(ourlyRepositoryProvider)
                                    .deleteMemory(space.id, mem.id),
                              ),
                            ],
                          ),
                          if (mem.story.isNotEmpty) ...[
                            const SizedBox(height: 6),
                            Text(
                              mem.story,
                              style: Theme.of(context).textTheme.bodyMedium,
                            ),
                          ],
                          const SizedBox(height: 10),
                          Text(
                            [
                              mem.dateLabel,
                              if (mem.location.isNotEmpty) mem.location,
                              'by ${mem.authorName}',
                            ].join(' · '),
                            style: Theme.of(context).textTheme.labelSmall,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }
}
