import { SIDE_PANEL_CLICK_OUTSIDE_ID } from '@/side-panel/constants/SidePanelClickOutsideId';
import { CHART_SETTINGS_STORY_DATA } from '@/side-panel/pages/page-layout/components/__stories__/chartSettingsStoryData';
import { PageLayoutSidePanelTargetContext } from '@/side-panel/pages/page-layout/contexts/PageLayoutSidePanelTargetContext';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { ParentClickOutsideIdContext } from '@/ui/utilities/pointer-event/contexts/ParentClickOutsideIdContext';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';

const StyledPanel = styled.div`
  height: 480px;
  margin-left: auto;
  width: 320px;
`;

type DashboardDateFilterStoryPanelProps = {
  children: ReactNode;
};

export const DashboardDateFilterStoryPanel = ({
  children,
}: DashboardDateFilterStoryPanelProps) => {
  const { pageLayoutId } = CHART_SETTINGS_STORY_DATA;

  return (
    <SidePanelPageComponentInstanceContext.Provider
      value={{ instanceId: pageLayoutId }}
    >
      <PageLayoutSidePanelTargetContext.Provider
        value={{
          pageLayoutId,
          targetRecordIdentifier: {
            targetObjectNameSingular: 'opportunity',
            id: 'dashboard-date-filter-story-record',
          },
        }}
      >
        <ParentClickOutsideIdContext.Provider
          value={SIDE_PANEL_CLICK_OUTSIDE_ID}
        >
          <StyledPanel data-click-outside-id={SIDE_PANEL_CLICK_OUTSIDE_ID}>
            {children}
          </StyledPanel>
        </ParentClickOutsideIdContext.Provider>
      </PageLayoutSidePanelTargetContext.Provider>
    </SidePanelPageComponentInstanceContext.Provider>
  );
};
