# Chapter 8: Error Handling and Observability

## Global BlocObserver

Implement a global BlocObserver to monitor all Bloc/Cubit lifecycle events.

```dart
import 'package:bloc/bloc.dart';

class AppBlocObserver extends BlocObserver {
  @override
  void onCreate(BlocBase bloc) {
    super.onCreate(bloc);
    print('onCreate -- ${bloc.runtimeType}');
  }
  
  @override
  void onChange(BlocBase bloc, Change change) {
    super.onChange(bloc, change);
    print('onChange -- ${bloc.runtimeType}, $change');
  }
  
  @override
  void onError(BlocBase bloc, Object error, StackTrace stackTrace) {
    print('onError -- ${bloc.runtimeType}, $error');
    super.onError(bloc, error, stackTrace);
    
    // Log to error tracking service
    _logError(bloc, error, stackTrace);
  }
  
  @override
  void onClose(BlocBase bloc) {
    super.onClose(bloc);
    print('onClose -- ${bloc.runtimeType}');
  }
  
  void _logError(BlocBase bloc, Object error, StackTrace stackTrace) {
    // Send to Crashlytics, Sentry, or other error tracking service
  }
}
```

## Setup in main.dart

```dart
void main() {
  Bloc.observer = AppBlocObserver();
  runApp(MyApp());
}
```

## Production vs Development Observers

```dart
void main() {
  Bloc.observer = kDebugMode ? DevelopmentBlocObserver() : ProductionBlocObserver();
  runApp(MyApp());
}

class DevelopmentBlocObserver extends BlocObserver {
  @override
  void onChange(BlocBase bloc, Change change) {
    super.onChange(bloc, change);
    print('${bloc.runtimeType} changed: $change');
  }
  
  @override
  void onError(BlocBase bloc, Object error, StackTrace stackTrace) {
    super.onError(bloc, error, stackTrace);
    print('${bloc.runtimeType} error: $error');
    print(stackTrace);
  }
}

class ProductionBlocObserver extends BlocObserver {
  @override
  void onError(BlocBase bloc, Object error, StackTrace stackTrace) {
    super.onError(bloc, error, stackTrace);
    // Send to error tracking service silently
    ErrorReportingService.logError(error, stackTrace);
  }
}
```

## Custom Error Handling in Blocs

```dart
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  final AuthRepository _authRepository;
  
  AuthBloc(this._authRepository) : super(AuthInitial()) {
    on<LoginRequested>(_onLoginRequested);
    
    @override
    void onError(Object error, StackTrace stackTrace) {
      super.onError(error, stackTrace);
      // Handle specific errors
      if (error is NetworkException) {
        emit(AuthError('Network error. Please check your connection.'));
      } else if (error is AuthException) {
        emit(AuthError(error.message));
      } else {
        emit(AuthError('An unexpected error occurred.'));
      }
    }
  }
  
  Future<void> _onLoginRequested(
    LoginRequested event,
    Emitter<AuthState> emit,
  ) async {
    emit(AuthLoading());
    try {
      final user = await _authRepository.login(
        event.email,
        event.password,
      );
      emit(AuthAuthenticated(user));
    } on NetworkException catch (e) {
      emit(AuthError('Network error: ${e.message}'));
    } on AuthException catch (e) {
      emit(AuthError(e.message));
    } catch (e) {
      emit(AuthError('An unexpected error occurred.'));
    }
  }
}
```

## Error State Modeling

```dart
sealed class AuthState {}

class AuthInitial extends AuthState {}

class AuthLoading extends AuthState {}

class AuthAuthenticated extends AuthState {
  final User user;
  AuthAuthenticated(this.user);
}

class AuthError extends AuthState {
  final String message;
  AuthError(this.message);
  
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AuthError &&
          runtimeType == other.runtimeType &&
          message == other.message;
  
  @override
  int get hashCode => message.hashCode;
}
```

## Centralized Logging Service

```dart
class LoggingService {
  static void logBlocEvent(String blocName, String event, dynamic state) {
    final logMessage = '[$blocName] $event: $state';
    print(logMessage);
    // Send to logging service (e.g., Sentry, Firebase)
  }
  
  static void logError(String blocName, Object error, StackTrace stackTrace) {
    final logMessage = '[$blocName] Error: $error\n$stackTrace';
    print(logMessage);
    // Send to error tracking service
  }
}

class AppBlocObserver extends BlocObserver {
  @override
  void onChange(BlocBase bloc, Change change) {
    super.onChange(bloc, change);
    LoggingService.logBlocEvent(
      bloc.runtimeType.toString(),
      'State changed',
      {'next': change.nextState},
    );
  }
  
  @override
  void onError(BlocBase bloc, Object error, StackTrace stackTrace) {
    super.onError(bloc, error, stackTrace);
    LoggingService.logError(
      bloc.runtimeType.toString(),
      error,
      stackTrace,
    );
  }
}
```

## User-Friendly Error Messages

```dart
class ErrorHandler {
  static String getUserFriendlyMessage(Object error) {
    if (error is NetworkException) {
      return 'Unable to connect. Please check your internet connection.';
    }
    if (error is TimeoutException) {
      return 'Request timed out. Please try again.';
    }
    if (error is AuthException) {
      return error.message;
    }
    if (error is ValidationException) {
      return error.message;
    }
    return 'An unexpected error occurred. Please try again.';
  }
}

// Usage in Bloc
catch (error) {
  final message = ErrorHandler.getUserFriendlyMessage(error);
  emit(AuthError(message));
}
```

## Error Tracking Integration

### Sentry Integration

```dart
import 'package:sentry_flutter/sentry_flutter.dart';

class SentryBlocObserver extends BlocObserver {
  @override
  void onError(BlocBase bloc, Object error, StackTrace stackTrace) {
    super.onError(bloc, error, stackTrace);
    Sentry.captureException(
      exception: error,
      stackTrace: stackTrace,
    );
  }
}
```

### Firebase Crashlytics Integration

```dart
import 'package:firebase_crashlytics/firebase_crashlytics.dart';

class CrashlyticsBlocObserver extends BlocObserver {
  @override
  void onError(BlocBase bloc, Object error, StackTrace stackTrace) {
    super.onError(bloc, error, stackTrace);
    FirebaseCrashlytics.instance.recordError(
      error,
      stackTrace,
      fatal: false,
    );
  }
}
```

## Error Types

### NetworkException

```dart
class NetworkException implements Exception {
  final String message;
  final int? statusCode;
  
  NetworkException(this.message, {this.statusCode});
  
  @override
  String toString() => 'NetworkException: $message';
}
```

### AuthException

```dart
class AuthException implements Exception {
  final String message;
  
  AuthException(this.message);
  
  @override
  String toString() => 'AuthException: $message';
}
```

### ValidationException

```dart
class ValidationException implements Exception {
  final String message;
  final Map<String, String>? errors;
  
  ValidationException(this.message, {this.errors});
  
  @override
  String toString() => 'ValidationException: $message';
}
```

## Best Practices

1. **Implement global BlocObserver**: Monitor all Blocs centrally
2. **Use different observers for dev/prod**: Provide detailed logs in development, minimal in production
3. **Handle errors gracefully**: Always catch and handle errors
4. **Provide user-friendly messages**: Convert technical errors to user-friendly messages
5. **Log errors to tracking service**: Integrate with error tracking services
6. **Use sealed classes for errors**: Type-safe error handling
7. **Test error scenarios**: Test all error paths in your Blocs
8. **Document error types**: Create custom exception types for different scenarios

## Summary

- Use global BlocObserver for monitoring
- Implement separate observers for dev and production
- Handle errors gracefully in Blocs
- Model error states properly
- Provide user-friendly error messages
- Integrate with error tracking services
- Log errors to centralized logging service

---

**Next**: [Chapter 9: State Persistence with HydratedBloc](chapter_09_state_persistence.md)
