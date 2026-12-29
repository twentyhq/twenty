/* @license Enterprise */

import { isUndefined } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type RecordGqlFields } from 'twenty-shared/types';
import {
  isDefined,
  isFieldValueRestricted,
  isNonEmptyArray,
  isPlainObject,
} from 'twenty-shared/utils';

import { type CurrentWorkspaceMember } from '@/auth/states/currentWorkspaceMemberState';
import { detectTimeZone } from '@/localization/utils/detection/detectTimeZone';
import { getTimeZoneFromWorkspaceMember } from '@/localization/utils/format-preferences/getTimeZoneFromWorkspaceMember';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type ObjectPermissionsByObjectMetadataId } from '@/object-metadata/types/ObjectPermissionsByObjectMetadataId';
import { findSingleCreateRowLevelPermissionRule } from '@/object-metadata/utils/findSingleCreateRowLevelPermissionRule';
import { getFieldMetadataItemGqlFieldName } from '@/object-metadata/utils/getFieldMetadataItemGqlFieldName';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { isManyToOneRelationField } from '@/object-metadata/utils/isManyToOneRelationField';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { buildRecordInputFromFilter } from '@/object-record/record-table/utils/buildRecordInputFromFilter';
import { buildCompositeValueFromSubField } from '@/object-record/record-table/utils/buildValueFromFilter';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { convertPredicateToRecordFilter } from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';

const mergeCompositeValues = ({
  existingValue,
  incomingValue,
}: {
  existingValue: unknown;
  incomingValue: unknown;
}) =>
  isPlainObject(existingValue) && isPlainObject(incomingValue)
    ? { ...existingValue, ...incomingValue }
    : incomingValue;

export const getRLSPrefill = ({
  objectMetadataItem,
  objectPermissionsByObjectMetadataId,
  readableMemberFields,
  currentWorkspaceMember,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectPermissionsByObjectMetadataId: ObjectPermissionsByObjectMetadataId;
  readableMemberFields: FieldMetadataItem[];
  currentWorkspaceMember: CurrentWorkspaceMember | null;
}) => {
  const permissions = getObjectPermissionsForObject(
    objectPermissionsByObjectMetadataId,
    objectMetadataItem.id,
  );
  const rule = findSingleCreateRowLevelPermissionRule(permissions);
  const rlsPredicates =
    rule?.predicates.filter(
      (predicate) => predicate.objectMetadataId === objectMetadataItem.id,
    ) ?? [];

  const recordGqlFields: RecordGqlFields = { id: true };
  const memberFieldsByPredicateId = new Map<string, FieldMetadataItem>();

  for (const predicate of rlsPredicates) {
    if (
      !isDefined(predicate.workspaceMemberFieldMetadataId) ||
      isDefined(predicate.workspaceMemberRelationFieldMetadataId)
    ) {
      continue;
    }

    const field = readableMemberFields.find(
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

  const getWorkspaceMemberFieldValue = ({
    memberField,
    record,
    workspaceMemberSubFieldName,
  }: {
    memberField: FieldMetadataItem;
    record?: ObjectRecord;
    workspaceMemberSubFieldName?: string | null;
  }) => {
    if (memberField.name === 'id') {
      return currentWorkspaceMember?.id;
    }

    if (!isDefined(record) || record.id !== currentWorkspaceMember?.id) {
      return;
    }

    const workspaceMemberFieldValue =
      record[getFieldMetadataItemGqlFieldName(memberField)];

    if (isCompositeFieldType(memberField.type)) {
      if (!workspaceMemberSubFieldName) {
        throw new Error(
          doNotTranslate(
            `Workspace member subfield name not found for field: ${memberField.name}`,
          ),
        );
      }

      return isPlainObject(workspaceMemberFieldValue)
        ? workspaceMemberFieldValue[workspaceMemberSubFieldName]
        : undefined;
    }

    return workspaceMemberFieldValue;
  };

  const buildRecordInput = (record?: ObjectRecord): Partial<ObjectRecord> => {
    if (!isNonEmptyArray(rlsPredicates)) {
      return {};
    }

    const fieldMetadataItemMap = new Map(
      objectMetadataItem.fields.map((field) => [field.id, field]),
    );

    const staticFilters: RecordFilter[] = [];
    const recordInput: Partial<ObjectRecord> = {};

    for (const predicate of rlsPredicates) {
      const field = fieldMetadataItemMap.get(predicate.fieldMetadataId);

      if (!isDefined(field)) {
        continue;
      }

      if (!isDefined(predicate.workspaceMemberFieldMetadataId)) {
        const filter = convertPredicateToRecordFilter(predicate, field);

        if (isDefined(filter)) {
          staticFilters.push(filter);
        }
        continue;
      }

      const memberField = memberFieldsByPredicateId.get(predicate.id);

      if (!isDefined(memberField)) {
        continue;
      }

      const value = getWorkspaceMemberFieldValue({
        memberField,
        record,
        workspaceMemberSubFieldName: predicate.workspaceMemberSubFieldName,
      });

      if (isUndefined(value) || isFieldValueRestricted(value)) {
        continue;
      }

      const fieldName = getFieldMetadataItemGqlFieldName(field);

      if (!isCompositeFieldType(field.type)) {
        recordInput[fieldName] = value;
        continue;
      }

      if (!predicate.subFieldName) {
        throw new Error(
          doNotTranslate(
            `Subfield name not found for composite field: ${field.name}`,
          ),
        );
      }

      const compositeValue = buildCompositeValueFromSubField({
        compositeFieldType: field.type,
        subFieldName: predicate.subFieldName,
        value,
      });

      if (!compositeValue) {
        throw new Error(
          doNotTranslate(
            `Composite subfield not found for field: ${field.name}`,
          ),
        );
      }

      recordInput[fieldName] = mergeCompositeValues({
        existingValue: recordInput[fieldName],
        incomingValue: compositeValue,
      });
    }

    if (!isNonEmptyArray(staticFilters)) {
      return recordInput;
    }

    const recordInputFromStaticFilters = buildRecordInputFromFilter({
      currentRecordFilters: staticFilters,
      objectMetadataItem,
      currentWorkspaceMember: currentWorkspaceMember ?? undefined,
      timeZone: isDefined(currentWorkspaceMember)
        ? getTimeZoneFromWorkspaceMember(currentWorkspaceMember)
        : detectTimeZone(),
    });

    for (const [key, value] of Object.entries(recordInputFromStaticFilters)) {
      recordInput[key] = mergeCompositeValues({
        existingValue: recordInput[key],
        incomingValue: value,
      });
    }

    return recordInput;
  };

  return { recordGqlFields, buildRecordInput };
};
