import { renderHook } from '@testing-library/react';
import { print } from 'graphql';

import { EMPTY_QUERY } from '@/object-record/constants/EmptyQuery';
import { generateDepthRecordGqlFieldsFromObject } from '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromObject';
import { PERSON_FRAGMENT_WITH_DEPTH_ZERO_RELATIONS } from '@/object-record/hooks/__mocks__/personFragments';
import { useFindOneRecordQuery } from '@/object-record/hooks/useFindOneRecordQuery';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

jest.mock(
  '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromObject',
);

const expectedQueryTemplate = `
query FindOnePerson($objectRecordId: UUID!) {
  person(filter: { id: { eq: $objectRecordId } }) {
      ${PERSON_FRAGMENT_WITH_DEPTH_ZERO_RELATIONS}
  }
}
`.replace(/\s/g, '');

const Wrapper = getJestMetadataAndApolloMocksWrapper({
  apolloMocks: [],
});

describe('useFindOneRecordQuery', () => {
  it('skips query generation until the read is enabled and uses the supplied fields', () => {
    const { result, rerender } = renderHook(
      ({ skip }) =>
        useFindOneRecordQuery({
          objectNameSingular: 'person',
          defaultDepth: 1,
          skip,
          recordGqlFields: skip ? undefined : { id: true },
        }),
      { initialProps: { skip: true }, wrapper: Wrapper },
    );

    expect(result.current.findOneRecordQuery).toBe(EMPTY_QUERY);

    rerender({ skip: false });

    expect(
      print(result.current.findOneRecordQuery).replace(/\s/g, ''),
    ).toContain('{__typenameid}');
    expect(generateDepthRecordGqlFieldsFromObject).not.toHaveBeenCalled();
  });

  it('should return a valid findOneRecordQuery', () => {
    const objectNameSingular = 'person';

    const { result } = renderHook(
      () =>
        useFindOneRecordQuery({
          objectNameSingular,
        }),
      {
        wrapper: Wrapper,
      },
    );

    const { findOneRecordQuery } = result.current;

    expect(findOneRecordQuery).toBeDefined();

    const printedReceivedQuery = print(findOneRecordQuery).replace(/\s/g, '');

    expect(printedReceivedQuery).toEqual(expectedQueryTemplate);
  });
});
