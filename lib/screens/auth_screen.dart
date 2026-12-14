import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../providers/ourly_providers.dart';
import '../widgets/ourly_widgets.dart';

class AuthScreen extends ConsumerStatefulWidget {
  const AuthScreen({super.key});

  @override
  ConsumerState<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends ConsumerState<AuthScreen> {
  bool _signingIn = false;
  String? _errorMessage;

  Future<void> _handleGoogleSignIn() async {
    setState(() {
      _signingIn = true;
      _errorMessage = null;
    });
    try {
      final result =
          await ref.read(ourlyRepositoryProvider).signInWithGoogle();
      if (!mounted) return;
      if (result == null) {
        setState(() {
          _errorMessage =
              'Google Sign-In was cancelled. Please select a Google account to continue.';
        });
      }
    } catch (e) {
      if (!mounted) return;
      final raw = e.toString();
      final hint = raw.contains('ApiException: 10') || raw.contains('reauth')
          ? 'Google Sign-In failed ($raw). Verify your SHA-1 fingerprint (Android) or GoogleService-Info.plist URL scheme (iOS) in Firebase Console.'
          : 'Google Sign-In failed: $raw';
      setState(() => _errorMessage = hint);
    } finally {
      if (mounted) setState(() => _signingIn = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 460),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(28),
                    child: AspectRatio(
                      aspectRatio: 16 / 10,
                      child: Image.asset(
                        'assets/images/welcome_hero.jpg',
                        fit: BoxFit.cover,
                      ),
                    ),
                  ),
                  const SizedBox(height: 24),
                  Text(
                    'Your quiet corner for two',
                    textAlign: TextAlign.center,
                    style: textTheme.headlineMedium,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Share daily notes, live chat, milestones, live distance, and memories together.',
                    textAlign: TextAlign.center,
                    style: textTheme.bodyMedium?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: 24),
                  const _FeatureTile(
                    icon: Icons.chat_bubble_outline_rounded,
                    title: 'Private shared chat & nudges',
                    subtitle: 'Replies, reactions, Quick Snap photos, and mood check-ins',
                  ),
                  const SizedBox(height: 12),
                  const _FeatureTile(
                    icon: Icons.menu_book_rounded,
                    title: 'Plans, notes & keepsake memories',
                    subtitle: 'Collect your dates, letters, and milestones in one place',
                  ),
                  const SizedBox(height: 12),
                  const _FeatureTile(
                    icon: Icons.location_on_outlined,
                    title: 'Stay close across any distance',
                    subtitle: 'Live GPS partner map, countdowns, AI Companion, and Watch Together',
                  ),
                  const SizedBox(height: 24),
                  if (_errorMessage != null) ...[
                    ErrorBanner(message: _errorMessage!),
                    const SizedBox(height: 16),
                  ],
                  FilledButton(
                    onPressed: _signingIn ? null : _handleGoogleSignIn,
                    child: _signingIn
                        ? SizedBox(
                            height: 22,
                            width: 22,
                            child: CircularProgressIndicator(
                              strokeWidth: 2.4,
                              color: scheme.onPrimary,
                            ),
                          )
                        : const Text('Continue with Google'),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'Sign in with Google to create or join your private two-partner space.',
                    textAlign: TextAlign.center,
                    style: textTheme.bodySmall,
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

class _FeatureTile extends StatelessWidget {
  const _FeatureTile({
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  final IconData icon;
  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return EditorialCard(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      radius: 20,
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: scheme.primaryContainer,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: scheme.primary, size: 22),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: textTheme.titleSmall),
                const SizedBox(height: 2),
                Text(
                  subtitle,
                  style: textTheme.bodySmall,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
