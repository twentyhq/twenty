import { getDefaultTriggerObjectMetadataId } from '@/triggers/utils/getDefaultTriggerObjectMetadataId';
import { buildDefaultRecordEventTriggerSettings } from '@/triggers/utils/buildDefaultRecordEventTriggerSettings';

const COMPANY = { id: 'company-id', nameSingular: 'company' };
const PERSON = { id: 'person-id', nameSingular: 'person' };

const buildTrigger = (objectMetadataId: string) => ({
  settings: buildDefaultRecordEventTriggerSettings({
    objectMetadataId,
    action: 'created',
  }),
});

describe('getDefaultTriggerObjectMetadataId', () => {
  it('reuses the object of an existing record trigger', () => {
    expect(
      getDefaultTriggerObjectMetadataId({
        triggers: [buildTrigger('deleted-object-id'), buildTrigger(COMPANY.id)],
        objectMetadataItems: [PERSON, COMPANY],
      }),
    ).toBe(COMPANY.id);
  });

  it('starts from people, then from the first object', () => {
    expect(
      getDefaultTriggerObjectMetadataId({
        triggers: [buildTrigger('deleted-object-id')],
        objectMetadataItems: [COMPANY, PERSON],
      }),
    ).toBe(PERSON.id);
    expect(
      getDefaultTriggerObjectMetadataId({
        triggers: [],
        objectMetadataItems: [COMPANY],
      }),
    ).toBe(COMPANY.id);
  });
});
