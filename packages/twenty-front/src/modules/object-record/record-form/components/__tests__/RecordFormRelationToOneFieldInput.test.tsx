import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { PreComputedChipGeneratorsProvider } from '@/object-metadata/components/PreComputedChipGeneratorsProvider';
import { RecordFormRelationToOneFieldInput } from '@/object-record/record-form/components/RecordFormRelationToOneFieldInput';
import { RecordCreationFormContextProvider } from '@/object-record/record-form/contexts/RecordCreationFormContext';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { mockedUserData } from '~/testing/mock-data/users';

const mockRequestRecordCreation = jest.fn();

jest.mock(
  '@/object-record/record-picker/single-record-picker/hooks/useSingleRecordPickerRecords',
  () => ({
    useSingleRecordPickerRecords: () => ({
      pickableMorphItems: [],
      loading: false,
    }),
  }),
);

const MetadataAndApolloWrapper = getJestMetadataAndApolloMocksWrapper({
  apolloMocks: [],
  onInitializeJotaiStore: (store) =>
    store.set(
      currentUserWorkspaceState.atom,
      mockedUserData.currentUserWorkspace,
    ),
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <MetadataAndApolloWrapper>
    <I18nProvider i18n={i18n}>
      <MemoryRouter>
        <PreComputedChipGeneratorsProvider>
          <RecordCreationFormContextProvider
            value={{
              requestRecordCreation: mockRequestRecordCreation,
              settleRecordCreationDraft: jest.fn(),
            }}
          >
            {children}
          </RecordCreationFormContextProvider>
        </PreComputedChipGeneratorsProvider>
      </MemoryRouter>
    </I18nProvider>
  </MetadataAndApolloWrapper>
);

const addNewCompanyNamed = async (companyName: string) => {
  const onChange = jest.fn();
  const user = userEvent.setup();

  render(
    <RecordFormRelationToOneFieldInput
      label="Company"
      relationObjectMetadataNameSingular="company"
      onChange={onChange}
    />,
    { wrapper: Wrapper },
  );

  await screen.findByText('Company');
  await user.tab();
  await user.keyboard('{Enter}');
  await user.click(await screen.findByPlaceholderText('Search'));
  await user.paste(companyName);
  await user.click(await screen.findByText('Add New'));

  return onChange;
};

describe('RecordFormRelationToOneFieldInput', () => {
  beforeEach(() => mockRequestRecordCreation.mockReset());

  it('opens a creation form named after the search and selects the record it creates', async () => {
    mockRequestRecordCreation.mockResolvedValue({ id: 'created-company' });

    const onChange = await addNewCompanyNamed('Acme');

    expect(mockRequestRecordCreation).toHaveBeenCalledWith(
      expect.objectContaining({
        objectMetadataItem: expect.objectContaining({
          nameSingular: 'company',
        }),
        initialDraftRecord: expect.objectContaining({ name: 'Acme' }),
      }),
    );
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith('created-company'),
    );
  });

  it('keeps the current selection when the creation form is cancelled', async () => {
    mockRequestRecordCreation.mockResolvedValue(null);

    const onChange = await addNewCompanyNamed('Acme');

    await waitFor(() => expect(mockRequestRecordCreation).toHaveBeenCalled());
    expect(onChange).not.toHaveBeenCalled();
  });
});
