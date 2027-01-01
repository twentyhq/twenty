import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { CustomError } from '@/utils/errors/CustomError';
import { parseExpressionNode } from '@/utils/expression/parseExpressionNode';
import { resolveExpressionFieldReferences } from '@/utils/expression/resolveExpressionFieldReferences';
import { compileValidationRuleExpression } from '@/utils/validation-rule/compileValidationRuleExpression';
import { compileValidationRuleExpressionNode } from '@/utils/validation-rule/compileValidationRuleExpressionNode';
import { createValidationRuleExpressionNodeEvaluator } from '@/utils/validation-rule/createValidationRuleExpressionNodeEvaluator';

const NOW = '2026-09-23T10:00:00.000Z';

const FIELDS: ExpressionFieldDescriptor[] = [
  {
    name: 'name',
    type: FieldMetadataType.TEXT,
    universalIdentifier: 'person-name',
  },
  {
    name: 'isActive',
    type: FieldMetadataType.BOOLEAN,
    universalIdentifier: 'person-isActive',
  },
  {
    name: 'company',
    type: FieldMetadataType.RELATION,
    universalIdentifier: 'person-company',
    relationType: RelationType.MANY_TO_ONE,
    relationTargetFields: [
      {
        name: 'id',
        type: FieldMetadataType.UUID,
        universalIdentifier: 'company-id',
      },
      {
        name: 'name',
        type: FieldMetadataType.TEXT,
        universalIdentifier: 'company-name',
      },
    ],
  },
];

const toNode = (expression: string): ExpressionNode => {
  const parsing = parseExpressionNode(expression);

  if (!parsing.isValid) {
    throw new CustomError(parsing.errorMessage, parsing.errorCode);
  }

  return resolveExpressionFieldReferences({
    node: parsing.node,
    fields: FIELDS,
  });
};

const evaluate = ({
  node,
  record,
  previousRecord,
  event,
}: {
  node: ExpressionNode;
  record?: Record<string, unknown>;
  previousRecord?: Record<string, unknown>;
  event?: unknown;
}) =>
  createValidationRuleExpressionNodeEvaluator({
    node,
    fields: FIELDS,
    variableRootNames: ['event'],
  })({
    record,
    previousRecord,
    now: NOW,
    variables: { event },
  });

describe('createValidationRuleExpressionNodeEvaluator', () => {
  it('should evaluate one tree against many records', () => {
    const evaluateNode = createValidationRuleExpressionNodeEvaluator({
      node: toNode('name == "Ada" and not isActive'),
      fields: FIELDS,
    });

    expect(
      [{ name: 'Ada' }, { name: 'Ada', isActive: true }, {}].map(
        (record) => evaluateNode({ record, now: NOW }).status,
      ),
    ).toEqual(['passed', 'failed', 'failed']);
  });

  it('should read what the event carries besides the record', () => {
    const node = toNode(
      'includes(event.properties.updatedFields, "name") and event.userId == "user-1" and event.properties.diff.name.before == "Ada"',
    );
    const event = {
      recordId: 'person-1',
      userId: 'user-1',
      properties: {
        updatedFields: ['name'],
        diff: { name: { before: 'Ada', after: 'Grace' } },
      },
    };

    expect(evaluate({ node, event })).toEqual({ status: 'passed' });
    expect(evaluate({ node, event: { ...event, userId: 'user-2' } })).toEqual({
      status: 'failed',
    });
  });

  it('should read a path the event does not carry as nothing', () => {
    expect(
      evaluate({
        node: toNode('not isDefined(event.properties.plan.name)'),
        event: { properties: {} },
      }),
    ).toEqual({ status: 'passed' });
    expect(
      evaluate({
        node: toNode('event.properties.seats >= 3'),
        event: 'a text',
      }),
    ).toEqual({ status: 'failed' });
  });

  it('should read an event of an application, whatever it carries', () => {
    const event = {
      id: 'occurrence-1',
      type: 'invoice.paid',
      occurredAt: '2026-09-23T09:00:00.000Z',
      properties: { amount: '120', customer: { tier: 'GOLD' } },
    };

    expect(
      evaluate({
        node: toNode(
          'event.type == "invoice.paid" and looseEquals(event.properties.amount, 120) and event.properties.customer.tier in ["GOLD"] and dateDiff(event.occurredAt, now, "HOUR") == 1',
        ),
        event,
      }),
    ).toEqual({ status: 'passed' });
    expect(
      evaluate({
        node: toNode('jsonIncludes(event.properties, "gold")'),
        event,
      }),
    ).toEqual({ status: 'passed' });
  });

  it('should refuse a root that was not announced', () => {
    const node = toNode('event.userId == "user-1"');

    expect(
      compileValidationRuleExpressionNode({ node, fields: FIELDS }),
    ).toEqual(expect.objectContaining({ isValid: false }));
    expect(
      compileValidationRuleExpressionNode({
        node,
        fields: FIELDS,
        variableRootNames: ['event'],
      }),
    ).toEqual(expect.objectContaining({ isValid: true }));
  });

  it('should not read what a value inherits', () => {
    const isDefinedNode = (path: string): ExpressionNode => ({
      type: 'FUNCTION_CALL',
      functionName: 'isDefined',
      arguments: [{ type: 'VARIABLE', path }],
    });
    const event = { properties: {} };

    expect(
      evaluate({ node: isDefinedNode('event.properties.constructor'), event })
        .status,
    ).toBe('errored');
    expect(
      evaluate({
        node: isDefinedNode('event.properties.hasOwnProperty'),
        event,
      }).status,
    ).toBe('errored');
  });

  it('should refuse a key of a read path that is not a text', () => {
    const event = { properties: { plan: 'Pro' } };

    expect(
      evaluate({
        node: toNode('readPath(event, "properties", "plan") == "Pro"'),
        event,
      }),
    ).toEqual({ status: 'passed' });
    expect(
      evaluate({
        node: toNode('readPath(event, 0, "properties", "plan") == "Pro"'),
        event,
      }),
    ).toEqual({
      status: 'errored',
      errorMessage: 'readPath takes the keys of its path as texts',
    });
  });

  it('should read a field from a record of the event by its identifier, missing or not', () => {
    const node: ExpressionNode = {
      type: 'COMPARISON',
      operator: 'EQUAL',
      left: {
        type: 'FIELD',
        record: 'event.properties.before',
        fieldUniversalIdentifier: 'person-name',
      },
      right: { type: 'LITERAL', value: 'Ada' },
    };

    expect(
      evaluate({ node, event: { properties: { before: { name: 'Ada' } } } }),
    ).toEqual({ status: 'passed' });
    expect(evaluate({ node, event: { properties: {} } })).toEqual({
      status: 'failed',
    });
  });

  describe('previous id of a relation', () => {
    const expression = 'previous.company.id != company.id';
    const options = {
      fields: FIELDS,
      variableRootNames: ['event'],
      shouldAllowPreviousRelationId: true,
    };

    it('should be read only where it is allowed', () => {
      expect(
        compileValidationRuleExpression({ expression, fields: FIELDS }),
      ).toEqual(expect.objectContaining({ isValid: false }));
      expect(
        compileValidationRuleExpressionNode({
          node: toNode(expression),
          fields: FIELDS,
        }),
      ).toEqual(expect.objectContaining({ isValid: false }));
      expect(
        compileValidationRuleExpression({ expression, ...options }),
      ).toEqual(expect.objectContaining({ isValid: true }));
      expect(
        compileValidationRuleExpressionNode({
          node: toNode(expression),
          ...options,
        }),
      ).toEqual(expect.objectContaining({ isValid: true }));
    });

    it('should stay the only previous value read from a related record', () => {
      expect(
        compileValidationRuleExpression({
          expression: 'previous.company.name == "Acme"',
          ...options,
        }),
      ).toEqual(expect.objectContaining({ isValid: false }));
    });

    it('should compare the record a relation pointed to with the one it points to', () => {
      const node = toNode(expression);
      const record = { company: { id: 'company-2' } };

      expect(
        evaluate({
          node,
          record,
          previousRecord: { company: { id: 'company-1' } },
        }),
      ).toEqual({ status: 'passed' });
      expect(evaluate({ node, record, previousRecord: record })).toEqual({
        status: 'failed',
      });
      expect(
        evaluate({
          node: toNode('isEmpty(previous.company.id)'),
          record,
          previousRecord: { company: null },
        }),
      ).toEqual({ status: 'passed' });
    });
  });
});
