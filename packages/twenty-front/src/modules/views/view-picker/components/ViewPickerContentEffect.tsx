import { useEffect } from 'react';

import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { useIsAllViewsEnabled } from '@/views/all-views/hooks/useIsAllViewsEnabled';
import { viewTypeIconKeyMapping } from '@/views/types/ViewType';
import { useGetAvailableFieldsForCalendar } from '@/views/view-picker/hooks/useGetAvailableFieldsForCalendar';
import { useGetAvailableFieldsToGroupRecordsBy } from '@/views/view-picker/hooks/useGetAvailableFieldsToGroupRecordsBy';
import { useViewPickerMode } from '@/views/view-picker/hooks/useViewPickerMode';
import { viewPickerCalendarFieldMetadataIdComponentState } from '@/views/view-picker/states/viewPickerCalendarFieldMetadataIdComponentState';
import { viewPickerInputNameComponentState } from '@/views/view-picker/states/viewPickerInputNameComponentState';
import { viewPickerIsDirtyComponentState } from '@/views/view-picker/states/viewPickerIsDirtyComponentState';
import { viewPickerIsPersistingComponentState } from '@/views/view-picker/states/viewPickerIsPersistingComponentState';
import { viewPickerMainGroupByFieldMetadataIdComponentState } from '@/views/view-picker/states/viewPickerMainGroupByFieldMetadataIdComponentState';
import { viewPickerReferenceViewIdComponentState } from '@/views/view-picker/states/viewPickerReferenceViewIdComponentState';
import { viewPickerSelectedIconComponentState } from '@/views/view-picker/states/viewPickerSelectedIconComponentState';
import { viewPickerTypeComponentState } from '@/views/view-picker/states/viewPickerTypeComponentState';
import { viewPickerIsPrivateComponentState } from '@/views/view-picker/states/viewPickerIsPrivateComponentState';
import { isDefined } from 'twenty-shared/utils';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const ViewPickerContentEffect = () => {
  const setViewPickerSelectedIcon = useSetAtomComponentState(
    viewPickerSelectedIconComponentState,
  );
  const setViewPickerInputName = useSetAtomComponentState(
    viewPickerInputNameComponentState,
  );
  const setViewPickerIsPrivate = useSetAtomComponentState(
    viewPickerIsPrivateComponentState,
  );
  const { viewPickerMode } = useViewPickerMode();

  const [
    viewPickerMainGroupByFieldMetadataId,
    setViewPickerMainGroupByFieldMetadataId,
  ] = useAtomComponentState(viewPickerMainGroupByFieldMetadataIdComponentState);

  const setViewPickerCalendarFieldMetadataId = useSetAtomComponentState(
    viewPickerCalendarFieldMetadataIdComponentState,
  );

  const [viewPickerType, setViewPickerType] = useAtomComponentState(
    viewPickerTypeComponentState,
  );

  const viewPickerReferenceViewId = useAtomComponentStateValue(
    viewPickerReferenceViewIdComponentState,
  );

  const viewPickerIsDirty = useAtomComponentStateValue(
    viewPickerIsDirtyComponentState,
  );

  const viewPickerIsPersisting = useAtomComponentStateValue(
    viewPickerIsPersistingComponentState,
  );

  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();
  const viewsOnCurrentObject = useAtomFamilySelectorValue(
    viewsFromObjectMetadataItemFamilySelector,
    { objectMetadataItemId: objectMetadataItem.id },
  );

  const referenceView = viewsOnCurrentObject.find(
    (view) => view.id === viewPickerReferenceViewId,
  );

  const { availableFieldsForGrouping } =
    useGetAvailableFieldsToGroupRecordsBy();
  const { availableFieldsForCalendar } = useGetAvailableFieldsForCalendar();
  const hasViewPermission = useHasPermissionFlag(PermissionFlagType.VIEWS);
  const isAllViewsEnabled = useIsAllViewsEnabled(
    objectMetadataItem.nameSingular,
  );

  useEffect(() => {
    if (
      isDefined(referenceView) &&
      !viewPickerIsPersisting &&
      !viewPickerIsDirty
    ) {
      const defaultIcon = viewTypeIconKeyMapping(viewPickerType);

      if (viewPickerMode === 'create-empty') {
        setViewPickerSelectedIcon(defaultIcon);
      } else {
        setViewPickerSelectedIcon(referenceView.icon);
      }
      setViewPickerIsPrivate(
        isAllViewsEnabled || !hasViewPermission || referenceView.isPrivate,
      );
      setViewPickerInputName(referenceView.name);
      setViewPickerType(referenceView.type);

      const calendarFieldMetadataId =
        isDefined(referenceView.calendarFieldMetadataId) &&
        availableFieldsForCalendar.some(
          (fieldMetadataItem) =>
            fieldMetadataItem.id === referenceView.calendarFieldMetadataId,
        )
          ? referenceView.calendarFieldMetadataId
          : (availableFieldsForCalendar[0]?.id ?? '');

      setViewPickerCalendarFieldMetadataId(calendarFieldMetadataId);
    }
  }, [
    referenceView,
    setViewPickerInputName,
    setViewPickerSelectedIcon,
    setViewPickerType,
    setViewPickerCalendarFieldMetadataId,
    setViewPickerIsPrivate,
    viewPickerIsPersisting,
    viewPickerIsDirty,
    viewPickerMode,
    viewPickerType,
    hasViewPermission,
    isAllViewsEnabled,
    availableFieldsForCalendar,
  ]);

  useEffect(() => {
    if (
      isDefined(referenceView) &&
      availableFieldsForGrouping.length > 0 &&
      viewPickerMainGroupByFieldMetadataId === ''
    ) {
      setViewPickerMainGroupByFieldMetadataId(
        isDefined(referenceView.mainGroupByFieldMetadataId) &&
          referenceView.mainGroupByFieldMetadataId !== ''
          ? referenceView.mainGroupByFieldMetadataId
          : availableFieldsForGrouping[0].id,
      );
    }
  }, [
    referenceView,
    availableFieldsForGrouping,
    viewPickerMainGroupByFieldMetadataId,
    setViewPickerMainGroupByFieldMetadataId,
  ]);

  return <></>;
};
