// Pre-populated with Ourly's Android Firebase options from google-services.json.
// For iOS (or to regenerate for both platforms), run:
//   flutterfire configure --project=gen-lang-client-0491011700
import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, kIsWeb, TargetPlatform;

class DefaultFirebaseOptions {
  static const String firestoreDatabaseId =
      'ai-studio-android-ourly-71eb30f4-da91-40a3-bf88-281dfc6ad0b1';

  static const String googleServerClientId =
      '787536711319-60govpkpl4ga8o9s4iolqm0iigqi16f0.apps.googleusercontent.com';

  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      throw UnsupportedError(
        'DefaultFirebaseOptions have not been configured for web. '
        'Run `flutterfire configure --project=gen-lang-client-0491011700`.',
      );
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        return ios;
      default:
        throw UnsupportedError(
          'DefaultFirebaseOptions are not supported for this platform.',
        );
    }
  }

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyDIX4xNd27-8I05qRgg1eXlUczOANiskhs',
    appId: '1:787536711319:android:06f0c20a873c3a2d42e3d2',
    messagingSenderId: '787536711319',
    projectId: 'gen-lang-client-0491011700',
    storageBucket: 'gen-lang-client-0491011700.firebasestorage.app',
  );

  // Run `flutterfire configure --project=gen-lang-client-0491011700` to populate
  // your iOS appId, apiKey, and download ios/Runner/GoogleService-Info.plist.
  static const FirebaseOptions ios = FirebaseOptions(
    apiKey: 'REPLACE_WITH_IOS_API_KEY_VIA_FLUTTERFIRE',
    appId: '1:787536711319:ios:REPLACE_VIA_FLUTTERFIRE',
    messagingSenderId: '787536711319',
    projectId: 'gen-lang-client-0491011700',
    storageBucket: 'gen-lang-client-0491011700.firebasestorage.app',
    iosBundleId: 'com.aistudio.ourly.vxkmrq',
  );
}
