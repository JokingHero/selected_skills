---
name: flutter-bloc
description: Comprehensive guide to Flutter Bloc state management, covering best practices, architecture patterns, testing, performance optimization, platform-specific code (Android/iOS/Web), and code generation tools.
---

# Flutter Bloc State Management Skill

Expert-level guidance for building production-ready Flutter applications using the Bloc pattern. This skill covers architecture, best practices, testing strategies, performance optimization, and multi-platform development.

## Purpose

Provide comprehensive Bloc development guidance covering:
- Bloc vs Cubit decision-making
- Feature-first project architecture
- Event handling and state management patterns
- Platform-specific implementations (Android/iOS/Web)
- Testing strategies with blocTest and mocktail
- Performance optimization techniques
- Code generation tools (Mason, Bloc CLI)
- Error handling and observability
- State persistence with HydratedBloc

## When to Use

Use this skill when:
- Setting up a new Flutter Bloc project
- Designing application architecture
- Implementing state management with Bloc
- Writing tests for Blocs
- Optimizing Bloc performance
- Handling platform-specific code
- Implementing state persistence
- Using code generation tools

## Project Structure

**Recommended Feature-First Architecture:**

```
lib/
├── main.dart
├── core/
│   ├── observers/ (AppBlocObserver)
│   ├── constants/
│   ├── utils/
│   ├── theme/
│   └── di/
├── features/
│   ├── authentication/
│   │   ├── bloc/ (Bloc, events, states)
│   │   ├── models/
│   │   ├── repositories/
│   │   └── views/
│   ├── home/
│   └── settings/
├── platform/
│   ├── android/
│   ├── ios/
│   └── web/
├── shared/
│   ├── widgets/
│   ├── services/
│   └── mixins/
└── routes/
```

## Core Concepts

### Bloc vs Cubit

**Bloc**: Use for complex, event-driven state management
- Multiple events with complex logic
- Need event transformation/concurrency control
- Better for large-scale applications

**Cubit**: Use for simple, method-based state management
- Single feature with straightforward state updates
- No event processing needed
- Ideal for small to medium applications

### Core Principles

```
Events → Bloc Logic → State Transitions → UI Updates
```

## Flutter Bloc Integration

### Essential Widgets

- **BlocProvider**: Dependency injection and lifecycle management
- **BlocBuilder**: Reactive UI updates with buildWhen
- **BlocListener**: Side effects with listenWhen
- **BlocConsumer**: Combined builder/listener
- **RepositoryProvider**: Data layer injection

### Usage Patterns

```dart
// Dependency Injection
BlocProvider(
  create: (context) => CounterBloc(),
  child: CounterView(),
);

// Reactive UI
BlocBuilder<CounterBloc, CounterState>(
  builder: (context, state) => Text('${state.count}'),
);

// Event Dispatching
ElevatedButton(
  onPressed: () => context.read<CounterBloc>().add(Increment()),
  child: Text('Increment'),
);
```

## Event Transformers

Control concurrent event processing with transformers:

| **Transformer** | **Use Case** | **Example** |
|--------------|-------------|-------------|
| restartable() | Search/autocomplete | Cancel previous, process latest |
| droppable() | Form submissions | Prevent duplicate submissions |
| sequential() | Sequential updates | Preserve order of operations |
| concurrent() | Independent operations | Logging, analytics |
| debounce() | User input | Wait for user to stop typing |
| throttle() | Button clicks | Prevent rapid-fire clicks |

```dart
import 'package:bloc_concurrency/bloc_concurrency.dart';

on<SearchQueryChanged>(
  _onQueryChanged,
  transformer: restartable(),
);
```

## State Management Patterns

### Sealed Classes (Type-Safe)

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
}
```

### Enum + Single Class (Simple)

```dart
enum Status { initial, loading, success, failure }

class AuthState {
  final Status status;
  final User? user;
  final String? error;
  // copyWith method
}
```

### Equatable Integration

```dart
import 'package:equatable/equatable.dart';

class CounterState extends Equatable {
  final int count;
  const CounterState(this.count);
  
  @override
  List<Object?> get props => [count];
}
```

### Freezed Integration

```dart
@freezed
class CounterState with _$CounterState {
  const factory CounterState.initial() = _Initial;
  const factory CounterState.loaded(int count) = _Loaded;
  const factory CounterState.error(String message) = _Error;
}
```

## Platform-Specific Code

### Platform Detection

```dart
import 'package:flutter/foundation.dart';

class PlatformService {
  bool get isWeb => kIsWeb;
  bool get isAndroid => !kIsWeb && Platform.isAndroid;
  bool get isIOS => !kIsWeb && Platform.isIOS;
}
```

### Platform Channels

**Android** (MainActivity.kt):
```kotlin
MethodChannel(flutterEngine.dartExecutor.binaryMessenger, CHANNEL).setMethodCallHandler {
    call, result ->
    if (call.method == "getNativeData") {
        result.success(getAndroidData())
    }
}
```

**iOS** (AppDelegate.swift):
```swift
channel.setMethodCallHandler { [weak self] (call, result) in
    if call.method == "getNativeData" {
        result(getIOSData())
    }
}
```

### Storage Setup

```dart
HydratedBloc.storage = await HydratedStorage.build(
  storageDirectory: kIsWeb
      ? HydratedStorageDirectory.web
      : HydratedStorageDirectory(
          (await getTemporaryDirectory()).path,
        ),
);
```

## Error Handling and Observability

### Global BlocObserver

```dart
class AppBlocObserver extends BlocObserver {
  @override
  void onChange(BlocBase bloc, Change change) {
    super.onChange(bloc, change);
    print('${bloc.runtimeType} changed: $change');
  }
  
  @override
  void onError(BlocBase bloc, Object error, StackTrace stackTrace) {
    super.onError(bloc, error, stackTrace);
    ErrorReportingService.logError(error, stackTrace);
  }
}
```

### Setup

```dart
void main() {
  Bloc.observer = kDebugMode 
      ? DevelopmentBlocObserver() 
      : ProductionBlocObserver();
  runApp(MyApp());
}
```

## State Persistence

### HydratedBloc Setup

```dart
class SettingsCubit extends HydratedCubit<SettingsState> {
  SettingsCubit() : super(const SettingsState());
  
  @override
  SettingsState fromJson(Map<String, dynamic> json) {
    return SettingsState.fromJson(json);
  }
  
  @override
  Map<String, dynamic>? toJson(SettingsState state) {
    return state.toJson();
  }
}
```

### Best Practices

- Initialize storage in main() before runApp()
- Handle serialization errors gracefully
- Provide default values on deserialization failure
- Implement migration strategies for format changes

## Repository Pattern

### Repository Implementation

```dart
class UserRepository implements Repository<User> {
  final ApiDataProvider<User> _dataProvider;
  
  @override
  Future<User> add(User user) async {
    // Validation and transformation
    return await _dataProvider.create(user);
  }
  
  @override
  Future<User?> getByEmail(String email) async {
    final users = await getAll();
    return users.firstWhere((u) => u.email == email);
  }
}
```

### RepositoryProvider

```dart
RepositoryProvider(
  create: (context) => AuthRepository(),
  child: BlocProvider(
    create: (context) => AuthBloc(
      authRepository: context.read<AuthRepository>(),
    ),
    child: MyApp(),
  ),
);
```

## Performance Optimization

### Conditional Updates

```dart
BlocBuilder<CounterBloc, CounterState>(
  buildWhen: (previous, current) => previous.count != current.count,
  builder: (context, state) => Text('${state.count}'),
);
```

### Lazy Bloc Creation

```dart
BlocProvider(
  lazy: true, // Default - created when first accessed
  create: (context) => CounterBloc(),
  child: ChildA(),
);
```

### Memory Leak Prevention

```dart
class MyBloc extends Bloc<MyEvent, MyState> {
  StreamSubscription? _subscription;
  
  @override
  Future<void> close() {
    _subscription?.cancel();
    return super.close();
  }
}
```

## Testing Strategies

### Unit Testing with blocTest

```dart
blocTest<CounterBloc, CounterState>(
  'emits [CounterLoaded(1)] when Increment is added',
  build: () => CounterBloc(),
  act: (bloc) => bloc.add(Increment()),
  expect: () => [const CounterLoaded(1)],
);
```

### Mocking with mocktail

```dart
class MockAuthRepository extends Mock implements AuthRepository {}

setUp(() {
  mockAuthRepository = MockAuthRepository();
  authBloc = AuthBloc(mockAuthRepository);
});

blocTest<AuthBloc, AuthState>(
  'emits [AuthLoading, AuthAuthenticated] when login succeeds',
  build: () => AuthBloc(mockAuthRepository),
  setUp: () {
    when(() => mockAuthRepository.login(any(), any()))
        .thenAnswer((_) async => User(id: '1'));
  },
  act: (bloc) => bloc.add(LoginRequested(
    email: 'test@test.com',
    password: 'password',
  )),
  expect: () => [AuthLoading(), AuthAuthenticated(User(id: '1'))],
);
```

### Widget Testing

```dart
testWidgets('Counter displays current count', (tester) async {
  final counterBloc = CounterBloc();
  
  await tester.pumpWidget(
    BlocProvider.value(
      value: counterBloc,
      child: CounterPage(),
    ),
  );
  
  expect(find.text('0'), findsOneWidget);
  
  counterBloc.add(Increment());
  await tester.pump();
  
  expect(find.text('1'), findsOneWidget);
});
```

## Code Generation Tools

### Mason CLI

```bash
# Install
dart pub global activate mason_cli

# Generate feature
mason make flutter_bloc_feature --name counter --type bloc --style equatable
```

### Bloc CLI

```bash
# Install
dart pub global activate bloc_tools

# Create Bloc
bloc new bloc --name my_feature

# Lint
bloc lint .
```

### bloc_lint

```yaml
# Add to analysis_options.yaml
include: package:bloc_lint/recommended.yaml
```

### Freezed

```bash
# Setup
flutter pub add freezed_annotation
flutter pub add --dev freezed build_runner

# Generate
dart pub run build_runner build --delete-conflicting-outputs
```

## Dependencies

### Core Packages

```yaml
dependencies:
  flutter_bloc: ^8.1.3      # Flutter Bloc widgets
  bloc: ^8.1.2               # Core Bloc library
  bloc_concurrency: ^0.2.2    # Event transformers
  hydrated_bloc: ^9.1.2       # State persistence
  equatable: ^2.0.5           # State comparison
  freezed_annotation: ^2.4.1  # Code generation
  path_provider: ^2.1.1       # Platform support
  shared_preferences: ^2.2.2  # Key-value storage
  json_annotation: ^4.8.1     # JSON serialization

dev_dependencies:
  bloc_test: ^9.1.3          # Bloc testing
  mocktail: ^0.3.0             # Mocking
  build_runner: ^2.4.6          # Code generation
  freezed: ^2.4.5             # Freezed generator
  json_serializable: ^6.7.1    # JSON generator
  bloc_lint: ^0.1.0             # Bloc linting
```

## Best Practices Summary

1. **One Bloc per feature** - Keep Blocs focused and small
2. **State immutability** - Always create new state objects
3. **Use Repository pattern** - Abstract data access
4. **Handle errors gracefully** - Catch and handle all errors
5. **Use buildWhen/listenWhen** - Optimize rebuilds
6. **Test thoroughly** - Write tests before implementation
7. **Use code generation** - Reduce boilerplate
8. **Document code** - Add comments and documentation
9. **Follow naming conventions** - Consistent naming across codebase
10. **Prevent memory leaks** - Cancel subscriptions and close Blocs

## Common Pitfalls to Avoid

1. **Not closing Blocs** → Use BlocProvider or manual disposal
2. **Direct state mutation** → Always create new state objects
3. **Overusing Bloc** → Use Cubit for simple state
4. **Not using event transformers** → Use restartable/droppable/sequential
5. **Improper error handling** → Always catch and handle errors
6. **Forgetting buildWhen** → Use conditional updates
7. **Blocking event handlers** → Use async/await properly
8. **Circular dependencies** → Use mediator pattern
9. **Not handling null safety** → Use sealed classes
10. **Over-engineering** → Keep it simple

## Chapter Files

This skill includes 17 detailed chapters:

1. **index.md** - Table of contents
2. **chapter_01_introduction.md** - Bloc pattern overview
3. **chapter_02_project_structure.md** - Architecture and organization
4. **chapter_03_core_concepts.md** - Bloc fundamentals
5. **chapter_04_flutter_integration.md** - Flutter widgets and providers
6. **chapter_05_event_transformers.md** - Concurrency control
7. **chapter_06_state_patterns.md** - State modeling patterns
8. **chapter_07_platform_specific.md** - Android/iOS/Web code
9. **chapter_08_error_handling.md** - Error handling and observability
10. **chapter_09_state_persistence.md** - HydratedBloc usage
11. **chapter_10_repository_pattern.md** - Data layer patterns
12. **chapter_11_performance.md** - Optimization techniques
13. **chapter_12_testing.md** - Testing strategies
14. **chapter_13_code_generation.md** - Tools and generation
15. **chapter_14_best_practices.md** - Best practices
16. **chapter_15_common_pitfalls.md** - Pitfalls and solutions
17. **chapter_16_dependencies.md** - Dependencies and setup

## Quick Start

```dart
// 1. Install dependencies
flutter pub add flutter_bloc bloc bloc_concurrency hydrated_bloc equatable

// 2. Create Bloc
class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(CounterInitial()) {
    on<Increment>((event, emit) => emit(CounterLoaded(state.count + 1)));
  }
}

// 3. Integrate with Flutter
class CounterPage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (_) => CounterBloc(),
      child: CounterView(),
    );
  }
}

// 4. Use in UI
BlocBuilder<CounterBloc, CounterState>(
  builder: (context, state) {
    if (state is CounterLoaded) {
      return Text('${state.count}');
    }
    return Text('Loading...');
  },
)
```

This skill provides production-ready guidance for building scalable, maintainable, and testable Flutter applications using the Bloc pattern across Android, iOS, and Web platforms.
