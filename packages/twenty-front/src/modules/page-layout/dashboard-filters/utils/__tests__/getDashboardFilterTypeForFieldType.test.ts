import { getDashboardFilterTypeForFieldType } from '@/page-layout/dashboard-filters/utils/getDashboardFilterTypeForFieldType';
import { FieldMetadataType } from 'twenty-shared/types';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';

describe('getDashboardFilterTypeForFieldType', () => {
  it.each([
    [FieldMetadataType.DATE, PageLayoutFilterType.DATE],
    [FieldMetadataType.DATE_TIME, PageLayoutFilterType.DATE],
    [FieldMetadataType.SELECT, PageLayoutFilterType.SELECT],
    [FieldMetadataType.MULTI_SELECT, PageLayoutFilterType.SELECT],
    [FieldMetadataType.RELATION, undefined],
    [FieldMetadataType.TEXT, undefined],
  ])('maps a %s field to %s', (fieldType, filterType) => {
    expect(getDashboardFilterTypeForFieldType(fieldType)).toBe(filterType);
  });
});
