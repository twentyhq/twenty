import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { getRecordExportFieldSelections } from '@/utils/csv/getRecordExportFieldSelections';

describe('getRecordExportFieldSelections', () => {
  it('selects a scalar field on its own', () => {
    expect(
      getRecordExportFieldSelections({
        name: 'employees',
        type: FieldMetadataType.NUMBER,
      }),
    ).toEqual([{ fieldName: 'employees', selections: [] }]);
  });

  it('selects every sub-field of a composite field', () => {
    expect(
      getRecordExportFieldSelections({
        name: 'domainName',
        type: FieldMetadataType.LINKS,
      }),
    ).toEqual([
      {
        fieldName: 'domainName',
        selections: [
          { fieldName: 'primaryLinkLabel', selections: [] },
          { fieldName: 'primaryLinkUrl', selections: [] },
          { fieldName: 'secondaryLinks', selections: [] },
        ],
      },
    ]);
  });

  it('selects the join column of a many-to-one relation and skips one-to-many', () => {
    expect(
      getRecordExportFieldSelections({
        name: 'company',
        type: FieldMetadataType.RELATION,
        relation: { type: RelationType.MANY_TO_ONE },
      }),
    ).toEqual([{ fieldName: 'companyId', selections: [] }]);
    expect(
      getRecordExportFieldSelections({
        name: 'people',
        type: FieldMetadataType.RELATION,
        relation: { type: RelationType.ONE_TO_MANY },
      }),
    ).toEqual([]);
  });

  it('selects one join column per many-to-one morph target, named after the target field', () => {
    expect(
      getRecordExportFieldSelections({
        // Renamed from recipient, which its targets keep
        name: 'contact',
        type: FieldMetadataType.MORPH_RELATION,
        morphRelations: [
          {
            type: RelationType.MANY_TO_ONE,
            sourceFieldMetadata: { name: 'recipient' },
            targetObjectMetadata: {
              nameSingular: 'person',
              namePlural: 'people',
            },
          },
          {
            type: RelationType.MANY_TO_ONE,
            sourceFieldMetadata: { name: 'recipient' },
            targetObjectMetadata: {
              nameSingular: 'company',
              namePlural: 'companies',
            },
          },
          {
            type: RelationType.ONE_TO_MANY,
            sourceFieldMetadata: { name: 'recipient' },
            targetObjectMetadata: { nameSingular: 'note', namePlural: 'notes' },
          },
        ],
      }),
    ).toEqual([
      { fieldName: 'recipientPersonId', selections: [] },
      { fieldName: 'recipientCompanyId', selections: [] },
    ]);
  });
});
