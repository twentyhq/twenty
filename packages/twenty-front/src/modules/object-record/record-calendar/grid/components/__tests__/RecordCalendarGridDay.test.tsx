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
  '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue',
  () => ({
    useAtomComponentFamilySelectorValue: jest.fn(),
  }),
);

const useAtomComponentFamilySelectorValueMock = jest.requireMock(
  '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue',
).useAtomComponentFamilySelectorValue;

const renderDay = (recordIds: string[]) => {
  useAtomComponentFamilySelectorValueMock.mockReturnValue(recordIds);

  return render(
    <RecordCalendarGridDay
      day={Temporal.PlainDate.from('2026-12-10')}
      isOtherMonth={false}
    />,
  );
};

describe('RecordCalendarGridDay', () => {
  it('shows every record without a more button when the day fits', () => {
    renderDay(['record-1', 'record-2', 'record-3', 'record-4', 'record-5']);

    expect(screen.getAllByRole('article')).toHaveLength(5);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('lets the user reveal and hide the records past the visible limit', async () => {
    const user = userEvent.setup();

    renderDay([
      'record-1',
      'record-2',
      'record-3',
      'record-4',
      'record-5',
      'record-6',
      'record-7',
    ]);

    expect(screen.getAllByRole('article')).toHaveLength(5);
    expect(screen.queryByText('record-6')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '2 more' }));

    expect(screen.getAllByRole('article')).toHaveLength(7);
    expect(screen.getByText('record-7')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Show less' }));

    expect(screen.getAllByRole('article')).toHaveLength(5);
    expect(screen.getByRole('button', { name: '2 more' })).toBeInTheDocument();
  });
});
