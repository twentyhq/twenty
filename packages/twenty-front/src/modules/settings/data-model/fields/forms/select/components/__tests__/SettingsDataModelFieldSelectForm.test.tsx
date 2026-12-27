import { zodResolver } from '@hookform/resolvers/zod';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { FormProvider, useForm } from 'react-hook-form';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from 'twenty-ui/components/feedback';

import {
  SettingsDataModelFieldSelectForm,
  settingsDataModelFieldSelectFormSchema,
} from '@/settings/data-model/fields/forms/select/components/SettingsDataModelFieldSelectForm';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const SAME_VALUES_MESSAGE = 'Options must have unique API values';

const SelectForm = () => {
  const formConfig = useForm({
    mode: 'onTouched',
    resolver: zodResolver(settingsDataModelFieldSelectFormSchema),
  });

  return (
    // oxlint-disable-next-line react/jsx-props-no-spreading
    <FormProvider {...formConfig}>
      <SettingsDataModelFieldSelectForm
        existingFieldMetadataId=""
        fieldType={FieldMetadataType.SELECT}
      />
      <button disabled={!formConfig.formState.isValid}>Save</button>
    </FormProvider>
  );
};

const renderSelectForm = () =>
  render(
    <I18nProvider i18n={i18n}>
      <Provider store={createStore()}>
        <MemoryRouter>
          <ToastProvider>
            <SelectForm />
          </ToastProvider>
        </MemoryRouter>
      </Provider>
    </I18nProvider>,
  );

const getSaveButton = () => screen.getByRole('button', { name: 'Save' });

describe('SettingsDataModelFieldSelectForm', () => {
  it('should say why renamed options with the same API value cannot be saved', async () => {
    const user = userEvent.setup();

    renderSelectForm();
    await user.clear(screen.getByDisplayValue('Option 1'));
    await user.keyboard('A+');
    await user.click(screen.getByRole('button', { name: 'Add option' }));

    await user.clear(screen.getByDisplayValue('Option 2'));
    await user.keyboard('A');

    expect(await screen.findByText(SAME_VALUES_MESSAGE)).toBeVisible();
    expect(getSaveButton()).toBeDisabled();

    await user.keyboard('B');

    expect(screen.queryByText(SAME_VALUES_MESSAGE)).not.toBeInTheDocument();
    expect(getSaveButton()).toBeEnabled();
  });

  it('should say it for options entered in bulk too', async () => {
    const user = userEvent.setup();

    renderSelectForm();
    const [listMenuButton] = screen.getAllByRole('button', {
      name: 'More options',
    });

    await user.click(listMenuButton);
    await user.click(await screen.findByText('Bulk edit'));

    const bulkInput = screen.getByPlaceholderText('Enter one option per line');

    await user.clear(bulkInput);
    await user.type(bulkInput, 'A+{Enter}A');

    expect(await screen.findByText(SAME_VALUES_MESSAGE)).toBeVisible();
  });
});
