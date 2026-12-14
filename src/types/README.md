# Built-in Types (`src/types`)

## Overview

Built-in runtime type validators, combinators, and factories for `@skunkteam/types`, covering primitives, literals, arrays, records, object interfaces, intersections, unions, `keyof`/`valueof`, and `unknown` types. All symbols are re-exported by `index.ts` and exposed at the package root (`../index.ts`).

## Interface

-   **Barrel re-export**: Re-exports all exports from `./array`, `./boolean`, `./interface`, `./intersection`, `./keyof`, `./literal`, `./number`, `./record`, `./string`, `./union`, and `./unknown` (`[index.ts:export *]`).
-   **Array (`array.ts`)**:
    -   `ArrayType<ElementType, Element, ResultType>` (`extends BaseTypeImpl<ResultType, ArrayTypeConfig>`) — array validator class with `basicType: 'array'`, `elementType`, `typeConfig`, `accept(visitor)`, `maybeStringify(value)`, `autoCaster: castArray`, and `createAutoCastAllType()` (`[array.ts:ArrayType]`).
    -   `array(...args)` — factory returning `TypeImpl<ArrayType<...>>` with optional leading `name` and `ArrayTypeConfig` (`[array.ts:array]`).
-   **Boolean (`boolean.ts`)**:
    -   `boolean: Type<boolean>` — `SimpleType` validator with `basicType: 'boolean'`, `enumerableLiteralDomain: [true, false]`, `autoCaster: booleanAutoCaster`, `maybeStringify: booleanStringify`, and `visitBooleanType` (`[boolean.ts:boolean]`).
    -   `booleanAutoCaster(input: unknown): boolean | typeof autoCastFailure` — autocast parser for booleans (`[boolean.ts:booleanAutoCaster]`).
-   **Object / Interface (`interface.ts`)**:
    -   Option interfaces: `InterfaceTypeOptions`, `InterfaceTypeOptionsWithPartial` (`@deprecated`), `InterfaceMergeOptions`, `InterfacePickOptions` (`[interface.ts:InterfaceTypeOptions]`, `[interface.ts:InterfaceTypeOptionsWithPartial]`, `[interface.ts:InterfaceMergeOptions]`, `[interface.ts:InterfacePickOptions]`).
    -   Result type aliases: `FullType<Props>`, `PartialType<Props>`, `MergeType<Props, ResultType, OtherProps, OtherResultType>`, `PickType<Props, ResultType, Key>` (`[interface.ts:FullType]`, `[interface.ts:PartialType]`, `[interface.ts:MergeType]`, `[interface.ts:PickType]`).
    -   `InterfaceType<Props, ResultType>` (`extends BaseObjectLikeTypeImpl<ResultType>`) — object validator class exposing `propsInfo`, `options`, `keys`, `props`, `possibleDiscriminators`, `toPartial(...)`, `withOptional(...)`, `withRequired(...)`, `mergeWith(...)`, `pick(...)`, `omit(...)`, `accept(visitor)`, `maybeStringify(value)`, and `createAutoCastAllType()` (`[interface.ts:InterfaceType]`).
    -   `object(...args): FullType<Props>` and `partial(...args): PartialType<Props>` — factories with optional leading `name` or options object (`[interface.ts:object]`, `[interface.ts:partial]`).
-   **Intersection (`intersection.ts`)**:
    -   `IntersectionType<Types>` (`extends BaseObjectLikeTypeImpl<IntersectionOfTypeTuple<Types>, undefined>`) — object intersection validator exposing `types`, `props`, `propsInfo`, `combinedName`, `possibleDiscriminators`, `accept(visitor)`, `maybeStringify(value)`, and `createAutoCastAllType()` (`[intersection.ts:IntersectionType]`).
    -   `intersection(...args)` — factory creating `TypeImpl<IntersectionType<Types>>` (`[intersection.ts:intersection]`).
    -   Type helpers `IntersectionOfTypeTuple<Tuple>` and `PropertiesOfTypeTuple<Tuple>` (`[intersection.ts:IntersectionOfTypeTuple]`, `[intersection.ts:PropertiesOfTypeTuple]`).
    -   `BaseObjectLikeTypeImpl.prototype.and` implementation delegating to `intersection([this, other])` (`[intersection.ts:BaseObjectLikeTypeImpl.prototype.and]`).
-   **Keyof / Valueof (`keyof.ts`)**:
    -   `KeyofType<T, ResultType>` (`extends BaseTypeImpl<ResultType>`) — validates string keys of `keys`, sets `basicType: 'string'`, `autoCaster: coerceToString`, `enumerableLiteralDomain: Object.keys(this.keys)`, and implements `translate(input): T[keyof T]` and `accept(visitor)` (`[keyof.ts:KeyofType]`).
    -   `keyof(...args)` and `valueof(...args)` (using `transpose(obj)`) factories (`[keyof.ts:keyof]`, `[keyof.ts:valueof]`).
-   **Literals (`literal.ts`)**:
    -   `LiteralType<ResultType>` (`extends BaseTypeImpl<ResultType>`) — validates strict equality against `value`, setting `enumerableLiteralDomain: [this.value]` (`[literal.ts:LiteralType]`).
    -   `literal<const T extends LiteralValue>(value: T)` factory and pre-built constants `nullType`, `undefinedType`, and `voidType` (`[literal.ts:literal]`, `[literal.ts:nullType]`, `[literal.ts:undefinedType]`, `[literal.ts:voidType]`).
-   **Numbers (`number.ts`)**:
    -   `number: Type<number, NumberTypeConfig>` — `SimpleType` validator with `basicType: 'number'`, `autoCaster: numberAutoCaster`, `maybeStringify: numberStringify`, and `combineConfig` (`[number.ts:number]`).
    -   `int` (type alias `Branded<number, 'int'>` and runtime constant `number.withConfig('int', { multipleOf: 1 })`) (`[number.ts:int]`).
    -   `numberAutoCaster(input: unknown): number | typeof autoCastFailure` (`[number.ts:numberAutoCaster]`).
-   **Records (`record.ts`)**:
    -   `RecordType<KeyTypeImpl, KeyType, ValueTypeImpl, ValueType, ResultType>` (`extends BaseTypeImpl<ResultType>`) — dictionary/record validator exposing `keyType`, `valueType`, `strict`, `accept(visitor)`, `maybeStringify(value)`, and `createAutoCastAllType()` (`[record.ts:RecordType]`).
    -   `record(...args)` — factory defaulting `strict = true` and wrapping numeric `keyType` (`keyType.basicType === 'number'`) in `WrapNumericKeyType` (`[record.ts:record]`).
-   **Strings (`string.ts`)**:
    -   `string: Type<string, StringTypeConfig>` — `SimpleType` validator with `basicType: 'string'`, `maybeStringify: stringStringify`, `autoCaster`, and `minLength`/`maxLength`/`pattern`/`customMessage` checks (`[string.ts:string]`).
    -   `pattern<const BrandName extends string>(name: BrandName, regExp: RegExp, customMessage?)` — creates a branded string validator `Type<Branded<string, BrandName>, StringTypeConfig>` (`[string.ts:pattern]`).
-   **Unions (`union.ts`)**:
    -   `UnionType<Types, ResultType>` (`extends BaseObjectLikeTypeImpl<ResultType>`) — union validator exposing `types`, `propsInfo`, `props`, `possibleDiscriminators`, `collapsedTypes`, `enumerableLiteralDomain`, `findApplicableSubtype(input)`, `accept(visitor)`, `maybeStringify(value)`, and `createAutoCastAllType()` (`[union.ts:UnionType]`).
    -   `union(...args)` factory and `BaseTypeImpl.prototype.or` implementation delegating to `union([this, other])` (`[union.ts:union]`, `[union.ts:BaseTypeImpl.prototype.or]`).
-   **Unknown (`unknown.ts`)**:
    -   `unknown: Type<unknown>` (`basicType: 'mixed'`), `unknownRecord` (type `Record<string, unknown>` and `Type<unknownRecord>` with `basicType: 'object'`), and `unknownArray` (type `unknown[]` and `Type<unknownArray>` with `basicType: 'array'`, `autoCaster: castArray`) (`[unknown.ts:unknown]`, `[unknown.ts:unknownRecord]`, `[unknown.ts:unknownArray]`).

## Invariants

-   `ArrayType.typeValidator` rejects non-array inputs immediately with `{ kind: 'invalid basic type', expected: 'array' }`; on arrays, validates every element via indexed iteration (treating sparse holes as `undefined`), prepends element indices to failure paths, enforces `minLength`/`maxLength`, and returns a newly constructed array only when error-free in `'construct'` mode (`[array.ts:ArrayType.typeValidator]`).
-   `ArrayType` uses `` `${elementType.name}[]` `` when `isValidIdentifier(elementType.name)` else `` `Array<${elementType.name}>` `` as default name; `createAutoCastAllType` wraps `elementType` in `autoCastAll` and passes the new `ArrayType` (preserving non-default custom `name` when `!this.typeParser`, or `wrapperName(this, 'AutoCastAll')` otherwise) through `wrapAutoCastAll` (`[array.ts:ArrayType]`).
-   `boolean` accepts only primitive booleans and defines `enumerableLiteralDomain: [true, false]`; `booleanAutoCaster` converts only `true`/`'true'`/`1` and `false`/`'false'`/`0`, returning `autoCastFailure` for all other inputs (`[boolean.ts:boolean]`, `[boolean.ts:booleanAutoCaster]`).
-   `InterfaceType.typeValidator` forces `options.mode = 'check'` when `this.options.checkOnly` is truthy, rejects non-object/`null`/array inputs (`!unknownRecord.is(input)`), checks own properties (`hasOwnProperty`) and reads each present property once (`missingKey ? undefined : input[key]`), skips missing optional properties (or `undefined` when `!strictMissingKeys`), reports missing required properties as `missingProperty(key, innerType)`, strips unknown properties into a new object via `setOwnProperty` in `'construct'` mode, and leaves input untouched otherwise (`[interface.ts:InterfaceType.typeValidator]`).
-   `InterfaceType` composition methods enforce strict config/name invariants: `_mergeWith` throws on conflicting own keys with `customValidators` (when `!omitValidations`) or custom `typeParser` (unless `omitParsers: true`); `omit` throws `'All properties omitted.'` if no keys remain; `_pick` throws on unknown keys (using `hasOwnProperty`), unconfigured `applyParser` when `typeParser` exists, or `customValidators` when `!omitValidations`; `toPartial` inherits options and prefixes the name (`Partial<...>`) unless overridden while dropping `customValidators` and `typeParser`; `_deriveName` handles `null`, `undefined`, and string overrides (`[interface.ts:InterfaceType._mergeWith]`, `[interface.ts:InterfaceType.omit]`, `[interface.ts:InterfaceType._pick]`, `[interface.ts:InterfaceType.toPartial]`, `[interface.ts:InterfaceType._deriveName]`).
-   `InterfaceType.possibleDiscriminators` propagates nested discriminators only from non-optional properties with `type.possibleDiscriminators.length > 0` and emits `{ path: [key], values }` for properties with `enumerableLiteralDomain` (including `undefined` when optional and absent) (`[interface.ts:InterfaceType]`).
-   `IntersectionType.typeValidator` rejects `!unknownRecord.is(input)`, validates all members without short-circuiting, and in `'construct'` mode merges member results safely via `assignOwnProperties` (`[intersection.ts:IntersectionType.typeValidator]`).
-   `IntersectionType` merges `props` via `assignOwnProperties`, combines `propsInfo` safely so required wins over optional (`existing.optional && prop.optional`), flattens `possibleDiscriminators`, formats default names via `defaultName`, and warns via `console.warn` rather than throwing on overlapping keys with non-identical `Type` instances (`[intersection.ts:IntersectionType]`, `[intersection.ts:defaultName]`).
-   `KeyofType` accepts only `typeof input === 'string'` own properties of `this.keys` and autocasts via `coerceToString` (rejecting nullish, symbol, and uncoercible objects); `translate(input)` calls `this.assert(input)` before returning `this.keys[input]` (`[keyof.ts:KeyofType]`).
-   `LiteralType` accepts all `LiteralValue` inputs at construction (including `NaN`) and validates strictly via `input === this.value`; its `autoCaster` maps nullish inputs for `'null'` and `'undefined'` literals to `this.value` and delegates `'string'`/`'number'`/`'boolean'` to `coerceToString`/`numberAutoCaster`/`booleanAutoCaster`; `voidType` aliases `undefinedType` (`[literal.ts:LiteralType]`, `[literal.ts:voidType]`).
-   `number` rejects `typeof input !== 'number'` and `Number.isNaN(input)`; `multipleOf` rejects non-finite values and `0`, using `%` for safe integers and `big.js` otherwise; `combineConfig` enforces narrowing-only composition (throwing `Error` on invalid `multipleOf` widening or out-of-range bounds); `int` derives `number.withConfig('int', { multipleOf: 1 })`; `numberAutoCaster` coerces non-numbers via `coerceToString`, requires `/\w/.test(str)`, and rejects `NaN` (`[number.ts:number]`, `[number.ts:int]`, `[number.ts:numberAutoCaster]`).
-   `RecordType` requires `unknownRecord.is(input)`, skips `valueType.validate` when key validation fails, requires every key in `keyType.enumerableLiteralDomain` (when defined) to be matched, checks `hasOwnProperty(constructResult, keyResult.value)` in `'construct'` mode to reject duplicate/colliding mapped keys rather than overwriting, defines constructed entries via `setOwnProperty`, defaults `strict` to `true` (when `false`, invalid keys are silently omitted in `'construct'`/`maybeStringify`), and `record` wraps numeric `keyType` in `WrapNumericKeyType` (rejecting non-strings and whitespace-only strings, rejecting non-canonical keys in `'check'` mode when `enumerableLiteralDomain` is defined, and canonicalizing to `String(innerResult.value)` in `'construct'` mode when `enumerableLiteralDomain` is defined or a key parser changes the numeric value) (`[record.ts:RecordType]`, `[record.ts:record]`).
-   `string` accepts only `typeof input === 'string'`, resets `pattern.lastIndex = 0` when `pattern.global || pattern.sticky` before testing, validates `minLength`/`maxLength`/`pattern`, and autocasts only `'bigint' | 'boolean' | 'number' | 'string'`; `pattern` returns a `Branded<string, BrandName>` type (`[string.ts:string]`, `[string.ts:pattern]`).
-   `UnionType` initializes `collapsedTypes` eagerly during construction by recursively flattening nested `UnionType` instances that have `!customValidators.length && !typeParser` (consumed by both `possibleDiscriminators` and `typeValidator`), computes `basicType` as the shared member `basicType` or `'mixed'`, `enumerableLiteralDomain` only when every member defines one, `propsInfo` by returning `{}` if any member lacks `propsInfo` and otherwise marking non-universal keys optional and combining shared keys with `.or(...)` symmetrically, and `possibleDiscriminators` from `collapsedTypes` only for mutually disjoint literal-domain paths present across all object-like members; `typeValidator` tries `findApplicableSubtype(input)` first on non-null objects using `hasOwnProperty`, iterates `this.collapsedTypes`, and returns `{ kind: 'union', failures }` when all members fail; `maybeStringify` throws `TypeError` for object/array values matching no subtype (`[union.ts:UnionType]`).
-   `unknown` accepts every value unconditionally (`basicType: 'mixed'`); `unknownRecord` accepts only `basicType(input) === 'object'`; `unknownArray` accepts only `Array.isArray(input)` and autocasts via `castArray` (`[unknown.ts:unknown]`, `[unknown.ts:unknownRecord]`, `[unknown.ts:unknownArray]`).

## Side Effects

-   Module evaluation mutates prototypes via `define(...)` (`Object.defineProperty`):
    -   `ArrayType.prototype`: `autoCaster`, `basicType`, `createAutoCastAllType` (`[array.ts:ArrayType]`).
    -   `InterfaceType.prototype`: `basicType`, `createAutoCastAllType` (`[interface.ts:InterfaceType]`).
    -   `IntersectionType.prototype`: `basicType`, `createAutoCastAllType` (`[intersection.ts:IntersectionType]`).
    -   `KeyofType.prototype`: `autoCaster`, `basicType` (`[keyof.ts:KeyofType]`).
    -   `LiteralType.prototype`: `autoCaster` (`[literal.ts:LiteralType]`).
    -   `RecordType.prototype`: `basicType`, `createAutoCastAllType` (`[record.ts:RecordType]`).
    -   `UnionType.prototype`: `createAutoCastAllType` (`[union.ts:UnionType]`).
-   Module evaluation mutates `BaseObjectLikeTypeImpl.prototype.and` (`[intersection.ts:BaseObjectLikeTypeImpl.prototype.and]`) and `BaseTypeImpl.prototype.or` (`[union.ts:BaseTypeImpl.prototype.or]`), replacing stubs defined in `../base-type.ts`.
-   Importing `index.ts` (or `../index.ts`) evaluates all type modules and triggers the prototype mutations above (`[index.ts:export *]`).
-   `IntersectionType` constructor / `intersection()` calls `console.warn(...)` via `checkOverlap` when intersected types share property keys with non-identical `Type` instances (`[intersection.ts:checkOverlap]`).
-   `string` / `pattern` validations reset `pattern.lastIndex = 0` in place when `pattern.global || pattern.sticky` (`[string.ts:string]`, `[string.ts:pattern]`).

## Verification

-   Run: `npm test`
