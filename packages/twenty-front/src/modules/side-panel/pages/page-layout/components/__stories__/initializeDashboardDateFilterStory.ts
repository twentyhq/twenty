import { dashboardDateFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterEditingIdComponentState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { DASHBOARD_DATE_FILTER_STORY_FILTER_ID } from '@/side-panel/pages/page-layout/components/__stories__/dashboardDateFilterStoryFilterId';
import { CHART_SETTINGS_STORY_DATA } from '@/side-panel/pages/page-layout/components/__stories__/chartSettingsStoryData';
import { initializeChartSettingsStory } from '@/side-panel/pages/page-layout/components/__stories__/initializeChartSettingsStory';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

export const initializeDashboardDateFilterStory = () => {
  const { pageLayoutId, widgetId } = CHART_SETTINGS_STORY_DATA;
  const objectMetadataItem = getMockObjectMetadataItemOrThrow('opportunity');
  const closeDateField = getMockFieldMetadataItemOrThrow({
    objectMetadataItem,
    fieldName: 'closeDate',
  });
  const draftState = pageLayoutDraftComponentState.atomFamily({
    instanceId: pageLayoutId,
  });

  initializeChartSettingsStory();

  jotaiStore.set(draftState, {
    ...jotaiStore.get(draftState),
    dateFilterEdits: {
      [DASHBOARD_DATE_FILTER_STORY_FILTER_ID]: {
        label: 'Reporting period',
        widgetBindings: {
          [widgetId]: {
            fieldMetadataId: closeDateField.id,
            objectMetadataId: objectMetadataItem.id,
          },
        },
      },
    },
  });
  jotaiStore.set(
    dashboardDateFilterEditingIdComponentState.atomFamily({
      instanceId: pageLayoutId,
    }),
    DASHBOARD_DATE_FILTER_STORY_FILTER_ID,
  );
};
