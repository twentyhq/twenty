/* @license Enterprise */

import { useLingui } from '@lingui/react/macro';
import {
  getFilterTypeFromFieldType,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { Dropdown, useDropdownPage } from 'twenty-ui/components/navigation';
import { useIcons } from 'twenty-ui/icon/provider';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';

import {
  StandardObjectNameSingular,
  FieldMetadataType,
} from 'twenty-shared/types';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useAdvancedFilterFieldSelectDropdown } from '@/object-record/advanced-filter/hooks/useAdvancedFilterFieldSelectDropdown';
import { useApplyAdvancedFilterSourceField } from '@/object-record/advanced-filter/hooks/useApplyAdvancedFilterSourceField';
import { usePushFocusForLeafFieldValuePicker } from '@/object-record/advanced-filter/hooks/usePushFocusForLeafFieldValuePicker';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { isCompositeFilterableFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFilterableFieldType';
import { RULE_CONDITION_FIELD_TYPES } from '@/settings/roles/role-permissions/rule-conditions/constants/RuleConditionFieldTypes';
import { useRuleConditionFieldMetadataItems } from '@/settings/roles/role-permissions/rule-conditions/hooks/useRuleConditionFieldMetadataItems';
import { getComparableWorkspaceMemberRelationFields } from '@/settings/roles/role-permissions/rule-conditions/utils/getComparableWorkspaceMemberRelationFields';
import { useContext } from 'react';

type SettingsRoleRuleConditionFieldSelectFieldMenuProps = {
  recordFilterId: string;
  searchInput: string;
  onSearchInputChange: (searchInput: string) => void;
  onSubPageFieldMetadataItemSelect: (
    fieldMetadataItem: FieldMetadataItem,
  ) => void;
};

export const SettingsRoleRuleConditionFieldSelectFieldMenu = ({
  recordFilterId,
  searchInput,
  onSearchInputChange,
  onSubPageFieldMetadataItemSelect,
}: SettingsRoleRuleConditionFieldSelectFieldMenuProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const { goToPage } = useDropdownPage();

  const { closeAdvancedFilterFieldSelectDropdown } =
    useAdvancedFilterFieldSelectDropdown(recordFilterId);

  const { objectMetadataItem } = useContext(AdvancedFilterContext);

  const { ruleConditionFieldMetadataItems } =
    useRuleConditionFieldMetadataItems(objectMetadataItem);

  const { objectMetadataItem: workspaceMemberObjectMetadataItem } =
    useObjectMetadataItem({
      objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    });

  const isPredicateFieldMetadataItem = (
    fieldMetadataItem: FieldMetadataItem,
  ) => {
    if (
      RULE_CONDITION_FIELD_TYPES.includes(fieldMetadataItem.type) ||
      fieldMetadataItem.type === FieldMetadataType.MORPH_RELATION
    ) {
      return true;
    }

    if (fieldMetadataItem.type !== FieldMetadataType.RELATION) {
      return false;
    }

    if (
      fieldMetadataItem.relation?.targetObjectMetadata.nameSingular ===
      StandardObjectNameSingular.WorkspaceMember
    ) {
      return true;
    }

    return isNonEmptyArray(
      getComparableWorkspaceMemberRelationFields({
        workspaceMemberFieldMetadataItems:
          workspaceMemberObjectMetadataItem?.fields ?? [],
        targetObjectMetadataId:
          fieldMetadataItem.relation?.targetObjectMetadata.id,
      }),
    );
  };

  const filteredFieldMetadataItems = ruleConditionFieldMetadataItems
    .filter(
      (fieldMetadataItem) =>
        fieldMetadataItem.label
          .toLocaleLowerCase()
          .includes(searchInput.toLocaleLowerCase()) &&
        isPredicateFieldMetadataItem(fieldMetadataItem),
    )
    .sort((a, b) => a.label.localeCompare(b.label));

  const { applyAdvancedFilterSourceField } =
    useApplyAdvancedFilterSourceField();

  const { pushFocusForLeafFieldValuePicker } =
    usePushFocusForLeafFieldValuePicker();

  const hasFieldSubmenu = (fieldMetadataItem: FieldMetadataItem) =>
    fieldMetadataItem.type === FieldMetadataType.MORPH_RELATION ||
    isCompositeFilterableFieldType(
      getFilterTypeFromFieldType(fieldMetadataItem.type),
    );

  const handleFieldSelect = (selectedFieldMetadataItem: FieldMetadataItem) => {
    if (selectedFieldMetadataItem.type === FieldMetadataType.MORPH_RELATION) {
      onSubPageFieldMetadataItemSelect(selectedFieldMetadataItem);
      goToPage('morph-relation');
      return;
    }

    const filterType = getFilterTypeFromFieldType(
      selectedFieldMetadataItem.type,
    );

    if (isCompositeFilterableFieldType(filterType)) {
      onSubPageFieldMetadataItemSelect(selectedFieldMetadataItem);
      goToPage('composite');
      return;
    }

    applyAdvancedFilterSourceField({
      sourceFieldMetadataItem: selectedFieldMetadataItem,
      recordFilterId,
    });

    pushFocusForLeafFieldValuePicker(selectedFieldMetadataItem);

    closeAdvancedFilterFieldSelectDropdown();
  };

  return (
    <>
      <Dropdown.Search
        value={searchInput}
        onValueChange={onSearchInputChange}
        placeholder={t`Search fields`}
        aria-label={t`Search fields`}
      />
      <Dropdown.Separator />
      <Dropdown.Section label={t`Fields`}>
        {filteredFieldMetadataItems.map((fieldMetadataItem) => (
          <Dropdown.OptionItem
            key={fieldMetadataItem.id}
            closeOnSelect={false}
            hasSubmenu={hasFieldSubmenu(fieldMetadataItem)}
            startIcon={
              <SelectOptionIcon Icon={getIcon(fieldMetadataItem.icon)} />
            }
            onSelect={() => handleFieldSelect(fieldMetadataItem)}
          >
            {fieldMetadataItem.label}
          </Dropdown.OptionItem>
        ))}
        {!isNonEmptyArray(filteredFieldMetadataItems) && (
          <Dropdown.Empty>{t`No compatible fields`}</Dropdown.Empty>
        )}
      </Dropdown.Section>
    </>
  );
};
