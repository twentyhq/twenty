/* @license Enterprise */

import { useCallback, useEffect } from 'react';

import { fieldUniversalIdentifierByIdSelector } from '@/object-metadata/states/fieldUniversalIdentifierByIdSelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getRuleWithConditionFilters } from '@/settings/roles/role-permissions/rule-conditions/utils/getRuleWithConditionFilters';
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
    setSettingsDraftRole((previousRole) =>
      getRoleWithUpdatedRule({
        role: previousRole,
        objectUniversalIdentifier,
        ruleUniversalIdentifier: rowLevelPermissionRuleId,
        getUpdatedRule: (rule) =>
          getRuleWithConditionFilters({
            rule,
            objectUniversalIdentifier,
            recordFilters: currentRecordFilters,
            recordFilterGroups: currentRecordFilterGroups,
            fieldUniversalIdentifierById,
            filterableFieldMetadataItems,
          }),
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
