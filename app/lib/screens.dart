import 'dart:async';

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
      backgroundColor: paper,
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
        Text('klover', style: fredoka(46).copyWith(color: ink, letterSpacing: -0.6)),
        const SizedBox(height: 8),
        Text('One goal. Your room checks it.', textAlign: TextAlign.center, style: atkinson(16, color: inkSoft)),
        const Spacer(),
        ChunkyButton(
          label: 'GET STARTED',
          background: sage,
          shadow: sageLip,
          foreground: Colors.white,
          onPressed: () {
            if (widget.onContinue != null) {
              widget.onContinue!();
            } else {
              Navigator.of(context).push(MaterialPageRoute(builder: (_) => const StreakScreen()));
            }
          },
        ),
        const SizedBox(height: 12),
        ChunkyButton(
          label: 'I ALREADY HAVE AN ACCOUNT',
          background: Colors.white,
          shadow: const Color(0xFFD4C9B8),
          foreground: ink,
          border: line,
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
          icon: const Icon(Icons.chevron_left, size: 32, color: inkSoft),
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
            hintStyle: atkinson(18, color: inkSoft),
            filled: true,
            fillColor: card,
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: line, width: 2)),
            focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: sage, width: 2)),
          ),
        ),
        const Spacer(),
        ChunkyButton(
          label: 'CONTINUE',
          background: _emailOk ? sage : const Color(0xFFE8E4DC),
          shadow: _emailOk ? sageLip : const Color(0xFFD4C9B8),
          foreground: _emailOk ? Colors.white : const Color(0xFF8A847A),
          onPressed: _emailOk ? widget.onContinue : null,
        ),
      ],
    );
  }
}

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> with SingleTickerProviderStateMixin {
  late final AnimationController _reveal;
  Timer? _timer;

  static const _ease = Cubic(0.22, 1, 0.36, 1);

  @override
  void initState() {
    super.initState();
    _reveal = AnimationController(vsync: this, duration: const Duration(milliseconds: 400));
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      if (MediaQuery.disableAnimationsOf(context)) {
        _reveal.value = 1;
        return;
      }
      _timer = Timer(const Duration(milliseconds: 700), () {
        if (mounted) _reveal.forward();
      });
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _reveal.dispose();
    super.dispose();
  }

  void _openStreak() {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => const StreakScreen()));
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _reveal,
      builder: (context, _) {
        final t = _ease.transform(_reveal.value);
        final done = _reveal.status == AnimationStatus.completed;
        return Stack(
          fit: StackFit.expand,
          children: [
            IgnorePointer(
              ignoring: !done,
              child: Opacity(
                opacity: t,
                child: Transform.scale(
                  scale: 1.02 - (0.02 * t),
                  child: SignInScreen(onContinue: _openStreak),
                ),
              ),
            ),
            if (!done)
              IgnorePointer(
                child: Opacity(
                  opacity: 1 - t,
                  child: Transform.scale(
                    scale: 1 - (0.04 * t),
                    child: const ColoredBox(
                      color: paper,
                      child: Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            OpenNotebook(width: 168),
                            SizedBox(height: 18),
                            _SplashWord(),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}

class _SplashWord extends StatelessWidget {
  const _SplashWord();

  @override
  Widget build(BuildContext context) {
    return Text('klover', style: fredoka(28).copyWith(letterSpacing: 2.2));
  }
}

class StreakChoice {
  const StreakChoice({required this.days, required this.line, this.pro = false});
  final int days;
  final String line;
  final bool pro;
}

const _lengths = [
  StreakChoice(days: 7, line: 'A week is enough to see if the room holds.'),
  StreakChoice(days: 14, line: 'Two weeks, and checking you becomes a habit.'),
  StreakChoice(days: 30, line: 'A month turns the proof into the usual.'),
  StreakChoice(days: 60, line: 'Sixty days. This length needs Pro.', pro: true),
  StreakChoice(days: 100, line: 'A hundred days. This length needs Pro.', pro: true),
];

class StreakScreen extends StatefulWidget {
  const StreakScreen({super.key, this.onCommit});
  final void Function(StreakChoice choice)? onCommit;

  @override
  State<StreakScreen> createState() => _StreakScreenState();
}

class _StreakScreenState extends State<StreakScreen> {
  int _days = 7;

  StreakChoice get _choice => _lengths.firstWhere((choice) => choice.days == _days);

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.disableAnimationsOf(context);
    return Scaffold(
      backgroundColor: paper,
      body: SafeArea(
        child: Align(
          alignment: Alignment.topCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
              child: Column(
                children: [
                  SizedBox(
                    height: 168,
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Expanded(child: _SpeechBubble(text: _choice.line, reduce: reduce)),
                        const SizedBox(width: 8),
                        _NotebookMark(days: _days, reduce: reduce),
                      ],
                    ),
                  ),
                  const SizedBox(height: 8),
                  for (var i = 0; i < _lengths.length; i++) ...[
                    _RiseIn(
                      delayMs: i * 60,
                      reduce: reduce,
                      child: _LengthRow(
                        choice: _lengths[i],
                        selected: _lengths[i].days == _days,
                        onTap: () => setState(() => _days = _lengths[i].days),
                      ),
                    ),
                    if (i != _lengths.length - 1) const SizedBox(height: 10),
                  ],
                  const Spacer(),
                  ChunkyButton(
                    label: 'Commit to my goal',
                    background: sage,
                    shadow: sageLip,
                    foreground: Colors.white,
                    onPressed: () => widget.onCommit?.call(_choice),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _SpeechBubble extends StatefulWidget {
  const _SpeechBubble({required this.text, required this.reduce});
  final String text;
  final bool reduce;

  @override
  State<_SpeechBubble> createState() => _SpeechBubbleState();
}

class _SpeechBubbleState extends State<_SpeechBubble> with SingleTickerProviderStateMixin {
  late final AnimationController _fade;
  late String _shown;

  @override
  void initState() {
    super.initState();
    _shown = widget.text;
    _fade = AnimationController(vsync: this, duration: const Duration(milliseconds: 150), value: 1);
  }

  @override
  void didUpdateWidget(covariant _SpeechBubble oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.text == widget.text) return;
    if (widget.reduce) {
      setState(() => _shown = widget.text);
      return;
    }
    _fade.reverse().then((_) {
      if (!mounted) return;
      setState(() => _shown = widget.text);
      _fade.forward();
    });
  }

  @override
  void dispose() {
    _fade.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      clipBehavior: Clip.none,
      children: [
        Container(
          constraints: const BoxConstraints(minHeight: 78),
          width: double.infinity,
          padding: const EdgeInsets.fromLTRB(14, 12, 16, 12),
          decoration: BoxDecoration(
            color: card,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: line, width: 2),
          ),
          alignment: Alignment.centerLeft,
          child: AnimatedBuilder(
            animation: _fade,
            builder: (context, child) {
              final t = Curves.easeInOut.transform(_fade.value);
              return Opacity(
                opacity: t,
                child: Transform.scale(
                  scale: 0.92 + (0.08 * t),
                  alignment: Alignment.centerLeft,
                  child: child,
                ),
              );
            },
            child: Text(_shown, key: ValueKey(_shown), style: atkinson(14, color: ink)),
          ),
        ),
        const Positioned(
          right: -7,
          top: 28,
          child: _BubbleTail(),
        ),
      ],
    );
  }
}

class _BubbleTail extends StatelessWidget {
  const _BubbleTail();

  @override
  Widget build(BuildContext context) {
    return CustomPaint(size: const Size(10, 14), painter: _TailPainter());
  }
}

class _TailPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..moveTo(0, 0)
      ..lineTo(size.width, size.height / 2)
      ..lineTo(0, size.height)
      ..close();
    canvas.drawPath(path, Paint()..color = card);
    canvas.drawPath(
      path,
      Paint()
        ..color = line
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2
        ..strokeJoin = StrokeJoin.round,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _NotebookMark extends StatefulWidget {
  const _NotebookMark({required this.days, required this.reduce});
  final int days;
  final bool reduce;

  @override
  State<_NotebookMark> createState() => _NotebookMarkState();
}

class _NotebookMarkState extends State<_NotebookMark> with TickerProviderStateMixin {
  late final AnimationController _settle;
  late final AnimationController _bob;

  @override
  void initState() {
    super.initState();
    _settle = AnimationController(vsync: this, duration: const Duration(milliseconds: 520));
    _bob = AnimationController(vsync: this, duration: const Duration(milliseconds: 3000));
    if (widget.reduce) {
      _settle.value = 1;
    } else {
      _settle.forward();
      _bob.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _settle.dispose();
    _bob.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: Listenable.merge([_settle, _bob]),
      builder: (context, child) {
        final t = const Cubic(0.22, 1, 0.36, 1).transform(_settle.value);
        final bob = widget.reduce ? 0.0 : (_bob.value * 6);
        return Transform.translate(
          offset: Offset(-32 * (1 - t), 22 * (1 - t) - bob),
          child: Transform.scale(
            scale: 1 - (0.25 * t),
            alignment: Alignment.center,
            child: child,
          ),
        );
      },
      child: SizedBox(
        width: 128,
        height: 100,
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            const OpenNotebook(width: 128),
            Positioned(top: 6, right: 2, child: _DayTab(days: widget.days, reduce: widget.reduce)),
          ],
        ),
      ),
    );
  }
}

class _DayTab extends StatelessWidget {
  const _DayTab({required this.days, required this.reduce});
  final int days;
  final bool reduce;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 38,
      padding: const EdgeInsets.only(bottom: 3),
      decoration: BoxDecoration(
        color: card,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: sage.withValues(alpha: 0.45)),
      ),
      child: Column(
        children: [
          Container(
            height: 5,
            decoration: const BoxDecoration(
              color: sage,
              borderRadius: BorderRadius.vertical(top: Radius.circular(5)),
            ),
          ),
          const SizedBox(height: 1),
          AnimatedSwitcher(
            duration: Duration(milliseconds: reduce ? 0 : 200),
            transitionBuilder: (child, animation) {
              return FadeTransition(
                opacity: animation,
                child: SlideTransition(
                  position: Tween<Offset>(begin: const Offset(0, 0.45), end: Offset.zero).animate(animation),
                  child: child,
                ),
              );
            },
            child: Text('$days', key: ValueKey(days), style: fredoka(13)),
          ),
        ],
      ),
    );
  }
}

class _LengthRow extends StatelessWidget {
  const _LengthRow({required this.choice, required this.selected, required this.onTap});
  final StreakChoice choice;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: selected,
      child: GestureDetector(
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          curve: Curves.easeOut,
          height: 52,
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(
            color: selected ? sageWash : card,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: selected ? sage : line, width: 2),
          ),
          child: Stack(
            alignment: Alignment.center,
            children: [
              Text('${choice.days} days', style: fredoka(16).copyWith(color: selected ? sage : ink)),
              if (choice.pro)
                Align(
                  alignment: Alignment.centerRight,
                  child: Text('Pro', style: atkinson(13, color: sage)),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _RiseIn extends StatefulWidget {
  const _RiseIn({required this.delayMs, required this.reduce, required this.child});
  final int delayMs;
  final bool reduce;
  final Widget child;

  @override
  State<_RiseIn> createState() => _RiseInState();
}

class _RiseInState extends State<_RiseIn> with SingleTickerProviderStateMixin {
  late final AnimationController _rise;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _rise = AnimationController(vsync: this, duration: const Duration(milliseconds: 360));
    if (widget.reduce) {
      _rise.value = 1;
      return;
    }
    _timer = Timer(Duration(milliseconds: widget.delayMs), () {
      if (mounted) _rise.forward();
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _rise.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _rise,
      builder: (context, child) {
        final t = Curves.easeOutCubic.transform(_rise.value);
        return Opacity(
          opacity: t,
          child: Transform.translate(offset: Offset(0, 24 * (1 - t)), child: child),
        );
      },
      child: widget.child,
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
          const OpenNotebook(width: 120),
          const SizedBox(height: 16),
          Text("One goal. Proof every window. Yes or no.", style: fredoka(32)),
          const SizedBox(height: 12),
          Text('The room, or the stamp when you are alone, gives the verdict.', style: atkinson(17)),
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
    final reduce = MediaQuery.disableAnimationsOf(context);
    final details = ['14 days', 'Every 2 days', 'Middle', judge];
    return Stage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Before you start', style: fredoka(32)),
          const SizedBox(height: 16),
          for (var i = 0; i < details.length; i++)
            _RiseIn(delayMs: i * 60, reduce: reduce, child: Text(details[i], style: atkinson(20))),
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
      child: DepthCarousel(
        proofs: [
          (name: 'Maya · gym', stamp: 'banana', text: 'Did legs. Banana on the bench.'),
          (name: 'Jo · run', stamp: 'orange', text: '5k before work. Orange by the door.'),
          (name: 'Sam · cook', stamp: 'lime', text: 'Made pasta. Lime in the pan shot.'),
        ],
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
          const OpenNotebook(width: 130),
          const SizedBox(height: 16),
          _VerdictBadge(passed: passed),
          const SizedBox(height: 12),
          Text(passed ? 'Stamp accepted' : 'Stamp missing', style: fredoka(34)),
          const SizedBox(height: 8),
          Text(passed ? 'The banana is in the note.' : 'One retry is left.', style: atkinson(17)),
        ],
      ),
    );
  }
}

class _VerdictBadge extends StatelessWidget {
  const _VerdictBadge({required this.passed});
  final bool passed;

  @override
  Widget build(BuildContext context) {
    final color = passed ? okGreen : noRed;
    return Container(
      width: 44,
      height: 44,
      decoration: BoxDecoration(
        color: color,
        shape: BoxShape.circle,
        boxShadow: [BoxShadow(color: passed ? const Color(0xFF247A4B) : const Color(0xFFB23A20), offset: const Offset(0, 3))],
      ),
      child: Icon(passed ? Icons.check_rounded : Icons.close_rounded, color: Colors.white, size: 26),
    );
  }
}

class HomeScreen extends StatelessWidget {
  const HomeScreen({
    super.key,
    this.line = "Today's window is open.",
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
          const OpenNotebook(width: 88),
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
    final reduce = MediaQuery.disableAnimationsOf(context);
    return Stack(
      children: [
        const HomeScreen(line: 'Six windows in a row.', streak: 6),
        Positioned.fill(
          child: ColoredBox(
            color: const Color(0xCCF3EEE4),
            child: Center(
              child: TweenAnimationBuilder<double>(
                tween: Tween(begin: reduce ? 1.0 : 0.0, end: 1),
                duration: Duration(milliseconds: reduce ? 0 : 400),
                curve: Curves.easeOut,
                builder: (context, t, child) {
                  return Opacity(
                    opacity: t,
                    child: Transform.scale(scale: 0.9 + 0.1 * t, child: child),
                  );
                },
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const OpenNotebook(width: 140),
                    const SizedBox(height: 16),
                    Text('Milestone', style: fredoka(40)),
                    const SizedBox(height: 6),
                    Text('Six windows in a row.', style: atkinson(17, color: inkSoft)),
                  ],
                ),
              ),
            ),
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
    final reduce = MediaQuery.disableAnimationsOf(context);
    final details = reopen
        ? const ['14 days', 'Every 2 days', 'Middle', 'The room judges']
        : const ['Passed windows 18', 'Defaults left out of the average', 'Group floor 11 of 14 windows'];
    return Stage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(reopen ? 'Before you start' : 'Room summary', style: fredoka(32)),
          const SizedBox(height: 12),
          for (var i = 0; i < details.length; i++)
            _RiseIn(
              delayMs: i * 60,
              reduce: reduce,
              child: Text(details[i], style: atkinson(reopen ? 20 : 18)),
            ),
          const Spacer(),
          PrimaryButton(label: reopen ? 'Lock it in' : 'Run it back', onPressed: null),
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
          if (admin) ...[
            const SizedBox(height: 16),
            Text('Debug previews', style: atkinson(16, color: inkSoft)),
          ],
          const Spacer(),
          const HoldButton(),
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
    case 'splash':
      return const SplashScreen();
    case 'streak-goal':
      return const StreakScreen();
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
      return const HomeScreen(line: 'Cat House is open.', banner: 'Redeem window 0 by the end of the next window.', action: 'Make up the miss');
    case 'freeze':
      return const HomeScreen(line: 'A freeze covers today.', banner: '1 freeze left.', action: 'Use a freeze');
    case 'sick':
      return const HomeScreen(line: 'Sick day noted.', banner: 'Down with a fever. No proof today.', action: 'Rest');
    case 'makeup':
      return const HomeScreen(line: 'Makeup needs two yeses.', banner: 'Today’s stamp, credit for the missed window.', action: 'Post makeup');
    case 'paw':
      return const HomeScreen(line: 'The paw stays for two passed windows.', people: [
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
