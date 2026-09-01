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

  testWidgets('sin sesión, el arranque termina en la pantalla de login',
      (tester) async {
    await tester.pumpWidget(const CodeSparkApp());
    await tester.pumpAndSettle();

    // AuthModel.bootstrap() no encontró token -> redirect a /login.
    expect(find.text('Hola de nuevo'), findsOneWidget);
    expect(find.text('ENTRAR'), findsOneWidget);
    expect(find.text('Correo'), findsOneWidget);
  });
}
