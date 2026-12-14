# Core Runtime (`src`)

## Overview

Core runtime and package entrypoint for `@skunkteam/types`. Defines the type-validator interfaces, callable `BaseTypeImpl` / `BaseObjectLikeTypeImpl` / `SimpleType` runtime machinery, autocasting wrappers, Standard Schema v1 integration (`['~standard']`), error reporting (`reportError`), `ValidationError`, and private runtime symbols, while rolling up the built-in types and utility modules at `index.ts`.

## Interface

### Child Contracts

-   [Built-in Types](./types/README.md) — built-in type classes and factories (`array`, `boolean`, `object`, `partial`, `intersection`, `keyof`, `valueof`, `literal`, `nullType`, `undefinedType`, `voidType`, `number`, `int`, `record`, `string`, `pattern`, `union`, `unknown`, `unknownRecord`, `unknownArray`), wildcard re-exported by `index.ts` (`[index.ts:export]`).
-   [Utilities](./utils/README.md) — internal helpers and the five package-root utility exports (`printKey`, `printPath`, `printValue`, `checkOneOrMore`, `isOneOrMore`) (`[index.ts:printKey]`, `[index.ts:printPath]`, `[index.ts:printValue]`, `[index.ts:checkOneOrMore]`, `[index.ts:isOneOrMore]`).

### Entry Point (`index.ts`)

-   Wildcard re-exports: `./autocast`, `./base-type`, `./interfaces`, `./simple-type`, `./symbols`, `./type-guard`, `./types`, `./validation-error` (`[index.ts:export]`).
-   Named re-exports: `reportError` from `./error-reporter`; `printKey`, `printPath`, `printValue` from `./utils/print-utils`; `checkOneOrMore`, `isOneOrMore` from `./utils/type-utils` (`[index.ts:reportError]`, `[index.ts:printKey]`, `[index.ts:printPath]`, `[index.ts:printValue]`, `[index.ts:checkOneOrMore]`, `[index.ts:isOneOrMore]`).

### Core Runtime & Contracts

-   **Contracts & Types (`interfaces.ts`)**:
    -   Core validator types: `Type<ResultType, TypeConfig>`, `ObjectType<ResultType, TypeConfig>`, `TypeLink<AssociatedType>`, `TypeImpl<Impl>`, `TypeOf<T>`, `The<T>`, `Validator<ResultType>`, `ValidationResult`, `CustomMessage<T, E>` (`[interfaces.ts:Type]`, `[interfaces.ts:ObjectType]`, `[interfaces.ts:TypeLink]`, `[interfaces.ts:TypeImpl]`, `[interfaces.ts:TypeOf]`, `[interfaces.ts:The]`, `[interfaces.ts:Validator]`, `[interfaces.ts:ValidationResult]`, `[interfaces.ts:CustomMessage]`).
    -   Result & failure types: `Result<T>`, `Success<T>`, `Failure`, `FailureDetails`, `MessageDetails`, `ValidationDetails` (`[interfaces.ts:Result]`, `[interfaces.ts:Success]`, `[interfaces.ts:Failure]`, `[interfaces.ts:FailureDetails]`, `[interfaces.ts:MessageDetails]`, `[interfaces.ts:ValidationDetails]`).
    -   Branding & property helpers: `Branded<T, BrandName>`, `WithBrands<T, BrandNames>`, `Unbranded<T>`, `DeepUnbranded<T>`, `UnbrandValues<T>`, `Properties`, `PropertyInfo<T>`, `PropertiesInfo<Props>`, `TypeOfProperties<T>`, `Writable<T>`, `MergeIntersection<T>`, `Simplify<T>` (`[interfaces.ts:Branded]`, `[interfaces.ts:WithBrands]`, `[interfaces.ts:Unbranded]`, `[interfaces.ts:DeepUnbranded]`, `[interfaces.ts:UnbrandValues]`, `[interfaces.ts:Properties]`, `[interfaces.ts:PropertyInfo]`, `[interfaces.ts:PropertiesInfo]`, `[interfaces.ts:TypeOfProperties]`, `[interfaces.ts:Writable]`, `[interfaces.ts:MergeIntersection]`, `[interfaces.ts:Simplify]`).
    -   Modes, options & primitive unions: `ValidationMode` (`'check' | 'construct'`), `ValidationOptions`, `ParserOptions`, `WithDefaultOptions`, `LiteralValue`, `Primitive`, `BasicType`, `TypeguardFor<ResultType>`, `TypeguardResult<ResultType, Input>`, `OneOrMore<T>`, `Transposed<T>` (`[interfaces.ts:ValidationMode]`, `[interfaces.ts:ValidationOptions]`, `[interfaces.ts:ParserOptions]`, `[interfaces.ts:WithDefaultOptions]`, `[interfaces.ts:LiteralValue]`, `[interfaces.ts:Primitive]`, `[interfaces.ts:BasicType]`, `[interfaces.ts:TypeguardFor]`, `[interfaces.ts:TypeguardResult]`, `[interfaces.ts:OneOrMore]`, `[interfaces.ts:Transposed]`).
    -   Config & visitor contracts: `NumberViolation`, `NumberTypeConfig`, `LengthViolation`, `LengthChecksConfig`, `StringViolation`, `StringTypeConfig`, `ArrayViolation`, `ArrayTypeConfig`, `Visitor<R>`, `PossibleDiscriminator` (`[interfaces.ts:NumberViolation]`, `[interfaces.ts:NumberTypeConfig]`, `[interfaces.ts:LengthViolation]`, `[interfaces.ts:LengthChecksConfig]`, `[interfaces.ts:StringViolation]`, `[interfaces.ts:StringTypeConfig]`, `[interfaces.ts:ArrayViolation]`, `[interfaces.ts:ArrayTypeConfig]`, `[interfaces.ts:Visitor]`, `[interfaces.ts:PossibleDiscriminator]`).
-   **Base Runtime (`base-type.ts`)**:
    -   `BaseTypeImpl<ResultType, TypeConfig>` — abstract base class implementing `TypeLink<ResultType>` and `StandardSchemaV1<unknown, ResultType>`, exposing `assert`, `check`, `construct`, `literal`, `validate`, `is`, `withName`, `withBrand`, `withConfig`, `andThen`, `withParser`, `withDefault`, `withValidation`, `withConstraint`, `extendWith`, `or` (stub), `maybeStringify`, `stringify`, and `['~standard']` (`[base-type.ts:BaseTypeImpl]`).
    -   `BaseObjectLikeTypeImpl<ResultType, TypeConfig>` — abstract subclass adding `props`, `propsInfo`, `possibleDiscriminators`, `isDefaultName`, `propsArray`, and `and` (stub) (`[base-type.ts:BaseObjectLikeTypeImpl]`).
    -   `TypedPropertyInformation<Props>` and `createType(impl, override?)` (`[base-type.ts:TypedPropertyInformation]`, `[base-type.ts:createType]`).
-   **Autocast (`autocast.ts`)**:
    -   `autoCast<T>(type: T): T` and `autoCastAll<T>(type: T): T` (`[autocast.ts:autoCast]`, `[autocast.ts:autoCastAll]`).
-   **Simple Types (`simple-type.ts`)**:
    -   `SimpleType<ResultType, TypeConfig>` (`extends BaseTypeImpl` with `SimpleType.create` overloads), `SimpleAcceptVisitor`, and `SimpleTypeOptions` (`[simple-type.ts:SimpleType]`, `[simple-type.ts:SimpleAcceptVisitor]`, `[simple-type.ts:SimpleTypeOptions]`).
-   **Error Reporting (`error-reporter.ts`)**:
    -   `reportError(root: Failure, level = -1, omitInput?: boolean): string` (re-exported at package root) (`[error-reporter.ts:reportError]`, `[index.ts:reportError]`).
    -   `mapFailureToStandardIssues(root: Failure): readonly StandardSchemaV1.Issue[]` (internal to `src/`, not re-exported by `index.ts`) (`[error-reporter.ts:mapFailureToStandardIssues]`).
-   **Symbols (`symbols.ts`)**:
    -   `autoCastFailure`, `brands`, and `designType` (`[symbols.ts:autoCastFailure]`, `[symbols.ts:brands]`, `[symbols.ts:designType]`).
-   **Type Guard (`type-guard.ts`)**:
    -   `isType(value: unknown): value is Type<unknown>` (`[type-guard.ts:isType]`).
-   **Validation Error (`validation-error.ts`)**:
    -   `ValidationError` (`extends Error implements Failure` with `static fromFailure`, `static try`, `name = 'ValidationError'`, `ok = false`) (`[validation-error.ts:ValidationError]`).

## Invariants

-   `TypeImpl<Impl>` declares both a constructor signature (`new (input: unknown): TypeOf<Impl>`) and a call signature (`(this: void, input: unknown): TypeOf<Impl>`) so TypeScript `emitDecoratorMetadata` emits runtime type metadata (`[interfaces.ts:TypeImpl]`).
-   `createType` builds a callable arrow function delegating to `type.construct(input)`, preserves `Object.getPrototypeOf(impl)` and own property descriptors plus optional overrides, and gives every wrapped variant a fresh `_instanceCache: {}` (`[base-type.ts:createType]`).
-   `BaseTypeImpl.prototype` initializes with `Function.prototype` descriptors and a configurable, writable `name: 'BaseTypeImpl'` (`[base-type.ts:BaseTypeImpl]`).
-   Validation modes strictly control parsing: `validate` defaults to `{ mode: 'construct' }`; `assert`, `check`, and `is` force `{ mode: 'check' }` (bypassing `typeParser`); `construct`, `literal`, `andThen`, and `['~standard'].validate` run in `'construct'` mode (`[interfaces.ts:ValidationMode]`, `[base-type.ts:BaseTypeImpl]`).
-   In `'construct'` mode, `BaseTypeImpl.validate` runs `typeParser` before `typeValidator` (short-circuiting failures with `'parser'` context and attaching original `parserInput` via `addParserInputToResult`), then executes `customValidators` sequentially only while `result.ok` is `true`, wrapping each validator call in `ValidationError.try` (`[base-type.ts:BaseTypeImpl]`).
-   Circular non-null object references are memoized in `options.visited` via `getVisitedMap(this, options)` (`[base-type.ts:BaseTypeImpl]`, `[base-type.ts:getVisitedMap]`).
-   `createResult` maps `true` to `Success`, `false` to `{ type: this, input }`, strings to `{ kind: 'custom message', message }`, and `undefined` / `MessageDetails` / iterables to `Success` iff `isOneOrMore(details)` is `false` (`[interfaces.ts:ValidationResult]`, `[base-type.ts:BaseTypeImpl]`).
-   `assert`, `construct`, and `literal` throw `ValidationError.fromFailure(result)` on failure; `andThen` validates only its first parameter and throws with `'precondition'` prepended to failure details (`[base-type.ts:BaseTypeImpl]`).
-   `withParser` wraps the parser in `ValidationError.try` and chains parent `typeParser` when `options.chain` is truthy; `withDefault` delegates to `withParser({ name, chain: true }, ...)` using `structuredClone(value)` by default (`clone: true`) (`[base-type.ts:BaseTypeImpl]`, `[interfaces.ts:WithDefaultOptions]`).
-   `withValidation` appends `'additional validation failed'` fallback without changing name or branding; `withConstraint`, `withBrand`, and `withConfig` set `name` and return a `Branded` type (`withConfig` merges configs via `combineConfig`); `branded()` is compile-time only (`[interfaces.ts:Branded]`, `[interfaces.ts:WithBrands]`, `[base-type.ts:BaseTypeImpl]`, `[base-type.ts:branded]`).
-   `autoCast` is a no-op when `autoCaster` is absent or `typeParser` is already defined, otherwise emitting a `'custom message'` failure with `omitInput: true` on `autoCastFailure`; `autoCastAll` delegates to `createAutoCastAllType()` (`[autocast.ts:autoCast]`, `[autocast.ts:createAutoCastParser]`, `[autocast.ts:autoCastAll]`).
-   `BaseTypeImpl['~standard']` exposes `{ version: 1, vendor: 'skunkteam-types', validate }`, mapping failures via `mapFailureToStandardIssues`; `stringify` throws `TypeError` when `maybeStringify` returns `undefined` (`[base-type.ts:BaseTypeImpl]`).
-   `BaseTypeImpl.prototype.or` and `BaseObjectLikeTypeImpl.prototype.and` throw `Error('stub')` unless overridden by `./types` (`[base-type.ts:BaseTypeImpl]`, `[base-type.ts:BaseObjectLikeTypeImpl]`).
-   `SimpleType` restricts instantiation via a `private constructor` to `SimpleType.create`, preserves `input` as the validated value, and dispatches `accept` to `acceptVisitor` or `visitor.visitCustomType(this)` (`[simple-type.ts:SimpleType]`, `[simple-type.ts:SimpleType.create]`, `[simple-type.ts:SimpleType.typeValidator]`, `[simple-type.ts:SimpleType.accept]`).
-   `reportError` sorts details breadth-first via `detailSorter`, groups `'missing property'` details before other details, omits `got:` when `omitInput` is truthy, and applies specialized collapsing/unwrapping rules for union and discriminator-mismatch failures (`[error-reporter.ts:reportError]`, `[error-reporter.ts:detailSorter]`, `[error-reporter.ts:reportDetails]`, `[error-reporter.ts:maybePrintInputValue]`, `[error-reporter.ts:unionMessage]`, `[error-reporter.ts:hasDiscriminatorMismatch]`).
-   `mapFailureToStandardIssues` sorts `root.details` with `detailSorter` and maps each detail to `{ message, path }` (`[error-reporter.ts:mapFailureToStandardIssues]`).
-   `autoCastFailure`, `brands`, and `designType` are allocated with `Symbol(...)` (not `Symbol.for(...)`) (`[symbols.ts:autoCastFailure]`, `[symbols.ts:brands]`, `[symbols.ts:designType]`).
-   `isType(value)` returns `true` iff `typeof value === 'function' && value instanceof BaseTypeImpl` (`[type-guard.ts:isType]`).
-   `ValidationError` enforces a `private constructor` via `ValidationError.fromFailure`; `ValidationError.try` wraps non-`ValidationError` throws into `{ kind: 'custom message', message, type, input }` (`[validation-error.ts:ValidationError]`, `[validation-error.ts:ValidationError.fromFailure]`, `[validation-error.ts:ValidationError.try]`).

## Side Effects

-   Module evaluation of `base-type.ts` mutates `BaseTypeImpl.prototype` via `Object.defineProperties` with `Function.prototype` descriptors and `name: 'BaseTypeImpl'` (`[base-type.ts:BaseTypeImpl]`).
-   `createType` mutates its wrapper arrow function via `Object.setPrototypeOf` and `Object.defineProperties` (`[base-type.ts:createType]`).
-   `SimpleType.create` mutates its newly created `SimpleType` instance via `Object.assign(type, options)` before `createType(type)` (`[simple-type.ts:SimpleType.create]`).
-   Lazy getters and autocast wrappers mutate `_instanceCache` (`boundCheck`, `boundIs`, `standardSchema`, `autoCast`, `autoCastAll`) and `BaseObjectLikeTypeImpl._propsArray` (`[base-type.ts:BaseTypeImpl]`, `[base-type.ts:BaseObjectLikeTypeImpl]`, `[autocast.ts:autoCast]`, `[autocast.ts:autoCastAll]`).
-   `getVisitedMap` mutates `options.visited ??= new Map()` and nested `Map` instances during non-null object validation (`[base-type.ts:getVisitedMap]`, `[base-type.ts:BaseTypeImpl]`).
-   `reportError` (when `omitInput` is falsy), `mapFailureToStandardIssues`, and `ValidationError.fromFailure` mutate `failure.details` in place via `.sort(detailSorter)` (`[error-reporter.ts:reportError]`, `[error-reporter.ts:mapFailureToStandardIssues]`, `[validation-error.ts:ValidationError.fromFailure]`).
-   `ValidationError.try` synchronously runs the caller-supplied `fn()`, propagating any side effects of `fn` (`[validation-error.ts:ValidationError.try]`).

## Verification

-   Run: `npm test`
