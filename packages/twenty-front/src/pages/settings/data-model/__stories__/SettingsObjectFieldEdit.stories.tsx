import {
  type Decorator,
  type Meta,
  type StoryObj,
} from '@storybook/react-vite';
import { HttpResponse } from 'msw';
import { useEffect, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { isDefined } from 'twenty-shared/utils';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks, metadataGraphql } from '~/testing/graphqlMocks';

import { SettingsObjectFieldEdit } from '~/pages/settings/data-model/SettingsObjectFieldEdit';

const updateOneFieldMetadataItem = fn();

const makePetFieldsCustom = () => {
  const previousWorkspace = jotaiStore.get(currentWorkspaceState.atom);
  const petObjectMetadata = getTestEnrichedObjectMetadataItemsMock().find(
    (object) => object.namePlural === 'pets',
  );
  if (
    !isDefined(petObjectMetadata?.applicationId) ||
    !isDefined(mockCurrentWorkspace.workspaceCustomApplication)
  ) {
    throw new Error('Missing custom object fixture');
  }
  jotaiStore.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    workspaceCustomApplicationId: petObjectMetadata.applicationId,
    workspaceCustomApplication: {
      ...mockCurrentWorkspace.workspaceCustomApplication,
      id: petObjectMetadata.applicationId,
    },
  });
  return () => jotaiStore.set(currentWorkspaceState.atom, previousWorkspace);
};

const AgeComputedOnSaveDecorator: Decorator = (Story) => {
  const [isAgeComputedOnSave, setIsAgeComputedOnSave] = useState(false);

  useEffect(() => {
    const fieldMetadataItemsAtom =
      metadataStoreState.atomFamily('fieldMetadataItems');
    const previousEntry = jotaiStore.get(fieldMetadataItemsAtom);

    jotaiStore.set(fieldMetadataItemsAtom, {
      ...previousEntry,
      current: previousEntry.current.map((fieldMetadataItem) =>
        'name' in fieldMetadataItem && fieldMetadataItem.name === 'age'
          ? {
              ...fieldMetadataItem,
              formula: { expression: '1 + 1', evaluation: 'WRITE_TIME' },
            }
          : fieldMetadataItem,
      ),
    });
    setIsAgeComputedOnSave(true);

    return () => jotaiStore.set(fieldMetadataItemsAtom, previousEntry);
  }, []);

  return isAgeComputedOnSave ? <Story /> : <></>;
};

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/Settings/DataModel/SettingsObjectFieldEdit',
  component: SettingsObjectFieldEdit,
  decorators: [PageDecorator],
  args: {
    routePath: '/settings/objects/:objectNamePlural/:fieldName',
    routeParams: { ':objectNamePlural': 'companies', ':fieldName': 'name' },
  },
  parameters: {
    msw: graphqlMocks,
  },
};

export default meta;

export type Story = StoryObj<typeof SettingsObjectFieldEdit>;

export const StandardField: Story = {};

export const CustomField: Story = {
  args: {
    routeParams: {
      ':objectNamePlural': 'companies',
      ':fieldName': 'employees',
    },
  },
};

export const InvalidApiName: Story = {
  args: {
    routeParams: { ':objectNamePlural': 'pets', ':fieldName': 'age' },
  },
  beforeEach: makePetFieldsCustom,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: /Show advanced settings/ }),
    );
    const apiNameInput = await canvas.findByDisplayValue('age');
    const save = canvas.getByRole('button', { name: 'Save' });
    await userEvent.clear(apiNameInput);
    await userEvent.click(
      canvas.getByRole('button', { name: 'Hide advanced settings' }),
    );
    await expect(
      await canvas.findByText('Name cannot be empty.'),
    ).toBeVisible();
    await expect(save).toBeDisabled();
    await userEvent.type(apiNameInput, 'petAge');
    await waitFor(() => expect(save).toBeEnabled());
    await userEvent.clear(apiNameInput);
    await userEvent.click(
      canvas.getByRole('switch', { name: /Synchronize Field Label/ }),
    );
    await waitFor(() => expect(save).toBeEnabled());
    await userEvent.click(
      canvas.getByRole('button', { name: 'Hide advanced settings' }),
    );
    await expect(
      await canvas.findByRole('button', { name: /Show advanced settings/ }),
    ).toBeVisible();
  },
};

export const ComputeOnReadWarnsAboutValidationRules: Story = {
  args: {
    routeParams: { ':objectNamePlural': 'pets', ':fieldName': 'age' },
    additionalRoutes: ['/settings/objects/pets'],
  },
  decorators: [AgeComputedOnSaveDecorator],
  beforeEach: () => {
    updateOneFieldMetadataItem.mockClear();

    return makePetFieldsCustom();
  },
  parameters: {
    msw: {
      handlers: [
        metadataGraphql.query('FindValidationRulesReadingField', () =>
          HttpResponse.json({
            data: {
              validationRulesReadingField: [
                {
                  __typename: 'ValidationRule',
                  id: '20202020-0000-4000-8000-000000000010',
                  objectMetadataId: '20202020-0000-4000-8000-000000000002',
                  name: 'Pet is an adult',
                  description: null,
                  icon: null,
                  errorFieldMetadataId: null,
                  expression: 'age > 1',
                  message: 'Choose an adult pet',
                  isActive: true,
                },
              ],
            },
          }),
        ),
        metadataGraphql.mutation(
          'UpdateOneFieldMetadataItem',
          ({ variables }) => {
            updateOneFieldMetadataItem(variables);

            return HttpResponse.json({ data: { updateOneField: null } });
          },
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'On save' }),
    );
    await userEvent.click(await body.findByRole('option', { name: 'On read' }));
    const save = canvas.getByRole('button', { name: 'Save' });
    await waitFor(() => expect(save).toBeEnabled());
    await userEvent.click(save);

    const dialog = within(
      await body.findByRole('dialog', { name: 'Compute Age on read?' }),
    );
    expect(
      dialog.getByText(
        'This will also deactivate the validation rule Pet is an adult.',
      ),
    ).toBeVisible();
    expect(updateOneFieldMetadataItem).not.toHaveBeenCalled();

    await userEvent.click(
      dialog.getByRole('button', { name: 'Compute on read' }),
    );
    await waitFor(() =>
      expect(updateOneFieldMetadataItem).toHaveBeenCalledWith(
        expect.objectContaining({
          updatePayload: {
            formula: { expression: '1 + 1', evaluation: 'QUERY_TIME' },
          },
        }),
      ),
    );
    expect(
      await canvas.findByText('Navigated to /settings/objects/pets'),
    ).toBeVisible();
  },
};
