# Chapter 9: State Persistence with HydratedBloc

## Setting Up HydratedStorage

```dart
import 'package:flutter/material.dart';
import 'package:hydrated_bloc/hydrated_bloc.dart';
import 'package:path_provider/path_provider.dart';
import 'package:flutter/foundation.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  HydratedBloc.storage = await HydratedStorage.build(
    storageDirectory: kIsWeb
        ? HydratedStorageDirectory.web
        : HydratedStorageDirectory(
            (await getTemporaryDirectory()).path,
          ),
  );
  
  runApp(MyApp());
}
```

## Basic HydratedCubit Example

```dart
class CounterCubit extends HydratedCubit<int> {
  CounterCubit() : super(0);
  
  void increment() => emit(state + 1);
  void decrement() => emit(state - 1);
  void reset() => emit(0);
  
  @override
  int fromJson(Map<String, dynamic> json) {
    return json['value'] as int;
  }
  
  @override
  Map<String, dynamic> toJson(int state) {
    return {'value': state};
  }
}
```

## Complex State Persistence

```dart
class SettingsState {
  const SettingsState({
    this.isDarkMode = false,
    this.language = 'en',
    this.fontSize = 14.0,
    this.notificationsEnabled = true,
  });
  
  final bool isDarkMode;
  final String language;
  final double fontSize;
  final bool notificationsEnabled;
  
  SettingsState copyWith({
    bool? isDarkMode,
    String? language,
    double? fontSize,
    bool? notificationsEnabled,
  }) {
    return SettingsState(
      isDarkMode: isDarkMode ?? this.isDarkMode,
      language: language ?? this.language,
      fontSize: fontSize ?? this.fontSize,
      notificationsEnabled: notificationsEnabled ?? this.notificationsEnabled,
    );
  }
  
  Map<String, dynamic> toJson() => {
    'isDarkMode': isDarkMode,
    'language': language,
    'fontSize': fontSize,
    'notificationsEnabled': notificationsEnabled,
  };
  
  factory SettingsState.fromJson(Map<String, dynamic> json) {
    return SettingsState(
      isDarkMode: json['isDarkMode'] as bool? ?? false,
      language: json['language'] as String? ?? 'en',
      fontSize: (json['fontSize'] as num?)?.toDouble() ?? 14.0,
      notificationsEnabled: json['notificationsEnabled'] as bool? ?? true,
    );
  }
  
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SettingsState &&
          runtimeType == other.runtimeType &&
          isDarkMode == other.isDarkMode &&
          language == other.language &&
          fontSize == other.fontSize &&
          notificationsEnabled == other.notificationsEnabled;
  
  @override
  int get hashCode => Object.hash(isDarkMode, language, fontSize, notificationsEnabled);
}

class SettingsCubit extends HydratedCubit<SettingsState> {
  SettingsCubit() : super(const SettingsState());
  
  void toggleDarkMode() => emit(state.copyWith(isDarkMode: !state.isDarkMode));
  
  void setLanguage(String language) => emit(state.copyWith(language: language));
  
  void setFontSize(double fontSize) => emit(state.copyWith(fontSize: fontSize));
  
  void toggleNotifications() => 
      emit(state.copyWith(notificationsEnabled: !state.notificationsEnabled));
  
  @override
  SettingsState fromJson(Map<String, dynamic> json) {
    try {
      return SettingsState.fromJson(json);
    } catch (e) {
      return const SettingsState();
    }
  }
  
  @override
  Map<String, dynamic>? toJson(SettingsState state) {
    return state.toJson();
  }
}
```

## HydratedBloc with Repository

```dart
class AuthCubit extends HydratedCubit<AuthState> {
  final AuthRepository _authRepository;
  
  AuthCubit(this._authRepository) : super(const AuthState());
  
  Future<void> login(String email, String password) async {
    try {
      final user = await _authRepository.login(email, password);
      emit(AuthAuthenticated(user: user));
    } catch (e) {
      rethrow;
    }
  }
  
  void logout() {
    emit(const AuthState());
    _authRepository.logout();
  }
  
  @override
  AuthState fromJson(Map<String, dynamic> json) {
    try {
      return AuthState.fromJson(json);
    } catch (e) {
      return const AuthState();
    }
  }
  
  @override
  Map<String, dynamic>? toJson(AuthState state) {
    return state.toJson();
  }
}
```

## Error Handling in Persistence

```dart
class UserCubit extends HydratedCubit<UserState> {
  UserCubit() : super(const UserState());
  
  @override
  UserState fromJson(Map<String, dynamic> json) {
    try {
      return UserState.fromJson(json);
    } on FormatException catch (e) {
      print('Error deserializing user state: $e');
      return const UserState();
    } catch (e) {
      print('Unexpected error loading user state: $e');
      return const UserState();
    }
  }
  
  @override
  Map<String, dynamic>? toJson(UserState state) {
    try {
      return state.toJson();
    } catch (e) {
      print('Error serializing user state: $e');
      return null;
    }
  }
}
```

## Migration Strategies

```dart
class AppSettingsCubit extends HydratedCubit<AppSettingsState> {
  AppSettingsCubit() : super(const AppSettingsState()) {
    _migrateState();
  }
  
  void _migrateState() {
    final oldData = HydratedBloc.storage.read('old_settings_key');
    if (oldData != null) {
      try {
        final migratedState = _migrateFromOldFormat(oldData);
        emit(migratedState);
        HydratedBloc.storage.delete('old_settings_key');
      } catch (e) {
        print('Migration failed: $e');
      }
    }
  }
  
  AppSettingsState _migrateFromOldFormat(dynamic oldData) {
    return const AppSettingsState();
  }
}
```

## Storage Cleanup

```dart
class CacheCubit extends HydratedCubit<CacheState> {
  static const String _cacheKey = 'app_cache';
  
  CacheCubit() : super(const CacheState()) {
    _cleanExpiredCache();
  }
  
  Future<void> _cleanExpiredCache() async {
    final cacheData = HydratedBloc.storage.read(_cacheKey);
    if (cacheData != null) {
      final state = CacheState.fromJson(cacheData);
      if (state.expiryDate.isBefore(DateTime.now())) {
        HydratedBloc.storage.delete(_cacheKey);
        emit(const CacheState());
      }
    }
  }
  
  void clearCache() {
    HydratedBloc.storage.delete(_cacheKey);
    emit(const CacheState());
  }
}
```

## Best Practices

1. **Initialize HydratedBloc before runApp**: Always set up storage in main
2. **Handle serialization errors**: Always wrap fromJson in try-catch
3. **Provide default values**: Return default state on deserialization errors
4. **Use nullable toJson**: Return null when serialization fails
5. **Migrate old data**: Implement migration strategies for format changes
6. **Clean up old data**: Remove outdated data to free storage
7. **Test persistence**: Verify that state is properly saved and restored
8. **Keep state serializable**: Only store data that can be serialized to JSON

## Storage Options

### Temporary Directory

```dart
HydratedBloc.storage = await HydratedStorage.build(
  storageDirectory: HydratedStorageDirectory(
    (await getTemporaryDirectory()).path,
  ),
);
```

### Application Documents Directory

```dart
HydratedBloc.storage = await HydratedStorage.build(
  storageDirectory: HydratedStorageDirectory(
    (await getApplicationDocumentsDirectory()).path,
  ),
);
```

### Web Storage

```dart
HydratedBloc.storage = await HydratedStorage.build(
  storageDirectory: HydratedStorageDirectory.web,
);
```

## Summary

- Initialize HydratedBloc in main before runApp
- Implement fromJson and toJson methods
- Handle serialization errors gracefully
- Provide default values on errors
- Implement migration strategies
- Clean up expired or old data
- Test persistence thoroughly

---

**Next**: [Chapter 10: Repository Pattern and Data Layer](chapter_10_repository_pattern.md)
