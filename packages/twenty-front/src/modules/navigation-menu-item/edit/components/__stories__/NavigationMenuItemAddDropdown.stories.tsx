import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconPlus } from 'twenty-ui/icon';
import { NavigationMenuItemType } from 'twenty-shared/types';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { navigationMenuItemsDraftState } from '@/navigation-menu-item/common/states/navigationMenuItemsDraftState';
import { selectedNavigationMenuItemIdInEditModeState } from '@/navigation-menu-item/common/states/selectedNavigationMenuItemIdInEditModeState';
import { NavigationMenuItemAddDropdown } from '@/navigation-menu-item/edit/components/NavigationMenuItemAddDropdown';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { ComponentWithRouterDecorator } from '~/testing/decorators/ComponentWithRouterDecorator';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { PermissionFlagsDecorator } from '~/testing/decorators/PermissionFlagsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import {
  type FindManyAgentsQuery,
  PermissionFlagType,
} from '~/generated-metadata/graphql';

const MOCKED_AGENT_LABEL = 'Lead scorer';
const HIDDEN_FOLDER_NAME = 'Archived projects';

const meta: Meta<typeof NavigationMenuItemAddDropdown> = {
  title: 'Modules/NavigationMenuItem/NavigationMenuItemAddDropdown',
  component: NavigationMenuItemAddDropdown,
  decorators: [
    ComponentWithRouterDecorator,
    ObjectMetadataItemsDecorator,
    IconsProviderDecorator,
    ToastDecorator,
    PermissionFlagsDecorator,
  ],
  parameters: {
    permissionFlags: [PermissionFlagType.WORKFLOWS, PermissionFlagType.AI],
    msw: {
      handlers: [
        graphql.query<FindManyAgentsQuery>('FindManyAgents', () =>
          HttpResponse.json({
            data: {
              findManyAgents: [
                {
                  __typename: 'Agent',
                  id: '20202020-0000-4000-8000-000000000001',
                  universalIdentifier: '20202020-0000-4000-8000-000000000002',
                  name: 'leadScorer',
                  label: MOCKED_AGENT_LABEL,
                  description: null,
                  icon: null,
                  avatarColor: null,
                  avatarShape: null,
                  avatarFace: null,
                  prompt: '',
                  modelId: 'auto',
                  responseFormat: null,
                  roleId: null,
                  isSystem: false,
                  isActive: true,
                  modelConfiguration: null,
                  triggers: [],
                  applicationId: null,
                  createdAt: '2026-01-01T00:00:00.000Z',
                  updatedAt: '2026-01-01T00:00:00.000Z',
                },
              ],
            },
          }),
        ),
      ],
    },
  },
  beforeEach: () => {
    jotaiStore.set(isLayoutCustomizationModeEnabledState.atom, true);
    jotaiStore.set(navigationMenuItemsDraftState.atom, []);
  },
  render: ({ section, shouldShowHiddenItems }) => (
    <NavigationMenuItemAddDropdown
      instanceId="workspace-header"
      section={section}
      shouldShowHiddenItems={shouldShowHiddenItems}
      position={0}
    >
      <LightIconButton aria-label="Add">
        <IconPlus />
      </LightIconButton>
    </NavigationMenuItemAddDropdown>
  ),
};

export default meta;
type Story = StoryObj<typeof NavigationMenuItemAddDropdown>;

const openAddItemPicker = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  const body = within(canvasElement.ownerDocument.body);
  const [addTrigger] = await canvas.findAllByRole('button', { name: 'Add' });

  await userEvent.click(addTrigger);

  return within(await body.findByRole('dialog', { name: 'Add item' }));
};

export const AddButtonIsTheOnlyTabStop: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const addButton = (
      await canvas.findAllByRole('button', { name: 'Add' })
    ).find((button) => button.tagName === 'BUTTON');

    await userEvent.tab();
    await expect(addButton).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    const picker = await body.findByRole('dialog', { name: 'Add item' });

    await waitFor(() => expect(picker).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(picker).not.toBeInTheDocument());
    await waitFor(() => expect(addButton).toHaveFocus());
  },
};

export const WorkspaceOffersAutomations: Story = {
  args: { section: 'workspace' },
  play: async ({ canvasElement }) => {
    const picker = await openAddItemPicker(canvasElement);

    await userEvent.click(await picker.findByText('Automations'));

    await expect(await picker.findByText(MOCKED_AGENT_LABEL)).toBeVisible();
  },
};

export const FavoritesOfferOnlyNativePagesInAutomations: Story = {
  args: { section: 'favorite' },
  play: async ({ canvasElement }) => {
    const picker = await openAddItemPicker(canvasElement);

    await userEvent.click(await picker.findByText('Automations'));

    await expect(await picker.findByText('Agents')).toBeVisible();
    await expect(
      picker.queryByText(MOCKED_AGENT_LABEL),
    ).not.toBeInTheDocument();
  },
};

export const WorkspaceHeaderShowsEveryItemTypeWithoutScrolling: Story = {
  args: { section: 'workspace', shouldShowHiddenItems: true },
  play: async ({ canvasElement }) => {
    const navigationMenuItemsAtom = metadataStoreState.atomFamily(
      'navigationMenuItems',
    );

    await waitFor(() =>
      expect(jotaiStore.get(navigationMenuItemsAtom).status).toBe('up-to-date'),
    );

    const navigationMenuItems = jotaiStore.get(navigationMenuItemsAtom);

    jotaiStore.set(navigationMenuItemsAtom, {
      ...navigationMenuItems,
      current: [
        ...navigationMenuItems.current,
        {
          id: '20202020-0000-4000-8000-000000000003',
          type: NavigationMenuItemType.FOLDER,
          name: HIDDEN_FOLDER_NAME,
          isActive: false,
          parentId: null,
          userWorkspaceId: null,
          position: 0,
        },
      ],
    });

    const picker = await openAddItemPicker(canvasElement);

    for (const label of [
      'Object',
      'View',
      'Record',
      'Folder',
      'Link',
      'Automations',
      'Page',
      HIDDEN_FOLDER_NAME,
    ]) {
      const item = await picker.findByText(label);

      await expect(item.closest('[data-scrollable]')).toBeNull();
    }
  },
};

export const AddingAnItemSelectsOnlyFoldersAndLinks: Story = {
  args: { section: 'workspace' },
  play: async ({ canvasElement }) => {
    jotaiStore.set(selectedNavigationMenuItemIdInEditModeState.atom, null);

    const automationsPicker = await openAddItemPicker(canvasElement);

    await userEvent.click(await automationsPicker.findByText('Automations'));
    await userEvent.click(
      await automationsPicker.findByText(MOCKED_AGENT_LABEL),
    );

    await waitFor(() =>
      expect(jotaiStore.get(navigationMenuItemsDraftState.atom)).toHaveLength(
        1,
      ),
    );
    await expect(
      jotaiStore.get(selectedNavigationMenuItemIdInEditModeState.atom),
    ).toBeNull();

    const folderPicker = await openAddItemPicker(canvasElement);

    await userEvent.click(await folderPicker.findByText('Folder'));

    await waitFor(() =>
      expect(
        jotaiStore
          .get(navigationMenuItemsDraftState.atom)
          ?.find(
            ({ id }) =>
              id ===
              jotaiStore.get(selectedNavigationMenuItemIdInEditModeState.atom),
          )?.type,
      ).toBe(NavigationMenuItemType.FOLDER),
    );
  },
};
