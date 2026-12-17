/* @license Enterprise */

import { useMemo } from 'react';
import {
  FieldMetadataType,
  type ObjectRecordsPermissions,
  type RecordGqlFields,
  RowLevelPermissionPredicateOperand,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import {
  isDefined,
  isPlainObject,
  isFieldValueRestricted,
} from 'twenty-shared/utils';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { findSingleCreateRowLevelPermissionRule } from '@/object-metadata/utils/findSingleCreateRowLevelPermissionRule';
import { getFieldMetadataItemGqlFieldName } from '@/object-metadata/utils/getFieldMetadataItemGqlFieldName';
import { isManyToOneRelationField } from '@/object-metadata/utils/isManyToOneRelationField';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { getRestrictingRowLevelPermissionPredicates } from '@/object-record/record-field/ui/meta-types/utils/getRestrictingRowLevelPermissionPredicates';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { buildRelationFilterJsonValue } from '@/object-record/record-filter/utils/buildRelationFilterJsonValue';
import { buildRecordInputFromFilter } from '@/object-record/record-table/utils/buildRecordInputFromFilter';
import { convertPredicateToRecordFilter } from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const findDirectField = (fields: FieldMetadataItem[], id: string) =>
  fields.find(
    (field) =>
      field.id === id &&
      field.isActive &&
      field.type !== FieldMetadataType.MORPH_RELATION &&
      (field.type !== FieldMetadataType.RELATION ||
        isManyToOneRelationField(field)),
  );

export const useBuildRecordInputFromRLSPredicates = ({
  objectMetadataItem,
  objectPermissions,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectPermissions: ObjectRecordsPermissions;
}) => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const { userTimezone } = useUserTimezone();
  const { objectMetadataItem: memberMetadata } = useObjectMetadataItem({
    objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
  });

  const { filters, recordGqlFields } = useMemo(() => {
    const rule = findSingleCreateRowLevelPermissionRule(objectPermissions);
    const predicates = isDefined(rule)
      ? getRestrictingRowLevelPermissionPredicates(rule)
      : [];
    const filters: (RecordFilter & { memberFieldName?: string })[] = [];
    const recordGqlFields: RecordGqlFields = { id: true };

    for (const predicate of predicates) {
      if (
        predicate.objectMetadataId !== objectMetadataItem.id ||
        isDefined(predicate.relationFieldMetadataId) ||
        isDefined(predicate.workspaceMemberRelationFieldMetadataId)
      ) {
        continue;
      }

      const filter = convertPredicateToRecordFilter(
        predicate,
        findDirectField(objectMetadataItem.fields, predicate.fieldMetadataId),
      );
      if (!isDefined(filter)) {
        continue;
      }

      const memberFieldId = predicate.workspaceMemberFieldMetadataId;
      if (!isDefined(memberFieldId)) {
        filters.push(filter);
        continue;
      }

      const memberField = findDirectField(
        memberMetadata.readableFields,
        memberFieldId,
      );
      if (
        !isDefined(memberField) ||
        predicate.operand !== RowLevelPermissionPredicateOperand.IS
      ) {
        continue;
      }

      const memberFieldName = getFieldMetadataItemGqlFieldName(memberField);
      recordGqlFields[memberFieldName] = true;
      filters.push({ ...filter, memberFieldName });
    }

    return { filters, recordGqlFields };
  }, [objectMetadataItem, objectPermissions, memberMetadata]);

  const { record, loading, error } = useFindOneRecord({
    objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    objectRecordId: currentWorkspaceMember?.id,
    recordGqlFields,
    skip: Object.keys(recordGqlFields).every((field) => field === 'id'),
  });

  const member: Record<string, unknown> =
    !error && record && record.id === currentWorkspaceMember?.id
      ? record
      : { id: currentWorkspaceMember?.id };

  const currentRecordFilters = filters.flatMap<RecordFilter>((filter) => {
    if (!isDefined(filter.memberFieldName)) {
      return filter;
    }

    let value = member[filter.memberFieldName];
    const subField = filter.rlsDynamicValue?.workspaceMemberSubFieldName;
    if (isDefined(subField) && isPlainObject(value)) {
      value = value[subField];
    }
    if (Array.isArray(value) && value.length === 1) {
      value = value[0];
    }
    if (
      !isDefined(value) ||
      isFieldValueRestricted(value) ||
      typeof value === 'object'
    ) {
      return [];
    }

    return {
      ...filter,
      value:
        filter.type === 'RELATION'
          ? buildRelationFilterJsonValue({
              isCurrentWorkspaceMemberSelected: filter.memberFieldName === 'id',
              selectedRecordIds: [String(value)],
            })
          : filter.type === 'SELECT'
            ? JSON.stringify([value])
            : String(value),
    };
  });

  return {
    loading,
    recordInput: buildRecordInputFromFilter({
      currentRecordFilters,
      objectMetadataItem,
      currentWorkspaceMember: currentWorkspaceMember ?? undefined,
      timeZone: userTimezone,
    }),
  };
};
