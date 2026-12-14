import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../models/ourly_models.dart';
import '../providers/ourly_providers.dart';
import '../theme/ourly_theme.dart';
import '../widgets/ourly_widgets.dart';

class NotesSection extends ConsumerWidget {
  const NotesSection({super.key, required this.space});

  final CoupleSpace space;

  void _openNoteEditor(BuildContext context, WidgetRef ref, {SharedNote? note}) {
    final titleCtrl = TextEditingController(text: note?.title ?? '');
    final contentCtrl = TextEditingController(text: note?.content ?? '');
    var tint = note?.tint ?? 'blush';
    var pinned = note?.pinned ?? false;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) {
          final extra = ctx.ourlyColors;
          return Padding(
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
                    note == null ? 'New Love Note' : 'Edit Note',
                    style: Theme.of(ctx).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: titleCtrl,
                    textCapitalization: TextCapitalization.sentences,
                    decoration: const InputDecoration(labelText: 'Title'),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: contentCtrl,
                    minLines: 4,
                    maxLines: 8,
                    textCapitalization: TextCapitalization.sentences,
                    decoration: const InputDecoration(
                      labelText: 'Write something sweet...',
                      alignLabelWithHint: true,
                    ),
                  ),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      const Text('Paper tint:'),
                      const SizedBox(width: 12),
                      ...['blush', 'sand', 'sage', 'cream'].map((t) {
                        final selected = tint == t;
                        return Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: GestureDetector(
                            onTap: () => setSheetState(() => tint = t),
                            child: Container(
                              width: 32,
                              height: 32,
                              decoration: BoxDecoration(
                                color: extra.tintFor(t),
                                shape: BoxShape.circle,
                                border: Border.all(
                                  color: selected
                                      ? Theme.of(ctx).colorScheme.primary
                                      : Theme.of(ctx).colorScheme.outline,
                                  width: selected ? 2.5 : 1,
                                ),
                              ),
                            ),
                          ),
                        );
                      }),
                    ],
                  ),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Pin to top'),
                    value: pinned,
                    onChanged: (v) => setSheetState(() => pinned = v),
                  ),
                  const SizedBox(height: 12),
                  FilledButton(
                    onPressed: () async {
                      if (titleCtrl.text.trim().isEmpty &&
                          contentCtrl.text.trim().isEmpty) {
                        return;
                      }
                      Navigator.pop(ctx);
                      try {
                        await ref.read(ourlyRepositoryProvider).saveNote(
                              space: space,
                              existingId: note?.id,
                              title: titleCtrl.text,
                              content: contentCtrl.text,
                              tint: tint,
                              pinned: pinned,
                            );
                      } catch (e) {
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('Could not save note: $e')),
                          );
                        }
                      }
                    },
                    child: const Text('Save Note'),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final notesAsync = ref.watch(notesProvider);
    final extra = context.ourlyColors;
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        heroTag: 'add_note_fab',
        onPressed: () => _openNoteEditor(context, ref),
        icon: const Icon(Icons.edit_outlined),
        label: const Text('Write Note'),
      ),
      body: notesAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Padding(
          padding: const EdgeInsets.all(16),
          child: ErrorBanner(message: 'Notes error: $e'),
        ),
        data: (notes) {
          if (notes.isEmpty) {
            return OurlyEmptyState(
              icon: Icons.mail_outline_rounded,
              title: 'Leave a little letter',
              subtitle:
                  'Keep grocery lists, sweet reminders, or late-night notes pinned in warm stationery.',
              actionLabel: 'Write First Note',
              onAction: () => _openNoteEditor(context, ref),
            );
          }
          return ListView.separated(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 96),
            itemCount: notes.length,
            separatorBuilder: (_, __) => const SizedBox(height: 12),
            itemBuilder: (context, index) {
              final note = notes[index];
              return EditorialCard(
                color: extra.tintFor(note.tint),
                onTap: () => _openNoteEditor(context, ref, note: note),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            note.title.isNotEmpty ? note.title : 'Little note',
                            style: Theme.of(context).textTheme.titleLarge,
                          ),
                        ),
                        IconButton(
                          tooltip: note.pinned ? 'Unpin' : 'Pin',
                          icon: Icon(
                            note.pinned
                                ? Icons.push_pin_rounded
                                : Icons.push_pin_outlined,
                            color: note.pinned
                                ? scheme.primary
                                : scheme.onSurfaceVariant,
                          ),
                          onPressed: () => ref
                              .read(ourlyRepositoryProvider)
                              .toggleNotePinned(space.id, note),
                        ),
                        IconButton(
                          tooltip: 'Delete note',
                          icon: Icon(
                            Icons.delete_outline_rounded,
                            color: scheme.onSurfaceVariant,
                          ),
                          onPressed: () => ref
                              .read(ourlyRepositoryProvider)
                              .deleteNote(space.id, note.id),
                        ),
                      ],
                    ),
                    if (note.content.isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text(
                        note.content,
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                    ],
                    const SizedBox(height: 10),
                    Text(
                      '${note.authorName} · ${formatShortDate(note.updatedAt)}',
                      style: Theme.of(context).textTheme.labelSmall,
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
