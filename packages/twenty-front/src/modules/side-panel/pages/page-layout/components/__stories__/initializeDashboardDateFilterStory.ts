import { dashboardFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardFilterEditingIdComponentState';
import { isDashboardInEditModeComponentState } from '@/page-layout/states/isDashboardInEditModeComponentState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { CHART_SETTINGS_STORY_DATA } from '@/side-panel/pages/page-layout/components/__stories__/chartSettingsStoryData';
import { initializeChartSettingsStory } from '@/side-panel/pages/page-layout/components/__stories__/initializeChartSettingsStory';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const DASHBOARD_DATE_FILTER_STORY_FILTER_ID = 'reporting-period';

export const initializeDashboardDateFilterStory = ({
  chartType,
}: {
  chartType?: 'bar' | 'aggregate';
} = {}) => {
  const { pageLayoutId, widgetId } = CHART_SETTINGS_STORY_DATA;
  const objectMetadataItem = getMockObjectMetadataItemOrThrow('opportunity');
  const closeDateField = getMockFieldMetadataItemOrThrow({
    objectMetadataItem,
    fieldName: 'closeDate',
  });
  const draftState = pageLayoutDraftComponentState.atomFamily({
    instanceId: pageLayoutId,
  });

  initializeChartSettingsStory({ chartType });
  jotaiStore.set(
    isDashboardInEditModeComponentState.atomFamily({
      instanceId: pageLayoutId,
    }),
    true,
  );

  jotaiStore.set(draftState, {
    ...jotaiStore.get(draftState),
    filters: [
      {
        id: DASHBOARD_DATE_FILTER_STORY_FILTER_ID,
        type: PageLayoutFilterType.DATE,
        label: 'Reporting period',
        position: 0,
        bindings: [
          {
            id: `${DASHBOARD_DATE_FILTER_STORY_FILTER_ID}-${widgetId}`,
            pageLayoutWidgetId: widgetId,
            fieldMetadataId: closeDateField.id,
          },
        ],
      },
    ],
  });
  jotaiStore.set(
    dashboardFilterEditingIdComponentState.atomFamily({
      instanceId: pageLayoutId,
    }),
    DASHBOARD_DATE_FILTER_STORY_FILTER_ID,
  );
};
