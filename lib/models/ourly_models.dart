import 'dart:math' as math;
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:intl/intl.dart';

class UserProfile {
  const UserProfile({
    this.id = '',
    this.userId = '',
    this.displayName = '',
    this.photoBase64 = '',
    this.activeSpaceId = '',
    this.notificationsEnabled = true,
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final String userId;
  final String displayName;
  final String photoBase64;
  final String activeSpaceId;
  final bool notificationsEnabled;
  final Timestamp? createdAt;
  final Timestamp? updatedAt;

  factory UserProfile.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? const {};
    return UserProfile(
      id: doc.id,
      userId: (d['userId'] as String?) ?? doc.id,
      displayName: (d['displayName'] as String?) ?? '',
      photoBase64: (d['photoBase64'] as String?) ?? '',
      activeSpaceId: (d['activeSpaceId'] as String?) ?? '',
      notificationsEnabled: (d['notificationsEnabled'] as bool?) ?? true,
      createdAt: d['createdAt'] as Timestamp?,
      updatedAt: d['updatedAt'] as Timestamp?,
    );
  }
}

class PartnerLocation {
  const PartnerLocation({
    this.label = '',
    this.lat = 0.0,
    this.lng = 0.0,
  });

  final String label;
  final double lat;
  final double lng;
}

class WatchTogetherState {
  const WatchTogetherState({
    this.title = '',
    this.mediaNote = '',
    this.playing = false,
    this.elapsedSeconds = 0,
    this.updatedBy = '',
    this.reaction = '',
  });

  final String title;
  final String mediaNote;
  final bool playing;
  final int elapsedSeconds;
  final String updatedBy;
  final String reaction;
}

class CoupleSpace {
  const CoupleSpace({
    this.id = '',
    this.creatorUid = '',
    this.memberUids = const [],
    this.inviteCode = '',
    this.spaceName = 'Our Space',
    this.relationshipStartDate = '',
    this.streakCount = 0,
    this.lastCheckInDate = '',
    this.memberNames = const {},
    this.memberAvatars = const {},
    this.memberMoods = const {},
    this.memberLocations = const {},
    this.watchTogether = const {},
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final String creatorUid;
  final List<String> memberUids;
  final String inviteCode;
  final String spaceName;
  final String relationshipStartDate;
  final int streakCount;
  final String lastCheckInDate;
  final Map<String, String> memberNames;
  final Map<String, String> memberAvatars;
  final Map<String, String> memberMoods;
  final Map<String, Map<String, dynamic>> memberLocations;
  final Map<String, dynamic> watchTogether;
  final Timestamp? createdAt;
  final Timestamp? updatedAt;

  String? partnerUidFor(String myUid) {
    for (final uid in memberUids) {
      if (uid != myUid) return uid;
    }
    return null;
  }

  String myName(String myUid) {
    final name = memberNames[myUid]?.trim();
    return (name != null && name.isNotEmpty) ? name : 'You';
  }

  String partnerName(String myUid) {
    final pUid = partnerUidFor(myUid);
    if (pUid == null) return 'Your Partner';
    final name = memberNames[pUid]?.trim();
    return (name != null && name.isNotEmpty) ? name : 'Your Partner';
  }

  String myAvatar(String myUid) => memberAvatars[myUid] ?? '';

  String partnerAvatar(String myUid) {
    final pUid = partnerUidFor(myUid);
    if (pUid == null) return '';
    return memberAvatars[pUid] ?? '';
  }

  PartnerLocation? locationFor(String? uid) {
    if (uid == null || uid.isEmpty) return null;
    final raw = memberLocations[uid];
    if (raw == null) return null;
    final lat = (raw['lat'] as num?)?.toDouble();
    final lng = (raw['lng'] as num?)?.toDouble();
    if (lat == null || lng == null) return null;
    return PartnerLocation(
      label: (raw['label'] as String?) ?? '',
      lat: lat,
      lng: lng,
    );
  }

  WatchTogetherState watchState() {
    if (watchTogether.isEmpty) return const WatchTogetherState();
    return WatchTogetherState(
      title: (watchTogether['title'] as String?) ?? '',
      mediaNote: (watchTogether['mediaNote'] as String?) ?? '',
      playing: (watchTogether['playing'] as bool?) ?? false,
      elapsedSeconds: (watchTogether['elapsedSeconds'] as num?)?.toInt() ?? 0,
      updatedBy: (watchTogether['updatedBy'] as String?) ?? '',
      reaction: (watchTogether['reaction'] as String?) ?? '',
    );
  }

  factory CoupleSpace.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? const {};
    return CoupleSpace(
      id: doc.id,
      creatorUid: (d['creatorUid'] as String?) ?? '',
      memberUids: _stringList(d['memberUids']),
      inviteCode: (d['inviteCode'] as String?) ?? '',
      spaceName: (d['spaceName'] as String?) ?? 'Our Space',
      relationshipStartDate:
          (d['relationshipStartDate'] as String?) ?? todayIsoDate(),
      streakCount: (d['streakCount'] as num?)?.toInt() ?? 0,
      lastCheckInDate: (d['lastCheckInDate'] as String?) ?? '',
      memberNames: _stringMap(d['memberNames']),
      memberAvatars: _stringMap(d['memberAvatars']),
      memberMoods: _stringMap(d['memberMoods']),
      memberLocations: _nestedMap(d['memberLocations']),
      watchTogether: _dynamicMap(d['watchTogether']),
      createdAt: d['createdAt'] as Timestamp?,
      updatedAt: d['updatedAt'] as Timestamp?,
    );
  }
}

class ChatMessage {
  const ChatMessage({
    this.id = '',
    this.memberUids = const [],
    this.senderUid = '',
    this.senderName = '',
    this.text = '',
    this.imageBase64 = '',
    this.replyToId = '',
    this.replyToPreview = '',
    this.replyToSender = '',
    this.reactions = const {},
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final List<String> memberUids;
  final String senderUid;
  final String senderName;
  final String text;
  final String imageBase64;
  final String replyToId;
  final String replyToPreview;
  final String replyToSender;
  final Map<String, String> reactions;
  final Timestamp? createdAt;
  final Timestamp? updatedAt;

  factory ChatMessage.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? const {};
    return ChatMessage(
      id: doc.id,
      memberUids: _stringList(d['memberUids']),
      senderUid: (d['senderUid'] as String?) ?? '',
      senderName: (d['senderName'] as String?) ?? '',
      text: (d['text'] as String?) ?? '',
      imageBase64: (d['imageBase64'] as String?) ?? '',
      replyToId: (d['replyToId'] as String?) ?? '',
      replyToPreview: (d['replyToPreview'] as String?) ?? '',
      replyToSender: (d['replyToSender'] as String?) ?? '',
      reactions: _stringMap(d['reactions']),
      createdAt: d['createdAt'] as Timestamp?,
      updatedAt: d['updatedAt'] as Timestamp?,
    );
  }
}

class SharedPlan {
  const SharedPlan({
    this.id = '',
    this.memberUids = const [],
    this.title = '',
    this.description = '',
    this.scheduledDate = '',
    this.scheduledTime = '',
    this.location = '',
    this.category = 'date',
    this.completed = false,
    this.createdBy = '',
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final List<String> memberUids;
  final String title;
  final String description;
  final String scheduledDate;
  final String scheduledTime;
  final String location;
  final String category; // date | trip | errand | milestone
  final bool completed;
  final String createdBy;
  final Timestamp? createdAt;
  final Timestamp? updatedAt;

  factory SharedPlan.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? const {};
    return SharedPlan(
      id: doc.id,
      memberUids: _stringList(d['memberUids']),
      title: (d['title'] as String?) ?? '',
      description: (d['description'] as String?) ?? '',
      scheduledDate: (d['scheduledDate'] as String?) ?? todayIsoDate(),
      scheduledTime: (d['scheduledTime'] as String?) ?? '',
      location: (d['location'] as String?) ?? '',
      category: (d['category'] as String?) ?? 'date',
      completed: (d['completed'] as bool?) ?? false,
      createdBy: (d['createdBy'] as String?) ?? '',
      createdAt: d['createdAt'] as Timestamp?,
      updatedAt: d['updatedAt'] as Timestamp?,
    );
  }
}

class SharedNote {
  const SharedNote({
    this.id = '',
    this.memberUids = const [],
    this.title = '',
    this.content = '',
    this.tint = 'blush',
    this.pinned = false,
    this.authorUid = '',
    this.authorName = '',
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final List<String> memberUids;
  final String title;
  final String content;
  final String tint; // blush | sand | sage | cream
  final bool pinned;
  final String authorUid;
  final String authorName;
  final Timestamp? createdAt;
  final Timestamp? updatedAt;

  factory SharedNote.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? const {};
    return SharedNote(
      id: doc.id,
      memberUids: _stringList(d['memberUids']),
      title: (d['title'] as String?) ?? '',
      content: (d['content'] as String?) ?? '',
      tint: (d['tint'] as String?) ?? 'blush',
      pinned: (d['pinned'] as bool?) ?? false,
      authorUid: (d['authorUid'] as String?) ?? '',
      authorName: (d['authorName'] as String?) ?? '',
      createdAt: d['createdAt'] as Timestamp?,
      updatedAt: d['updatedAt'] as Timestamp?,
    );
  }
}

class SharedMemory {
  const SharedMemory({
    this.id = '',
    this.memberUids = const [],
    this.title = '',
    this.story = '',
    this.dateLabel = '',
    this.location = '',
    this.imageBase64 = '',
    this.favorite = false,
    this.authorUid = '',
    this.authorName = '',
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final List<String> memberUids;
  final String title;
  final String story;
  final String dateLabel;
  final String location;
  final String imageBase64;
  final bool favorite;
  final String authorUid;
  final String authorName;
  final Timestamp? createdAt;
  final Timestamp? updatedAt;

  factory SharedMemory.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? const {};
    return SharedMemory(
      id: doc.id,
      memberUids: _stringList(d['memberUids']),
      title: (d['title'] as String?) ?? '',
      story: (d['story'] as String?) ?? '',
      dateLabel: (d['dateLabel'] as String?) ?? todayIsoDate(),
      location: (d['location'] as String?) ?? '',
      imageBase64: (d['imageBase64'] as String?) ?? '',
      favorite: (d['favorite'] as bool?) ?? false,
      authorUid: (d['authorUid'] as String?) ?? '',
      authorName: (d['authorName'] as String?) ?? '',
      createdAt: d['createdAt'] as Timestamp?,
      updatedAt: d['updatedAt'] as Timestamp?,
    );
  }
}

class AnniversaryItem {
  const AnniversaryItem({
    this.id = '',
    this.memberUids = const [],
    this.title = '',
    this.dateIso = '',
    this.recurrence = 'yearly',
    this.note = '',
    this.createdBy = '',
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final List<String> memberUids;
  final String title;
  final String dateIso;
  final String recurrence; // yearly | monthly | once
  final String note;
  final String createdBy;
  final Timestamp? createdAt;
  final Timestamp? updatedAt;

  factory AnniversaryItem.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? const {};
    return AnniversaryItem(
      id: doc.id,
      memberUids: _stringList(d['memberUids']),
      title: (d['title'] as String?) ?? '',
      dateIso: (d['dateIso'] as String?) ?? todayIsoDate(),
      recurrence: (d['recurrence'] as String?) ?? 'yearly',
      note: (d['note'] as String?) ?? '',
      createdBy: (d['createdBy'] as String?) ?? '',
      createdAt: d['createdAt'] as Timestamp?,
      updatedAt: d['updatedAt'] as Timestamp?,
    );
  }
}

class CoupleActivity {
  const CoupleActivity({
    this.id = '',
    this.memberUids = const [],
    this.title = '',
    this.category = 'watch',
    this.completed = false,
    this.suggestedBy = '',
    this.createdBy = '',
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final List<String> memberUids;
  final String title;
  final String category; // watch | cozy | outdoors | food | play
  final bool completed;
  final String suggestedBy;
  final String createdBy;
  final Timestamp? createdAt;
  final Timestamp? updatedAt;

  factory CoupleActivity.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? const {};
    return CoupleActivity(
      id: doc.id,
      memberUids: _stringList(d['memberUids']),
      title: (d['title'] as String?) ?? '',
      category: (d['category'] as String?) ?? 'watch',
      completed: (d['completed'] as bool?) ?? false,
      suggestedBy: (d['suggestedBy'] as String?) ?? '',
      createdBy: (d['createdBy'] as String?) ?? '',
      createdAt: d['createdAt'] as Timestamp?,
      updatedAt: d['updatedAt'] as Timestamp?,
    );
  }
}

class SpaceNotification {
  const SpaceNotification({
    this.id = '',
    this.memberUids = const [],
    this.type = 'nudge',
    this.title = '',
    this.body = '',
    this.actorUid = '',
    this.actorName = '',
    this.readByUids = const [],
    this.createdAt,
  });

  final String id;
  final List<String> memberUids;
  final String type; // nudge | mood | plan | memory | watch | note | milestone
  final String title;
  final String body;
  final String actorUid;
  final String actorName;
  final List<String> readByUids;
  final Timestamp? createdAt;

  bool isUnreadFor(String uid) => actorUid != uid && !readByUids.contains(uid);

  factory SpaceNotification.fromDoc(
      DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? const {};
    return SpaceNotification(
      id: doc.id,
      memberUids: _stringList(d['memberUids']),
      type: (d['type'] as String?) ?? 'nudge',
      title: (d['title'] as String?) ?? '',
      body: (d['body'] as String?) ?? '',
      actorUid: (d['actorUid'] as String?) ?? '',
      actorName: (d['actorName'] as String?) ?? '',
      readByUids: _stringList(d['readByUids']),
      createdAt: d['createdAt'] as Timestamp?,
    );
  }
}

// --- PARSING HELPERS ---

List<String> _stringList(dynamic value) {
  if (value is List) {
    return value.whereType<String>().toList(growable: false);
  }
  return const [];
}

Map<String, String> _stringMap(dynamic value) {
  if (value is Map) {
    final result = <String, String>{};
    value.forEach((k, v) {
      if (k is String && v is String) result[k] = v;
    });
    return result;
  }
  return const {};
}

Map<String, Map<String, dynamic>> _nestedMap(dynamic value) {
  if (value is Map) {
    final result = <String, Map<String, dynamic>>{};
    value.forEach((k, v) {
      if (k is String && v is Map) {
        result[k] = Map<String, dynamic>.from(v);
      }
    });
    return result;
  }
  return const {};
}

Map<String, dynamic> _dynamicMap(dynamic value) {
  if (value is Map) return Map<String, dynamic>.from(value);
  return const {};
}

// --- DATE, MILESTONE & DISTANCE UTILITIES ---

String todayIsoDate() => DateFormat('yyyy-MM-dd').format(DateTime.now());

String greetingForTimeOfDay() {
  final hour = DateTime.now().hour;
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

class DaysTogetherSummary {
  const DaysTogetherSummary({
    required this.totalDays,
    required this.subtitle,
  });

  final int totalDays;
  final String subtitle;
}

DaysTogetherSummary computeDaysTogether(String startDateIso) {
  final parsed = parseIsoDate(startDateIso);
  if (parsed == null) {
    return const DaysTogetherSummary(totalDays: 0, subtitle: 'Set your date');
  }
  final today = _startOfDay(DateTime.now());
  final start = _startOfDay(parsed);
  final totalDays = math.max(0, today.difference(start).inDays);
  final years = totalDays ~/ 365;
  final months = (totalDays % 365) ~/ 30;
  final String subtitle;
  if (years > 0 && months > 0) {
    subtitle = '${years}y ${months}m together';
  } else if (years > 0) {
    subtitle = '$years ${years == 1 ? 'year' : 'years'} together';
  } else if (months > 0) {
    subtitle = '$months ${months == 1 ? 'month' : 'months'} together';
  } else if (totalDays == 0) {
    subtitle = 'Started today';
  } else {
    subtitle = '$totalDays ${totalDays == 1 ? 'day' : 'days'} in';
  }
  return DaysTogetherSummary(totalDays: totalDays, subtitle: subtitle);
}

class UpcomingMilestone {
  const UpcomingMilestone({
    required this.title,
    required this.nextDateIso,
    required this.daysAway,
  });

  final String title;
  final String nextDateIso;
  final int daysAway;
}

UpcomingMilestone computeNextMilestone(
  String startDateIso,
  List<AnniversaryItem> anniversaries,
) {
  final candidates = <UpcomingMilestone>[];
  final today = _startOfDay(DateTime.now());
  final fmt = DateFormat('yyyy-MM-dd');

  final startParsed = parseIsoDate(startDateIso);
  if (startParsed != null) {
    final nextMonthly = _nextOccurrence(startParsed, 'monthly', today);
    if (nextMonthly != null) {
      candidates.add(UpcomingMilestone(
        title: 'Monthsary',
        nextDateIso: fmt.format(nextMonthly),
        daysAway: math.max(0, nextMonthly.difference(today).inDays),
      ));
    }
    final nextYearly = _nextOccurrence(startParsed, 'yearly', today);
    if (nextYearly != null) {
      candidates.add(UpcomingMilestone(
        title: 'Anniversary',
        nextDateIso: fmt.format(nextYearly),
        daysAway: math.max(0, nextYearly.difference(today).inDays),
      ));
    }
  }

  for (final item in anniversaries) {
    final parsed = parseIsoDate(item.dateIso);
    if (parsed == null) continue;
    final next = _nextOccurrence(parsed, item.recurrence, today);
    if (next == null) continue;
    candidates.add(UpcomingMilestone(
      title: item.title,
      nextDateIso: fmt.format(next),
      daysAway: math.max(0, next.difference(today).inDays),
    ));
  }

  if (candidates.isEmpty) {
    return UpcomingMilestone(
      title: 'Add Milestone',
      nextDateIso: todayIsoDate(),
      daysAway: 0,
    );
  }
  candidates.sort((a, b) => a.daysAway.compareTo(b.daysAway));
  return candidates.first;
}

int? nextOccurrenceDays(String dateIso, String recurrence) {
  final parsed = parseIsoDate(dateIso);
  if (parsed == null) return null;
  final today = _startOfDay(DateTime.now());
  final next = _nextOccurrence(parsed, recurrence, today);
  if (next == null) return null;
  return math.max(0, next.difference(today).inDays);
}

DateTime? parseIsoDate(String iso) {
  final trimmed = iso.trim();
  if (trimmed.isEmpty) return null;
  try {
    final parts = trimmed.split('-');
    if (parts.length != 3) return null;
    final year = int.parse(parts[0]);
    final month = int.parse(parts[1]);
    final day = int.parse(parts[2]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return DateTime(year, month, day);
  } catch (_) {
    return null;
  }
}

DateTime _startOfDay(DateTime dt) => DateTime(dt.year, dt.month, dt.day);

int _daysInMonth(int year, int month) => DateTime(year, month + 1, 0).day;

DateTime? _nextOccurrence(DateTime origin, String recurrence, DateTime today) {
  final target = _startOfDay(origin);
  if (recurrence == 'monthly') {
    final day = origin.day;
    var candidate = DateTime(
      today.year,
      today.month,
      math.min(day, _daysInMonth(today.year, today.month)),
    );
    if (candidate.isBefore(today)) {
      final nextMonth = today.month == 12 ? 1 : today.month + 1;
      final nextYear = today.month == 12 ? today.year + 1 : today.year;
      candidate = DateTime(
        nextYear,
        nextMonth,
        math.min(day, _daysInMonth(nextYear, nextMonth)),
      );
    }
    return candidate;
  }
  if (recurrence == 'yearly') {
    var candidate = DateTime(
      today.year,
      origin.month,
      math.min(origin.day, _daysInMonth(today.year, origin.month)),
    );
    if (candidate.isBefore(today)) {
      final nextYear = today.year + 1;
      candidate = DateTime(
        nextYear,
        origin.month,
        math.min(origin.day, _daysInMonth(nextYear, origin.month)),
      );
    }
    return candidate;
  }
  return !target.isBefore(today) ? target : null;
}

double haversineKm(PartnerLocation a, PartnerLocation b) {
  const earthRadiusKm = 6371.0;
  final dLat = _toRadians(b.lat - a.lat);
  final dLng = _toRadians(b.lng - a.lng);
  final lat1 = _toRadians(a.lat);
  final lat2 = _toRadians(b.lat);
  final h = math.pow(math.sin(dLat / 2), 2) +
      math.cos(lat1) * math.cos(lat2) * math.pow(math.sin(dLng / 2), 2);
  return 2 * earthRadiusKm * math.asin(math.sqrt(h.clamp(0.0, 1.0)));
}

double _toRadians(double deg) => deg * math.pi / 180.0;

String formatShortTime(Timestamp? ts) {
  if (ts == null) return 'Just now';
  return DateFormat('h:mm a').format(ts.toDate());
}

String formatShortDate(Timestamp? ts) {
  if (ts == null) return 'Today';
  return DateFormat('MMM d').format(ts.toDate());
}

String formatElapsedClock(int seconds) {
  final mins = seconds ~/ 60;
  final secs = seconds % 60;
  return '${mins.toString().padLeft(2, '0')}:${secs.toString().padLeft(2, '0')}';
}
