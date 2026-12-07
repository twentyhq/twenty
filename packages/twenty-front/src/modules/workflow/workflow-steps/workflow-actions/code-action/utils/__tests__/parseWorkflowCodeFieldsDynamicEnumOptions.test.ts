import { parseWorkflowCodeFieldsDynamicEnumOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/parseWorkflowCodeFieldsDynamicEnumOptions';

describe('parseWorkflowCodeFieldsDynamicEnumOptions', () => {
  it('should accept plain values and labelled options', () => {
    expect(
      parseWorkflowCodeFieldsDynamicEnumOptions([
        'general',
        { value: 'C123', label: 'Sales', extra: true },
      ]),
    ).toEqual([
      { value: 'general', label: 'general' },
      { value: 'C123', label: 'Sales' },
    ]);
  });

  it('should drop malformed options and non-array results', () => {
    expect(
      parseWorkflowCodeFieldsDynamicEnumOptions([
        42,
        null,
        { value: 'C123' },
        { value: 1, label: 'Sales' },
      ]),
    ).toEqual([]);
    expect(parseWorkflowCodeFieldsDynamicEnumOptions({ options: [] })).toEqual(
      [],
    );
    expect(parseWorkflowCodeFieldsDynamicEnumOptions(undefined)).toEqual([]);
  });
});
