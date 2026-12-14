import 'dart:math';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:google_sign_in/google_sign_in.dart';

import '../firebase_options.dart';
import '../models/ourly_models.dart';

/// Auth + Cloud Firestore repository wired directly to Ourly's live named database
/// (`ai-studio-android-ourly-71eb30f4-da91-40a3-bf88-281dfc6ad0b1`).
class OurlyRepository {
  OurlyRepository({
    FirebaseFirestore? db,
    FirebaseAuth? auth,
    GoogleSignIn? googleSignIn,
  })  : _db = db ??
            FirebaseFirestore.instanceFor(
              app: Firebase.app(),
              databaseId: DefaultFirebaseOptions.firestoreDatabaseId,
            ),
        _auth = auth ?? FirebaseAuth.instance,
        _googleSignIn = googleSignIn ??
            GoogleSignIn(
              serverClientId: DefaultFirebaseOptions.googleServerClientId,
            );

  final FirebaseFirestore _db;
  final FirebaseAuth _auth;
  final GoogleSignIn _googleSignIn;

  String _requireUid() {
    final uid = _auth.currentUser?.uid;
    if (uid == null || uid.isEmpty) {
      throw StateError('Please sign in with Google before continuing.');
    }
    return uid;
  }

  String _defaultDisplayName() {
    final name = _auth.currentUser?.displayName?.trim() ?? '';
    if (name.isEmpty) return 'Partner';
    return name.length > 60 ? name.substring(0, 60) : name;
  }

  // --- AUTHENTICATION ---

  Future<UserCredential?> signInWithGoogle() async {
    final googleUser = await _googleSignIn.signIn();
    if (googleUser == null) {
      return null; // User cancelled account picker
    }
    final googleAuth = await googleUser.authentication;
    final credential = GoogleAuthProvider.credential(
      accessToken: googleAuth.accessToken,
      idToken: googleAuth.idToken,
    );
    final userCred = await _auth.signInWithCredential(credential);
    await ensureUserProfile();
    return userCred;
  }

  Future<void> signOut() async {
    try {
      await _googleSignIn.signOut();
    } catch (_) {
      // Ignore if Google session was already cleared
    }
    await _auth.signOut();
  }

  // --- USER PROFILE ---

  Stream<UserProfile?> observeUserProfile(String uid) {
    final current = _auth.currentUser?.uid;
    if (current == null || current != uid) {
      return const Stream.empty();
    }
    return _db.collection('users').doc(uid).snapshots().map(
          (snap) => snap.exists ? UserProfile.fromDoc(snap) : null,
        );
  }

  Future<UserProfile> ensureUserProfile() async {
    final uid = _requireUid();
    final ref = _db.collection('users').doc(uid);
    final snap = await ref.get();
    if (snap.exists) {
      return UserProfile.fromDoc(snap);
    }
    final name = _defaultDisplayName();
    await ref.set({
      'userId': uid,
      'displayName': name,
      'notificationsEnabled': true,
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
    return UserProfile(
      id: uid,
      userId: uid,
      displayName: name,
      notificationsEnabled: true,
    );
  }

  Future<void> updateUserProfile({
    String? displayName,
    String? photoBase64,
    bool? notificationsEnabled,
    String? spaceId,
  }) async {
    final uid = _requireUid();
    final updates = <String, dynamic>{
      'updatedAt': FieldValue.serverTimestamp(),
    };
    final cleanName = _trimMax(displayName, 60);
    if (cleanName != null && cleanName.isNotEmpty) {
      updates['displayName'] = cleanName;
    }
    if (photoBase64 != null) {
      updates['photoBase64'] = _maxLen(photoBase64, 320000);
    }
    if (notificationsEnabled != null) {
      updates['notificationsEnabled'] = notificationsEnabled;
    }
    await _db.collection('users').doc(uid).update(updates);

    if (spaceId != null && spaceId.isNotEmpty) {
      final spaceUpdates = <String, dynamic>{
        'updatedAt': FieldValue.serverTimestamp(),
      };
      if (cleanName != null && cleanName.isNotEmpty) {
        spaceUpdates['memberNames.$uid'] = cleanName;
      }
      if (photoBase64 != null) {
        spaceUpdates['memberAvatars.$uid'] = _maxLen(photoBase64, 320000);
      }
      if (spaceUpdates.length > 1) {
        await _db.collection('spaces').doc(spaceId).update(spaceUpdates);
      }
    }
  }

  // --- COUPLE SPACE & INVITE CODES ---

  Stream<CoupleSpace?> observeSpace(String spaceId) {
    if (_auth.currentUser == null || spaceId.isEmpty) {
      return const Stream.empty();
    }
    return _db.collection('spaces').doc(spaceId).snapshots().map(
          (snap) => snap.exists ? CoupleSpace.fromDoc(snap) : null,
        );
  }

  Future<String> createCoupleSpace({
    required String displayName,
    required String spaceName,
    required String relationshipStartDate,
  }) async {
    final uid = _requireUid();
    final cleanDisplay = _trimMax(displayName, 60);
    final finalDisplay =
        (cleanDisplay != null && cleanDisplay.isNotEmpty) ? cleanDisplay : _defaultDisplayName();
    final cleanSpace = _trimMax(spaceName, 80);
    final finalSpace =
        (cleanSpace != null && cleanSpace.isNotEmpty) ? cleanSpace : 'Our Space';
    final cleanStart = _trimMax(relationshipStartDate, 30);
    final finalStart =
        (cleanStart != null && cleanStart.isNotEmpty) ? cleanStart : todayIsoDate();

    final code = _generateInviteCode();
    final spaceRef = _db.collection('spaces').doc();

    await spaceRef.set({
      'creatorUid': uid,
      'memberUids': [uid],
      'inviteCode': code,
      'spaceName': finalSpace,
      'relationshipStartDate': finalStart,
      'streakCount': 1,
      'lastCheckInDate': todayIsoDate(),
      'memberNames': {uid: finalDisplay},
      'memberAvatars': <String, String>{},
      'memberMoods': {uid: 'Warm'},
      'memberLocations': <String, dynamic>{},
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    });

    await _db.collection('inviteCodes').doc(code).set({
      'spaceId': spaceRef.id,
      'creatorUid': uid,
      'status': 'open',
      'createdAt': FieldValue.serverTimestamp(),
    });

    final userRef = _db.collection('users').doc(uid);
    final userSnap = await userRef.get();
    if (userSnap.exists) {
      await userRef.update({
        'displayName': finalDisplay,
        'activeSpaceId': spaceRef.id,
        'updatedAt': FieldValue.serverTimestamp(),
      });
    } else {
      await userRef.set({
        'userId': uid,
        'displayName': finalDisplay,
        'activeSpaceId': spaceRef.id,
        'notificationsEnabled': true,
        'createdAt': FieldValue.serverTimestamp(),
        'updatedAt': FieldValue.serverTimestamp(),
      });
    }

    await spaceRef.collection('anniversaries').doc().set({
      'memberUids': [uid],
      'title': 'Monthsary',
      'dateIso': finalStart,
      'recurrence': 'monthly',
      'note': 'Celebrating another month together',
      'createdBy': uid,
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    });

    return spaceRef.id;
  }

  Future<String> joinSpaceByInviteCode({
    required String rawCode,
    required String displayName,
  }) async {
    final uid = _requireUid();
    final code = rawCode.trim().toUpperCase();
    if (!RegExp(r'^[A-Z0-9]{6}$').hasMatch(code)) {
      throw ArgumentError('Please enter a valid 6-character invite code.');
    }
    final cleanDisplay = _trimMax(displayName, 60);
    final finalDisplay =
        (cleanDisplay != null && cleanDisplay.isNotEmpty) ? cleanDisplay : _defaultDisplayName();

    final inviteRef = _db.collection('inviteCodes').doc(code);
    final inviteSnap = await inviteRef.get();
    if (!inviteSnap.exists) {
      throw ArgumentError('No space found for code $code.');
    }
    final data = inviteSnap.data() ?? const {};
    final spaceId = data['spaceId'] as String?;
    if (spaceId == null || spaceId.isEmpty) {
      throw StateError('Invite code is invalid.');
    }
    final status = (data['status'] as String?) ?? 'open';
    if (status != 'open') {
      throw StateError('This invite code has already been claimed.');
    }

    await _db.collection('spaces').doc(spaceId).update({
      'memberUids': FieldValue.arrayUnion([uid]),
      'memberNames.$uid': finalDisplay,
      'memberMoods.$uid': 'Connected',
      'updatedAt': FieldValue.serverTimestamp(),
    });

    await inviteRef.update({'status': 'claimed'});

    final userRef = _db.collection('users').doc(uid);
    final userSnap = await userRef.get();
    if (userSnap.exists) {
      await userRef.update({
        'displayName': finalDisplay,
        'activeSpaceId': spaceId,
        'updatedAt': FieldValue.serverTimestamp(),
      });
    } else {
      await userRef.set({
        'userId': uid,
        'displayName': finalDisplay,
        'activeSpaceId': spaceId,
        'notificationsEnabled': true,
        'createdAt': FieldValue.serverTimestamp(),
        'updatedAt': FieldValue.serverTimestamp(),
      });
    }

    return spaceId;
  }

  Future<void> leaveSpace(CoupleSpace space) async {
    final uid = _requireUid();
    if (space.memberUids.length == 2 && space.memberUids.contains(uid)) {
      await _db.collection('spaces').doc(space.id).update({
        'memberUids': space.memberUids.where((id) => id != uid).toList(),
        'updatedAt': FieldValue.serverTimestamp(),
      });
    }
    await _db.collection('users').doc(uid).update({
      'activeSpaceId': '',
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> syncSubcollectionMembers(CoupleSpace space) async {
    if (space.memberUids.length != 2) return;
    final uid = _auth.currentUser?.uid;
    if (uid == null || !space.memberUids.contains(uid)) return;

    const cols = [
      'messages',
      'plans',
      'notes',
      'memories',
      'anniversaries',
      'activities',
      'notifications',
    ];
    for (final col in cols) {
      try {
        final snap = await _db
            .collection('spaces')
            .doc(space.id)
            .collection(col)
            .where('memberUids', arrayContains: uid)
            .get();
        for (final doc in snap.docs) {
          final existing = (doc.data()['memberUids'] as List?) ?? const [];
          if (existing.length == 1) {
            final payload = col == 'notifications'
                ? {'memberUids': space.memberUids}
                : {
                    'memberUids': space.memberUids,
                    'updatedAt': FieldValue.serverTimestamp(),
                  };
            await doc.reference.update(payload);
          }
        }
      } catch (_) {
        // Non-fatal background sync
      }
    }
  }

  Future<void> updateSpaceSettings({
    required String spaceId,
    required String spaceName,
    required String relationshipStartDate,
  }) async {
    _requireUid();
    final cleanName = _trimMax(spaceName, 80) ?? '';
    final cleanDate = _trimMax(relationshipStartDate, 30) ?? '';
    if (cleanName.isEmpty) {
      throw ArgumentError('Space name cannot be empty.');
    }
    if (cleanDate.length < 8) {
      throw ArgumentError('Please use YYYY-MM-DD format.');
    }
    await _db.collection('spaces').doc(spaceId).update({
      'spaceName': cleanName,
      'relationshipStartDate': cleanDate,
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> updateMood(CoupleSpace space, String mood) async {
    final uid = _requireUid();
    final cleanMood = _trimMax(mood, 40) ?? '';
    if (cleanMood.isEmpty) throw ArgumentError('Mood cannot be blank.');
    final today = todayIsoDate();
    final updates = <String, dynamic>{
      'memberMoods.$uid': cleanMood,
      'updatedAt': FieldValue.serverTimestamp(),
    };
    if (space.lastCheckInDate != today) {
      updates['streakCount'] = space.streakCount + 1;
      updates['lastCheckInDate'] = today;
    }
    await _db.collection('spaces').doc(space.id).update(updates);
    await postNotification(
      space: space,
      type: 'mood',
      title: '${space.myName(uid)} checked in',
      body: 'Feeling $cleanMood right now',
    );
  }

  Future<void> sendQuickNudge(CoupleSpace space, String nudgeText) async {
    final uid = _requireUid();
    final today = todayIsoDate();
    if (space.lastCheckInDate != today) {
      await _db.collection('spaces').doc(space.id).update({
        'streakCount': space.streakCount + 1,
        'lastCheckInDate': today,
        'updatedAt': FieldValue.serverTimestamp(),
      });
    }
    await postNotification(
      space: space,
      type: 'nudge',
      title: 'Warm nudge from ${space.myName(uid)}',
      body: _maxLen(nudgeText, 200),
    );
  }

  Future<void> updateHomeLocation({
    required CoupleSpace space,
    required String targetUid,
    required String label,
    required double lat,
    required double lng,
  }) async {
    _requireUid();
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      throw ArgumentError('Invalid coordinates.');
    }
    final cleanLabel = _trimMax(label, 60);
    await _db.collection('spaces').doc(space.id).update({
      'memberLocations.$targetUid': {
        'label':
            (cleanLabel != null && cleanLabel.isNotEmpty) ? cleanLabel : 'Home',
        'lat': lat,
        'lng': lng,
      },
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> updateWatchTogether({
    required CoupleSpace space,
    required String title,
    required String mediaNote,
    required bool playing,
    required int elapsedSeconds,
    required String reaction,
  }) async {
    final uid = _requireUid();
    final cleanTitle = _trimMax(title, 100) ?? '';
    await _db.collection('spaces').doc(space.id).update({
      'watchTogether': {
        'title': cleanTitle,
        'mediaNote': _trimMax(mediaNote, 200) ?? '',
        'playing': playing,
        'elapsedSeconds': elapsedSeconds < 0 ? 0 : elapsedSeconds,
        'updatedBy': space.myName(uid),
        'reaction': _maxLen(reaction, 20),
      },
      'updatedAt': FieldValue.serverTimestamp(),
    });
    if (cleanTitle.isNotEmpty && playing) {
      await postNotification(
        space: space,
        type: 'watch',
        title: 'Watch Together started',
        body: '${space.myName(uid)} pressed play on "$cleanTitle"',
      );
    }
  }

  // --- SUBCOLLECTION STREAM HELPER ---

  Stream<List<T>> _observeSubcollection<T>(
    String spaceId,
    String subcollection,
    T Function(DocumentSnapshot<Map<String, dynamic>> doc) fromDoc,
  ) {
    final uid = _auth.currentUser?.uid;
    if (uid == null || spaceId.isEmpty) return const Stream.empty();
    return _db
        .collection('spaces')
        .doc(spaceId)
        .collection(subcollection)
        .where('memberUids', arrayContains: uid)
        .snapshots()
        .map((snap) => snap.docs.map(fromDoc).toList(growable: false));
  }

  // --- CHAT MESSAGES ---

  Stream<List<ChatMessage>> observeMessages(String spaceId) {
    return _observeSubcollection(spaceId, 'messages', ChatMessage.fromDoc)
        .map((list) {
      final sorted = List<ChatMessage>.of(list);
      sorted.sort((a, b) {
        final ams = a.createdAt?.millisecondsSinceEpoch ?? 0;
        final bms = b.createdAt?.millisecondsSinceEpoch ?? 0;
        return ams.compareTo(bms);
      });
      return sorted;
    });
  }

  Future<void> sendMessage({
    required CoupleSpace space,
    required String text,
    String? imageBase64,
    ChatMessage? replyTo,
  }) async {
    final uid = _requireUid();
    final cleanText = _trimMax(text, 2000) ?? '';
    final cleanImg = (imageBase64 != null && imageBase64.isNotEmpty)
        ? _maxLen(imageBase64, 320000)
        : null;
    if (cleanText.isEmpty && cleanImg == null) {
      throw ArgumentError('Message cannot be empty.');
    }

    final payload = <String, dynamic>{
      'memberUids': space.memberUids,
      'senderUid': uid,
      'senderName': space.myName(uid),
      'text': cleanText,
      'reactions': <String, String>{},
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    };
    if (cleanImg != null) payload['imageBase64'] = cleanImg;
    if (replyTo != null && replyTo.id.isNotEmpty) {
      payload['replyToId'] = replyTo.id;
      final preview =
          replyTo.text.isNotEmpty ? replyTo.text : 'Photo attachment';
      payload['replyToPreview'] = _maxLen(preview, 180);
      if (replyTo.senderName.isNotEmpty) {
        payload['replyToSender'] = _maxLen(replyTo.senderName, 60);
      }
    }

    await _db
        .collection('spaces')
        .doc(space.id)
        .collection('messages')
        .doc()
        .set(payload);
  }

  Future<void> toggleMessageReaction(
    String spaceId,
    ChatMessage message,
    String emoji,
  ) async {
    final uid = _requireUid();
    final next = Map<String, String>.of(message.reactions);
    if (next[uid] == emoji) {
      next.remove(uid);
    } else {
      next[uid] = emoji;
    }
    await _db
        .collection('spaces')
        .doc(spaceId)
        .collection('messages')
        .doc(message.id)
        .update({
      'reactions': next,
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> deleteMessage(String spaceId, String messageId) async {
    _requireUid();
    await _db
        .collection('spaces')
        .doc(spaceId)
        .collection('messages')
        .doc(messageId)
        .delete();
  }

  // --- SHARED PLANS ---

  Stream<List<SharedPlan>> observePlans(String spaceId) {
    return _observeSubcollection(spaceId, 'plans', SharedPlan.fromDoc)
        .map((list) {
      final sorted = List<SharedPlan>.of(list);
      sorted.sort((a, b) {
        if (a.completed != b.completed) return a.completed ? 1 : -1;
        return a.scheduledDate.compareTo(b.scheduledDate);
      });
      return sorted;
    });
  }

  Future<void> addPlan({
    required CoupleSpace space,
    required String title,
    String description = '',
    String scheduledDate = '',
    String scheduledTime = '',
    String location = '',
    String category = 'date',
  }) async {
    final uid = _requireUid();
    final cleanTitle = _trimMax(title, 120) ?? '';
    if (cleanTitle.isEmpty) throw ArgumentError('Please enter a plan title.');
    const valid = {'date', 'trip', 'errand', 'milestone'};
    final safeCategory = valid.contains(category) ? category : 'date';
    final cleanDate = _trimMax(scheduledDate, 40);

    final payload = <String, dynamic>{
      'memberUids': space.memberUids,
      'title': cleanTitle,
      'scheduledDate':
          (cleanDate != null && cleanDate.isNotEmpty) ? cleanDate : todayIsoDate(),
      'category': safeCategory,
      'completed': false,
      'createdBy': uid,
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    };
    final cleanDesc = _trimMax(description, 600);
    if (cleanDesc != null && cleanDesc.isNotEmpty) {
      payload['description'] = cleanDesc;
    }
    final cleanTime = _trimMax(scheduledTime, 30);
    if (cleanTime != null && cleanTime.isNotEmpty) {
      payload['scheduledTime'] = cleanTime;
    }
    final cleanLoc = _trimMax(location, 120);
    if (cleanLoc != null && cleanLoc.isNotEmpty) {
      payload['location'] = cleanLoc;
    }

    await _db
        .collection('spaces')
        .doc(space.id)
        .collection('plans')
        .doc()
        .set(payload);
    await postNotification(
      space: space,
      type: 'plan',
      title: 'New plan added',
      body: '${space.myName(uid)} added "$cleanTitle"',
    );
  }

  Future<void> togglePlanCompleted(
    String spaceId,
    SharedPlan plan,
  ) async {
    _requireUid();
    await _db
        .collection('spaces')
        .doc(spaceId)
        .collection('plans')
        .doc(plan.id)
        .update({
      'completed': !plan.completed,
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> deletePlan(String spaceId, String planId) async {
    _requireUid();
    await _db
        .collection('spaces')
        .doc(spaceId)
        .collection('plans')
        .doc(planId)
        .delete();
  }

  // --- SHARED NOTES ---

  Stream<List<SharedNote>> observeNotes(String spaceId) {
    return _observeSubcollection(spaceId, 'notes', SharedNote.fromDoc)
        .map((list) {
      final sorted = List<SharedNote>.of(list);
      sorted.sort((a, b) {
        if (a.pinned != b.pinned) return a.pinned ? -1 : 1;
        final ams = a.updatedAt?.millisecondsSinceEpoch ?? 0;
        final bms = b.updatedAt?.millisecondsSinceEpoch ?? 0;
        return bms.compareTo(ams);
      });
      return sorted;
    });
  }

  Future<void> saveNote({
    required CoupleSpace space,
    String? existingId,
    required String title,
    required String content,
    String tint = 'blush',
    bool pinned = false,
  }) async {
    final uid = _requireUid();
    final cleanTitle = _trimMax(title, 120) ?? '';
    final cleanContent = _trimMax(content, 4000) ?? '';
    if (cleanTitle.isEmpty && cleanContent.isEmpty) {
      throw ArgumentError('Please write a note title or message.');
    }
    const valid = {'blush', 'sand', 'sage', 'cream'};
    final safeTint = valid.contains(tint) ? tint : 'blush';
    final col = _db.collection('spaces').doc(space.id).collection('notes');

    if (existingId != null && existingId.isNotEmpty) {
      await col.doc(existingId).update({
        'title': cleanTitle,
        'content': cleanContent,
        'tint': safeTint,
        'pinned': pinned,
        'updatedAt': FieldValue.serverTimestamp(),
      });
    } else {
      await col.doc().set({
        'memberUids': space.memberUids,
        'title': cleanTitle.isNotEmpty ? cleanTitle : 'Little note',
        'content': cleanContent,
        'tint': safeTint,
        'pinned': pinned,
        'authorUid': uid,
        'authorName': space.myName(uid),
        'createdAt': FieldValue.serverTimestamp(),
        'updatedAt': FieldValue.serverTimestamp(),
      });
      await postNotification(
        space: space,
        type: 'note',
        title: 'New note from ${space.myName(uid)}',
        body: cleanTitle.isNotEmpty
            ? cleanTitle
            : _maxLen(cleanContent, 120),
      );
    }
  }

  Future<void> toggleNotePinned(String spaceId, SharedNote note) async {
    _requireUid();
    await _db
        .collection('spaces')
        .doc(spaceId)
        .collection('notes')
        .doc(note.id)
        .update({
      'pinned': !note.pinned,
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> deleteNote(String spaceId, String noteId) async {
    _requireUid();
    await _db
        .collection('spaces')
        .doc(spaceId)
        .collection('notes')
        .doc(noteId)
        .delete();
  }

  // --- SHARED MEMORIES ---

  Stream<List<SharedMemory>> observeMemories(String spaceId) {
    return _observeSubcollection(spaceId, 'memories', SharedMemory.fromDoc)
        .map((list) {
      final sorted = List<SharedMemory>.of(list);
      sorted.sort((a, b) {
        final ams = a.createdAt?.millisecondsSinceEpoch ?? 0;
        final bms = b.createdAt?.millisecondsSinceEpoch ?? 0;
        return bms.compareTo(ams);
      });
      return sorted;
    });
  }

  Future<void> addMemory({
    required CoupleSpace space,
    required String title,
    String story = '',
    String dateLabel = '',
    String location = '',
    String? imageBase64,
  }) async {
    final uid = _requireUid();
    final cleanTitle = _trimMax(title, 120) ?? '';
    if (cleanTitle.isEmpty) {
      throw ArgumentError('Please give this memory a title.');
    }
    final cleanDate = _trimMax(dateLabel, 40);
    final payload = <String, dynamic>{
      'memberUids': space.memberUids,
      'title': cleanTitle,
      'dateLabel':
          (cleanDate != null && cleanDate.isNotEmpty) ? cleanDate : todayIsoDate(),
      'favorite': false,
      'authorUid': uid,
      'authorName': space.myName(uid),
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    };
    final cleanStory = _trimMax(story, 2000);
    if (cleanStory != null && cleanStory.isNotEmpty) {
      payload['story'] = cleanStory;
    }
    final cleanLoc = _trimMax(location, 120);
    if (cleanLoc != null && cleanLoc.isNotEmpty) {
      payload['location'] = cleanLoc;
    }
    if (imageBase64 != null && imageBase64.isNotEmpty) {
      payload['imageBase64'] = _maxLen(imageBase64, 320000);
    }

    await _db
        .collection('spaces')
        .doc(space.id)
        .collection('memories')
        .doc()
        .set(payload);
    await postNotification(
      space: space,
      type: 'memory',
      title: 'New memory captured',
      body: '${space.myName(uid)} saved "$cleanTitle"',
    );
  }

  Future<void> toggleMemoryFavorite(
    String spaceId,
    SharedMemory memory,
  ) async {
    _requireUid();
    await _db
        .collection('spaces')
        .doc(spaceId)
        .collection('memories')
        .doc(memory.id)
        .update({
      'favorite': !memory.favorite,
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> deleteMemory(String spaceId, String memoryId) async {
    _requireUid();
    await _db
        .collection('spaces')
        .doc(spaceId)
        .collection('memories')
        .doc(memoryId)
        .delete();
  }

  // --- ANNIVERSARIES / MILESTONES ---

  Stream<List<AnniversaryItem>> observeAnniversaries(String spaceId) {
    return _observeSubcollection(
      spaceId,
      'anniversaries',
      AnniversaryItem.fromDoc,
    ).map((list) {
      final sorted = List<AnniversaryItem>.of(list);
      sorted.sort((a, b) {
        final da = nextOccurrenceDays(a.dateIso, a.recurrence) ?? 99999;
        final db = nextOccurrenceDays(b.dateIso, b.recurrence) ?? 99999;
        return da.compareTo(db);
      });
      return sorted;
    });
  }

  Future<void> addAnniversary({
    required CoupleSpace space,
    required String title,
    required String dateIso,
    String recurrence = 'yearly',
    String note = '',
  }) async {
    final uid = _requireUid();
    final cleanTitle = _trimMax(title, 100) ?? '';
    final cleanDate = _trimMax(dateIso, 30) ?? '';
    if (cleanTitle.isEmpty) {
      throw ArgumentError('Please enter a milestone title.');
    }
    if (parseIsoDate(cleanDate) == null) {
      throw ArgumentError('Please use YYYY-MM-DD format.');
    }
    const valid = {'yearly', 'monthly', 'once'};
    final safeRec = valid.contains(recurrence) ? recurrence : 'yearly';

    final payload = <String, dynamic>{
      'memberUids': space.memberUids,
      'title': cleanTitle,
      'dateIso': cleanDate,
      'recurrence': safeRec,
      'createdBy': uid,
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    };
    final cleanNote = _trimMax(note, 300);
    if (cleanNote != null && cleanNote.isNotEmpty) payload['note'] = cleanNote;

    await _db
        .collection('spaces')
        .doc(space.id)
        .collection('anniversaries')
        .doc()
        .set(payload);
    await postNotification(
      space: space,
      type: 'milestone',
      title: 'Milestone added',
      body: '${space.myName(uid)} added "$cleanTitle"',
    );
  }

  Future<void> deleteAnniversary(String spaceId, String id) async {
    _requireUid();
    await _db
        .collection('spaces')
        .doc(spaceId)
        .collection('anniversaries')
        .doc(id)
        .delete();
  }

  // --- COUPLE ACTIVITIES ---

  Stream<List<CoupleActivity>> observeActivities(String spaceId) {
    return _observeSubcollection(
      spaceId,
      'activities',
      CoupleActivity.fromDoc,
    ).map((list) {
      final sorted = List<CoupleActivity>.of(list);
      sorted.sort((a, b) {
        if (a.completed != b.completed) return a.completed ? 1 : -1;
        final ams = a.createdAt?.millisecondsSinceEpoch ?? 0;
        final bms = b.createdAt?.millisecondsSinceEpoch ?? 0;
        return bms.compareTo(ams);
      });
      return sorted;
    });
  }

  Future<void> addActivity({
    required CoupleSpace space,
    required String title,
    String category = 'watch',
  }) async {
    final uid = _requireUid();
    final cleanTitle = _trimMax(title, 120) ?? '';
    if (cleanTitle.isEmpty) throw ArgumentError('Please enter an activity.');
    const valid = {'watch', 'cozy', 'outdoors', 'food', 'play'};
    final safeCat = valid.contains(category) ? category : 'watch';
    await _db
        .collection('spaces')
        .doc(space.id)
        .collection('activities')
        .doc()
        .set({
      'memberUids': space.memberUids,
      'title': cleanTitle,
      'category': safeCat,
      'completed': false,
      'suggestedBy': space.myName(uid),
      'createdBy': uid,
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> toggleActivityCompleted(
    String spaceId,
    CoupleActivity activity,
  ) async {
    _requireUid();
    await _db
        .collection('spaces')
        .doc(spaceId)
        .collection('activities')
        .doc(activity.id)
        .update({
      'completed': !activity.completed,
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> deleteActivity(String spaceId, String activityId) async {
    _requireUid();
    await _db
        .collection('spaces')
        .doc(spaceId)
        .collection('activities')
        .doc(activityId)
        .delete();
  }

  // --- NOTIFICATIONS ---

  Stream<List<SpaceNotification>> observeNotifications(String spaceId) {
    return _observeSubcollection(
      spaceId,
      'notifications',
      SpaceNotification.fromDoc,
    ).map((list) {
      final sorted = List<SpaceNotification>.of(list);
      sorted.sort((a, b) {
        final ams = a.createdAt?.millisecondsSinceEpoch ?? 0;
        final bms = b.createdAt?.millisecondsSinceEpoch ?? 0;
        return bms.compareTo(ams);
      });
      return sorted;
    });
  }

  Future<void> postNotification({
    required CoupleSpace space,
    required String type,
    required String title,
    required String body,
  }) async {
    try {
      final uid = _requireUid();
      const valid = {'nudge', 'mood', 'plan', 'memory', 'watch', 'note', 'milestone'};
      final safeType = valid.contains(type) ? type : 'nudge';
      await _db
          .collection('spaces')
          .doc(space.id)
          .collection('notifications')
          .doc()
          .set({
        'memberUids': space.memberUids,
        'type': safeType,
        'title': _maxLen(title.trim(), 120),
        'body': _maxLen(body.trim(), 240),
        'actorUid': uid,
        'actorName': space.myName(uid),
        'readByUids': [uid],
        'createdAt': FieldValue.serverTimestamp(),
      });
    } catch (_) {
      // Non-fatal notification write
    }
  }

  Future<void> markAllNotificationsRead(
    String spaceId,
    List<SpaceNotification> notifications,
  ) async {
    final uid = _requireUid();
    for (final n in notifications) {
      if (!n.readByUids.contains(uid)) {
        await _db
            .collection('spaces')
            .doc(spaceId)
            .collection('notifications')
            .doc(n.id)
            .update({
          'readByUids': FieldValue.arrayUnion([uid]),
        });
      }
    }
  }

  // --- UTILS ---

  String _generateInviteCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    final rand = Random.secure();
    return List.generate(6, (_) => chars[rand.nextInt(chars.length)]).join();
  }

  String? _trimMax(String? value, int maxLen) {
    if (value == null) return null;
    final trimmed = value.trim();
    return _maxLen(trimmed, maxLen);
  }

  String _maxLen(String value, int maxLen) =>
      value.length <= maxLen ? value : value.substring(0, maxLen);
}
