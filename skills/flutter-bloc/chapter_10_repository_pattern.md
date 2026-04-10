# Chapter 10: Repository Pattern and Data Layer

## Repository Pattern Overview

The Repository pattern abstracts the data layer, providing a clean interface between business logic (Bloc) and data sources (API, database, etc.).

```dart
import 'dart:async';

abstract class Repository<T> {
  Future<T> add(T data);
  Future<T?> getById(String id);
  Future<List<T>> getAll();
  Future<T> update(T data);
  Future<void> delete(String id);
}
```

## Data Provider Pattern

Data Providers handle raw data access from specific sources (REST API, SQLite, Firebase, etc.).

```dart
abstract class DataProvider<T> {
  Future<T> create(T data);
  Future<T?> read(String id);
  Future<List<T>> readAll();
  Future<T> update(T data);
  Future<void> delete(String id);
}

class ApiDataProvider<T> implements DataProvider<T> {
  final HttpClient _client;
  final String endpoint;
  final T Function(dynamic) fromJson;
  
  ApiDataProvider({
    required HttpClient client,
    required this.endpoint,
    required this.fromJson,
  }) : _client = client;
  
  @override
  Future<T> create(T data) async {
    final response = await _client.post(
      endpoint,
      data: data,
    );
    return fromJson(response);
  }
  
  @override
  Future<T?> read(String id) async {
    final response = await _client.get('$endpoint/$id');
    return response != null ? fromJson(response) : null;
  }
  
  @override
  Future<List<T>> readAll() async {
    final response = await _client.get(endpoint);
    return (response as List).map((item) => fromJson(item)).toList();
  }
  
  @override
  Future<T> update(T data) async {
    final response = await _client.put(
      endpoint,
      data: data,
    );
    return fromJson(response);
  }
  
  @override
  Future<void> delete(String id) async {
    await _client.delete('$endpoint/$id');
  }
}
```

## Repository Implementation

```dart
class UserRepository implements Repository<User> {
  final ApiDataProvider<User> _dataProvider;
  
  UserRepository({
    required ApiDataProvider<User> dataProvider,
  }) : _dataProvider = dataProvider;
  
  @override
  Future<User> add(User user) async {
    if (user.email.isEmpty || !user.email.contains('@')) {
      throw ValidationException('Invalid email address');
    }
    
    final userToSave = user.copyWith(
      createdAt: DateTime.now(),
      updatedAt: DateTime.now(),
    );
    
    return await _dataProvider.create(userToSave);
  }
  
  @override
  Future<User?> getById(String id) async {
    return await _dataProvider.read(id);
  }
  
  @override
  Future<List<User>> getAll() async {
    return await _dataProvider.readAll();
  }
  
  @override
  Future<User> update(User user) async {
    final userToUpdate = user.copyWith(
      updatedAt: DateTime.now(),
    );
    
    return await _dataProvider.update(userToUpdate);
  }
  
  @override
  Future<void> delete(String id) async {
    await _dataProvider.delete(id);
  }
  
  Future<User?> getByEmail(String email) async {
    final users = await getAll();
    try {
      return users.firstWhere((user) => user.email == email);
    } catch (e) {
      return null;
    }
  }
  
  Future<List<User>> search(String query) async {
    final users = await getAll();
    return users
        .where((user) =>
            user.name.toLowerCase().contains(query.toLowerCase()) ||
            user.email.toLowerCase().contains(query.toLowerCase()))
        .toList();
  }
}
```

## RepositoryProvider - Dependency Injection

```dart
class App extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return RepositoryProvider(
      create: (context) => AuthRepository(
        apiClient: context.read<ApiClient>(),
        storage: context.read<SecureStorage>(),
      ),
      child: BlocProvider(
        create: (context) => AuthBloc(
          authRepository: context.read<AuthRepository>(),
        ),
        child: MyApp(),
      ),
    );
  }
}

// MultiRepositoryProvider for multiple repositories
class App extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return MultiRepositoryProvider(
      providers: [
        RepositoryProvider(create: (_) => AuthRepository()),
        RepositoryProvider(create: (_) => UserRepository()),
        RepositoryProvider(create: (_) => SettingsRepository()),
      ],
      child: MultiBlocProvider(
        providers: [
          BlocProvider(create: (_) => AuthBloc()),
          BlocProvider(create: (_) => UserBloc()),
          BlocProvider(create: (_) => SettingsBloc()),
        ],
        child: MaterialApp(home: HomePage()),
      ),
    );
  }
}
```

## Accessing Repository in Bloc

```dart
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  final AuthRepository _authRepository;
  
  AuthBloc(this._authRepository) : super(AuthInitial()) {
    on<LoginRequested>(_onLoginRequested);
    on<RegisterRequested>(_onRegisterRequested);
    on<LogoutRequested>(_onLogoutRequested);
  }
  
  Future<void> _onLoginRequested(
    LoginRequested event,
    Emitter<AuthState> emit,
  ) async {
    emit(AuthLoading());
    try {
      final user = await _authRepository.login(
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
}
```

## Repository with Dispose Callback

```dart
RepositoryProvider(
  create: (context) => DatabaseService(),
  dispose: (service) => service.close(),
  child: HomePage(),
);
```

## Repository Testing Strategies

```dart
import 'package:bloc_test/bloc_test.dart';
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
  
  test('initial state is AuthInitial', () {
    expect(authBloc.state, AuthInitial());
  });
  
  blocTest<AuthBloc, AuthState>(
    'emits [AuthLoading, AuthAuthenticated] when login succeeds',
    build: () {
      when(() => mockAuthRepository.login(any(), any()))
          .thenAnswer((_) async => User(id: '1', email: 'test@test.com'));
      return authBloc;
    },
    act: (bloc) => bloc.add(LoginRequested(
      email: 'test@test.com',
      password: 'password',
    )),
    expect: () => [
      AuthLoading(),
      AuthAuthenticated(User(id: '1', email: 'test@test.com')),
    ],
    verify: (_) {
      verify(() => mockAuthRepository.login('test@test.com', 'password'))
          .called(1);
    },
  );
}
```

## Repository vs Data Provider

| **Repository** | **Data Provider** |
|----------------|-------------------|
| Business logic layer | Raw data access |
| Abstracts multiple data sources | Handles single data source |
| Performs data transformation | Returns raw data |
| Handles business rules | No business logic |
| Used by Blocs | Used by Repositories |

## Best Practices

1. **Always use repositories**: Never access APIs or databases directly from Blocs
2. **Abstract data sources**: Use data providers for raw data access
3. **Handle errors in repositories**: Catch and handle errors appropriately
4. **Transform data when needed**: Perform data transformation in repositories
5. **Validate data**: Validate data before saving
6. **Use dependency injection**: Provide repositories via RepositoryProvider
7. **Test repositories independently**: Write unit tests for repositories
8. **Keep repositories focused**: Each repository should handle one entity type

## Summary

- Repository pattern abstracts data layer
- Data providers handle raw data access
- Repositories perform business logic and transformation
- Use RepositoryProvider for dependency injection
- Test repositories independently
- Keep data layer separate from business logic

---

**Next**: [Chapter 11: Performance Optimization](chapter_11_performance.md)
