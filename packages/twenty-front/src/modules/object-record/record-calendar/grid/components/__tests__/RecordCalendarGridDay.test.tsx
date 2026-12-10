import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Temporal } from 'temporal-polyfill';

import { RecordCalendarGridDay } from '@/object-record/record-calendar/grid/components/RecordCalendarGridDay';

jest.mock(
  '@/object-record/record-calendar/components/RecordCalendarAddNew',
  () => ({
    RecordCalendarAddNew: () => null,
  }),
);
jest.mock(
  '@/object-record/record-calendar/record-calendar-card/components/RecordCalendarCardDraggableContainer',
  () => ({
    RecordCalendarCardDraggableContainer: ({
      recordId,
    }: {
      recordId: string;
    }) => <article>{recordId}</article>,
  }),
);
jest.mock(
  '@/ui/utilities/drag-and-drop/components/DragDropItemDropTarget',
  () => ({
    DragDropItemDropTarget: () => null,
  }),
);
jest.mock('@dnd-kit/react', () => ({
  useDroppable: () => ({ isDropTarget: false, ref: jest.fn() }),
}));
jest.mock('@/ui/input/components/internal/date/hooks/useUserTimezone', () => ({
  useUserTimezone: () => ({ userTimezone: 'Europe/Paris' }),
}));
jest.mock(
  '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue',
  () => ({
    useAtomComponentStateValue: () => Temporal.PlainDate.from('2026-12-10'),
  }),
);
jest.mock(
  '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue',
  () => ({
    useAtomComponentFamilySelectorValue: jest.fn(),
  }),
);
jest.mock(
  '@/object-record/record-calendar/hooks/useRecordCalendarGroupByRecords',
  () => ({
    useRecordCalendarGroupByRecords: jest.fn(),
  }),
);

const useAtomComponentFamilySelectorValueMock = jest.requireMock(
  '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue',
).useAtomComponentFamilySelectorValue;

const useRecordCalendarGroupByRecordsMock = jest.requireMock(
  '@/object-record/record-calendar/hooks/useRecordCalendarGroupByRecords',
).useRecordCalendarGroupByRecords;

const fetchMoreRecords = jest.fn();

const buildRecordIds = (count: number) =>
  Array.from({ length: count }, (_, index) => `record-${index + 1}`);

const renderDay = ({
  loadedRecordCount,
  totalCount,
}: {
  loadedRecordCount: number;
  totalCount: number;
}) => {
  const recordIds = buildRecordIds(loadedRecordCount);

  useAtomComponentFamilySelectorValueMock.mockReturnValue(recordIds);
  useRecordCalendarGroupByRecordsMock.mockReturnValue({
    groupByResults: [
      {
        groupByDimensionValues: ['2026-12-10'],
        totalCount,
        edges: recordIds.map((recordId) => ({
          __typename: 'CompanyEdge',
          cursor: recordId,
          node: { __typename: 'Company', id: recordId },
        })),
      },
    ],
    fetchMoreRecords,
  });

  return render(
    <RecordCalendarGridDay
      day={Temporal.PlainDate.from('2026-12-10')}
      isOtherMonth={false}
    />,
  );
};

describe('RecordCalendarGridDay', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows every record without a more button when the day fits', () => {
    renderDay({ loadedRecordCount: 5, totalCount: 5 });

    expect(screen.getAllByRole('article')).toHaveLength(5);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('lets the user reveal and hide the records past the visible limit', async () => {
    const user = userEvent.setup();

    renderDay({ loadedRecordCount: 7, totalCount: 7 });

    expect(screen.getAllByRole('article')).toHaveLength(5);

    await user.click(screen.getByRole('button', { name: '2 more' }));

    expect(screen.getAllByRole('article')).toHaveLength(7);
    expect(
      screen.queryByRole('button', { name: /more/ }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Show less' }));

    expect(screen.getAllByRole('article')).toHaveLength(5);
    expect(screen.getByRole('button', { name: '2 more' })).toBeInTheDocument();
  });

  it('counts records not loaded yet and loads the next page on demand', async () => {
    const user = userEvent.setup();

    renderDay({ loadedRecordCount: 10, totalCount: 14 });

    await user.click(screen.getByRole('button', { name: '9 more' }));

    expect(screen.getAllByRole('article')).toHaveLength(10);
    expect(fetchMoreRecords).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: '4 more' }));

    expect(fetchMoreRecords).toHaveBeenCalledWith(10);
    expect(
      screen.getByRole('button', { name: 'Show less' }),
    ).toBeInTheDocument();
  });
});
