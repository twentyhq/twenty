import { isFunction, isNumber } from '@sniptt/guards';

import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { printExpressionNode } from '@/expression/utils/printExpressionNode';
import { type ExpressionEvaluationResult } from '@/types/ExpressionEvaluationResult';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { buildExpressionEvaluationContext } from '@/utils/expression/buildExpressionEvaluationContext';
import { buildExpressionFieldPrinter } from '@/utils/expression/buildExpressionFieldPrinter';
import { compileExpression } from '@/utils/expression/compileExpression';
import { compileExpressionNode } from '@/utils/expression/compileExpressionNode';
import { createExpressionNodeEvaluator } from '@/utils/expression/createExpressionNodeEvaluator';
import { runWithExpressionNow } from '@/utils/expression/internal/runWithExpressionNow';
import { toErroredExpressionEvaluation } from '@/utils/expression/internal/toErroredExpressionEvaluation';
import { parseExpression } from '@/utils/expression/parseExpression';
import { parseExpressionNode } from '@/utils/expression/parseExpressionNode';
import { resolveExpressionFieldReferences } from '@/utils/expression/resolveExpressionFieldReferences';
import { isDefined } from '@/utils/validation/isDefined';
import { compileValidationRuleExpression } from '@/utils/validation-rule/compileValidationRuleExpression';
import { compileValidationRuleExpressionNode } from '@/utils/validation-rule/compileValidationRuleExpressionNode';
import { createValidationRuleExpressionNodeEvaluator } from '@/utils/validation-rule/createValidationRuleExpressionNodeEvaluator';
import { toValidationRuleEvaluationResult } from '@/utils/validation-rule/toValidationRuleEvaluationResult';

const NOW = '2026-09-23T10:00:00.000Z';

const scalarField = ({
  name,
  type,
  universalIdentifier = `uid-${name}`,
}: {
  name: string;
  type: FieldMetadataType;
  universalIdentifier?: string;
}): ExpressionFieldDescriptor => ({ name, type, universalIdentifier });

const FIELDS: ExpressionFieldDescriptor[] = [
  scalarField({ name: 'name', type: FieldMetadataType.TEXT }),
  scalarField({ name: 'nickname', type: FieldMetadataType.TEXT }),
  scalarField({ name: 'employees', type: FieldMetadataType.NUMBER }),
  scalarField({ name: 'score', type: FieldMetadataType.NUMERIC }),
  scalarField({ name: 'isActive', type: FieldMetadataType.BOOLEAN }),
  scalarField({ name: 'closeDate', type: FieldMetadataType.DATE }),
  scalarField({ name: 'createdAt', type: FieldMetadataType.DATE_TIME }),
  scalarField({ name: 'stage', type: FieldMetadataType.SELECT }),
  scalarField({ name: 'tags', type: FieldMetadataType.MULTI_SELECT }),
  scalarField({ name: 'rating', type: FieldMetadataType.RATING }),
  scalarField({ name: 'payload', type: FieldMetadataType.RAW_JSON }),
  scalarField({ name: 'fullName', type: FieldMetadataType.FULL_NAME }),
  scalarField({ name: 'amount', type: FieldMetadataType.CURRENCY }),
  scalarField({ name: 'emails', type: FieldMetadataType.EMAILS }),
  scalarField({ name: 'body', type: FieldMetadataType.RICH_TEXT }),
  scalarField({ name: 'createdBy', type: FieldMetadataType.ACTOR }),
  scalarField({ name: 'owner', type: FieldMetadataType.MORPH_RELATION }),
  {
    ...scalarField({ name: 'company', type: FieldMetadataType.RELATION }),
    relationType: RelationType.MANY_TO_ONE,
    relationTargetFields: [
      scalarField({
        name: 'id',
        type: FieldMetadataType.UUID,
        universalIdentifier: 'uid-company-id',
      }),
      scalarField({
        name: 'name',
        type: FieldMetadataType.TEXT,
        universalIdentifier: 'uid-company-name',
      }),
      scalarField({
        name: 'employees',
        type: FieldMetadataType.NUMBER,
        universalIdentifier: 'uid-company-size',
      }),
      scalarField({
        name: 'isPublic',
        type: FieldMetadataType.BOOLEAN,
        universalIdentifier: 'uid-company-public',
      }),
      scalarField({
        name: 'address',
        type: FieldMetadataType.ADDRESS,
        universalIdentifier: 'uid-company-address',
      }),
      scalarField({
        name: 'parent',
        type: FieldMetadataType.RELATION,
        universalIdentifier: 'uid-company-parent',
      }),
    ],
  },
  {
    ...scalarField({ name: 'tasks', type: FieldMetadataType.RELATION }),
    relationType: RelationType.ONE_TO_MANY,
    relationTargetFields: [
      scalarField({
        name: 'title',
        type: FieldMetadataType.TEXT,
        universalIdentifier: 'uid-task-title',
      }),
    ],
  },
];

const FULL_RECORD = {
  name: 'Acme',
  nickname: 'acme corp',
  employees: 120,
  score: 4.5,
  isActive: true,
  closeDate: '2026-09-20',
  createdAt: '2026-09-16T08:30:00.000Z',
  stage: 'WON',
  tags: ['VIP', 'EU'],
  rating: 'RATING_4',
  payload: { plan: 'Pro', seats: 5 },
  fullName: { firstName: 'Ada', lastName: 'Lovelace' },
  amount: { amountMicros: 5000000, currencyCode: 'USD' },
  emails: { primaryEmail: 'ada@acme.com', additionalEmails: ['a@b.co'] },
  body: { markdown: 'Hello', blocknote: null },
  createdBy: { source: 'MANUAL', name: 'Ada', workspaceMemberId: 'member-1' },
  company: {
    id: 'company-1',
    name: 'Parent Co',
    employees: 9,
    isPublic: null,
    address: { addressCity: 'Paris', addressStreet1: null },
  },
};

const NULL_RECORD = Object.fromEntries(
  Object.keys(FULL_RECORD).map((fieldName) => [fieldName, null]),
);

const EMPTY_VALUES_RECORD = {
  name: '',
  nickname: 'Acme',
  employees: 0,
  score: -2,
  isActive: false,
  closeDate: '2026-09-23',
  createdAt: '2026-09-23T10:00:00.000Z',
  stage: '',
  tags: [],
  rating: 'RATING_1',
  payload: {},
  fullName: { firstName: '', lastName: null },
  amount: { amountMicros: null, currencyCode: '' },
  emails: { primaryEmail: '', additionalEmails: [] },
  body: { markdown: '   ', blocknote: null },
  createdBy: { source: 'API', name: '', workspaceMemberId: null },
  company: { id: 'company-2', name: null, employees: null, isPublic: true },
};

const ODD_VALUES_RECORD = {
  name: '2026-09-20',
  nickname: '2026-09-20T00:00:00.000Z',
  employees: '120',
  score: Number.NaN,
  isActive: 'true',
  closeDate: '2026-09-20T23:30:00.000-05:00',
  createdAt: new Date('2026-09-22T23:59:59.999Z'),
  stage: 5,
  tags: 'VIP',
  rating: 4,
  payload: '{"plan":"Pro"}',
  fullName: 'Ada',
  amount: 12,
  emails: [],
  body: null,
  createdBy: {},
  company: 'company-1',
};

type EvaluationContext = {
  record: Record<string, unknown>;
  previousRecord?: Record<string, unknown>;
};

const CONTEXTS: EvaluationContext[] = [
  { record: FULL_RECORD },
  { record: NULL_RECORD },
  { record: {} },
  { record: EMPTY_VALUES_RECORD },
  { record: ODD_VALUES_RECORD },
  { record: FULL_RECORD, previousRecord: EMPTY_VALUES_RECORD },
  { record: EMPTY_VALUES_RECORD, previousRecord: FULL_RECORD },
  { record: FULL_RECORD, previousRecord: NULL_RECORD },
  { record: NULL_RECORD, previousRecord: {} },
  { record: ODD_VALUES_RECORD, previousRecord: ODD_VALUES_RECORD },
];

const VALUE_EXPRESSIONS = [
  'name',
  'nickname',
  'employees',
  'score',
  'isActive',
  'closeDate',
  'createdAt',
  'stage',
  'tags',
  'rating',
  'payload',
  'fullName',
  'fullName.firstName',
  'fullName.lastName',
  'amount',
  'amount.amountMicros',
  'amount.currencyCode',
  'emails.primaryEmail',
  'emails.additionalEmails',
  'body',
  'createdBy.source',
  'company',
  'company.id',
  'company.name',
  'company.employees',
  'company.isPublic',
  'company.address',
  'company.address.addressCity',
  'previous.name',
  'previous.employees',
  'previous.isActive',
  'previous.stage',
  'previous.fullName',
  'previous.fullName.firstName',
  'previous.amount.amountMicros',
  'now',
  'true',
  'false',
  '"Acme"',
  '""',
  '"WON"',
  '"2026-09-20"',
  '"2026-09-16T08:30:00.000Z"',
  '0',
  '120',
  '-3.5',
  '[1, 2, 3]',
  '["VIP", "WON", ""]',
  '[]',
];

const UNARY_TEMPLATES = [
  'not VALUE',
  '-VALUE',
  '+VALUE',
  'length VALUE',
  'abs VALUE',
  'ceil VALUE',
  'floor VALUE',
  'round VALUE',
  'trunc VALUE',
  'isDefined(VALUE)',
  'isEmpty(VALUE)',
  'isNonEmptyString(VALUE)',
  'arrayLength(VALUE)',
  'lower(VALUE)',
  'upper(VALUE)',
  'coalesce(VALUE)',
  'coalesce(VALUE, "fallback")',
  'concat(VALUE, "-", VALUE)',
  'min(VALUE, 3)',
  'max(VALUE, 3, employees)',
  'roundTo(VALUE, 1)',
  'if(VALUE, "yes", "no")',
  'if(isDefined(VALUE), VALUE, 0)',
  'dateTrunc(VALUE, "MONTH")',
  'dateTrunc(VALUE, "DAY")',
  'datePart(VALUE, "DAY_OF_WEEK")',
  'dateAdd(VALUE, 2, "DAY")',
  'dateAdd(VALUE, 0, "MINUTE")',
  'dateDiff(VALUE, now, "DAY")',
  'dateDiff(createdAt, VALUE, "HOUR")',
  'isInRelativeDateRange(VALUE, "PAST", 7, "DAY")',
  'isInRelativeDateRange(VALUE, "THIS", 1, "WEEK")',
  'isInRelativeDateRange(VALUE, "THIS", 1, "WEEK", "SUNDAY")',
  'isInRelativeDateRange(VALUE, "NEXT", 2, "MONTH", "SATURDAY")',
  'isInRelativeDateRange(VALUE, "PAST", 1, "WEEK", "NOT_A_DAY")',
  'jsonIncludes(VALUE, "pro")',
  'jsonIncludes(VALUE, "")',
  'jsonIncludes(payload, VALUE)',
  'looseEquals(VALUE, "120")',
  'looseEquals(VALUE, "true")',
  'looseEquals(VALUE, employees)',
  'readPath(VALUE, "plan")',
  'readPath(payload, "plan", "length")',
  'readPath(payload, "constructor")',
  'includes(VALUE, "VIP")',
  'includes(VALUE, "cme")',
  'includes(tags, VALUE)',
  'VALUE in ["WON", "Acme", 120, true]',
  '"VIP" in VALUE',
];

const BINARY_OPERATORS = [
  '==',
  '!=',
  '<',
  '<=',
  '>',
  '>=',
  '+',
  '-',
  '*',
  '/',
  '%',
  '||',
  'and',
  'or',
];

const BINARY_OPERANDS = [
  'name',
  'nickname',
  'employees',
  'isActive',
  'closeDate',
  'createdAt',
  'stage',
  'tags',
  'fullName',
  'amount.amountMicros',
  'company.name',
  'company.isPublic',
  'previous.name',
  'previous.employees',
  'previous.fullName',
  'now',
  'true',
  '"Acme"',
  '""',
  '"2026-09-20"',
  '"2026-09-20T00:00:00.000Z"',
  '0',
  '120',
];

const INVALID_EXPRESSIONS = [
  'unknownField == 1',
  'unknownFunction(name)',
  'name.firstName == "x"',
  'fullName.middleName == "x"',
  'fullName.firstName.length == 1',
  'company.unknown == 1',
  'company.parent.name == "x"',
  'company.address.addressCity.x == 1',
  'tasks.title == "x"',
  'tasks == 1',
  'count(tasks) > 1',
  'sum(tasks.title) > 1',
  'owner.id == "x"',
  'previous.company.id == "x"',
  'previous.company == company',
  'previous.unknown == 1',
  'previous == 1',
  'now.year == 1',
  'isDefined()',
  'isDefined(name, name)',
  'includes(name)',
  'dateDiff(createdAt, now)',
  'if(isActive, 1)',
  'isInRelativeDateRange(createdAt, "PAST", 1)',
  'isInRelativeDateRange(createdAt, "PAST", 1, "DAY", "MONDAY", 1)',
  'jsonIncludes(payload)',
  'looseEquals(name)',
  'readPath(payload)',
  'dateTrunc(createdAt, "FORTNIGHT")',
  'datePart(createdAt, "CENTURY") == 1',
  'dateAdd(createdAt, 1, name)',
  'min(name, nickname)',
  'name(1)',
  'event.userId == "x"',
];

const HAND_BUILT_TREES: ExpressionNode[] = [
  {
    type: 'GROUP',
    logicalOperator: 'AND',
    children: [{ type: 'FIELD', fieldUniversalIdentifier: 'uid-name' }],
  },
  {
    type: 'GROUP',
    logicalOperator: 'OR',
    children: [
      { type: 'FIELD', fieldUniversalIdentifier: 'uid-employees' },
      {
        type: 'GROUP',
        logicalOperator: 'OR',
        children: [
          { type: 'FIELD', fieldUniversalIdentifier: 'uid-name' },
          { type: 'FIELD', fieldUniversalIdentifier: 'uid-isActive' },
        ],
      },
      {
        type: 'GROUP',
        logicalOperator: 'AND',
        children: [
          { type: 'FIELD', fieldUniversalIdentifier: 'uid-stage' },
          { type: 'LITERAL', value: 1 },
          { type: 'LITERAL', value: 'x' },
        ],
      },
    ],
  },
  { type: 'GROUP', logicalOperator: 'AND', children: [] },
  {
    type: 'NOT',
    child: { type: 'GROUP', logicalOperator: 'AND', children: [] },
  },
  { type: 'FIELD', fieldUniversalIdentifier: 'uid-deleted-field' },
  {
    type: 'FIELD',
    fieldUniversalIdentifier: 'uid-deleted-field',
    relationFieldUniversalIdentifier: 'uid-company',
  },
  {
    type: 'FIELD',
    fieldUniversalIdentifier: 'uid-company-name',
    relationFieldUniversalIdentifier: 'uid-deleted-relation',
  },
  {
    type: 'FIELD',
    fieldUniversalIdentifier: 'uid-fullName',
    subFieldName: 'unknownPart',
  },
  {
    type: 'MEMBER',
    property: 'firstName',
    object: { type: 'FIELD', fieldUniversalIdentifier: 'uid-fullName' },
  },
  {
    type: 'MEMBER',
    property: 'length',
    object: { type: 'FIELD', fieldUniversalIdentifier: 'uid-name' },
  },
  {
    type: 'MEMBER',
    property: 'length',
    object: { type: 'LITERAL', value: 'abc' },
  },
  {
    type: 'MEMBER',
    property: 'constructor',
    object: { type: 'LITERAL', value: 'abc' },
  },
  {
    type: 'MEMBER',
    property: 'plan',
    object: {
      type: 'FUNCTION_CALL',
      functionName: 'coalesce',
      arguments: [{ type: 'FIELD', fieldUniversalIdentifier: 'uid-payload' }],
    },
  },
  {
    type: 'FUNCTION_CALL',
    functionName: 'length',
    arguments: [{ type: 'FIELD', fieldUniversalIdentifier: 'uid-tags' }],
  },
  {
    type: 'ARITHMETIC',
    operator: 'ADD',
    left: {
      type: 'FUNCTION_CALL',
      functionName: 'abs',
      arguments: [{ type: 'FIELD', fieldUniversalIdentifier: 'uid-score' }],
    },
    right: { type: 'LITERAL', value: 1 },
  },
  { type: 'FUNCTION_CALL', functionName: 'length', arguments: [] },
  { type: 'VARIABLE', path: 'now' },
  { type: 'VARIABLE', path: 'name' },
  { type: 'VARIABLE', path: 'not a path' },
  { type: 'LITERAL', value: -5 },
  {
    type: 'UNARY',
    operator: 'NEGATE',
    operand: { type: 'LITERAL', value: 0 },
  },
  { type: 'LITERAL', value: 'quote " backslash \\' },
  {
    type: 'COMPARISON',
    operator: 'EQUAL',
    left: {
      type: 'COMPARISON',
      operator: 'LESS_THAN',
      left: { type: 'FIELD', fieldUniversalIdentifier: 'uid-employees' },
      right: { type: 'LITERAL', value: 200 },
    },
    right: { type: 'FIELD', fieldUniversalIdentifier: 'uid-isActive' },
  },
  {
    type: 'IN',
    value: { type: 'FIELD', fieldUniversalIdentifier: 'uid-stage' },
    list: { type: 'FIELD', fieldUniversalIdentifier: 'uid-tags' },
  },
  {
    type: 'FIELD',
    fieldUniversalIdentifier: 'uid-name',
    record: 'currentRecord',
  },
];

const SYNTAX_ERROR_CODES: string[] = [
  'INVALID_SYNTAX',
  'INCOMPLETE_EXPRESSION',
  'UNCLOSED_TEXT',
  'EMPTY_EXPRESSION',
  'BRACKET_ACCESS',
];

const toTree = (expression: string): ExpressionNode | undefined => {
  const parsing = parseExpressionNode(expression);

  return parsing.isValid
    ? resolveExpressionFieldReferences({ node: parsing.node, fields: FIELDS })
    : undefined;
};

const TABLE_EXPRESSIONS = [
  ...VALUE_EXPRESSIONS,
  ...UNARY_TEMPLATES.flatMap((template) =>
    VALUE_EXPRESSIONS.map((value) => template.replace(/VALUE/g, value)),
  ),
  ...BINARY_OPERATORS.flatMap((operator) =>
    BINARY_OPERANDS.flatMap((left) =>
      BINARY_OPERANDS.map((right) => `${left} ${operator} ${right}`),
    ),
  ),
  ...INVALID_EXPRESSIONS,
];

// Small deterministic generator, so a failure names a tree that the next run builds again
const createRandom = (seed: number) => {
  let state = seed;

  return (bound: number): number => {
    state = (state * 1664525 + 1013904223) % 4294967296;

    return Math.floor((state / 4294967296) * bound);
  };
};

const RANDOM_LEAVES = [...VALUE_EXPRESSIONS, ...INVALID_EXPRESSIONS];

const buildRandomExpression = ({
  random,
  depth,
}: {
  random: (bound: number) => number;
  depth: number;
}): string => {
  const pick = (items: string[]): string => items[random(items.length)] ?? '';

  if (depth === 0 || random(4) === 0) {
    return pick(RANDOM_LEAVES);
  }

  const operand = () =>
    `(${buildRandomExpression({ random, depth: depth - 1 })})`;

  return random(3) === 0
    ? pick(UNARY_TEMPLATES).replace(/VALUE/g, operand)
    : `${operand()} ${pick(BINARY_OPERATORS)} ${operand()}`;
};

const RANDOM_EXPRESSION_COUNT = 1500;

const buildRandomExpressions = (): string[] => {
  const random = createRandom(20260923);

  return Array.from({ length: RANDOM_EXPRESSION_COUNT }, () =>
    buildRandomExpression({ random, depth: 3 }),
  );
};

const printTree = (node: ExpressionNode): string =>
  printExpressionNode({
    node,
    printField: buildExpressionFieldPrinter({ fields: FIELDS }),
  });

const toComparable = (value: unknown): unknown => {
  if (isFunction(value)) {
    return 'function';
  }

  if (isNumber(value) && Number.isNaN(value)) {
    return 'NaN';
  }

  return value;
};

const FIELD_BY_NAME = new Map(FIELDS.map((field) => [field.name, field]));

// The parser library's own evaluation, the reference the tree evaluation has to match
const evaluateWithParserLibrary = ({
  expression,
  record,
  previousRecord,
}: EvaluationContext & { expression: string }): ExpressionEvaluationResult => {
  try {
    const parsedExpression = parseExpression(expression);
    const value: unknown = runWithExpressionNow({
      now: NOW,
      run: () =>
        parsedExpression.evaluate(
          buildExpressionEvaluationContext({
            record,
            previousRecord,
            fieldByName: FIELD_BY_NAME,
            identifierPaths: parsedExpression.variables({ withMembers: true }),
            now: NOW,
          }),
        ),
    });

    return { status: 'evaluated', value };
  } catch (error) {
    return toErroredExpressionEvaluation(error);
  }
};

const compareTreeWithItsPrintedText = ({
  node,
  shouldEvaluateRefusedTree = true,
}: {
  node: ExpressionNode;
  // A refused tree is never evaluated; trees parsed from text are compared all the same, to cover unknown names
  shouldEvaluateRefusedTree?: boolean;
}) => {
  const expression = printTree(node);
  const textCompilation = compileExpression({
    expression,
    fields: FIELDS,
    shouldAllowInternalFunctions: true,
  });
  const treeCompilation = compileExpressionNode({
    node,
    fields: FIELDS,
    shouldAllowInternalFunctions: true,
  });

  // What the text path reports as a syntax error has no syntax in a tree, which only has to be refused too
  const isSyntaxError =
    !textCompilation.isValid &&
    SYNTAX_ERROR_CODES.includes(textCompilation.errorCode ?? '');

  expect({
    expression,
    compilation: isSyntaxError
      ? { isValid: treeCompilation.isValid }
      : treeCompilation,
  }).toEqual({
    expression,
    compilation: isSyntaxError ? { isValid: false } : textCompilation,
  });

  if (!textCompilation.isValid && !shouldEvaluateRefusedTree) {
    return 0;
  }

  const evaluateTree = createExpressionNodeEvaluator({ node, fields: FIELDS });

  for (const context of CONTEXTS) {
    const textEvaluation = evaluateWithParserLibrary({
      expression,
      ...context,
    });
    const treeEvaluation = evaluateTree({ ...context, now: NOW });

    expect({
      expression,
      context,
      status: treeEvaluation.status,
      value:
        treeEvaluation.status === 'evaluated'
          ? toComparable(treeEvaluation.value)
          : treeEvaluation.errorCode,
    }).toEqual({
      expression,
      context,
      status: textEvaluation.status,
      value:
        textEvaluation.status === 'evaluated'
          ? toComparable(textEvaluation.value)
          : textEvaluation.errorCode,
    });
  }

  return CONTEXTS.length;
};

describe('evaluating an expression tree directly', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(NOW));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should give what evaluating the printed text gives, for every operator and function over every kind of value', () => {
    const trees = TABLE_EXPRESSIONS.map(toTree).filter(isDefined);

    expect(trees.length).toBeGreaterThan(9000);

    const comparisonCount = trees.reduce(
      (count, node) => count + compareTreeWithItsPrintedText({ node }),
      0,
    );

    expect(comparisonCount).toBe(trees.length * CONTEXTS.length);
  });

  it.each(['jsonIncludes(payload, "pro")', 'not looseEquals(name, 5)'])(
    'should refuse the internal function of %s as a name it does not know, unless the compilation allows them',
    (expression) => {
      const node = toTree(expression);

      if (!isDefined(node)) {
        throw new Error(`"${expression}" does not parse`);
      }

      const refusal = expect.objectContaining({
        isValid: false,
        errorCode: 'UNKNOWN_FIELD',
      });

      expect(compileExpression({ expression, fields: FIELDS })).toEqual(
        refusal,
      );
      expect(compileExpressionNode({ node, fields: FIELDS })).toEqual(refusal);
      expect(
        compileValidationRuleExpression({ expression, fields: FIELDS }),
      ).toEqual(refusal);
    },
  );

  it('should give what evaluating the printed text gives for trees no text parses to', () => {
    for (const tree of HAND_BUILT_TREES) {
      const isPrintable = (() => {
        try {
          return printTree(tree).length > 0;
        } catch {
          return false;
        }
      })();

      if (isPrintable) {
        compareTreeWithItsPrintedText({
          node: tree,
          shouldEvaluateRefusedTree: false,
        });
      } else {
        expect(compileExpressionNode({ node: tree, fields: FIELDS })).toEqual(
          expect.objectContaining({ isValid: false }),
        );
      }
    }
  });

  it('should give what evaluating the printed text gives for randomly nested trees', () => {
    const trees = buildRandomExpressions().map(toTree).filter(isDefined);

    expect(trees.length).toBeGreaterThan(1400);

    for (const node of trees) {
      compareTreeWithItsPrintedText({ node });
    }
  });

  it('should accept and reject the same conditions as the validation rule compilation of the printed text', () => {
    const conditions = [
      ...TABLE_EXPRESSIONS.slice(0, 2500),
      ...INVALID_EXPRESSIONS,
    ]
      .map(toTree)
      .filter(isDefined);

    for (const node of conditions) {
      const expression = printTree(node);
      const textCompilation = compileValidationRuleExpression({
        expression,
        fields: FIELDS,
      });
      const treeCompilation = compileValidationRuleExpressionNode({
        node,
        fields: FIELDS,
      });

      expect({ expression, isValid: treeCompilation.isValid }).toEqual({
        expression,
        isValid: textCompilation.isValid,
      });

      const evaluateTree = createValidationRuleExpressionNodeEvaluator({
        node,
        fields: FIELDS,
      });

      for (const context of CONTEXTS) {
        expect({
          expression,
          context,
          status: evaluateTree({ ...context, now: NOW }).status,
        }).toEqual({
          expression,
          context,
          status: toValidationRuleEvaluationResult(
            evaluateWithParserLibrary({ expression, ...context }),
          ).status,
        });
      }
    }
  });
});
