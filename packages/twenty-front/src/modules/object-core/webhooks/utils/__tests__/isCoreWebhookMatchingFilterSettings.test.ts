import { type StepFilter, ViewFilterOperand } from 'twenty-shared/types';

import { type CoreWebhookFilterFieldKey } from '@/object-core/webhooks/types/CoreWebhookFilterFieldKey';
import { isCoreWebhookMatchingFilterSettings } from '@/object-core/webhooks/utils/isCoreWebhookMatchingFilterSettings';

const webhook = {
  targetUrl: 'https://hooks.example.com/leads',
  operations: ['person.created', 'company.updated'],
  description: null,
};

const buildRule = ({
  field,
  operand = ViewFilterOperand.CONTAINS,
  value = '',
}: {
  field: CoreWebhookFilterFieldKey;
  operand?: ViewFilterOperand;
  value?: string;
}): StepFilter => ({
  id: 'rule',
  type: 'TEXT',
  stepOutputKey: field,
  operand,
  value,
  stepFilterGroupId: 'group',
});

describe('isCoreWebhookMatchingFilterSettings', () => {
  it.each([
    {
      rule: buildRule({ field: 'TARGET_URL', value: 'LEADS' }),
      expected: true,
    },
    {
      rule: buildRule({ field: 'TARGET_URL', value: 'person' }),
      expected: false,
    },
    {
      rule: buildRule({ field: 'EVENTS', value: 'company.updated' }),
      expected: true,
    },
    { rule: buildRule({ field: 'EVENTS', value: 'leads' }), expected: false },
    {
      rule: buildRule({
        field: 'DESCRIPTION',
        operand: ViewFilterOperand.IS_EMPTY,
      }),
      expected: true,
    },
  ])(
    'matches $rule.stepOutputKey $rule.operand $rule.value: $expected',
    ({ rule, expected }) => {
      expect(
        isCoreWebhookMatchingFilterSettings({
          webhook,
          filterSettings: { stepFilters: [rule] },
        }),
      ).toBe(expected);
    },
  );

  it('matches the label shown for a webhook that receives every event', () => {
    expect(
      isCoreWebhookMatchingFilterSettings({
        webhook: { ...webhook, operations: ['*.*'] },
        filterSettings: {
          stepFilters: [buildRule({ field: 'EVENTS', value: 'all record' })],
        },
      }),
    ).toBe(true);
  });
});
