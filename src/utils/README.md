# Utilities (`src/utils`)

## Overview

Internal utility modules for `@skunkteam/types` providing array/object collection helpers, prototype property definition helpers, validation failure and custom-message builders, value/path/type formatting utilities, JSON stringifiers, and TypeScript type guards. Most symbols are internal to `src/`, while `printKey`, `printPath`, `printValue`, `checkOneOrMore`, and `isOneOrMore` are re-exported at the package root (`../index.ts`).

## Interface

-   Barrel module re-exporting all exports from `./collection-utils`, `./define`, `./failure-utils`, `./print-utils`, `./stringifiers`, and `./type-utils` (`[index.ts:collection-utils]`, `[index.ts:define]`, `[index.ts:failure-utils]`, `[index.ts:print-utils]`, `[index.ts:stringifiers]`, `[index.ts:type-utils]`).
-   **Package-root re-exports (via `../index.ts`)**:
    -   `printValue(input: unknown, budget?: number, visited?: Set<unknown>): string` — formats an unknown value within an approximate character budget while detecting circular references (`[print-utils.ts:printValue]`).
    -   `printPath(path: ReadonlyArray<PropertyKey>): string` — formats a `PropertyKey` path using dot notation for valid identifier strings and bracket notation otherwise (`[print-utils.ts:printPath]`).
    -   `printKey(key: string): string` — returns `key` unquoted if it is a valid identifier or JSON-stringified via `stringStringify` otherwise (`[print-utils.ts:printKey]`).
    -   `isOneOrMore<T>(arr: T[]): arr is OneOrMore<T>` — type guard narrowing `arr` to `OneOrMore<T>` when `arr.length > 0` (`[type-utils.ts:isOneOrMore]`).
    -   `checkOneOrMore<T>(arr: T[]): OneOrMore<T>` — asserts `arr.length > 0` (throwing if empty) and returns `arr` as `OneOrMore<T>` (`[type-utils.ts:checkOneOrMore]`).
-   **Collection helpers (internal to `src/`)**:
    -   `castArray<T>(input: undefined | T | T[] | Iterable<T>): T[]` — converts `undefined`, a single value, an array, or an `Iterable<T>` into an array (`[collection-utils.ts:castArray]`).
    -   `decodeOptionalName<Rest extends unknown[]>(args: [string, ...Rest] | Rest): [string | undefined, ...Rest]` — extracts an optional leading string name from `args` (`[collection-utils.ts:decodeOptionalName]`).
    -   `decodeOptionalOptions<Options extends { name?: string | null }, OtherParam>(args)` — normalizes an optional `name` string or `options` object argument into `[Partial<Options>, OtherParam]` (`[collection-utils.ts:decodeOptionalOptions]`).
    -   `partition<Base, Filtered extends Base>(array: readonly Base[], filter)` — partitions `array` in a single non-mutating pass into `[matched, remaining]` (`[collection-utils.ts:partition]`).
    -   `remove<Base, Filtered extends Base>(array: Base[], filter)` — removes matching elements from `array` in-place and returns the removed elements (`[collection-utils.ts:remove]`).
    -   `setOwnProperty(target: object, key: PropertyKey, value: unknown): void` — safely defines/assigns own enumerable property `key` on `target` without triggering `Object.prototype.__proto__` (`[collection-utils.ts:setOwnProperty]`).
    -   `assignOwnProperties<T extends Record<PropertyKey, unknown>>(target: T, ...sources: object[]): T` — safely copies own enumerable string properties from `sources` into `target` via `setOwnProperty` (`[collection-utils.ts:assignOwnProperties]`).
    -   `transpose<T extends Record<string, string>>(obj: T): Transposed<T>` — inverts string keys and values of `obj` using `setOwnProperty` (`[collection-utils.ts:transpose]`).
    -   `mapValues<T extends Record<string, unknown>, R>(obj: T, mapper: (value: T[keyof T]) => R): Record<keyof T, R>` — maps own enumerable property values of `obj` using `mapper` (`[collection-utils.ts:mapValues]`).
-   **Prototype helper (internal to `src/`)**:
    -   `define<Constructor extends new (...args: any) => any, const Key extends string>(constructor: Constructor, key: Key, value: InstanceType<Constructor>[Key]): void` — defines a configurable property on `constructor.prototype` (`[define.ts:define]`).
-   **Failure helpers (internal to `src/`)**:
    -   `prependPathToDetails(failure: Failure, key: PropertyKey): OneOrMore<FailureDetails>` — prepends `key` to each detail's path in `failure.details` (`[failure-utils.ts:prependPathToDetails]`).
    -   `prependContextToDetails(failure: Failure, context: string): OneOrMore<FailureDetails>` — prepends `context` to pathless details in `failure.details` (`[failure-utils.ts:prependContextToDetails]`).
    -   `addParserInputToResult<T>(result: Result<T>, parserInput: unknown): Result<T>` — attaches `parserInput` to a `Failure` result or its pathless `FailureDetails` (`[failure-utils.ts:addParserInputToResult]`).
    -   `evalCustomMessage<T, E>(message: CustomMessage<T, E>, input: T, explanation: E): MessageDetails | string | false` — evaluates a string or callback `CustomMessage` into a string, a `'custom message'` `MessageDetails` object, or `false` (`[failure-utils.ts:evalCustomMessage]`).
    -   `evalAdditionalChecks<K extends string, T>(results: Record<K, boolean>, customMessage, input: T, defaultMessage): (string | MessageDetails)[]` — builds failure messages for `false` entries in `results` (`[failure-utils.ts:evalAdditionalChecks]`).
-   **Print helpers (internal to `src/`)**:
    -   `an(name: string): string` — prepends guessed English indefinite article (`'a'` or `'an'`) before `name` (`[print-utils.ts:an]`).
    -   `humanList<T>(input: T[], lastSeparator: 'and' | 'or', map?: (i: T) => string): string` — joins mapped items with commas and `lastSeparator` before the final item (`[print-utils.ts:humanList]`).
    -   `plural(amount: { length: number } | number, thing: string, things?: string): string` — returns singular `thing` when count is `1` or plural `things` otherwise (`[print-utils.ts:plural]`).
    -   `defaultObjectRep(propsInfo: PropertiesInfo): string` — renders an object type representation string from `PropertiesInfo` (`[print-utils.ts:defaultObjectRep]`).
    -   `bracketsIfNeeded(name: string, ...allowedSeparators: ('|' | '&')[]): string` — wraps `name` in parentheses unless it is a valid identifier or passes balanced bracket/separator checks (`[print-utils.ts:bracketsIfNeeded]`).
    -   `wrapperName(obj: { name: string; isDefaultName: boolean }, wrapper: string): string | undefined` — returns `` `${wrapper}<${bracketsIfNeeded(obj.name, '&', '|')}>` `` when `obj.isDefaultName` is `false`, or `undefined` otherwise (`[print-utils.ts:wrapperName]`).
-   **Stringifier helpers (internal to `src/`)**:
    -   `defaultStringify(valueType: BasicType | 'mixed', value: unknown, name: string): string | undefined` — returns a JSON string or `undefined` for primitive/ignored `BasicType` values, throwing on `'object'`, `'array'`, or `'mixed'` (`[stringifiers.ts:defaultStringify]`).
    -   `numberStringify(value: number): string` — returns `value.toString()` for finite numbers or `'null'` otherwise (`[stringifiers.ts:numberStringify]`).
    -   `booleanStringify(value: boolean): string` — returns `'true'` or `'false'` (`[stringifiers.ts:booleanStringify]`).
    -   `NEEDS_ESCAPE: RegExp` — `/[\u0000-\u001f\u0022\u005c\ud800-\udfff]/` matching characters requiring JSON escaping (`[stringifiers.ts:NEEDS_ESCAPE]`).
    -   `stringStringify(value: string): string` — wraps `value` in double quotes directly when `!NEEDS_ESCAPE.test(value)` or delegates to `fallbackStringify` (`[stringifiers.ts:stringStringify]`).
    -   `fallbackStringify(value: unknown): string` — delegates serialization to `JSON.stringify(value)` (`[stringifiers.ts:fallbackStringify]`).
    -   `interfaceStringify(propsArray: ReadonlyArray<[string, PropertyInfo]>, value: Record<string, unknown>): string` — serializes defined properties of `value` via `PropertyInfo.type.maybeStringify` into a JSON object string (`[stringifiers.ts:interfaceStringify]`).
-   **Type-guard helpers (internal to `src/`)**:
    -   `isSingle<T>(arr: T[]): arr is [T]` — type guard narrowing `arr` to `[T]` when `arr.length === 1` (`[type-utils.ts:isSingle]`).
    -   `hasOwnProperty<Key extends PropertyKey>(obj: object, key: Key): obj is Record<Key, unknown>` — type guard checking `Object.prototype.hasOwnProperty.call(obj, key)` (`[type-utils.ts:hasOwnProperty]`).
    -   `isValidIdentifier(s: string): boolean` — tests `s` against `/^[a-z_$][a-z_$0-9]*$/i` (`[type-utils.ts:isValidIdentifier]`).
    -   `basicType(value: unknown): BasicType` — classifies `value`, returning `'null'` for `null`, `'array'` for `Array.isArray(value)`, or `typeof value` otherwise (`[type-utils.ts:basicType]`).
    -   `isFailure(result: Result<unknown>): result is Failure` — type guard returning `!result.ok` (`[type-utils.ts:isFailure]`).
    -   `basicTypeChecker(expected: BasicType): (input: unknown) => ValidationResult` — returns a validator returning `true` when `basicType(input) === expected` or `{ kind: 'invalid basic type', expected }` otherwise (`[type-utils.ts:basicTypeChecker]`).
    -   `metadataDescriptors(type: BaseTypeImpl<any, any>)` — extracts `customValidators` and `typeParser` property descriptors for derived-type construction (`[type-utils.ts:metadataDescriptors]`).
    -   `coerceToString(input: unknown): string | typeof autoCastFailure` — safely coerces non-nullish, non-symbol values to string, returning `autoCastFailure` on failure (`[type-utils.ts:coerceToString]`).

## Invariants

-   `castArray` always returns an array: `[]` for `undefined`, `input` if `Array.isArray(input)`, `[...input]` for non-null objects with `Symbol.iterator`, or `[input]` otherwise (`[collection-utils.ts:castArray]`).
-   `decodeOptionalName` enforces a leading `string | undefined` tuple element by checking `typeof args[0] === 'string'` and prepending `undefined` otherwise (`[collection-utils.ts:decodeOptionalName]`).
-   `decodeOptionalOptions` normalizes 1-arg or leading-string 2-arg tuples into `[Partial<Options>, OtherParam]` with `{}` or `{ name }` (`[collection-utils.ts:decodeOptionalOptions]`).
-   `remove` increments its loop index only when `!filter(element)` so in-place `array.splice(i, 1)` does not skip elements; `partition` iterates `array` once without mutation (`[collection-utils.ts:remove]`, `[collection-utils.ts:partition]`).
-   `define` installs properties on `constructor.prototype` with descriptor `{ configurable: true, value }` (`writable` and `enumerable` default to `false`) (`[define.ts:define]`).
-   `prependPathToDetails`, `prependContextToDetails`, and `addParserInputToResult` enforce non-empty `OneOrMore<FailureDetails>` outputs via `checkOneOrMore(...)` (`[failure-utils.ts:prependPathToDetails]`, `[failure-utils.ts:prependContextToDetails]`, `[failure-utils.ts:addParserInputToResult]`).
-   `prependContextToDetails` modifies only pathless details and avoids duplicate prefixing if `d.context` already starts with `context` (`[failure-utils.ts:prependContextToDetails]`).
-   `addParserInputToResult` returns `Success` results unchanged; on `Failure` results, attaches `parserInput` at the top level when every detail has a path, otherwise only on pathless details (`[failure-utils.ts:addParserInputToResult]`).
-   `evalCustomMessage` returns `false` for empty string messages or falsy callback results, and `{ kind: 'custom message', message: result, omitInput: true }` for non-empty callback strings (`[failure-utils.ts:evalCustomMessage]`).
-   `evalAdditionalChecks` preserves `Object.keys(results)` order; non-object `customMessage` collapses all violations into `[combinedMessage]` when truthy, whereas an object `customMessage` falls back per violation to `defaultMessage(v)` (`[failure-utils.ts:evalAdditionalChecks]`).
-   `printValue` defaults `budget` to `50` (approximate hint), detects circular ancestor object/array references via `visited: Set<unknown>` returning `'[circular]'` (deleting on exit for DAG safety), formats objects as plain records only when `typeof input.toString !== 'function' || input.toString === Object.prototype.toString`, and returns `'[unprintable]'` if inspection throws (`[print-utils.ts:printValue]`).
-   `truncateString` truncates only when `str.length > 6 && str.length > budget`, using `pieceSize = Math.max(Math.floor(budget / 2) - 4, 1)` on each side of `' .. '` (`[print-utils.ts:truncateString]`).
-   `truncateArray` returns `'..'` when `budget <= 0`, always formats the first element, and stops with `', ..'` once remaining budget `<= 5` (`[print-utils.ts:truncateArray]`).
-   `printPath` uses dot notation only for string segments satisfying `isValidIdentifier` (no leading dot on the first segment) and bracketed `printValue` otherwise (`[print-utils.ts:printPath]`).
-   `printKey` keeps `key` unquoted if and only if `isValidIdentifier(key)` is `true` (`[print-utils.ts:printKey]`).
-   `an` tests `AN_RULES` regexes in array order and falls back to `` `a ${name}` `` if none match (`[print-utils.ts:AN_RULES]`, `[print-utils.ts:an]`).
-   `humanList` returns `''` for empty arrays, the single mapped item for length `1`, and comma-joined prefix + `lastSeparator` + final item for length `>= 2` (`[print-utils.ts:humanList]`).
-   `wrapperName` returns `undefined` whenever `obj.isDefaultName` is `true` (`[print-utils.ts:wrapperName]`).
-   `bracketsIfNeeded` requires `isValidIdentifier(name)` or `evalBrackets`/`evalString` validation: balanced `[]`, `{}`, `()`, `<>` groups, terminated single- or double-quoted strings respecting backslash escapes, no trailing characters outside brackets after a bracket group, and top-level separators restricted to non-empty `allowedSeparators` with at most one separator between tokens (`[print-utils.ts:bracketsIfNeeded]`, `[print-utils.ts:evalBrackets]`, `[print-utils.ts:evalString]`).
-   `defaultStringify` does not runtime-check `value` against `valueType` and throws `Error('stringify not supported on type ' + name)` for `'object'`, `'array'`, and `'mixed'` (`[stringifiers.ts:defaultStringify]`).
-   `numberStringify` guards non-finite numbers via `Number.isFinite(value)`, returning `'null'` for `NaN` and infinities (`[stringifiers.ts:numberStringify]`).
-   `stringStringify` skips `JSON.stringify` only when `!NEEDS_ESCAPE.test(value)` (disallowing `U+0000`–`U+001F`, `"`, `\`, and `U+D800`–`U+DFFF`) (`[stringifiers.ts:NEEDS_ESCAPE]`, `[stringifiers.ts:stringStringify]`).
-   `interfaceStringify` checks `hasOwnProperty(value, key)`, preserves `propsArray` iteration order, and omits missing properties or properties whose value is `undefined` or whose `type.maybeStringify(propValue)` is falsy (`[stringifiers.ts:interfaceStringify]`).
-   `checkOneOrMore` throws `Error('expected at least one element, got nothing')` if `!isOneOrMore(arr)` (`arr.length === 0`) (`[type-utils.ts:checkOneOrMore]`, `[type-utils.ts:isOneOrMore]`).
-   Type guards enforce explicit structural checks: `isOneOrMore` (`arr.length > 0`), `isSingle` (`arr.length === 1`), `hasOwnProperty` (`Object.prototype.hasOwnProperty.call`), `isValidIdentifier` (`/^[a-z_$][a-z_$0-9]*$/i`), `basicType` (`'null'` and `'array'` before `typeof`), and `isFailure` (`!result.ok`) (`[type-utils.ts:isOneOrMore]`, `[type-utils.ts:isSingle]`, `[type-utils.ts:hasOwnProperty]`, `[type-utils.ts:isValidIdentifier]`, `[type-utils.ts:basicType]`, `[type-utils.ts:isFailure]`).

## Side Effects

-   `remove` mutates its input array argument in-place via `array.splice(i, 1)` (`[collection-utils.ts:remove]`).
-   `partition` does not mutate its input array and allocates two new arrays in a single pass (`[collection-utils.ts:partition]`).
-   `define` mutates `constructor.prototype` via `Object.defineProperty(constructor.prototype, key, { configurable: true, value })` (`[define.ts:define]`).
-   `printValue` tracks active ancestors in `visited: Set<unknown>` (deleting `input` in `finally` on exit so shared DAG nodes do not print `[circular]`) and catches unprintable getters/`toString` errors as `'[unprintable]'` (`[print-utils.ts:printValue]`).
-   `PeekableIterator` (internal helper instantiated per call inside `bracketsIfNeeded`) mutates its `current`/`next` fields and advances its underlying iterator via `this.iter.next()` (`[print-utils.ts:PeekableIterator]`, `[print-utils.ts:bracketsIfNeeded]`).

## Verification

-   Run: `npm test`
