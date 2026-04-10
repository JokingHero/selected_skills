# Chapter 16: Dependencies

## Core Dependencies

```yaml
dependencies:
  flutter:
    sdk: flutter
  
  # Core Bloc packages
  flutter_bloc: ^8.1.3        # Flutter-specific Bloc widgets (BlocProvider, BlocBuilder, etc.)
  bloc: ^8.1.2                # Core Bloc library (Bloc, BlocBase, Cubit)
  bloc_concurrency: ^0.2.2    # Event transformers (restartable, droppable, sequential, concurrent)
  hydrated_bloc: ^9.1.2       # State persistence (HydratedBloc, HydratedCubit)
  
  # State management helpers
  equatable: ^2.0.5           # State comparison with Equatable mixin
  freezed_annotation: ^2.4.1  # Immutability code generation annotations
  
  # Platform support
  path_provider: ^2.1.1       # Directory paths for Android/iOS
  shared_preferences: ^2.2.2  # Key-value storage
  
  # JSON serialization
  json_annotation: ^4.8.1     # JSON serialization annotations

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^6.0.0
  
  # Testing
  bloc_test: ^9.1.3           # Bloc testing utilities (blocTest)
  mocktail: ^0.3.0            # Mock objects for testing
  
  # Code generation
  build_runner: ^2.4.6       # Code generation runner
  freezed: ^2.4.5            # Immutable classes generator
  json_serializable: ^6.7.1  # JSON serialization code generation
  
  # Linting
  bloc_lint: ^0.1.0          # Bloc-specific linting rules
```

## Installation Commands

```bash
# Add core Bloc packages
flutter pub add flutter_bloc bloc bloc_concurrency hydrated_bloc

# Add helpers
flutter pub add equatable path_provider shared_preferences

# Add dev dependencies
flutter pub add --dev bloc_test mocktail build_runner freezed json_serializable bloc_lint

# Add Freezed annotations
flutter pub add freezed_annotation
```

## Code Generation

```bash
# Generate code once
dart pub run build_runner build

# Watch for changes and generate automatically
dart pub run build_runner watch

# Delete conflicting outputs and regenerate
dart pub run build_runner build --delete-conflicting-outputs
```

## analysis_options.yaml

```yaml
include: package:bloc_lint/recommended.yaml

linter:
  rules:
    - prefer_const_constructors
    - prefer_const_literals_to_create_immutables
    - avoid_unnecessary_containers
    - prefer_single_quotes
    - avoid_print

analyzer:
  errors:
    invalid_annotation_target: ignore
```

## Dependency Explanations

### Core Bloc Packages

**flutter_bloc** (^8.1.3)
- Provides Flutter-specific widgets: BlocProvider, BlocBuilder, BlocListener, BlocConsumer
- Manages Bloc lifecycle
- Integrates Bloc with Flutter's widget tree

**bloc** (^8.1.2)
- Core Bloc library
- Provides Bloc, BlocBase, Cubit classes
- Event handling and state management

**bloc_concurrency** (^0.2.2)
- Event transformers: restartable, droppable, sequential, concurrent
- Controls concurrent event processing
- Prevents race conditions

**hydrated_bloc** (^9.1.2)
- State persistence: HydratedBloc, HydratedCubit
- Automatic state saving and restoration
- Supports web and mobile platforms

### State Management Helpers

**equatable** (^2.0.5)
- Equatable mixin for easy equality checks
- Reduces boilerplate in state comparison
- Improves performance with efficient equality checks

**freezed_annotation** (^2.4.1)
- Annotations for Freezed code generation
- Enables immutability with code generation
- Provides copyWith, when, mapMaybeWhen methods

### Platform Support

**path_provider** (^2.1.1)
- Directory paths for Android/iOS
- Access to application directories
- Required for HydratedBloc storage

**shared_preferences** (^2.2.2)
- Key-value storage
- Simple persistence for settings
- Cross-platform support

### JSON Serialization

**json_annotation** (^4.8.1)
- Annotations for JSON serialization
- Works with json_serializable
- Type-safe serialization/deserialization

### Testing

**bloc_test** (^9.1.3)
- Bloc testing utilities
- Provides blocTest function
- Declarative API for testing state changes

**mocktail** (^0.3.0)
- Mock objects for testing
- Simple and type-safe mocking
- Works seamlessly with Bloc

### Code Generation

**build_runner** (^2.4.6)
- Code generation runner
- Runs code generators (Freezed, json_serializable)
- Watch mode for development

**freezed** (^2.4.5)
- Immutable classes generator
- Generates copyWith, when, mapMaybeWhen
- Reduces boilerplate

**json_serializable** (^6.7.1)
- JSON serialization code generation
- Generates fromJson and toJson methods
- Type-safe JSON handling

### Linting

**bloc_lint** (^0.1.0)
- Bloc-specific linting rules
- Enforces best practices
- Catches common mistakes

## Version Management

### Updating Dependencies

```bash
# Update all dependencies
flutter pub upgrade

# Update specific package
flutter pub upgrade flutter_bloc

# Check for outdated packages
flutter pub outdated
```

### Version Constraints

```yaml
dependencies:
  # Caret (^) - compatible with version and higher
  flutter_bloc: ^8.1.3
  
  # Exact - must be exactly this version
  package_name: 1.0.0
  
  # Range - must be within range
  package_name: ">=1.0.0 <2.0.0"
  
  # Any - any version allowed
  package_name: any
```

## Best Practices

1. **Pin major versions**: Use caret (^) to get compatible updates
2. **Keep dependencies updated**: Regularly check for updates
3. **Use dev dependencies**: Separate dev dependencies from runtime dependencies
4. **Run code generation**: Use build_runner watch during development
5. **Use linting**: Enable bloc_lint to catch issues early
6. **Remove unused dependencies**: Clean up unused packages
7. **Check compatibility**: Ensure dependencies are compatible with each other
8. **Read changelogs**: Check for breaking changes before updating

## Dependency Removal

```bash
# Remove a dependency
flutter pub remove package_name

# Remove dev dependency
flutter pub remove --dev package_name
```

## Troubleshooting

### Dependency Conflicts

```bash
# Clear cache
flutter pub cache clean

# Get dependencies
flutter pub get

# Upgrade to latest compatible versions
flutter pub upgrade
```

### Code Generation Issues

```bash
# Clean build outputs
flutter clean

# Delete generated files
dart pub run build_runner clean

# Regenerate
dart pub run build_runner build --delete-conflicting-outputs
```

## Summary

- Core Bloc packages: flutter_bloc, bloc, bloc_concurrency, hydrated_bloc
- Helpers: equatable, freezed_annotation
- Platform support: path_provider, shared_preferences
- Testing: bloc_test, mocktail
- Code generation: build_runner, freezed, json_serializable
- Linting: bloc_lint
- Regularly update and maintain dependencies

---

**End of Guide**

You've now completed the Flutter Bloc Best Practices guide. For more information, explore each chapter in detail.

---

**Additional Resources:**
- [Bloc Library Documentation](https://bloclibrary.dev)
- [Flutter Bloc Documentation](https://bloclibrary.dev/getting-started/flutter)
- [Bloc Examples](https://github.com/felangel/bloc/tree/master/examples)
