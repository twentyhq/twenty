/* @license Enterprise */

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { convertPredicateToRecordFilter } from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useMemo } from 'react';
import {
  StandardObjectNameSingular,
  RelationType,
  type RecordGqlFields,
  type RowLevelPermissionPredicate,
} from 'twenty-shared/types';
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

export const useBuildRecordInputFromRLSPredicates = ({
  objectMetadataItem: defaultObjectMetadataItem,
}: {
  objectMetadataItem?: EnrichedObjectMetadataItem;
} = {}) => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);

  const { userTimezone } = useUserTimezone();

  const { objectMetadataItem: workspaceMemberObjectMetadataItem } =
    useObjectMetadataItem({
      objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    });

  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();
  const getRecordInputFieldName = (fieldMetadataItem: {
    name: string;
    type: string;
    settings?: { relationType?: RelationType };
  }) =>
    fieldMetadataItem.type === 'RELATION' &&
    fieldMetadataItem.settings?.relationType === RelationType.MANY_TO_ONE
      ? // Metadata and protocol identifiers must stay stable across locales.
        doNotTranslate(`${fieldMetadataItem.name}Id`)
      : fieldMetadataItem.name;

  const { recordGqlFields, predicatesByObjectId } = useMemo(() => {
    const recordGqlFields: RecordGqlFields = { id: true };
    const predicatesByObjectId = new Map<
      string,
      RowLevelPermissionPredicate[]
    >();

    // Junction creation only supplies the target object when building the draft.
    const objectIds = defaultObjectMetadataItem
      ? [defaultObjectMetadataItem.id]
      : Object.keys(objectPermissionsByObjectMetadataId);

    for (const objectId of objectIds) {
      const permissions = getObjectPermissionsForObject(
        objectPermissionsByObjectMetadataId,
        objectId,
      );
      const rule = findSingleCreateRowLevelPermissionRule(permissions);

      const predicates = rule?.predicates.filter(
        (predicate) => predicate.objectMetadataId === objectId,
      );

      if (!isNonEmptyArray(predicates)) {
        continue;
      }

      predicatesByObjectId.set(objectId, predicates);

      for (const predicate of predicates) {
        if (
          !isDefined(predicate.workspaceMemberFieldMetadataId) ||
          isDefined(predicate.workspaceMemberRelationFieldMetadataId)
        ) {
          continue;
        }

        const field = workspaceMemberObjectMetadataItem.readableFields.find(
          (field) => field.id === predicate.workspaceMemberFieldMetadataId,
        );
        if (
          field?.isActive &&
          field.type !== 'MORPH_RELATION' &&
          (field.type !== 'RELATION' ||
            field.settings?.relationType === RelationType.MANY_TO_ONE)
        ) {
          recordGqlFields[getRecordInputFieldName(field)] = true;
        }
      }
    }

    return { recordGqlFields, predicatesByObjectId };
  }, [
    defaultObjectMetadataItem,
    objectPermissionsByObjectMetadataId,
    workspaceMemberObjectMetadataItem,
  ]);

  const { record, error } = useFindOneRecord({
    objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    objectRecordId: currentWorkspaceMember?.id,
    recordGqlFields,
    skip: Object.keys(recordGqlFields).every((name) => name === 'id'),
  });

  const currentWorkspaceMemberRecord: Record<string, unknown> =
    !error && record && record.id === currentWorkspaceMember?.id
      ? record
      : { id: currentWorkspaceMember?.id };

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

    let workspaceMemberFieldValue =
      currentWorkspaceMemberRecord?.[
        getRecordInputFieldName(workspaceMemberFieldMetadataItem)
      ];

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

    const rlsPredicates = predicatesByObjectId.get(objectMetadataItem.id);

    if (!isDefined(rlsPredicates)) {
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

      // A value reached through a member relation can match several records, so there is no single default
      if (
        isDefined(
          filter.rlsDynamicValue?.workspaceMemberRelationFieldMetadataId,
        )
      ) {
        return;
      }

      if (isDefined(filter.rlsDynamicValue)) {
        const recordInputField = getRecordInputFieldName(fieldMetadataItem);
        const currentWorkspaceMemberFieldValue = getWorkspaceMemberFieldValue({
          workspaceMemberFieldMetadataId:
            filter.rlsDynamicValue?.workspaceMemberFieldMetadataId,
          workspaceMemberSubFieldName:
            filter.rlsDynamicValue?.workspaceMemberSubFieldName,
        });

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
