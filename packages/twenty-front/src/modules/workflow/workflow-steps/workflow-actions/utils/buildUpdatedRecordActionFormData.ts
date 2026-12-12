import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldRelationManyToOne } from '@/object-record/record-field/ui/types/guards/isFieldRelationManyToOne';
import { isDefined } from 'twenty-shared/utils';
import { type JsonValue } from 'type-fest';

export type RelationManyToOneField = {
  id: string;
};

export type RecordActionFieldValues = Record<
  string,
  RelationManyToOneField | JsonValue
>;

export type RecordActionFormData = RecordActionFieldValues & {
  objectName: string;
};

export const buildUpdatedRecordActionFormData = <
  TFormData extends RecordActionFieldValues,
>({
  formData,
  fieldName,
  fieldDefinition,
  updatedValue,
}: {
  formData: TFormData;
  fieldName: string;
  fieldDefinition: FieldDefinition<FieldMetadata>;
  updatedValue: JsonValue;
}): TFormData => {
  const isRelationManyToOne = isFieldRelationManyToOne(fieldDefinition);

  if (isRelationManyToOne && !isDefined(updatedValue)) {
    const updatedFormData: TFormData = { ...formData };

    delete updatedFormData[fieldName];

    return updatedFormData;
  }

  return {
    ...formData,
    [fieldName]: isRelationManyToOne ? { id: updatedValue } : updatedValue,
  };
};
