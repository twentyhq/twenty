/* @license Enterprise */

import { useMemo } from 'react';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { convertPredicateToRecordFilter } from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import {
  FieldMetadataType,
  type RecordGqlFields,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { getFieldMetadataItemGqlFieldName } from '@/object-metadata/utils/getFieldMetadataItemGqlFieldName';
import { isManyToOneRelationField } from '@/object-metadata/utils/isManyToOneRelationField';
import { findSingleCreateRowLevelPermissionRule } from '@/object-metadata/utils/findSingleCreateRowLevelPermissionRule';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { buildRecordInputFromFilter } from '@/object-record/record-table/utils/buildRecordInputFromFilter';
import { buildCompositeValueFromSubField } from '@/object-record/record-table/utils/buildValueFromFilter';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { isUndefined } from '@sniptt/guards';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import {
  isDefined,
  isFieldValueRestricted,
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

export const useBuildRecordInputFromRLSPredicates = ({
  objectMetadataItem: defaultObjectMetadataItem,
}: {
  objectMetadataItem?: EnrichedObjectMetadataItem;
} = {}) => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);

  const { userTimezone } = useUserTimezone();

  const { objectMetadataItem: memberMetadata } = useObjectMetadataItem({
    objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
  });

  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();

  const { predicates, memberFieldNames, recordGqlFields } = useMemo(() => {
    // Junction records only provide the target object when the user chooses it.
    const objectIds = isDefined(defaultObjectMetadataItem)
      ? [defaultObjectMetadataItem.id]
      : Object.keys(objectPermissionsByObjectMetadataId);

    const predicates = objectIds.flatMap((objectId) => {
      const permissions = getObjectPermissionsForObject(
        objectPermissionsByObjectMetadataId,
        objectId,
      );
      const rule = findSingleCreateRowLevelPermissionRule(permissions);

      return (
        rule?.predicates.filter(
          (predicate) =>
            predicate.objectMetadataId === objectId &&
            !isDefined(predicate.workspaceMemberRelationFieldMetadataId) &&
            !isDefined(predicate.relationFieldMetadataId),
        ) ?? []
      );
    });

    const memberFieldNames = new Map<string, string>();
    const recordGqlFields: RecordGqlFields = { id: true };

    for (const { workspaceMemberFieldMetadataId } of predicates) {
      if (!isDefined(workspaceMemberFieldMetadataId)) {
        continue;
      }

      const field = memberMetadata.readableFields.find(
        (field) => field.id === workspaceMemberFieldMetadataId,
      );
      if (
        !field?.isActive ||
        field.type === FieldMetadataType.MORPH_RELATION ||
        (field.type === FieldMetadataType.RELATION &&
          !isManyToOneRelationField(field))
      ) {
        continue;
      }

      const name = getFieldMetadataItemGqlFieldName(field);
      memberFieldNames.set(field.id, name);
      recordGqlFields[name] = true;
    }

    return { predicates, memberFieldNames, recordGqlFields };
  }, [
    defaultObjectMetadataItem,
    objectPermissionsByObjectMetadataId,
    memberMetadata,
  ]);

  const { record, error } = useFindOneRecord({
    objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    objectRecordId: currentWorkspaceMember?.id,
    recordGqlFields,
    skip: Object.keys(recordGqlFields).every((name) => name === 'id'),
  });

  const member: Record<string, unknown> =
    !error && record && record.id === currentWorkspaceMember?.id
      ? record
      : { id: currentWorkspaceMember?.id };

  const buildRecordInputFromRLSPredicates = ({
    objectMetadataItem = defaultObjectMetadataItem,
  }: {
    objectMetadataItem?: EnrichedObjectMetadataItem;
  } = {}): Partial<ObjectRecord> => {
    if (!isDefined(objectMetadataItem)) {
      throw new Error(
        doNotTranslate(
          'Object metadata item is required to build RLS defaults',
        ),
      );
    }

    const rlsPredicates = predicates.filter(
      (predicate) => predicate.objectMetadataId === objectMetadataItem.id,
    );

    if (rlsPredicates.length === 0) {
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
        const { workspaceMemberFieldMetadataId, workspaceMemberSubFieldName } =
          filter.rlsDynamicValue;
        const fieldName = memberFieldNames.get(workspaceMemberFieldMetadataId);

        if (!isDefined(fieldName)) {
          return;
        }

        const value = member[fieldName];
        const currentWorkspaceMemberFieldValue =
          isDefined(workspaceMemberSubFieldName) && isPlainObject(value)
            ? value[workspaceMemberSubFieldName]
            : value;

        if (
          isUndefined(currentWorkspaceMemberFieldValue) ||
          isFieldValueRestricted(currentWorkspaceMemberFieldValue)
        ) {
          return;
        }

        const recordInputField =
          getFieldMetadataItemGqlFieldName(fieldMetadataItem);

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
