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

type CreateRuleContext = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectPermissions: ObjectRecordsPermissions;
};

const isDirectField = (field: FieldMetadataItem) =>
  field.isActive &&
  field.type !== FieldMetadataType.MORPH_RELATION &&
  (field.type !== FieldMetadataType.RELATION ||
    isManyToOneRelationField(field));

const getCreateFilters = ({
  objectMetadataItem,
  objectPermissions,
  memberMetadata,
}: CreateRuleContext & { memberMetadata: EnrichedObjectMetadataItem }) => {
  const rule = findSingleCreateRowLevelPermissionRule(objectPermissions);
  const filters: (RecordFilter & { memberFieldName?: string })[] = [];
  const memberFields: RecordGqlFields = {};

  const predicates = isDefined(rule)
    ? getRestrictingRowLevelPermissionPredicates(rule)
    : [];

  for (const predicate of predicates) {
    if (
      predicate.objectMetadataId !== objectMetadataItem.id ||
      isDefined(predicate.relationFieldMetadataId) ||
      isDefined(predicate.workspaceMemberRelationFieldMetadataId)
    ) {
      continue;
    }

    const field = objectMetadataItem.fields.find(
      (field) => field.id === predicate.fieldMetadataId && isDirectField(field),
    );
    const filter = convertPredicateToRecordFilter(predicate, field);

    if (!isDefined(filter)) {
      continue;
    }

    if (!isDefined(predicate.workspaceMemberFieldMetadataId)) {
      filters.push(filter);
      continue;
    }

    if (predicate.operand !== RowLevelPermissionPredicateOperand.IS) {
      continue;
    }

    const memberField = memberMetadata.readableFields.find(
      (field) =>
        field.id === predicate.workspaceMemberFieldMetadataId &&
        isDirectField(field),
    );

    if (!isDefined(memberField)) {
      continue;
    }

    const memberFieldName = getFieldMetadataItemGqlFieldName(memberField);

    if (memberFieldName !== 'id') {
      memberFields[memberFieldName] = true;
    }

    filters.push({ ...filter, memberFieldName });
  }

  return {
    filters,
    recordGqlFields: { id: true, ...memberFields } satisfies RecordGqlFields,
    skip: Object.keys(memberFields).length === 0,
  };
};

export const useBuildRecordInputFromRLSPredicates = ({
  objectMetadataItem,
  objectPermissions,
}: CreateRuleContext) => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const { userTimezone } = useUserTimezone();
  const { objectMetadataItem: memberMetadata } = useObjectMetadataItem({
    objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
  });
  const { filters, recordGqlFields, skip } = useMemo(
    () =>
      getCreateFilters({
        objectMetadataItem,
        objectPermissions,
        memberMetadata,
      }),
    [objectMetadataItem, objectPermissions, memberMetadata],
  );
  const { record, loading, error } = useFindOneRecord({
    objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    objectRecordId: currentWorkspaceMember?.id,
    recordGqlFields,
    skip,
  });

  const memberRecord =
    !isDefined(error) && record?.id === currentWorkspaceMember?.id
      ? record
      : undefined;
  const currentRecordFilters: RecordFilter[] = [];

  for (const filter of filters) {
    const { memberFieldName } = filter;

    if (!isDefined(memberFieldName)) {
      currentRecordFilters.push(filter);
      continue;
    }

    const memberValue: unknown =
      memberFieldName === 'id'
        ? currentWorkspaceMember?.id
        : memberRecord?.[memberFieldName];
    const subField = filter.rlsDynamicValue?.workspaceMemberSubFieldName;
    const rawValue =
      isDefined(subField) && isPlainObject(memberValue)
        ? memberValue[subField]
        : memberValue;

    const value: unknown =
      Array.isArray(rawValue) && rawValue.length === 1 ? rawValue[0] : rawValue;

    if (
      !isDefined(value) ||
      isFieldValueRestricted(value) ||
      typeof value === 'object'
    ) {
      continue;
    }

    currentRecordFilters.push({
      ...filter,
      value:
        filter.type === 'RELATION'
          ? buildRelationFilterJsonValue({
              isCurrentWorkspaceMemberSelected: memberFieldName === 'id',
              selectedRecordIds: [String(value)],
            })
          : filter.type === 'SELECT'
            ? JSON.stringify([value])
            : String(value),
    });
  }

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
