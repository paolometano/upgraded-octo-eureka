import 'package:flutter/material.dart';

/// Custom editorial design tokens mirroring Ourly's Warm Linen & Espresso Plum themes.
@immutable
class OurlyColors extends ThemeExtension<OurlyColors> {
  const OurlyColors({
    required this.noteBlush,
    required this.noteSand,
    required this.noteSage,
    required this.noteCream,
    required this.mapWaterCoastal,
    required this.mapLandCoastal,
    required this.mapLandStrokeCoastal,
    required this.mapWaterEditorial,
    required this.mapLandEditorial,
    required this.mapLandStrokeEditorial,
    required this.accentRibbonBorder,
    required this.accentRibbonGlow,
    required this.gpsPulse,
  });

  final Color noteBlush;
  final Color noteSand;
  final Color noteSage;
  final Color noteCream;
  final Color mapWaterCoastal;
  final Color mapLandCoastal;
  final Color mapLandStrokeCoastal;
  final Color mapWaterEditorial;
  final Color mapLandEditorial;
  final Color mapLandStrokeEditorial;
  final Color accentRibbonBorder;
  final Color accentRibbonGlow;
  final Color gpsPulse;

  Color tintFor(String key) {
    switch (key) {
      case 'sand':
        return noteSand;
      case 'sage':
        return noteSage;
      case 'cream':
        return noteCream;
      case 'blush':
      default:
        return noteBlush;
    }
  }

  static const light = OurlyColors(
    noteBlush: Color(0xFFFDF0F2),
    noteSand: Color(0xFFFAF2E8),
    noteSage: Color(0xFFEEF4F0),
    noteCream: Color(0xFFFBF7EE),
    mapWaterCoastal: Color(0xFF8BD8F2),
    mapLandCoastal: Color(0xFFC8EED4),
    mapLandStrokeCoastal: Color(0xFF8CC5A3),
    mapWaterEditorial: Color(0xFFF3E9E2),
    mapLandEditorial: Color(0xFFFFFBF8),
    mapLandStrokeEditorial: Color(0xFFE0CFC5),
    accentRibbonBorder: Color(0xFFF5A7C4),
    accentRibbonGlow: Color(0xFFFFF2F7),
    gpsPulse: Color(0xFF8A6CF5),
  );

  static const dark = OurlyColors(
    noteBlush: Color(0xFF332127),
    noteSand: Color(0xFF302620),
    noteSage: Color(0xFF212E27),
    noteCream: Color(0xFF2D2821),
    mapWaterCoastal: Color(0xFF1A3A4A),
    mapLandCoastal: Color(0xFF234538),
    mapLandStrokeCoastal: Color(0xFF356352),
    mapWaterEditorial: Color(0xFF1E171B),
    mapLandEditorial: Color(0xFF2A2126),
    mapLandStrokeEditorial: Color(0xFF473740),
    accentRibbonBorder: Color(0xFFE88B9E),
    accentRibbonGlow: Color(0xFF38202A),
    gpsPulse: Color(0xFFA78BFA),
  );

  @override
  OurlyColors copyWith({
    Color? noteBlush,
    Color? noteSand,
    Color? noteSage,
    Color? noteCream,
    Color? mapWaterCoastal,
    Color? mapLandCoastal,
    Color? mapLandStrokeCoastal,
    Color? mapWaterEditorial,
    Color? mapLandEditorial,
    Color? mapLandStrokeEditorial,
    Color? accentRibbonBorder,
    Color? accentRibbonGlow,
    Color? gpsPulse,
  }) {
    return OurlyColors(
      noteBlush: noteBlush ?? this.noteBlush,
      noteSand: noteSand ?? this.noteSand,
      noteSage: noteSage ?? this.noteSage,
      noteCream: noteCream ?? this.noteCream,
      mapWaterCoastal: mapWaterCoastal ?? this.mapWaterCoastal,
      mapLandCoastal: mapLandCoastal ?? this.mapLandCoastal,
      mapLandStrokeCoastal: mapLandStrokeCoastal ?? this.mapLandStrokeCoastal,
      mapWaterEditorial: mapWaterEditorial ?? this.mapWaterEditorial,
      mapLandEditorial: mapLandEditorial ?? this.mapLandEditorial,
      mapLandStrokeEditorial:
          mapLandStrokeEditorial ?? this.mapLandStrokeEditorial,
      accentRibbonBorder: accentRibbonBorder ?? this.accentRibbonBorder,
      accentRibbonGlow: accentRibbonGlow ?? this.accentRibbonGlow,
      gpsPulse: gpsPulse ?? this.gpsPulse,
    );
  }

  @override
  OurlyColors lerp(ThemeExtension<OurlyColors>? other, double t) {
    if (other is! OurlyColors) return this;
    return OurlyColors(
      noteBlush: Color.lerp(noteBlush, other.noteBlush, t)!,
      noteSand: Color.lerp(noteSand, other.noteSand, t)!,
      noteSage: Color.lerp(noteSage, other.noteSage, t)!,
      noteCream: Color.lerp(noteCream, other.noteCream, t)!,
      mapWaterCoastal: Color.lerp(mapWaterCoastal, other.mapWaterCoastal, t)!,
      mapLandCoastal: Color.lerp(mapLandCoastal, other.mapLandCoastal, t)!,
      mapLandStrokeCoastal:
          Color.lerp(mapLandStrokeCoastal, other.mapLandStrokeCoastal, t)!,
      mapWaterEditorial:
          Color.lerp(mapWaterEditorial, other.mapWaterEditorial, t)!,
      mapLandEditorial:
          Color.lerp(mapLandEditorial, other.mapLandEditorial, t)!,
      mapLandStrokeEditorial: Color.lerp(
          mapLandStrokeEditorial, other.mapLandStrokeEditorial, t)!,
      accentRibbonBorder:
          Color.lerp(accentRibbonBorder, other.accentRibbonBorder, t)!,
      accentRibbonGlow:
          Color.lerp(accentRibbonGlow, other.accentRibbonGlow, t)!,
      gpsPulse: Color.lerp(gpsPulse, other.gpsPulse, t)!,
    );
  }
}

class OurlyTheme {
  // Light — Warm Linen & Terracotta Rose
  static const ColorScheme lightScheme = ColorScheme(
    brightness: Brightness.light,
    primary: Color(0xFFB84A62),
    onPrimary: Color(0xFFFFFFFF),
    primaryContainer: Color(0xFFFADCE2),
    onPrimaryContainer: Color(0xFF42101E),
    secondary: Color(0xFF8F6A58),
    onSecondary: Color(0xFFFFFFFF),
    secondaryContainer: Color(0xFFF2E3DA),
    onSecondaryContainer: Color(0xFF342219),
    tertiary: Color(0xFF5F7A68),
    onTertiary: Color(0xFFFFFFFF),
    tertiaryContainer: Color(0xFFE1ECE4),
    onTertiaryContainer: Color(0xFF1A3022),
    error: Color(0xFFB83B3B),
    onError: Color(0xFFFFFFFF),
    errorContainer: Color(0xFFF9DEDC),
    onErrorContainer: Color(0xFF410E0B),
    surface: Color(0xFFFFFDFB),
    onSurface: Color(0xFF261C20),
    surfaceContainerLowest: Color(0xFFFFFFFF),
    surfaceContainerLow: Color(0xFFFAF6F2),
    surfaceContainer: Color(0xFFF5EEE9),
    surfaceContainerHigh: Color(0xFFF2E9E4),
    surfaceContainerHighest: Color(0xFFECE0D9),
    onSurfaceVariant: Color(0xFF6E5B62),
    outline: Color(0xFFE4D6CF),
    outlineVariant: Color(0xFFEDE2DC),
    shadow: Color(0xFF261C20),
    scrim: Color(0xFF000000),
    inverseSurface: Color(0xFF33282C),
    onInverseSurface: Color(0xFFFAF6F2),
    inversePrimary: Color(0xFFE88B9E),
  );

  // Dark — Espresso Plum & Velvet Rose
  static const ColorScheme darkScheme = ColorScheme(
    brightness: Brightness.dark,
    primary: Color(0xFFE88B9E),
    onPrimary: Color(0xFF45101F),
    primaryContainer: Color(0xFF532533),
    onPrimaryContainer: Color(0xFFFFD9E1),
    secondary: Color(0xFFD6B4A3),
    onSecondary: Color(0xFF392319),
    secondaryContainer: Color(0xFF43312A),
    onSecondaryContainer: Color(0xFFF5DFD3),
    tertiary: Color(0xFF9EC0A9),
    onTertiary: Color(0xFF15301F),
    tertiaryContainer: Color(0xFF263B2D),
    onTertiaryContainer: Color(0xFFCDE5D4),
    error: Color(0xFFF28B82),
    onError: Color(0xFF601410),
    errorContainer: Color(0xFF5E1F1D),
    onErrorContainer: Color(0xFFF9DEDC),
    surface: Color(0xFF221B1F),
    onSurface: Color(0xFFF5ECEE),
    surfaceContainerLowest: Color(0xFF171215),
    surfaceContainerLow: Color(0xFF1D171A),
    surfaceContainer: Color(0xFF261E23),
    surfaceContainerHigh: Color(0xFF2E242A),
    surfaceContainerHighest: Color(0xFF382C33),
    onSurfaceVariant: Color(0xFFB8A3AA),
    outline: Color(0xFF473740),
    outlineVariant: Color(0xFF34282F),
    shadow: Color(0xFF000000),
    scrim: Color(0xFF000000),
    inverseSurface: Color(0xFFF5ECEE),
    onInverseSurface: Color(0xFF221B1F),
    inversePrimary: Color(0xFFB84A62),
  );

  static TextTheme _buildTextTheme(ColorScheme scheme) {
    return TextTheme(
      displayLarge: TextStyle(
        fontFamily: 'PlayfairDisplay',
        fontSize: 40,
        fontWeight: FontWeight.w700,
        letterSpacing: -0.5,
        color: scheme.onSurface,
      ),
      displaySmall: TextStyle(
        fontFamily: 'PlayfairDisplay',
        fontSize: 32,
        fontWeight: FontWeight.w700,
        letterSpacing: -0.3,
        color: scheme.onSurface,
      ),
      headlineMedium: TextStyle(
        fontFamily: 'PlayfairDisplay',
        fontSize: 26,
        fontWeight: FontWeight.w700,
        color: scheme.onSurface,
      ),
      headlineSmall: TextStyle(
        fontFamily: 'PlayfairDisplay',
        fontSize: 22,
        fontWeight: FontWeight.w600,
        color: scheme.onSurface,
      ),
      titleLarge: TextStyle(
        fontFamily: 'PlayfairDisplay',
        fontSize: 20,
        fontWeight: FontWeight.w600,
        color: scheme.onSurface,
      ),
      titleMedium: TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontSize: 16,
        fontWeight: FontWeight.w600,
        color: scheme.onSurface,
      ),
      titleSmall: TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontSize: 14,
        fontWeight: FontWeight.w600,
        color: scheme.onSurface,
      ),
      bodyLarge: TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontSize: 15,
        height: 1.45,
        color: scheme.onSurface,
      ),
      bodyMedium: TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontSize: 14,
        height: 1.45,
        color: scheme.onSurface,
      ),
      bodySmall: TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontSize: 12,
        height: 1.35,
        color: scheme.onSurfaceVariant,
      ),
      labelLarge: TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontSize: 14,
        fontWeight: FontWeight.w600,
        color: scheme.onSurface,
      ),
      labelMedium: TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontSize: 12,
        fontWeight: FontWeight.w600,
        color: scheme.onSurfaceVariant,
      ),
      labelSmall: TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontSize: 11,
        fontWeight: FontWeight.w500,
        letterSpacing: 0.4,
        color: scheme.onSurfaceVariant,
      ),
    );
  }

  static ThemeData light() => _build(lightScheme, OurlyColors.light, const Color(0xFFFAF6F2));

  static ThemeData dark() => _build(darkScheme, OurlyColors.dark, const Color(0xFF171215));

  static ThemeData _build(
    ColorScheme scheme,
    OurlyColors extra,
    Color scaffoldBg,
  ) {
    final textTheme = _buildTextTheme(scheme);
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: scaffoldBg,
      textTheme: textTheme,
      fontFamily: 'PlusJakartaSans',
      extensions: [extra],
      appBarTheme: AppBarTheme(
        backgroundColor: scaffoldBg,
        foregroundColor: scheme.onSurface,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: textTheme.headlineSmall,
      ),
      cardTheme: CardThemeData(
        color: scheme.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(24),
          side: BorderSide(color: scheme.outline.withValues(alpha: 0.7)),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(48, 52),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
          ),
          textStyle: const TextStyle(
            fontFamily: 'PlusJakartaSans',
            fontSize: 15,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(48, 48),
          side: BorderSide(color: scheme.outline),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: scheme.surfaceContainerLow,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(18),
          borderSide: BorderSide(color: scheme.outline),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(18),
          borderSide: BorderSide(color: scheme.outline),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(18),
          borderSide: BorderSide(color: scheme.primary, width: 1.6),
        ),
      ),
      chipTheme: ChipThemeData(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
        side: BorderSide(color: scheme.outline.withValues(alpha: 0.8)),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: scheme.surface,
        indicatorColor: scheme.primaryContainer,
        elevation: 0,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            fontFamily: 'PlusJakartaSans',
            fontSize: 12,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
            color: selected ? scheme.primary : scheme.onSurfaceVariant,
          );
        }),
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
      ),
    );
  }
}

extension OurlyThemeX on BuildContext {
  OurlyColors get ourlyColors =>
      Theme.of(this).extension<OurlyColors>() ?? OurlyColors.light;
}
