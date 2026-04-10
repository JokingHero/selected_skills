# Chapter 1: Introduction to Bloc Pattern

## What is Bloc?

**Bloc** (Business Logic Component) is a predictable state management library that helps implement the BLoC design pattern. It separates presentation from business logic, making applications more testable, maintainable, and scalable.

## When to Use Bloc vs Cubit

| **Bloc** | **Cubit** |
|----------|-----------|
| Complex event-driven state management | Simple, direct method-based state management |
| Multiple events with complex logic | Single feature with straightforward state updates |
| Need event transformation/concurrency control | No need for event processing |
| Better for large-scale applications | Ideal for small to medium applications |
| More boilerplate | Less boilerplate |

## Benefits of Using Bloc

- **Separation of Concerns**: Clear separation between UI, business logic, and data layers
- **Testability**: Pure Dart classes that are easy to unit test
- **Predictability**: State changes are explicit and traceable
- **Reactive Programming**: UI automatically updates based on state changes
- **Developer Experience**: Excellent tooling, observability, and debugging support

## Core Principles

```
Events → Bloc Logic → State Transitions → UI Updates
```

## Choosing Between Bloc and Cubit

### Use Bloc When:
- You have complex business logic
- Multiple events need to be handled
- You need event transformation or concurrency control
- Your state management is event-driven
- You're building a large-scale application

### Use Cubit When:
- You have simple state management needs
- Direct method calls are sufficient
- No event processing is needed
- You want less boilerplate code
- You're building a small to medium application

### Example: Bloc for Complex State

```dart
// Complex authentication with multiple events
sealed class AuthEvent {}
class LoginRequested extends AuthEvent {
  final String email;
  final String password;
  LoginRequested(this.email, this.password);
}
class LogoutRequested extends AuthEvent {}
class RegisterRequested extends AuthEvent {
  final String email;
  final String password;
  final String name;
  RegisterRequested(this.email, this.password, this.name);
}

class AuthBloc extends Bloc<AuthEvent, AuthState> {
  final AuthRepository _repository;
  
  AuthBloc(this._repository) : super(AuthInitial()) {
    on<LoginRequested>(_onLogin);
    on<LogoutRequested>(_onLogout);
    on<RegisterRequested>(_onRegister);
  }
  
  // ... event handlers
}
```

### Example: Cubit for Simple State

```dart
// Simple counter with direct methods
class CounterCubit extends Cubit<int> {
  CounterCubit() : super(0);
  
  void increment() => emit(state + 1);
  void decrement() => emit(state - 1);
  void reset() => emit(0);
}
```

## Architecture Overview

Bloc follows a clear architectural pattern:

```
┌─────────────────────────────────────────────────────┐
│                   Presentation Layer                │
│            (Flutter Widgets/UI)                   │
└─────────────────────┬───────────────────────────┘
                      │
                      │ Events
                      │
┌─────────────────────▼───────────────────────────┐
│              Business Logic Layer                │
│               (Bloc/Cubit)                      │
└─────────────────────┬───────────────────────────┘
                      │
                      │ Data Operations
                      │
┌─────────────────────▼───────────────────────────┐
│                 Data Layer                      │
│         (Repository/DataProvider)                 │
└─────────────────────────────────────────────────────┘
```

## Key Terminology

- **Event**: Input to a Bloc that triggers a state change
- **State**: Output from a Bloc that represents the current state
- **Transition**: The change from one state to another
- **Emitter**: The function used to emit new states
- **BlocObserver**: Global observer for monitoring Bloc behavior
- **Repository**: Abstraction layer between Bloc and data sources

## Getting Started

### Basic Bloc Example

```dart
// Define events
sealed class CounterEvent {}
class Increment extends CounterEvent {}
class Decrement extends CounterEvent {}

// Define states
sealed class CounterState {}
class CounterInitial extends CounterState {}
class CounterLoaded extends CounterState {
  final int count;
  CounterLoaded(this.count);
}

// Define Bloc
class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(CounterInitial()) {
    on<Increment>((event, emit) {
      if (state is CounterLoaded) {
        emit(CounterLoaded((state as CounterLoaded).count + 1));
      } else {
        emit(CounterLoaded(1));
      }
    });
    
    on<Decrement>((event, emit) {
      if (state is CounterLoaded) {
        emit(CounterLoaded((state as CounterLoaded).count - 1));
      } else {
        emit(CounterLoaded(-1));
      }
    });
  }
}
```

### Basic Cubit Example

```dart
class CounterCubit extends Cubit<int> {
  CounterCubit() : super(0);
  
  void increment() => emit(state + 1);
  void decrement() => emit(state - 1);
  void reset() => emit(0);
}
```

## Summary

- Bloc is a powerful state management library for Flutter
- Use Bloc for complex, event-driven state management
- Use Cubit for simple, method-based state management
- Bloc provides separation of concerns, testability, and predictability
- Core principle: Events → Bloc Logic → State Transitions → UI Updates

---

**Next**: [Chapter 2: Recommended Project Structure](chapter_02_project_structure.md)
