import { InboxViewContext } from '@/inbox/contexts/InboxViewContext';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { ViewBarDetails } from '@/views/components/ViewBarDetails';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
import { ViewPresetFilter } from '~/generated-metadata/graphql';
import { ContextStoreDecorator } from '~/testing/decorators/ContextStoreDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { RecordTableDecorator } from '~/testing/decorators/RecordTableDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedViews } from '~/testing/mock-data/generated/metadata/views/mock-views-data';
import { setTestViewsInMetadataStore } from '~/testing/utils/setTestViewsInMetadataStore';

const companyView = mockedViews.find((view) => view.name === 'All Companies')!;

const meta: Meta<typeof ViewBarDetails> = {
  title: 'Modules/Views/ViewBarDetails',
  component: ViewBarDetails,
  decorators: [
    ComponentDecorator,
    MemoryRouterDecorator,
    RecordTableDecorator,
    ContextStoreDecorator,
    ObjectMetadataItemsDecorator,
  ],
  args: {
    viewBarId: getRecordIndexIdFromObjectNamePluralAndViewId(
      'companies',
      companyView.id,
    ),
    objectNamePlural: 'companies',
  },
  parameters: {
    recordTableObjectNameSingular: 'company',
    msw: graphqlMocks,
  },
};

export default meta;
type Story = StoryObj<typeof ViewBarDetails>;

export const PresetFilter: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const currentViewIdState =
      contextStoreCurrentViewIdComponentState.atomFamily({
        instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
      });

    await waitFor(() =>
      expect(jotaiStore.get(currentViewIdState)).toBe(companyView.id),
    );
    setTestViewsInMetadataStore(jotaiStore, [
      { ...companyView, presetFilter: ViewPresetFilter.INBOX_OPEN },
    ]);

    await expect(await canvas.findByText('Status')).toBeVisible();
    await expect(canvas.getByText(': Open')).toBeVisible();
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
  },
};

export const ChannelMentions: Story = {
  decorators: [
    (Story) => (
      <InboxViewContext.Provider
        value={{
          currentView: {
            ...companyView,
            presetFilter: ViewPresetFilter.INBOX_MENTIONS,
          },
          views: [companyView],
          channel: { id: 'support', name: 'Support' },
        }}
      >
        <Story />
      </InboxViewContext.Provider>
    ),
  ],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Mentions')).toBeVisible();
    jotaiStore.set(
      anyFieldFilterValueComponentState.atomFamily({
        instanceId: args.viewBarId,
      }),
      'Acme',
    );

    await userEvent.click(await canvas.findByRole('button', { name: 'Reset' }));

    await expect(canvas.queryByText(': Acme')).not.toBeInTheDocument();
    await expect(canvas.getByText(': Support')).toBeVisible();
    await expect(canvas.getByText('Mentions')).toBeVisible();
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
  },
};
