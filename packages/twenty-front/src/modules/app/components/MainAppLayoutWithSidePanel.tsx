import { CommandMenuForMobile } from '@/command-menu/components/CommandMenuForMobile';
import { useCommandMenuHotKeys } from '@/command-menu/hooks/useCommandMenuHotKeys';
import { RouteContextStoreEffects } from '@/context-store/components/RouteContextStoreEffects';
import { LogConsole } from '@/log-console/components/LogConsole';
import { PanePageProvider } from '@/pane-page/components/PanePageProvider';
import { SidePanelForDesktop } from '@/side-panel/components/SidePanelForDesktop';
import { SidePanelPathUrlSyncEffect } from '@/side-panel/routing/components/SidePanelPathUrlSyncEffect';
import { useIsMobile } from 'twenty-ui/utilities';
import { styled } from '@linaria/react';
import { Outlet } from 'react-router-dom';

const StyledRow = styled.div`
  display: flex;
  flex: 1;
  flex-direction: row;
  min-height: 0;
  min-width: 0;

  @media print {
    display: block;
    min-height: auto;
    min-width: auto;

    > *:not(:first-child) {
      display: none;
    }
  }
`;

const StyledMainColumn = styled.div`
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
  position: relative;

  @media print {
    display: block;
    min-height: auto;
    min-width: auto;
  }
`;

const StyledContent = styled.div`
  display: flex;
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;

  @media print {
    display: block;
    min-height: auto;
    min-width: auto;
    overflow: visible;
  }
`;

export const MainAppLayoutWithSidePanel = () => {
  const isMobile = useIsMobile();

  useCommandMenuHotKeys();

  return (
    <StyledRow>
      <SidePanelPathUrlSyncEffect />
      {/* TODO(bosiraphael): mount the second pane in its own PanePageProvider once split view ships */}
      <PanePageProvider panePosition="first">
        <RouteContextStoreEffects />
        <StyledMainColumn>
          <StyledContent>
            <Outlet />
          </StyledContent>
          <LogConsole />
        </StyledMainColumn>
      </PanePageProvider>
      {isMobile ? <CommandMenuForMobile /> : <SidePanelForDesktop />}
    </StyledRow>
  );
};
