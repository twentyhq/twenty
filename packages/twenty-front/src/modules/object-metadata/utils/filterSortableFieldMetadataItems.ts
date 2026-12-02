import { isHiddenSystemField } from '@/object-metadata/utils/isHiddenSystemField';
import { isManyToOneRelationField } from '@/object-metadata/utils/isManyToOneRelationField';
import { type FieldType } from '@/settings/data-model/types/FieldType';
import { SORTABLE_FIELD_METADATA_TYPES } from 'twenty-shared/constants';
import {
  type FieldMetadataType,
  type RelationType,
} from '~/generated-metadata/graphql';

type SortableFieldInput = {
  isSystem?: boolean | null;
  isActive?: boolean | null;
  name: string;
  type: FieldMetadataType;
  relation?: { type: RelationType } | null;
};

const isSortableFieldType = (type: FieldType) =>
  SORTABLE_FIELD_METADATA_TYPES.some((sortableType) => sortableType === type);

export const filterSortableFieldMetadataItems = (field: SortableFieldInput) => {
  const isFieldActive = field.isActive;

  const isFieldTypeSortable = isSortableFieldType(field.type);

  return (
    !isHiddenSystemField(field) &&
    isFieldActive &&
    (isFieldTypeSortable || isManyToOneRelationField(field))
  );
};
