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
              if (paw)
                const Positioned(
                  right: -2,
                  top: -4,
                  child: Text('🐾', style: TextStyle(fontSize: 16)),
                ),
            ],
          ),
          const SizedBox(height: 6),
          Text(label, style: atkinson(13, color: inkSoft)),
        ],
      ),
    );
  }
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
    canvas.drawRect(Offset.zero & size, Paint()..color = const Color(0xFFE7D7B8));
    canvas.drawRRect(
      RRect.fromRectAndRadius(Rect.fromLTWH(size.width * 0.18, size.height * 0.42, size.width * 0.64, size.height * 0.28), const Radius.circular(8)),
      Paint()..color = const Color(0xFF8C5A3C),
    );
    canvas.drawCircle(Offset(size.width * 0.72, size.height * 0.38), 18, Paint()..color = const Color(0xFFF2D23A));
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
