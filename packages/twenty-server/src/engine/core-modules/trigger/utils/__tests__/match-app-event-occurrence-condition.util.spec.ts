import { type EventOccurrence } from 'twenty-shared/application';
import {
  StepLogicalOperator,
  type StoredExpressionTree,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { convertStepFiltersToExpressionNode } from 'twenty-shared/workflow';

import { matchAppEventOccurrenceCondition } from 'src/engine/core-modules/trigger/utils/match-app-event-occurrence-condition.util';

const OCCURRENCE: EventOccurrence = {
  id: 'occurrence-id',
  type: 'messageAdded',
  occurredAt: '2026-11-30T10:00:00.000Z',
  properties: { text: 'Hello', count: 4 },
};

const buildComparison = ({
  path,
  value,
}: {
  path: string;
  value: string | number;
}) =>
  ({
    type: 'COMPARISON',
    operator: 'EQUAL',
    left: { type: 'VARIABLE', path },
    right: { type: 'LITERAL', value },
  }) satisfies StoredExpressionTree;

describe('matchAppEventOccurrenceCondition', () => {
  it('should match an occurrence when the trigger has no condition', () => {
    expect(
      matchAppEventOccurrenceCondition({
        conditionTree: undefined,
        occurrence: OCCURRENCE,
      }),
    ).toEqual({ isMatching: true });
  });

  it.each([
    ['event.properties.text', 'Hello', true],
    ['event.properties.text', 'Goodbye', false],
    ['event.properties.count', 4, true],
    ['event.properties.missing', 'Hello', false],
    ['event.type', 'messageAdded', true],
    ['event.id', 'occurrence-id', true],
    ['event.occurredAt', '2026-11-30T10:00:00.000Z', true],
  ])('should read %s of the occurrence (%s: %s)', (path, value, isMatching) => {
    expect(
      matchAppEventOccurrenceCondition({
        conditionTree: buildComparison({ path, value }),
        occurrence: OCCURRENCE,
      }),
    ).toEqual({ isMatching });
  });

  it('should evaluate the tree a workflow filter on the trigger is converted to', () => {
    const conversion = convertStepFiltersToExpressionNode({
      stepFilterGroups: [
        { id: 'group-id', logicalOperator: StepLogicalOperator.AND },
      ],
      stepFilters: [
        {
          id: 'filter-id',
          type: 'TEXT',
          stepOutputKey: '{{trigger.properties.text}}',
          operand: ViewFilterOperand.CONTAINS,
          value: 'ell',
          stepFilterGroupId: 'group-id',
        },
      ],
      fields: [],
      event: { kind: 'APP_EVENT' },
    });

    if (!conversion.isConverted) {
      throw new Error('The filter was expected to convert');
    }

    const match = (text: string) =>
      matchAppEventOccurrenceCondition({
        conditionTree: conversion.node,
        occurrence: { ...OCCURRENCE, properties: { text } },
      });

    expect(match('Hello')).toEqual({ isMatching: true });
    expect(match('Goodbye')).toEqual({ isMatching: false });
  });

  it.each<[string, StoredExpressionTree]>([
    [
      'names a field, which an occurrence does not have',
      {
        type: 'COMPARISON',
        operator: 'EQUAL',
        left: { type: 'FIELD', fieldUniversalIdentifier: 'field-id' },
        right: { type: 'LITERAL', value: 1 },
      },
    ],
    [
      'reads a variable that is not the event',
      buildComparison({ path: 'record.id', value: 1 }),
    ],
  ])('should match nothing with a tree that %s', (_caseName, conditionTree) => {
    expect(
      matchAppEventOccurrenceCondition({
        conditionTree,
        occurrence: OCCURRENCE,
      }),
    ).toEqual({
      isMatching: false,
      conditionErrorMessage: expect.any(String),
    });
  });
});
