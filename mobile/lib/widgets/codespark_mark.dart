import 'package:flutter/material.dart';

import '../theme/app_colors.dart';

/// Logo de CodeSpark: el símbolo `</>` con una chispa dorada sobre el
/// gradiente guinda IPN. Reproduce el vector de `design/reference/
/// codespark_icono.html` (versión 128px) escalado a [size].
class CodeSparkMark extends StatelessWidget {
  const CodeSparkMark({super.key, this.size = 96, this.withBackground = true});

  final double size;
  final bool withBackground;

  @override
  Widget build(BuildContext context) {
    return SizedBox.square(
      dimension: size,
      child: CustomPaint(
        painter: _MarkPainter(withBackground: withBackground),
      ),
    );
  }
}

class _MarkPainter extends CustomPainter {
  _MarkPainter({required this.withBackground});

  final bool withBackground;

  @override
  void paint(Canvas canvas, Size size) {
    // Sistema de coordenadas del vector original: lienzo 128x128.
    final k = size.width / 128.0;
    Offset p(double x, double y) => Offset(x * k, y * k);

    if (withBackground) {
      final bgRect = Offset.zero & size;
      final bg = Paint()
        ..shader = AppColors.guindaGradient.createShader(bgRect);
      canvas.drawRRect(
        RRect.fromRectAndRadius(bgRect, Radius.circular(25 * k)),
        bg,
      );
    }

    // Símbolo </> centrado en (64, 64).
    final stroke = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.stroke
      ..strokeWidth = 7 * k
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    final left = Path()
      ..moveTo((64 - 20) * k, (64 - 18) * k)
      ..lineTo((64 - 35) * k, 64 * k)
      ..lineTo((64 - 20) * k, (64 + 18) * k);
    final right = Path()
      ..moveTo((64 + 20) * k, (64 - 18) * k)
      ..lineTo((64 + 35) * k, 64 * k)
      ..lineTo((64 + 20) * k, (64 + 18) * k);
    canvas.drawPath(left, stroke);
    canvas.drawPath(right, stroke);
    canvas.drawLine(p(64 - 8, 64 + 21), p(64 + 8, 64 - 21), stroke);

    // Chispa (estrella de 8 puntas) centrada en (64, 30).
    const cx = 64.0, cy = 30.0;
    final star = Path()
      ..moveTo(cx * k, (cy - 9) * k)
      ..lineTo((cx + 2) * k, (cy - 2) * k)
      ..lineTo((cx + 9) * k, cy * k)
      ..lineTo((cx + 2) * k, (cy + 2) * k)
      ..lineTo(cx * k, (cy + 9) * k)
      ..lineTo((cx - 2) * k, (cy + 2) * k)
      ..lineTo((cx - 9) * k, cy * k)
      ..lineTo((cx - 2) * k, (cy - 2) * k)
      ..close();
    final sparkRect = Rect.fromCircle(center: p(cx, cy), radius: 12 * k);
    canvas.drawPath(
      star,
      Paint()..shader = AppColors.oroGradient.createShader(sparkRect),
    );
  }

  @override
  bool shouldRepaint(covariant _MarkPainter oldDelegate) =>
      oldDelegate.withBackground != withBackground;
}
