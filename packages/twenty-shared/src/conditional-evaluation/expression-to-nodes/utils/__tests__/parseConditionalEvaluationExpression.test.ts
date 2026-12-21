import { CONDITIONAL_EVALUATION_EXPRESSION_MAX_LENGTH } from '@/conditional-evaluation/expression-to-nodes/constants/ConditionalEvaluationExpressionMaxLength';
import { parseConditionalEvaluationExpression } from '@/conditional-evaluation/expression-to-nodes/utils/parseConditionalEvaluationExpression';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { printStoredExpressionTree } from '@/utils/expression/printStoredExpressionTree';

const FIELDS: ExpressionFieldDescriptor[] = [
  {
    name: 'stage',
    type: FieldMetadataType.SELECT,
    universalIdentifier: 'stage-universal-identifier',
  },
  {
    name: 'device',
    type: FieldMetadataType.TEXT,
    universalIdentifier: 'device-field-universal-identifier',
  },
  {
    name: 'amount',
    type: FieldMetadataType.CURRENCY,
    universalIdentifier: 'amount-universal-identifier',
  },
  {
    name: 'people',
    type: FieldMetadataType.RELATION,
    relationType: RelationType.ONE_TO_MANY,
    universalIdentifier: 'people-universal-identifier',
    relationTargetFields: [
      {
        name: 'city',
        type: FieldMetadataType.TEXT,
        universalIdentifier: 'person-city-universal-identifier',
      },
    ],
  },
  {
    name: 'company',
    type: FieldMetadataType.RELATION,
    relationType: RelationType.MANY_TO_ONE,
    universalIdentifier: 'company-universal-identifier',
    relationTargetFields: [
      {
        name: 'name',
        type: FieldMetadataType.TEXT,
        universalIdentifier: 'company-name-universal-identifier',
      },
    ],
  },
];

const parseWidgetRule = (expression: string | null | undefined) =>
  parseConditionalEvaluationExpression({
    expression,
    metadataName: 'pageLayoutWidget',
  });

const DEVICE_IS_MOBILE = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: { type: 'VARIABLE', path: 'device' },
  right: { type: 'LITERAL', value: 'MOBILE' },
} as const;

describe('parseConditionalEvaluationExpression', () => {
  it.each([null, undefined, '', '   '])(
    'should read an empty rule (%p) as no rule',
    (expression) => {
      expect(parseWidgetRule(expression)).toEqual({
        isValid: true,
        node: null,
      });
    },
  );

  it('should read a comparison of a context value with a text', () => {
    expect(parseWidgetRule('device == "MOBILE"')).toEqual({
      isValid: true,
      node: DEVICE_IS_MOBILE,
    });
  });

  it('should read a chain of "or" as one group', () => {
    expect(
      parseWidgetRule('device == "a" or device == "b" or device == "c"'),
    ).toEqual({
      isValid: true,
      node: {
        type: 'GROUP',
        logicalOperator: 'OR',
        children: ['a', 'b', 'c'].map((value) => ({
          type: 'COMPARISON',
          operator: 'EQUAL',
          left: { type: 'VARIABLE', path: 'device' },
          right: { type: 'LITERAL', value },
        })),
      },
    });
  });

  it('should keep a group of another kind nested', () => {
    expect(
      parseWidgetRule(
        'featureFlags.A and (device == "MOBILE" or device == "DESKTOP") and not featureFlags.B',
      ),
    ).toEqual({
      isValid: true,
      node: {
        type: 'GROUP',
        logicalOperator: 'AND',
        children: [
          { type: 'VARIABLE', path: 'featureFlags.A' },
          {
            type: 'GROUP',
            logicalOperator: 'OR',
            children: [
              DEVICE_IS_MOBILE,
              {
                type: 'COMPARISON',
                operator: 'EQUAL',
                left: { type: 'VARIABLE', path: 'device' },
                right: { type: 'LITERAL', value: 'DESKTOP' },
              },
            ],
          },
          { type: 'NOT', child: { type: 'VARIABLE', path: 'featureFlags.B' } },
        ],
      },
    });
  });

  it('should read a function call with its arguments', () => {
    expect(
      parseWidgetRule('everyEquals(selectedRecords, "stage", "WON")'),
    ).toEqual({
      isValid: true,
      node: {
        type: 'FUNCTION_CALL',
        functionName: 'everyEquals',
        arguments: [
          { type: 'VARIABLE', path: 'selectedRecords' },
          { type: 'LITERAL', value: 'stage' },
          { type: 'LITERAL', value: 'WON' },
        ],
      },
    });
  });

  it('should read a negative number and the constants as values', () => {
    expect(
      parseWidgetRule('arrayLength(selectedRecords) > -1 and false'),
    ).toEqual({
      isValid: true,
      node: {
        type: 'GROUP',
        logicalOperator: 'AND',
        children: [
          {
            type: 'COMPARISON',
            operator: 'GREATER_THAN',
            left: {
              type: 'FUNCTION_CALL',
              functionName: 'arrayLength',
              arguments: [{ type: 'VARIABLE', path: 'selectedRecords' }],
            },
            right: { type: 'LITERAL', value: -1 },
          },
          { type: 'LITERAL', value: false },
        ],
      },
    });
  });

  it.each([
    ['arrayLength(selectedRecords) - 1 == 0', '-'],
    ['featureFlags.A; device == "MOBILE"', ';'],
  ])('should refuse %p', (expression, token) => {
    expect(parseWidgetRule(expression)).toMatchObject({
      isValid: false,
      errorCode: 'INVALID_SYNTAX',
      errorParams: { token },
    });
  });

  it.each([
    'selectedRecords[0]',
    'device = "MOBILE"',
    'device == "MOBILE" ? true : false',
    'device == "MOBILE" and',
    'device.constructor == "x"',
    'arrayLength(selectedRecords) + 1 == 2',
  ])('should refuse %p as a syntax error', (expression) => {
    const result = parseWidgetRule(expression);

    expect(result.isValid).toBe(false);
    expect(['INVALID_SYNTAX', 'INCOMPLETE_EXPRESSION']).toContain(
      'errorCode' in result ? result.errorCode : undefined,
    );
  });

  it('should name a text that is not closed', () => {
    expect(parseWidgetRule('device == "MOBILE')).toMatchObject({
      isValid: false,
      errorCode: 'UNCLOSED_TEXT',
    });
  });

  it('should refuse a misspelled variable', () => {
    expect(parseWidgetRule('devise == "MOBILE"')).toMatchObject({
      isValid: false,
      errorCode: 'UNKNOWN_NAME',
      errorParams: { name: 'devise' },
    });
  });

  it('should refuse a rule over the length limit', () => {
    expect(
      parseWidgetRule(
        `device == "${'M'.repeat(CONDITIONAL_EVALUATION_EXPRESSION_MAX_LENGTH)}"`,
      ),
    ).toMatchObject({ isValid: false, errorCode: 'EXPRESSION_TOO_LONG' });
  });

  describe('with the fields of the record', () => {
    const parseRecordRule = (expression: string) =>
      parseConditionalEvaluationExpression({
        expression,
        metadataName: 'pageLayoutWidget',
        fields: FIELDS,
      });

    it.each([
      [
        'currentRecord.stage',
        { fieldUniversalIdentifier: 'stage-universal-identifier' },
      ],
      [
        'currentRecord.company.name',
        {
          relationFieldUniversalIdentifier: 'company-universal-identifier',
          fieldUniversalIdentifier: 'company-name-universal-identifier',
        },
      ],
      [
        'currentRecord.amount.currencyCode',
        {
          fieldUniversalIdentifier: 'amount-universal-identifier',
          subFieldName: 'currencyCode',
        },
      ],
    ])('should read %p by identifier', (path, fieldNode) => {
      expect(parseRecordRule(`${path} == "x"`)).toEqual({
        isValid: true,
        node: {
          type: 'COMPARISON',
          operator: 'EQUAL',
          left: { type: 'FIELD', record: 'currentRecord', ...fieldNode },
          right: { type: 'LITERAL', value: 'x' },
        },
      });
    });

    it('should keep a variable named like a field a variable', () => {
      expect(parseRecordRule('device == "MOBILE"')).toEqual({
        isValid: true,
        node: DEVICE_IS_MOBILE,
      });
    });

    it.each([
      ['currentRecord.stag', 'UNKNOWN_FIELD'],
      ['currentRecord.amount.amuntMicros', 'UNKNOWN_SUBFIELD'],
      ['currentRecord.people.city', 'NOT_A_TO_ONE_RELATION'],
      ['currentRecord.previous.stage', 'UNKNOWN_FIELD'],
      ['currentRecord.now', 'UNKNOWN_FIELD'],
    ])('should refuse %p', (path, errorCode) => {
      expect(parseRecordRule(`${path} == "x"`)).toMatchObject({
        isValid: false,
        errorCode,
      });
    });

    it('should read a field named now', () => {
      expect(
        parseConditionalEvaluationExpression({
          expression: 'currentRecord.now == "x"',
          metadataName: 'pageLayoutWidget',
          fields: [
            {
              name: 'now',
              type: FieldMetadataType.TEXT,
              universalIdentifier: 'now-universal-identifier',
            },
          ],
        }),
      ).toMatchObject({ isValid: true });
    });

    it('should print back to the same text', () => {
      const expression =
        'currentRecord.company.name == "Acme" and not (device == "MOBILE" or isDefined(currentRecord.amount.currencyCode))';
      const result = parseRecordRule(expression);

      expect(
        printStoredExpressionTree({
          tree: result.isValid ? result.node : null,
          fields: FIELDS,
        }),
      ).toBe(expression);
    });
  });
});
