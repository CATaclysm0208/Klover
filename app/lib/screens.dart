import 'package:material_ui/material_ui.dart';
import 'theme.dart';
import 'widgets.dart';

class ShellScreen extends StatelessWidget {
  const ShellScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Stage(
      child: Align(
        alignment: Alignment.topLeft,
        child: Text('Klover', style: fredoka(40)),
      ),
    );
  }
}

class SignInScreen extends StatefulWidget {
  const SignInScreen({super.key, this.onContinue});
  final VoidCallback? onContinue;

  @override
  State<SignInScreen> createState() => _SignInScreenState();
}

class _SignInScreenState extends State<SignInScreen> {
  final _email = TextEditingController();
  bool _account = false;

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  bool get _emailOk {
    final value = _email.text.trim();
    return value.contains('@') && value.split('@').last.contains('.');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Align(
          alignment: Alignment.topCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
              child: _account ? _emailStep() : _landing(),
            ),
          ),
        ),
      ),
    );
  }

  Widget _landing() {
    return Column(
      children: [
        const Spacer(),
        Text('klover', style: fredoka(46).copyWith(color: const Color(0xFF58CC02), letterSpacing: -0.6)),
        const SizedBox(height: 8),
        Text('One goal. Your room checks it.', textAlign: TextAlign.center, style: atkinson(16, color: const Color(0xFFAFAFAF))),
        const Spacer(),
        _DuoButton(
          label: 'GET STARTED',
          background: const Color(0xFF58CC02),
          shadow: const Color(0xFF58A700),
          foreground: Colors.white,
          onPressed: widget.onContinue,
        ),
        const SizedBox(height: 12),
        _DuoButton(
          label: 'I ALREADY HAVE AN ACCOUNT',
          background: Colors.white,
          shadow: const Color(0xFFE5E5E5),
          foreground: const Color(0xFFAFAFAF),
          border: const Color(0xFFE5E5E5),
          onPressed: () => setState(() => _account = true),
        ),
      ],
    );
  }

  Widget _emailStep() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        IconButton(
          onPressed: () => setState(() => _account = false),
          icon: const Icon(Icons.chevron_left, size: 32, color: Color(0xFFAFAFAF)),
        ),
        const Spacer(),
        Text('Email', style: fredoka(28)),
        const SizedBox(height: 16),
        TextField(
          controller: _email,
          keyboardType: TextInputType.emailAddress,
          autofocus: true,
          onChanged: (_) => setState(() {}),
          style: atkinson(18),
          decoration: InputDecoration(
            hintText: 'you@email.com',
            hintStyle: atkinson(18, color: const Color(0xFFAFAFAF)),
            filled: true,
            fillColor: Colors.white,
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: Color(0xFFE5E5E5), width: 2)),
            focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: Color(0xFF58CC02), width: 2)),
          ),
        ),
        const Spacer(),
        _DuoButton(
          label: 'CONTINUE',
          background: _emailOk ? const Color(0xFF58CC02) : const Color(0xFFE5E7EB),
          shadow: _emailOk ? const Color(0xFF58A700) : const Color(0xFFCBD5E1),
          foreground: _emailOk ? Colors.white : const Color(0xFF9CA3AF),
          onPressed: _emailOk ? widget.onContinue : null,
        ),
      ],
    );
  }
}

class _DuoButton extends StatelessWidget {
  const _DuoButton({
    required this.label,
    required this.background,
    required this.shadow,
    required this.foreground,
    this.border,
    this.onPressed,
  });

  final String label;
  final Color background;
  final Color shadow;
  final Color foreground;
  final Color? border;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      enabled: onPressed != null,
      child: GestureDetector(
        onTap: onPressed,
        child: Container(
          height: 54,
          decoration: BoxDecoration(
            color: background,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: border ?? background, width: 2),
            boxShadow: [BoxShadow(color: shadow, offset: const Offset(0, 4))],
          ),
          alignment: Alignment.center,
          child: Text(label, style: fredoka(15).copyWith(color: foreground, letterSpacing: 0.6)),
        ),
      ),
    );
  }
}

class OnboardingScreen extends StatelessWidget {
  const OnboardingScreen({super.key, this.onNext});
  final VoidCallback? onNext;

  @override
  Widget build(BuildContext context) {
    return Stage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Klovy(mood: KlovyMood.open),
          const SizedBox(height: 16),
          Text("One goal. Proof every window. Yes or no.", style: fredoka(32)),
          const SizedBox(height: 12),
          Text('Klovy keeps the mood. The room, or Klovy when you are alone, gives the verdict.', style: atkinson(17)),
          const Spacer(),
          PrimaryButton(label: "I'm in", onPressed: onNext),
        ],
      ),
    );
  }
}

class ContractScreen extends StatelessWidget {
  const ContractScreen({super.key, this.judge = 'The room judges', this.proNote = false, this.onLock});
  final String judge;
  final bool proNote;
  final VoidCallback? onLock;

  @override
  Widget build(BuildContext context) {
    return Stage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Before you start', style: fredoka(32)),
          const SizedBox(height: 16),
          Text('14 days', style: atkinson(20)),
          Text('Every 2 days', style: atkinson(20)),
          Text('Middle', style: atkinson(20)),
          Text(judge, style: atkinson(20)),
          if (proNote) ...[
            const SizedBox(height: 8),
            Text('60, 100, and custom lengths need Pro.', style: atkinson(15, color: inkSoft)),
          ],
          const Spacer(),
          PrimaryButton(label: 'Lock it in', onPressed: onLock),
        ],
      ),
    );
  }
}

class CirclesScreen extends StatelessWidget {
  const CirclesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Stage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Forming', style: fredoka(32)),
          const SizedBox(height: 8),
          Text('Join with code JOIN1', style: atkinson(17, color: inkSoft)),
          const SizedBox(height: 20),
          const CircleRow(people: [
            (name: 'Maya', status: 'not done', paw: true),
            (name: 'Jo', status: 'waiting', paw: false),
            (name: 'Sam', status: 'ok', paw: false),
          ]),
        ],
      ),
    );
  }
}

class GoalScreen extends StatelessWidget {
  const GoalScreen({super.key, this.vague = false});
  final bool vague;

  @override
  Widget build(BuildContext context) {
    return Stage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Your goal', style: fredoka(32)),
          const SizedBox(height: 12),
          Text(vague ? 'eat healthier' : 'Cook dinner at home tonight', style: atkinson(18)),
          const SizedBox(height: 12),
          if (vague)
            Text('Cook dinner at home on each proof day.\nName the place and the finished result.\nSay what a photo would show.', style: atkinson(16)),
        ],
      ),
    );
  }
}

class ChoiceScreen extends StatelessWidget {
  const ChoiceScreen({super.key, required this.title, required this.lines});
  final String title;
  final List<String> lines;

  @override
  Widget build(BuildContext context) {
    return Stage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: fredoka(32)),
          const SizedBox(height: 16),
          for (final line in lines) ...[
            Container(
              width: double.infinity,
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: card, borderRadius: BorderRadius.circular(16), border: Border.all(color: lineColor)),
              child: Text(line, style: atkinson(17)),
            ),
          ],
        ],
      ),
    );
  }
}

const lineColor = line;

class ComposerScreen extends StatelessWidget {
  const ComposerScreen({super.key, this.attempt = 1});
  final int attempt;

  @override
  Widget build(BuildContext context) {
    return Stage(
      child: ListView(
        children: [
          Text(attempt == 2 ? 'Attempt 2 of 2' : 'Post proof', style: fredoka(32)),
          const SizedBox(height: 8),
          Text("Today's stamp has to be in the shot.", style: atkinson(16, color: inkSoft)),
          const SizedBox(height: 12),
          const ProofCard(name: 'You · gym', stamp: 'banana', text: 'Did legs. Banana on the bench.'),
        ],
      ),
    );
  }
}

class VoteScreen extends StatelessWidget {
  const VoteScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const Stage(
      child: ProofCard(
        name: 'Maya · gym',
        stamp: 'banana',
        text: 'Did legs. Banana on the bench.',
        actions: YesNo(),
      ),
    );
  }
}

class PendingScreen extends StatelessWidget {
  const PendingScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Stage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const ProofCard(name: 'You · gym', stamp: 'banana', text: 'Did legs. Banana on the bench.'),
          const SizedBox(height: 12),
          Text('Waiting on the room.', style: atkinson(17, color: inkSoft)),
        ],
      ),
    );
  }
}

class SoloVerdictScreen extends StatelessWidget {
  const SoloVerdictScreen({super.key, required this.passed});
  final bool passed;

  @override
  Widget build(BuildContext context) {
    return Stage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Klovy(mood: passed ? KlovyMood.yes : KlovyMood.no, size: 120),
          const SizedBox(height: 12),
          Text(passed ? 'Klovy says yes' : 'Klovy says no', style: fredoka(34)),
          const SizedBox(height: 8),
          Text(passed ? 'The banana is in the note.' : 'The stamp is missing. One retry is left.', style: atkinson(17)),
        ],
      ),
    );
  }
}

class HomeScreen extends StatelessWidget {
  const HomeScreen({
    super.key,
    this.line = "Today's window is open.",
    this.mood = KlovyMood.open,
    this.streak = 6,
    this.contract = 'Gym · every 2 days',
    this.timer,
    this.banner,
    this.people = const [
      (name: 'Maya', status: 'not done', paw: true),
      (name: 'Jo', status: 'waiting', paw: false),
      (name: 'Sam', status: 'ok', paw: false),
    ],
    this.action = 'Post proof',
  });

  final String line;
  final KlovyMood mood;
  final int streak;
  final String contract;
  final String? timer;
  final String? banner;
  final List<({String name, String status, bool paw})> people;
  final String action;

  @override
  Widget build(BuildContext context) {
    return Stage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Klovy(mood: mood),
          const SizedBox(height: 8),
          Text(line, style: fredoka(26)),
          const SizedBox(height: 16),
          Text('$streak', style: fredoka(48)),
          Text('streak', style: atkinson(16, color: inkSoft)),
          const SizedBox(height: 12),
          Text(contract, style: atkinson(17)),
          if (timer != null) Text(timer!, style: atkinson(17)),
          if (banner != null) ...[
            const SizedBox(height: 8),
            Text(banner!, style: atkinson(17, color: noRed)),
          ],
          const SizedBox(height: 16),
          CircleRow(people: people),
          const Spacer(),
          PrimaryButton(label: action, onPressed: () {}),
        ],
      ),
    );
  }
}

class TimerScreen extends StatelessWidget {
  const TimerScreen({super.key, required this.shut});
  final bool shut;

  @override
  Widget build(BuildContext context) {
    return HomeScreen(
      mood: shut ? KlovyMood.shut : KlovyMood.calm,
      line: shut ? 'Instagram stays shut until you show proof.' : 'Hard mode. The timer is running.',
      timer: shut ? 'Hard · timer shut' : 'Hard · timer 18:02',
      action: shut ? 'Post proof' : 'Timer running',
    );
  }
}

class CelebrationScreen extends StatelessWidget {
  const CelebrationScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        const HomeScreen(mood: KlovyMood.celebrate, line: 'Six windows in a row.', streak: 6),
        Positioned.fill(
          child: ColoredBox(
            color: const Color(0xCCF3EEE4),
            child: Center(child: Text('Milestone', style: fredoka(40))),
          ),
        ),
      ],
    );
  }
}

class SummaryScreen extends StatelessWidget {
  const SummaryScreen({super.key, this.reopen = false});
  final bool reopen;

  @override
  Widget build(BuildContext context) {
    return Stage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(reopen ? 'Before you start' : 'Room summary', style: fredoka(32)),
          const SizedBox(height: 12),
          if (!reopen) ...[
            Text('Passed windows 18', style: atkinson(18)),
            Text('Defaults left out of the average', style: atkinson(18)),
            Text('Group floor 11 of 14 windows', style: atkinson(18)),
            const Spacer(),
            const PrimaryButton(label: 'Run it back', onPressed: null),
          ] else ...[
            Text('14 days', style: atkinson(20)),
            Text('Every 2 days', style: atkinson(20)),
            Text('Middle', style: atkinson(20)),
            Text('The room judges', style: atkinson(20)),
            const Spacer(),
            const PrimaryButton(label: 'Lock it in', onPressed: null),
          ],
        ],
      ),
    );
  }
}

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key, this.admin = false});
  final bool admin;

  @override
  Widget build(BuildContext context) {
    return Stage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Settings', style: fredoka(32)),
          const SizedBox(height: 12),
          Text('Timezone  Asia/Shanghai', style: atkinson(18)),
          const SizedBox(height: 8),
          Text('Delete account', style: atkinson(18, color: noRed)),
          if (admin) ...[
            const SizedBox(height: 16),
            Text('Debug previews', style: atkinson(16, color: inkSoft)),
          ],
        ],
      ),
    );
  }
}

Widget previewFor(String name) {
  switch (name) {
    case 'shell':
      return const ShellScreen();
    case 'signin':
      return const SignInScreen();
    case 'onboarding':
      return const OnboardingScreen();
    case 'contract':
      return const ContractScreen(proNote: true);
    case 'circles':
      return const CirclesScreen();
    case 'goal':
      return const GoalScreen();
    case 'clarify':
      return const GoalScreen(vague: true);
    case 'evidence':
      return const ChoiceScreen(title: 'Evidence', lines: ['Visual', 'Text-logged']);
    case 'prove':
      return const ChoiceScreen(title: 'Prove it', lines: ['Timestamp sticky note', 'Hold the day’s item', 'Doodle it']);
    case 'composer':
      return const ComposerScreen();
    case 'pending':
      return const PendingScreen();
    case 'vote':
      return const VoteScreen();
    case 'solo-yes':
      return const SoloVerdictScreen(passed: true);
    case 'solo-no':
      return const SoloVerdictScreen(passed: false);
    case 'retry':
      return const ComposerScreen(attempt: 2);
    case 'debt':
      return const HomeScreen(mood: KlovyMood.debt, line: 'Cat House is open.', banner: 'Redeem window 0 by the end of the next window.', action: 'Make up the miss');
    case 'freeze':
      return const HomeScreen(line: 'A freeze covers today.', banner: '1 freeze left.', action: 'Use a freeze');
    case 'sick':
      return const HomeScreen(line: 'Sick day noted.', banner: 'Down with a fever. No proof today.', action: 'Rest');
    case 'makeup':
      return const HomeScreen(line: 'Makeup needs two yeses.', banner: 'Today’s stamp, credit for the missed window.', action: 'Post makeup');
    case 'paw':
      return const HomeScreen(mood: KlovyMood.debt, line: 'The paw stays for two passed windows.', people: [
        (name: 'Maya', status: 'not done', paw: true),
        (name: 'Jo', status: 'ok', paw: false),
        (name: 'Sam', status: 'ok', paw: false),
      ]);
    case 'timer':
      return const TimerScreen(shut: false);
    case 'timer-shut':
      return const TimerScreen(shut: true);
    case 'streak':
      return const HomeScreen(streak: 6);
    case 'celebration':
      return const CelebrationScreen();
    case 'summary':
      return const SummaryScreen();
    case 'runback':
      return const SummaryScreen(reopen: true);
    case 'settings':
      return const SettingsScreen(admin: true);
    default:
      return const ShellScreen();
  }
}
