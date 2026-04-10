# Chapter 15: Common Pitfalls and How to Avoid Them

## 1. Not Closing Blocs Properly

**Problem:** Forgetting to close Blocs when using them without BlocProvider leads to memory leaks.

**Solution:** Always use BlocProvider or ensure proper disposal.

```dart
// ❌ Bad: Memory leak
class MyWidget extends StatefulWidget {
  final CounterBloc bloc = CounterBloc();
  
  @override
  Widget build(BuildContext context) {
    return Text('${bloc.state}');
  }
}

// ✅ Good: Use BlocProvider
class MyWidget extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (_) => CounterBloc(),
      child: BlocBuilder<CounterBloc, int>(
        builder: (context, state) => Text('$state'),
      ),
    );
  }
}

// ✅ Alternative: Manual disposal
class MyWidget extends StatefulWidget {
  @override
  _MyWidgetState createState() => _MyWidgetState();
}

class _MyWidgetState extends State<MyWidget> {
  late CounterBloc bloc;
  
  @override
  void initState() {
    super.initState();
    bloc = CounterBloc();
  }
  
  @override
  void dispose() {
    bloc.close();
    super.dispose();
  }
  
  @override
  Widget build(BuildContext context) {
    return Text('${bloc.state}');
  }
}
```

## 2. Direct State Mutation

**Problem:** Modifying state directly violates immutability and causes unexpected behavior.

**Solution:** Always create new state objects using copyWith or constructors.

```dart
// ❌ Bad: Direct mutation
class CounterState {
  int count;
  
  CounterState(this.count);
}

class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(CounterState(0)) {
    on<Increment>((event, emit) {
      state.count++; // Error!
    });
  }
}

// ✅ Good: Create new state
class CounterState {
  final int count;
  const CounterState(this.count);
  
  CounterState copyWith({int? count}) {
    return CounterState(count ?? this.count);
  }
}

class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(const CounterState(0)) {
    on<Increment>((event, emit) {
      emit(state.copyWith(count: state.count + 1));
    });
  }
}
```

## 3. Overusing Bloc for Simple State

**Problem:** Using Bloc for simple state leads to unnecessary boilerplate.

**Solution:** Use Cubit for simple state, Bloc for complex event-driven state.

```dart
// ❌ Bad: Bloc for simple counter
class CounterEvent {}
class Increment extends CounterEvent {}
class Decrement extends CounterEvent {}

class CounterBloc extends Bloc<CounterEvent, int> {
  CounterBloc() : super(0) {
    on<Increment>((event, emit) => emit(state + 1));
    on<Decrement>((event, emit) => emit(state - 1));
  }
}

// ✅ Good: Cubit for simple counter
class CounterCubit extends Cubit<int> {
  CounterCubit() : super(0);
  
  void increment() => emit(state + 1);
  void decrement() => emit(state - 1);
}
```

## 4. Not Using Event Transformers

**Problem:** Race conditions and unnecessary API calls when handling concurrent events.

**Solution:** Use appropriate event transformers (restartable, droppable, sequential).

```dart
// ❌ Bad: No transformer - race conditions
class SearchBloc extends Bloc<SearchEvent, SearchState> {
  SearchBloc(this._repository) : super(SearchState.initial()) {
    on<SearchQueryChanged>(_onQueryChanged);
  }
  
  Future<void> _onQueryChanged(
    SearchQueryChanged event,
    Emitter<SearchState> emit,
  ) async {
    emit(SearchState.loading());
    final results = await _repository.search(event.query);
    emit(SearchState.loaded(results));
  }
}

// ✅ Good: Use restartable transformer
import 'package:bloc_concurrency/bloc_concurrency.dart';

class SearchBloc extends Bloc<SearchEvent, SearchState> {
  SearchBloc(this._repository) : super(SearchState.initial()) {
    on<SearchQueryChanged>(
      _onQueryChanged,
      transformer: restartable(),
    );
  }
  
  Future<void> _onQueryChanged(
    SearchQueryChanged event,
    Emitter<SearchState> emit,
  ) async {
    emit(SearchState.loading());
    final results = await _repository.search(event.query);
    emit(SearchState.loaded(results));
  }
}
```

## 5. Improper Error Handling

**Problem:** Not handling errors properly leads to silent failures and poor user experience.

**Solution:** Always handle errors in Blocs and provide user-friendly messages.

```dart
// ❌ Bad: No error handling
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  AuthBloc(this._repository) : super(AuthInitial()) {
    on<LoginRequested>(_onLoginRequested);
  }
  
  Future<void> _onLoginRequested(
    LoginRequested event,
    Emitter<AuthState> emit,
  ) async {
    emit(AuthLoading());
    final user = await _repository.login(event.email, event.password);
    emit(AuthAuthenticated(user));
  }
}

// ✅ Good: Proper error handling
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  AuthBloc(this._repository) : super(AuthInitial()) {
    on<LoginRequested>(_onLoginRequested);
  }
  
  Future<void> _onLoginRequested(
    LoginRequested event,
    Emitter<AuthState> emit,
  ) async {
    emit(AuthLoading());
    try {
      final user = await _repository.login(event.email, event.password);
      emit(AuthAuthenticated(user));
    } on NetworkException catch (e) {
      emit(AuthError('Network error. Please check your connection.'));
    } on AuthException catch (e) {
      emit(AuthError(e.message));
    } catch (e) {
      emit(AuthError('An unexpected error occurred.'));
    }
  }
}
```

## 6. Forgetting buildWhen/listenWhen

**Problem:** Unnecessary rebuilds and side effects impact performance.

**Solution:** Use buildWhen and listenWhen to optimize.

```dart
// ❌ Bad: Rebuilds on every state change
BlocBuilder<CounterBloc, CounterState>(
  builder: (context, state) {
    return Column(
      children: [
        Text('${state.count}'),
        OtherWidget(), // Rebuilds unnecessarily
      ],
    );
  },
)

// ✅ Good: Conditional rebuilds
BlocBuilder<CounterBloc, CounterState>(
  buildWhen: (previous, current) => previous.count != current.count,
  builder: (context, state) {
    return Text('${state.count}');
  },
)
```

## 7. Blocking Event Handlers with Long-Running Operations

**Problem:** Synchronous operations in event handlers block the event stream.

**Solution:** Use async/await properly and don't block the event handler.

```dart
// ❌ Bad: Blocking operation
class DataBloc extends Bloc<DataEvent, DataState> {
  DataBloc(this._repository) : super(DataState.initial()) {
    on<LoadData>((event, emit) {
      final data = _repository.loadData(); // Blocking!
      emit(DataState.loaded(data));
    });
  }
}

// ✅ Good: Async operation
class DataBloc extends Bloc<DataEvent, DataState> {
  DataBloc(this._repository) : super(DataState.initial()) {
    on<LoadData>((event, emit) async {
      final data = await _repository.loadData(); // Non-blocking
      emit(DataState.loaded(data));
    });
  }
}
```

## 8. Circular Dependencies

**Problem:** Blocs depending on each other creates circular dependencies.

**Solution:** Use a mediator pattern or event forwarding.

```dart
// ❌ Bad: Circular dependency
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  final UserBloc _userBloc; // Dependency
}

class UserBloc extends Bloc<UserEvent, UserState> {
  final AuthBloc _authBloc; // Dependency back
}

// ✅ Good: Use event forwarding or mediator
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  final EventBus _eventBus;
  
  Future<void> _onLoginRequested(
    LoginRequested event,
    Emitter<AuthState> emit,
  ) async {
    final user = await _authRepository.login(event.email, event.password);
    emit(AuthAuthenticated(user));
    _eventBus.fire(UserLoggedIn(user));
  }
}
```

## 9. Not Handling Null Safety Properly

**Problem:** Not properly handling nullable values leads to runtime errors.

**Solution:** Use sealed classes or proper null handling.

```dart
// ❌ Bad: Unsafe null handling
class AuthState {
  final User? user;
  final String? error;
  
  const AuthState({this.user, this.error});
}

class AuthPage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, state) {
        if (state.user != null) {
          return UserProfile(user: state.user!); // Unsafe!
        }
        return Text(state.error ?? 'No error');
      },
    );
  }
}

// ✅ Good: Sealed classes for type safety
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

class AuthPage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, state) {
        return switch (state) {
          AuthInitial() => LoginButton(),
          AuthLoading() => CircularProgressIndicator(),
          AuthAuthenticated(user: var user) => UserProfile(user: user),
          AuthError(message: var message) => ErrorDisplay(message: message),
        };
      },
    );
  }
}
```

## 10. Over-Engineering Simple Features

**Problem:** Creating complex Bloc structures for simple features.

**Solution:** Keep it simple. Use appropriate tools for the task.

```dart
// ❌ Bad: Over-engineered counter
sealed class CounterEvent {}
class CounterIncrementRequested extends CounterEvent {}
class CounterDecrementRequested extends CounterEvent {}
class CounterResetRequested extends CounterEvent {}

sealed class CounterState {}
class CounterInitial extends CounterState {}
class CounterLoaded extends CounterState {
  final int count;
  CounterLoaded(this.count);
}
class CounterError extends CounterState {
  final String error;
  CounterError(this.error);
}

class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(CounterInitial()) {
    on<CounterIncrementRequested>(_onIncrement);
    on<CounterDecrementRequested>(_onDecrement);
    on<CounterResetRequested>(_onReset);
  }
  
  // ... implementation
}

// ✅ Good: Simple Cubit
class CounterCubit extends Cubit<int> {
  CounterCubit() : super(0);
  
  void increment() => emit(state + 1);
  void decrement() => emit(state - 1);
  void reset() => emit(0);
}
```

## 11. Memory Leaks from Unclosed Streams

**Problem:** Not closing subscriptions leads to memory leaks.

**Solution:** Always cancel subscriptions in onClose.

```dart
// ❌ Bad: Memory leak
class MyBloc extends Bloc<MyEvent, MyState> {
  MyBloc() : super(MyState.initial()) {
    on<StartListening>((event, emit) {
      _repository.stream.listen((data) {
        emit(MyState.loaded(data));
      });
    });
  }
}

// ✅ Good: Proper cleanup
class MyBloc extends Bloc<MyEvent, MyState> {
  StreamSubscription? _subscription;
  
  MyBloc() : super(MyState.initial()) {
    on<StartListening>((event, emit) {
      _subscription = _repository.stream.listen((data) {
        emit(MyState.loaded(data));
      });
    });
    
    on<StopListening>((event, emit) {
      _subscription?.cancel();
      _subscription = null;
    });
  }
  
  @override
  Future<void> close() {
    _subscription?.cancel();
    return super.close();
  }
}
```

## 12. Incorrect Repository Usage

**Problem:** Not using repositories properly leads to tight coupling.

**Solution:** Always use repositories to abstract data access.

```dart
// ❌ Bad: Direct API access in Bloc
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  final HttpClient _client;
  
  AuthBloc(this._client) : super(AuthInitial()) {
    on<LoginRequested>((event, emit) async {
      final response = await _client.post('/login', data: event.toJson());
      emit(AuthAuthenticated(response));
    });
  }
}

// ✅ Good: Use Repository
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  final AuthRepository _repository;
  
  AuthBloc(this._repository) : super(AuthInitial()) {
    on<LoginRequested>((event, emit) async {
      final user = await _repository.login(event.email, event.password);
      emit(AuthAuthenticated(user));
    });
  }
}
```

## Summary of Pitfalls

1. **Not closing Blocs** → Use BlocProvider or manual disposal
2. **Direct state mutation** → Always create new state objects
3. **Overusing Bloc** → Use Cubit for simple state
4. **Not using event transformers** → Use restartable/droppable/sequential
5. **Improper error handling** → Always catch and handle errors
6. **Forgetting buildWhen/listenWhen** → Use conditional updates
7. **Blocking event handlers** → Use async/await properly
8. **Circular dependencies** → Use mediator or event forwarding
9. **Not handling null safety** → Use sealed classes or proper null handling
10. **Over-engineering** → Keep it simple
11. **Memory leaks** → Cancel subscriptions and close Blocs
12. **Incorrect repository usage** → Always use repositories

---

**Next**: [Chapter 16: Dependencies](chapter_16_dependencies.md)
