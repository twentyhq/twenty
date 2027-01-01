import { FormPhoneFieldInput } from '@/object-record/record-field/ui/form-types/components/FormPhoneFieldInput';
import { type FieldPhonesValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';

jest.mock(
  '@/object-record/record-field/ui/form-types/components/VariableChipStandalone',
  () => ({
    VariableChipStandalone: ({
      rawVariableName,
    }: {
      rawVariableName: string;
    }) => <span>{rawVariableName}</span>,
  }),
);

const CATEGORIES = [
  {
    id: 'mobile',
    label: 'Mobile',
    value: 'MOBILE',
    icon: 'IconDeviceMobile',
    position: 0,
  },
  {
    id: 'work',
    label: 'Work',
    value: 'WORK',
    icon: 'IconBriefcase',
    position: 1,
  },
];

const PHONE: FieldPhonesValue = {
  primaryPhoneNumber: '612345678',
  primaryPhoneCountryCode: 'FR',
  primaryPhoneCallingCode: '+33',
  primaryPhoneCategory: null,
};

const renderPhoneInput = (categories = CATEGORIES) => {
  const onChange = jest.fn();

  render(
    <I18nProvider i18n={i18n}>
      <Provider store={createStore()}>
        <FormPhoneFieldInput
          defaultValue={PHONE}
          onChange={onChange}
          categories={categories}
        />
      </Provider>
    </I18nProvider>,
  );

  return { onChange };
};

describe('FormPhoneFieldInput', () => {
  it('should set the category and keep the number', async () => {
    const user = userEvent.setup();
    const { onChange } = renderPhoneInput();

    await user.click(screen.getByText('No category'));
    await user.click(await screen.findByText('Mobile'));

    expect(onChange).toHaveBeenLastCalledWith({
      ...PHONE,
      primaryPhoneCategory: 'MOBILE',
    });
  });

  it('should not offer a category when the field has none', () => {
    renderPhoneInput([]);

    expect(screen.queryByText('Category')).not.toBeInTheDocument();
  });
});
