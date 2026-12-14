import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../data/ourly_repository.dart';
import '../models/ourly_models.dart';

// --- CORE SERVICES ---

final firebaseAuthProvider = Provider<FirebaseAuth>(
  (ref) => FirebaseAuth.instance,
);

final ourlyRepositoryProvider = Provider<OurlyRepository>(
  (ref) => OurlyRepository(auth: ref.watch(firebaseAuthProvider)),
);

final authStateProvider = StreamProvider<User?>(
  (ref) => ref.watch(firebaseAuthProvider).authStateChanges(),
);

// --- THEME PREFERENCE (Light / Dark / System) ---

class ThemeModeNotifier extends Notifier<ThemeMode> {
  static const _prefKey = 'ourly_theme_mode';

  @override
  ThemeMode build() {
    _loadSaved();
    return ThemeMode.system;
  }

  Future<void> _loadSaved() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getString(_prefKey);
    if (saved == 'light') {
      state = ThemeMode.light;
    } else if (saved == 'dark') {
      state = ThemeMode.dark;
    } else {
      state = ThemeMode.system;
    }
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    state = mode;
    final prefs = await SharedPreferences.getInstance();
    final value = switch (mode) {
      ThemeMode.light => 'light',
      ThemeMode.dark => 'dark',
      ThemeMode.system => 'system',
    };
    await prefs.setString(_prefKey, value);
  }
}

final themeModeProvider = NotifierProvider<ThemeModeNotifier, ThemeMode>(
  ThemeModeNotifier.new,
);

// --- REALTIME USER PROFILE & COUPLE SPACE STREAMS ---

final userProfileProvider = StreamProvider<UserProfile?>((ref) {
  final authUser = ref.watch(authStateProvider).valueOrNull;
  if (authUser == null) return Stream.value(null);
  return ref.watch(ourlyRepositoryProvider).observeUserProfile(authUser.uid);
});

final activeSpaceIdProvider = Provider<String?>((ref) {
  final profile = ref.watch(userProfileProvider).valueOrNull;
  final id = profile?.activeSpaceId ?? '';
  return id.isNotEmpty ? id : null;
});

final activeSpaceProvider = StreamProvider<CoupleSpace?>((ref) {
  final spaceId = ref.watch(activeSpaceIdProvider);
  if (spaceId == null) return Stream.value(null);
  final repo = ref.watch(ourlyRepositoryProvider);
  return repo.observeSpace(spaceId).map((space) {
    if (space != null && space.memberUids.length == 2) {
      // Background sync for any single-member documents created before partner joined
      repo.syncSubcollectionMembers(space);
    }
    return space;
  });
});

// --- SUBCOLLECTION STREAMS (auto-disposed when space changes or user signs out) ---

final messagesProvider = StreamProvider<List<ChatMessage>>((ref) {
  final spaceId = ref.watch(activeSpaceIdProvider);
  if (spaceId == null) return Stream.value(const []);
  return ref.watch(ourlyRepositoryProvider).observeMessages(spaceId);
});

final plansProvider = StreamProvider<List<SharedPlan>>((ref) {
  final spaceId = ref.watch(activeSpaceIdProvider);
  if (spaceId == null) return Stream.value(const []);
  return ref.watch(ourlyRepositoryProvider).observePlans(spaceId);
});

final notesProvider = StreamProvider<List<SharedNote>>((ref) {
  final spaceId = ref.watch(activeSpaceIdProvider);
  if (spaceId == null) return Stream.value(const []);
  return ref.watch(ourlyRepositoryProvider).observeNotes(spaceId);
});

final memoriesProvider = StreamProvider<List<SharedMemory>>((ref) {
  final spaceId = ref.watch(activeSpaceIdProvider);
  if (spaceId == null) return Stream.value(const []);
  return ref.watch(ourlyRepositoryProvider).observeMemories(spaceId);
});

final anniversariesProvider = StreamProvider<List<AnniversaryItem>>((ref) {
  final spaceId = ref.watch(activeSpaceIdProvider);
  if (spaceId == null) return Stream.value(const []);
  return ref.watch(ourlyRepositoryProvider).observeAnniversaries(spaceId);
});

final activitiesProvider = StreamProvider<List<CoupleActivity>>((ref) {
  final spaceId = ref.watch(activeSpaceIdProvider);
  if (spaceId == null) return Stream.value(const []);
  return ref.watch(ourlyRepositoryProvider).observeActivities(spaceId);
});

final notificationsProvider = StreamProvider<List<SpaceNotification>>((ref) {
  final spaceId = ref.watch(activeSpaceIdProvider);
  if (spaceId == null) return Stream.value(const []);
  return ref.watch(ourlyRepositoryProvider).observeNotifications(spaceId);
});

final unreadNotificationCountProvider = Provider<int>((ref) {
  final uid = ref.watch(authStateProvider).valueOrNull?.uid;
  if (uid == null) return 0;
  final items = ref.watch(notificationsProvider).valueOrNull ?? const [];
  return items.where((n) => n.isUnreadFor(uid)).length;
});
