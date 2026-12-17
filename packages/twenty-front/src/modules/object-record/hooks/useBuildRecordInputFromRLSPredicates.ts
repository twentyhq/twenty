/* @license Enterprise */

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { convertPredicateToRecordFilter } from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import {
  StandardObjectNameSingular,
  type RecordGqlFields,
} from 'twenty-shared/types';
import { findSingleCreateRowLevelPermissionRule } from '@/object-metadata/utils/findSingleCreateRowLevelPermissionRule';
import { getFieldMetadataItemGqlFieldName } from '@/object-metadata/utils/getFieldMetadataItemGqlFieldName';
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
import { isDefined, isEmptyObject, isPlainObject } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

const MEMBER_ID_FIELDS: RecordGqlFields = { id: true };

const mergeCompositeValues = (
  existingValue: unknown,
  incomingValue: unknown,
) =>
  isPlainObject(existingValue) && isPlainObject(incomingValue)
    ? { ...existingValue, ...incomingValue }
    : incomingValue;

export const useBuildRecordInputFromRLSPredicates = ({
  objectMetadataItem: defaultObjectMetadataItem,
  targetObjectMetadataIds = [],
}: {
  objectMetadataItem?: EnrichedObjectMetadataItem;
  targetObjectMetadataIds?: string[];
}) => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);

  const { userTimezone } = useUserTimezone();

  const { objectMetadataItem: workspaceMemberObjectMetadataItem } =
    useObjectMetadataItem({
      objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    });

  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();
  const objectMetadataIds = isDefined(defaultObjectMetadataItem)
    ? [defaultObjectMetadataItem.id]
    : targetObjectMetadataIds;
  const createPredicates = objectMetadataIds.flatMap((objectMetadataId) => {
    const objectPermissions = getObjectPermissionsForObject(
      objectPermissionsByObjectMetadataId,
      objectMetadataId,
    );

    const createRule =
      findSingleCreateRowLevelPermissionRule(objectPermissions);

    return (createRule?.predicates ?? []).filter(
      (predicate) =>
        predicate.objectMetadataId === objectMetadataId &&
        !isDefined(predicate.workspaceMemberRelationFieldMetadataId),
    );
  });

  const memberFields: RecordGqlFields = {};

  for (const predicate of createPredicates) {
    if (!isDefined(predicate.workspaceMemberFieldMetadataId)) {
      continue;
    }

    const memberField = workspaceMemberObjectMetadataItem.fields.find(
      (field) => field.id === predicate.workspaceMemberFieldMetadataId,
    );

    if (isDefined(memberField) && memberField.name !== 'id') {
      memberFields[getFieldMetadataItemGqlFieldName(memberField)] = true;
    }
  }

  const skipMemberQuery = isEmptyObject(memberFields);
  const { record: currentWorkspaceMemberRecord } = useFindOneRecord({
    objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    objectRecordId: currentWorkspaceMember?.id,
    recordGqlFields: skipMemberQuery
      ? MEMBER_ID_FIELDS
      : { id: true, ...memberFields },
    skip: skipMemberQuery,
  });

  const getWorkspaceMemberFieldValue = ({
    workspaceMemberFieldMetadataId,
    workspaceMemberSubFieldName,
  }: {
    workspaceMemberFieldMetadataId?: string | null;
    workspaceMemberSubFieldName?: string | null;
  }) => {
    const workspaceMemberFieldMetadataItem =
      workspaceMemberObjectMetadataItem?.fields.find(
        (field) => field.id === workspaceMemberFieldMetadataId,
      );

    if (!isDefined(workspaceMemberFieldMetadataItem)) {
      throw new Error(
        doNotTranslate(
          `Workspace member field metadata item not found for id: ${workspaceMemberFieldMetadataId}`,
        ),
      );
    }

    const fieldName = getFieldMetadataItemGqlFieldName(
      workspaceMemberFieldMetadataItem,
    );
    let workspaceMemberFieldValue =
      fieldName === 'id'
        ? currentWorkspaceMember?.id
        : currentWorkspaceMemberRecord?.[fieldName];

    if (isCompositeFieldType(workspaceMemberFieldMetadataItem.type)) {
      if (!workspaceMemberSubFieldName) {
        throw new Error(
          doNotTranslate(
            `Workspace member subfield name not found for field: ${workspaceMemberFieldMetadataItem.name}`,
          ),
        );
      }

      const compositeValue = workspaceMemberFieldValue as
        | Record<string, unknown>
        | undefined;
      workspaceMemberFieldValue = compositeValue?.[workspaceMemberSubFieldName];
    }

    if (isUndefined(workspaceMemberFieldValue)) {
      throw new Error(
        doNotTranslate(
          `Current workspace member field value not found for field: ${workspaceMemberFieldMetadataItem.name}`,
        ),
      );
    }

    return workspaceMemberFieldValue;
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

    const rlsPredicates = createPredicates.filter(
      (predicate) => predicate.objectMetadataId === objectMetadataItem.id,
    );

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
        const recordInputField =
          getFieldMetadataItemGqlFieldName(fieldMetadataItem);
        const currentWorkspaceMemberFieldValue = getWorkspaceMemberFieldValue({
          workspaceMemberFieldMetadataId:
            filter.rlsDynamicValue?.workspaceMemberFieldMetadataId,
          workspaceMemberSubFieldName:
            filter.rlsDynamicValue?.workspaceMemberSubFieldName,
        });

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
