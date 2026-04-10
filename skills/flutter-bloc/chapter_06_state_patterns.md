# Chapter 6: State Management Patterns

## Sealed Class Pattern

Use sealed classes for type-safe, exclusive states with unique properties.

### Pros
- Type-safe - compile-time checks prevent invalid property access
- Explicit - clear separation between states
- Exhaustive - ensures all states are handled
- Each state has its own properties

### Cons
- Verbose - more boilerplate code
- May require duplicate code for shared properties

### Example

```dart
sealed class CounterState {}

class CounterInitial extends CounterState {}

class CounterLoaded extends CounterState {
  final int count;
  const CounterLoaded(this.count);
  
  CounterLoaded copyWith({int? count}) {
    return CounterLoaded(count ?? this.count);
  }
  
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CounterLoaded &&
          runtimeType == other.runtimeType &&
          count == other.count;
  
  @override
  int get hashCode => count.hashCode;
}

// Usage in Bloc
class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(CounterInitial()) {
    on<Increment>((event, emit) {
      if (state is CounterLoaded) {
        emit((state as CounterLoaded).copyWith(count: state.count + 1));
      } else {
        emit(const CounterLoaded(1));
      }
    });
  }
}

// Usage in UI
BlocBuilder<CounterBloc, CounterState>(
  builder: (context, state) {
    return switch (state) {
      CounterInitial() => Text('Press to start'),
      CounterLoaded(count: var count) => Text('$count'),
    };
  },
);
```

## Enum + Single Class Pattern

Use this pattern when states share properties or you need less boilerplate.

### Pros
- Less boilerplate
- Shared properties are easy to manage
- Simple for basic use cases

### Cons
- Less type-safe
- Nullable properties can lead to bugs
- Bloated state objects

### Example

```dart
enum Status { initial, loading, success, failure }

class CounterState {
  const CounterState({
    this.status = Status.initial,
    this.count,
    this.error,
  });
  
  final Status status;
  final int? count;
  final String? error;
  
  CounterState copyWith({
    Status? status,
    int? count,
    String? error,
  }) {
    return CounterState(
      status: status ?? this.status,
      count: count ?? this.count,
      error: error ?? this.error,
    );
  }
  
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CounterState &&
          runtimeType == other.runtimeType &&
          status == other.status &&
          count == other.count &&
          error == other.error;
  
  @override
  int get hashCode => Object.hash(status, count, error);
}

// Usage in Bloc
class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(CounterState()) {
    on<Increment>((event, emit) {
      emit(state.copyWith(
        status: Status.success,
        count: (state.count ?? 0) + 1,
      ));
    });
  }
}

// Usage in UI
BlocBuilder<CounterBloc, CounterState>(
  builder: (context, state) {
    if (state.status == Status.loading) {
      return CircularProgressIndicator();
    }
    if (state.status == Status.success && state.count != null) {
      return Text('${state.count}');
    }
    if (state.status == Status.failure) {
      return Text('Error: ${state.error}');
    }
    return Text('Press to start');
  },
);
```

## Equatable Integration

Use Equatable for efficient state comparison.

### Example

```dart
import 'package:equatable/equatable.dart';

class CounterState extends Equatable {
  const CounterState({
    this.count = 0,
    this.status = Status.initial,
    this.error,
  });
  
  final int count;
  final Status status;
  final String? error;
  
  CounterState copyWith({
    int? count,
    Status? status,
    String? error,
  }) {
    return CounterState(
      count: count ?? this.count,
      status: status ?? this.status,
      error: error ?? this.error,
    );
  }
  
  @override
  List<Object?> get props => [count, status, error];
}
```

## Freezed Integration

Use Freezed for immutability with code generation.

### Setup

```yaml
dependencies:
  freezed_annotation: ^2.4.1

dev_dependencies:
  build_runner: ^2.4.6
  freezed: ^2.4.5
```

### Generate Code

```bash
dart pub run build_runner build --delete-conflicting-outputs
```

### Example

```dart
import 'package:freezed_annotation/freezed_annotation.dart';

part 'counter_state.freezed.dart';

@freezed
class CounterState with _$CounterState {
  const factory CounterState.initial() = _Initial;
  const factory CounterState.loaded(int count) = _Loaded;
  const factory CounterState.error(String message) = _Error;
}

// Usage in Bloc
class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(const CounterState.initial()) {
    on<Increment>((event, emit) {
      state.when(
        initial: () => emit(const CounterState.loaded(1)),
        loaded: (count) => emit(CounterState.loaded(count + 1)),
        error: (message) => emit(const CounterState.loaded(1)),
      );
    });
  }
}

// Usage in UI
BlocBuilder<CounterBloc, CounterState>(
  builder: (context, state) {
    return state.when(
      initial: () => Text('Press to start'),
      loaded: (count) => Text('$count'),
      error: (message) => Text('Error: $message'),
    );
  },
);
```

## Choosing the Right Pattern

| **Pattern** | **When to Use** |
|-------------|----------------|
| Sealed Classes | Complex states with unique properties, need type safety |
| Enum + Single Class | Simple states with shared properties, less boilerplate needed |
| Equatable | Need efficient state comparison, standard class pattern |
| Freezed | Want immutability with code generation, less boilerplate |

## Comparison

### Sealed Classes vs Enum + Single Class

| **Aspect** | **Sealed Classes** | **Enum + Single Class** |
|-------------|---------------------|------------------------|
| Type Safety | High | Low |
| Boilerplate | High | Low |
| Flexibility | Low (exclusive states) | High (shared properties) |
| Compile-time Checks | Yes | No |
| State Properties | Unique per state | Shared |

### Equatable vs Freezed

| **Aspect** | **Equatable** | **Freezed** |
|-------------|----------------|-------------|
| Boilerplate | Medium | Low (with code generation) |
| Type Safety | High | Very High |
| Features | Equality only | Equality, copyWith, when, mapMaybeWhen |
| Setup | Simple | Requires code generation |
| Performance | Good | Good |

## Best Practices

1. **Use sealed classes for type safety**: When you need compile-time guarantees
2. **Use enum pattern for simplicity**: When states share properties
3. **Use Equatable for comparison**: When you need efficient state comparison
4. **Use Freezed for less boilerplate**: When you want code generation
5. **Provide copyWith**: Always provide a copyWith method for easy state updates
5. **Override equality**: Implement `==` and `hashCode` for proper comparison
6. **Make states const**: Use const constructors for immutability
7. **Document your states**: Add comments explaining each state's purpose

## Complete Example: Sealed Classes with Equatable

```dart
// auth_state.dart
import 'package:equatable/equatable.dart';

sealed class AuthState extends Equatable {}

class AuthInitial extends AuthState {
  @override
  List<Object?> get props => [];
}

class AuthLoading extends AuthState {
  @override
  List<Object?> get props => [];
}

class AuthAuthenticated extends AuthState {
  final User user;
  const AuthAuthenticated(this.user);
  
  @override
  List<Object?> get props => [user];
}

class AuthUnauthenticated extends AuthState {
  @override
  List<Object?> get props => [];
}

class AuthError extends AuthState {
  final String message;
  const AuthError(this.message);
  
  @override
  List<Object?> get props => [message];
}

// auth_bloc.dart
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  final AuthRepository _repository;
  
  AuthBloc(this._repository) : super(AuthInitial()) {
    on<LoginRequested>(_onLoginRequested);
    on<LogoutRequested>(_onLogoutRequested);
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
    } on AuthException catch (e) {
      emit(AuthError(e.message));
    } catch (e) {
      emit(AuthError('An unexpected error occurred'));
    }
  }
  
  Future<void> _onLogoutRequested(
    LogoutRequested event,
    Emitter<AuthState> emit,
  ) async {
    await _repository.logout();
    emit(AuthUnauthenticated());
  }
}
```

## Summary

- Sealed classes: Type-safe, exclusive states with unique properties
- Enum + Single class: Less boilerplate, shared properties
- Equatable: Efficient state comparison
- Freezed: Code generation for immutability
- Choose pattern based on your needs
- Always keep states immutable

---

**Next**: [Chapter 7: Platform-Specific Code](chapter_07_platform_specific.md)
