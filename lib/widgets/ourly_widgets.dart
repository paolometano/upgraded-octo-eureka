import 'dart:math' as math;
import 'dart:typed_data';
import 'package:flutter/material.dart';

import '../models/ourly_models.dart';
import '../theme/ourly_theme.dart';
import '../utils/media_utils.dart';

/// Signature Warm Rose & Linen Editorial card container.
class EditorialCard extends StatelessWidget {
  const EditorialCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(20),
    this.color,
    this.borderColor,
    this.onTap,
    this.radius = 24,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color? color;
  final Color? borderColor;
  final VoidCallback? onTap;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final card = Container(
      decoration: BoxDecoration(
        color: color ?? scheme.surface,
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(
          color: borderColor ?? scheme.outline.withValues(alpha: 0.7),
        ),
      ),
      child: Padding(padding: padding, child: child),
    );

    if (onTap == null) return card;
    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(radius),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(radius),
        child: card,
      ),
    );
  }
}

/// Circular partner avatar decoding optional Base64 JPEG or showing stylized initials.
class PartnerAvatar extends StatelessWidget {
  const PartnerAvatar({
    super.key,
    required this.name,
    this.photoBase64 = '',
    this.size = 44,
    this.borderColor,
    this.borderWidth = 2,
    this.backgroundColor,
  });

  final String name;
  final String photoBase64;
  final double size;
  final Color? borderColor;
  final double borderWidth;
  final Color? backgroundColor;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final Uint8List? bytes = decodeBase64Bytes(photoBase64);
    final initial =
        name.trim().isNotEmpty ? name.trim().substring(0, 1).toUpperCase() : '?';

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: backgroundColor ?? scheme.primaryContainer,
        border: Border.all(
          color: borderColor ?? scheme.surface,
          width: borderWidth,
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: bytes != null
          ? Image.memory(
              bytes,
              fit: BoxFit.cover,
              width: size,
              height: size,
              errorBuilder: (_, __, ___) => _Initials(
                initial: initial,
                size: size,
                color: scheme.onPrimaryContainer,
              ),
            )
          : _Initials(
              initial: initial,
              size: size,
              color: scheme.onPrimaryContainer,
            ),
    );
  }
}

class _Initials extends StatelessWidget {
  const _Initials({
    required this.initial,
    required this.size,
    required this.color,
  });

  final String initial;
  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Text(
        initial,
        style: TextStyle(
          fontFamily: 'PlayfairDisplay',
          fontSize: size * 0.42,
          fontWeight: FontWeight.w700,
          color: color,
        ),
      ),
    );
  }
}

/// Overlapping dual-partner avatar emblem.
class OverlappingCoupleAvatars extends StatelessWidget {
  const OverlappingCoupleAvatars({
    super.key,
    required this.myName,
    required this.myAvatar,
    required this.partnerName,
    required this.partnerAvatar,
    this.size = 44,
  });

  final String myName;
  final String myAvatar;
  final String partnerName;
  final String partnerAvatar;
  final double size;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return SizedBox(
      width: size * 1.65,
      height: size,
      child: Stack(
        children: [
          Positioned(
            left: 0,
            child: PartnerAvatar(
              name: myName,
              photoBase64: myAvatar,
              size: size,
              borderColor: scheme.surface,
              borderWidth: 2.5,
            ),
          ),
          Positioned(
            left: size * 0.65,
            child: PartnerAvatar(
              name: partnerName,
              photoBase64: partnerAvatar,
              size: size,
              backgroundColor: scheme.secondaryContainer,
              borderColor: scheme.surface,
              borderWidth: 2.5,
            ),
          ),
        ],
      ),
    );
  }
}

/// Warm empty-state illustration card.
class OurlyEmptyState extends StatelessWidget {
  const OurlyEmptyState({
    super.key,
    required this.icon,
    required this.title,
    required this.subtitle,
    this.actionLabel,
    this.onAction,
    this.assetImage,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final String? actionLabel;
  final VoidCallback? onAction;
  final String? assetImage;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 420),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (assetImage != null) ...[
                ClipRRect(
                  borderRadius: BorderRadius.circular(24),
                  child: Image.asset(
                    assetImage!,
                    height: 168,
                    width: double.infinity,
                    fit: BoxFit.cover,
                  ),
                ),
                const SizedBox(height: 20),
              ] else ...[
                Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(
                    color: scheme.primaryContainer,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(icon, size: 30, color: scheme.primary),
                ),
                const SizedBox(height: 16),
              ],
              Text(
                title,
                textAlign: TextAlign.center,
                style: textTheme.titleLarge,
              ),
              const SizedBox(height: 8),
              Text(
                subtitle,
                textAlign: TextAlign.center,
                style: textTheme.bodyMedium?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
              if (actionLabel != null && onAction != null) ...[
                const SizedBox(height: 20),
                FilledButton.icon(
                  onPressed: onAction,
                  icon: const Icon(Icons.add_rounded),
                  label: Text(actionLabel!),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// Inline error notice card.
class ErrorBanner extends StatelessWidget {
  const ErrorBanner({super.key, required this.message, this.onRetry});

  final String message;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: scheme.errorContainer,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Row(
        children: [
          Icon(Icons.error_outline_rounded, color: scheme.onErrorContainer),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              message,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: scheme.onErrorContainer,
                  ),
            ),
          ),
          if (onRetry != null)
            TextButton(
              onPressed: onRetry,
              child: Text(
                'Retry',
                style: TextStyle(color: scheme.onErrorContainer),
              ),
            ),
        ],
      ),
    );
  }
}

/// Stylized Coastal Atlas & Warm Editorial live-map canvas painter
/// that projects both partner GPS coordinates with soft coastline landmasses,
/// subtle graticule lines, and a dashed geodesic violet/rose arc connecting them.
class GeodesicMapPainter extends CustomPainter {
  GeodesicMapPainter({
    required this.coastalStyle,
    required this.colors,
    required this.arcColor,
    required this.myPoint,
    required this.partnerPoint,
    required this.panOffset,
    required this.zoom,
  });

  final bool coastalStyle;
  final OurlyColors colors;
  final Color arcColor;
  final Offset? myPoint;
  final Offset? partnerPoint;
  final Offset panOffset;
  final double zoom;

  @override
  void paint(Canvas canvas, Size size) {
    final water =
        coastalStyle ? colors.mapWaterCoastal : colors.mapWaterEditorial;
    final land =
        coastalStyle ? colors.mapLandCoastal : colors.mapLandEditorial;
    final landStroke = coastalStyle
        ? colors.mapLandStrokeCoastal
        : colors.mapLandStrokeEditorial;

    // 1. Ocean / Paper background
    canvas.drawRect(Offset.zero & size, Paint()..color = water);

    // 2. Subtle latitude / longitude graticule lines
    final gridPaint = Paint()
      ..color = landStroke.withValues(alpha: 0.28)
      ..strokeWidth = 1.0;
    const step = 72.0;
    for (double x = (panOffset.dx % step); x < size.width; x += step) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), gridPaint);
    }
    for (double y = (panOffset.dy % step); y < size.height; y += step) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }

    // 3. Organic island/archipelago landmass contours inspired by the Coastal Atlas
    final landFill = Paint()..color = land;
    final borderPaint = Paint()
      ..color = landStroke.withValues(alpha: 0.75)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.8;

    void drawIsland(List<Offset> normPts) {
      final path = Path();
      for (var i = 0; i < normPts.length; i++) {
        final px = size.width * normPts[i].dx + panOffset.dx * 0.45;
        final py = size.height * normPts[i].dy + panOffset.dy * 0.45;
        if (i == 0) {
          path.moveTo(px, py);
        } else {
          final prevX = size.width * normPts[i - 1].dx + panOffset.dx * 0.45;
          final prevY = size.height * normPts[i - 1].dy + panOffset.dy * 0.45;
          final midX = (prevX + px) / 2;
          final midY = (prevY + py) / 2;
          path.quadraticBezierTo(prevX, prevY, midX, midY);
        }
      }
      path.close();
      canvas.drawPath(path, landFill);
      canvas.drawPath(path, borderPaint);
    }

    // North-west archipelago landmass
    drawIsland(const [
      Offset(0.08, 0.24),
      Offset(0.28, 0.16),
      Offset(0.46, 0.25),
      Offset(0.50, 0.42),
      Offset(0.37, 0.56),
      Offset(0.18, 0.52),
      Offset(0.06, 0.38),
    ]);

    // North-east coastal island
    drawIsland(const [
      Offset(0.60, 0.08),
      Offset(0.95, 0.10),
      Offset(1.02, 0.34),
      Offset(0.84, 0.42),
      Offset(0.62, 0.32),
      Offset(0.54, 0.20),
    ]);

    // Central island ribbon
    drawIsland(const [
      Offset(0.47, 0.40),
      Offset(0.62, 0.36),
      Offset(0.66, 0.50),
      Offset(0.54, 0.57),
      Offset(0.44, 0.50),
    ]);

    // South-east peninsula landmass
    drawIsland(const [
      Offset(0.48, 0.62),
      Offset(0.88, 0.56),
      Offset(1.06, 0.72),
      Offset(0.96, 0.96),
      Offset(0.58, 0.94),
      Offset(0.36, 0.84),
      Offset(0.42, 0.72),
    ]);

    // South-west smaller island
    drawIsland(const [
      Offset(0.04, 0.78),
      Offset(0.26, 0.74),
      Offset(0.34, 0.88),
      Offset(0.16, 0.96),
      Offset(0.02, 0.90),
    ]);

    // 4. Dashed curved geodesic arc connecting both partners
    if (myPoint != null && partnerPoint != null) {
      final a = myPoint!;
      final b = partnerPoint!;
      final mid = Offset((a.dx + b.dx) / 2, (a.dy + b.dy) / 2);
      final dx = b.dx - a.dx;
      final dy = b.dy - a.dy;
      final dist = math.sqrt(dx * dx + dy * dy);
      final control = Offset(
        mid.dx - dy * 0.14,
        mid.dy + dx * 0.14 - math.min(28.0, dist * 0.06),
      );

      final arcPath = Path()
        ..moveTo(a.dx, a.dy)
        ..quadraticBezierTo(control.dx, control.dy, b.dx, b.dy);

      final dashPaint = Paint()
        ..color = arcColor
        ..strokeWidth = 4.0
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round;

      const dashLen = 10.0;
      const gapLen = 10.0;
      for (final metric in arcPath.computeMetrics()) {
        double distance = 0.0;
        while (distance < metric.length) {
          final next = math.min(distance + dashLen, metric.length);
          canvas.drawPath(metric.extractPath(distance, next), dashPaint);
          distance = next + gapLen;
        }
      }
    }
  }

  @override
  bool shouldRepaint(covariant GeodesicMapPainter oldDelegate) {
    return coastalStyle != oldDelegate.coastalStyle ||
        myPoint != oldDelegate.myPoint ||
        partnerPoint != oldDelegate.partnerPoint ||
        panOffset != oldDelegate.panOffset ||
        zoom != oldDelegate.zoom;
  }
}

/// Projects two PartnerLocations into normalized viewport points with clean breathing room.
({Offset? myPos, Offset? partnerPos}) projectPartnerPoints({
  required Size size,
  required PartnerLocation? myLoc,
  required PartnerLocation? partnerLoc,
  required Offset panOffset,
}) {
  if (myLoc == null && partnerLoc == null) {
    return (myPos: null, partnerPos: null);
  }
  if (myLoc != null && partnerLoc == null) {
    return (
      myPos: Offset(size.width * 0.5 + panOffset.dx,
          size.height * 0.48 + panOffset.dy),
      partnerPos: null,
    );
  }
  if (myLoc == null && partnerLoc != null) {
    return (
      myPos: null,
      partnerPos: Offset(size.width * 0.5 + panOffset.dx,
          size.height * 0.48 + panOffset.dy),
    );
  }

  final a = myLoc!;
  final b = partnerLoc!;
  final minLat = math.min(a.lat, b.lat);
  final maxLat = math.max(a.lat, b.lat);
  final minLng = math.min(a.lng, b.lng);
  final maxLng = math.max(a.lng, b.lng);
  final latSpan = math.max(maxLat - minLat, 0.02);
  final lngSpan = math.max(maxLng - minLng, 0.02);

  Offset project(PartnerLocation loc) {
    final nx = ((loc.lng - minLng) / lngSpan).clamp(0.0, 1.0);
    final ny = 1.0 - ((loc.lat - minLat) / latSpan).clamp(0.0, 1.0);
    final x = size.width * (0.24 + nx * 0.52) + panOffset.dx;
    final y = size.height * (0.31 + ny * 0.38) + panOffset.dy;
    return Offset(x, y);
  }

  final p1 = project(a);
  final p2 = project(b);
  if ((p1 - p2).distance < 48) {
    return (
      myPos: Offset(size.width * 0.42 + panOffset.dx,
          size.height * 0.44 + panOffset.dy),
      partnerPos: Offset(size.width * 0.58 + panOffset.dx,
          size.height * 0.56 + panOffset.dy),
    );
  }
  return (myPos: p1, partnerPos: p2);
}
