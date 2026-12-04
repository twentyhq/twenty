/* @license Enterprise */

import { useLingui } from '@lingui/react/macro';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { useIcons } from 'twenty-ui/icon/provider';

import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getMorphRelationTargets } from '@/object-metadata/utils/getMorphRelationTargets';
import { useAdvancedFilterFieldSelectDropdown } from '@/object-record/advanced-filter/hooks/useAdvancedFilterFieldSelectDropdown';
import { useApplyRuleConditionMorphRelationTarget } from '@/settings/roles/role-permissions/rule-conditions/hooks/useApplyRuleConditionMorphRelationTarget';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type SettingsRoleRuleConditionFieldSelectMorphRelationMenuProps = {
  recordFilterId: string;
  fieldMetadataItem: FieldMetadataItem;
};

export const SettingsRoleRuleConditionFieldSelectMorphRelationMenu = ({
  recordFilterId,
  fieldMetadataItem,
}: SettingsRoleRuleConditionFieldSelectMorphRelationMenuProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  const { closeAdvancedFilterFieldSelectDropdown } =
    useAdvancedFilterFieldSelectDropdown(recordFilterId);

  const { applyRuleConditionMorphRelationTarget } =
    useApplyRuleConditionMorphRelationTarget();

  const morphRelationTargets = getMorphRelationTargets({
    morphFieldMetadataItem: fieldMetadataItem,
    objectMetadataItems,
  });

  return (
    <>
      <Dropdown.Back aria-label={t`${fieldMetadataItem.label}, back to fields`}>
        {fieldMetadataItem.label}
      </Dropdown.Back>
      <Dropdown.Section>
        {morphRelationTargets.map((morphRelationTarget) => (
          <Dropdown.ActionItem
            key={morphRelationTarget.fieldMetadataId}
            startIcon={
              <SelectOptionIcon
                Icon={
                  isDefined(morphRelationTarget.icon)
                    ? getIcon(morphRelationTarget.icon)
                    : undefined
                }
              />
            }
            onClick={() => {
              applyRuleConditionMorphRelationTarget({
                recordFilterId,
                morphRelationTargetFieldMetadataId:
                  morphRelationTarget.fieldMetadataId,
                label: fieldMetadataItem.label,
              });
              closeAdvancedFilterFieldSelectDropdown();
            }}
          >
            {morphRelationTarget.label}
          </Dropdown.ActionItem>
        ))}
        {!isNonEmptyArray(morphRelationTargets) && (
          <Dropdown.Empty>{t`No targets available`}</Dropdown.Empty>
        )}
      </Dropdown.Section>
    </>
  );
};
