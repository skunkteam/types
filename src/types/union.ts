import { autoCastAll, wrapAutoCastAll } from '../autocast';
import { BaseObjectLikeTypeImpl, BaseTypeImpl, createType } from '../base-type';
import type {
    BasicType,
    LiteralValue,
    OneOrMore,
    PossibleDiscriminator,
    Properties,
    PropertiesInfo,
    Result,
    TypeImpl,
    TypeOf,
    ValidationOptions,
    Visitor,
} from '../interfaces';
import {
    an,
    assignOwnProperties,
    basicType,
    bracketsIfNeeded,
    decodeOptionalName,
    defaultStringify,
    define,
    hasOwnProperty,
    printPath,
    setOwnProperty,
    wrapperName,
} from '../utils';

/**
 * The implementation behind types created with {@link union} and {@link BaseTypeImpl.or}.
 */
export class UnionType<
    Types extends OneOrMore<BaseTypeImpl<unknown>>,
    ResultType extends TypeOf<Types[number]> = TypeOf<Types[number]>,
> extends BaseObjectLikeTypeImpl<ResultType> {
    /** {@inheritdoc BaseTypeImpl.name} */
    readonly name: string;
    /** {@inheritdoc BaseObjectLikeTypeImpl.isDefaultName} */
    readonly isDefaultName: boolean;
    /** {@inheritdoc BaseTypeImpl.basicType} */
    readonly basicType = analyzeBasicType(this.types);
    /** {@inheritdoc BaseTypeImpl.typeConfig} */
    readonly typeConfig: undefined;

    constructor(
        readonly types: Types,
        name?: string,
    ) {
        super();
        this.isDefaultName = !name;
        this.name = name || types.map(type => bracketsIfNeeded(type.name, '|')).join(' | ');
    }

    readonly collapsedTypes = this.types.flatMap(type =>
        type instanceof UnionType && !type['customValidators'].length && !type['typeParser'] ? (type.collapsedTypes as Types) : type,
    ) as Types;
    /** {@inheritdoc BaseObjectLikeTypeImpl.propsInfo} */
    readonly propsInfo = analyzePropsInfo(this.types);
    /** {@inheritdoc BaseObjectLikeTypeImpl.props} */
    readonly props = propsInfoToProps(this.propsInfo);
    /** {@inheritdoc BaseObjectLikeTypeImpl.possibleDiscriminators} */
    readonly possibleDiscriminators: readonly PossibleDiscriminator[] = analyzePossibleDiscriminators(this.collapsedTypes);
    /** {@inheritdoc BaseTypeImpl.enumerableLiteralDomain} */
    override readonly enumerableLiteralDomain = analyzeEnumerableLiteralDomain(this.types);

    /** {@inheritdoc BaseTypeImpl.typeValidator} */
    protected typeValidator(input: unknown, options: ValidationOptions): Result<ResultType> {
        // Fast path:
        const optimisticType = this.findApplicableSubtype(input);
        const optimisticResult = optimisticType?.validate(input, options);
        if (optimisticResult?.ok) return this.createResult(input, optimisticResult.value, true);

        // Slower to evaluate the rest of the sub-types.
        const failures = optimisticResult ? [optimisticResult] : [];
        for (const type of this.collapsedTypes) {
            if (type === optimisticType) continue;
            const result = type.validate(input, options);
            if (result.ok) return this.createResult(input, result.value, true);

            failures.push(result);
        }
        return this.createResult(input, undefined, { kind: 'union', failures });
    }

    /** {@inheritdoc BaseTypeImpl.accept} */
    accept<R>(visitor: Visitor<R>): R {
        return visitor.visitUnionType(this);
    }

    findApplicableSubtype(input: unknown): BaseTypeImpl<unknown> | undefined {
        if (typeof input !== 'object' || !input) return;

        discriminators: for (const { path, mapping } of this.possibleDiscriminators) {
            let value: unknown = input;
            for (const key of path) {
                if (typeof value !== 'object' || !value || !hasOwnProperty(value, key)) continue discriminators;
                value = value[key];
            }
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- mapping is always provided in UnionType
            const found = mapping!.find(m => m.values.includes(value as LiteralValue));
            if (found) return found.type;
        }

        return;
    }

    /** {@inheritdoc BaseTypeImpl.maybeStringify} */
    override maybeStringify(value: ResultType): string | undefined {
        const valueType = this.basicType === 'mixed' ? basicType(value) : this.basicType;
        if (valueType !== 'array' && valueType !== 'object') return defaultStringify(valueType, value, this.name);

        const type =
            // Fast:
            this.findApplicableSubtype(value) ??
            // Slow:
            this.types.find(type => type.is(value));

        if (!type) throw new TypeError('Error during stringify: value is not ' + an(this.name));

        return type.maybeStringify(value);
    }
}

// Defined outside class definition, because TypeScript somehow ends up in a wild-typings-goose-chase that takes
// up to a minute or more. We have to make sure consuming libs don't have to pay this penalty ever.
define(UnionType, 'createAutoCastAllType', function (this: UnionType<OneOrMore<BaseTypeImpl<unknown>>, any>) {
    const types = this.types.map(autoCastAll) as OneOrMore<BaseTypeImpl<unknown>>;
    return wrapAutoCastAll(this, new UnionType(types, wrapperName(this, 'AutoCastAll')));
});

export function union<Types extends OneOrMore<BaseTypeImpl<unknown>>>(
    ...args: [name: string, types: Types] | [types: Types]
): TypeImpl<UnionType<Types>> {
    const [name, types] = decodeOptionalName(args);
    return createType(new UnionType(types, name));
}

function analyzeBasicType(types: OneOrMore<BaseTypeImpl<unknown>>): BasicType | 'mixed' {
    const [first] = types;
    return types.every(t => t.basicType === first.basicType) ? first.basicType : 'mixed';
}

function analyzePropsInfo<Types extends OneOrMore<BaseTypeImpl<unknown> | BaseObjectLikeTypeImpl<unknown>>>(types: Types): PropertiesInfo {
    const [first, ...rest] = types;
    if (!('propsInfo' in first)) return {};
    const result: PropertiesInfo = assignOwnProperties({}, first.propsInfo);
    for (const nextType of rest) {
        if (!('propsInfo' in nextType)) return {};
        for (const [missingKey, propInfo] of Object.entries(result)) {
            if (!hasOwnProperty(nextType.propsInfo, missingKey)) {
                propInfo.optional || setOwnProperty(result, missingKey, { ...propInfo, optional: true });
            }
        }
        for (const [key, { type, optional: nextOptional }] of Object.entries(nextType.propsInfo)) {
            const existing = hasOwnProperty(result, key) ? result[key] : undefined;
            setOwnProperty(result, key, {
                optional: (existing?.optional ?? true) || nextOptional,
                type: existing ? existing.type.or(type) : type,
            });
        }
    }
    return result;
}

function analyzePossibleDiscriminators(
    types: ReadonlyArray<BaseTypeImpl<unknown> | BaseObjectLikeTypeImpl<unknown>>,
): PossibleDiscriminator[] {
    let found: Map<string, Required<PossibleDiscriminator>> | undefined;
    // Generate the intersection (based on path) of all 'possibleDiscriminators' in all object like types in `types`
    for (const type of types) {
        // All object-types have 'possibleDiscriminators' (even if it is empty)
        if ('possibleDiscriminators' in type) {
            const pds: typeof found = new Map();
            for (const { path, values } of type.possibleDiscriminators) {
                pds.set(printPath(path), { path, values, mapping: [{ type, values }] });
            }
            if (!found) {
                found = pds;
            } else {
                for (const [path, thisOne] of found) {
                    const otherOne = pds.get(path);
                    if (otherOne && !otherOne.values.some(value => thisOne.values.includes(value))) {
                        found.set(path, {
                            path: thisOne.path,
                            values: [...thisOne.values, ...otherOne.values],
                            mapping: [...thisOne.mapping, ...otherOne.mapping],
                        });
                    } else {
                        found.delete(path);
                    }
                }
            }
        }
    }
    return found ? [...found.values()] : [];
}

function propsInfoToProps(propsInfo: PropertiesInfo): Properties {
    const result: Properties = {};
    for (const [key, { type }] of Object.entries(propsInfo)) {
        setOwnProperty(result, key, type);
    }
    return result;
}

function analyzeEnumerableLiteralDomain(types: BaseTypeImpl<unknown>[]): Set<LiteralValue> | undefined {
    return types.every(hasEnumerableLiteralDomain) ? new Set(types.flatMap(t => [...t.enumerableLiteralDomain])) : undefined;
}

function hasEnumerableLiteralDomain<T extends BaseTypeImpl<unknown>>(type: T): type is T & { enumerableLiteralDomain: Set<LiteralValue> } {
    return !!type.enumerableLiteralDomain;
}

BaseTypeImpl.prototype.or = function <Other extends BaseTypeImpl<unknown>>(other: Other) {
    return union([this, other]);
};
