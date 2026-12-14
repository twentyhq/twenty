import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { getRecordActionFormFieldValue } from '@/workflow/workflow-steps/workflow-actions/utils/getRecordActionFormFieldValue';
import { FieldMetadataType, RelationType } from '~/generated-metadata/graphql';

const relationToOneFieldDefinition: FieldDefinition<FieldMetadata> = {
  fieldMetadataId: 'company-field-metadata-id',
  label: 'Company',
  type: FieldMetadataType.RELATION,
  iconName: 'IconBuildingSkyscraper',
  metadata: {
    fieldName: 'company',
    relationType: RelationType.MANY_TO_ONE,
    objectMetadataNameSingular: 'person',
    relationObjectMetadataNameSingular: 'company',
    relationObjectMetadataNamePlural: 'companies',
  },
};

const morphRelationFieldDefinition: FieldDefinition<FieldMetadata> = {
  fieldMetadataId: 'target-field-metadata-id',
  label: 'Target',
  type: FieldMetadataType.MORPH_RELATION,
  iconName: 'IconLink',
  metadata: {
    fieldName: 'target',
    objectMetadataNameSingular: 'noteTarget',
    relationType: RelationType.MANY_TO_ONE,
    morphRelations: [],
  },
};

describe('getRecordActionFormFieldValue', () => {
  it('should return the record id of a to-one relation', () => {
    expect(
      getRecordActionFormFieldValue({
        formData: { company: { id: 'company-id' } },
        fieldDefinition: relationToOneFieldDefinition,
      }),
    ).toBe('company-id');
  });

  it('should return other values as stored', () => {
    const morphValue = {
      targetObjectMetadataId: 'person-object-metadata-id',
      id: '{{trigger.object.id}}',
    };

    expect(
      getRecordActionFormFieldValue({
        formData: { target: morphValue },
        fieldDefinition: morphRelationFieldDefinition,
      }),
    ).toEqual(morphValue);
  });

  it('should return undefined for a field without value', () => {
    expect(
      getRecordActionFormFieldValue({
        formData: {},
        fieldDefinition: relationToOneFieldDefinition,
      }),
    ).toBeUndefined();
  });
});
