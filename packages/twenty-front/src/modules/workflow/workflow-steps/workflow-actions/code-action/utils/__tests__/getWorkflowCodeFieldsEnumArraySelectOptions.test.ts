import { getWorkflowCodeFieldsEnumArraySelectOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsEnumArraySelectOptions';
import { type InputSchemaProperty } from 'twenty-shared/workflow';

const ITEMS_PROPERTY: InputSchemaProperty = {
  type: 'string',
  enum: ['email', 'sms'],
};

describe('getWorkflowCodeFieldsEnumArraySelectOptions', () => {
  it('should keep selected values missing from the enum as options', () => {
    expect(
      getWorkflowCodeFieldsEnumArraySelectOptions({
        itemsProperty: ITEMS_PROPERTY,
        selectedValues: ['sms', 'fax', 'fax'],
      }),
    ).toEqual([
      { value: 'email', label: 'email' },
      { value: 'sms', label: 'sms' },
      { value: 'fax', label: 'fax' },
    ]);
  });

  it('should list the options loaded from the options logic function', () => {
    expect(
      getWorkflowCodeFieldsEnumArraySelectOptions({
        itemsProperty: { type: 'string' },
        selectedValues: ['C123', 'C999'],
        dynamicEnumOptions: [{ value: 'C123', label: 'Sales' }],
      }),
    ).toEqual([
      { value: 'C123', label: 'Sales' },
      { value: 'C999', label: 'C999' },
    ]);
  });

  it('should not add an option for an empty selected value', () => {
    expect(
      getWorkflowCodeFieldsEnumArraySelectOptions({
        itemsProperty: ITEMS_PROPERTY,
        selectedValues: ['', null],
      }),
    ).toEqual([
      { value: 'email', label: 'email' },
      { value: 'sms', label: 'sms' },
    ]);
  });

  it('should only return the enum options for a variable', () => {
    expect(
      getWorkflowCodeFieldsEnumArraySelectOptions({
        itemsProperty: ITEMS_PROPERTY,
        selectedValues: '{{trigger.fields}}',
      }),
    ).toEqual([
      { value: 'email', label: 'email' },
      { value: 'sms', label: 'sms' },
    ]);
  });
});
