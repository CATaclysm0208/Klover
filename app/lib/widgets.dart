import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'theme.dart';

class Stage extends StatelessWidget {
  const Stage({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: paper,
      body: Align(
        alignment: Alignment.topCenter,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 480),
          child: SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 24, 20, 20),
              child: child,
            ),
          ),
        ),
      ),
    );
  }
}

class StatusMark extends StatelessWidget {
  const StatusMark({super.key, required this.status, this.size = 20});
  final String status;
  final double size;

  Color get _color {
    switch (status) {
      case 'waiting':
        return waitYellow;
      case 'ok':
        return okGreen;
      default:
        return dueOrange;
    }
  }

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.disableAnimationsOf(context);
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: reduce ? 1.0 : 0.0, end: 1),
      duration: Duration(milliseconds: reduce ? 0 : 300),
      curve: Curves.easeOut,
      builder: (context, progress, _) {
        return CustomPaint(
          size: Size.square(size),
          painter: _StatusMarkPainter(status: status, color: _color, progress: progress),
        );
      },
    );
  }
}

class _StatusMarkPainter extends CustomPainter {
  const _StatusMarkPainter({required this.status, required this.color, required this.progress});
  final String status;
  final Color color;
  final double progress;

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width;
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = s * 0.14
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    if (status == 'ok') {
      final check = Path()
        ..moveTo(s * 0.2, s * 0.55)
        ..lineTo(s * 0.42, s * 0.74)
        ..lineTo(s * 0.8, s * 0.28);
      for (final metric in check.computeMetrics()) {
        canvas.drawPath(metric.extractPath(0, metric.length * progress), paint);
      }
      return;
    }
    final ring = Path()..addArc(Rect.fromLTWH(s * 0.08, s * 0.08, s * 0.84, s * 0.84), -1.5708, 6.2832 * progress);
    canvas.drawPath(ring, paint);
    if (status == 'waiting' && progress > 0.9) {
      canvas.drawLine(Offset(s * 0.5, s * 0.5), Offset(s * 0.5, s * 0.28), paint);
      canvas.drawLine(Offset(s * 0.5, s * 0.5), Offset(s * 0.65, s * 0.58), paint);
    }
  }

  @override
  bool shouldRepaint(covariant _StatusMarkPainter old) {
    return old.progress != progress || old.status != status || old.color != color;
  }
}

class PersonCircle extends StatelessWidget {
  const PersonCircle({super.key, required this.name, required this.status, this.paw = false});
  final String name;
  final String status;
  final bool paw;

  Color get outline {
    switch (status) {
      case 'waiting':
        return waitYellow;
      case 'ok':
        return okGreen;
      default:
        return dueOrange;
    }
  }

  String get label {
    switch (status) {
      case 'waiting':
        return 'waiting';
      case 'ok':
        return 'ok';
      default:
        return 'not done';
    }
  }

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 92,
      child: Column(
        children: [
          Stack(
            clipBehavior: Clip.none,
            children: [
              Container(
                width: 72,
                height: 72,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: card,
                  shape: BoxShape.circle,
                  border: Border.all(color: outline, width: 4),
                ),
                child: Text(name, style: atkinson(13)),
              ),
              Positioned(
                bottom: -8,
                left: 0,
                right: 0,
                child: Center(
                  child: Container(
                    padding: const EdgeInsets.all(2),
                    decoration: const BoxDecoration(color: card, shape: BoxShape.circle),
                    child: StatusMark(status: status, size: 16),
                  ),
                ),
              ),
              if (paw)
                const Positioned(
                  right: -4,
                  top: -6,
                  child: _PawBadge(),
                ),
            ],
          ),
          const SizedBox(height: 14),
          Text(label, style: atkinson(13, color: inkSoft)),
        ],
      ),
    );
  }
}

class _PawBadge extends StatelessWidget {
  const _PawBadge();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 24,
      height: 24,
      decoration: const BoxDecoration(color: ink, shape: BoxShape.circle),
      child: const CustomPaint(painter: _PawPainter()),
    );
  }
}

class _PawPainter extends CustomPainter {
  const _PawPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final paint = Paint()..color = card;
    canvas.drawOval(Rect.fromCenter(center: Offset(w * 0.5, h * 0.62), width: w * 0.42, height: h * 0.32), paint);
    canvas.drawCircle(Offset(w * 0.3, h * 0.34), w * 0.09, paint);
    canvas.drawCircle(Offset(w * 0.5, h * 0.26), w * 0.09, paint);
    canvas.drawCircle(Offset(w * 0.7, h * 0.34), w * 0.09, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class CircleRow extends StatelessWidget {
  const CircleRow({super.key, required this.people});
  final List<({String name, String status, bool paw})> people;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          for (final person in people) ...[
            PersonCircle(name: person.name, status: person.status, paw: person.paw),
            const SizedBox(width: 8),
          ],
        ],
      ),
    );
  }
}

class ChunkyButton extends StatefulWidget {
  const ChunkyButton({
    super.key,
    required this.label,
    this.background = sage,
    this.shadow = sageLip,
    this.foreground = Colors.white,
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
  State<ChunkyButton> createState() => _ChunkyButtonState();
}

class _ChunkyButtonState extends State<ChunkyButton> {
  bool _down = false;

  void _setDown(bool value) {
    if (widget.onPressed == null || _down == value) return;
    setState(() => _down = value);
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      enabled: widget.onPressed != null,
      child: GestureDetector(
        onTap: widget.onPressed,
        onTapDown: (_) => _setDown(true),
        onTapUp: (_) => _setDown(false),
        onTapCancel: () => _setDown(false),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 90),
          curve: Curves.easeOut,
          height: 54,
          transform: Matrix4.translationValues(0, _down ? 4 : 0, 0),
          decoration: BoxDecoration(
            color: widget.background,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: widget.border ?? widget.background, width: 2),
            boxShadow: [BoxShadow(color: widget.shadow, offset: Offset(0, _down ? 0 : 4))],
          ),
          alignment: Alignment.center,
          child: Text(widget.label, style: fredoka(15).copyWith(color: widget.foreground, letterSpacing: 0.6)),
        ),
      ),
    );
  }
}

class PrimaryButton extends StatelessWidget {
  const PrimaryButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.background = sage,
    this.shadow = sageLip,
    this.foreground = Colors.white,
  });

  final String label;
  final VoidCallback? onPressed;
  final Color background;
  final Color shadow;
  final Color foreground;

  static const _disabledBg = Color(0xFFE8E4DC);
  static const _disabledShadow = Color(0xFFD4C9B8);
  static const _disabledFg = Color(0xFF8A847A);

  @override
  Widget build(BuildContext context) {
    final enabled = onPressed != null;
    return ChunkyButton(
      label: label,
      background: enabled ? background : _disabledBg,
      shadow: enabled ? shadow : _disabledShadow,
      foreground: enabled ? foreground : _disabledFg,
      onPressed: onPressed,
    );
  }
}

class ProofCard extends StatelessWidget {
  const ProofCard({super.key, required this.name, required this.stamp, required this.text, this.actions});
  final String name;
  final String stamp;
  final String text;
  final Widget? actions;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(name, style: fredoka(22)),
        const SizedBox(height: 12),
        ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: Stack(
            children: [
              const SizedBox(height: 280, width: double.infinity, child: CustomPaint(painter: _PhotoPainter())),
              Positioned(
                right: 12,
                bottom: 12,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(color: card, borderRadius: BorderRadius.circular(999), border: Border.all(color: line)),
                  child: Text(stamp, style: fredoka(14)),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Text(text, style: atkinson(17)),
        if (actions != null) ...[const SizedBox(height: 16), actions!],
      ],
    );
  }
}

class _PhotoPainter extends CustomPainter {
  const _PhotoPainter();

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(Offset.zero & size, Paint()..color = sageWash);
    canvas.drawCircle(Offset(size.width * 0.76, size.height * 0.28), 18, Paint()..color = sage.withValues(alpha: 0.45));
    final sheet = RRect.fromRectAndRadius(
      Rect.fromLTWH(size.width * 0.2, size.height * 0.42, size.width * 0.6, size.height * 0.34),
      const Radius.circular(10),
    );
    canvas.drawRRect(sheet, Paint()..color = card);
    canvas.drawRRect(
      sheet,
      Paint()
        ..color = line
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );
    final rule = Paint()
      ..color = inkSoft.withValues(alpha: 0.3)
      ..strokeWidth = 1.5
      ..strokeCap = StrokeCap.round;
    for (var i = 0; i < 2; i++) {
      final y = size.height * (0.54 + i * 0.1);
      canvas.drawLine(Offset(size.width * 0.26, y), Offset(size.width * 0.62 - i * size.width * 0.12, y), rule);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class OpenNotebook extends StatelessWidget {
  const OpenNotebook({super.key, this.width = 148});
  final double width;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width,
      height: width * 0.72,
      child: CustomPaint(painter: const _NotebookPainter()),
    );
  }
}

class _NotebookPainter extends CustomPainter {
  const _NotebookPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final cover = RRect.fromRectAndRadius(
      Rect.fromLTWH(2, 8, size.width - 4, size.height - 12),
      const Radius.circular(12),
    );
    canvas.drawRRect(
      cover.shift(const Offset(0, 5)),
      Paint()
        ..color = const Color(0x334F7A5E)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 8),
    );
    canvas.drawRRect(cover, Paint()..color = sage);

    final pageTop = 14.0;
    final pageBottom = size.height - 16;
    final mid = size.width / 2;
    canvas.drawRRect(
      RRect.fromRectAndCorners(
        Rect.fromLTRB(8, pageTop, mid + 1, pageBottom),
        topLeft: const Radius.circular(7),
        bottomLeft: const Radius.circular(7),
      ),
      Paint()..color = card,
    );
    canvas.drawRRect(
      RRect.fromRectAndCorners(
        Rect.fromLTRB(mid - 1, pageTop, size.width - 8, pageBottom),
        topRight: const Radius.circular(7),
        bottomRight: const Radius.circular(7),
      ),
      Paint()..color = const Color(0xFFF7F3EA),
    );
    canvas.drawLine(
      Offset(mid, pageTop + 6),
      Offset(mid, pageBottom - 6),
      Paint()
        ..color = sage.withValues(alpha: 0.35)
        ..strokeWidth = 2,
    );

    final rule = Paint()
      ..color = inkSoft.withValues(alpha: 0.28)
      ..strokeWidth = 1.5
      ..strokeCap = StrokeCap.round;
    for (var i = 0; i < 3; i++) {
      final y = pageTop + 36 + i * 12;
      canvas.drawLine(Offset(mid + 14, y), Offset(size.width - 20, y), rule);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class YesNo extends StatelessWidget {
  const YesNo({super.key, this.onYes, this.onNo});
  final VoidCallback? onYes;
  final VoidCallback? onNo;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(child: PrimaryButton(label: 'Yes', onPressed: onYes)),
        const SizedBox(width: 10),
        Expanded(child: PrimaryButton(label: 'No', onPressed: onNo, background: noRed, shadow: const Color(0xFFB23A20))),
      ],
    );
  }
}

class DepthCarousel extends StatefulWidget {
  const DepthCarousel({super.key, required this.proofs, this.onVote});
  final List<({String name, String stamp, String text})> proofs;
  final void Function(String name, bool yes)? onVote;

  @override
  State<DepthCarousel> createState() => _DepthCarouselState();
}

class _DepthCarouselState extends State<DepthCarousel> with SingleTickerProviderStateMixin {
  late final AnimationController _fly;
  int _index = 0;
  Offset _drag = Offset.zero;
  Offset _flyFrom = Offset.zero;
  Offset _flyTo = Offset.zero;
  bool _yes = true;
  bool _settling = false;

  @override
  void initState() {
    super.initState();
    _fly = AnimationController(vsync: this, duration: const Duration(milliseconds: 240));
    _fly.addStatusListener((status) {
      if (status != AnimationStatus.completed) return;
      _fly.reset();
      if (_settling) {
        setState(() => _drag = Offset.zero);
        return;
      }
      widget.onVote?.call(widget.proofs[_index].name, _yes);
      setState(() {
        _index++;
        _drag = Offset.zero;
      });
    });
  }

  @override
  void dispose() {
    _fly.dispose();
    super.dispose();
  }

  void _vote(bool yes, double width) {
    if (_index >= widget.proofs.length || _fly.isAnimating) return;
    setState(() {
      _yes = yes;
      _settling = false;
      _flyFrom = _drag;
      _flyTo = Offset((yes ? 1 : -1) * width * 1.4, yes ? -140.0 : 140.0);
    });
    _fly.forward();
  }

  void _release(double width) {
    if (_fly.isAnimating) return;
    if (_drag.dx.abs() > 90) {
      _vote(_drag.dx > 0, width);
      return;
    }
    if (_drag == Offset.zero) return;
    setState(() {
      _settling = true;
      _flyFrom = _drag;
      _flyTo = Offset.zero;
    });
    _fly.forward();
  }

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.disableAnimationsOf(context);
    _fly.duration = reduce ? Duration.zero : const Duration(milliseconds: 240);
    final remaining = widget.proofs.length - _index;
    if (remaining <= 0) {
      return Column(
        children: [
          const Spacer(),
          const OpenNotebook(width: 120),
          const SizedBox(height: 16),
          Text('All caught up.', style: fredoka(26)),
          const SizedBox(height: 8),
          Text('Nothing left to judge.', style: atkinson(16, color: inkSoft)),
          const Spacer(),
        ],
      );
    }
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        return Column(
          children: [
            Expanded(
              child: AnimatedBuilder(
                animation: _fly,
                builder: (context, _) {
                  final t = Curves.easeInCubic.transform(_fly.value);
                  final flying = _fly.isAnimating;
                  final offset = flying ? Offset.lerp(_flyFrom, _flyTo, t)! : _drag;
                  final exit = flying && !_settling ? t : 0.0;
                  return Stack(
                    clipBehavior: Clip.none,
                    alignment: Alignment.topCenter,
                    children: [
                      for (var i = math.min(2, remaining - 1); i >= 1; i--)
                        AnimatedSlide(
                          offset: Offset(0, 0.034 * i),
                          duration: Duration(milliseconds: reduce ? 0 : 240),
                          curve: Curves.easeOut,
                          child: AnimatedScale(
                            scale: 1 - 0.06 * i,
                            duration: Duration(milliseconds: reduce ? 0 : 240),
                            curve: Curves.easeOut,
                            alignment: Alignment.topCenter,
                            child: Opacity(
                              opacity: (1 - 0.18 * i).clamp(0.0, 1.0),
                              child: IgnorePointer(child: _proofCard(widget.proofs[_index + i])),
                            ),
                          ),
                        ),
                      GestureDetector(
                        onHorizontalDragUpdate: flying ? null : (d) => setState(() => _drag += d.delta),
                        onHorizontalDragEnd: (_) => _release(width),
                        child: Transform.translate(
                          offset: reduce ? Offset.zero : offset,
                          child: Transform.rotate(
                            angle: reduce ? 0 : offset.dx * 0.0016,
                            child: Opacity(
                              opacity: 1 - exit * 0.6,
                              child: _proofCard(widget.proofs[_index]),
                            ),
                          ),
                        ),
                      ),
                    ],
                  );
                },
              ),
            ),
            const SizedBox(height: 16),
            YesNo(onYes: () => _vote(true, width), onNo: () => _vote(false, width)),
          ],
        );
      },
    );
  }

  Widget _proofCard(({String name, String stamp, String text}) proof) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: card,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: line, width: 2),
        boxShadow: [BoxShadow(color: ink.withValues(alpha: 0.06), blurRadius: 12, offset: const Offset(0, 4))],
      ),
      child: ProofCard(name: proof.name, stamp: proof.stamp, text: proof.text),
    );
  }
}

class HoldButton extends StatefulWidget {
  const HoldButton({super.key, this.label = 'Hold to delete', this.doneLabel = 'Deleted', this.onConfirm});
  final String label;
  final String doneLabel;
  final VoidCallback? onConfirm;

  @override
  State<HoldButton> createState() => _HoldButtonState();
}

class _HoldButtonState extends State<HoldButton> with SingleTickerProviderStateMixin {
  late final AnimationController _hold;
  bool _done = false;

  @override
  void initState() {
    super.initState();
    _hold = AnimationController(vsync: this, duration: const Duration(milliseconds: 1200));
    _hold.addStatusListener((status) {
      if (status != AnimationStatus.completed) return;
      HapticFeedback.mediumImpact();
      setState(() => _done = true);
      widget.onConfirm?.call();
    });
  }

  @override
  void dispose() {
    _hold.dispose();
    super.dispose();
  }

  void _press(bool down) {
    if (_done) return;
    if (down) {
      HapticFeedback.selectionClick();
      _hold.forward();
    } else {
      _hold.reverse();
    }
  }

  @override
  Widget build(BuildContext context) {
    if (MediaQuery.disableAnimationsOf(context)) {
      _hold.duration = const Duration(milliseconds: 300);
    }
    return Semantics(
      button: true,
      label: widget.label,
      child: GestureDetector(
        onTapDown: (_) => _press(true),
        onTapUp: (_) => _press(false),
        onTapCancel: () => _press(false),
        child: AnimatedBuilder(
          animation: _hold,
          builder: (context, _) {
            final t = _hold.value;
            return Container(
              height: 54,
              decoration: BoxDecoration(
                color: _done ? noRed : card,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: noRed, width: 2),
                boxShadow: [BoxShadow(color: const Color(0xFFB23A20), offset: Offset(0, _done ? 0 : 4 - 4 * t))],
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  CustomPaint(size: const Size.square(22), painter: _HoldRingPainter(progress: t, done: _done)),
                  const SizedBox(width: 10),
                  Text(
                    _done ? widget.doneLabel : widget.label,
                    style: fredoka(15).copyWith(color: _done ? Colors.white : noRed, letterSpacing: 0.6),
                  ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

class _HoldRingPainter extends CustomPainter {
  const _HoldRingPainter({required this.progress, required this.done});
  final double progress;
  final bool done;

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width;
    final center = Offset(s / 2, s / 2);
    if (done) {
      final check = Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.5
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round;
      canvas.drawLine(Offset(s * 0.3, s * 0.52), Offset(s * 0.45, s * 0.68), check);
      canvas.drawLine(Offset(s * 0.45, s * 0.68), Offset(s * 0.72, s * 0.32), check);
      return;
    }
    final track = Paint()
      ..color = noRed.withValues(alpha: 0.25)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5;
    canvas.drawCircle(center, s * 0.42, track);
    final arc = Paint()
      ..color = noRed
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(Rect.fromCircle(center: center, radius: s * 0.42), -1.5708, 6.2832 * progress, false, arc);
  }

  @override
  bool shouldRepaint(covariant _HoldRingPainter old) => old.progress != progress || old.done != done;
}
