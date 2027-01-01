import { ObjectFilterDropdownRelationSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownRelationSelect';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { useObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useObjectFilterDropdownFilterValue';
import { type RelationFilterValue } from '@/object-record/record-filter/types/RelationFilterValue';
import {
  arrayOfUuidOrVariableSchema,
  jsonRelationFilterValueSchema,
} from 'twenty-shared/utils';
import { useLingui } from '@lingui/react/macro';

export const EMPTY_ACTOR_FILTER_VALUE: string = JSON.stringify({
  isCurrentWorkspaceMemberSelected: false,
  selectedRecordIds: [],
} satisfies Pick<
  RelationFilterValue,
  'isCurrentWorkspaceMemberSelected' | 'selectedRecordIds'
>);

export const ObjectFilterDropdownActorSelect = () => {
  const { t } = useLingui();
  const { objectFilterDropdownFilterValue } =
    useObjectFilterDropdownFilterValue();

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  const { isCurrentWorkspaceMemberSelected, selectedRecordIds } =
    jsonRelationFilterValueSchema
      .catch({
        isCurrentWorkspaceMemberSelected: false,
        selectedRecordIds: arrayOfUuidOrVariableSchema.parse(
          objectFilterDropdownFilterValue,
        ),
      })
      .parse(objectFilterDropdownFilterValue);

  return (
    <ObjectFilterDropdownRelationSelect
      objectNameSingular={StandardObjectNameSingular.WorkspaceMember}
      targetObjectLabelPlural={t`Workspace members`}
      isCurrentWorkspaceMemberSelected={
        isCurrentWorkspaceMemberSelected ?? false
      }
      selectedRecordIds={selectedRecordIds}
      allowRequestsToTwentyIcons={false}
      getSelectedItemCountLabel={(numberOfSelectedItems) =>
        t`${numberOfSelectedItems} workspace members`
      }
      onChange={applyObjectFilterDropdownFilterValue}
    />
  );
};
