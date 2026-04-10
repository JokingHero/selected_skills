# Chapter 7: Platform-Specific Code

## Platform Detection

```dart
import 'package:flutter/foundation.dart';

class PlatformService {
  bool get isWeb => kIsWeb;
  
  bool get isAndroid => !kIsWeb && Theme.of(context).platform == TargetPlatform.android;
  
  bool get isIOS => !kIsWeb && Theme.of(context).platform == TargetPlatform.iOS;
  
  String get platformName {
    if (isWeb) return 'Web';
    if (isAndroid) return 'Android';
    if (isIOS) return 'iOS';
    return 'Unknown';
  }
}

// Usage
final platform = PlatformService();
if (platform.isWeb) {
  // Web-specific code
} else if (platform.isAndroid) {
  // Android-specific code
} else if (platform.isIOS) {
  // iOS-specific code
}
```

## Platform Channels for Native Communication

### Basic Implementation

```dart
import 'package:flutter/services.dart';

class NativePlatformChannel {
  static const MethodChannel _channel = MethodChannel('com.example.app/platform');
  
  Future<String> getNativeData() async {
    try {
      if (kIsWeb) {
        return _getWebData();
      } else {
        return await _channel.invokeMethod('getNativeData');
      }
    } on PlatformException catch (e) {
      throw Exception('Failed to get native data: ${e.message}');
    }
  }
  
  String _getWebData() {
    // Web-specific implementation
    return 'Web data';
  }
}
```

## Android Implementation

### MainActivity.kt

**android/app/src/main/kotlin/com/example/app/MainActivity.kt**

```kotlin
package com.example.app

import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity: FlutterActivity() {
    private val CHANNEL = "com.example.app/platform"

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, CHANNEL).setMethodCallHandler {
            call, result ->
            if (call.method == "getNativeData") {
                val data = getAndroidData()
                result.success(data)
            } else {
                result.notImplemented()
            }
        }
    }
    
    private fun getAndroidData(): String {
        return "Android data"
    }
}
```

## iOS Implementation

### AppDelegate.swift

**ios/Runner/AppDelegate.swift**

```swift
import UIKit
import Flutter

@UIApplicationMain
@objc class AppDelegate: FlutterAppDelegate {
    let CHANNEL = "com.example.app/platform"
    
    override func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
    ) -> Bool {
        let controller = window?.rootViewController as? FlutterViewController
        let channel = FlutterMethodChannel(
            name: CHANNEL,
            binaryMessenger: controller!.binaryMessenger
        )
        
        channel.setMethodCallHandler { [weak self] (call, result) in
            guard let self = self else { return }
            
            if call.method == "getNativeData" {
                let data = self.getIOSData()
                result(data)
            } else {
                result(FlutterMethodNotImplemented)
            }
        }
        
        return super.application(application, didFinishLaunchingWithOptions: launchOptions)
    }
    
    private func getIOSData() -> String {
        return "iOS data"
    }
}
```

## Platform-Specific Storage Setup

```dart
import 'package:hydrated_bloc/hydrated_bloc.dart';
import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

Future<void> setupHydratedStorage() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  HydratedBloc.storage = await HydratedStorage.build(
    storageDirectory: kIsWeb
        ? HydratedStorageDirectory.web
        : HydratedStorageDirectory(
            (await getTemporaryDirectory()).path,
          ),
  );
}

void main() async {
  await setupHydratedStorage();
  runApp(MyApp());
}
```

## Conditional Imports

Create platform-specific files and use conditional imports.

### platform/platform_channel.dart

```dart
export 'platform_channel_stub.dart'
    if (dart.library.io) 'platform_channel_io.dart'
    if (dart.library.html) 'platform_channel_web.dart';
```

### platform/platform_channel_stub.dart

```dart
class PlatformChannel {
  Future<String> getNativeData() async {
    throw UnimplementedError('Platform not supported');
  }
}
```

### platform/platform_channel_io.dart

```dart
import 'package:flutter/services.dart';

class PlatformChannel {
  static const _channel = MethodChannel('com.example.app/platform');
  
  Future<String> getNativeData() async {
    return await _channel.invokeMethod('getNativeData');
  }
}
```

### platform/platform_channel_web.dart

```dart
import 'dart:html' as html;

class PlatformChannel {
  Future<String> getNativeData() async {
    return html.window.localStorage['data'] ?? 'default';
  }
}
```

## iOS Info.plist Configuration

Add to `ios/Runner/Info.plist`:

```xml
<key>CFBundleLocalizations</key>
<array>
    <string>en</string>
    <string>es</string>
    <string>fr</string>
</array>

<key>NSCameraUsageDescription</key>
<string>We need camera access to take photos.</string>

<key>NSPhotoLibraryUsageDescription</key>
<string>We need photo library access to select images.</string>
```

## Android Manifest Configuration

Add to `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.INTERNET"/>
<uses-permission android:name="android.permission.CAMERA"/>
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE"/>
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE"/>

<application
    android:label="blinkless"
    android:icon="@mipmap/ic_launcher"
    android:usesCleartextTraffic="true">
    <!-- Activities, services, etc. -->
</application>
```

## Web-Specific Considerations

```dart
class WebPlatformService {
  bool get isSupported => kIsWeb;
  
  Future<String> getLocalStorage(String key) async {
    if (!isSupported) throw UnsupportedError('Not on web platform');
    return html.window.localStorage[key] ?? '';
  }
  
  void setLocalStorage(String key, String value) {
    if (!isSupported) throw UnsupportedError('Not on web platform');
    html.window.localStorage[key] = value;
  }
}
```

## Platform-Specific Services

### Android Service

```dart
class AndroidPlatformService {
  Future<String> getDeviceId() async {
    try {
      return await _channel.invokeMethod('getDeviceId');
    } on PlatformException catch (e) {
      throw Exception('Failed to get device ID: ${e.message}');
    }
  }
}
```

### iOS Service

```dart
class IOSPlatformService {
  Future<String> getDeviceId() async {
    try {
      return await _channel.invokeMethod('getDeviceId');
    } on PlatformException catch (e) {
      throw Exception('Failed to get device ID: ${e.message}');
    }
  }
}
```

### Web Service

```dart
class WebPlatformService {
  Future<String> getDeviceId() async {
    return html.window.localStorage['device_id'] ?? generateDeviceId();
  }
  
  String generateDeviceId() {
    return 'web_${DateTime.now().millisecondsSinceEpoch}';
  }
}
```

## Best Practices

1. **Use kIsWeb for web detection**: Check if running on web platform
2. **Use Platform class for native**: Check Android/iOS using Platform class
3. **Isolate platform-specific code**: Keep platform code in separate files
4. **Use conditional imports**: Load platform-specific implementations dynamically
5. **Handle platform exceptions**: Always catch and handle platform exceptions
6. **Configure permissions properly**: Add required permissions to AndroidManifest and Info.plist
7. **Test on all platforms**: Test your app on Android, iOS, and Web
8. **Provide fallbacks**: Always provide fallback implementations for unsupported platforms

## Summary

- Detect platform using kIsWeb and Platform class
- Use platform channels for native communication
- Implement platform-specific methods in Kotlin/Swift
- Configure AndroidManifest and Info.plist properly
- Use conditional imports for platform-specific code
- Test on all platforms

---

**Next**: [Chapter 8: Error Handling and Observability](chapter_08_error_handling.md)
