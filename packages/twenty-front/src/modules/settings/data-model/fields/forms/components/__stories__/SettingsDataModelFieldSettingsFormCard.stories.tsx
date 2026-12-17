import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';

import { FieldMetadataType } from '~/generated-metadata/graphql';
import { FormProviderDecorator } from '~/testing/decorators/FormProviderDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';

import { SettingsDataModelFieldSettingsFormCard } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldSettingsFormCard';
import { Toaster } from 'twenty-ui/components/feedback';
import { ComponentDecorator } from 'twenty-ui/testing';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const mockedCompanyObjectMetadataItem =
  getTestEnrichedObjectMetadataItemsMock().find(
    (item) => item.nameSingular === 'company',
  );

if (!mockedCompanyObjectMetadataItem) {
  throw new Error('Company object metadata item not found');
}

const fieldMetadataItem = mockedCompanyObjectMetadataItem.fields.find(
  ({ type }) => type === FieldMetadataType.TEXT,
)!;

const meta: Meta<typeof SettingsDataModelFieldSettingsFormCard> = {
  title:
    'Modules/Settings/DataModel/Fields/Forms/SettingsDataModelFieldSettingsFormCard',
  component: SettingsDataModelFieldSettingsFormCard,
  decorators: [
    MemoryRouterDecorator,
    ComponentDecorator,
    ObjectMetadataItemsDecorator,
    ToastDecorator,
    FormProviderDecorator,
  ],
  args: {
    existingFieldMetadataId: fieldMetadataItem.id,
    fieldType: FieldMetadataType.TEXT,
    objectNameSingular: mockedCompanyObjectMetadataItem.nameSingular,
  },
  parameters: {
    container: { width: 512 },
    msw: graphqlMocks,
  },
};

export default meta;
type Story = StoryObj<typeof SettingsDataModelFieldSettingsFormCard>;

export const Default: Story = {};

export const WithSelectForm: Story = {
  args: {
    existingFieldMetadataId: 'new-field',
    fieldType: FieldMetadataType.SELECT,
    objectNameSingular: 'company',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const [optionsMenuTrigger, optionActionsTrigger] =
      await canvas.findAllByRole('button', { name: 'More options' });

    await userEvent.click(optionActionsTrigger);
    const optionActions = await body.findByRole('menu', {
      name: 'More options',
    });

    expect(
      within(optionActions).getByRole('menuitem', { name: 'Remove option' }),
    ).toBeVisible();
    await userEvent.click(
      within(optionActions).getByRole('menuitem', { name: 'Set as default' }),
    );
    await waitFor(() => expect(optionActions).not.toBeInTheDocument());

    expect(optionActionsTrigger).toBeDisabled();

    const descriptionInput = canvas.getByPlaceholderText('Add a description');

    await userEvent.type(descriptionInput, 'Shown in pickers');
    expect(descriptionInput).toHaveValue('Shown in pickers');

    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(canvas.getAllByPlaceholderText('Add a description')).toHaveLength(
        2,
      ),
    );
    await userEvent.keyboard('{Backspace}{Backspace}');
    await waitFor(() =>
      expect(canvas.getAllByPlaceholderText('Add a description')).toHaveLength(
        1,
      ),
    );

    const colorTrigger = canvas.getByRole('button', { name: 'Color' });

    await userEvent.click(colorTrigger);
    const colorPicker = await body.findByRole('dialog', { name: 'Color' });

    await userEvent.type(
      within(colorPicker).getByRole('searchbox', { name: 'Search colors' }),
      'red',
    );
    await userEvent.click(
      within(colorPicker).getByRole('option', { name: 'Red' }),
    );
    await waitFor(() => expect(colorPicker).not.toBeInTheDocument());
    await waitFor(() => expect(colorTrigger).toHaveFocus());
    await userEvent.click(colorTrigger);
    const reopenedColorPicker = await body.findByRole('dialog', {
      name: 'Color',
    });
    expect(
      within(reopenedColorPicker).getByRole('option', { name: 'Red' }),
    ).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Escape}');

    await userEvent.click(optionsMenuTrigger);
    const optionsMenu = await body.findByRole('menu', {
      name: 'More options',
    });

    await userEvent.click(
      within(optionsMenu).getByRole('menuitem', { name: 'Bulk edit' }),
    );
    expect(
      await canvas.findByPlaceholderText('Enter one option per line'),
    ).toHaveValue('Option 1');
    await userEvent.click(optionsMenuTrigger);
    await userEvent.click(
      await body.findByRole('menuitem', { name: 'Single edit' }),
    );
    expect(await canvas.findByDisplayValue('Option 1')).toBeVisible();

    await userEvent.click(optionsMenuTrigger);
    await userEvent.click(
      await body.findByRole('menuitem', { name: 'Remove all' }),
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole('button', { name: 'Color' }),
      ).not.toBeInTheDocument(),
    );
  },
};

export const SelectOptionKeyboardEditing: Story = {
  args: WithSelectForm.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const firstOption = await canvas.findByDisplayValue('Option 1');

    await userEvent.clear(firstOption);
    await userEvent.type(firstOption, 'Qualified');
    await userEvent.keyboard('{Enter}');
    const secondOption = await canvas.findByDisplayValue('Option 2');

    await waitFor(() => expect(secondOption).toHaveFocus());
    await userEvent.keyboard('{Backspace}');
    expect(secondOption).toHaveValue('');

    await userEvent.keyboard('{Backspace>}');
    await waitFor(() => expect(firstOption).toHaveFocus());
    expect(
      fireEvent.keyDown(firstOption, { key: 'Backspace', repeat: true }),
    ).toBe(false);
    await userEvent.keyboard('{/Backspace}');
    expect(firstOption).toHaveValue('Qualified');

    await userEvent.keyboard('{Backspace>}');
    expect(
      fireEvent.keyDown(firstOption, { key: 'Backspace', repeat: true }),
    ).toBe(true);
    await userEvent.keyboard('{/Backspace}');

    await userEvent.clear(firstOption);
    await userEvent.keyboard('{Backspace}');
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Add option' })).toHaveFocus(),
    );
  },
};

export const PasteSelectOptions: Story = {
  args: WithSelectForm.args,
  decorators: [
    (Story) => (
      <>
        <Story />
        <Toaster getToastProps={() => ({ progress: 100 })} />
      </>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const firstOption = await canvas.findByDisplayValue('Option 1');

    await userEvent.clear(firstOption);
    await userEvent.paste('Open\n✅\nClosed');

    expect(firstOption).toHaveValue('Open');
    expect(await canvas.findByDisplayValue('Closed')).toHaveFocus();
    expect(canvas.getAllByPlaceholderText('Add a description')).toHaveLength(2);
    expect(
      await body.findByText('Skipped one option with an invalid API value'),
    ).toBeVisible();
  },
};
