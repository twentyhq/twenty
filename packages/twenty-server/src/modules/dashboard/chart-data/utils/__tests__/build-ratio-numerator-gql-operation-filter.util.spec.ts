import { FieldMetadataType } from 'twenty-shared/types';

import { buildRatioNumeratorGqlOperationFilter } from 'src/modules/dashboard/chart-data/utils/build-ratio-numerator-gql-operation-filter.util';

describe('buildRatioNumeratorGqlOperationFilter', () => {
  it('matches a boolean field on the parsed option value', () => {
    expect(
      buildRatioNumeratorGqlOperationFilter({
        ratioField: { name: 'isActive', type: FieldMetadataType.BOOLEAN },
        optionValue: 'true',
      }),
    ).toEqual({ isActive: { eq: true } });
  });

  it('matches a multi-select field containing the option', () => {
    expect(
      buildRatioNumeratorGqlOperationFilter({
        ratioField: { name: 'tags', type: FieldMetadataType.MULTI_SELECT },
        optionValue: 'VIP',
      }),
    ).toEqual({ tags: { containsAny: ['VIP'] } });
  });

  it('matches any other field equal to the option', () => {
    expect(
      buildRatioNumeratorGqlOperationFilter({
        ratioField: { name: 'stage', type: FieldMetadataType.SELECT },
        optionValue: 'WON',
      }),
    ).toEqual({ stage: { eq: 'WON' } });
  });
});
