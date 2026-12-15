import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isManyToOneRelationField } from '@/object-metadata/utils/isManyToOneRelationField';
import { useApplyAdvancedFilterRelationTargetField } from '@/object-record/advanced-filter/hooks/useApplyAdvancedFilterRelationTargetField';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { useApplyAdvancedFilterSourceField } from '@/object-record/advanced-filter/hooks/useApplyAdvancedFilterSourceField';
import { usePushFocusForLeafFieldValuePicker } from '@/object-record/advanced-filter/hooks/usePushFocusForLeafFieldValuePicker';
import { useFilterableFieldMetadataItems } from '@/object-record/record-filter/hooks/useFilterableFieldMetadataItems';
import { objectMetadataItemsByIdMapSelector } from '@/object-metadata/states/objectMetadataItemsByIdMapSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconUserCircle } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';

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
  const { shouldOfferRecordEntryForEveryRelation } = useContext(
    AdvancedFilterContext,
  );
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

  const isWorkspaceMemberTarget =
    sourceFieldMetadataItem.relation.targetObjectMetadata.nameSingular ===
    StandardObjectNameSingular.WorkspaceMember;

  const recordEntryObjectMetadataItem =
    isWorkspaceMemberTarget || shouldOfferRecordEntryForEveryRelation
      ? objectMetadataItemsByIdMap.get(
          sourceFieldMetadataItem.relation.targetObjectMetadata.id,
        )
      : undefined;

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
        {isDefined(recordEntryObjectMetadataItem) && (
          <>
            <Dropdown.ActionItem
              onClick={handleSelectRelationRecord}
              startIcon={
                isWorkspaceMemberTarget ? (
                  <IconUserCircle />
                ) : (
                  <SelectOptionIcon
                    Icon={getIcon(recordEntryObjectMetadataItem.icon)}
                  />
                )
              }
            >
              {recordEntryObjectMetadataItem.labelSingular}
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
