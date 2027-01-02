import { SidePanelDashboardRecordTableSettings } from '@/side-panel/pages/page-layout/components/dashboard/SidePanelDashboardRecordTableSettings';
import { RECORD_TABLE_WIDGET_SETTINGS_STORY_DATA } from '@/side-panel/pages/page-layout/components/dashboard/__stories__/recordTableWidgetSettingsStoryData';
import { PageLayoutSidePanelTargetContext } from '@/side-panel/pages/page-layout/contexts/PageLayoutSidePanelTargetContext';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { SIDE_PANEL_CLICK_OUTSIDE_ID } from '@/side-panel/constants/SidePanelClickOutsideId';
import { SIDE_PANEL_CONSTRAINTS } from '@/side-panel/constants/SidePanelConstraints';
import { ParentClickOutsideIdContext } from '@/ui/utilities/pointer-event/contexts/ParentClickOutsideIdContext';
import { useListenClickOutside } from '@/ui/utilities/pointer-event/hooks/useListenClickOutside';
import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledPanel = styled.div`
  align-self: stretch;
  margin-left: auto;
  margin-top: ${themeCssVariables.spacing[6]};
  width: ${SIDE_PANEL_CONSTRAINTS.min}px;
`;

type RecordTableWidgetSettingsStoryProps = {
  onBackgroundClickOutside: () => void;
};

export const RecordTableWidgetSettingsStory = ({
  onBackgroundClickOutside,
}: RecordTableWidgetSettingsStoryProps) => {
  const { pageLayoutId } = RECORD_TABLE_WIDGET_SETTINGS_STORY_DATA;
  useListenClickOutside({
    listenerId: 'table-widget-settings-background',
    excludedClickOutsideIds: [SIDE_PANEL_CLICK_OUTSIDE_ID],
    refs: [],
    callback: onBackgroundClickOutside,
  });

  return (
    <SidePanelPageComponentInstanceContext.Provider
      value={{ instanceId: pageLayoutId }}
    >
      <PageLayoutSidePanelTargetContext.Provider
        value={{
          pageLayoutId,
          targetRecordIdentifier: {
            targetObjectNameSingular: 'opportunity',
            id: 'record-table-widget-story-record',
          },
        }}
      >
        <ParentClickOutsideIdContext.Provider
          value={SIDE_PANEL_CLICK_OUTSIDE_ID}
        >
          <StyledPanel data-click-outside-id={SIDE_PANEL_CLICK_OUTSIDE_ID}>
            <SidePanelDashboardRecordTableSettings />
          </StyledPanel>
        </ParentClickOutsideIdContext.Provider>
      </PageLayoutSidePanelTargetContext.Provider>
    </SidePanelPageComponentInstanceContext.Provider>
  );
};
