/* @license Enterprise */

import { useStore } from 'jotai';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  type RowLevelPermissionPredicate,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { isDefined, isNonEmptyArray, isPlainObject } from 'twenty-shared/utils';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { findSingleCreateRowLevelPermissionRule } from '@/object-metadata/utils/findSingleCreateRowLevelPermissionRule';
import { getFieldMetadataItemGqlFieldName } from '@/object-metadata/utils/getFieldMetadataItemGqlFieldName';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { isOneToManyRelationField } from '@/object-metadata/utils/isOneToManyRelationField';
import { getObjectTypename } from '@/object-record/cache/utils/getObjectTypename';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { buildRecordInputFromFilter } from '@/object-record/record-table/utils/buildRecordInputFromFilter';
import { buildCompositeValueFromSubField } from '@/object-record/record-table/utils/buildValueFromFilter';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { convertPredicateToRecordFilter } from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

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
  const store = useStore();
  const { userTimezone } = useUserTimezone();
  const { objectMetadataItem: memberMetadata } = useObjectMetadataItem({
    objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
  });
  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();

  const getWorkspaceMemberFieldValue = ({
    workspaceMemberFieldMetadataId,
    workspaceMemberSubFieldName,
  }: RowLevelPermissionPredicate): unknown => {
    const field = memberMetadata.fields.find(
      ({ id }) => id === workspaceMemberFieldMetadataId,
    );

    if (!isDefined(field) || isOneToManyRelationField(field)) {
      return;
    }

    if (field.name === 'id') {
      return currentWorkspaceMember?.id;
    }

    const recordFields = currentWorkspaceMember?.recordFields;
    const fieldName = getFieldMetadataItemGqlFieldName(field);

    if (
      !isDefined(recordFields) ||
      recordFields.id !== currentWorkspaceMember?.id ||
      !Object.hasOwn(recordFields, fieldName)
    ) {
      return;
    }

    const readValue = (value: unknown) => {
      if (!isCompositeFieldType(field.type)) {
        return value;
      }

      return isDefined(workspaceMemberSubFieldName) &&
        isPlainObject(value) &&
        Object.hasOwn(value, workspaceMemberSubFieldName)
        ? value[workspaceMemberSubFieldName]
        : undefined;
    };

    const value = readValue(recordFields[fieldName]);

    if (!isDefined(value)) {
      return;
    }

    const cachedMember = store.get(
      recordStoreFamilyState.atomFamily(recordFields.id),
    );
    return cachedMember?.__typename ===
      getObjectTypename(memberMetadata.nameSingular) &&
      cachedMember.id === recordFields.id &&
      Date.parse(cachedMember.updatedAt) > Date.parse(recordFields.updatedAt) &&
      Object.hasOwn(cachedMember, fieldName)
      ? readValue(cachedMember[fieldName])
      : value;
  };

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

    const objectPermissions = getObjectPermissionsForObject(
      objectPermissionsByObjectMetadataId,
      objectMetadataItem.id,
    );
    const predicates =
      findSingleCreateRowLevelPermissionRule(objectPermissions)?.predicates;

    if (!isNonEmptyArray(predicates)) {
      return {};
    }

    const recordInput: Partial<ObjectRecord> = {};
    const staticFilters: RecordFilter[] = [];
    const fields = new Map(
      objectMetadataItem.fields.map((field) => [field.id, field]),
    );

    for (const predicate of predicates) {
      const field = fields.get(predicate.fieldMetadataId);

      if (
        predicate.objectMetadataId !== objectMetadataItem.id ||
        isDefined(predicate.relationFieldMetadataId) ||
        isDefined(predicate.workspaceMemberRelationFieldMetadataId) ||
        !isDefined(field) ||
        isOneToManyRelationField(field)
      ) {
        continue;
      }

      if (!isDefined(predicate.workspaceMemberFieldMetadataId)) {
        const filter = convertPredicateToRecordFilter(predicate, field);

        if (isDefined(filter)) {
          staticFilters.push(filter);
        }
        continue;
      }

      const value = getWorkspaceMemberFieldValue(predicate);

      if (!isDefined(value)) {
        continue;
      }

      const fieldName = getFieldMetadataItemGqlFieldName(field);

      if (!isCompositeFieldType(field.type)) {
        recordInput[fieldName] = value;
        continue;
      }

      const compositeValue =
        predicate.subFieldName &&
        buildCompositeValueFromSubField({
          compositeFieldType: field.type,
          subFieldName: predicate.subFieldName,
          value,
        });

      if (compositeValue) {
        recordInput[fieldName] = mergeCompositeValues(
          recordInput[fieldName],
          compositeValue,
        );
      }
    }

    const staticDefaults = buildRecordInputFromFilter({
      currentRecordFilters: staticFilters,
      objectMetadataItem,
      currentWorkspaceMember: currentWorkspaceMember ?? undefined,
      timeZone: userTimezone,
    });

    for (const [key, value] of Object.entries(staticDefaults)) {
      recordInput[key] = mergeCompositeValues(recordInput[key], value);
    }

    return recordInput;
  };

  return { buildRecordInputFromRLSPredicates };
};
