import { findPageLayoutWidgetsReadingField } from '@/page-layout/utils/findPageLayoutWidgetsReadingField';
import {
  buildDeviceConditionalEvaluationNode,
  type ConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';

const EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER = 'employees-universal-identifier';
const ACCOUNT_OWNER_FIELD_UNIVERSAL_IDENTIFIER =
  'account-owner-universal-identifier';

const EMPLOYEES_RULE: ConditionalEvaluationNode = {
  type: 'COMPARISON',
  operator: 'GREATER_THAN_OR_EQUAL',
  left: {
    type: 'FIELD',
    record: 'currentRecord',
    fieldUniversalIdentifier: EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
  },
  right: { type: 'LITERAL', value: 1000 },
};

const ACCOUNT_OWNER_CITY_RULE: ConditionalEvaluationNode = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: {
    type: 'FIELD',
    record: 'currentRecord',
    relationFieldUniversalIdentifier: ACCOUNT_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
    fieldUniversalIdentifier: 'city-universal-identifier',
  },
  right: { type: 'LITERAL', value: 'Paris' },
};

describe('findPageLayoutWidgetsReadingField', () => {
  it('should return the widgets whose rule reads the field', () => {
    const pageLayoutWidgets = [
      { title: 'Tasks', conditionalAvailability: EMPLOYEES_RULE },
      { title: 'Notes', conditionalAvailability: ACCOUNT_OWNER_CITY_RULE },
      {
        title: 'Files',
        conditionalAvailability: buildDeviceConditionalEvaluationNode('MOBILE'),
      },
      { title: 'Timeline', conditionalAvailability: null },
      { title: 'Emails' },
    ];

    expect(
      findPageLayoutWidgetsReadingField({
        pageLayoutWidgets,
        fieldUniversalIdentifier: EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
      }).map(({ title }) => title),
    ).toEqual(['Tasks']);
  });

  it('should return the widgets whose rule reads through the relation field', () => {
    const pageLayoutWidgets = [
      { title: 'Tasks', conditionalAvailability: EMPLOYEES_RULE },
      { title: 'Notes', conditionalAvailability: ACCOUNT_OWNER_CITY_RULE },
    ];

    expect(
      findPageLayoutWidgetsReadingField({
        pageLayoutWidgets,
        fieldUniversalIdentifier: ACCOUNT_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      }).map(({ title }) => title),
    ).toEqual(['Notes']);
  });

  it('should find a field read inside a nested rule', () => {
    const pageLayoutWidgets = [
      {
        title: 'Tasks',
        conditionalAvailability: {
          type: 'NOT' as const,
          child: EMPLOYEES_RULE,
        },
      },
    ];

    expect(
      findPageLayoutWidgetsReadingField({
        pageLayoutWidgets,
        fieldUniversalIdentifier: EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
      }).map(({ title }) => title),
    ).toEqual(['Tasks']);
  });
});
