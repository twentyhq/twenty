import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { gql } from 'graphql-tag';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

import { PreComputedChipGeneratorsProvider } from '@/object-metadata/components/PreComputedChipGeneratorsProvider';
import { FormSingleRecordPicker } from '@/object-record/record-field/ui/form-types/components/FormSingleRecordPicker';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const companyId = '20202020-aa7c-45db-9d28-e9cdc97e1b77';

const findOneCompanyIdentifiersQuery = gql`
  query FindOneCompany($objectRecordId: UUID!) {
    company(
      filter: {
        or: [{ deletedAt: { is: NULL } }, { deletedAt: { is: NOT_NULL } }]
        id: { eq: $objectRecordId }
      }
    ) {
      __typename
      domainName {
        primaryLinkUrl
        primaryLinkLabel
        secondaryLinks {
          label
          url
          __typename
        }
        __typename
      }
      id
      name
    }
  }
`;

const MetadataAndApolloWrapper = getJestMetadataAndApolloMocksWrapper({
  apolloMocks: [
    {
      request: {
        query: findOneCompanyIdentifiersQuery,
        variables: { objectRecordId: companyId },
      },
      result: {
        data: {
          company: {
            __typename: 'Company',
            id: companyId,
            name: '6sense',
            domainName: {
              __typename: 'Links',
              primaryLinkUrl: '',
              primaryLinkLabel: '',
              secondaryLinks: null,
            },
          },
        },
      },
    },
  ],
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <MetadataAndApolloWrapper>
    <I18nProvider i18n={i18n}>
      <MemoryRouter>
        <PreComputedChipGeneratorsProvider>
          {children}
        </PreComputedChipGeneratorsProvider>
      </MemoryRouter>
    </I18nProvider>
  </MetadataAndApolloWrapper>
);

describe('FormSingleRecordPicker', () => {
  it('shows the selected record chip from its identifier fields only', async () => {
    render(
      <FormSingleRecordPicker
        label="Company"
        defaultValue={companyId}
        objectNameSingulars={['company']}
        onChange={jest.fn()}
      />,
      { wrapper: Wrapper },
    );

    expect(await screen.findByText('6sense')).toBeVisible();
  });
});
