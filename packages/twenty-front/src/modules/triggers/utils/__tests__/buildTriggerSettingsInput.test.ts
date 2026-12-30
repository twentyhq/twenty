import { buildTriggerSettingsInput } from '@/triggers/utils/buildTriggerSettingsInput';

describe('buildTriggerSettingsInput', () => {
  it('leaves out unset settings and the GraphQL type name', () => {
    expect(
      buildTriggerSettingsInput({
        __typename: 'TriggerDatabaseEventSettings',
        objectMetadataId: null,
        action: 'created',
        watchedFieldMetadataIds: null,
        batchMode: false,
        condition: null,
      }),
    ).toEqual({ action: 'created', batchMode: false });
  });
});
