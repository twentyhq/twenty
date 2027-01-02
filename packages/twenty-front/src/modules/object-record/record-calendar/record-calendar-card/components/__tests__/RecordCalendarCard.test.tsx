import { fireEvent, render, screen } from '@testing-library/react';

import { RecordCalendarCard } from '@/object-record/record-calendar/record-calendar-card/components/RecordCalendarCard';

const mockOpenRecordFromIndexView = jest.fn();
const mockUseGetCurrentViewOnly = jest.fn();

jest.mock('@/views/hooks/useGetCurrentViewOnly', () => ({
  useGetCurrentViewOnly: () => mockUseGetCurrentViewOnly(),
}));
jest.mock(
  '@/object-record/record-index/hooks/useOpenRecordFromIndexView',
  () => ({
    useOpenRecordFromIndexView: () => ({
      openRecordFromIndexView: mockOpenRecordFromIndexView,
    }),
  }),
);
jest.mock(
  '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue',
  () => ({ useAtomComponentStateValue: () => false }),
);
jest.mock(
  '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow',
  () => ({ useAvailableComponentInstanceIdOrThrow: () => 'calendar-id' }),
);
jest.mock('@/ui/utilities/state/jotai/hooks/useSetAtomComponentState', () => ({
  useSetAtomComponentState: () => jest.fn(),
}));
jest.mock('@/ui/layout/dropdown/hooks/useOpenDropdown', () => ({
  useOpenDropdown: () => ({ openDropdown: jest.fn() }),
}));
jest.mock(
  '@/object-record/record-calendar/contexts/RecordCalendarContext',
  () => ({
    useRecordCalendarContextOrThrow: () => ({ objectMetadataItem: {} }),
  }),
);
jest.mock(
  '@/object-record/record-card/components/RecordCardCellPortals',
  () => ({
    RecordCardCellPortals: () => null,
  }),
);
jest.mock(
  '@/object-record/record-calendar/record-calendar-card/components/RecordCalendarCardHeader',
  () => ({
    RecordCalendarCardHeader: () => <div data-testid="card-header" />,
  }),
);
jest.mock('@/object-record/record-card/components/RecordCardBody', () => ({
  RecordCardBody: () => <div data-testid="card-body" />,
}));
jest.mock('@/object-record/record-card/components/RecordCard', () => ({
  RecordCard: ({
    children,
    onClick,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
  }) => (
    <button data-testid="record-card" onClick={onClick}>
      {children}
    </button>
  ),
}));
jest.mock('twenty-ui/primitives/layout', () => ({
  Collapsible: {
    Root: ({ children, open }: { children: React.ReactNode; open: boolean }) =>
      open ? children : null,
    Panel: ({ children }: { children: React.ReactNode }) => children,
  },
}));

describe('RecordCalendarCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows the full card body without making the whole card clickable', () => {
    mockUseGetCurrentViewOnly.mockReturnValue({
      currentView: { isCompact: false },
    });

    render(
      <RecordCalendarCard recordId="record-id" calendarDay="2024-01-01" />,
    );

    expect(screen.getByTestId('card-header')).toBeInTheDocument();
    expect(screen.getByTestId('card-body')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('record-card'));

    expect(mockOpenRecordFromIndexView).not.toHaveBeenCalled();
  });

  it('hides the body and makes the whole compact card clickable', () => {
    mockUseGetCurrentViewOnly.mockReturnValue({
      currentView: { isCompact: true },
    });

    render(
      <RecordCalendarCard recordId="record-id" calendarDay="2024-01-01" />,
    );

    expect(screen.getByTestId('card-header')).toBeInTheDocument();
    expect(screen.queryByTestId('card-body')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('record-card'));

    expect(mockOpenRecordFromIndexView).toHaveBeenCalledWith({
      recordId: 'record-id',
    });
  });
});
