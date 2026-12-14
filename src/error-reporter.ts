import type { StandardSchemaV1 } from '@standard-schema/spec';
import type { BaseObjectLikeTypeImpl, BaseTypeImpl } from './base-type';
import type { BasicType, Failure, FailureDetails, LiteralValue, OneOrMore, ValidationDetails } from './interfaces';
import { an, basicType, castArray, checkOneOrMore, humanList, isSingle, plural, printKey, printPath, printValue, remove } from './utils';

const BULLETS = ['-', '•', '‣', '◦'];
const DEFAULT_BULLET = '*';

/**
 * Creates an human-readable error report of the given failure.
 *
 * @param root - the failure to report
 */
export function reportError(root: Failure, level = -1, omitInput?: boolean): string {
    const childLevel = level + 1;
    // Make sure we get errors breadth first without mutating `root.details`:
    const details = checkOneOrMore(
        (omitInput ? root.details.map(d => (!d.path ? { ...d, omitInput: true } : d)) : [...root.details]).sort(detailSorter),
    );

    if (details.length === 1 && !('parserInput' in root)) {
        const [detail] = details;
        const ctx = detail.context ? `${detail.context} of ` : '';
        const msg = detail.path
            ? `error in [${root.type.name}] at ${ctx}<${printPath(detail.path)}>: `
            : root.type.name !== detail.type.name || prependWithTypeName(detail)
            ? `error in ${ctx}[${root.type.name}]: `
            : '';
        return msg + detailMessage(detail, childLevel);
    }

    let msg = `errors in [${root.type.name}]:`;
    !omitInput && 'parserInput' in root && (msg += reportInput(root, childLevel));
    return msg + reportDetails(details, childLevel);
}

/** Maps the top-level failure details to individual issues in the StandardSchema format. */
export function mapFailureToStandardIssues(root: Failure): readonly StandardSchemaV1.Issue[] {
    return [...root.details].sort(detailSorter).map(detail => ({ message: detailMessage(detail, 0), path: detail.path }));
}

function reportDetails(details: FailureDetails[], level: number) {
    const missingProps = new Map<string, OneOrMore<FailureDetails & { kind: 'missing property' }>>();
    for (const detail of details) {
        if (detail.kind === 'missing property') {
            const path = detail.path ? printPath(detail.path) : '';
            const existing = missingProps.get(path);
            if (existing) {
                existing.push(detail);
            } else {
                missingProps.set(path, [detail]);
            }
        }
    }
    const bullet = newBullet(level);
    let msg = '';
    for (const [path, missingPropDetails] of missingProps) {
        msg += `${bullet} `;
        if (path) {
            msg += `at <${path}>: `;
        }
        msg += missingPropertyMessage(missingPropDetails);
    }
    const otherDetails = details.filter(d => d.kind !== 'missing property');
    for (const detail of otherDetails) {
        msg += `${bullet} ${detailMessageWithContext(detail, level)}`;
    }
    return msg;
}

function reportInput(failure: Failure | FailureDetails, level: number) {
    return `\n${indent(level)}(${maybePrintInputValue(failure, '')})`;
}

function newBullet(level: number) {
    return `${level ? '\n' : '\n\n'}${indent(level)}${BULLETS[level] || DEFAULT_BULLET}`;
}

function indent(level: number) {
    return '  '.repeat(level);
}

function detailMessageWithContext(detail: FailureDetails, level: number) {
    return (
        (detail.context ? `in ${detail.context}` : '') +
        (detail.context && detail.path ? ' ' : '') +
        (detail.path ? `at <${printPath(detail.path)}>` : '') +
        (detail.context || detail.path ? ': ' : '') +
        detailMessage(detail, level)
    );
}

function detailMessage(detail: FailureDetails, level: number): string {
    switch (detail.kind) {
        case undefined:
            return `expected ${an(`[${detail.type.name}]`)}${maybePrintInputValue(detail)}`;
        case 'missing property':
            return missingPropertyMessage([detail]);
        case 'invalid key': {
            const msg: string = isSingle(detail.failure.details)
                ? detailMessageWithContext(detail.failure.details[0], level + 1)
                : reportDetails(detail.failure.details, level + 1);
            return `key <${printKey(detail.property)}> is invalid: ${msg}`;
        }
        case 'invalid literal':
            return Array.isArray(detail.expected)
                ? `expected one of the literals ${humanList(detail.expected, 'or', printValue)}${maybePrintInputValue(detail)}`
                : `expected the literal ${printValue(detail.expected)}${maybePrintInputValue(detail)}`;
        case 'invalid basic type': {
            const expected = printBasicTypeAndValue(detail.expected, 'expectedValue' in detail ? printValue(detail.expectedValue) : '');
            const printedValue = printValue(detail.input);
            const got = printBasicTypeAndValue(basicType(detail.input), printedValue);
            return `expected ${expected}, got ${got}${maybePrintParserInput(detail, printedValue)}`;
        }
        case 'input out of range':
            switch (detail.violation) {
                case 'multipleOf':
                    switch (detail.config.multipleOf) {
                        case undefined:
                            return `violated an unknown "multipleOf" rule${maybePrintInputValue(detail)}`;
                        case 1:
                            return `expected a whole number${maybePrintInputValue(detail)}`;
                        default:
                            return `expected a multiple of ${detail.config.multipleOf}${maybePrintInputValue(detail)}`;
                    }
                case 'min':
                    switch (detail.config.minExclusive) {
                        case undefined:
                            break;
                        case 0:
                            return `expected a positive number${maybePrintInputValue(detail)}`;
                        default:
                            return `expected a number greater than ${detail.config.minExclusive}${maybePrintInputValue(detail)}`;
                    }
                    switch (detail.config.min) {
                        case undefined:
                            return `input too low${maybePrintInputValue(detail)}`;
                        case 0:
                            return `expected a non-negative number${maybePrintInputValue(detail)}`;
                        default:
                            return `expected the number ${detail.config.min} or greater${maybePrintInputValue(detail)}`;
                    }
                case 'max':
                    switch (detail.config.maxExclusive) {
                        case undefined:
                            break;
                        case 0:
                            return `expected a negative number${maybePrintInputValue(detail)}`;
                        default:
                            return `expected a number less than ${detail.config.maxExclusive}${maybePrintInputValue(detail)}`;
                    }
                    switch (detail.config.max) {
                        case undefined:
                            return `input too high${maybePrintInputValue(detail)}`;
                        case 0:
                            return `expected a non-positive number${maybePrintInputValue(detail)}`;
                        default:
                            return `expected the number ${detail.config.max} or less${maybePrintInputValue(detail)}`;
                    }
            }
        case 'length out of range': {
            let leastMost, amount;
            switch (detail.violation) {
                case 'minLength':
                    leastMost = 'least';
                    amount = detail.config.minLength;
                    break;
                case 'maxLength':
                    leastMost = 'most';
                    amount = detail.config.maxLength;
                    break;
            }
            const thing = detail.type.basicType === 'string' ? 'character' : 'element';
            return amount == null
                ? `number of ${thing}s out of range${maybePrintInputValue(detail)}`
                : `expected at ${leastMost} ${amount} ${plural(amount, thing)}${maybePrintInputValue(detail)}`;
        }
        case 'pattern mismatch':
            return detail.config.pattern
                ? `expected a string matching pattern ${detail.config.pattern.toString()}${maybePrintInputValue(detail)}`
                : `input does not match expected pattern${maybePrintInputValue(detail)}`;
        case 'union':
            return unionMessage(detail, level);
        case 'custom message':
            return `${detail.message}${maybePrintInputValue(detail)}`;
    }
}

function maybePrintInputValue(details: FailureDetails | Failure, separator = ', ') {
    if ('omitInput' in details && details.omitInput) {
        return '';
    }
    const printedValue = printValue(details.input);
    return `${separator}got: ${printedValue}${maybePrintParserInput(details, printedValue)}`;
}

function maybePrintParserInput(details: FailureDetails | Failure, printedValue: string) {
    if ('parserInput' in details) {
        const printedParserInput = printValue(details.parserInput);
        if (printedParserInput !== printedValue) return `, parsed from: ${printedParserInput}`;
    }
    return '';
}

function printBasicTypeAndValue(bt: BasicType | BasicType[], printedValue?: string) {
    const bts = castArray(bt);
    const [first] = bts;
    return `${humanList(bts, 'or', an)}${printedValue && printedValue !== first ? ` (${printedValue})` : ''}`;
}

function prependWithTypeName(detail: FailureDetails) {
    return (
        detail.context ||
        (detail.kind &&
            (detail.kind !== 'invalid literal' || Array.isArray(detail.expected)) &&
            (detail.kind !== 'invalid basic type' || !('expectedValue' in detail)))
    );
}

function missingPropertyMessage(details: OneOrMore<FailureDetails & { kind: 'missing property' }>) {
    return `missing ${plural(details, 'property', 'properties')} ${humanList(
        details,
        'and',
        d => `<${printKey(d.property)}> [${d.type.name}]`,
    )}${maybePrintInputValue(details[0])}`;
}

function unionMessage(detail: FailureDetails & { kind: 'union' }, level: number): string {
    const messages: string[] = [];
    const failureBase: ValidationDetails = { type: detail.type, input: detail.input };
    const remainingFailures = detail.failures.slice();
    const remainingTopLevelFailures = remove(remainingFailures, isTopLevelFailure);
    const wrongBasicTypes = remove(remainingTopLevelFailures, hasKind('invalid basic type'));
    if (wrongBasicTypes.length === detail.failures.length) {
        // only wrong basic types, no need for additional details here...
        return printDetails({
            ...failureBase,
            kind: 'invalid basic type',
            expected: [...new Set(wrongBasicTypes.flatMap(d => d.details[0].expected))].sort(),
        });
    }
    // otherwise, add a "disregarded N union-subtypes because of wrong basic type"-message.
    if (wrongBasicTypes.length) {
        messages.push(
            `disregarded ${wrongBasicTypes.length} ${plural(wrongBasicTypes, 'union-subtype')} that ${plural(
                wrongBasicTypes,
                'does',
                'do',
            )} not accept ${an(basicType(detail.input))}`,
        );
    }
    // now, we have processed wrongBasicTypes, all our failures are now in `remainingFailures` and `remainingTopLevelFailures`
    if (!remainingFailures.length) {
        // apparently only top-level failures...
        if (isSingle(remainingTopLevelFailures)) {
            return printDetails(remainingTopLevelFailures[0].details, `union element [${remainingTopLevelFailures[0].type.name}]`);
        }
        if (remainingTopLevelFailures.every(hasKind('invalid literal'))) {
            return printDetails({
                ...failureBase,
                kind: 'invalid literal',
                expected: remainingTopLevelFailures.flatMap(f => f.details[0].expected),
                context: 'subset of union',
            });
        }
    }
    // ok, put our unhandled top-level failures back in `remainingFailures` and try a different strategy
    remainingFailures.unshift(...remainingTopLevelFailures);

    // we ignore all other errors from union-elements that have a mismatched discriminator
    const mismatchedDiscriminators = remove(remainingFailures, hasDiscriminatorMismatch).map(fail => {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        const detail = fail.details.find(isDiscriminatorMismatchForType(fail.type))!;
        return { type: fail.type, path: detail.path, detail };
    });
    if (!remainingFailures.length) {
        // only mismatched discriminators left
        for (const mismatch of mismatchedDiscriminators) {
            const requiredValues = humanList(getRequiredDiscriminatorValues(mismatch.detail), 'or', printValue);
            messages.push(
                `[${mismatch.type.name}] requires <${printPath(mismatch.path)}> to be ${requiredValues}${maybePrintInputValue(
                    mismatch.detail,
                )}`,
            );
        }
        return printDetails(customMessage('every subtype of union has at least one discriminator mismatch'));
    }

    // the failures in remainingFailures are now failures that have correct basic type and no discriminator-mismatch
    if (mismatchedDiscriminators.length) {
        const mismatchedDiscriminatorPaths = [...new Set(mismatchedDiscriminators.map(d => printPath(d.path)))];
        messages.push(
            `disregarded ${mismatchedDiscriminators.length} ${plural(
                mismatchedDiscriminators,
                'union-subtype',
            )} due to a mismatch in values of ${plural(mismatchedDiscriminatorPaths, 'discriminator')} ${humanList(
                mismatchedDiscriminatorPaths,
                'and',
                p => `<${p}>`,
            )}`,
        );
    }
    if (isSingle(remainingFailures) && !('parserInput' in detail)) {
        return printDetails(remainingFailures[0].details, `union element [${remainingFailures[0].type.name}]`);
    }

    const bullet = newBullet(level + 1);
    return (
        detailMessageWithContext(customMessage('failed every element in union:'), level + 1) +
        reportInput(detail, level) +
        remainingFailures.map(f => `${bullet} ${reportError(f, level + 1, true)}`).join('') +
        printMessages()
    );

    function printDetails(details: FailureDetails | FailureDetails[], context?: string) {
        if (Array.isArray(details) && isSingle(details)) {
            [details] = details;
        }
        if (context) {
            const addContext = (d: FailureDetails): FailureDetails => ({
                ...d,
                context: d.context ? `${context} (${d.context})` : context,
            });
            details = Array.isArray(details) ? details.map(addContext) : addContext(details);
        }
        return (
            (Array.isArray(details) ? reportDetails(details, level + 1) : detailMessageWithContext(details, level + 1)) + printMessages()
        );
    }

    function printMessages() {
        return messages.length ? reportDetails(messages.map(customMessage), level + 1) : '';
    }

    function customMessage(message: string): FailureDetails {
        return { ...failureBase, kind: 'custom message', message, omitInput: true };
    }
}

function isTopLevelFailure(fail: Failure): fail is Failure & { details: [FailureDetails] } {
    return fail.details.length === 1 && !fail.details[0].path;
}

function hasDiscriminatorMismatch(fail: Failure) {
    return fail.details.some(isDiscriminatorMismatchForType(fail.type));
}

function isDiscriminatorMismatchForType(type: BaseTypeImpl<unknown> | BaseObjectLikeTypeImpl<unknown>) {
    const possibleDiscriminatorPaths = 'possibleDiscriminators' in type && type.possibleDiscriminators.map(d => printPath(d.path));
    return (
        detail: FailureDetails,
    ): detail is FailureDetails & { path: PropertyKey[]; kind: 'invalid literal' | 'invalid basic type' | 'union' } =>
        !!possibleDiscriminatorPaths &&
        !!detail.path?.length &&
        (detail.kind === 'invalid literal' ||
            (detail.kind === 'invalid basic type' && ('expectedValue' in detail || !!detail.type.enumerableLiteralDomain)) ||
            (detail.kind === 'union' && !!detail.type.enumerableLiteralDomain)) &&
        possibleDiscriminatorPaths.includes(printPath(detail.path));
}

function getRequiredDiscriminatorValues(
    detail: FailureDetails & { kind: 'invalid literal' | 'invalid basic type' | 'union' },
): LiteralValue[] {
    if (detail.kind === 'invalid literal') {
        return Array.isArray(detail.expected) ? detail.expected : [detail.expected];
    }
    if (detail.kind === 'invalid basic type' && 'expectedValue' in detail) {
        return [detail.expectedValue];
    }
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- guaranteed by isDiscriminatorMismatchForType
    return [...detail.type.enumerableLiteralDomain!];
}

function hasKind<K extends FailureDetails['kind']>(kind: K) {
    return (failure: Failure & { details: [FailureDetails] }): failure is Failure & { details: [FailureDetails & { kind: K }] } =>
        failure.details[0].kind === kind;
}

function detailSorter(a: FailureDetails, b: FailureDetails) {
    return (a.path?.length || 0) - (b.path?.length || 0);
}
