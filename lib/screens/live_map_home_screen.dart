import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';

import '../models/ourly_models.dart';
import '../providers/ourly_providers.dart';
import '../theme/ourly_theme.dart';
import '../widgets/ourly_widgets.dart';

/// Full-bleed Live GPS Map Home screen modeled directly after the user's photo reference:
/// - Top bar: Settings gear, "Together for X days" pink-bordered ribbon, Notifications bell badge
/// - Stylized Coastal Atlas & Warm Editorial map styles with geodesic arc between both partners
/// - Avatar map pins with pulsing GPS halo, stay duration pill, and `● GPS >` badge
/// - Centered distance chip, `Save spot? >` pill, Quick Snap Camera FAB, Recenter, and Layers toggle
class LiveMapHomeScreen extends ConsumerStatefulWidget {
  const LiveMapHomeScreen({
    super.key,
    required this.space,
    required this.myUid,
    required this.onOpenSettings,
    required this.onOpenNotifications,
    required this.onOpenAnniversaries,
    required this.onOpenSavedSpots,
    required this.onOpenQuickSnap,
  });

  final CoupleSpace space;
  final String myUid;
  final VoidCallback onOpenSettings;
  final VoidCallback onOpenNotifications;
  final VoidCallback onOpenAnniversaries;
  final VoidCallback onOpenSavedSpots;
  final VoidCallback onOpenQuickSnap;

  @override
  ConsumerState<LiveMapHomeScreen> createState() => _LiveMapHomeScreenState();
}

class _LiveMapHomeScreenState extends ConsumerState<LiveMapHomeScreen>
    with SingleTickerProviderStateMixin {
  bool _coastalStyle = true;
  bool _syncingGps = false;
  bool _hasGpsPermission = false;
  DateTime _sessionStart = DateTime.now();
  Offset _panOffset = Offset.zero;
  double _zoom = 1.0;
  StreamSubscription<Position>? _gpsSubscription;
  late final AnimationController _pulseController;

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    )..repeat();
    _checkAndStartLocationUpdates();
  }

  @override
  void dispose() {
    _gpsSubscription?.cancel();
    _pulseController.dispose();
    super.dispose();
  }

  Future<void> _checkAndStartLocationUpdates({bool requestIfNeeded = false}) async {
    try {
      final serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) return;

      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied && requestIfNeeded) {
        permission = await Geolocator.requestPermission();
      }
      final granted = permission == LocationPermission.always ||
          permission == LocationPermission.whileInUse;
      if (!mounted) return;
      setState(() => _hasGpsPermission = granted);
      if (!granted) return;

      setState(() => _syncingGps = true);
      final current = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.medium,
        ),
      );
      await _pushPositionToFirestore(current);
      if (mounted) setState(() => _syncingGps = false);

      await _gpsSubscription?.cancel();
      _gpsSubscription = Geolocator.getPositionStream(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.medium,
          distanceFilter: 150,
        ),
      ).listen(_pushPositionToFirestore);
    } catch (_) {
      if (mounted) setState(() => _syncingGps = false);
    }
  }

  Future<void> _pushPositionToFirestore(Position pos) async {
    final existing = widget.space.locationFor(widget.myUid);
    final label = (existing != null && existing.label.isNotEmpty)
        ? existing.label
        : 'Live GPS';
    try {
      await ref.read(ourlyRepositoryProvider).updateHomeLocation(
            space: widget.space,
            targetUid: widget.myUid,
            label: label,
            lat: pos.latitude,
            lng: pos.longitude,
          );
      if (mounted) setState(() => _sessionStart = DateTime.now());
    } catch (_) {
      // Non-fatal background update
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final extra = context.ourlyColors;
    final unread = ref.watch(unreadNotificationCountProvider);
    final days = computeDaysTogether(widget.space.relationshipStartDate);

    final partnerUid = widget.space.partnerUidFor(widget.myUid);
    final myLoc = widget.space.locationFor(widget.myUid);
    final partnerLoc = widget.space.locationFor(partnerUid);
    final distanceKm =
        (myLoc != null && partnerLoc != null) ? haversineKm(myLoc, partnerLoc) : null;

    final stayMinutes =
        DateTime.now().difference(_sessionStart).inMinutes.clamp(1, 999);

    return Scaffold(
      body: LayoutBuilder(
        builder: (context, constraints) {
          final size = Size(constraints.maxWidth, constraints.maxHeight);
          final projected = projectPartnerPoints(
            size: size,
            myLoc: myLoc,
            partnerLoc: partnerLoc,
            panOffset: _panOffset,
          );
          final midPoint =
              (projected.myPos != null && projected.partnerPos != null)
                  ? Offset(
                      (projected.myPos!.dx + projected.partnerPos!.dx) / 2,
                      (projected.myPos!.dy + projected.partnerPos!.dy) / 2,
                    )
                  : null;

          return GestureDetector(
            onPanUpdate: (d) => setState(() => _panOffset += d.delta),
            child: Stack(
              children: [
                // Full-bleed stylized map canvas
                Positioned.fill(
                  child: CustomPaint(
                    painter: GeodesicMapPainter(
                      coastalStyle: _coastalStyle,
                      colors: extra,
                      arcColor: _coastalStyle ? extra.gpsPulse : scheme.primary,
                      myPoint: projected.myPos,
                      partnerPoint: projected.partnerPos,
                      panOffset: _panOffset,
                      zoom: _zoom,
                    ),
                  ),
                ),

                // Partner map pin
                if (projected.partnerPos != null)
                  _PositionedMapPin(
                    position: projected.partnerPos!,
                    name: widget.space.partnerName(widget.myUid),
                    avatarBase64: widget.space.partnerAvatar(widget.myUid),
                    cityLabel: partnerLoc?.label ?? 'Partner',
                    stayLabel: 'Partner pin',
                    showGpsBadge: false,
                    pulseAnimation: _pulseController,
                    accentColor: scheme.secondary,
                    onTap: widget.onOpenSavedSpots,
                  ),

                // My live GPS pin
                if (projected.myPos != null)
                  _PositionedMapPin(
                    position: projected.myPos!,
                    name: widget.space.myName(widget.myUid),
                    avatarBase64: widget.space.myAvatar(widget.myUid),
                    cityLabel: myLoc?.label ?? 'You',
                    stayLabel: 'Stay ${stayMinutes}min',
                    showGpsBadge: true,
                    pulseAnimation: _pulseController,
                    accentColor: extra.gpsPulse,
                    onTap: () =>
                        _checkAndStartLocationUpdates(requestIfNeeded: true),
                  ),

                // Distance badge along geodesic arc
                if (midPoint != null && distanceKm != null)
                  Positioned(
                    left: midPoint.dx - 52,
                    top: midPoint.dy - 18,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 6,
                      ),
                      decoration: BoxDecoration(
                        color: _coastalStyle ? extra.gpsPulse : scheme.primary,
                        borderRadius: BorderRadius.circular(20),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.16),
                            blurRadius: 10,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Text(
                        distanceKm < 1
                            ? '${(distanceKm * 1000).round()} m'
                            : '${distanceKm.toStringAsFixed(distanceKm < 10 ? 1 : 0)} km',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),

                // Empty location callout when no GPS pin exists yet
                if (myLoc == null && partnerLoc == null)
                  Center(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 28),
                      child: EditorialCard(
                        padding: const EdgeInsets.all(20),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.my_location_rounded,
                              size: 36,
                              color: scheme.primary,
                            ),
                            const SizedBox(height: 12),
                            Text(
                              'Share your live GPS spot',
                              style: Theme.of(context).textTheme.titleLarge,
                              textAlign: TextAlign.center,
                            ),
                            const SizedBox(height: 6),
                            Text(
                              'Turn on GPS to show your avatar on the map and track the live distance between you two.',
                              style: Theme.of(context).textTheme.bodySmall,
                              textAlign: TextAlign.center,
                            ),
                            const SizedBox(height: 16),
                            FilledButton.icon(
                              onPressed: () => _checkAndStartLocationUpdates(
                                requestIfNeeded: true,
                              ),
                              icon: const Icon(Icons.gps_fixed_rounded),
                              label: const Text('Enable Live GPS'),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),

                // TOP OVERLAY BAR: Settings, "Together for X days" ribbon, Notifications
                Positioned(
                  top: 0,
                  left: 0,
                  right: 0,
                  child: SafeArea(
                    bottom: false,
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                      child: Row(
                        children: [
                          _FloatingCircleButton(
                            icon: Icons.settings_outlined,
                            tooltip: 'Settings',
                            onTap: widget.onOpenSettings,
                          ),
                          const Spacer(),
                          GestureDetector(
                            onTap: widget.onOpenAnniversaries,
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 20,
                                vertical: 10,
                              ),
                              decoration: BoxDecoration(
                                color: scheme.surface.withValues(alpha: 0.96),
                                borderRadius: BorderRadius.circular(22),
                                border: Border.all(
                                  color: extra.accentRibbonBorder,
                                  width: 2.2,
                                ),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withValues(alpha: 0.08),
                                    blurRadius: 12,
                                    offset: const Offset(0, 4),
                                  ),
                                ],
                              ),
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    'Together for',
                                    style: Theme.of(context)
                                        .textTheme
                                        .labelSmall
                                        ?.copyWith(color: scheme.onSurfaceVariant),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    '${days.totalDays} days',
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleMedium
                                        ?.copyWith(fontWeight: FontWeight.w800),
                                  ),
                                ],
                              ),
                            ),
                          ),
                          const Spacer(),
                          _FloatingCircleButton(
                            icon: Icons.notifications_none_rounded,
                            tooltip: 'Notifications',
                            badgeCount: unread,
                            onTap: widget.onOpenNotifications,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),

                // Floating "Save spot? >" pill (left side above bottom bar)
                Positioned(
                  left: 16,
                  bottom: 24,
                  child: Material(
                    color: scheme.surface.withValues(alpha: 0.96),
                    elevation: 3,
                    shadowColor: Colors.black26,
                    borderRadius: BorderRadius.circular(24),
                    child: InkWell(
                      onTap: widget.onOpenSavedSpots,
                      borderRadius: BorderRadius.circular(24),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 12,
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              myLoc != null
                                  ? 'Been here before'
                                  : 'Add a spot',
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                            const SizedBox(width: 10),
                            Text(
                              'Save spot?',
                              style: Theme.of(context)
                                  .textTheme
                                  .labelLarge
                                  ?.copyWith(
                                    color: _coastalStyle
                                        ? extra.gpsPulse
                                        : scheme.primary,
                                  ),
                            ),
                            Icon(
                              Icons.chevron_right_rounded,
                              size: 18,
                              color: _coastalStyle
                                  ? extra.gpsPulse
                                  : scheme.primary,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),

                // RIGHT FLOATING ACTION STACK: Quick Snap Camera, Recenter GPS, Layers
                Positioned(
                  right: 16,
                  bottom: 24,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      FloatingActionButton(
                        heroTag: 'quick_snap_fab',
                        onPressed: widget.onOpenQuickSnap,
                        backgroundColor: scheme.primary,
                        foregroundColor: scheme.onPrimary,
                        tooltip: 'Quick Snap Camera',
                        child: const Icon(Icons.photo_camera_rounded),
                      ),
                      const SizedBox(height: 12),
                      _FloatingCircleButton(
                        icon: _syncingGps
                            ? Icons.sync_rounded
                            : (_hasGpsPermission
                                ? Icons.my_location_rounded
                                : Icons.location_searching_rounded),
                        tooltip: 'Recenter & Sync GPS',
                        onTap: () {
                          setState(() {
                            _panOffset = Offset.zero;
                            _zoom = 1.0;
                          });
                          _checkAndStartLocationUpdates(requestIfNeeded: true);
                        },
                      ),
                      const SizedBox(height: 10),
                      _FloatingCircleButton(
                        icon: Icons.layers_outlined,
                        tooltip: _coastalStyle
                            ? 'Switch to Warm Editorial map'
                            : 'Switch to Coastal Atlas map',
                        onTap: () =>
                            setState(() => _coastalStyle = !_coastalStyle),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _FloatingCircleButton extends StatelessWidget {
  const _FloatingCircleButton({
    required this.icon,
    required this.tooltip,
    required this.onTap,
    this.badgeCount = 0,
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback onTap;
  final int badgeCount;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Tooltip(
      message: tooltip,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Material(
            color: scheme.surface.withValues(alpha: 0.96),
            shape: const CircleBorder(),
            elevation: 3,
            shadowColor: Colors.black26,
            child: InkWell(
              customBorder: const CircleBorder(),
              onTap: onTap,
              child: SizedBox(
                width: 48,
                height: 48,
                child: Icon(icon, color: scheme.onSurface),
              ),
            ),
          ),
          if (badgeCount > 0)
            Positioned(
              right: -2,
              top: -2,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: scheme.primary,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  badgeCount > 9 ? '9+' : '$badgeCount',
                  style: TextStyle(
                    color: scheme.onPrimary,
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _PositionedMapPin extends StatelessWidget {
  const _PositionedMapPin({
    required this.position,
    required this.name,
    required this.avatarBase64,
    required this.cityLabel,
    required this.stayLabel,
    required this.showGpsBadge,
    required this.pulseAnimation,
    required this.accentColor,
    required this.onTap,
  });

  final Offset position;
  final String name;
  final String avatarBase64;
  final String cityLabel;
  final String stayLabel;
  final bool showGpsBadge;
  final Animation<double> pulseAnimation;
  final Color accentColor;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Positioned(
      left: position.dx - 56,
      top: position.dy - 74,
      child: GestureDetector(
        onTap: onTap,
        child: SizedBox(
          width: 112,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              // Stay duration bubble
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: scheme.surface.withValues(alpha: 0.96),
                  borderRadius: BorderRadius.circular(14),
                  boxShadow: const [
                    BoxShadow(
                      color: Colors.black12,
                      blurRadius: 8,
                      offset: Offset(0, 3),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.schedule_rounded,
                      size: 13,
                      color: scheme.onSurfaceVariant,
                    ),
                    const SizedBox(width: 4),
                    Flexible(
                      child: Text(
                        stayLabel,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.labelSmall,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 6),
              // Pulsing avatar pin
              Stack(
                alignment: Alignment.center,
                children: [
                  AnimatedBuilder(
                    animation: pulseAnimation,
                    builder: (_, __) {
                      final scale = 1.0 + (pulseAnimation.value * 0.42);
                      final alpha = (1.0 - pulseAnimation.value) * 0.35;
                      return Transform.scale(
                        scale: scale,
                        child: Container(
                          width: 58,
                          height: 58,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: accentColor.withValues(alpha: alpha),
                          ),
                        ),
                      );
                    },
                  ),
                  PartnerAvatar(
                    name: name,
                    photoBase64: avatarBase64,
                    size: 58,
                    borderColor: Colors.white,
                    borderWidth: 3.5,
                  ),
                ],
              ),
              const SizedBox(height: 4),
              if (showGpsBadge)
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(
                    color: const Color(0xCC222226),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.circle, size: 7, color: Color(0xFFFF4D6D)),
                      SizedBox(width: 4),
                      Text(
                        'GPS ›',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                )
              else
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(
                    color: scheme.surface.withValues(alpha: 0.92),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(
                    cityLabel,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
