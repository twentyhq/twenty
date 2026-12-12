import { FieldMetadataType } from '@/types/FieldMetadataType';
import { type RecordOutputSchemaV2 } from '../../types/OutputSchema';
import { searchVariableInOutputSchema } from '../search-variable-in-output-schema';

const searchVariableThroughRecordOutputSchema = ({
  stepName,
  recordOutputSchema,
  rawVariableName,
  isFullRecord,
}: {
  stepName: string;
  recordOutputSchema: RecordOutputSchemaV2;
  rawVariableName: string;
  isFullRecord: boolean;
}) =>
  searchVariableInOutputSchema({
    schema: recordOutputSchema,
    stepType: 'CREATE_RECORD',
    stepName,
    rawVariableName,
    isFullRecord,
  });

describe('searchVariableInOutputSchema - record output schema', () => {
  const mockRecordSchema: RecordOutputSchemaV2 = {
    object: {
      objectMetadataId: 'company-metadata-id',
      label: 'Company',
    },
    fields: {
      name: {
        isLeaf: true,
        type: FieldMetadataType.TEXT,
        label: 'Company Name',
        value: 'Acme Corp',
        fieldMetadataId: 'company-name-metadata-id',
        isCompositeSubField: false,
      },
      address: {
        isLeaf: false,
        label: 'Address',
        fieldMetadataId: 'address-metadata-id',
        type: FieldMetadataType.ADDRESS,
        value: {
          street: {
            isLeaf: true,
            type: FieldMetadataType.TEXT,
            label: 'Street',
            value: '123 Main St',
            fieldMetadataId: 'street-metadata-id',
            isCompositeSubField: true,
          },
        },
      },
      owner: {
        isLeaf: false,
        label: 'Owner',
        fieldMetadataId: 'owner-metadata-id',
        type: FieldMetadataType.RELATION,
        value: {
          object: {
            objectMetadataId: 'person-metadata-id',
            label: 'Owner Person',
            isRelationField: true,
          },
          fields: {
            firstName: {
              isLeaf: true,
              type: FieldMetadataType.TEXT,
              label: 'Owner First Name',
              value: 'Jane',
              fieldMetadataId: 'owner-firstName-metadata-id',
              isCompositeSubField: false,
            },
          },
          _outputSchemaType: 'RECORD',
        },
      },
    },
    _outputSchemaType: 'RECORD',
  };

  describe('basic field access', () => {
    it('should find a basic field (leaf)', () => {
      const result = searchVariableThroughRecordOutputSchema({
        stepName: 'Create Company',
        recordOutputSchema: mockRecordSchema,
        rawVariableName: '{{step1.name}}',
        isFullRecord: false,
      });

      expect(result).toEqual({
        variableLabel: 'Company Name',
        variablePathLabel: 'Create Company > Company Name',
        variableType: FieldMetadataType.TEXT,
        fieldMetadataId: 'company-name-metadata-id',
        compositeFieldSubFieldName: undefined,
      });
    });
  });

  describe('node field access', () => {
    it('should find a node field (composite field)', () => {
      const result = searchVariableThroughRecordOutputSchema({
        stepName: 'Create Company',
        recordOutputSchema: mockRecordSchema,
        rawVariableName: '{{step1.address.street}}',
        isFullRecord: false,
      });

      expect(result).toEqual({
        variableLabel: 'Street',
        variablePathLabel: 'Create Company > Address > Street',
        variableType: FieldMetadataType.TEXT,
        fieldMetadataId: 'street-metadata-id',
        compositeFieldSubFieldName: 'street',
      });
    });
  });

  describe('record field access', () => {
    it('should find a record field (nested record)', () => {
      const result = searchVariableThroughRecordOutputSchema({
        stepName: 'Create Company',
        recordOutputSchema: mockRecordSchema,
        rawVariableName: '{{step1.owner.firstName}}',
        isFullRecord: false,
      });

      expect(result).toEqual({
        variableLabel: 'Owner First Name',
        variablePathLabel: 'Create Company > Owner > Owner First Name',
        variableType: FieldMetadataType.TEXT,
        fieldMetadataId: 'owner-firstName-metadata-id',
        compositeFieldSubFieldName: undefined,
      });
    });
  });

  describe('full record mode', () => {
    it('should return record object label when isFullRecord is true', () => {
      const result = searchVariableThroughRecordOutputSchema({
        stepName: 'Create Company',
        recordOutputSchema: mockRecordSchema,
        rawVariableName: '{{step1.id}}',
        isFullRecord: true,
      });

      expect(result).toEqual({
        variableLabel: 'Company',
        variablePathLabel: 'Create Company > Company',
        variableType: undefined,
        fieldMetadataId: undefined,
        compositeFieldSubFieldName: undefined,
        objectMetadataId: 'company-metadata-id',
      });
    });

    it('should return nested record object label when isFullRecord is true', () => {
      const result = searchVariableThroughRecordOutputSchema({
        stepName: 'Create Company',
        recordOutputSchema: mockRecordSchema,
        rawVariableName: '{{step1.owner.id}}',
        isFullRecord: true,
      });

      expect(result).toEqual({
        variableLabel: 'Owner Person',
        variablePathLabel: 'Create Company > Owner > Owner Person',
        variableType: undefined,
        fieldMetadataId: undefined,
        compositeFieldSubFieldName: undefined,
        objectMetadataId: 'person-metadata-id',
      });
    });
  });

  describe('PICK_RECORD routing', () => {
    it('routes a Pick Record output variable through the record schema', () => {
      const result = searchVariableInOutputSchema({
        schema: mockRecordSchema,
        stepType: 'PICK_RECORD',
        stepName: 'Pick Company',
        rawVariableName: '{{step1.name}}',
        isFullRecord: false,
      });

      expect(result).toEqual({
        variableLabel: 'Company Name',
        variablePathLabel: 'Pick Company > Company Name',
        variableType: FieldMetadataType.TEXT,
        fieldMetadataId: 'company-name-metadata-id',
        compositeFieldSubFieldName: undefined,
      });
    });
  });

  describe('error handling', () => {
    it('should handle undefined recordOutputSchema', () => {
      const result = searchVariableThroughRecordOutputSchema({
        stepName: 'Test Step',
        recordOutputSchema: undefined as any,
        rawVariableName: '{{step1.field}}',
        isFullRecord: false,
      });

      expect(result).toEqual({
        variableLabel: undefined,
        variablePathLabel: undefined,
      });
    });

    it('should handle non-existent field', () => {
      const result = searchVariableThroughRecordOutputSchema({
        stepName: 'Create Company',
        recordOutputSchema: mockRecordSchema,
        rawVariableName: '{{step1.nonExistentField}}',
        isFullRecord: false,
      });

      expect(result).toEqual({
        variableLabel: undefined,
        variablePathLabel: undefined,
        variableType: undefined,
      });
    });

    it('should handle broken nested path', () => {
      const result = searchVariableThroughRecordOutputSchema({
        stepName: 'Create Company',
        recordOutputSchema: mockRecordSchema,
        rawVariableName: '{{step1.address.nonExistent}}',
        isFullRecord: false,
      });

      expect(result).toEqual({
        variableLabel: undefined,
        variablePathLabel: undefined,
        variableType: undefined,
      });
    });
  });
});
