/* @license Enterprise */

import { useCallback, useEffect } from 'react';
import {
  flattenRowLevelPermissionRuleManifests,
  nestRowLevelPermissionRuleManifests,
} from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { fieldUniversalIdentifierByIdSelector } from '@/object-metadata/states/fieldUniversalIdentifierByIdSelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import {
  convertRecordFilterGroupToPredicateGroupManifest,
  convertRecordFilterToPredicateManifest,
} from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';
import { getRoleWithUpdatedRule } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithUpdatedRule';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

type UseRuleConditionSyncToDraftRoleProps = {
  roleId: string;
  rowLevelPermissionRuleId: string;
  objectMetadataItem: EnrichedObjectMetadataItem;
  currentRecordFilters: RecordFilter[];
  currentRecordFilterGroups: RecordFilterGroup[];
  hasInitialized: boolean;
  filterableFieldMetadataItems: FieldMetadataItem[];
};

export const useRuleConditionSyncToDraftRole = ({
  roleId,
  rowLevelPermissionRuleId,
  objectMetadataItem,
  currentRecordFilters,
  currentRecordFilterGroups,
  hasInitialized,
  filterableFieldMetadataItems,
}: UseRuleConditionSyncToDraftRoleProps) => {
  const { universalIdentifier: objectUniversalIdentifier } = objectMetadataItem;
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const fieldUniversalIdentifierById = useAtomStateValue(
    fieldUniversalIdentifierByIdSelector,
  );

  const syncToDraftRole = useCallback(() => {
    const filterableFieldUniversalIdentifiers =
      filterableFieldMetadataItems.map(
        ({ universalIdentifier }) => universalIdentifier,
      );
    const ruleReference = {
      objectUniversalIdentifier,
      rowLevelPermissionRuleUniversalIdentifier: rowLevelPermissionRuleId,
    };
    const predicateGroups = currentRecordFilterGroups.map((filterGroup) =>
      convertRecordFilterGroupToPredicateGroupManifest({
        filterGroup,
        ...ruleReference,
      }),
    );
    const predicates = currentRecordFilters.map((filter) =>
      convertRecordFilterToPredicateManifest({
        filter,
        fieldUniversalIdentifierById,
        ...ruleReference,
      }),
    );

    setSettingsDraftRole((previousRole) =>
      getRoleWithUpdatedRule({
        role: previousRole,
        objectUniversalIdentifier,
        ruleUniversalIdentifier: rowLevelPermissionRuleId,
        getUpdatedRule: ({
          predicates: previousPredicates,
          predicateGroups: previousPredicateGroups,
          unreadableFields,
          uneditableFields,
          ...rule
        }) => {
          const predicatesNotManagedByFilters =
            flattenRowLevelPermissionRuleManifests({
              rules: [
                {
                  ...rule,
                  objectUniversalIdentifier,
                  predicates: previousPredicates,
                  predicateGroups: previousPredicateGroups,
                },
              ],
            }).predicates.filter(
              ({
                fieldUniversalIdentifier,
                relationFieldUniversalIdentifier,
              }) =>
                isDefined(relationFieldUniversalIdentifier) ||
                !filterableFieldUniversalIdentifiers.includes(
                  fieldUniversalIdentifier,
                ),
            );
          const [
            {
              objectUniversalIdentifier: _objectUniversalIdentifier,
              ...ruleWithConditions
            },
          ] = nestRowLevelPermissionRuleManifests({
            rules: [{ ...rule, objectUniversalIdentifier }],
            predicateGroups,
            predicates: [...predicatesNotManagedByFilters, ...predicates],
          }).rules;

          return {
            ...ruleWithConditions,
            // The field restrictions of a rule are stored on its predicate group
            ...(isNonEmptyArray(predicateGroups) && {
              unreadableFields,
              uneditableFields,
            }),
          };
        },
      }),
    );
  }, [
    currentRecordFilters,
    currentRecordFilterGroups,
    fieldUniversalIdentifierById,
    filterableFieldMetadataItems,
    objectUniversalIdentifier,
    rowLevelPermissionRuleId,
    setSettingsDraftRole,
  ]);

  useEffect(() => {
    if (hasInitialized) {
      syncToDraftRole();
    }
  }, [syncToDraftRole, hasInitialized]);

  return { syncToDraftRole };
};
