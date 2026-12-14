import 'package:firebase_app_check/firebase_app_check.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'firebase_options.dart';
import 'models/ourly_models.dart';
import 'providers/ourly_providers.dart';
import 'screens/ai_companion_screen.dart';
import 'screens/anniversaries_and_spots_screens.dart';
import 'screens/auth_screen.dart';
import 'screens/chat_screen.dart';
import 'screens/live_map_home_screen.dart';
import 'screens/notifications_and_settings_screens.dart';
import 'screens/quick_snap_camera_screen.dart';
import 'screens/shared_hub_screen.dart';
import 'screens/space_onboarding_screen.dart';
import 'screens/us_dashboard_screen.dart';
import 'screens/watch_together_screen.dart';
import 'theme/ourly_theme.dart';
import 'widgets/ourly_widgets.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(
    options: DefaultFirebaseOptions.currentPlatform,
  );
  try {
    await FirebaseAppCheck.instance.activate(
      providerAndroid: kDebugMode
          ? const AndroidDebugProvider()
          : const AndroidPlayIntegrityProvider(),
      providerApple: kDebugMode
          ? const AppleDebugProvider()
          : const AppleAppAttestProvider(),
    );
  } catch (_) {
    // Allow app boot even before local App Check debug token is registered
  }
  runApp(const ProviderScope(child: OurlyApp()));
}

class OurlyApp extends ConsumerWidget {
  const OurlyApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final themeMode = ref.watch(themeModeProvider);
    return MaterialApp(
      title: 'Ourly',
      debugShowCheckedModeBanner: false,
      theme: OurlyTheme.light(),
      darkTheme: OurlyTheme.dark(),
      themeMode: themeMode,
      home: const _OurlyRootGate(),
    );
  }
}

class _OurlyRootGate extends ConsumerWidget {
  const _OurlyRootGate();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authAsync = ref.watch(authStateProvider);
    return authAsync.when(
      loading: () => const _SplashLoader(),
      error: (e, _) => Scaffold(
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: ErrorBanner(message: 'Authentication error: $e'),
          ),
        ),
      ),
      data: (user) {
        if (user == null) return const AuthScreen();
        final profileAsync = ref.watch(userProfileProvider);
        return profileAsync.when(
          loading: () => const _SplashLoader(),
          error: (e, _) => Scaffold(
            body: Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: ErrorBanner(message: 'Could not load profile: $e'),
              ),
            ),
          ),
          data: (profile) {
            if (profile == null || profile.activeSpaceId.isEmpty) {
              return const SpaceOnboardingScreen();
            }
            final spaceAsync = ref.watch(activeSpaceProvider);
            return spaceAsync.when(
              loading: () => const _SplashLoader(),
              error: (e, _) => Scaffold(
                body: Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: ErrorBanner(message: 'Could not load space: $e'),
                  ),
                ),
              ),
              data: (space) {
                if (space == null) return const SpaceOnboardingScreen();
                return _OurlyMainShell(space: space, myUid: user.uid);
              },
            );
          },
        );
      },
    );
  }
}

class _OurlyMainShell extends StatefulWidget {
  const _OurlyMainShell({
    required this.space,
    required this.myUid,
  });

  final CoupleSpace space;
  final String myUid;

  @override
  State<_OurlyMainShell> createState() => _OurlyMainShellState();
}

class _OurlyMainShellState extends State<_OurlyMainShell> {
  int _selectedIndex = 0;

  void _push(Widget page) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => page),
    );
  }

  void _openSettings() => _push(
        SettingsScreen(space: widget.space, myUid: widget.myUid),
      );

  void _openNotifications() => _push(
        NotificationsScreen(space: widget.space, myUid: widget.myUid),
      );

  void _openAnniversaries() => _push(
        AnniversariesScreen(space: widget.space),
      );

  void _openSavedSpots() => _push(
        SavedSpotsScreen(space: widget.space, myUid: widget.myUid),
      );

  void _openQuickSnap() => _push(
        QuickSnapCameraScreen(space: widget.space, myUid: widget.myUid),
      );

  void _openWatchTogether() => _push(
        WatchTogetherScreen(space: widget.space, myUid: widget.myUid),
      );

  void _openAiCompanion() => _push(
        OurlyAiCompanionScreen(space: widget.space, myUid: widget.myUid),
      );

  @override
  Widget build(BuildContext context) {
    final destinations = const [
      (
        icon: Icons.explore_outlined,
        selectedIcon: Icons.explore_rounded,
        label: 'Home',
      ),
      (
        icon: Icons.favorite_outline_rounded,
        selectedIcon: Icons.favorite_rounded,
        label: 'Us',
      ),
      (
        icon: Icons.chat_bubble_outline_rounded,
        selectedIcon: Icons.chat_bubble_rounded,
        label: 'Chat',
      ),
      (
        icon: Icons.collections_bookmark_outlined,
        selectedIcon: Icons.collections_bookmark_rounded,
        label: 'Shared',
      ),
    ];

    final currentScreen = switch (_selectedIndex) {
      0 => LiveMapHomeScreen(
          space: widget.space,
          myUid: widget.myUid,
          onOpenSettings: _openSettings,
          onOpenNotifications: _openNotifications,
          onOpenAnniversaries: _openAnniversaries,
          onOpenSavedSpots: _openSavedSpots,
          onOpenQuickSnap: _openQuickSnap,
        ),
      1 => UsDashboardScreen(
          space: widget.space,
          myUid: widget.myUid,
          onOpenAnniversaries: _openAnniversaries,
          onOpenWatchTogether: _openWatchTogether,
          onOpenAiCompanion: _openAiCompanion,
          onOpenNotifications: _openNotifications,
          onOpenSettings: _openSettings,
        ),
      2 => ChatScreen(
          space: widget.space,
          myUid: widget.myUid,
          onOpenQuickSnap: _openQuickSnap,
        ),
      _ => SharedHubScreen(
          space: widget.space,
          myUid: widget.myUid,
          onOpenQuickSnap: _openQuickSnap,
        ),
    };

    return LayoutBuilder(
      builder: (context, constraints) {
        final useRail = constraints.maxWidth >= 700;
        if (useRail) {
          return Scaffold(
            body: Row(
              children: [
                NavigationRail(
                  selectedIndex: _selectedIndex,
                  onDestinationSelected: (i) =>
                      setState(() => _selectedIndex = i),
                  labelType: NavigationRailLabelType.all,
                  destinations: destinations
                      .map(
                        (d) => NavigationRailDestination(
                          icon: Icon(d.icon),
                          selectedIcon: Icon(d.selectedIcon),
                          label: Text(d.label),
                        ),
                      )
                      .toList(),
                ),
                const VerticalDivider(width: 1),
                Expanded(child: currentScreen),
              ],
            ),
          );
        }

        return Scaffold(
          body: currentScreen,
          bottomNavigationBar: NavigationBar(
            selectedIndex: _selectedIndex,
            onDestinationSelected: (i) => setState(() => _selectedIndex = i),
            destinations: destinations
                .map(
                  (d) => NavigationDestination(
                    icon: Icon(d.icon),
                    selectedIcon: Icon(d.selectedIcon),
                    label: d.label,
                  ),
                )
                .toList(),
          ),
        );
      },
    );
  }
}

class _SplashLoader extends StatelessWidget {
  const _SplashLoader();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(24),
              child: Image.asset(
                'assets/images/app_icon.png',
                width: 72,
                height: 72,
              ),
            ),
            const SizedBox(height: 16),
            const CircularProgressIndicator(),
          ],
        ),
      ),
    );
  }
}
