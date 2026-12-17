import { renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { useFiltersFromQueryParams } from '@/views/hooks/internal/useFiltersFromQueryParams';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const companyField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: getMockObjectMetadataItemOrThrow('opportunity'),
  fieldName: 'company',
});
const accountOwnerField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: getMockObjectMetadataItemOrThrow('company'),
  fieldName: 'accountOwner',
});

const MetadataWrapper = getJestMetadataAndApolloMocksWrapper({});

const renderFiltersFromUrl = (search: string) =>
  renderHook(() => useFiltersFromQueryParams(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MetadataWrapper>
        <MemoryRouter initialEntries={[`/objects/opportunities?${search}`]}>
          <Routes>
            <Route path="/objects/:objectNamePlural" element={children} />
          </Routes>
        </MemoryRouter>
      </MetadataWrapper>
    ),
  });

describe('useFiltersFromQueryParams', () => {
  it('reads a relation target from a flat filter', () => {
    const { result } = renderFiltersFromUrl(
      'filter[company.accountOwner][IS]=%7B%22isCurrentWorkspaceMemberSelected%22%3Atrue%7D',
    );

    expect(result.current.getFiltersFromQueryParams()).toEqual([
      expect.objectContaining({
        fieldMetadataId: companyField.id,
        relationTargetFieldMetadataId: accountOwnerField.id,
        subFieldName: undefined,
      }),
    ]);
  });

  it('drops a flat filter whose relation target is unknown', () => {
    const { result } = renderFiltersFromUrl(
      'filter[company.unknownField][IS]=x',
    );

    expect(result.current.getFiltersFromQueryParams()).toEqual([]);
  });
});
