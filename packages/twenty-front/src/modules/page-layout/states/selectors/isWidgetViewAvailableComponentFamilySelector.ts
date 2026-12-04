import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { recordTableWidgetViewDraftComponentState } from '@/page-layout/states/recordTableWidgetViewDraftComponentState';
import { getWidgetConfigurationViewId } from '@/page-layout/utils/getWidgetConfigurationViewId';
import { createAtomComponentFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilySelector';
import { viewsByIdMapSelector } from '@/views/states/selectors/viewsByIdMapSelector';
import { isDefined } from 'twenty-shared/utils';
import { WidgetType } from '~/generated-metadata/graphql';

export const isWidgetViewAvailableComponentFamilySelector =
  createAtomComponentFamilySelector<
    boolean,
    {
      widgetId: string;
      widgetType: WidgetType;
      viewId: string | null;
      isInEditMode: boolean;
    }
  >({
    key: 'isWidgetViewAvailableComponentFamilySelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      ({
        instanceId,
        familyKey: { widgetId, widgetType, viewId, isInEditMode },
      }) =>
      ({ get }) => {
        if (!isDefined(viewId)) {
          return widgetType !== WidgetType.RECORD_TABLE;
        }

        if (get(viewsByIdMapSelector).has(viewId)) {
          return true;
        }

        if (!isInEditMode) {
          return false;
        }

        const layout = get(pageLayoutPersistedComponentState, { instanceId });

        if (!isDefined(layout)) {
          return false;
        }

        const persistedWidgets = layout.tabs.flatMap((tab) => tab.widgets);

        // Duplicating a widget can carry its unavailable view ID into the draft.
        if (
          persistedWidgets.some(
            (widget) =>
              getWidgetConfigurationViewId(widget.configuration) === viewId,
          )
        ) {
          return false;
        }

        if (widgetType === WidgetType.FIELDS) {
          return !persistedWidgets.some((widget) => widget.id === widgetId);
        }

        const drafts = get(recordTableWidgetViewDraftComponentState, {
          instanceId,
        });

        return drafts[widgetId]?.view.id === viewId;
      },
  });
