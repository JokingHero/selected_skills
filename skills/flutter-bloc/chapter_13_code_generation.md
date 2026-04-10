# Chapter 13: Code Generation Tools

## Mason CLI Tutorial

Mason is a code generation tool that helps scaffold new features quickly.

### Installation

```bash
# Install Mason CLI
dart pub global activate mason_cli

# Initialize Mason in your project
mason init
```

### Adding flutter_bloc_feature Brick

```bash
# Add to official Bloc brick
mason add flutter_bloc_feature
```

### Generating a New Feature

```bash
# Generate a basic Bloc feature
mason make flutter_bloc_feature --name counter --type bloc --style basic

# Generate an Equatable-based feature
mason make flutter_bloc_feature --name authentication --type bloc --style equatable

# Generate a Freezed-based feature
mason make flutter_bloc_feature --name settings --type cubit --style freezed
```

### Available Options

- `--name`: Feature name (e.g., counter, authentication)
- `--type`: Type of state management (bloc or cubit)
- `--style`: Code style (basic, equatable, or freezed)

### Generated Structure

Running `mason make flutter_bloc_feature --name counter --type bloc --style equatable` generates:

```
lib/
└── features/
    └── counter/
        ├── bloc/
        │   ├── counter_bloc.dart
        │   ├── counter_event.dart
        │   └── counter_state.dart
        ├── models/
        └── views/
            ├── counter_page.dart
            └── counter_view.dart
```

## Bloc CLI

Bloc CLI is a command-line tool for generating Bloc code.

### Installation

```bash
dart pub global activate bloc_tools
```

### Creating Blocs

```bash
# Create a CounterBloc
bloc new bloc --name counter

# Create a CounterCubit
bloc new cubit --name counter

# Create a HydratedBloc
bloc new hydrated_bloc --name settings

# Create a HydratedCubit
bloc new hydrated_cubit --name settings
```

### Available Commands

```bash
# Lint Dart source code
bloc lint .

# Generate new components
bloc new bloc --name my_feature
bloc new cubit --name my_feature
bloc new hydrated_bloc --name my_feature
bloc new hydrated_cubit --name my_feature
```

## bloc_lint

bloc_lint provides linting rules specific to Bloc development.

### Installation

```bash
# Add bloc_lint to dev_dependencies
dart pub add --dev bloc_lint

# Add to analysis_options.yaml
echo "include: package:bloc_lint/recommended.yaml" >> analysis_options.yaml

# Run the linter
bloc lint .
```

### analysis_options.yaml

```yaml
include: package:bloc_lint/recommended.yaml

linter:
  rules:
    - avoid_public_member_in_bloc_state
    - prefer_const_constructors_in_bloc
    - prefer_public_bloc_classes
```

## IDE Extensions

### VS Code Extension

Install [Bloc VSCode Extension](https://marketplace.visualstudio.com/items?itemName=FelixAngelov.bloc):

```bash
code --install-extension FelixAngelov.bloc
```

Features:
- Bloc templates
- Code snippets
- Syntax highlighting
- Quick actions

### IntelliJ/Android Studio Plugin

Install [Bloc IntelliJ Plugin](https://plugins.jetbrains.com/plugin/12129-bloc):

1. Open Settings/Preferences
2. Go to Plugins
3. Search for "Bloc"
4. Install and restart

Features:
- Live templates
- Code generation
- Refactoring support
- Inspections

## Code Generation with Freezed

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
# Run code generation
dart pub run build_runner build

# Watch for changes
dart pub run build_runner watch

# Delete conflicting outputs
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
```

## Code Generation with json_serializable

### Setup

```yaml
dependencies:
  json_annotation: ^4.8.1

dev_dependencies:
  build_runner: ^2.4.6
  json_serializable: ^6.7.1
```

### Example

```dart
import 'package:json_annotation/json_annotation.dart';

part 'user.g.dart';

@JsonSerializable()
class User {
  final String id;
  final String email;
  final String name;
  
  User({required this.id, required this.email, required this.name});
  
  factory User.fromJson(Map<String, dynamic> json) => _$UserFromJson(json);
  Map<String, dynamic> toJson() => _$UserToJson(this);
}
```

## Best Practices

1. **Use Mason for scaffolding**: Generate features quickly with Mason bricks
2. **Use Bloc CLI for components**: Generate Bloc/Cubit files with Bloc CLI
3. **Use bloc_lint**: Enforce Bloc-specific linting rules
4. **Install IDE extensions**: Get better IDE support with extensions
5. **Use code generation**: Reduce boilerplate with Freezed and json_serializable
6. **Watch for changes**: Use build_runner watch during development
7. **Clean build outputs**: Use --delete-conflicting-outputs when needed
8. **Customize bricks**: Create custom Mason bricks for your project needs

## Summary

- Mason CLI: Scaffold features with bricks
- Bloc CLI: Generate Bloc/Cubit components
- bloc_lint: Bloc-specific linting rules
- IDE Extensions: Better IDE support
- Freezed: Immutability with code generation
- json_serializable: JSON serialization code generation

---

**Next**: [Chapter 14: Best Practices and Patterns](chapter_14_best_practices.md)
