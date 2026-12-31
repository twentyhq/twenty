import { buildAppEventConditionEditorFields } from '@/triggers/utils/buildAppEventConditionEditorFields';
import { type ValidationRuleHelperItem } from '@/validation-rules/types/ValidationRuleHelperItem';
import { computeValidationRuleHelperContext } from '@/validation-rules/utils/computeValidationRuleHelperContext';

const fields = buildAppEventConditionEditorFields({
  label: 'Order shipped',
  schema: { properties: { amount: { type: 'number' }, reference: {} } },
});

const getSuggestedPaths = (textBeforeCursor: string) =>
  computeValidationRuleHelperContext({ textBeforeCursor, fields })
    .items.filter(
      (item): item is Extract<ValidationRuleHelperItem, { kind: 'field' }> =>
        item.kind === 'field',
    )
    .map(({ field }) => field.path);

describe('buildAppEventConditionEditorFields', () => {
  it('leads to the event properties through their parents', () => {
    expect(getSuggestedPaths('')).toEqual(['event']);
    expect(getSuggestedPaths('event.')).toEqual(['event.properties']);
    expect(getSuggestedPaths('event.properties.')).toEqual([
      'event.properties.amount',
      'event.properties.reference',
    ]);
  });
});
