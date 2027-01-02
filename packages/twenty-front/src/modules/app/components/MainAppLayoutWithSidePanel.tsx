import { CommandMenuForMobile } from '@/command-menu/components/CommandMenuForMobile';
import { CommandMenuHotkeysEffect } from '@/command-menu/components/CommandMenuHotkeysEffect';
import { LogConsole } from '@/log-console/components/LogConsole';
import { Panes } from '@/pane-page/components/Panes';
import { SidePanelForDesktop } from '@/side-panel/components/SidePanelForDesktop';
import { SidePanelPagesPreloadEffect } from '@/side-panel/components/SidePanelPagesPreloadEffect';
import { SidePanelPathUrlSyncEffect } from '@/side-panel/routing/components/SidePanelPathUrlSyncEffect';
import { useIsMobile } from 'twenty-ui/utilities';
import { styled } from '@linaria/react';

const StyledRow = styled.div`
  display: flex;
  flex: 1;
  flex-direction: row;
  min-height: 0;
  min-width: 0;
  overflow-x: clip;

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

export const MainAppLayoutWithSidePanel = () => {
  const isMobile = useIsMobile();

  return (
    <StyledRow>
      <SidePanelPathUrlSyncEffect />
      <SidePanelPagesPreloadEffect />
      <StyledMainColumn>
        <Panes />
        <LogConsole />
      </StyledMainColumn>
      {isMobile ? <CommandMenuForMobile /> : <SidePanelForDesktop />}
      <CommandMenuHotkeysEffect />
    </StyledRow>
  );
};
