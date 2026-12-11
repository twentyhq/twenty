import { objectMetadataItemsByIdMapSelector } from '@/object-metadata/states/objectMetadataItemsByIdMapSelector';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isManyToOneRelationField } from '@/object-metadata/utils/isManyToOneRelationField';
import { useApplyAdvancedFilterRelationTargetField } from '@/object-record/advanced-filter/hooks/useApplyAdvancedFilterRelationTargetField';
import { useApplyAdvancedFilterSourceField } from '@/object-record/advanced-filter/hooks/useApplyAdvancedFilterSourceField';
import { usePushFocusForLeafFieldValuePicker } from '@/object-record/advanced-filter/hooks/usePushFocusForLeafFieldValuePicker';
import { useFilterableFieldMetadataItems } from '@/object-record/record-filter/hooks/useFilterableFieldMetadataItems';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { useIcons } from 'twenty-ui/icon/provider';
import { useLingui } from '@lingui/react/macro';

type AdvancedFilterRelationTargetFieldSelectMenuProps = {
  recordFilterId: string;
  sourceFieldMetadataItem: FieldMetadataItem;
};

export const AdvancedFilterRelationTargetFieldSelectMenu = ({
  recordFilterId,
  sourceFieldMetadataItem,
}: AdvancedFilterRelationTargetFieldSelectMenuProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const { applyAdvancedFilterRelationTargetField } =
    useApplyAdvancedFilterRelationTargetField();
  const { applyAdvancedFilterSourceField } =
    useApplyAdvancedFilterSourceField();
  const { pushFocusForLeafFieldValuePicker } =
    usePushFocusForLeafFieldValuePicker();
  const objectMetadataItemsByIdMap = useAtomStateValue(
    objectMetadataItemsByIdMapSelector,
  );
  const targetObjectMetadataId = isManyToOneRelationField(
    sourceFieldMetadataItem,
  )
    ? sourceFieldMetadataItem.relation.targetObjectMetadata.id
    : null;
  const { filterableFieldMetadataItems: relationTargetFields } =
    useFilterableFieldMetadataItems(targetObjectMetadataId ?? '');

  if (!isManyToOneRelationField(sourceFieldMetadataItem)) {
    return null;
  }

  const targetObjectMetadataItem = objectMetadataItemsByIdMap.get(
    sourceFieldMetadataItem.relation.targetObjectMetadata.id,
  );

  const handleSelectTargetField = (
    relationTargetFieldMetadataItem: FieldMetadataItem,
  ) => {
    applyAdvancedFilterRelationTargetField({
      sourceFieldMetadataItem,
      relationTargetFieldMetadataItem,
      recordFilterId,
    });
    pushFocusForLeafFieldValuePicker(relationTargetFieldMetadataItem);
  };

  const handleSelectRelationRecord = () => {
    applyAdvancedFilterSourceField({
      sourceFieldMetadataItem,
      recordFilterId,
    });
  };

  return (
    <>
      <Dropdown.Back
        aria-label={t`${sourceFieldMetadataItem.label}, back to fields`}
      >
        {sourceFieldMetadataItem.label}
      </Dropdown.Back>
      <Dropdown.Section>
        {isDefined(targetObjectMetadataItem) && (
          <>
            <Dropdown.ActionItem
              onClick={handleSelectRelationRecord}
              startIcon={
                <SelectOptionIcon
                  Icon={getIcon(targetObjectMetadataItem.icon)}
                />
              }
            >
              {targetObjectMetadataItem.labelSingular}
            </Dropdown.ActionItem>
            <Dropdown.Separator />
          </>
        )}
        {relationTargetFields.map((targetField) => (
          <Dropdown.ActionItem
            key={targetField.id}
            onClick={() => handleSelectTargetField(targetField)}
            startIcon={<SelectOptionIcon Icon={getIcon(targetField.icon)} />}
          >
            {targetField.label}
          </Dropdown.ActionItem>
        ))}
      </Dropdown.Section>
    </>
  );
};
