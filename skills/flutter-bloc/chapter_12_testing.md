# Chapter 12: Testing Strategies

## Unit Testing with blocTest

`blocTest` provides a declarative API for testing Bloc state changes.

```dart
import 'package:bloc_test/bloc_test.dart';
import 'package:test/test.dart';

void main() {
  group('CounterBloc', () {
    blocTest<CounterBloc, CounterState>(
      'emits [CounterLoaded(1)] when Increment is added',
      build: () => CounterBloc(),
      act: (bloc) => bloc.add(Increment()),
      expect: () => [const CounterLoaded(1)],
    );
    
    blocTest<CounterBloc, CounterState>(
      'emits [CounterLoaded(1, 2, 3)] when Increment is added 3 times',
      build: () => CounterBloc(),
      act: (bloc) => bloc
        ..add(Increment())
        ..add(Increment())
        ..add(Increment()),
      expect: () => [
        const CounterLoaded(1),
        const CounterLoaded(2),
        const CounterLoaded(3),
      ],
    );
  });
}
```

## Mock Dependencies with mocktail

```dart
import 'package:mocktail/mocktail.dart';

class MockAuthRepository extends Mock implements AuthRepository {}

void main() {
  late AuthBloc authBloc;
  late MockAuthRepository mockAuthRepository;
  
  setUp(() {
    mockAuthRepository = MockAuthRepository();
    authBloc = AuthBloc(mockAuthRepository);
  });
  
  tearDown(() {
    authBloc.close();
  });
  
  blocTest<AuthBloc, AuthState>(
    'emits [AuthLoading, AuthAuthenticated] when login succeeds',
    setUp: () {
      when(() => mockAuthRepository.login(
        email: any(named: 'email'),
        password: any(named: 'password'),
      )).thenAnswer((_) async => User(id: '1', email: 'test@test.com'));
    },
    build: () => AuthBloc(mockAuthRepository),
    act: (bloc) => bloc.add(LoginRequested(
      email: 'test@test.com',
      password: 'password',
    )),
    expect: () => [
      AuthLoading(),
      AuthAuthenticated(User(id: '1', email: 'test@test.com')),
    ],
    verify: (_) {
      verify(() => mockAuthRepository.login(
        email: 'test@test.com',
        password: 'password',
      )).called(1);
    },
  );
}
```

## Testing Async Operations with wait

```dart
blocTest<SearchBloc, SearchState>(
  'waits for async search to complete',
  build: () => SearchBloc(mockSearchRepository),
  setUp: () {
    when(() => mockSearchRepository.search(any()))
        .thenAnswer((_) async => [Result('Item 1')]);
  },
  act: (bloc) => bloc.add(SearchQueryChanged('query')),
  wait: Duration(milliseconds: 500),
  expect: () => [
    SearchState.loading(),
    SearchState.loaded([Result('Item 1')]),
  ],
);
```

## Widget Testing with BlocProvider.value

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

void main() {
  testWidgets('Counter displays current count', (tester) async {
    final counterBloc = CounterBloc();
    
    await tester.pumpWidget(
      MaterialApp(
        home: BlocProvider.value(
          value: counterBloc,
          child: CounterPage(),
        ),
      ),
    );
    
    expect(find.text('0'), findsOneWidget);
    
    counterBloc.add(Increment());
    await tester.pump();
    
    expect(find.text('1'), findsOneWidget);
    
    await counterBloc.close();
  });
}
```

## Testing Error States

```dart
blocTest<AuthBloc, AuthState>(
  'emits [AuthLoading, AuthError] when login fails',
  setUp: () {
    when(() => mockAuthRepository.login(
      email: any(named: 'email'),
      password: any(named: 'password'),
    )).thenThrow(AuthException('Invalid credentials'));
  },
  build: () => AuthBloc(mockAuthRepository),
  act: (bloc) => bloc.add(LoginRequested(
    email: 'invalid@test.com',
    password: 'wrong',
  )),
  expect: () => [
    AuthLoading(),
    AuthError('Invalid credentials'),
  ],
);
```

## Testing with seed

```dart
blocTest<CounterBloc, CounterState>(
  'emits [CounterLoaded(11)] when Increment is called with seed value 10',
  build: () => CounterBloc(),
  seed: () => const CounterLoaded(10),
  act: (bloc) => bloc.add(Increment()),
  expect: () => [const CounterLoaded(11)],
);
```

## Testing Event Transformers

```dart
blocTest<SearchBloc, SearchState>(
  'restartable transformer cancels previous search',
  build: () => SearchBloc(mockSearchRepository),
  setUp: () {
    when(() => mockSearchRepository.search('query1'))
        .thenAnswer((_) async {
          await Future.delayed(Duration(seconds: 1));
          return [Result('Result 1')];
        });
    when(() => mockSearchRepository.search('query2'))
        .thenAnswer((_) async => [Result('Result 2')]);
  },
  act: (bloc) async {
    bloc.add(SearchQueryChanged('query1'));
    await Future.delayed(Duration(milliseconds: 100));
    bloc.add(SearchQueryChanged('query2'));
  },
  wait: Duration(seconds: 1),
  expect: () => [
    SearchState.loading(),
    SearchState.loaded([Result('Result 2')]),
  ],
  verify: (_) {
    verify(() => mockSearchRepository.search('query1')).called(1);
    verify(() => mockSearchRepository.search('query2')).called(1);
  },
);
```

## Test Organization

```dart
void main() {
  group('CounterBloc', () {
    group('initial state', () {
      test('should be CounterInitial', () {
        expect(CounterBloc().state, CounterInitial());
      });
    });
    
    group('Increment event', () {
      blocTest<CounterBloc, CounterState>(
        'emits [CounterLoaded(1)]',
        build: () => CounterBloc(),
        act: (bloc) => bloc.add(Increment()),
        expect: () => [const CounterLoaded(1)],
      );
    });
    
    group('Decrement event', () {
      blocTest<CounterBloc, CounterState>(
        'emits [CounterLoaded(-1)]',
        build: () => CounterBloc(),
        act: (bloc) => bloc.add(Decrement()),
        expect: () => [const CounterLoaded(-1)],
      );
    });
  });
}
```

## Testing HydratedBloc

```dart
void main() {
  test('persists and restores state', () {
    final storage = MockStorage();
    
    when(() => storage.read(any())).thenReturn(null);
    
    final cubit = CounterCubit(storage);
    expect(cubit.state, 0);
    
    cubit.increment();
    expect(cubit.state, 1);
    
    verify(() => storage.write('CounterCubit', {'value': 1})).called(1);
  });
}
```

## Integration Testing

```dart
void main() {
  testWidgets('full login flow', (tester) async {
    final authBloc = AuthBloc(MockAuthRepository());
    
    await tester.pumpWidget(
      MaterialApp(
        home: BlocProvider.value(
          value: authBloc,
          child: LoginPage(),
        ),
      ),
    );
    
    await tester.enterText(find.byKey(Key('email')), 'test@test.com');
    await tester.enterText(find.byKey(Key('password')), 'password');
    await tester.tap(find.byKey(Key('loginButton')));
    await tester.pump();
    
    expect(find.text('Welcome, test@test.com'), findsOneWidget);
    
    await authBloc.close();
  });
}
```

## Best Practices

1. **Use blocTest for Blocs**: Declarative API for testing state changes
2. **Mock dependencies**: Use mocktail to mock repositories and services
3. **Test initial state**: Verify the initial state is correct
4. **Test event handling**: Test all events and their expected states
5. **Test error scenarios**: Test error handling and error states
6. **Use wait for async operations**: Wait for async operations to complete
7. **Test event transformers**: Verify transformer behavior with concurrent events
8. **Organize tests**: Group tests logically with group()
9. **Use seed for state**: Test with specific initial states
10. **Test UI integration**: Write widget tests with BlocProvider.value

## Summary

- Use blocTest for declarative Bloc testing
- Mock dependencies with mocktail
- Test initial state, event handling, and errors
- Use wait for async operations
- Test event transformers
- Organize tests with groups
- Write widget tests with BlocProvider.value
- Test integration scenarios end-to-end

---

**Next**: [Chapter 13: Code Generation Tools](chapter_13_code_generation.md)
