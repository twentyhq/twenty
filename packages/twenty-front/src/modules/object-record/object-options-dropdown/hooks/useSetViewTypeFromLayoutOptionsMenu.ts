import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';

import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useLoadRecordIndexStates } from '@/object-record/record-index/hooks/useLoadRecordIndexStates';
import { recordIndexIsCompactComponentState } from '@/object-record/record-index/states/recordIndexIsCompactComponentState';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useUpdateCurrentView } from '@/views/hooks/useUpdateCurrentView';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { type GraphQLView } from '@/views/types/GraphQLView';
import { type ViewWithRelations } from '@/views/types/ViewWithRelations';
import { ViewType, viewTypeIconKeyMapping } from '@/views/types/ViewType';
import { resolveMainGroupByFieldMetadataId } from '@/views/utils/resolveMainGroupByFieldMetadataId';
import { useGetAvailableFieldsForCalendar } from '@/views/view-picker/hooks/useGetAvailableFieldsForCalendar';
import { useGetAvailableFieldsToGroupRecordsBy } from '@/views/view-picker/hooks/useGetAvailableFieldsToGroupRecordsBy';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import {
  assertUnreachable,
  findById,
  isDefined,
  isViewCompactByDefault,
} from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { ViewCalendarLayout } from '~/generated-metadata/graphql';

export const useSetViewTypeFromLayoutOptionsMenu = () => {
  const { updateCurrentView } = useUpdateCurrentView();
  const setRecordIndexViewType = useSetAtomComponentState(
    recordIndexViewTypeState,
  );
  const setRecordIndexIsCompact = useSetAtomComponentState(
    recordIndexIsCompactComponentState,
  );
  const { availableFieldsForGrouping } =
    useGetAvailableFieldsToGroupRecordsBy();
  const { objectMetadataItem } = useRecordIndexContextOrThrow();

  const { loadRecordIndexStates, syncRecordIndexViewFields } =
    useLoadRecordIndexStates();

  const { availableFieldsForCalendar } = useGetAvailableFieldsForCalendar();

  const contextStoreInstanceId = useContextStoreInstanceId();

  const store = useStore();

  // Nothing else reloads the type-dependent fields here; the latest view keeps columns changed meanwhile
  const syncViewFieldsForViewType = useCallback(
    ({ view, viewType }: { view: ViewWithRelations; viewType: ViewType }) => {
      const latestView =
        store.get(viewsSelector.atom).find(findById(view.id)) ?? view;

      syncRecordIndexViewFields(
        { ...latestView, type: viewType },
        objectMetadataItem,
      );
    },
    [store, syncRecordIndexViewFields, objectMetadataItem],
  );

  const setAndPersistViewType = useCallback(
    async (viewType: ViewType) => {
      const currentViewId = store.get(
        contextStoreCurrentViewIdComponentState.atomFamily({
          instanceId: contextStoreInstanceId,
        }),
      );

      const existingViews = store.get(viewsSelector.atom);

      if (!isDefined(currentViewId)) {
        throw new Error(doNotTranslate('No view id found'));
      }

      const currentView = existingViews.find(
        (view) => view.id === currentViewId,
      );

      if (!isDefined(currentView)) {
        throw new Error(doNotTranslate('No current view found'));
      }

      const isCompactByDefault = isViewCompactByDefault(viewType);
      const isCompact =
        isCompactByDefault === isViewCompactByDefault(currentView.type)
          ? currentView.isCompact
          : isCompactByDefault;

      setRecordIndexIsCompact(isCompact);

      const updateCurrentViewParams: Partial<GraphQLView> = {};
      updateCurrentViewParams.type = viewType;

      switch (viewType) {
        case ViewType.KANBAN: {
          const mainGroupByFieldMetadataId = resolveMainGroupByFieldMetadataId({
            availableFieldsForGrouping,
            currentMainGroupByFieldMetadataId:
              currentView.mainGroupByFieldMetadataId,
          });

          if (!isDefined(mainGroupByFieldMetadataId)) {
            throw new Error(
              doNotTranslate('No fields for kanban - should not happen'),
            );
          }

          updateCurrentViewParams.mainGroupByFieldMetadataId =
            mainGroupByFieldMetadataId;

          if (shouldChangeIcon(currentView.icon, currentView.type)) {
            updateCurrentViewParams.icon = viewTypeIconKeyMapping(viewType);
          }

          setRecordIndexViewType(viewType);
          await updateCurrentView(updateCurrentViewParams);
          syncViewFieldsForViewType({ view: currentView, viewType });
          return;
        }
        case ViewType.TABLE:
        case ViewType.LIST: {
          if (shouldChangeIcon(currentView.icon, currentView.type)) {
            updateCurrentViewParams.icon = viewTypeIconKeyMapping(viewType);
          }
          updateCurrentViewParams.mainGroupByFieldMetadataId = null;
          await updateCurrentView(updateCurrentViewParams);
          setRecordIndexViewType(viewType);
          syncViewFieldsForViewType({ view: currentView, viewType });
          return;
        }
        case ViewType.CALENDAR: {
          if (availableFieldsForCalendar.length === 0) {
            throw new Error(doNotTranslate('No date fields for calendar'));
          }

          const calendarFieldMetadataId = availableFieldsForCalendar[0].id;

          setRecordIndexViewType(viewType);

          loadRecordIndexStates(
            {
              ...currentView,
              type: viewType,
              isCompact,
              calendarFieldMetadataId,
              calendarEndFieldMetadataId: null,
              calendarLayout: ViewCalendarLayout.MONTH,
            },
            objectMetadataItem,
          );

          if (shouldChangeIcon(currentView.icon, currentView.type)) {
            updateCurrentViewParams.icon = viewTypeIconKeyMapping(viewType);
          }
          updateCurrentViewParams.calendarLayout = ViewCalendarLayout.MONTH;
          updateCurrentViewParams.calendarFieldMetadataId =
            calendarFieldMetadataId;
          updateCurrentViewParams.calendarEndFieldMetadataId = null;
          updateCurrentViewParams.mainGroupByFieldMetadataId = null;
          return await updateCurrentView(updateCurrentViewParams);
        }
        case ViewType.INBOX:
        case ViewType.TABLE_WIDGET:
        case ViewType.KANBAN_WIDGET:
        case ViewType.LIST_WIDGET:
        case ViewType.CALENDAR_WIDGET:
        case ViewType.FIELDS_WIDGET: {
          return;
        }
        default: {
          return assertUnreachable(viewType);
        }
      }
    },
    [
      availableFieldsForGrouping,
      setRecordIndexViewType,
      setRecordIndexIsCompact,
      store,
      updateCurrentView,
      availableFieldsForCalendar,
      loadRecordIndexStates,
      syncViewFieldsForViewType,
      objectMetadataItem,
      contextStoreInstanceId,
    ],
  );

  const shouldChangeIcon = (
    oldIcon: string,
    oldViewType: ViewType,
  ): boolean => {
    if (
      oldViewType === ViewType.KANBAN &&
      oldIcon === viewTypeIconKeyMapping(ViewType.KANBAN)
    ) {
      return true;
    }
    if (
      oldViewType === ViewType.TABLE &&
      oldIcon === viewTypeIconKeyMapping(ViewType.TABLE)
    ) {
      return true;
    }
    if (
      oldViewType === ViewType.CALENDAR &&
      oldIcon === viewTypeIconKeyMapping(ViewType.CALENDAR)
    ) {
      return true;
    }
    if (
      oldViewType === ViewType.LIST &&
      oldIcon === viewTypeIconKeyMapping(ViewType.LIST)
    ) {
      return true;
    }
    return false;
  };

  return {
    setAndPersistViewType,
  };
};
