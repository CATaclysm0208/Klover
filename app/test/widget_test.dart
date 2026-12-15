import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:klover/screens.dart';
import 'package:klover/theme.dart';

void main() {
  setUpAll(() {
    GoogleFonts.config.allowRuntimeFetching = false;
  });

  testWidgets('the shell shows the product name', (tester) async {
    await tester.pumpWidget(MaterialApp(theme: kloverTheme(), home: const ShellScreen()));
    expect(find.text('Klover'), findsOneWidget);
  });
}
