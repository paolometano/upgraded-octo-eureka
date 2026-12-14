import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../models/ourly_models.dart';
import '../providers/ourly_providers.dart';
import '../widgets/ourly_widgets.dart';

class PlansSection extends ConsumerStatefulWidget {
  const PlansSection({super.key, required this.space});

  final CoupleSpace space;

  @override
  ConsumerState<PlansSection> createState() => _PlansSectionState();
}

class _PlansSectionState extends ConsumerState<PlansSection> {
  String _filter = 'all';

  static const _categories = ['all', 'date', 'trip', 'errand', 'milestone'];

  void _openAddPlanSheet() {
    final titleCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    final dateCtrl = TextEditingController(text: todayIsoDate());
    final timeCtrl = TextEditingController();
    final locCtrl = TextEditingController();
    var category = 'date';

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
                  'New Shared Plan',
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
                  controller: descCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(labelText: 'Details'),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: dateCtrl,
                        decoration:
                            const InputDecoration(labelText: 'Date (YYYY-MM-DD)'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: timeCtrl,
                        decoration: const InputDecoration(labelText: 'Time'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: locCtrl,
                  decoration: const InputDecoration(labelText: 'Location'),
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  children: ['date', 'trip', 'errand', 'milestone']
                      .map(
                        (cat) => ChoiceChip(
                          label: Text(cat[0].toUpperCase() + cat.substring(1)),
                          selected: category == cat,
                          onSelected: (_) => setSheetState(() => category = cat),
                        ),
                      )
                      .toList(),
                ),
                const SizedBox(height: 18),
                FilledButton(
                  onPressed: () async {
                    if (titleCtrl.text.trim().isEmpty) return;
                    Navigator.pop(ctx);
                    try {
                      await ref.read(ourlyRepositoryProvider).addPlan(
                            space: widget.space,
                            title: titleCtrl.text,
                            description: descCtrl.text,
                            scheduledDate: dateCtrl.text,
                            scheduledTime: timeCtrl.text,
                            location: locCtrl.text,
                            category: category,
                          );
                    } catch (e) {
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('Could not save plan: $e')),
                        );
                      }
                    }
                  },
                  child: const Text('Save Plan'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final plansAsync = ref.watch(plansProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        heroTag: 'add_plan_fab',
        onPressed: _openAddPlanSheet,
        icon: const Icon(Icons.add_rounded),
        label: const Text('Add Plan'),
      ),
      body: Column(
        children: [
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: _categories.map((cat) {
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: FilterChip(
                    selected: _filter == cat,
                    label: Text(cat[0].toUpperCase() + cat.substring(1)),
                    onSelected: (_) => setState(() => _filter = cat),
                  ),
                );
              }).toList(),
            ),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: plansAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => Padding(
                padding: const EdgeInsets.all(16),
                child: ErrorBanner(message: 'Plans error: $e'),
              ),
              data: (plans) {
                final filtered = _filter == 'all'
                    ? plans
                    : plans.where((p) => p.category == _filter).toList();
                if (filtered.isEmpty) {
                  return OurlyEmptyState(
                    icon: Icons.event_available_outlined,
                    title: 'No plans yet',
                    subtitle:
                        'Add upcoming dates, weekend trips, or little errands to look forward to together.',
                    actionLabel: 'Create First Plan',
                    onAction: _openAddPlanSheet,
                  );
                }
                return ListView.separated(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 96),
                  itemCount: filtered.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 12),
                  itemBuilder: (context, index) {
                    final plan = filtered[index];
                    return EditorialCard(
                      padding: const EdgeInsets.all(14),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Checkbox(
                            value: plan.completed,
                            onChanged: (_) => ref
                                .read(ourlyRepositoryProvider)
                                .togglePlanCompleted(widget.space.id, plan),
                          ),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  plan.title,
                                  style: Theme.of(context)
                                      .textTheme
                                      .titleMedium
                                      ?.copyWith(
                                        decoration: plan.completed
                                            ? TextDecoration.lineThrough
                                            : null,
                                      ),
                                ),
                                if (plan.description.isNotEmpty) ...[
                                  const SizedBox(height: 4),
                                  Text(
                                    plan.description,
                                    style:
                                        Theme.of(context).textTheme.bodySmall,
                                  ),
                                ],
                                const SizedBox(height: 8),
                                Wrap(
                                  spacing: 8,
                                  runSpacing: 4,
                                  children: [
                                    _PlanMetaPill(
                                      icon: Icons.calendar_today_rounded,
                                      label: plan.scheduledTime.isNotEmpty
                                          ? '${plan.scheduledDate} · ${plan.scheduledTime}'
                                          : plan.scheduledDate,
                                    ),
                                    if (plan.location.isNotEmpty)
                                      _PlanMetaPill(
                                        icon: Icons.place_outlined,
                                        label: plan.location,
                                      ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                          IconButton(
                            tooltip: 'Delete plan',
                            icon: Icon(
                              Icons.delete_outline_rounded,
                              color: scheme.onSurfaceVariant,
                            ),
                            onPressed: () => ref
                                .read(ourlyRepositoryProvider)
                                .deletePlan(widget.space.id, plan.id),
                          ),
                        ],
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _PlanMetaPill extends StatelessWidget {
  const _PlanMetaPill({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHigh,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: scheme.primary),
          const SizedBox(width: 4),
          Text(label, style: Theme.of(context).textTheme.labelSmall),
        ],
      ),
    );
  }
}
