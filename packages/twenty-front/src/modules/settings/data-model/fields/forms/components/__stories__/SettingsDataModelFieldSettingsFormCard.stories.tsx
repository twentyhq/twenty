import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { FieldMetadataType } from '~/generated-metadata/graphql';
import { FormProviderDecorator } from '~/testing/decorators/FormProviderDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';

import { SettingsDataModelFieldSettingsFormCard } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldSettingsFormCard';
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

export const WithRelationForm: Story = {
  args: {
    existingFieldMetadataId: 'new-field',
    fieldType: FieldMetadataType.RELATION,
    objectNameSingular: 'company',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() => {
      expect(canvas.getByText('Housecall Pro')).toBeVisible();
    });
  },
};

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

    await userEvent.click(optionActionsTrigger);
    const defaultOptionActions = await body.findByRole('menu', {
      name: 'More options',
    });

    expect(
      within(defaultOptionActions).queryByRole('menuitem', {
        name: 'Remove as default',
      }),
    ).not.toBeInTheDocument();
    expect(
      within(defaultOptionActions).queryByRole('menuitem', {
        name: 'Remove option',
      }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      within(defaultOptionActions).getByRole('menuitem', {
        name: 'Add description',
      }),
    );
    const descriptionInput =
      await body.findByPlaceholderText('Add a description');

    await userEvent.type(descriptionInput, 'Shown in pickers');
    expect(descriptionInput).toHaveValue('Shown in pickers');
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(body.queryByRole('menu')).not.toBeInTheDocument(),
    );
    expect(canvas.getByLabelText('Description')).toBeVisible();

    await userEvent.click(optionActionsTrigger);
    expect(
      await body.findByRole('menuitem', { name: 'Edit description' }),
    ).toBeVisible();
    await userEvent.keyboard('{Escape}');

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
