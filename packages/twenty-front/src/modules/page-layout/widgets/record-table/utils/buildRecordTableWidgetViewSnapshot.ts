import { type FlatView } from '@/metadata-store/types/FlatView';
import { type FlatViewField } from '@/metadata-store/types/FlatViewField';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type RecordTableWidgetViewSnapshot } from '@/page-layout/widgets/record-table/types/RecordTableWidgetViewSnapshot';
import { getDefaultRecordTableWidgetViewFields } from 'twenty-shared/utils';
import { t } from '@lingui/core/macro';
import { v4, v7 } from 'uuid';
import { ViewType } from '~/generated-metadata/graphql';

const DEFAULT_VIEW_FIELD_SIZE = 180;

export const buildRecordTableWidgetViewSnapshot = (
  objectMetadataItem: EnrichedObjectMetadataItem,
): RecordTableWidgetViewSnapshot => {
  const newViewId = v7();

  const flatView: FlatView = {
    id: newViewId,
    name: t`${objectMetadataItem.labelPlural} Table`,
    icon: objectMetadataItem.icon ?? 'IconTable',
    objectMetadataId: objectMetadataItem.id,
    type: ViewType.TABLE_WIDGET,
    isCompact: false,
    position: 0,
    isPrivate: false,
    shouldHideEmptyGroups: false,
    isActive: true,
  };

  const flatViewFields: FlatViewField[] = getDefaultRecordTableWidgetViewFields(
    {
      fields: objectMetadataItem.fields,
      labelIdentifierFieldMetadataId:
        objectMetadataItem.labelIdentifierFieldMetadataId,
    },
  ).map((viewField) => ({
    ...viewField,
    id: v4(),
    viewId: newViewId,
    size: DEFAULT_VIEW_FIELD_SIZE,
    isActive: true,
  }));

  return {
    view: flatView,
    viewFields: flatViewFields,
    viewFilters: [],
    viewFilterGroups: [],
    viewSorts: [],
    viewGroups: [],
  };
};
