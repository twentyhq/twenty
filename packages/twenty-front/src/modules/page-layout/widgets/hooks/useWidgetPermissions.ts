import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { getFieldPermissions } from '@/object-metadata/utils/getFieldPermissions';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { recordTableWidgetViewDraftByWidgetIdComponentFamilySelector } from '@/page-layout/states/selectors/recordTableWidgetViewDraftByWidgetIdComponentFamilySelector';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { extractFieldMetadataIdsFromWidget } from '@/page-layout/utils/extractFieldMetadataIdsFromWidget';
import { getWidgetConfigurationViewId } from '@/page-layout/utils/getWidgetConfigurationViewId';
import { widgetUsesRecordTableView } from '@/page-layout/utils/widgetUsesRecordTableView';
import { type WidgetAccessDenialInfo } from '@/page-layout/widgets/types/WidgetAccessDenialInfo';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';
import { useViewById } from '@/views/hooks/useViewById';
import {
  canAccessThroughAllRecordsOrRlsPermission,
  isDefined,
} from 'twenty-shared/utils';
import { useLingui } from '@lingui/react/macro';

export type UseWidgetPermissionsReturn = {
  hasAccess: boolean;
  restriction: WidgetAccessDenialInfo;
};

export const useWidgetPermissions = (
  widget: PageLayoutWidget,
): UseWidgetPermissionsReturn => {
  const { t } = useLingui();
  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();
  const { objectMetadataItems } = useObjectMetadataItems();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();

  const viewId = widgetUsesRecordTableView(widget)
    ? getWidgetConfigurationViewId(widget.configuration)
    : null;
  const { view } = useViewById(viewId);
  const draftSnapshot = useAtomComponentFamilySelectorValue(
    recordTableWidgetViewDraftByWidgetIdComponentFamilySelector,
    { widgetId: widget.id },
  );

  const isViewUnavailable =
    isDefined(viewId) &&
    !isDefined(view) &&
    !(isPageLayoutInEditMode && isDefined(draftSnapshot));

  if (isViewUnavailable) {
    return { hasAccess: false, restriction: { type: 'view' } };
  }

  if (!isDefined(widget.objectMetadataId)) {
    return {
      hasAccess: true,
      restriction: {
        type: null,
      },
    };
  }

  const objectMetadata = objectMetadataItems.find(
    (item) => item.id === widget.objectMetadataId,
  );

  const objectPermissions = getObjectPermissionsForObject(
    objectPermissionsByObjectMetadataId,
    widget.objectMetadataId,
  );

  const hasObjectAccess = canAccessThroughAllRecordsOrRlsPermission({
    objectRecordsPermissions: objectPermissions,
    operationType: 'read',
  });

  if (!hasObjectAccess) {
    return {
      hasAccess: false,
      restriction: {
        type: 'object',
        objectName: objectMetadata?.labelSingular,
      },
    };
  }

  const nonReadableFieldMetadataIds = extractFieldMetadataIdsFromWidget(
    widget,
  ).filter(
    (fieldMetadataId) =>
      !getFieldPermissions({ objectPermissions, fieldMetadataId }).canReadField,
  );

  if (nonReadableFieldMetadataIds.length > 0) {
    const restrictedFieldNames = nonReadableFieldMetadataIds.map(
      (fieldMetadataId) => {
        const fieldMetadataItem = objectMetadata?.fields?.find(
          (field) => field.id === fieldMetadataId,
        );
        return (
          fieldMetadataItem?.label || fieldMetadataItem?.name || t`Unknown`
        );
      },
    );

    return {
      hasAccess: false,
      restriction: {
        type: 'field',
        objectName: objectMetadata?.labelSingular,
        fieldNames: restrictedFieldNames,
      },
    };
  }

  return {
    hasAccess: true,
    restriction: {
      type: null,
    },
  };
};
