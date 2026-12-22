import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { ViewBarDetails } from '@/views/components/ViewBarDetails';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { ViewFilterOperand } from 'twenty-shared/types';
import { ComponentDecorator } from 'twenty-ui/testing';
import { ViewPresetFilter } from '~/generated-metadata/graphql';
import { ContextStoreDecorator } from '~/testing/decorators/ContextStoreDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { RecordTableDecorator } from '~/testing/decorators/RecordTableDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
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

const loadNameFilter = async ({
  viewBarId,
  value,
}: {
  viewBarId: string;
  value: string;
}) => {
  const nameField = getMockFieldMetadataItemOrThrow({
    objectMetadataItem: getMockObjectMetadataItemOrThrow('company'),
    fieldName: 'name',
  });

  await waitFor(() =>
    expect(
      jotaiStore.get(
        contextStoreCurrentViewIdComponentState.atomFamily({
          instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
        }),
      ),
    ).toBe(companyView.id),
  );
  jotaiStore.set(
    currentRecordFiltersComponentState.atomFamily({ instanceId: viewBarId }),
    [
      {
        id: 'name-filter',
        fieldMetadataId: nameField.id,
        label: nameField.label,
        type: 'TEXT',
        operand: ViewFilterOperand.CONTAINS,
        value,
        displayValue: value,
      },
    ],
  );
};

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

    const presetChip = within(
      await canvas.findByRole('group', { name: 'Status filter' }),
    );

    for (const name of ['Status', 'is', 'Open']) {
      await expect(presetChip.getByRole('button', { name })).toBeDisabled();
    }
    await expect(
      canvas.queryByRole('button', { name: /Remove/ }),
    ).not.toBeInTheDocument();
  },
};

export const AddFilterWhileTheOnlyFilterIsEmpty: Story = {
  args: { hasFilterButton: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await loadNameFilter({ viewBarId: args.viewBarId, value: '' });

    await waitFor(async () =>
      expect(
        await canvas.findByRole('textbox', { name: 'Name value' }),
      ).toHaveFocus(),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Add filter' }));

    await waitFor(() =>
      expect(canvas.queryByRole('group', { name: 'Name filter' })).toBeNull(),
    );
    await expect(
      await screen.findByRole('dialog', { name: 'Add filter' }),
    ).toBeVisible();
  },
};

export const FieldMenuStaysUnderItsChip: Story = {
  args: { hasFilterButton: true },
  decorators: [
    (Story) => (
      <div style={{ paddingTop: '45vh' }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await loadNameFilter({ viewBarId: args.viewBarId, value: 'Acme' });

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Add filter' }),
    );

    const chip = canvas.getByRole('group', { name: 'Select field filter' });
    const menu = await screen.findByRole('dialog', { name: 'Add filter' });

    await waitFor(() =>
      expect(menu.getBoundingClientRect().left).toBeCloseTo(
        chip.getBoundingClientRect().left,
        0,
      ),
    );
  },
};
