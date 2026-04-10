# Chapter 14: Best Practices and Patterns

## State Immutability

Always create new state objects instead of mutating existing ones.

```dart
// ❌ Bad: Direct mutation
void increment() {
  state.count++; // Error!
}

// ✅ Good: Create new state
void increment() {
  emit(state.copyWith(count: state.count + 1));
}
```

## Naming Conventions

Follow Dart naming conventions:

```dart
// Classes: PascalCase
class CounterBloc {}
class AuthEvent {}

// Methods and variables: camelCase
void incrementValue() {}
final String userId;

// Constants: SCREAMING_SNAKE_CASE
static const int DEFAULT_VALUE = 0;

// Private members: prefix with underscore
void _handleEvent() {}
final int _internalValue;

// Files: snake_case
counter_bloc.dart
auth_event.dart
```

## One Bloc per Feature

Each feature should have its own Bloc. Avoid creating Blocs for small, unrelated pieces of state.

```dart
// ✅ Good: Feature-based
- AuthenticationBloc (handles all auth-related state)
- CounterBloc (handles counter feature)
- SettingsBloc (handles settings feature)

// ❌ Bad: Too granular
- EmailBloc (handles email only)
- PasswordBloc (handles password only)
- LoginButtonBloc (handles button state only)
```

## Separation of Concerns

Separate events, states, and business logic into different files.

```dart
// counter_event.dart
sealed class CounterEvent {}
class Increment extends CounterEvent {}
class Decrement extends CounterEvent {}

// counter_state.dart
sealed class CounterState {}
class CounterInitial extends CounterState {}
class CounterLoaded extends CounterState {
  final int count;
  CounterLoaded(this.count);
}

// counter_bloc.dart
class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(CounterInitial()) {
    on<Increment>((event, emit) => _onIncrement(emit));
    on<Decrement>((event, emit) => _onDecrement(emit));
  }
  
  void _onIncrement(Emitter<CounterState> emit) {
    if (state is CounterLoaded) {
      emit(CounterLoaded((state as CounterLoaded).count + 1));
    } else {
      emit(CounterLoaded(1));
    }
  }
}
```

## Keep Blocs Focused and Small

Each Bloc should handle a single responsibility.

```dart
// ✅ Good: Focused Bloc
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  // Handles authentication only
}

class UserBloc extends Bloc<UserEvent, UserState> {
  // Handles user data only
}

// ❌ Bad: God Bloc
class AppBloc extends Bloc<AppEvent, AppState> {
  // Handles everything - bad idea!
}
```

## Use context.read() for Event Dispatching

Use `context.read()` to add events to Bloc.

```dart
// ✅ Good: Use context.read()
ElevatedButton(
  onPressed: () => context.read<CounterBloc>().add(Increment()),
  child: Text('Increment'),
)

// ❌ Bad: Build dependencies in build method
ElevatedButton(
  onPressed: () {
    final bloc = BlocProvider.of<CounterBloc>(context);
    bloc.add(Increment());
  },
  child: Text('Increment'),
)
```

## Use BlocBuilder or context.watch() for State

```dart
// ✅ Good: Use BlocBuilder
BlocBuilder<CounterBloc, CounterState>(
  builder: (context, state) {
    if (state is CounterLoaded) {
      return Text('${state.count}');
    }
    return SizedBox.shrink();
  },
)

// ✅ Also Good: Use context.watch()
class CounterView extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final state = context.watch<CounterBloc>().state;
    if (state is CounterLoaded) {
      return Text('${state.count}');
    }
    return SizedBox.shrink();
  }
}
```

## Repository Pattern for Data Access

Never access APIs or databases directly from Blocs. Use Repositories.

```dart
// ✅ Good: Use Repository
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  final AuthRepository _authRepository;
  
  AuthBloc(this._authRepository) : super(AuthInitial()) {
    on<LoginRequested>(_onLoginRequested);
  }
  
  Future<void> _onLoginRequested(
    LoginRequested event,
    Emitter<AuthState> emit,
  ) async {
    final user = await _authRepository.login(event.email, event.password);
    emit(AuthAuthenticated(user));
  }
}

// ❌ Bad: Direct API access
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  final HttpClient _client;
  
  Future<void> _onLoginRequested(
    LoginRequested event,
    Emitter<AuthState> emit,
  ) async {
    final response = await _client.post('/login', data: event.toJson());
    emit(AuthAuthenticated(response));
  }
}
```

## Dependency Injection

Use dependency injection to provide Blocs and Repositories.

```dart
// ✅ Good: Use RepositoryProvider
class App extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return MultiRepositoryProvider(
      providers: [
        RepositoryProvider(create: (_) => AuthRepository()),
        RepositoryProvider(create: (_) => UserRepository()),
      ],
      child: MultiBlocProvider(
        providers: [
          BlocProvider(create: (_) => AuthBloc()),
          BlocProvider(create: (_) => UserBloc()),
        ],
        child: MyApp(),
      ),
    );
  }
}
```

## Proper Bloc Disposal

BlocProvider automatically disposes Blocs when they're no longer needed.

```dart
// ✅ Good: Let BlocProvider handle disposal
BlocProvider(
  create: (context) => CounterBloc(),
  child: CounterPage(),
)

// ❌ Bad: Manual disposal (unless necessary)
class CounterPage extends StatelessWidget {
  final CounterBloc bloc = CounterBloc();
  
  @override
  Widget build(BuildContext context) {
    return BlocProvider.value(
      value: bloc,
      child: CounterView(),
    );
  }
  
  void dispose() {
    bloc.close();
  }
}
```

## Avoid setState Inside Bloc

Blocs manage their own state. Don't use `setState`.

```dart
// ❌ Bad: No setState in Bloc
class CounterBloc extends Bloc<CounterEvent, int> {
  CounterBloc() : super(0) {
    on<Increment>((event, emit) {
      setState(() {}); // Error!
    });
  }
}

// ✅ Good: Use emit
class CounterBloc extends Bloc<CounterEvent, int> {
  CounterBloc() : super(0) {
    on<Increment>((event, emit) => emit(state + 1));
  }
}
```

## Use Sealed Classes for Type Safety

Sealed classes provide compile-time safety.

```dart
// ✅ Good: Sealed classes
sealed class AuthState {}
class AuthInitial extends AuthState {}
class AuthLoading extends AuthState {}
class AuthAuthenticated extends AuthState { final User user; AuthAuthenticated(this.user); }
class AuthError extends AuthState { final String message; AuthError(this.message); }

// Usage with exhaustive switching
final message = switch (state) {
  AuthInitial() => 'Welcome',
  AuthLoading() => 'Loading...',
  AuthAuthenticated(user: var user) => 'Hello, ${user.name}',
  AuthError(message: var message) => 'Error: $message',
};
```

## Document Your Blocs

Add documentation to public APIs.

```dart
/// A Bloc that manages authentication state.
/// 
/// Handles login, logout, and session management.
/// 
/// Example:
/// ```dart
/// final authBloc = AuthBloc(authRepository);
/// authBloc.add(LoginRequested(email: 'test@test.com', password: 'password'));
/// ```
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  /// Repository for authentication operations.
  final AuthRepository _authRepository;
  
  /// Creates an [AuthBloc] with the provided [authRepository].
  AuthBloc(this._authRepository) : super(AuthInitial()) {
    on<LoginRequested>(_onLoginRequested);
    on<LogoutRequested>(_onLogoutRequested);
  }
}
```

## Write Tests Before Implementation

Follow test-driven development (TDD) practices.

```dart
// 1. Write test first
blocTest<CounterBloc, CounterState>(
  'emits [CounterLoaded(1)] when Increment is added',
  build: () => CounterBloc(),
  act: (bloc) => bloc.add(Increment()),
  expect: () => [const CounterLoaded(1)],
);

// 2. Implement Bloc
class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(CounterInitial()) {
    on<Increment>((event, emit) => emit(CounterLoaded(1)));
  }
}

// 3. Run tests
flutter test
```

## Use Equatable for State Comparison

```dart
// ✅ Good: Use Equatable
import 'package:equatable/equatable.dart';

class CounterState extends Equatable {
  const CounterState({this.count = 0});
  
  final int count;
  
  CounterState copyWith({int? count}) {
    return CounterState(count: count ?? this.count);
  }
  
  @override
  List<Object?> get props => [count];
}
```

## Handle Null Safety Properly

```dart
// ✅ Good: Proper null handling
sealed class AuthState {}

class AuthInitial extends AuthState {}

class AuthLoading extends AuthState {}

class AuthAuthenticated extends AuthState {
  final User user;
  AuthAuthenticated(this.user);
}

class AuthError extends AuthState {
  final String? message;
  AuthError(this.message);
}

// Usage
class AuthPage extends StatelessWidget {
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, state) {
        return switch (state) {
          AuthInitial() => LoginButton(),
          AuthLoading() => CircularProgressIndicator(),
          AuthAuthenticated(user: var user) => UserProfile(user: user),
          AuthError(message: var message) => 
              Text(message ?? 'An error occurred'),
        };
      },
    );
  }
}
```

## Best Practices Summary

1. **Always keep states immutable**: Never mutate state directly
2. **Follow naming conventions**: PascalCase for classes, camelCase for methods
3. **One Bloc per feature**: Each feature should have its own Bloc
4. **Separate concerns**: Keep events, states, and logic in separate files
5. **Keep Blocs focused**: Each Bloc should handle a single responsibility
6. **Use context.read() for events**: Don't rebuild when adding events
7. **Use BlocBuilder for state**: Rebuild widgets when state changes
8. **Use Repository pattern**: Never access APIs directly from Blocs
9. **Use dependency injection**: Provide Blocs and Repositories via providers
10. **Let BlocProvider handle disposal**: Automatic lifecycle management
11. **Avoid setState in Bloc**: Use emit to change state
12. **Use sealed classes**: Type-safe state management
13. **Document your code**: Add comments and documentation
14. **Write tests first**: Follow TDD practices
15. **Use Equatable**: Efficient state comparison
16. **Handle null safety**: Proper null handling throughout

---

**Next**: [Chapter 15: Common Pitfalls and How to Avoid Them](chapter_15_common_pitfalls.md)
