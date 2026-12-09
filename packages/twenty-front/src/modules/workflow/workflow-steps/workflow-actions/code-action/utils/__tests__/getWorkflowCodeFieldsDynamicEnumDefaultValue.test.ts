import { getWorkflowCodeFieldsDynamicEnumDefaultValue } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsDynamicEnumDefaultValue';

describe('getWorkflowCodeFieldsDynamicEnumDefaultValue', () => {
  it('should return the value of the first option marked as default', () => {
    expect(
      getWorkflowCodeFieldsDynamicEnumDefaultValue([
        'general',
        { value: 'C123', label: 'Sales' },
        { value: 'C456', label: 'Support', isDefault: true },
        { value: 'C789', label: 'Ops', isDefault: true },
      ]),
    ).toBe('C456');
  });

  it('should return null when no valid option is marked as default', () => {
    expect(
      getWorkflowCodeFieldsDynamicEnumDefaultValue([
        'general',
        { value: 'C123', label: 'Sales', isDefault: 'true' },
        { value: 'C456', isDefault: true },
        { value: 1, label: 'Ops', isDefault: true },
      ]),
    ).toBeNull();
    expect(
      getWorkflowCodeFieldsDynamicEnumDefaultValue({ isDefault: true }),
    ).toBeNull();
    expect(getWorkflowCodeFieldsDynamicEnumDefaultValue(undefined)).toBeNull();
  });
});
