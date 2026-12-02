import { getChatReferenceIdentityFromAppPath } from '@/ai-chat/message-content/utils/getChatReferenceIdentityFromAppPath';

const OBJECT_METADATA_ITEMS = [
  {
    id: 'company-metadata-id',
    nameSingular: 'company',
    namePlural: 'companies',
    fields: [{ name: 'name' }],
  },
];

describe('getChatReferenceIdentityFromAppPath', () => {
  it.each([
    [
      '/object/company/record-id',
      { kind: 'record', objectNameSingular: 'company', recordId: 'record-id' },
    ],
    [
      '/objects/companies',
      { kind: 'records', objectMetadataId: 'company-metadata-id' },
    ],
    ['/objects/companies?viewId=view-id', { kind: 'view', viewId: 'view-id' }],
    [
      '/objects/companies?viewId=',
      { kind: 'records', objectMetadataId: 'company-metadata-id' },
    ],
    [
      '/object/company/record-id#timeline',
      { kind: 'record', objectNameSingular: 'company', recordId: 'record-id' },
    ],
    [
      '/settings/objects/companies',
      { kind: 'object', objectNameSingular: 'company' },
    ],
    [
      '/settings/objects/companies/name',
      { kind: 'field', objectNameSingular: 'company', fieldName: 'name' },
    ],
    ['/settings/members/roles/role-id', { kind: 'role', roleId: 'role-id' }],
    ['/settings/applications/app-id', { kind: 'app', applicationId: 'app-id' }],
    ['/settings/ai/skills/skill-id', { kind: 'skill', skillId: 'skill-id' }],
  ])('should map %s to a chat reference', (appPath, expected) => {
    expect(
      getChatReferenceIdentityFromAppPath({
        appPath,
        objectMetadataItems: OBJECT_METADATA_ITEMS,
      }),
    ).toEqual(expected);
  });

  it.each([
    '/objects/unknownObjects',
    '/settings/applications/available',
    '/workflows',
    '/settings/general',
    '/settings/objects/companies/object-search',
    '/settings/objects/companies/new-index',
  ])('should not map %s', (appPath) => {
    expect(
      getChatReferenceIdentityFromAppPath({
        appPath,
        objectMetadataItems: OBJECT_METADATA_ITEMS,
      }),
    ).toBeNull();
  });
});
