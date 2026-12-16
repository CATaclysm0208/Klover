import 'package:material_ui/material_ui.dart';
import 'package:google_fonts/google_fonts.dart';

const paper = Color(0xFFF4EFE4);
const card = Color(0xFFFFFBF5);
const ink = Color(0xFF1C1915);
const inkSoft = Color(0xFF5E584E);
const line = Color(0xFFE3DACB);
const sage = Color(0xFF4F7A5E);
const sageLip = Color(0xFF3D624A);
const sageWash = Color(0xFFE6F0E4);
const yesGreen = Color(0xFFD6FF4A);
const noRed = Color(0xFFE24B2A);
const dueOrange = Color(0xFFE07A2F);
const waitYellow = Color(0xFFE2B43A);
const okGreen = Color(0xFF2F9E62);

ThemeData kloverTheme() {
  final body = GoogleFonts.atkinsonHyperlegible(color: ink, fontSize: 17, height: 1.45);
  final display = GoogleFonts.fredoka(color: ink, fontWeight: FontWeight.w600);
  return ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: paper,
    colorScheme: const ColorScheme.light(primary: ink, surface: card, onSurface: ink),
    textTheme: TextTheme(
      bodyMedium: body,
      bodyLarge: body,
      titleLarge: display.copyWith(fontSize: 34),
      titleMedium: display.copyWith(fontSize: 22),
      labelLarge: display.copyWith(fontSize: 18),
    ),
  );
}

TextStyle fredoka(double size, [FontWeight weight = FontWeight.w600]) {
  return GoogleFonts.fredoka(color: ink, fontSize: size, fontWeight: weight, height: 1.1);
}

TextStyle atkinson(double size, {Color color = ink}) {
  return GoogleFonts.atkinsonHyperlegible(color: color, fontSize: size, height: 1.45);
}
