import { type CurrentWorkspaceMember } from '@/auth/states/currentWorkspaceMemberState';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type FieldMetadataItemRelation } from '@/object-metadata/types/FieldMetadataItemRelation';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { buildValueFromFilter } from '@/object-record/record-table/utils/buildValueFromFilter';
import { type ObjectRecord } from 'twenty-shared/types';
import { deepMerge, isDefined } from 'twenty-shared/utils';

export const buildRecordInputFromFilter = ({
  currentRecordFilters,
  objectMetadataItem,
  uneditableFields = [],
  currentWorkspaceMember,
  currentRecordId,
  timeZone,
}: {
  currentRecordFilters: RecordFilter[];
  objectMetadataItem: {
    fields: (Pick<FieldMetadataItem, 'id' | 'name' | 'type' | 'options'> & {
      relation?: Pick<FieldMetadataItemRelation, 'type'> | null;
    })[];
  };
  uneditableFields?: string[];
  currentWorkspaceMember?: CurrentWorkspaceMember;
  currentRecordId?: string;
  timeZone: string;
}): Partial<ObjectRecord> => {
  const recordInput: Partial<ObjectRecord> = {};

  currentRecordFilters.forEach((filter) => {
    const fieldMetadataItem = objectMetadataItem.fields.find(
      (field) => field.id === filter.fieldMetadataId,
    );

    if (!isDefined(fieldMetadataItem)) {
      return;
    }

    if (uneditableFields.includes(fieldMetadataItem.id)) {
      return;
    }

    // A relation-traversal filter constrains the related record, not a column to prefill.
    if (isDefined(filter.relationTargetFieldMetadataId)) {
      return;
    }

    const value = buildValueFromFilter({
      filter,
      options: fieldMetadataItem.options ?? undefined,
      relationType: fieldMetadataItem.relation?.type,
      currentWorkspaceMember,
      currentRecordId,
      timeZone,
    });

    if (!isDefined(value)) {
      return;
    }

    const { name, type } = fieldMetadataItem;
    if (type === 'RELATION') {
      recordInput[`${name}Id`] = value;
    } else if (isCompositeFieldType(type)) {
      recordInput[name] = deepMerge(recordInput[name] ?? {}, value);
    } else {
      recordInput[name] = value;
    }
  });

  return recordInput;
};
