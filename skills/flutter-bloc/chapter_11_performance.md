# Chapter 11: Performance Optimization

## buildWhen in BlocBuilder

Conditional rebuilding to prevent unnecessary widget rebuilds.

```dart
BlocBuilder<CounterBloc, CounterState>(
  buildWhen: (previous, current) {
    return previous.count != current.count;
  },
  builder: (context, state) {
    return Text('${state.count}');
  },
);

// More complex conditions
BlocBuilder<ProductsBloc, ProductsState>(
  buildWhen: (previous, current) {
    return previous.status != current.status || 
           previous.products != current.products;
  },
  builder: (context, state) {
    return ProductsList(products: state.products);
  },
);
```

## listenWhen in BlocListener

Conditional listening to handle side effects only when specific conditions are met.

```dart
BlocListener<AuthBloc, AuthState>(
  listenWhen: (previous, current) {
    return previous.status != current.status;
  },
  listener: (context, state) {
    if (state.status == AuthStatus.authenticated) {
      Navigator.of(context).pushReplacementNamed('/home');
    } else if (state.status == AuthStatus.error) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(state.errorMessage)),
      );
    }
  },
  child: AuthForm(),
);

// Multiple conditions
BlocListener<OrdersBloc, OrdersState>(
  listenWhen: (previous, current) {
    return previous.status == Status.submitting && 
           current.status == Status.success;
  },
  listener: (context, state) {
    Navigator.of(context).pushNamed('/orders/${state.orderId}');
  },
  child: OrderForm(),
);
```

## Event Transformers for Debouncing

Reduce API calls by debouncing user input.

```dart
class SearchBloc extends Bloc<SearchEvent, SearchState> {
  final SearchRepository _repository;
  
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
      emit(SearchState.initial());
      return;
    }
    
    emit(SearchState.loading());
    try {
      final results = await _repository.search(event.query);
      emit(SearchState.loaded(results));
    } catch (error) {
      emit(SearchState.error(error.toString()));
    }
  }
}

EventTransformer<E> debounce<E>(Duration duration) {
  return (events, mapper) {
    return events.debounceTime(duration).flatMap(mapper);
  };
}
```

## Lazy Bloc Creation

Blocs are created lazily by default, which improves startup performance.

```dart
// Lazy creation (default) - Bloc is created when first accessed
BlocProvider(
  create: (context) => CounterBloc(),
  child: CounterView(),
);

// Eager creation - Bloc is created immediately
BlocProvider(
  lazy: false,
  create: (context) => CounterBloc(),
  child: CounterView(),
);
```

## State Objects Reuse

Reuse state objects when possible to reduce memory allocations.

```dart
class LoadingState {
  static const instance = LoadingState._();
  
  const LoadingState._();
}

class SuccessState {
  static final Map<int, SuccessState> _cache = {};
  
  factory SuccessState(int data) {
    return _cache.putIfAbsent(data, () => SuccessState._internal(data));
  }
  
  const SuccessState._internal(this.data);
  
  final int data;
}
```

## Avoiding Unnecessary Rebuilds

```dart
// Bad: Rebuilds entire widget tree
BlocBuilder<CounterBloc, int>(
  builder: (context, state) {
    return Column(
      children: [
        Text('$state'),
        OtherWidget(), // Rebuilds unnecessarily
      ],
    );
  },
);

// Good: Only rebuild specific part
Column(
  children: [
    BlocBuilder<CounterBloc, int>(
      builder: (context, state) => Text('$state'),
    ),
    OtherWidget(), // Doesn't rebuild
  ],
);
```

## Using context.watch() for Fine-Grained Control

```dart
class CounterView extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final counterCubit = context.watch<CounterCubit>();
    
    return Text('${counterCubit.state}');
  }
}
```

## Memory Leak Prevention

```dart
class MyBloc extends Bloc<MyEvent, MyState> {
  StreamSubscription? _subscription;
  
  MyBloc() : super(MyState.initial()) {
    on<StartListening>(_onStartListening);
    on<StopListening>(_onStopListening);
  }
  
  Future<void> _onStartListening(
    StartListening event,
    Emitter<MyState> emit,
  ) async {
    _subscription = _dataRepository.stream.listen((data) {
      add(DataReceived(data));
    });
  }
  
  Future<void> _onStopListening(
    StopListening event,
    Emitter<MyState> emit,
  ) async {
    await _subscription?.cancel();
    _subscription = null;
  }
  
  @override
  Future<void> close() {
    _subscription?.cancel();
    return super.close();
  }
}
```

## Optimizing Large Lists with Bloc

```dart
BlocBuilder<ItemsBloc, ItemsState>(
  buildWhen: (previous, current) {
    final previousVisible = previous.items.take(20).toList();
    final currentVisible = current.items.take(20).toList();
    return !listEquals(previousVisible, currentVisible);
  },
  builder: (context, state) {
    return ListView.builder(
      itemCount: state.items.length,
      itemBuilder: (context, index) {
        return ItemTile(item: state.items[index]);
      },
    );
  },
);
```

## Performance Monitoring

```dart
class PerformanceBlocObserver extends BlocObserver {
  final Map<String, DateTime> _eventTimings = {};
  
  @override
  void onEvent(Bloc bloc, Object? event) {
    super.onEvent(bloc, event);
    _eventTimings['${bloc.runtimeType}-$event'] = DateTime.now();
  }
  
  @override
  void onChange(BlocBase bloc, Change change) {
    super.onChange(bloc, change);
    
    final eventName = '${bloc.runtimeType}-_lastEvent';
    final startTime = _eventTimings[eventName];
    
    if (startTime != null) {
      final duration = DateTime.now().difference(startTime);
      if (duration.inMilliseconds > 100) {
        print('⚠️ Slow event processing: ${bloc.runtimeType} took ${duration.inMilliseconds}ms');
      }
    }
  }
}
```

## Best Practices

1. **Use buildWhen**: Prevent unnecessary rebuilds in BlocBuilder
2. **Use listenWhen**: Handle side effects only when conditions are met
3. **Use event transformers**: Debounce or throttle user input
4. **Use lazy loading**: Create Blocs only when needed
5. **Reuse state objects**: Cache frequently used state objects
6. **Avoid unnecessary rebuilds**: Scope BlocBuilder to specific parts of UI
7. **Use context.watch()**: Fine-grained control over rebuilds
8. **Prevent memory leaks**: Always cancel subscriptions and close Blocs
9. **Optimize large lists**: Only rebuild visible items
10. **Monitor performance**: Use BlocObserver to track slow operations

## Summary

- Use buildWhen/listenWhen for conditional updates
- Use event transformers for debouncing and throttling
- Use lazy Bloc creation for better startup performance
- Reuse state objects to reduce allocations
- Avoid unnecessary rebuilds by scoping BlocBuilder
- Prevent memory leaks by cleaning up resources
- Monitor performance with custom BlocObserver

---

**Next**: [Chapter 12: Testing Strategies](chapter_12_testing.md)
