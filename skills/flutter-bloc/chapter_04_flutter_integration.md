# Chapter 4: Flutter Bloc Integration

## BlocProvider - Dependency Injection

`BlocProvider` is used to inject a Bloc or Cubit into the widget tree and manage its lifecycle.

### Basic Usage

```dart
class CounterPage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (context) => CounterCubit(),
      child: CounterView(),
    );
  }
}
```

### Provide Existing Instance

Use `BlocProvider.value` when you have an existing Bloc instance and don't want automatic disposal.

```dart
class CounterPageWithExisting extends StatelessWidget {
  final CounterCubit counterCubit;
  
  CounterPageWithExisting({required this.counterCubit});
  
  @override
  Widget build(BuildContext context) {
    return BlocProvider.value(
      value: counterCubit,
      child: CounterView(),
    );
  }
}
```

### Lazy Loading

By default, Blocs are created lazily when first accessed.

```dart
BlocProvider(
  create: (context) => CounterCubit(),
  child: ChildA(),
);
```

### Eager Loading

Create the Bloc immediately when the widget is built.

```dart
BlocProvider(
  lazy: false,
  create: (context) => CounterCubit(),
  child: ChildA(),
);
```

## BlocBuilder - Reactive UI Updates

`BlocBuilder` rebuilds widgets in response to state changes.

### Basic Usage

```dart
BlocBuilder<CounterCubit, int>(
  builder: (context, state) {
    return Text(
      '$state',
      style: TextStyle(fontSize: 48),
    );
  },
);
```

### Conditional Rebuilding for Performance

Use `buildWhen` to prevent unnecessary rebuilds.

```dart
BlocBuilder<CounterCubit, int>(
  buildWhen: (previous, current) => previous != current,
  builder: (context, state) {
    return Text('$state');
  },
);
```

### Build Only for Specific State Type

```dart
BlocBuilder<AuthBloc, AuthState>(
  buildWhen: (previous, current) => current is AuthAuthenticated,
  builder: (context, state) {
    if (state is AuthAuthenticated) {
      return UserProfile(user: state.user);
    }
    return SizedBox.shrink();
  },
);
```

### Complex Conditions

```dart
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

## BlocListener - Side Effects

`BlocListener` handles side effects like navigation, showing snackbars, or making API calls.

### Basic Usage

```dart
BlocListener<AuthBloc, AuthState>(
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
```

### Conditional Listening

Use `listenWhen` to handle side effects only when specific conditions are met.

```dart
BlocListener<AuthBloc, AuthState>(
  listenWhen: (previous, current) => previous.status != current.status,
  listener: (context, state) {
    // Handle side effects only when status changes
  },
  child: AuthForm(),
);
```

### Multiple Conditions

```dart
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

## BlocConsumer - Combined Builder/Listener

`BlocConsumer` combines both BlocBuilder and BlocListener in a single widget.

### Basic Usage

```dart
BlocConsumer<AuthBloc, AuthState>(
  listenWhen: (previous, current) => previous.status != current.status,
  listener: (context, state) {
    if (state.status == AuthStatus.authenticated) {
      Navigator.of(context).pushReplacementNamed('/home');
    } else if (state.status == AuthStatus.error) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(state.errorMessage)),
      );
    }
  },
  buildWhen: (previous, current) => previous.user != current.user,
  builder: (context, state) {
    if (state.status == AuthStatus.loading) {
      return Center(child: CircularProgressIndicator());
    }
    return UserProfile(user: state.user);
  },
);
```

## MultiBlocProvider - Multiple Blocs

```dart
class App extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return MultiBlocProvider(
      providers: [
        BlocProvider(create: (_) => AuthenticationBloc()),
        BlocProvider(create: (_) => ThemeBloc()),
        BlocProvider(create: (_) => UserBloc()),
      ],
      child: MaterialApp(home: HomePage()),
    );
  }
}
```

## RepositoryProvider - Data Layer Injection

### Provide a Repository

```dart
RepositoryProvider(
  create: (context) => AuthRepository(),
  child: AuthPage(),
);
```

### Access Repository in Bloc

```dart
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  final AuthRepository _authRepository;
  
  AuthBloc(this._authRepository) : super(AuthInitial()) {
    on<LoginRequested>(_onLoginRequested);
  }
}
```

### Provide with Dispose Callback

```dart
RepositoryProvider(
  create: (context) => DatabaseService(),
  dispose: (service) => service.close(),
  child: HomePage(),
);
```

### Access Repository in Widget

```dart
final repository = context.read<AuthRepository>();
```

## MultiRepositoryProvider

```dart
MultiRepositoryProvider(
  providers: [
    RepositoryProvider(create: (_) => AuthRepository()),
    RepositoryProvider(create: (_) => UserRepository()),
    RepositoryProvider(create: (_) => SettingsRepository()),
  ],
  child: MyApp(),
);
```

## context.read() vs context.watch()

### context.read()

Use `context.read()` to add events to a Bloc. It doesn't rebuild the widget.

```dart
ElevatedButton(
  onPressed: () => context.read<CounterBloc>().add(Increment()),
  child: Text('Increment'),
)
```

### context.watch()

Use `context.watch()` to watch a Bloc's state and rebuild when it changes.

```dart
class CounterView extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final state = context.watch<CounterBloc>().state;
    return Text('$state');
  }
}
```

## Best Practices

1. **Use BlocProvider for lifecycle management**: Let BlocProvider handle Bloc creation and disposal
2. **Use BlocBuilder for reactive UI**: Rebuild widgets when state changes
3. **Use BlocListener for side effects**: Handle navigation, snackbars, and other side effects
4. **Use buildWhen for performance**: Prevent unnecessary rebuilds
5. **Use BlocConsumer when needed**: Combine builder and listener in one widget
6. **Use MultiBlocProvider for multiple Blocs**: Simplify providing multiple Blocs
7. **Use RepositoryProvider for data layer**: Abstract data access from Blocs
8. **Use context.read() for events**: Don't rebuild when adding events
9. **Use context.watch() for state**: Rebuild when state changes

## Complete Example

```dart
class CounterPage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (context) => CounterBloc(),
      child: Scaffold(
        appBar: AppBar(title: Text('Counter')),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              BlocBuilder<CounterBloc, CounterState>(
                builder: (context, state) {
                  if (state is CounterLoaded) {
                    return Text(
                      '${state.count}',
                      style: Theme.of(context).textTheme.displayLarge,
                    );
                  }
                  return Text('Press to start');
                },
              ),
              SizedBox(height: 20),
              BlocListener<CounterBloc, CounterState>(
                listener: (context, state) {
                  if (state is CounterLoaded && state.count == 10) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('You reached 10!')),
                    );
                  }
                },
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    FloatingActionButton(
                      onPressed: () => context.read<CounterBloc>()
                          .add(CounterDecrementPressed()),
                      child: Icon(Icons.remove),
                    ),
                    SizedBox(width: 20),
                    FloatingActionButton(
                      onPressed: () => context.read<CounterBloc>()
                          .add(CounterIncrementPressed()),
                      child: Icon(Icons.add),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
```

## Summary

- `BlocProvider`: Inject Blocs and manage their lifecycle
- `BlocBuilder`: Rebuild widgets when state changes
- `BlocListener`: Handle side effects
- `BlocConsumer`: Combine builder and listener
- `MultiBlocProvider`: Provide multiple Blocs
- `RepositoryProvider`: Inject repositories
- `context.read()`: Add events without rebuild
- `context.watch()`: Watch state and rebuild

---

**Next**: [Chapter 5: Event Transformers](chapter_05_event_transformers.md)
