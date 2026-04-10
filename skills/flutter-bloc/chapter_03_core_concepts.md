# Chapter 3: Core Bloc Concepts

## Event Handling with on<Event> API

The `on<Event>` API is the recommended way to register event handlers in Blocs. It provides explicit and concurrent event handling.

### Basic Usage

```dart
class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(CounterInitial(0)) {
    on<Increment>((event, emit) {
      emit(state.copyWith(count: state.count + 1));
    });
    on<Decrement>((event, emit) {
      emit(state.copyWith(count: state.count - 1));
    });
  }
}
```

### Handling Multiple Events

```dart
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  AuthBloc(this._repository) : super(AuthInitial()) {
    on<LoginRequested>(_onLoginRequested);
    on<LogoutRequested>(_onLogoutRequested);
    on<RegisterRequested>(_onRegisterRequested);
  }
  
  Future<void> _onLoginRequested(
    LoginRequested event,
    Emitter<AuthState> emit,
  ) async {
    // Login logic
  }
  
  Future<void> _onLogoutRequested(
    LogoutRequested event,
    Emitter<AuthState> emit,
  ) async {
    // Logout logic
  }
  
  Future<void> _onRegisterRequested(
    RegisterRequested event,
    Emitter<AuthState> emit,
  ) async {
    // Register logic
  }
}
```

### Private Event Handlers

Use private methods for event handlers to keep the constructor clean:

```dart
class MyBloc extends Bloc<MyEvent, MyState> {
  MyBloc() : super(MyState.initial()) {
    on<Event1>(_handleEvent1);
    on<Event2>(_handleEvent2);
  }
  
  Future<void> _handleEvent1(
    Event1 event,
    Emitter<MyState> emit,
  ) async {
    // Handle Event1
  }
  
  Future<void> _handleEvent2(
    Event2 event,
    Emitter<MyState> emit,
  ) async {
    // Handle Event2
  }
}
```

## State Immutability

State must always be immutable. Never modify the current state directly; instead, create a new state using `copyWith` or constructors.

### Immutability Example

```dart
class CounterState {
  final int count;
  
  const CounterState(this.count);
  
  CounterState copyWith({int? count}) {
    return CounterState(count ?? this.count);
  }
  
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CounterState && 
          runtimeType == other.runtimeType && 
          count == other.count;
  
  @override
  int get hashCode => count.hashCode;
}
```

### Bad: Direct Mutation

```dart
class CounterBloc extends Bloc<CounterEvent, int> {
  CounterBloc() : super(0) {
    on<Increment>((event, emit) {
      state++; // ❌ Bad: Direct mutation
    });
  }
}
```

### Good: Create New State

```dart
class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(CounterState(0)) {
    on<Increment>((event, emit) {
      emit(state.copyWith(count: state.count + 1)); // ✅ Good
    });
  }
}
```

## Emitter Usage

The `Emitter` is responsible for producing new states. Use it instead of calling `emit` directly on the bloc.

### Basic Emitter Usage

```dart
Future<void> _onLoadData(
  LoadData event,
  Emitter<MyState> emit,
) async {
  emit(MyState.loading());
  try {
    final data = await _repository.fetchData();
    emit(MyState.loaded(data));
  } catch (error) {
    emit(MyState.error(error.toString()));
  }
}
```

### Multiple Emits in One Handler

```dart
Future<void> _onMultiStep(
  MultiStep event,
  Emitter<MyState> emit,
) async {
  emit(MyState.step1());
  await Future.delayed(Duration(seconds: 1));
  
  emit(MyState.step2());
  await Future.delayed(Duration(seconds: 1));
  
  emit(MyState.complete());
}
```

## Bloc Lifecycle

Understanding the Bloc lifecycle helps with initialization, cleanup, and debugging.

### Lifecycle Methods

```dart
class MyBloc extends Bloc<MyEvent, MyState> {
  MyBloc() : super(MyState.initial()) {
    // Register event handlers
    on<MyEvent>((event, emit) => _handleEvent(event, emit));
    
    print('Bloc created');
  }
  
  @override
  void onTransition(Transition<MyEvent, MyState> transition) {
    super.onTransition(transition);
    print('Transition: $transition');
  }
  
  @override
  void onChange(Change<MyState> change) {
    super.onChange(change);
    print('State changed: $change');
  }
  
  @override
  void onError(Object error, StackTrace stackTrace) {
    print('Error: $error');
    super.onError(error, stackTrace);
  }
  
  @override
  Future<void> close() {
    print('Bloc closed');
    return super.close();
  }
}
```

### onCreate

Called when the Bloc is first created.

```dart
@override
void onCreate(BlocBase bloc) {
  super.onCreate(bloc);
  print('Bloc created: ${bloc.runtimeType}');
}
```

### onTransition

Called whenever a state change occurs in the Bloc.

```dart
@override
void onTransition(Transition<MyEvent, MyState> transition) {
  super.onTransition(transition);
  print('Event: ${transition.event}');
  print('Previous: ${transition.currentState}');
  print('Next: ${transition.nextState}');
}
```

### onChange

Called whenever a state change occurs (for Blocs and Cubits).

```dart
@override
void onChange(Change<MyState> change) {
  super.onChange(change);
  print('Changed from: ${change.currentState}');
  print('Changed to: ${change.nextState}');
}
```

### onError

Called whenever an error occurs in the Bloc.

```dart
@override
void onError(Object error, StackTrace stackTrace) {
  super.onError(error, stackTrace);
  print('Error occurred: $error');
  print('Stack trace: $stackTrace');
  
  // Handle error (log to analytics, etc.)
}
```

### onClose

Called when the Bloc is closed.

```dart
@override
Future<void> close() {
  print('Bloc closing...');
  
  // Clean up resources
  _subscription?.cancel();
  
  return super.close();
}
```

## State Modeling Patterns

### Pattern 1: Sealed Class (Type-Safe, Exclusive States)

Use sealed classes when you need type safety and each state has unique properties.

```dart
sealed class MyState {}

class MyStateInitial extends MyState {}

class MyStateLoading extends MyState {}

class MyStateSuccess extends MyState {
  final String data;
  MyStateSuccess(this.data);
}

class MyStateFailure extends MyState {
  final String error;
  MyStateFailure(this.error);
}
```

**Pros:**
- Type-safe - compile-time checks prevent invalid property access
- Explicit - clear separation between states
- Exhaustive - ensures all states are handled
- Each state has its own properties

**Cons:**
- Verbose - more boilerplate code
- May require duplicate code for shared properties

### Pattern 2: Enum + Single Class (Shared Properties)

Use this pattern when states share properties or you need less boilerplate.

```dart
enum Status { initial, loading, success, failure }

class MyState {
  final Status status;
  final String? data;
  final String? error;
  
  const MyState({
    this.status = Status.initial,
    this.data,
    this.error,
  });
  
  MyState copyWith({
    Status? status,
    String? data,
    String? error,
  }) {
    return MyState(
      status: status ?? this.status,
      data: data ?? this.data,
      error: error ?? this.error,
    );
  }
}
```

**Pros:**
- Less boilerplate
- Shared properties are easy to manage
- Simple for basic use cases

**Cons:**
- Less type-safe
- Nullable properties can lead to bugs
- Bloated state objects

## Complete Bloc Example

```dart
// counter_event.dart
sealed class CounterEvent {}
class CounterIncrementPressed extends CounterEvent {}
class CounterDecrementPressed extends CounterEvent {}
class CounterResetPressed extends CounterEvent {}

// counter_state.dart
sealed class CounterState {}
class CounterInitial extends CounterState {}
class CounterLoaded extends CounterState {
  final int count;
  const CounterLoaded(this.count);
  
  CounterLoaded copyWith({int? count}) {
    return CounterLoaded(count ?? this.count);
  }
}

// counter_bloc.dart
class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(CounterInitial()) {
    on<CounterIncrementPressed>((event, emit) {
      if (state is CounterLoaded) {
        emit(CounterLoaded((state as CounterLoaded).count + 1));
      } else {
        emit(const CounterLoaded(1));
      }
    });
    
    on<CounterDecrementPressed>((event, emit) {
      if (state is CounterLoaded) {
        emit(CounterLoaded((state as CounterLoaded).count - 1));
      } else {
        emit(const CounterLoaded(-1));
      }
    });
    
    on<CounterResetPressed>((event, emit) {
      emit(const CounterLoaded(0));
    });
  }
  
  @override
  void onTransition(Transition<CounterEvent, CounterState> transition) {
    super.onTransition(transition);
    print('CounterBloc transition: $transition');
  }
}
```

## Best Practices

1. **Use the on<Event> API**: It's the recommended way to register event handlers
2. **Keep states immutable**: Never modify state directly
3. **Use private handlers**: Keep the constructor clean
4. **Handle errors properly**: Always catch and handle errors in event handlers
5. **Clean up resources**: Override `close()` to clean up subscriptions and resources
6. **Choose the right state pattern**: Use sealed classes for type safety or enum for simplicity
7. **Use copyWith**: Provide a copyWith method for easy state updates
8. **Document your code**: Add comments to complex logic

## Summary

- Use `on<Event>` API to register event handlers
- Always keep states immutable
- Use `Emitter` to emit new states
- Understand the Bloc lifecycle methods
- Choose appropriate state modeling patterns
- Handle errors and clean up resources properly

---

**Next**: [Chapter 4: Flutter Bloc Integration](chapter_04_flutter_integration.md)
