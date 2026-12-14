import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';

import '../models/ourly_models.dart';
import '../providers/ourly_providers.dart';
import '../widgets/ourly_widgets.dart';

class AnniversariesScreen extends ConsumerWidget {
  const AnniversariesScreen({super.key, required this.space});

  final CoupleSpace space;

  void _openAddDialog(BuildContext context, WidgetRef ref) {
    final titleCtrl = TextEditingController();
    final dateCtrl = TextEditingController(text: todayIsoDate());
    final noteCtrl = TextEditingController();
    var recurrence = 'yearly';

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
                  'New Milestone',
                  style: Theme.of(ctx).textTheme.titleLarge,
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: titleCtrl,
                  textCapitalization: TextCapitalization.sentences,
                  decoration: const InputDecoration(
                    labelText: 'Title',
                    hintText: 'e.g. First Coffee Date',
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: dateCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Date (YYYY-MM-DD)',
                  ),
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  children: ['yearly', 'monthly', 'once']
                      .map(
                        (r) => ChoiceChip(
                          label: Text(r[0].toUpperCase() + r.substring(1)),
                          selected: recurrence == r,
                          onSelected: (_) => setSheetState(() => recurrence = r),
                        ),
                      )
                      .toList(),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: noteCtrl,
                  decoration: const InputDecoration(labelText: 'Note (optional)'),
                ),
                const SizedBox(height: 18),
                FilledButton(
                  onPressed: () async {
                    if (titleCtrl.text.trim().isEmpty) return;
                    Navigator.pop(ctx);
                    try {
                      await ref.read(ourlyRepositoryProvider).addAnniversary(
                            space: space,
                            title: titleCtrl.text,
                            dateIso: dateCtrl.text,
                            recurrence: recurrence,
                            note: noteCtrl.text,
                          );
                    } catch (e) {
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('Could not add milestone: $e')),
                        );
                      }
                    }
                  },
                  child: const Text('Save Milestone'),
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
    final days = computeDaysTogether(space.relationshipStartDate);
    final itemsAsync = ref.watch(anniversariesProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(title: const Text('Milestones & Countdowns')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openAddDialog(context, ref),
        icon: const Icon(Icons.add_rounded),
        label: const Text('Add Milestone'),
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 680),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 96),
            children: [
              EditorialCard(
                color: scheme.primaryContainer.withValues(alpha: 0.55),
                child: Column(
                  children: [
                    Text(
                      '${days.totalDays} days',
                      style: Theme.of(context)
                          .textTheme
                          .displayLarge
                          ?.copyWith(color: scheme.primary),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${days.subtitle} · Since ${space.relationshipStartDate}',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              itemsAsync.when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (e, _) => ErrorBanner(message: '$e'),
                data: (items) {
                  if (items.isEmpty) {
                    return OurlyEmptyState(
                      icon: Icons.cake_outlined,
                      title: 'No milestones yet',
                      subtitle:
                          'Add anniversaries, monthsaries, birthdays, or your next reunion date.',
                      actionLabel: 'Add Milestone',
                      onAction: () => _openAddDialog(context, ref),
                    );
                  }
                  return Column(
                    children: items.map((item) {
                      final countdown =
                          nextOccurrenceDays(item.dateIso, item.recurrence);
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: EditorialCard(
                          child: Row(
                            children: [
                              Container(
                                width: 64,
                                padding: const EdgeInsets.symmetric(vertical: 10),
                                decoration: BoxDecoration(
                                  color: scheme.secondaryContainer,
                                  borderRadius: BorderRadius.circular(16),
                                ),
                                child: Column(
                                  children: [
                                    Text(
                                      countdown == null
                                          ? 'Past'
                                          : (countdown == 0
                                              ? 'Today'
                                              : '${countdown}d'),
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleMedium
                                          ?.copyWith(
                                            color: scheme.onSecondaryContainer,
                                          ),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      item.title,
                                      style:
                                          Theme.of(context).textTheme.titleMedium,
                                    ),
                                    Text(
                                      '${item.dateIso} · ${item.recurrence}',
                                      style:
                                          Theme.of(context).textTheme.bodySmall,
                                    ),
                                    if (item.note.isNotEmpty) ...[
                                      const SizedBox(height: 4),
                                      Text(
                                        item.note,
                                        style: Theme.of(context)
                                            .textTheme
                                            .bodySmall,
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                              IconButton(
                                tooltip: 'Delete milestone',
                                icon: const Icon(Icons.delete_outline_rounded),
                                onPressed: () => ref
                                    .read(ourlyRepositoryProvider)
                                    .deleteAnniversary(space.id, item.id),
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

/// Saved Spots & Home Locations editor launched from the Live Map's "Save spot? >" chip.
class SavedSpotsScreen extends ConsumerStatefulWidget {
  const SavedSpotsScreen({
    super.key,
    required this.space,
    required this.myUid,
  });

  final CoupleSpace space;
  final String myUid;

  @override
  ConsumerState<SavedSpotsScreen> createState() => _SavedSpotsScreenState();
}

class _SavedSpotsScreenState extends ConsumerState<SavedSpotsScreen> {
  late final TextEditingController _labelCtrl;
  late final TextEditingController _latCtrl;
  late final TextEditingController _lngCtrl;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    final myLoc = widget.space.locationFor(widget.myUid);
    _labelCtrl = TextEditingController(text: myLoc?.label ?? '');
    _latCtrl = TextEditingController(
      text: myLoc != null ? myLoc.lat.toStringAsFixed(5) : '',
    );
    _lngCtrl = TextEditingController(
      text: myLoc != null ? myLoc.lng.toStringAsFixed(5) : '',
    );
  }

  @override
  void dispose() {
    _labelCtrl.dispose();
    _latCtrl.dispose();
    _lngCtrl.dispose();
    super.dispose();
  }

  Future<void> _useCurrentGps() async {
    setState(() => _busy = true);
    try {
      var perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) {
        perm = await Geolocator.requestPermission();
      }
      if (perm != LocationPermission.always &&
          perm != LocationPermission.whileInUse) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Location permission is required for GPS pinning.'),
            ),
          );
        }
        return;
      }
      final pos = await Geolocator.getCurrentPosition();
      if (!mounted) return;
      setState(() {
        _latCtrl.text = pos.latitude.toStringAsFixed(5);
        _lngCtrl.text = pos.longitude.toStringAsFixed(5);
        if (_labelCtrl.text.trim().isEmpty) _labelCtrl.text = 'My Spot';
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not read GPS: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _saveSpot() async {
    final lat = double.tryParse(_latCtrl.text.trim());
    final lng = double.tryParse(_lngCtrl.text.trim());
    if (lat == null || lng == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter valid latitude and longitude.')),
      );
      return;
    }
    setState(() => _busy = true);
    try {
      await ref.read(ourlyRepositoryProvider).updateHomeLocation(
            space: widget.space,
            targetUid: widget.myUid,
            label: _labelCtrl.text,
            lat: lat,
            lng: lng,
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Saved your spot to the live map!')),
        );
        Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not save spot: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final liveSpace =
        ref.watch(activeSpaceProvider).valueOrNull ?? widget.space;
    final partnerUid = liveSpace.partnerUidFor(widget.myUid);
    final myLoc = liveSpace.locationFor(widget.myUid);
    final partnerLoc = liveSpace.locationFor(partnerUid);
    final distKm = (myLoc != null && partnerLoc != null)
        ? haversineKm(myLoc, partnerLoc)
        : null;

    return Scaffold(
      appBar: AppBar(title: const Text('Saved Spots & Distance')),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 640),
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              if (distKm != null) ...[
                EditorialCard(
                  color: Theme.of(context)
                      .colorScheme
                      .primaryContainer
                      .withValues(alpha: 0.5),
                  child: Column(
                    children: [
                      Text(
                        '${distKm.toStringAsFixed(1)} km apart',
                        style: Theme.of(context).textTheme.headlineMedium,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${myLoc!.label} ↔ ${partnerLoc!.label}',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
              ],
              EditorialCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      'Update your spot',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    const SizedBox(height: 12),
                    OutlinedButton.icon(
                      onPressed: _busy ? null : _useCurrentGps,
                      icon: const Icon(Icons.my_location_rounded),
                      label: const Text('Use Current GPS Coordinates'),
                    ),
                    const SizedBox(height: 14),
                    TextField(
                      controller: _labelCtrl,
                      textCapitalization: TextCapitalization.words,
                      decoration: const InputDecoration(
                        labelText: 'Spot label',
                        hintText: 'e.g. Bacolod, Home, Favorite Cafe',
                      ),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _latCtrl,
                            keyboardType: const TextInputType.numberWithOptions(
                              decimal: true,
                              signed: true,
                            ),
                            decoration:
                                const InputDecoration(labelText: 'Latitude'),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: TextField(
                            controller: _lngCtrl,
                            keyboardType: const TextInputType.numberWithOptions(
                              decimal: true,
                              signed: true,
                            ),
                            decoration:
                                const InputDecoration(labelText: 'Longitude'),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 18),
                    FilledButton(
                      onPressed: _busy ? null : _saveSpot,
                      child: const Text('Save to Map'),
                    ),
                  ],
                ),
              ),
              if (partnerLoc != null) ...[
                const SizedBox(height: 16),
                EditorialCard(
                  child: ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: PartnerAvatar(
                      name: widget.space.partnerName(widget.myUid),
                      photoBase64: widget.space.partnerAvatar(widget.myUid),
                    ),
                    title: Text(
                      '${widget.space.partnerName(widget.myUid)} · ${partnerLoc.label}',
                    ),
                    subtitle: Text(
                      '${partnerLoc.lat.toStringAsFixed(4)}, ${partnerLoc.lng.toStringAsFixed(4)}',
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
