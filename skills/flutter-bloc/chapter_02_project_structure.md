# Chapter 2: Recommended Project Structure

A well-organized project structure is crucial for maintainability and scalability. Here's a feature-first organization pattern recommended for Flutter + Bloc applications.

## Complete Folder Structure

```
blinkless/
├── lib/
│   ├── main.dart                          # App entry point
│   │
│   ├── core/                              # Core application code
│   │   ├── observers/
│   │   │   └── app_bloc_observer.dart     # Global BlocObserver
│   │   ├── constants/
│   │   │   ├── app_constants.dart
│   │   │   └── app_strings.dart
│   │   ├── utils/
│   │   │   └── validators.dart
│   │   ├── theme/
│   │   │   ├── app_theme.dart
│   │   │   └── app_colors.dart
│   │   └── di/
│   │       └── service_locator.dart      # Dependency injection
│   │
│   ├── features/                          # Feature-based modules
│   │   ├── authentication/
│   │   │   ├── bloc/
│   │   │   │   ├── auth_bloc.dart         # Bloc implementation
│   │   │   │   ├── auth_event.dart        # Event definitions
│   │   │   │   └── auth_state.dart        # State definitions
│   │   │   ├── models/
│   │   │   │   └── user_model.dart
│   │   │   ├── repositories/
│   │   │   │   └── auth_repository.dart   # Data layer abstraction
│   │   │   └── views/
│   │   │       ├── auth_page.dart         # Main page widget
│   │   │       ├── login_screen.dart
│   │   │       ├── register_screen.dart
│   │   │       └── widgets/
│   │   │           ├── email_input.dart
│   │   │           └── password_input.dart
│   │   │
│   │   ├── home/
│   │   │   ├── bloc/
│   │   │   │   ├── home_bloc.dart
│   │   │   │   ├── home_event.dart
│   │   │   │   └── home_state.dart
│   │   │   ├── models/
│   │   │   │   └── dashboard_model.dart
│   │   │   ├── repositories/
│   │   │   │   └── home_repository.dart
│   │   │   └── views/
│   │   │       ├── home_page.dart
│   │   │       └── widgets/
│   │   │           └── dashboard_card.dart
│   │   │
│   │   └── settings/
│   │       ├── cubit/
│   │       │   └── settings_cubit.dart    # Cubit for simple state
│   │       ├── models/
│   │       │   └── app_settings.dart
│   │       └── views/
│   │           ├── settings_page.dart
│   │           └── widgets/
│   │               └── theme_switcher.dart
│   │
│   ├── platform/                          # Platform-specific code
│   │   ├── android/
│   │   │   ├── services/
│   │   │   │   └── android_platform_service.dart
│   │   │   └── platform_channel_handler.dart
│   │   ├── ios/
│   │   │   ├── services/
│   │   │   │   └── ios_platform_service.dart
│   │   │   └── platform_channel_handler.dart
│   │   └── web/
│   │       └── web_platform_service.dart
│   │
│   ├── shared/                            # Shared resources
│   │   ├── widgets/
│   │   │   ├── app_scaffold.dart
│   │   │   ├── loading_indicator.dart
│   │   │   └── error_display.dart
│   │   ├── services/
│   │   │   └── navigation_service.dart
│   │   └── mixins/
│   │       └── validation_mixin.dart
│   │
│   └── routes/                            # Routing configuration
│       └── app_router.dart
│
├── test/                                  # Test files
│   ├── features/
│   │   ├── authentication/
│   │   │   └── bloc/
│   │   │       └── auth_bloc_test.dart
│   │   └── home/
│   │       └── bloc/
│   │           └── home_bloc_test.dart
│   └── shared/
│       └── widgets/
│           └── loading_indicator_test.dart
│
├── android/                               # Android-specific code
│   ├── app/
│   │   └── src/
│   │       └── main/
│   │           └── AndroidManifest.xml
│   └── ...
│
├── ios/                                   # iOS-specific code
│   ├── Runner/
│   │   └── Info.plist
│   └── ...
│
├── web/                                   # Web-specific code
│   └── index.html
│
├── pubspec.yaml                          # Dependencies
└── analysis_options.yaml                  # Linting rules
```

## Key Principles

### Feature-First Organization

Group code by feature rather than layer. This makes it easier to find and maintain code related to specific functionality.

**Benefits:**
- Easier to locate feature-specific code
- Clear boundaries between features
- Simplifies feature addition/removal
- Better collaboration in teams

### Clear Separation

Blocs, models, repositories, and views should be in separate directories.

**Benefits:**
- Clear code organization
- Easier testing
- Better maintainability
- Reduced coupling

### Platform Isolation

Platform-specific code isolated in `platform/` directory.

**Benefits:**
- Clean separation of concerns
- Easier platform-specific development
- Simplifies testing
- Better code reusability

### Shared Resources

Common widgets and services in `shared/` directory.

**Benefits:**
- Code reuse across features
- Consistent UI components
- Centralized utility functions
- Reduced duplication

### Test Mirroring

Test directory mirrors `lib/` structure.

**Benefits:**
- Easy to find tests for specific code
- Clear relationship between code and tests
- Simplifies test organization
- Better test coverage tracking

## Directory Explanations

### Core Directory (`lib/core/`)

Contains application-wide code that doesn't belong to any specific feature.

- **observers/**: Global Bloc observers for logging and error tracking
- **constants/**: Application constants (API endpoints, strings, etc.)
- **utils/**: Utility functions and helpers
- **theme/**: App theme, colors, typography
- **di/**: Dependency injection setup (service locator, get_it, etc.)

### Features Directory (`lib/features/`)

Contains feature-specific modules. Each feature is self-contained.

```
feature_name/
├── bloc/          # Bloc/Cubit, events, and states
├── models/        # Data models
├── repositories/  # Repository implementations
└── views/         # UI components (pages, screens, widgets)
```

### Platform Directory (`lib/platform/`)

Contains platform-specific implementations.

- **android/**: Android-specific code and platform channels
- **ios/**: iOS-specific code and platform channels
- **web/**: Web-specific implementations

### Shared Directory (`lib/shared/`)

Contains reusable resources across the application.

- **widgets/**: Shared UI components (buttons, inputs, cards, etc.)
- **services/**: Shared services (navigation, storage, etc.)
- **mixins/**: Reusable mixins (validation, formatters, etc.)

### Routes Directory (`lib/routes/`)

Contains routing configuration and navigation logic.

## Naming Conventions

### Files

- **Blocs**: `feature_bloc.dart`
- **Events**: `feature_event.dart`
- **States**: `feature_state.dart`
- **Repositories**: `feature_repository.dart`
- **Models**: `model_name.dart`
- **Pages**: `feature_page.dart`
- **Screens**: `feature_screen.dart`
- **Widgets**: `widget_name.dart`

### Directories

- Use **snake_case** for directory names
- Be descriptive but concise
- Group related files together

### Classes

- **Bloc**: `FeatureBloc`
- **Cubit**: `FeatureCubit`
- **Event**: `EventName` (e.g., `LoginRequested`)
- **State**: `StateName` (e.g., `AuthInitial`, `AuthLoading`)
- **Repository**: `FeatureRepository`

## Example Feature Structure

```dart
// authentication/bloc/auth_event.dart
sealed class AuthEvent {}
class LoginRequested extends AuthEvent {
  final String email;
  final String password;
  LoginRequired({required this.email, required this.password});
}

// authentication/bloc/auth_state.dart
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
}

// authentication/bloc/auth_bloc.dart
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  final AuthRepository _repository;
  
  AuthBloc(this._repository) : super(AuthInitial()) {
    on<LoginRequested>(_onLoginRequested);
  }
  
  Future<void> _onLoginRequested(
    LoginRequested event,
    Emitter<AuthState> emit,
  ) async {
    emit(AuthLoading());
    try {
      final user = await _repository.login(
        event.email,
        event.password,
      );
      emit(AuthAuthenticated(user));
    } catch (error) {
      emit(AuthError(error.toString()));
    }
  }
}

// authentication/repositories/auth_repository.dart
class AuthRepository {
  final ApiClient _client;
  
  AuthRepository(this._client);
  
  Future<User> login(String email, String password) async {
    final response = await _client.post('/login', data: {
      'email': email,
      'password': password,
    });
    return User.fromJson(response);
  }
}

// authentication/views/auth_page.dart
class AuthPage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Login')),
      body: BlocProvider(
        create: (context) => AuthBloc(
          context.read<AuthRepository>(),
        ),
        child: LoginForm(),
      ),
    );
  }
}
```

## Best Practices

1. **Keep features self-contained**: Each feature should be independent
2. **Use clear naming**: Directory and file names should be descriptive
3. **Separate concerns**: Keep blocs, models, repositories, and views separate
4. **Organize by feature**: Group code by functionality, not by layer
5. **Share common code**: Use the shared directory for reusable components
6. **Mirror test structure**: Keep test directory structure aligned with lib

## Summary

- Use feature-first organization for better code management
- Separate concerns with clear directory structure
- Isolate platform-specific code
- Share common resources to reduce duplication
- Follow consistent naming conventions
- Mirror test structure with source code

---

**Next**: [Chapter 3: Core Bloc Concepts](chapter_03_core_concepts.md)
