import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { formatFieldMetadataItemAsFieldDefinition } from '@/object-metadata/utils/formatFieldMetadataItemAsFieldDefinition';
import { useIsRecordFieldReadOnly } from '@/object-record/read-only/hooks/useIsRecordFieldReadOnly';
import {
  FieldContext,
  type GenericFieldContextType,
} from '@/object-record/record-field/ui/contexts/FieldContext';
import {
  FieldInputEventContext,
  type FieldInputEvent,
} from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { usePersistField } from '@/object-record/record-field/ui/hooks/usePersistField';
import { AvatarFieldInputInline } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputInline';

type SidePanelChangeRecordAvatarInputProps = {
  instanceId: string;
  objectMetadataItem: EnrichedObjectMetadataItem;
  recordId: string;
  avatarFieldMetadataItem: FieldMetadataItem;
};

export const SidePanelChangeRecordAvatarInput = ({
  instanceId,
  objectMetadataItem,
  recordId,
  avatarFieldMetadataItem,
}: SidePanelChangeRecordAvatarInputProps) => {
  const persistField = usePersistField({
    objectMetadataItemId: objectMetadataItem.id,
  });

  const isAvatarFieldReadOnly = useIsRecordFieldReadOnly({
    recordId,
    objectMetadataId: objectMetadataItem.id,
    fieldMetadataId: avatarFieldMetadataItem.id,
  });

  const avatarFieldContextValue: GenericFieldContextType = {
    recordId,
    isLabelIdentifier: false,
    isRecordFieldReadOnly: isAvatarFieldReadOnly,
    fieldDefinition: formatFieldMetadataItemAsFieldDefinition({
      field: avatarFieldMetadataItem,
      objectMetadataItem,
    }),
  };

  const handleSubmit: FieldInputEvent = ({ newValue }) => {
    persistField({
      recordId,
      fieldDefinition: avatarFieldContextValue.fieldDefinition,
      valueToPersist: newValue,
    });
  };

  if (isAvatarFieldReadOnly) {
    return null;
  }

  return (
    <FieldContext.Provider value={avatarFieldContextValue}>
      <FieldInputEventContext.Provider value={{ onSubmit: handleSubmit }}>
        <AvatarFieldInputInline instanceId={instanceId} />
      </FieldInputEventContext.Provider>
    </FieldContext.Provider>
  );
};
