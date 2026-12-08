import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useGetRecordFilterDisplayValue } from '@/object-record/record-filter/hooks/useGetRecordFilterDisplayValue';
import { convertPredicateToRecordFilter } from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';
import { getWorkspaceMemberNameById } from '@/settings/roles/role-permissions/object-overrides/utils/getWorkspaceMemberNameById';
import { getRowLevelPermissionRuleLabel } from '@/settings/roles/role-permissions/object-overrides/utils/getRowLevelPermissionRuleLabel';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type RowLevelPermissionPredicate } from '~/generated-metadata/graphql';

export const useRowLevelPermissionRuleLabel = (
  objectMetadataItem: EnrichedObjectMetadataItem,
) => {
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );

  const workspaceMemberNameById = getWorkspaceMemberNameById(
    currentWorkspaceMembers,
  );

  const { getRecordFilterDisplayValue } = useGetRecordFilterDisplayValue();

  const getDateValueLabel = (predicate: RowLevelPermissionPredicate) =>
    getRecordFilterDisplayValue(
      convertPredicateToRecordFilter(
        predicate,
        objectMetadataItem.fields.find(
          (field) => field.id === predicate.fieldMetadataId,
        ),
      ),
    ).trim();

  const getRuleLabel = (predicates: RowLevelPermissionPredicate[]) =>
    getRowLevelPermissionRuleLabel({
      predicates,
      objectMetadataItem,
      fieldMetadataItems: objectMetadataItems.flatMap(
        (objectMetadataItem) => objectMetadataItem.fields,
      ),
      recordLabelById: workspaceMemberNameById,
      getDateValueLabel,
    });

  return { getRuleLabel };
};
