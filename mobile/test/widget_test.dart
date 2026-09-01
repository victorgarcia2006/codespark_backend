import 'package:codespark/app.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const secureStorageChannel =
      MethodChannel('plugins.it_nomads.com/flutter_secure_storage');

  setUp(() {
    TestWidgetsFlutterBinding.ensureInitialized()
        .defaultBinaryMessenger
        .setMockMethodCallHandler(secureStorageChannel, (call) async {
      if (call.method == 'readAll') return <String, String>{};
      return null; // sin token guardado
    });
  });

  tearDown(() {
    TestWidgetsFlutterBinding.ensureInitialized()
        .defaultBinaryMessenger
        .setMockMethodCallHandler(secureStorageChannel, null);
  });

  testWidgets('arranca en el splash con la marca CodeSpark', (tester) async {
    await tester.pumpWidget(const CodeSparkApp());
    await tester.pump();

    expect(find.text('CodeSpark'), findsOneWidget);
    expect(find.text('Tu camino a programar'), findsOneWidget);

    // Deja resolver el timer de bootstrap para no dejar timers pendientes.
    await tester.pump(const Duration(seconds: 2));
    await tester.pumpAndSettle();
  });
}
