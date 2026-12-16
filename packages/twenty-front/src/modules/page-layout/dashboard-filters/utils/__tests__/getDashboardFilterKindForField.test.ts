import { getDashboardFilterKindForField } from '@/page-layout/dashboard-filters/utils/getDashboardFilterKindForField';
import { type FieldMetadataItemRelation } from '@/object-metadata/types/FieldMetadataItemRelation';
import { FieldMetadataType } from 'twenty-shared/types';
import {
  PageLayoutFilterType,
  RelationType,
} from '~/generated-metadata/graphql';

const buildRelation = (type: RelationType): FieldMetadataItemRelation => ({
  type,
  sourceFieldMetadata: { id: 'owner-field', name: 'owner' },
  targetFieldMetadata: {
    id: 'ownedOpportunities-field',
    name: 'ownedOpportunities',
  },
  sourceObjectMetadata: {
    id: 'opportunity-object-id',
    nameSingular: 'opportunity',
    namePlural: 'opportunities',
  },
  targetObjectMetadata: {
    id: 'workspace-member-object-id',
    nameSingular: 'workspaceMember',
    namePlural: 'workspaceMembers',
  },
});

describe('getDashboardFilterKindForField', () => {
  it.each([
    [FieldMetadataType.DATE, PageLayoutFilterType.DATE],
    [FieldMetadataType.DATE_TIME, PageLayoutFilterType.DATE],
    [FieldMetadataType.SELECT, PageLayoutFilterType.SELECT],
    [FieldMetadataType.MULTI_SELECT, PageLayoutFilterType.SELECT],
    [FieldMetadataType.NUMBER, PageLayoutFilterType.NUMBER],
    [FieldMetadataType.CURRENCY, PageLayoutFilterType.NUMBER],
    [FieldMetadataType.RATING, PageLayoutFilterType.NUMBER],
    [FieldMetadataType.TEXT, PageLayoutFilterType.TEXT],
    [FieldMetadataType.EMAILS, PageLayoutFilterType.TEXT],
    [FieldMetadataType.PHONES, PageLayoutFilterType.TEXT],
    [FieldMetadataType.LINKS, PageLayoutFilterType.TEXT],
    [FieldMetadataType.FULL_NAME, PageLayoutFilterType.TEXT],
    [FieldMetadataType.BOOLEAN, PageLayoutFilterType.BOOLEAN],
  ])('should map a %s field to a %s filter', (fieldType, filterType) => {
    expect(getDashboardFilterKindForField({ type: fieldType })).toEqual({
      type: filterType,
      targetObjectMetadataId: null,
    });
  });

  it('should map a many-to-one relation field to a relation filter on its target object', () => {
    expect(
      getDashboardFilterKindForField({
        type: FieldMetadataType.RELATION,
        relation: buildRelation(RelationType.MANY_TO_ONE),
      }),
    ).toEqual({
      type: PageLayoutFilterType.RELATION,
      targetObjectMetadataId: 'workspace-member-object-id',
    });
  });

  it('should not map a one-to-many relation or an unsupported field', () => {
    expect(
      getDashboardFilterKindForField({
        type: FieldMetadataType.RELATION,
        relation: buildRelation(RelationType.ONE_TO_MANY),
      }),
    ).toBeUndefined();
    expect(
      getDashboardFilterKindForField({ type: FieldMetadataType.RAW_JSON }),
    ).toBeUndefined();
  });
});
