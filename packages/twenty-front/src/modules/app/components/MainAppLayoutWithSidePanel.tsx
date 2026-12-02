import { CommandMenuForMobile } from '@/command-menu/components/CommandMenuForMobile';
import { useCommandMenuHotKeys } from '@/command-menu/hooks/useCommandMenuHotKeys';
import { RouteContextStoreProvider } from '@/context-store/components/RouteContextStoreProvider';
import { LogConsole } from '@/log-console/components/LogConsole';
import { SplitView } from '@/object-record/record-split-view/components/SplitView';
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

const StyledAuxiliaryPanels = styled.div`
  display: contents;

  @media print {
    display: none;
  }
`;

export const MainAppLayoutWithSidePanel = () => {
  const isMobile = useIsMobile();

  useCommandMenuHotKeys();

  return (
    <StyledRow>
      <RouteContextStoreProvider />
      <SidePanelPathUrlSyncEffect />
      <SplitView>
        <StyledMainColumn>
          <StyledContent>
            <Outlet />
          </StyledContent>
          <LogConsole />
        </StyledMainColumn>
      </SplitView>
      <StyledAuxiliaryPanels>
        {isMobile ? <CommandMenuForMobile /> : <SidePanelForDesktop />}
      </StyledAuxiliaryPanels>
    </StyledRow>
  );
};
