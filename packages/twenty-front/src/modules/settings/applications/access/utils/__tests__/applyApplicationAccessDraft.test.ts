import { applyApplicationAccessDraft } from '@/settings/applications/access/utils/applyApplicationAccessDraft';
import { type ApplicationAccess } from '@/settings/applications/access/utils/getApplicationAccess';

const SAVED_ACCESS: ApplicationAccess = {
  allObjects: { granted: [], required: [] },
  objects: [
    {
      objectMetadataId: 'person-id',
      granted: ['canReadObjectRecords'],
      required: ['canReadObjectRecords'],
    },
    {
      objectMetadataId: 'pet-id',
      granted: ['canReadObjectRecords'],
      required: [],
    },
  ],
};

describe('applyApplicationAccessDraft', () => {
  it('returns the saved access when nothing is edited', () => {
    expect(
      applyApplicationAccessDraft({
        access: SAVED_ACCESS,
        draft: { objects: {} },
      }),
    ).toEqual(SAVED_ACCESS);
  });

  it('shows edited, added and removed objects before they are saved', () => {
    expect(
      applyApplicationAccessDraft({
        access: SAVED_ACCESS,
        draft: {
          allObjects: ['canReadObjectRecords'],
          objects: {
            'person-id': ['canReadObjectRecords', 'canUpdateObjectRecords'],
            'pet-id': null,
            'note-id': ['canReadObjectRecords'],
          },
        },
      }),
    ).toEqual({
      allObjects: { granted: ['canReadObjectRecords'], required: [] },
      objects: [
        {
          objectMetadataId: 'person-id',
          granted: ['canReadObjectRecords', 'canUpdateObjectRecords'],
          required: ['canReadObjectRecords'],
        },
        {
          objectMetadataId: 'note-id',
          granted: ['canReadObjectRecords'],
          required: [],
        },
      ],
    });
  });
});
