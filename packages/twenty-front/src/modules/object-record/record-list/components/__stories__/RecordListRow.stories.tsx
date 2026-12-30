import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { getAiChatThreadParticipantFromRecord } from '@/ai-chat/threads/utils/getAiChatThreadParticipantFromRecord';
import { headlessCommandContextApisState } from '@/command-menu-item/engine-command/states/headlessCommandContextApisState';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import {
  RecordIndexContextProvider,
  useRecordIndexContextOrThrow,
} from '@/object-record/record-index/contexts/RecordIndexContext';
import { recordIndexIsCompactComponentState } from '@/object-record/record-index/states/recordIndexIsCompactComponentState';
import { recordIndexListPinnedFieldMetadataIdComponentState } from '@/object-record/record-index/states/recordIndexListPinnedFieldMetadataIdComponentState';
import { RecordList } from '@/object-record/record-list/components/RecordList';
import { RecordListRow } from '@/object-record/record-list/components/RecordListRow';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';
import { getPanePageScopedId } from '@/pane-page/utils/getPanePageScopedId';
import { PageFocusId } from '@/types/PageFocusId';
import { focusStackState } from '@/ui/utilities/focus/states/focusStackState';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { ComponentDecorator } from 'twenty-ui/testing';
import { EngineComponentKey } from '~/generated-metadata/graphql';
import { ChatObjectMetadataDecorator } from '~/testing/decorators/ChatObjectMetadataDecorator';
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

  const title = within(firstRow)
    .getByText(mockedCompanyRecords[0].name)
    .getBoundingClientRect();
  const firstField = within(firstRow)
    .getByText(mockedCompanyRecords[0].domainName.primaryLinkUrl)
    .getBoundingClientRect();

  return {
    height: firstRow.getBoundingClientRect().height,
    title,
    firstField,
    titleInset: title.left - firstRow.getBoundingClientRect().left,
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

const focusRecordIndexPage = () => {
  const recordIndexFocusId = getPanePageScopedId({
    id: PageFocusId.RecordIndex,
    panePageId: jotaiStore.get(
      contextStoreEntryIdByInstanceIdFamilyState.atomFamily(
        MAIN_CONTEXT_STORE_INSTANCE_ID,
      ),
    ),
  });

  jotaiStore.set(focusStackState.atom, [
    {
      focusId: recordIndexFocusId,
      componentInstance: {
        componentType: FocusComponentType.PAGE,
        componentInstanceId: recordIndexFocusId,
      },
      globalHotkeysConfig: {
        enableGlobalHotkeysWithModifiers: true,
        enableGlobalHotkeysConflictingWithKeyboard: true,
      },
    },
  ]);
};

export const NavigatesRowsWithKeyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText(
      mockedCompanyRecords[0].name,
      {},
      { timeout: 3000 },
    );

    const rows = canvas.getAllByRole('button', { name: 'Open record' });

    focusRecordIndexPage();

    await userEvent.keyboard('{ArrowDown}');

    await waitFor(() =>
      expect(rows[0]).toHaveAttribute('data-focused', 'true'),
    );

    await userEvent.keyboard('j');

    await waitFor(() =>
      expect(rows[1]).toHaveAttribute('data-focused', 'true'),
    );
    await expect(rows[0]).toHaveAttribute('data-focused', 'false');

    await userEvent.keyboard('x');

    await waitFor(() =>
      expect(rows[1]).toHaveAttribute('data-selected', 'true'),
    );

    await userEvent.keyboard('{ArrowUp}');

    await waitFor(() =>
      expect(rows[0]).toHaveAttribute('data-focused', 'true'),
    );

    await userEvent.keyboard('{Escape}');

    await waitFor(() =>
      expect(rows[0]).toHaveAttribute('data-focused', 'false'),
    );
    await expect(rows[1]).toHaveAttribute('data-selected', 'false');
  },
};

export const SelectsWholeViewWithKeyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText(
      mockedCompanyRecords[0].name,
      {},
      { timeout: 3000 },
    );

    const rows = canvas.getAllByRole('button', { name: 'Open record' });
    const hasUserSelectedAllRecords =
      hasUserSelectedAllRecordsComponentState.atomFamily({
        instanceId: companyRecordIndexId,
      });

    const selectAndClearWholeView = async (shortcut: string) => {
      await userEvent.keyboard(shortcut);

      await waitFor(() => {
        for (const row of rows) {
          expect(row).toHaveAttribute('data-selected', 'true');
        }
      });
      await expect(jotaiStore.get(hasUserSelectedAllRecords)).toBe(true);

      await userEvent.keyboard('{Escape}');

      await waitFor(() =>
        expect(rows[0]).toHaveAttribute('data-selected', 'false'),
      );
      await expect(jotaiStore.get(hasUserSelectedAllRecords)).toBe(false);
    };

    focusRecordIndexPage();

    await selectAndClearWholeView('{Meta>}a{/Meta}');

    await userEvent.keyboard('{ArrowDown}');

    await waitFor(() =>
      expect(rows[0]).toHaveAttribute('data-focused', 'true'),
    );

    await selectAndClearWholeView('{Control>}a{/Control}');
  },
};

export const KeepsRowFocusAlignedWithClicksAndBrowserFocus: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText(
      mockedCompanyRecords[0].name,
      {},
      { timeout: 3000 },
    );

    const rows = canvas.getAllByRole('button', { name: 'Open record' });

    focusRecordIndexPage();

    fireEvent.click(rows[2], { metaKey: true });

    await waitFor(() =>
      expect(rows[2]).toHaveAttribute('data-focused', 'true'),
    );

    await userEvent.keyboard('j');

    await waitFor(() =>
      expect(rows[3]).toHaveAttribute('data-focused', 'true'),
    );

    fireEvent.click(
      within(rows[0]).getByRole('checkbox', { name: 'Select row' }),
    );

    await waitFor(() =>
      expect(rows[0]).toHaveAttribute('data-focused', 'true'),
    );

    rows[4].focus();

    await waitFor(() =>
      expect(rows[4]).toHaveAttribute('data-focused', 'true'),
    );

    await userEvent.keyboard('{ArrowDown}');

    await waitFor(() =>
      expect(rows[5]).toHaveAttribute('data-focused', 'true'),
    );
    await expect(rows[5]).toHaveFocus();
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

const RELATIVE_DATE_TEXT = /^in | ago$/;

const pinCreatedAt = () =>
  jotaiStore.set(
    recordIndexListPinnedFieldMetadataIdComponentState.atomFamily({
      instanceId: companyRecordIndexId,
    }),
    companyObjectMetadataItem.fields.find(
      (fieldMetadataItem) => fieldMetadataItem.name === 'createdAt',
    )!.id,
  );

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
      setRecordListIsCompact(false);
      pinCreatedAt();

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

      await expect(
        within(hoveredRow).getByText(RELATIVE_DATE_TEXT),
      ).not.toBeVisible();
      await expect(
        within(otherRow).getByText(RELATIVE_DATE_TEXT),
      ).toBeVisible();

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
      await expect(
        within(hoveredRow).getByText(RELATIVE_DATE_TEXT),
      ).toBeVisible();
    } finally {
      jotaiStore.set(commandMenuItemsAtom, initialCommandMenuItems);
      jotaiStore.set(headlessCommandContextApisState.atom, new Map());
    }
  },
};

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

    pinCreatedAt();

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

    setRecordListIsCompact(false);

    await waitFor(() =>
      expect(measureFirstRow(canvasElement).height).toBe(TWO_LINE_ROW_HEIGHT),
    );

    const { title } = measureFirstRow(canvasElement);
    const pinnedDate = within(rows[0])
      .getByText(RELATIVE_DATE_TEXT)
      .getBoundingClientRect();
    const dateCenter = pinnedDate.top + pinnedDate.height / 2;

    await expect(dateCenter).toBeGreaterThanOrEqual(title.top);
    await expect(dateCenter).toBeLessThanOrEqual(title.bottom);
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

    await expect(twoLineRow.firstField.top).toBeGreaterThanOrEqual(
      twoLineRow.title.bottom,
    );
    await expect(twoLineRow.titleInset).toBe(56);

    setRecordListIsCompact(true);

    await waitFor(() =>
      expect(measureFirstRow(canvasElement).height).toBeLessThan(
        TWO_LINE_ROW_HEIGHT,
      ),
    );

    const compactRow = measureFirstRow(canvasElement);

    await expect(compactRow.firstField.top).toBeLessThan(
      compactRow.title.bottom,
    );
  },
};

const INBOX_THREAD_LAST_ACTIVITY_AT = '2024-03-10T10:00:00.000Z';

const READ_INBOX_THREAD_RECORD = {
  __typename: 'InboxThread',
  id: '20202020-0000-4000-8000-000000000022',
  title: 'Quarterly planning',
  deletedAt: null,
  lastActivityAt: INBOX_THREAD_LAST_ACTIVITY_AT,
};

const UNREAD_INBOX_THREAD_RECORD = {
  __typename: 'InboxThread',
  id: '20202020-0000-4000-8000-000000000023',
  title: 'Design review',
  deletedAt: null,
  lastActivityAt: INBOX_THREAD_LAST_ACTIVITY_AT,
};

const INBOX_THREAD_WITH_AVATAR_RECORD = {
  __typename: 'InboxThread',
  id: '20202020-0000-4000-8000-000000000026',
  title: 'Launch plan',
  deletedAt: null,
  lastActivityAt: INBOX_THREAD_LAST_ACTIVITY_AT,
  avatar: {
    iconName: null,
    iconColor: null,
    emoji: '🚀',
    backgroundColor: 'blue',
    files: null,
  },
};

const INBOX_THREAD_RECORDS = [
  READ_INBOX_THREAD_RECORD,
  UNREAD_INBOX_THREAD_RECORD,
  INBOX_THREAD_WITH_AVATAR_RECORD,
];

const InboxThreadRecordListRowsStory = () => {
  const recordIndexContextValue = useRecordIndexContextOrThrow();
  const objectMetadataItem = useAtomFamilySelectorValue(
    objectMetadataItemFamilySelector,
    {
      objectName: StandardObjectNameSingular.InboxThread,
      objectNameType: 'singular',
    },
  );

  if (!isDefined(objectMetadataItem)) {
    return null;
  }

  return (
    <RecordIndexContextProvider
      value={{
        ...recordIndexContextValue,
        objectNameSingular: objectMetadataItem.nameSingular,
        objectNamePlural: objectMetadataItem.namePlural,
        objectMetadataItem,
        labelIdentifierFieldMetadataItem:
          getLabelIdentifierFieldMetadataItem(objectMetadataItem),
        recordFieldByFieldMetadataItemId: {},
        fieldDefinitionByFieldMetadataItemId: {},
        fieldMetadataItemByFieldMetadataItemId: {},
      }}
    >
      <StyledWideListContainer>
        {INBOX_THREAD_RECORDS.map((inboxThreadRecord) => (
          <RecordListRow
            key={inboxThreadRecord.id}
            recordId={inboxThreadRecord.id}
          />
        ))}
      </StyledWideListContainer>
    </RecordIndexContextProvider>
  );
};

const expectInboxThreadAvatarsAndReadState = async ({
  canvasElement,
  avatarSize,
}: {
  canvasElement: HTMLElement;
  avatarSize: number;
}) => {
  const canvas = within(canvasElement);
  const [readInboxThreadRow, unreadInboxThreadRow, inboxThreadWithAvatarRow] =
    canvas.getAllByRole('button', { name: 'Open record' });

  await expect(
    getComputedStyle(canvas.getByText(READ_INBOX_THREAD_RECORD.title))
      .fontWeight,
  ).toBe('400');
  await expect(
    getComputedStyle(canvas.getByText(UNREAD_INBOX_THREAD_RECORD.title))
      .fontWeight,
  ).toBe('500');

  const initial = within(unreadInboxThreadRow).getByText('D');

  await expect(within(readInboxThreadRow).getByText('Q')).toBeVisible();
  await expect(initial).toBeVisible();
  await expect(initial.parentElement?.getBoundingClientRect().width).toBe(
    avatarSize,
  );
  await expect(
    within(inboxThreadWithAvatarRow).getByText(
      INBOX_THREAD_WITH_AVATAR_RECORD.avatar.emoji,
    ),
  ).toBeVisible();
  await expect(
    within(inboxThreadWithAvatarRow).queryByText('L'),
  ).not.toBeInTheDocument();
};

export const InboxThreadRows: Story = {
  decorators: [ChatObjectMetadataDecorator],
  render: () => <InboxThreadRecordListRowsStory />,
  beforeEach: () => {
    jotaiStore.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: {
        [READ_INBOX_THREAD_RECORD.id]: getAiChatThreadParticipantFromRecord({
          __typename: 'InboxThreadParticipant',
          id: '20202020-0000-4000-8000-000000000024',
          threadId: READ_INBOX_THREAD_RECORD.id,
          lastReadAt: INBOX_THREAD_LAST_ACTIVITY_AT,
          updatedAt: INBOX_THREAD_LAST_ACTIVITY_AT,
        }),
        [UNREAD_INBOX_THREAD_RECORD.id]: getAiChatThreadParticipantFromRecord({
          __typename: 'InboxThreadParticipant',
          id: '20202020-0000-4000-8000-000000000025',
          threadId: UNREAD_INBOX_THREAD_RECORD.id,
          lastReadAt: null,
          updatedAt: INBOX_THREAD_LAST_ACTIVITY_AT,
        }),
      },
    });

    for (const inboxThreadRecord of INBOX_THREAD_RECORDS) {
      jotaiStore.set(
        recordStoreFamilyState.atomFamily(inboxThreadRecord.id),
        inboxThreadRecord,
      );
    }
  },
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByText(
      UNREAD_INBOX_THREAD_RECORD.title,
      {},
      { timeout: 3000 },
    );

    setRecordListIsCompact(false);

    const [firstRow] = within(canvasElement).getAllByRole('button', {
      name: 'Open record',
    });

    await waitFor(() =>
      expect(firstRow.getBoundingClientRect().height).toBe(TWO_LINE_ROW_HEIGHT),
    );

    await expectInboxThreadAvatarsAndReadState({
      canvasElement,
      avatarSize: 24,
    });

    setRecordListIsCompact(true);

    await waitFor(() =>
      expect(firstRow.getBoundingClientRect().height).toBeLessThan(
        TWO_LINE_ROW_HEIGHT,
      ),
    );

    await expectInboxThreadAvatarsAndReadState({
      canvasElement,
      avatarSize: 14,
    });
  },
};
