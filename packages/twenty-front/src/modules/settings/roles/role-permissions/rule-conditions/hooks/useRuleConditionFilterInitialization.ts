/* @license Enterprise */

import { useEffect, useMemo, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import {
  convertPredicateGroupManifestToRecordFilterGroup,
  convertPredicateToRecordFilter,
} from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';
import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';
import { getPredicateFromManifest } from '@/settings/roles/role-permissions/rule-conditions/utils/getPredicateFromManifest';
import { fieldMetadataIdByUniversalIdentifierSelector } from '@/object-metadata/states/fieldMetadataIdByUniversalIdentifierSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import {
  flattenRowLevelPermissionRuleManifests,
  type RoleManifest,
} from 'twenty-shared/application';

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

  const rule = getObjectRecordsPermissions({
    role: settingsDraftRole,
    objectUniversalIdentifier,
  })?.rowLevelRecordsPermissions?.find(
    ({ universalIdentifier }) =>
      universalIdentifier === rowLevelPermissionRuleId,
  );

  const { predicates, predicateGroups } = useMemo(
    () =>
      flattenRowLevelPermissionRuleManifests({
        rules: isDefined(rule) ? [{ ...rule, objectUniversalIdentifier }] : [],
      }),
    [rule, objectUniversalIdentifier],
  );

  const initialFilters = useMemo(
    () =>
      predicates
        .filter(
          ({ relationFieldUniversalIdentifier }) =>
            !isDefined(relationFieldUniversalIdentifier),
        )
        .map((predicateManifest) => {
          const predicate = getPredicateFromManifest({
            predicateManifest,
            fieldMetadataIdByUniversalIdentifier,
          });

          return convertPredicateToRecordFilter(
            predicate,
            filterableFieldMetadataItems.find(
              ({ id }) => id === predicate.fieldMetadataId,
            ),
          );
        })
        .filter(isDefined),
    [
      predicates,
      fieldMetadataIdByUniversalIdentifier,
      filterableFieldMetadataItems,
    ],
  );

  const initialFilterGroups = useMemo(
    () => predicateGroups.map(convertPredicateGroupManifestToRecordFilterGroup),
    [predicateGroups],
  );

  // The id of a role differs from its universal identifier, so only an empty draft is recognizable
  const isDraftRolePopulated = settingsDraftRole.universalIdentifier !== '';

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
