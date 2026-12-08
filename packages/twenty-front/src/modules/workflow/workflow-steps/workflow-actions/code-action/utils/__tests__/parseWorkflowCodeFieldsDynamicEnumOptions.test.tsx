import { parseWorkflowCodeFieldsDynamicEnumOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/parseWorkflowCodeFieldsDynamicEnumOptions';
import { Avatar } from 'twenty-ui/primitives/data-display';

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

  it('should show the logo of an option that has an http logoUrl', () => {
    expect(
      parseWorkflowCodeFieldsDynamicEnumOptions([
        {
          value: 'C123',
          label: 'Sales',
          logoUrl: 'https://example.com/sales.png',
        },
      ]),
    ).toEqual([
      {
        value: 'C123',
        label: 'Sales',
        LeftComponent: (
          <Avatar
            shape="square"
            size="md"
            name="Sales"
            src="https://example.com/sales.png"
          />
        ),
      },
    ]);
  });

  it('should keep an option without logo when its logoUrl is not an http url', () => {
    expect(
      parseWorkflowCodeFieldsDynamicEnumOptions([
        {
          value: 'C123',
          label: 'Sales',
          logoUrl: 'data:image/png;base64,AAAA',
        },
        { value: 'C456', label: 'Support', logoUrl: '/sales.png' },
        { value: 'C789', label: 'Ops', logoUrl: 42 },
      ]),
    ).toEqual([
      { value: 'C123', label: 'Sales' },
      { value: 'C456', label: 'Support' },
      { value: 'C789', label: 'Ops' },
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
