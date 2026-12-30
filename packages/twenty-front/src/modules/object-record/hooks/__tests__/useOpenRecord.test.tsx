import { renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { OpenRecordIn, SidePanelPages } from 'twenty-shared/types';
import { IconSparkles } from 'twenty-ui/icon';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useOpenRecord } from '@/object-record/hooks/useOpenRecord';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import {
  WorkspaceSurfaceContext,
  type WorkspaceSurfaceContextValue,
} from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const mockOpenRecordInSidePanel = jest.fn();
jest.mock('@/side-panel/hooks/useOpenRecordInSidePanel', () => ({
  useOpenRecordInSidePanel: () => ({
    openRecordInSidePanel: mockOpenRecordInSidePanel,
  }),
}));

const mockOpenRecordShowPage = jest.fn();
jest.mock('@/object-record/record-index/hooks/useOpenRecordShowPage', () => ({
  useOpenRecordShowPage: () => ({
    openRecordShowPage: mockOpenRecordShowPage,
  }),
}));

const mockCloseSidePanelMenu = jest.fn();
jest.mock('@/side-panel/hooks/useSidePanelMenu', () => ({
  useSidePanelMenu: () => ({ closeSidePanelMenu: mockCloseSidePanelMenu }),
}));

jest.mock('twenty-ui/utilities', () => ({
  ...jest.requireActual('twenty-ui/utilities'),
  useIsMobile: () => false,
}));

const record = { objectNameSingular: 'company', recordId: 'company-id' };

const setMemberPreference = (openRecordIn: OpenRecordIn) => {
  jotaiStore.set(currentWorkspaceMemberState.atom, {
    ...mockedWorkspaceMemberData,
    openRecordIn,
  });
};

const renderOpenRecord = (
  surfaceType: WorkspaceSurfaceContextValue['type'] = 'main',
) =>
  renderHook(() => useOpenRecord(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <JotaiProvider store={jotaiStore}>
        <WorkspaceSurfaceContext.Provider
          value={{
            type: surfaceType,
            instanceId: 'surface-id',
            ownsRouteLocation: surfaceType === 'main',
          }}
        >
          {children}
        </WorkspaceSurfaceContext.Provider>
      </JotaiProvider>
    ),
  });

describe('useOpenRecord', () => {
  afterEach(() => {
    jest.clearAllMocks();
    jotaiStore.set(currentWorkspaceMemberState.atom, null);
    jotaiStore.set(sidePanelNavigationStackState.atom, []);
  });

  it('opens in the side panel for members who chose it, resetting its stack on request', () => {
    setMemberPreference(OpenRecordIn.SIDE_PANEL);

    renderOpenRecord().result.current.openRecord({
      ...record,
      shouldResetSidePanelNavigationStack: true,
    });

    expect(mockOpenRecordInSidePanel).toHaveBeenCalledWith(
      expect.objectContaining({ ...record, resetNavigationStack: true }),
    );
    expect(mockOpenRecordShowPage).not.toHaveBeenCalled();
  });

  it('stacks on the side panel when opened from inside it, whatever the preference', () => {
    setMemberPreference(OpenRecordIn.RECORD_PAGE);

    renderOpenRecord('side-panel').result.current.openRecord({
      ...record,
      shouldResetSidePanelNavigationStack: true,
    });

    expect(mockOpenRecordInSidePanel).toHaveBeenCalledWith(
      expect.objectContaining({ ...record, resetNavigationStack: false }),
    );
    expect(mockOpenRecordShowPage).not.toHaveBeenCalled();
  });

  it('closes the side panel and opens the show page with the resolved preference', () => {
    setMemberPreference(OpenRecordIn.SPLIT_VIEW);

    renderOpenRecord().result.current.openRecord(record);

    expect(mockCloseSidePanelMenu).toHaveBeenCalled();
    expect(mockOpenRecordShowPage).toHaveBeenCalledWith(
      expect.objectContaining({
        ...record,
        openRecordIn: OpenRecordIn.SPLIT_VIEW,
      }),
    );
    expect(mockOpenRecordInSidePanel).not.toHaveBeenCalled();
  });

  it('keeps the Ask AI side panel open when opening the show page', () => {
    setMemberPreference(OpenRecordIn.RECORD_PAGE);
    jotaiStore.set(sidePanelNavigationStackState.atom, [
      {
        page: SidePanelPages.AskAI,
        pageTitle: 'Ask AI',
        pageIcon: IconSparkles,
        pageId: 'ask-ai-page-id',
      },
    ]);

    renderOpenRecord().result.current.openRecord(record);

    expect(mockCloseSidePanelMenu).not.toHaveBeenCalled();
    expect(mockOpenRecordShowPage).toHaveBeenCalled();
  });
});
