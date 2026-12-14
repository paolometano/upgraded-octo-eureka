import 'package:flutter/material.dart';

import '../models/ourly_models.dart';
import 'memories_section.dart';
import 'notes_section.dart';
import 'plans_section.dart';

enum SharedHubTab { plans, notes, memories }

/// Unified "Shared" tab merging Plans, Notes, and Memories under a clean
/// 3-way Material 3 segmented switcher.
class SharedHubScreen extends StatefulWidget {
  const SharedHubScreen({
    super.key,
    required this.space,
    required this.myUid,
    required this.onOpenQuickSnap,
    this.initialTab = SharedHubTab.plans,
  });

  final CoupleSpace space;
  final String myUid;
  final VoidCallback onOpenQuickSnap;
  final SharedHubTab initialTab;

  @override
  State<SharedHubScreen> createState() => _SharedHubScreenState();
}

class _SharedHubScreenState extends State<SharedHubScreen> {
  late SharedHubTab _selectedTab;

  @override
  void initState() {
    super.initState();
    _selectedTab = widget.initialTab;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Shared'),
        actions: [
          if (_selectedTab == SharedHubTab.memories)
            IconButton(
              tooltip: 'Quick Snap Memory',
              onPressed: widget.onOpenQuickSnap,
              icon: const Icon(Icons.photo_camera_outlined),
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
                  child: SegmentedButton<SharedHubTab>(
                    segments: const [
                      ButtonSegment(
                        value: SharedHubTab.plans,
                        label: Text('Plans'),
                        icon: Icon(Icons.event_note_outlined),
                      ),
                      ButtonSegment(
                        value: SharedHubTab.notes,
                        label: Text('Notes'),
                        icon: Icon(Icons.sticky_note_2_outlined),
                      ),
                      ButtonSegment(
                        value: SharedHubTab.memories,
                        label: Text('Memories'),
                        icon: Icon(Icons.photo_album_outlined),
                      ),
                    ],
                    selected: {_selectedTab},
                    onSelectionChanged: (sel) =>
                        setState(() => _selectedTab = sel.first),
                  ),
                ),
              ),
              Expanded(
                child: switch (_selectedTab) {
                  SharedHubTab.plans => PlansSection(space: widget.space),
                  SharedHubTab.notes => NotesSection(space: widget.space),
                  SharedHubTab.memories => MemoriesSection(
                      space: widget.space,
                      onOpenQuickSnap: widget.onOpenQuickSnap,
                    ),
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
