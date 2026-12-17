/* @license Enterprise */

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { convertPredicateToRecordFilter } from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useMemo } from 'react';
import {
  StandardObjectNameSingular,
  type RecordGqlFields,
  type RowLevelPermissionPredicate,
} from 'twenty-shared/types';
import { findSingleCreateRowLevelPermissionRule } from '@/object-metadata/utils/findSingleCreateRowLevelPermissionRule';
import { getFieldMetadataItemGqlFieldName } from '@/object-metadata/utils/getFieldMetadataItemGqlFieldName';
import { isManyToOneRelationField } from '@/object-metadata/utils/isManyToOneRelationField';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { buildRecordInputFromFilter } from '@/object-record/record-table/utils/buildRecordInputFromFilter';
import { buildCompositeValueFromSubField } from '@/object-record/record-table/utils/buildValueFromFilter';
import { type WorkspaceMember } from '@/workspace-member/types/WorkspaceMember';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { isUndefined } from '@sniptt/guards';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import {
  isDefined,
  isFieldValueRestricted,
  isNonEmptyArray,
  isPlainObject,
} from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

const mergeCompositeValues = (
  existingValue: unknown,
  incomingValue: unknown,
) =>
  isPlainObject(existingValue) && isPlainObject(incomingValue)
    ? { ...existingValue, ...incomingValue }
    : incomingValue;

const getMemberFieldsForPredicates = (
  rlsPredicates: RowLevelPermissionPredicate[],
  readableFields: FieldMetadataItem[],
) => {
  const recordGqlFields: RecordGqlFields = { id: true };
  const memberFieldsByPredicateId = new Map<string, FieldMetadataItem>();

  for (const predicate of rlsPredicates) {
    if (
      !isDefined(predicate.workspaceMemberFieldMetadataId) ||
      isDefined(predicate.workspaceMemberRelationFieldMetadataId)
    ) {
      continue;
    }

    const field = readableFields.find(
      (field) => field.id === predicate.workspaceMemberFieldMetadataId,
    );
    if (
      field?.isActive &&
      field.type !== 'MORPH_RELATION' &&
      (field.type !== 'RELATION' || isManyToOneRelationField(field))
    ) {
      memberFieldsByPredicateId.set(predicate.id, field);
      recordGqlFields[getFieldMetadataItemGqlFieldName(field)] = true;
    }
  }

  return { recordGqlFields, memberFieldsByPredicateId };
};

export const useBuildRecordInputFromRLSPredicates = ({
  objectMetadataItem,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
}) => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);

  const { userTimezone } = useUserTimezone();

  const { objectMetadataItem: workspaceMemberObjectMetadataItem } =
    useObjectMetadataItem({
      objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    });

  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();

  const { recordGqlFields, rlsPredicates, memberFieldsByPredicateId } =
    useMemo(() => {
      const permissions = getObjectPermissionsForObject(
        objectPermissionsByObjectMetadataId,
        objectMetadataItem.id,
      );
      const rule = findSingleCreateRowLevelPermissionRule(permissions);
      const rlsPredicates =
        rule?.predicates.filter(
          (predicate) => predicate.objectMetadataId === objectMetadataItem.id,
        ) ?? [];

      return {
        rlsPredicates,
        ...getMemberFieldsForPredicates(
          rlsPredicates,
          workspaceMemberObjectMetadataItem.readableFields,
        ),
      };
    }, [
      objectMetadataItem.id,
      objectPermissionsByObjectMetadataId,
      workspaceMemberObjectMetadataItem.readableFields,
    ]);

  const { record, error } = useFindOneRecord<
    ObjectRecord & Partial<WorkspaceMember>
  >({
    objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    objectRecordId: currentWorkspaceMember?.id,
    recordGqlFields,
    skip: Object.keys(recordGqlFields).every((name) => name === 'id'),
  });

  const getWorkspaceMemberFieldValue = (
    workspaceMemberFieldMetadataItem: FieldMetadataItem,
    workspaceMemberSubFieldName?: string | null,
  ) => {
    if (workspaceMemberFieldMetadataItem.name === 'id') {
      return currentWorkspaceMember?.id;
    }

    if (
      isDefined(error) ||
      !isDefined(record) ||
      record.id !== currentWorkspaceMember?.id
    ) {
      return;
    }

    const workspaceMemberFieldValue =
      record[
        getFieldMetadataItemGqlFieldName(workspaceMemberFieldMetadataItem)
      ];

    if (isCompositeFieldType(workspaceMemberFieldMetadataItem.type)) {
      if (!workspaceMemberSubFieldName) {
        throw new Error(
          doNotTranslate(
            `Workspace member subfield name not found for field: ${workspaceMemberFieldMetadataItem.name}`,
          ),
        );
      }

      return isPlainObject(workspaceMemberFieldValue)
        ? workspaceMemberFieldValue[workspaceMemberSubFieldName]
        : undefined;
    }

    return workspaceMemberFieldValue;
  };

  const buildRecordInputFromRLSPredicates = (): Partial<ObjectRecord> => {
    if (!isNonEmptyArray(rlsPredicates)) {
      return {};
    }

    const fieldMetadataItemMap = new Map(
      objectMetadataItem.fields.map((field) => [field.id, field]),
    );

    const rlsPredicatesAsRecordFilters = rlsPredicates
      .map((predicate) =>
        convertPredicateToRecordFilter(
          predicate,
          fieldMetadataItemMap.get(predicate.fieldMetadataId),
        ),
      )
      .filter(isDefined);

    const recordInputFromDynamicFilters: Partial<ObjectRecord> = {};

    rlsPredicatesAsRecordFilters.forEach((filter) => {
      const fieldMetadataItem = fieldMetadataItemMap.get(
        filter.fieldMetadataId,
      );

      if (!isDefined(fieldMetadataItem)) {
        return;
      }

      if (isDefined(filter.rlsDynamicValue)) {
        const memberField = memberFieldsByPredicateId.get(filter.id);

        if (!isDefined(memberField)) {
          return;
        }

        const recordInputField =
          getFieldMetadataItemGqlFieldName(fieldMetadataItem);
        const currentWorkspaceMemberFieldValue = getWorkspaceMemberFieldValue(
          memberField,
          filter.rlsDynamicValue.workspaceMemberSubFieldName,
        );

        if (
          isUndefined(currentWorkspaceMemberFieldValue) ||
          isFieldValueRestricted(currentWorkspaceMemberFieldValue)
        ) {
          return;
        }

        if (isCompositeFieldType(fieldMetadataItem.type)) {
          if (!filter.subFieldName) {
            throw new Error(
              doNotTranslate(
                `Subfield name not found for composite field: ${fieldMetadataItem.name}`,
              ),
            );
          }

          const compositeValue = buildCompositeValueFromSubField({
            compositeFieldType: fieldMetadataItem.type,
            subFieldName: filter.subFieldName,
            value: currentWorkspaceMemberFieldValue,
          });

          if (!compositeValue) {
            throw new Error(
              doNotTranslate(
                `Composite subfield not found for field: ${fieldMetadataItem.name}`,
              ),
            );
          }

          recordInputFromDynamicFilters[recordInputField] =
            mergeCompositeValues(
              recordInputFromDynamicFilters[recordInputField],
              compositeValue,
            );
        } else {
          recordInputFromDynamicFilters[recordInputField] =
            currentWorkspaceMemberFieldValue;
        }
      }
    });

    const staticFilters = rlsPredicatesAsRecordFilters.filter(
      (filter) => !isDefined(filter.rlsDynamicValue),
    );

    const recordInputFromStaticFilters = buildRecordInputFromFilter({
      currentRecordFilters: staticFilters,
      objectMetadataItem,
      currentWorkspaceMember: currentWorkspaceMember ?? undefined,
      timeZone: userTimezone,
    });

    const mergedRecordInput: Partial<ObjectRecord> = {
      ...recordInputFromDynamicFilters,
    };

    Object.entries(recordInputFromStaticFilters).forEach(([key, value]) => {
      mergedRecordInput[key] = mergeCompositeValues(
        mergedRecordInput[key],
        value,
      );
    });

    return mergedRecordInput;
  };

  return { buildRecordInputFromRLSPredicates };
};
