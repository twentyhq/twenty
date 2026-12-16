import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { CHART_SETTINGS_STORY_DATA } from '@/side-panel/pages/page-layout/components/__stories__/chartSettingsStoryData';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { RecordFilterGroupLogicalOperator } from 'twenty-shared/types';
import { type ViewFilterOperand } from '~/generated-metadata/graphql';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

export const initializeChartDateRule = ({
  operand,
  value,
  logicalOperator = RecordFilterGroupLogicalOperator.AND,
}: {
  operand: ViewFilterOperand;
  value: string;
  logicalOperator?: RecordFilterGroupLogicalOperator;
}) => {
  const closeDateField = getMockFieldMetadataItemOrThrow({
    objectMetadataItem: getMockObjectMetadataItemOrThrow('opportunity'),
    fieldName: 'closeDate',
  });
  const draftState = pageLayoutDraftComponentState.atomFamily({
    instanceId: CHART_SETTINGS_STORY_DATA.pageLayoutId,
  });
  const draft = jotaiStore.get(draftState);

  jotaiStore.set(draftState, {
    ...draft,
    filters: draft.filters?.map((filter) => ({
      ...filter,
      bindings: filter.bindings.map((binding) => ({
        ...binding,
        pageLayoutWidgetId: 'other-chart',
      })),
    })),
    tabs: draft.tabs.map((tab) => ({
      ...tab,
      widgets: tab.widgets.map((widget) => ({
        ...widget,
        configuration: {
          ...widget.configuration,
          filter: {
            recordFilters: [
              {
                id: 'close-date-rule',
                fieldMetadataId: closeDateField.id,
                operand,
                value,
                recordFilterGroupId: 'root-group',
              },
            ],
            recordFilterGroups: [
              {
                id: 'root-group',
                logicalOperator,
              },
            ],
          },
        },
      })),
    })),
  });
};
