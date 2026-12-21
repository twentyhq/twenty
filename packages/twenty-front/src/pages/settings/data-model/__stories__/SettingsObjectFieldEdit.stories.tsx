import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { isDefined } from 'twenty-shared/utils';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';

import { SettingsObjectFieldEdit } from '~/pages/settings/data-model/SettingsObjectFieldEdit';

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
  beforeEach: () => {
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
  },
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
