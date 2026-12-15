import 'package:material_ui/material_ui.dart';
import 'screens.dart';
import 'theme.dart';

void main() {
  runApp(const KloverApp());
}

class KloverApp extends StatelessWidget {
  const KloverApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Klover',
      debugShowCheckedModeBanner: false,
      theme: kloverTheme(),
      initialRoute: _initialRoute(),
      onGenerateRoute: (settings) {
        final name = settings.name ?? '/';
        if (name.startsWith('/preview/')) {
          return MaterialPageRoute(builder: (_) => previewFor(name.substring('/preview/'.length)));
        }
        return MaterialPageRoute(builder: (_) => const SignInScreen());
      },
    );
  }
}

String _initialRoute() {
  final fragment = Uri.base.fragment;
  if (fragment.isNotEmpty) return fragment.startsWith('/') ? fragment : '/$fragment';
  final path = Uri.base.path;
  if (path.length > 1) return path;
  return '/';
}
