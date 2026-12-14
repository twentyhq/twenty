import { recordGroupIdsComponentState } from '@/object-record/record-group/states/recordGroupIdsComponentState';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { getWidgetGridPosition } from '@/page-layout/utils/getWidgetGridPosition';
import { DashboardWidgetContext } from '@/page-layout/widgets/states/contexts/DashboardWidgetContext';
import { useComponentInstanceStateContext } from '@/ui/utilities/state/component-state/hooks/useComponentInstanceStateContext';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';
import { useStore } from 'jotai';
import { useContext, useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { WidgetType } from '~/generated-metadata/graphql';

type DashboardQueryKind =
  | 'records'
  | 'aggregate'
  | 'group_records'
  | 'group_aggregates'
  | 'chart';

export const useDashboardWidgetQueryContext = (
  queryKind: DashboardQueryKind,
) => {
  const widget = useContext(DashboardWidgetContext);
  const instanceId = useComponentInstanceStateContext(
    ViewComponentInstanceContext,
  )?.instanceId;
  const store = useStore();

  return useMemo(() => {
    if (!isDefined(widget)) {
      return;
    }

    return {
      getDashboardWidgetAttributes: () => {
        const position = getWidgetGridPosition(widget);

        return {
          'widget.type': widget.type,
          'widget.configuration': widget.configuration.configurationType,
          'widget.query_kind': queryKind,
          'widget.row': position?.row,
          'widget.column': position?.column,
          ...(widget.type === WidgetType.RECORD_TABLE &&
            isDefined(instanceId) && {
              'widget.view_type': store.get(
                recordIndexViewTypeState.atomFamily({ instanceId }),
              ),
              'widget.configured_group_count': store.get(
                recordGroupIdsComponentState.atomFamily({ instanceId }),
              ).length,
            }),
        };
      },
    };
  }, [instanceId, queryKind, store, widget]);
};
