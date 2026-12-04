import { parseConditionalEvaluationExpression } from '@/conditional-evaluation/expression-to-nodes/utils/parseConditionalEvaluationExpression';
import { printConditionalEvaluationNode } from '@/conditional-evaluation/nodes-to-expression/utils/printConditionalEvaluationNode';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { isDefined } from '@/utils/validation/isDefined';

const FIELDS: ExpressionFieldDescriptor[] = [
  {
    name: 'stage',
    type: FieldMetadataType.SELECT,
    universalIdentifier: 'stage-universal-identifier',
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

const CANONICAL_EXPRESSIONS = [
  'featureFlags.A',
  'false',
  'not featureFlags.A',
  'arrayLength(selectedRecords) >= 1',
  'arrayLength(selectedRecords) > -1',
  'device == "MOBILE"',
  'device != "DESKTOP"',
  'isDefined(device)',
  'everyEquals(selectedRecords, "stage", "WON")',
  'noneDefined(selectedRecords, "deletedAt") and arrayLength(selectedRecords) == 1',
  'featureFlags.A or everyEquals(selectedRecords, "stage", "WON")',
  'featureFlags.A and (device == "MOBILE" or device == "DESKTOP")',
  '(featureFlags.A and device == "MOBILE") or arrayLength(selectedRecords) == 1',
  'not (device == "MOBILE")',
  'not (featureFlags.A or featureFlags.B) and arrayLength(selectedRecords) == 1',
  'device == "a \\"quoted\\" text"',
  'currentRecord.stage == "PROPOSAL"',
  'currentRecord.company.name != "Acme" and device == "DESKTOP"',
  'isDefined(currentRecord.stage)',
];

const parseWidgetRuleOrThrow = (expression: string) => {
  const result = parseConditionalEvaluationExpression({
    expression,
    metadataName: 'pageLayoutWidget',
    fields: FIELDS,
  });

  if (!result.isValid || !isDefined(result.node)) {
    throw new Error(`"${expression}" did not parse`);
  }

  return result.node;
};

describe('printConditionalEvaluationNode', () => {
  it.each(CANONICAL_EXPRESSIONS)(
    'should print %p exactly as it was written',
    (expression) => {
      expect(
        printConditionalEvaluationNode({
          node: parseWidgetRuleOrThrow(expression),
          fields: FIELDS,
        }),
      ).toBe(expression);
    },
  );

  it.each([
    [
      'featureFlags.A   and   featureFlags.B',
      'featureFlags.A and featureFlags.B',
    ],
    ["device == 'MOBILE'", 'device == "MOBILE"'],
    [
      '(featureFlags.A and featureFlags.B) and device == "MOBILE"',
      'featureFlags.A and featureFlags.B and device == "MOBILE"',
    ],
    [
      'featureFlags.A or featureFlags.B and device == "MOBILE"',
      'featureFlags.A or (featureFlags.B and device == "MOBILE")',
    ],
  ])('should print %p in the canonical form %p', (expression, canonical) => {
    expect(
      printConditionalEvaluationNode({
        node: parseWidgetRuleOrThrow(expression),
        fields: FIELDS,
      }),
    ).toBe(canonical);
  });

  it.each([
    'ends with a backslash \\',
    'ends with two backslashes \\\\',
    'a \\ in the middle',
    'ends with a quote "',
    'ends with a backslash and a quote \\"',
    'a line\nbreak and a\ttab',
    '\\',
    '',
  ])(
    'should print the text value %p so that it reads back the same',
    (text) => {
      const node = {
        type: 'COMPARISON' as const,
        operator: 'EQUAL' as const,
        left: { type: 'VARIABLE' as const, path: 'device' },
        right: { type: 'LITERAL' as const, value: text },
      };

      expect(
        parseWidgetRuleOrThrow(
          printConditionalEvaluationNode({ node, fields: FIELDS }),
        ),
      ).toEqual(node);
    },
  );

  it('should print a field under its current name after a rename', () => {
    const node = parseWidgetRuleOrThrow('currentRecord.stage == "PROPOSAL"');
    const renamedFields = FIELDS.map((field) =>
      field.name === 'stage' ? { ...field, name: 'pipelineStage' } : field,
    );

    expect(
      printConditionalEvaluationNode({ node, fields: renamedFields }),
    ).toBe('currentRecord.pipelineStage == "PROPOSAL"');
  });
});
