import { RecordDetailRelationSingleRecordPickerDropdown } from '@/object-record/record-field-list/record-detail-section/relation/components/RecordDetailRelationSingleRecordPickerDropdown';
import { type ReactNode, useContext } from 'react';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useRecordFieldsScopeContextOrThrow } from '@/object-record/record-field-list/contexts/RecordFieldsScopeContext';
import { useGetMorphRelationRelatedRecordsWithObjectNameSingular } from '@/object-record/record-field-list/record-detail-section/relation/components/hooks/useGetMorphRelationRelatedRecordsWithObjectNameSingular';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { FieldInputEventContext } from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { assertFieldMetadata } from '@/object-record/record-field/ui/types/guards/assertFieldMetadata';
import { isFieldMorphRelation } from '@/object-record/record-field/ui/types/guards/isFieldMorphRelation';
import { type RecordPickerPickableMorphItem } from '@/object-record/record-picker/types/RecordPickerPickableMorphItem';
import { getRecordFieldCardRelationPickerDropdownId } from '@/object-record/record-show/utils/getRecordFieldCardRelationPickerDropdownId';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

type RecordDetailMorphRelationSectionDropdownManyToOneProps = {
  dropdownTriggerClickableComponent: ReactNode;
};

export const RecordDetailMorphRelationSectionDropdownManyToOne = ({
  dropdownTriggerClickableComponent,
}: RecordDetailMorphRelationSectionDropdownManyToOneProps) => {
  const { scopeInstanceId } = useRecordFieldsScopeContextOrThrow();
  const { recordId, fieldDefinition } = useContext(FieldContext);

  assertFieldMetadata(
    FieldMetadataType.MORPH_RELATION,
    isFieldMorphRelation,
    fieldDefinition,
  );

  const { morphRelations } = fieldDefinition.metadata;
  const { objectMetadataItems } = useObjectMetadataItems();
  const relationObjectMetadataItems = morphRelations
    .map((morphRelation) => morphRelation.targetObjectMetadata)
    .map((relationObjectMetadataItem) =>
      objectMetadataItems.find(
        (objectMetadataItem) =>
          objectMetadataItem.id === relationObjectMetadataItem.id,
      ),
    )
    .filter(isDefined);

  const recordsWithObjectNameSingular =
    useGetMorphRelationRelatedRecordsWithObjectNameSingular({
      recordId,
      morphRelations,
    });

  const dropdownId = getRecordFieldCardRelationPickerDropdownId({
    fieldDefinition,
    recordId,
    instanceId: scopeInstanceId,
  });

  const { onSubmit } = useContext(FieldInputEventContext);

  const handleRelationPickerEntitySelected = (
    selectedMorphItem?: RecordPickerPickableMorphItem,
  ) => {
    if (!isDefined(selectedMorphItem)) {
      onSubmit?.({ newValue: null });
      return;
    }

    onSubmit?.({
      newValue: {
        id: selectedMorphItem.recordId,
        objectMetadataId: selectedMorphItem.objectMetadataId,
      },
    });
  };

  return (
    <RecordDetailRelationSingleRecordPickerDropdown
      dropdownId={dropdownId}
      dropdownTriggerClickableComponent={dropdownTriggerClickableComponent}
      objectNameSingulars={relationObjectMetadataItems.map(
        ({ nameSingular }) => nameSingular,
      )}
      selectedRecordId={recordsWithObjectNameSingular[0]?.value.id}
      onMorphItemSelected={handleRelationPickerEntitySelected}
    />
  );
};
