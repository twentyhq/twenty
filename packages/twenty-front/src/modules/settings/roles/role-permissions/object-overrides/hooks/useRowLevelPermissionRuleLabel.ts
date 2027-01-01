import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { fieldMetadataItemByIdMapSelector } from '@/object-metadata/states/fieldMetadataItemByIdMapSelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useGetRecordFilterDisplayValue } from '@/object-record/record-filter/hooks/useGetRecordFilterDisplayValue';
import { convertPredicateToRecordFilter } from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';
import { getWorkspaceMemberNameById } from '@/settings/roles/role-permissions/object-overrides/utils/getWorkspaceMemberNameById';
import { getRowLevelPermissionRuleLabel } from '@/settings/roles/role-permissions/object-overrides/utils/getRowLevelPermissionRuleLabel';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { fieldMetadataIdByUniversalIdentifierSelector } from '@/object-metadata/states/fieldMetadataIdByUniversalIdentifierSelector';
import { type RulePredicate } from '@/settings/roles/role-permissions/rule-conditions/types/RulePredicate';
import { getPredicateFromManifest } from '@/settings/roles/role-permissions/rule-conditions/utils/getPredicateFromManifest';
import { type RowLevelPermissionRulePredicateManifest } from 'twenty-shared/application';

export const useRowLevelPermissionRuleLabel = (
  objectMetadataItem: EnrichedObjectMetadataItem,
) => {
  const fieldMetadataItemByIdMap = useAtomStateValue(
    fieldMetadataItemByIdMapSelector,
  );

  const fieldMetadataIdByUniversalIdentifier = useAtomStateValue(
    fieldMetadataIdByUniversalIdentifierSelector,
  );

  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );

  const workspaceMemberNameById = getWorkspaceMemberNameById(
    currentWorkspaceMembers,
  );

  const { getRecordFilterDisplayValue } = useGetRecordFilterDisplayValue();

  const getDateValueLabel = (predicate: RulePredicate) =>
    getRecordFilterDisplayValue(
      convertPredicateToRecordFilter(
        predicate,
        objectMetadataItem.fields.find(
          (field) => field.id === predicate.fieldMetadataId,
        ),
      ),
    ).trim();

  const getRuleLabel = (
    predicateManifests: RowLevelPermissionRulePredicateManifest[],
  ) =>
    getRowLevelPermissionRuleLabel({
      predicates: predicateManifests.map((predicateManifest) =>
        getPredicateFromManifest({
          predicateManifest,
          fieldMetadataIdByUniversalIdentifier,
        }),
      ),
      objectMetadataItem,
      fieldMetadataItemByIdMap,
      recordLabelById: workspaceMemberNameById,
      getDateValueLabel,
    });

  return { getRuleLabel };
};
