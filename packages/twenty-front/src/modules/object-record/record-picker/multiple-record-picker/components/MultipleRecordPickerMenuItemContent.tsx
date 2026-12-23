import { Dropdown } from 'twenty-ui/components/navigation';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getAvatarShape } from '@/object-metadata/utils/getAvatarShape';
import { MultipleRecordPickerComponentInstanceContext } from '@/object-record/record-picker/multiple-record-picker/states/contexts/MultipleRecordPickerComponentInstanceContext';
import { multipleRecordPickerSearchableObjectMetadataItemsComponentState } from '@/object-record/record-picker/multiple-record-picker/states/multipleRecordPickerSearchableObjectMetadataItemsComponentState';
import { multipleRecordPickerIsSelectedComponentFamilySelector } from '@/object-record/record-picker/multiple-record-picker/states/selectors/multipleRecordPickerIsSelectedComponentFamilySelector';
import { type RecordPickerPickableMorphItem } from '@/object-record/record-picker/types/RecordPickerPickableMorphItem';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { capitalize } from 'twenty-shared/utils';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { getRecordSummaryAvatarGlyph } from '@/object-record/utils/getRecordSummaryAvatarGlyph';
import { type SearchRecord } from '~/generated/graphql';
import { useLingui } from '@lingui/react/macro';

type MultipleRecordPickerMenuItemContentProps = {
  searchRecord: SearchRecord;
  objectMetadataItem: EnrichedObjectMetadataItem;
  onChange: (morphItem: RecordPickerPickableMorphItem) => void;
};

export const MultipleRecordPickerMenuItemContent = ({
  searchRecord,
  objectMetadataItem,
  onChange,
}: MultipleRecordPickerMenuItemContentProps) => {
  const { t } = useLingui();
  const componentInstanceId = useAvailableComponentInstanceIdOrThrow(
    MultipleRecordPickerComponentInstanceContext,
  );

  const isRecordSelectedWithObjectItem = useAtomComponentFamilySelectorValue(
    multipleRecordPickerIsSelectedComponentFamilySelector,
    searchRecord.recordId,
    componentInstanceId,
  );

  const handleSelectChange = (isSelected: boolean) => {
    onChange({
      recordId: searchRecord.recordId,
      objectMetadataId: objectMetadataItem.id,
      isSelected,
      isMatchingSearchFilter: true,
    });
  };

  const labelSingular = objectMetadataItem.labelSingular;
  const displayText =
    searchRecord.label?.trim() || t`Untitled ${labelSingular}`;

  const multipleRecordPickerSearchableObjectMetadataItems =
    useAtomComponentStateValue(
      multipleRecordPickerSearchableObjectMetadataItemsComponentState,
      componentInstanceId,
    );

  const showObjectName =
    multipleRecordPickerSearchableObjectMetadataItems.length > 1;

  return (
    <Dropdown.OptionItem
      value={searchRecord.recordId}
      description={
        showObjectName
          ? capitalize(objectMetadataItem.labelSingular)
          : undefined
      }
      onSelect={() => handleSelectChange(!isRecordSelectedWithObjectItem)}
      startIcon={
        <RecordAvatar
          recordChipData={{
            recordId: searchRecord.recordId,
            name: displayText,
            avatarShape: getAvatarShape(objectMetadataItem),
            avatarUrl: searchRecord.imageUrl ?? '',
            avatarGlyph: getRecordSummaryAvatarGlyph(searchRecord.avatarGlyph),
          }}
          size="md"
        />
      }
    >
      {displayText}
    </Dropdown.OptionItem>
  );
};
