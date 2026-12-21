import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { renderHook } from '@testing-library/react';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import {
  StandardObjectNameSingular,
  ViewFilterOperand,
} from 'twenty-shared/types';

import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { useGetRecordFilterDisplayValue } from '@/object-record/record-filter/hooks/useGetRecordFilterDisplayValue';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { messages } from '~/locales/generated/en';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const CHANNEL_ID = '20202020-0000-4000-8000-000000000002';
const company = getMockObjectMetadataItemOrThrow('company');
const companyIdField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: company,
  fieldName: 'id',
});
const channelField = {
  ...companyIdField,
  ...STANDARD_OBJECTS.inboxThread.fields.channelId,
  id: 'channel-field',
  name: 'channelId',
  label: 'Channel',
};

const BaseWrapper = getJestMetadataAndApolloMocksWrapper({
  apolloMocks: [],
  objectMetadataItems: [
    company,
    {
      ...getMockObjectMetadataItemOrThrow('note'),
      nameSingular: StandardObjectNameSingular.InboxThread,
      fields: [channelField],
    },
  ],
  onInitializeJotaiStore: (store) => {
    store.set(aiChatChannelsState.atom, [
      {
        id: CHANNEL_ID,
        name: 'Sales',
        isAccessible: true,
        applicationId: 'application-id',
        position: 1,
        roleIds: [],
      },
    ]);
  },
});

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <I18nProvider i18n={i18n}>
    <BaseWrapper>{children}</BaseWrapper>
  </I18nProvider>
);

const buildActorSourceFilter = (
  sourceIds: string[],
  displayValue: string,
): RecordFilter => ({
  id: 'actor-source-filter',
  fieldMetadataId: 'created-by-field',
  value: JSON.stringify(sourceIds),
  displayValue,
  type: 'ACTOR',
  operand: ViewFilterOperand.IS,
  label: 'Created by',
  subFieldName: 'source',
});

const renderGetRecordFilterDisplayValue = () =>
  renderHook(() => useGetRecordFilterDisplayValue(), { wrapper: Wrapper })
    .result.current.getRecordFilterDisplayValue;

describe('useGetRecordFilterDisplayValue', () => {
  it.each([
    { field: channelField, expected: 'Sales' },
    { field: companyIdField, expected: JSON.stringify([CHANNEL_ID]) },
  ])(
    'resolves channel names only on the Inbox channel field ($field.name)',
    ({ field, expected }) => {
      const getRecordFilterDisplayValue = renderGetRecordFilterDisplayValue();
      const value = JSON.stringify([CHANNEL_ID]);

      expect(
        getRecordFilterDisplayValue({
          id: 'channel-filter',
          fieldMetadataId: field.id,
          value,
          displayValue: value,
          type: 'UUID',
          operand: ViewFilterOperand.IS,
          label: field.label,
        }),
      ).toBe(expected);
    },
  );

  describe('actor source filters', () => {
    it('displays the label of every known source', () => {
      const getRecordFilterDisplayValue = renderGetRecordFilterDisplayValue();

      expect(
        getRecordFilterDisplayValue(
          buildActorSourceFilter(['EMAIL', 'API'], 'stored label'),
        ),
      ).toBe('API, Email');
    });

    it('keeps the stored label for a source that has no filter option', () => {
      const getRecordFilterDisplayValue = renderGetRecordFilterDisplayValue();

      expect(
        getRecordFilterDisplayValue(buildActorSourceFilter(['AGENT'], 'Agent')),
      ).toBe('Agent');
    });

    it('keeps the stored label when known and unknown sources are mixed', () => {
      const getRecordFilterDisplayValue = renderGetRecordFilterDisplayValue();

      expect(
        getRecordFilterDisplayValue(
          buildActorSourceFilter(
            ['EMAIL', 'APPLICATION'],
            'Email, Application',
          ),
        ),
      ).toBe('Email, Application');
    });
  });
});
