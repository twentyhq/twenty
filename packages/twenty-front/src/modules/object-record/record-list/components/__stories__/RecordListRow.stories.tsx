import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';

import { headlessCommandContextApisState } from '@/command-menu-item/engine-command/states/headlessCommandContextApisState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { recordIndexIsCompactComponentState } from '@/object-record/record-index/states/recordIndexIsCompactComponentState';
import { recordIndexListPinnedFieldMetadataIdComponentState } from '@/object-record/record-index/states/recordIndexListPinnedFieldMetadataIdComponentState';
import { RecordList } from '@/object-record/record-list/components/RecordList';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';
import { isResizablePanelDraggingState } from '@/ui/layout/resizable-panel/states/isResizablePanelDraggingState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { ComponentDecorator } from 'twenty-ui/testing';
import { EngineComponentKey } from '~/generated-metadata/graphql';
import { ContextStoreDecorator } from '~/testing/decorators/ContextStoreDecorator';
import { FileUploadDecorator } from '~/testing/decorators/FileUploadDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { RecordTableDecorator } from '~/testing/decorators/RecordTableDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedCommandMenuItems } from '~/testing/mock-data/generated/metadata/command-menu-items/mock-command-menu-items-data';
import { mockedCompanyRecords } from '~/testing/mock-data/generated/data/companies/mock-companies-data';
import { mockedViews } from '~/testing/mock-data/generated/metadata/views/mock-views-data';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const RecordListRowStory = () => <RecordList />;

const companyObjectMetadataItem = getTestEnrichedObjectMetadataItemsMock().find(
  (objectMetadataItem) => objectMetadataItem.nameSingular === 'company',
)!;

const companyRecordIndexId = getRecordIndexIdFromObjectNamePluralAndViewId(
  companyObjectMetadataItem.namePlural,
  mockedViews.find((view) => view.name === 'All Companies')!.id,
);

const TWO_LINE_ROW_HEIGHT = 65;

const measureFirstRow = (canvasElement: HTMLElement) => {
  const [firstRow] = within(canvasElement).getAllByRole('button', {
    name: 'Open record',
  });

  return {
    height: firstRow.getBoundingClientRect().height,
    titleBottom: within(firstRow)
      .getByText(mockedCompanyRecords[0].name)
      .getBoundingClientRect().bottom,
    firstFieldTop: within(firstRow)
      .getByText(mockedCompanyRecords[0].domainName.primaryLinkUrl)
      .getBoundingClientRect().top,
  };
};

const setRecordListIsCompact = (isCompact: boolean) =>
  jotaiStore.set(
    recordIndexIsCompactComponentState.atomFamily({
      instanceId: companyRecordIndexId,
    }),
    isCompact,
  );

const meta: Meta<typeof RecordListRowStory> = {
  title: 'Modules/ObjectRecord/RecordList/RecordListRow',
  component: RecordListRowStory,
  decorators: [
    ComponentDecorator,
    MemoryRouterDecorator,
    FileUploadDecorator,
    RecordTableDecorator,
    ContextStoreDecorator,
    ToastDecorator,
    ObjectMetadataItemsDecorator,
  ],
  parameters: {
    container: { height: 300, width: 800 },
    recordTableObjectNameSingular: 'company',
    msw: graphqlMocks,
  },
};

export default meta;
type Story = StoryObj<typeof RecordListRowStory>;

export const ResponsiveFields: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    const recordIdentifier = await canvas.findByText(
      mockedCompanyRecords[0].name,
      {},
      { timeout: 3000 },
    );
    await expect(getComputedStyle(recordIdentifier).fontWeight).toBe('500');

    setRecordListIsCompact(true);

    await waitFor(() =>
      expect(measureFirstRow(canvasElement).height).toBeLessThan(
        TWO_LINE_ROW_HEIGHT,
      ),
    );

    const overflowChips = await canvas.findAllByRole('link', {
      name: /^\+\d+$/,
    });
    const firstOverflowChip = overflowChips[0];

    await expect(firstOverflowChip).toHaveAttribute('href');
    await expect(firstOverflowChip.getAttribute('href')).toContain(
      '/object/company/',
    );

    await userEvent.hover(within(firstOverflowChip).getByText(/^\+\d+$/));

    await body.findByRole('tooltip', {}, { timeout: 3000 });
  },
};

export const SelectsRecordsWithModifierClicks: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText(
      mockedCompanyRecords[0].name,
      {},
      { timeout: 3000 },
    );

    const rows = canvas.getAllByRole('button', { name: 'Open record' });

    fireEvent.click(rows[0], { metaKey: true });
    fireEvent.click(rows[2], { shiftKey: true });

    await waitFor(() =>
      expect(rows[2]).toHaveAttribute('data-selected', 'true'),
    );
    await expect(rows[0]).toHaveAttribute('data-selected', 'true');
    await expect(rows[1]).toHaveAttribute('data-selected', 'true');
    await expect(rows[3]).toHaveAttribute('data-selected', 'false');
  },
};

const expectRowCheckboxToToggleSelectionWithoutMovingTitle = async (
  canvasElement: HTMLElement,
) => {
  const [firstRow] = within(canvasElement).getAllByRole('button', {
    name: 'Open record',
  });
  const checkbox = within(firstRow).getByRole('checkbox', {
    name: 'Select row',
  });
  const getTitleLeft = () =>
    within(firstRow)
      .getByText(mockedCompanyRecords[0].name)
      .getBoundingClientRect().left;
  const titleLeftWithAvatar = getTitleLeft();

  await expect(checkbox).not.toBeVisible();

  fireEvent.click(checkbox);

  await waitFor(() =>
    expect(firstRow).toHaveAttribute('data-selected', 'true'),
  );
  await expect(checkbox).toBeVisible();
  await expect(checkbox).toBeChecked();
  await expect(getTitleLeft()).toBe(titleLeftWithAvatar);

  fireEvent.click(checkbox);

  await waitFor(() =>
    expect(firstRow).toHaveAttribute('data-selected', 'false'),
  );
  await expect(checkbox).not.toBeVisible();
};

export const SelectsRecordWithRowCheckbox: Story = {
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByText(
      mockedCompanyRecords[0].name,
      {},
      { timeout: 3000 },
    );

    await expectRowCheckboxToToggleSelectionWithoutMovingTitle(canvasElement);

    setRecordListIsCompact(true);

    const [firstRow] = within(canvasElement).getAllByRole('button', {
      name: 'Open record',
    });

    await waitFor(() =>
      expect(firstRow.getBoundingClientRect().height).toBeLessThan(
        TWO_LINE_ROW_HEIGHT,
      ),
    );

    await expectRowCheckboxToToggleSelectionWithoutMovingTitle(canvasElement);
  },
};

const companyPinnedCommandMenuItem = {
  ...mockedCommandMenuItems.find(
    (commandMenuItem) => commandMenuItem.shortLabel === 'Send Email',
  )!,
  label: 'Mark as done',
  shortLabel: 'Done',
  engineComponentKey: EngineComponentKey.MARK_AI_CHAT_AS_DONE,
  availabilityObjectMetadataId: companyObjectMetadataItem.id,
  conditionalAvailabilityExpression: null,
};

export const RunsPinnedCommandOnHoveredRow: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText(
      mockedCompanyRecords[0].name,
      {},
      { timeout: 3000 },
    );

    const commandMenuItemsAtom =
      metadataStoreState.atomFamily('commandMenuItems');
    const initialCommandMenuItems = jotaiStore.get(commandMenuItemsAtom);

    jotaiStore.set(commandMenuItemsAtom, {
      current: [companyPinnedCommandMenuItem],
      draft: [],
      status: 'up-to-date',
    });

    try {
      const [hoveredRow, otherRow] = canvas.getAllByRole('button', {
        name: 'Open record',
      });

      const pinnedCommandButton = await waitFor(() => {
        fireEvent.mouseOver(hoveredRow);

        return within(hoveredRow).getByRole('button', {
          name: companyPinnedCommandMenuItem.label,
        });
      });

      await expect(
        within(otherRow).queryByRole('button', {
          name: companyPinnedCommandMenuItem.label,
        }),
      ).not.toBeInTheDocument();

      await userEvent.click(pinnedCommandButton);

      await waitFor(() =>
        expect(
          jotaiStore
            .get(headlessCommandContextApisState.atom)
            .get(companyPinnedCommandMenuItem.id)
            ?.selectedRecords.map((selectedRecord) => selectedRecord.id),
        ).toEqual([mockedCompanyRecords[0].id]),
      );
      await expect(hoveredRow).toHaveAttribute('data-selected', 'false');

      fireEvent.mouseOut(hoveredRow);

      await waitFor(() =>
        expect(
          within(hoveredRow).queryByRole('button', {
            name: companyPinnedCommandMenuItem.label,
          }),
        ).not.toBeInTheDocument(),
      );
    } finally {
      jotaiStore.set(commandMenuItemsAtom, initialCommandMenuItems);
      jotaiStore.set(headlessCommandContextApisState.atom, new Map());
    }
  },
};

const RELATIVE_DATE_TEXT = /^in | ago$/;
const ROW_ENDING_WITH_OVERFLOW_CHIP = /\+\d+$/;
const ROW_ENDING_WITH_RELATIVE_DATE_AFTER_OVERFLOW_CHIP =
  /\+\d+(in .+|.+ ago)$/;

const StyledWideListContainer = styled.div`
  width: 720px;
`;

export const PinnedField: Story = {
  decorators: [
    (Story) => (
      <StyledWideListContainer>
        <Story />
      </StyledWideListContainer>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText(
      mockedCompanyRecords[0].name,
      {},
      { timeout: 3000 },
    );

    setRecordListIsCompact(true);

    const rows = canvas.getAllByRole('button', { name: 'Open record' });

    await waitFor(() =>
      expect(rows[0]).toHaveTextContent(ROW_ENDING_WITH_OVERFLOW_CHIP),
    );

    jotaiStore.set(
      recordIndexListPinnedFieldMetadataIdComponentState.atomFamily({
        instanceId: companyRecordIndexId,
      }),
      companyObjectMetadataItem.fields.find(
        (fieldMetadataItem) => fieldMetadataItem.name === 'createdAt',
      )!.id,
    );

    await waitFor(() =>
      expect(rows[0]).toHaveTextContent(
        ROW_ENDING_WITH_RELATIVE_DATE_AFTER_OVERFLOW_CHIP,
      ),
    );

    for (const row of rows) {
      await expect(within(row).getAllByText(RELATIVE_DATE_TEXT)).toHaveLength(
        1,
      );
    }
  },
};

const RESIZABLE_LIST_CONTAINER_TEST_ID = 'resizable-list-container';

export const RefitsFieldsWhenPanelDragEnds: Story = {
  decorators: [
    (Story) => (
      <StyledWideListContainer data-testid={RESIZABLE_LIST_CONTAINER_TEST_ID}>
        <Story />
      </StyledWideListContainer>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText(
      mockedCompanyRecords[0].name,
      {},
      { timeout: 3000 },
    );

    setRecordListIsCompact(true);

    const [firstRow] = canvas.getAllByRole('button', { name: 'Open record' });

    await waitFor(() =>
      expect(firstRow).toHaveTextContent(ROW_ENDING_WITH_OVERFLOW_CHIP),
    );

    const firstRowTextAtWideWidth = firstRow.textContent;
    const listContainer = canvas.getByTestId(RESIZABLE_LIST_CONTAINER_TEST_ID);

    jotaiStore.set(isResizablePanelDraggingState.atom, true);

    try {
      await new Promise(requestAnimationFrame);

      listContainer.style.width = '360px';

      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);

      await expect(firstRow.textContent).toBe(firstRowTextAtWideWidth);
    } finally {
      jotaiStore.set(isResizablePanelDraggingState.atom, false);
    }

    await waitFor(() =>
      expect(firstRow.textContent).not.toBe(firstRowTextAtWideWidth),
    );
  },
};

export const CompactView: Story = {
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByText(
      mockedCompanyRecords[0].name,
      {},
      { timeout: 3000 },
    );

    setRecordListIsCompact(false);

    await waitFor(() =>
      expect(measureFirstRow(canvasElement).height).toBe(TWO_LINE_ROW_HEIGHT),
    );

    const twoLineRow = measureFirstRow(canvasElement);

    await expect(twoLineRow.firstFieldTop).toBeGreaterThanOrEqual(
      twoLineRow.titleBottom,
    );

    setRecordListIsCompact(true);

    await waitFor(() =>
      expect(measureFirstRow(canvasElement).height).toBeLessThan(
        TWO_LINE_ROW_HEIGHT,
      ),
    );

    const compactRow = measureFirstRow(canvasElement);

    await expect(compactRow.firstFieldTop).toBeLessThan(compactRow.titleBottom);
  },
};
