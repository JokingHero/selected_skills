# Chapter 5: Event Transformers

Event transformers control how concurrent events are processed within a Bloc. They're essential for managing race conditions, debouncing, and throttling.

## Restartable Transformer

Cancels previous event and processes only the latest. Perfect for search, API calls, or autocomplete.

### Example: Search with Restartable

```dart
import 'package:bloc/bloc.dart';
import 'package:bloc_concurrency/bloc_concurrency.dart';

sealed class SearchEvent {}
class SearchQueryChanged extends SearchEvent {
  final String query;
  SearchQueryChanged(this.query);
}

sealed class SearchState {}
class SearchInitial extends SearchState {}
class SearchLoading extends SearchState {}
class SearchLoaded extends SearchState {
  final List<Result> results;
  SearchLoaded(this.results);
}
class SearchError extends SearchState {
  final String message;
  SearchError(this.message);
}

class SearchBloc extends Bloc<SearchEvent, SearchState> {
  final SearchRepository _repository;
  
  SearchBloc(this._repository) : super(SearchInitial()) {
    on<SearchQueryChanged>(
      _onQueryChanged,
      transformer: restartable(),
    );
  }
  
  Future<void> _onQueryChanged(
    SearchQueryChanged event,
    Emitter<SearchState> emit,
  ) async {
    if (event.query.isEmpty) {
      emit(SearchInitial());
      return;
    }
    
    emit(SearchLoading());
    try {
      final results = await _repository.search(event.query);
      emit(SearchLoaded(results));
    } catch (error) {
      emit(SearchError(error.toString()));
    }
  }
}
```

### When to Use Restartable

- Search/autocomplete functionality
- API calls where only the latest result matters
- Real-time filtering
- Data fetching where previous requests become obsolete

## Droppable Transformer

Ignores new events while processing the current one. Great for form submissions to prevent duplicate submissions.

### Example: Form Submission with Droppable

```dart
import 'package:bloc_concurrency/bloc_concurrency.dart';

class FormBloc extends Bloc<FormEvent, FormState> {
  final FormRepository _repository;
  
  FormBloc(this._repository) : super(FormState.initial()) {
    on<SubmitForm>(
      _onSubmitForm,
      transformer: droppable(),
    );
  }
  
  Future<void> _onSubmitForm(
    SubmitForm event,
    Emitter<FormState> emit,
  ) async {
    emit(state.copyWith(isSubmitting: true));
    try {
      await _repository.submit(event.formData);
      emit(state.copyWith(isSubmitting: false, isSuccess: true));
    } catch (error) {
      emit(state.copyWith(isSubmitting: false, error: error.toString()));
    }
  }
}
```

### When to Use Droppable

- Form submissions
- One-time operations
- Critical actions that shouldn't be interrupted
- Preventing duplicate submissions

## Sequential Transformer

Processes events one at a time in order. Ideal for sequential updates that must preserve order.

### Example: Todo List with Sequential

```dart
import 'package:bloc_concurrency/bloc_concurrency.dart';

class TodoBloc extends Bloc<TodoEvent, TodoState> {
  final TodoRepository _repository;
  
  TodoBloc(this._repository) : super(TodoState.initial()) {
    on<AddTodo>(_onAddTodo, transformer: sequential());
    on<UpdateTodo>(_onUpdateTodo, transformer: sequential());
    on<DeleteTodo>(_onDeleteTodo, transformer: sequential());
  }
  
  Future<void> _onAddTodo(
    AddTodo event,
    Emitter<TodoState> emit,
  ) async {
    final todos = [...state.todos, event.todo];
    await _repository.save(todos);
    emit(state.copyWith(todos: todos));
  }
  
  Future<void> _onUpdateTodo(
    UpdateTodo event,
    Emitter<TodoState> emit,
  ) async {
    final todos = state.todos.map((todo) {
      return todo.id == event.todo.id ? event.todo : todo;
    }).toList();
    await _repository.save(todos);
    emit(state.copyWith(todos: todos));
  }
  
  Future<void> _onDeleteTodo(
    DeleteTodo event,
    Emitter<TodoState> emit,
  ) async {
    final todos = state.todos.where((todo) => todo.id != event.id).toList();
    await _repository.save(todos);
    emit(state.copyWith(todos: todos));
  }
}
```

### When to Use Sequential

- Sequential updates that must preserve order
- CRUD operations
- Data synchronization
- Undo/redo operations

## Concurrent Transformer

Processes all events concurrently (default behavior). Suitable for independent operations like logging or analytics.

### Example: Analytics with Concurrent

```dart
import 'package:bloc_concurrency/bloc_concurrency.dart';

class AnalyticsBloc extends Bloc<AnalyticsEvent, AnalyticsState> {
  final AnalyticsService _analytics;
  
  AnalyticsBloc(this._analytics) : super(AnalyticsState.initial()) {
    on<LogEvent>(
      _onLogEvent,
      transformer: concurrent(),
    );
  }
  
  Future<void> _onLogEvent(
    LogEvent event,
    Emitter<AnalyticsState> emit,
  ) async {
    await _analytics.log(event.name, event.parameters);
    // Don't emit new state, just log
  }
}
```

### When to Use Concurrent

- Logging and analytics
- Independent operations
- Non-critical background tasks
- Events that don't affect each other

## Custom Transformers

### Debounce Transformer

Wait for a specified duration after the last event before processing.

```dart
EventTransformer<E> debounce<E>(Duration duration) {
  return (events, mapper) {
    return events.debounceTime(duration).flatMap(mapper);
  };
}

// Usage
class SearchBloc extends Bloc<SearchEvent, SearchState> {
  SearchBloc(this._repository) : super(SearchState.initial()) {
    on<SearchQueryChanged>(
      _onQueryChanged,
      transformer: debounce(Duration(milliseconds: 300)),
    );
  }
  
  Future<void> _onQueryChanged(
    SearchQueryChanged event,
    Emitter<SearchState> emit,
  ) async {
    if (event.query.isEmpty) {
      emit(SearchInitial());
      return;
    }
    
    emit(SearchLoading());
    try {
      final results = await _repository.search(event.query);
      emit(SearchLoaded(results));
    } catch (error) {
      emit(SearchError(error.toString()));
    }
  }
}
```

### Throttle Transformer

Process only one event within a specified time window.

```dart
EventTransformer<E> throttle<E>(Duration duration) {
  return (events, mapper) {
    return events.throttleTime(duration).flatMap(mapper);
  };
}

// Usage
class ButtonBloc extends Bloc<ButtonEvent, ButtonState> {
  ButtonBloc(this._service) : super(ButtonState.initial()) {
    on<ButtonPressed>(
      _onButtonPressed,
      transformer: throttle(Duration(milliseconds: 500)),
    );
  }
  
  Future<void> _onButtonPressed(
    ButtonPressed event,
    Emitter<ButtonState> emit,
  ) async {
    await _service.performAction();
    emit(ButtonState.success());
  }
}
```

## Choosing the Right Transformer

| **Use Case** | **Transformer** | **Example** |
|-------------|----------------|-------------|
| Search/autocomplete | `restartable()` | Cancel previous API calls, only show latest results |
| Form submission | `droppable()` | Prevent duplicate submissions |
| Sequential updates | `sequential()` | Preserve order of operations |
| Independent operations | `concurrent()` | Logging, analytics |
| User input (debounce) | `debounce()` | Wait for user to stop typing |
| Button clicks (throttle) | `throttle()` | Prevent rapid-fire clicks |

## Combining Transformers

You can combine transformers for complex scenarios.

```dart
EventTransformer<E> debounceAndRestartable<E>(Duration duration) {
  return (events, mapper) {
    return events
        .debounceTime(duration)
        .restartable()
        .flatMap(mapper);
  };
}

// Usage
class SearchBloc extends Bloc<SearchEvent, SearchState> {
  SearchBloc(this._repository) : super(SearchState.initial()) {
    on<SearchQueryChanged>(
      _onQueryChanged,
      transformer: debounceAndRestartable(Duration(milliseconds: 300)),
    );
  }
}
```

## Best Practices

1. **Use restartable for search**: Cancel previous requests, only show latest results
2. **Use droppable for forms**: Prevent duplicate submissions
3. **Use sequential for updates**: Preserve order of operations
4. **Use concurrent for logging**: Log events without blocking
5. **Use debounce for user input**: Wait for user to stop typing
6. **Use throttle for buttons**: Prevent rapid-fire clicks
7. **Test transformers**: Verify behavior with concurrent events
8. **Choose wisely**: Select the transformer based on your use case

## Summary

- Event transformers control concurrent event processing
- `restartable`: Cancel previous, process latest
- `droppable`: Ignore new while processing current
- `sequential`: Process one at a time in order
- `concurrent`: Process all concurrently
- Custom transformers for debouncing and throttling
- Choose transformer based on use case

---

**Next**: [Chapter 6: State Management Patterns](chapter_06_state_patterns.md)
