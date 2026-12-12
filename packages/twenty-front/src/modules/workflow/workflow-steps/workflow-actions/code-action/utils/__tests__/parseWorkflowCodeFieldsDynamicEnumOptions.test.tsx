import { parseWorkflowCodeFieldsDynamicEnumOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/parseWorkflowCodeFieldsDynamicEnumOptions';
import { Avatar } from 'twenty-ui/primitives/data-display';

describe('parseWorkflowCodeFieldsDynamicEnumOptions', () => {
  it('should accept plain values and labelled options', () => {
    expect(
      parseWorkflowCodeFieldsDynamicEnumOptions([
        'general',
        { value: 'C123', label: 'Sales', extra: true },
      ]),
    ).toEqual({
      options: [
        { value: 'general', label: 'general' },
        { value: 'C123', label: 'Sales' },
      ],
      defaultValue: null,
      callToAction: null,
    });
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
    ).toEqual({
      options: [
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
      ],
      defaultValue: null,
      callToAction: null,
    });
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
    ).toEqual({
      options: [
        { value: 'C123', label: 'Sales' },
        { value: 'C456', label: 'Support' },
        { value: 'C789', label: 'Ops' },
      ],
      defaultValue: null,
      callToAction: null,
    });
  });

  it('should return the value of the first valid option marked as default', () => {
    expect(
      parseWorkflowCodeFieldsDynamicEnumOptions([
        'general',
        { value: 'C123', label: 'Sales', isDefault: 'true' },
        { value: 'C000', isDefault: true },
        { value: 'C456', label: 'Support', isDefault: true },
        { value: 'C789', label: 'Ops', isDefault: true },
      ]),
    ).toEqual({
      options: [
        { value: 'general', label: 'general' },
        { value: 'C123', label: 'Sales' },
        { value: 'C456', label: 'Support' },
        { value: 'C789', label: 'Ops' },
      ],
      defaultValue: 'C456',
      callToAction: null,
    });
  });

  it('should drop malformed options and non-array results', () => {
    const noOptions = {
      options: [],
      defaultValue: null,
      callToAction: null,
    };

    expect(
      parseWorkflowCodeFieldsDynamicEnumOptions([
        42,
        null,
        { value: 'C123' },
        { value: 1, label: 'Sales', isDefault: true },
      ]),
    ).toEqual(noOptions);
    expect(parseWorkflowCodeFieldsDynamicEnumOptions({ options: [] })).toEqual(
      noOptions,
    );
    expect(parseWorkflowCodeFieldsDynamicEnumOptions(undefined)).toEqual(
      noOptions,
    );
  });

  it('should read the options and the call to action of an object result', () => {
    expect(
      parseWorkflowCodeFieldsDynamicEnumOptions({
        options: [{ value: 'C123', label: 'Sales', isDefault: true }],
        callToAction: {
          label: 'Add account',
          target: '/settings/app-preferences/app-id',
        },
      }),
    ).toEqual({
      options: [{ value: 'C123', label: 'Sales' }],
      defaultValue: 'C123',
      callToAction: {
        label: 'Add account',
        target: '/settings/app-preferences/app-id',
      },
    });
  });

  it('should keep the call to action of an object result without options', () => {
    expect(
      parseWorkflowCodeFieldsDynamicEnumOptions({
        callToAction: { label: 'Add account', target: '/settings' },
      }),
    ).toEqual({
      options: [],
      defaultValue: null,
      callToAction: { label: 'Add account', target: '/settings' },
    });
  });
});
