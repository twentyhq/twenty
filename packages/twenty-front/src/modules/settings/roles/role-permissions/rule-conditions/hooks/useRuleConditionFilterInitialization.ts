/* @license Enterprise */

import { isNonEmptyString } from '@sniptt/guards';
import { useEffect, useMemo, useState } from 'react';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getRoleRule } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleRule';
import { getRuleConditionFilters } from '@/settings/roles/role-permissions/rule-conditions/utils/getRuleConditionFilters';
import { fieldMetadataIdByUniversalIdentifierSelector } from '@/object-metadata/states/fieldMetadataIdByUniversalIdentifierSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type RoleManifest } from 'twenty-shared/application';

type UseRuleConditionFilterInitializationProps = {
  roleId: string;
  rowLevelPermissionRuleId: string;
  objectUniversalIdentifier: string;
  settingsDraftRole: RoleManifest;
  filterableFieldMetadataItems: FieldMetadataItem[];
  setCurrentRecordFilters: (filters: RecordFilter[]) => void;
  setCurrentRecordFilterGroups: (groups: RecordFilterGroup[]) => void;
  setRecordFilterUsedInAdvancedFilterDropdownRow: (
    filter: RecordFilter,
  ) => void;
};

export const useRuleConditionFilterInitialization = ({
  roleId,
  rowLevelPermissionRuleId,
  objectUniversalIdentifier,
  settingsDraftRole,
  filterableFieldMetadataItems,
  setCurrentRecordFilters,
  setCurrentRecordFilterGroups,
  setRecordFilterUsedInAdvancedFilterDropdownRow,
}: UseRuleConditionFilterInitializationProps) => {
  const [hasInitialized, setHasInitialized] = useState(false);
  const [lastInitializedRoleId, setLastInitializedRoleId] =
    useState<string>('');
  const [
    lastInitializedRowLevelPermissionRuleId,
    setLastInitializedRowLevelPermissionRuleId,
  ] = useState<string>('');

  const fieldMetadataIdByUniversalIdentifier = useAtomStateValue(
    fieldMetadataIdByUniversalIdentifierSelector,
  );

  const rule = getRoleRule({
    role: settingsDraftRole,
    objectUniversalIdentifier,
    ruleUniversalIdentifier: rowLevelPermissionRuleId,
  });

  const {
    recordFilters: initialFilters,
    recordFilterGroups: initialFilterGroups,
  } = useMemo(
    () =>
      getRuleConditionFilters({
        rule,
        objectUniversalIdentifier,
        fieldMetadataIdByUniversalIdentifier,
        filterableFieldMetadataItems,
      }),
    [
      rule,
      objectUniversalIdentifier,
      fieldMetadataIdByUniversalIdentifier,
      filterableFieldMetadataItems,
    ],
  );

  // The id of a role differs from its universal identifier, so only an empty draft is recognizable
  const isDraftRolePopulated = isNonEmptyString(
    settingsDraftRole.universalIdentifier,
  );

  useEffect(() => {
    const isRoleOrRuleChanged =
      lastInitializedRoleId !== roleId ||
      lastInitializedRowLevelPermissionRuleId !== rowLevelPermissionRuleId;

    const shouldInitialize =
      isDraftRolePopulated && (isRoleOrRuleChanged || !hasInitialized);

    if (shouldInitialize) {
      setCurrentRecordFilters(initialFilters);
      setCurrentRecordFilterGroups(initialFilterGroups);

      for (const filter of initialFilters) {
        setRecordFilterUsedInAdvancedFilterDropdownRow(filter);
      }

      setHasInitialized(true);
      setLastInitializedRoleId(roleId);
      setLastInitializedRowLevelPermissionRuleId(rowLevelPermissionRuleId);
    }
  }, [
    roleId,
    rowLevelPermissionRuleId,
    isDraftRolePopulated,
    initialFilters,
    initialFilterGroups,
    hasInitialized,
    lastInitializedRoleId,
    lastInitializedRowLevelPermissionRuleId,
    setCurrentRecordFilters,
    setCurrentRecordFilterGroups,
    setRecordFilterUsedInAdvancedFilterDropdownRow,
  ]);

  return {
    hasInitialized,
  };
};
