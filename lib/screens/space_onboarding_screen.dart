import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../models/ourly_models.dart';
import '../providers/ourly_providers.dart';
import '../widgets/ourly_widgets.dart';

class SpaceOnboardingScreen extends ConsumerStatefulWidget {
  const SpaceOnboardingScreen({super.key});

  @override
  ConsumerState<SpaceOnboardingScreen> createState() =>
      _SpaceOnboardingScreenState();
}

class _SpaceOnboardingScreenState extends ConsumerState<SpaceOnboardingScreen> {
  bool _createMode = true;
  bool _submitting = false;
  String? _error;

  late final TextEditingController _nameController;
  final _spaceNameController = TextEditingController(text: 'Our Space');
  final _startDateController = TextEditingController(text: todayIsoDate());
  final _inviteCodeController = TextEditingController();

  @override
  void initState() {
    super.initState();
    final initialName =
        ref.read(userProfileProvider).valueOrNull?.displayName ??
            ref.read(authStateProvider).valueOrNull?.displayName ??
            '';
    _nameController = TextEditingController(text: initialName);
  }

  @override
  void dispose() {
    _nameController.dispose();
    _spaceNameController.dispose();
    _startDateController.dispose();
    _inviteCodeController.dispose();
    super.dispose();
  }

  Future<void> _pickStartDate() async {
    final parsed = parseIsoDate(_startDateController.text) ?? DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: parsed,
      firstDate: DateTime(1970),
      lastDate: DateTime.now(),
    );
    if (picked != null && mounted) {
      final iso =
          '${picked.year.toString().padLeft(4, '0')}-${picked.month.toString().padLeft(2, '0')}-${picked.day.toString().padLeft(2, '0')}';
      setState(() => _startDateController.text = iso);
    }
  }

  Future<void> _submit() async {
    setState(() {
      _submitting = true;
      _error = null;
    });
    try {
      final repo = ref.read(ourlyRepositoryProvider);
      if (_createMode) {
        await repo.createCoupleSpace(
          displayName: _nameController.text,
          spaceName: _spaceNameController.text,
          relationshipStartDate: _startDateController.text,
        );
      } else {
        await repo.joinSpaceByInviteCode(
          rawCode: _inviteCodeController.text,
          displayName: _nameController.text,
        );
      }
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Ourly'),
        actions: [
          TextButton.icon(
            onPressed: () => ref.read(ourlyRepositoryProvider).signOut(),
            icon: const Icon(Icons.logout_rounded, size: 18),
            label: const Text('Sign out'),
          ),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 480),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Begin your shared space',
                    style: textTheme.headlineMedium,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Create a fresh corner for two and invite your partner, or join with their 6-character code.',
                    style: textTheme.bodyMedium?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: 20),
                  SegmentedButton<bool>(
                    segments: const [
                      ButtonSegment(
                        value: true,
                        label: Text('Create Space'),
                        icon: Icon(Icons.favorite_outline_rounded),
                      ),
                      ButtonSegment(
                        value: false,
                        label: Text('Join with Code'),
                        icon: Icon(Icons.key_rounded),
                      ),
                    ],
                    selected: {_createMode},
                    onSelectionChanged: (sel) =>
                        setState(() => _createMode = sel.first),
                  ),
                  const SizedBox(height: 20),
                  EditorialCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        TextField(
                          controller: _nameController,
                          textCapitalization: TextCapitalization.words,
                          decoration: const InputDecoration(
                            labelText: 'Your display name',
                            prefixIcon: Icon(Icons.person_outline_rounded),
                          ),
                        ),
                        const SizedBox(height: 16),
                        if (_createMode) ...[
                          TextField(
                            controller: _spaceNameController,
                            textCapitalization: TextCapitalization.words,
                            decoration: const InputDecoration(
                              labelText: 'Space name',
                              hintText: 'e.g. Maya & Theo',
                              prefixIcon: Icon(Icons.home_outlined),
                            ),
                          ),
                          const SizedBox(height: 16),
                          TextField(
                            controller: _startDateController,
                            readOnly: true,
                            onTap: _pickStartDate,
                            decoration: const InputDecoration(
                              labelText: 'Together since (YYYY-MM-DD)',
                              prefixIcon: Icon(Icons.calendar_today_rounded),
                              suffixIcon: Icon(Icons.edit_calendar_rounded),
                            ),
                          ),
                        ] else ...[
                          TextField(
                            controller: _inviteCodeController,
                            textCapitalization: TextCapitalization.characters,
                            maxLength: 6,
                            decoration: const InputDecoration(
                              labelText: '6-character invite code',
                              hintText: 'ABC123',
                              prefixIcon: Icon(Icons.vpn_key_outlined),
                            ),
                          ),
                        ],
                        if (_error != null) ...[
                          const SizedBox(height: 12),
                          ErrorBanner(message: _error!),
                        ],
                        const SizedBox(height: 20),
                        FilledButton(
                          onPressed: _submitting ? null : _submit,
                          child: _submitting
                              ? SizedBox(
                                  height: 20,
                                  width: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2.4,
                                    color: scheme.onPrimary,
                                  ),
                                )
                              : Text(
                                  _createMode
                                      ? 'Create Private Space'
                                      : 'Join Partner Space',
                                ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
