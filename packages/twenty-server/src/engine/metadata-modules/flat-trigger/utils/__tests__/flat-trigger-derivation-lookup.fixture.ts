import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { type DatabaseEventTriggerManifestLookupField } from 'src/engine/core-modules/application/application-manifest/types/database-event-trigger-manifest-lookup.type';
import { type FlatTriggerDerivationLookup } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-derivation-lookup.type';

export const APPLICATION = '11111111-1111-4111-8111-111111111111';
export const OTHER_APPLICATION = '12121212-1212-4121-8121-121212121212';
export const COMPANY = '22222222-2222-4222-8222-222222222222';
export const COMPANY_NAME = '33333333-3333-4333-8333-333333333333';
export const COMPANY_EMPLOYEES = '44444444-4444-4444-8444-444444444444';
export const COMPANY_ACCOUNT_OWNER = '55555555-5555-4555-8555-555555555555';
export const COMPANY_PEOPLE = '66666666-6666-4666-8666-666666666666';
export const WORKSPACE_MEMBER = '77777777-7777-4777-8777-777777777777';
export const OWN_EVENT = '88888888-8888-4888-8888-888888888888';
export const FOREIGN_EVENT = '99999999-9999-4999-8999-999999999999';

const buildField = (
  field: Pick<
    DatabaseEventTriggerManifestLookupField,
    'universalIdentifier' | 'name'
  > &
    Partial<
      Pick<
        DatabaseEventTriggerManifestLookupField,
        | 'type'
        | 'universalSettings'
        | 'relationTargetObjectMetadataUniversalIdentifier'
      >
    >,
): DatabaseEventTriggerManifestLookupField => ({
  type: FieldMetadataType.TEXT,
  objectMetadataUniversalIdentifier: COMPANY,
  universalSettings: null,
  relationTargetObjectMetadataUniversalIdentifier: null,
  isActive: true,
  ...field,
});

export const buildFlatTriggerDerivationLookup =
  (): FlatTriggerDerivationLookup => ({
    objectMaps: [
      {
        byUniversalIdentifier: {
          [COMPANY]: { universalIdentifier: COMPANY, nameSingular: 'company' },
          [WORKSPACE_MEMBER]: {
            universalIdentifier: WORKSPACE_MEMBER,
            nameSingular: 'workspaceMember',
          },
        },
      },
    ],
    fieldMaps: [
      {
        byUniversalIdentifier: {
          [COMPANY_NAME]: buildField({
            universalIdentifier: COMPANY_NAME,
            name: 'name',
          }),
          [COMPANY_EMPLOYEES]: buildField({
            universalIdentifier: COMPANY_EMPLOYEES,
            name: 'employees',
            type: FieldMetadataType.NUMBER,
          }),
          [COMPANY_ACCOUNT_OWNER]: buildField({
            universalIdentifier: COMPANY_ACCOUNT_OWNER,
            name: 'accountOwner',
            type: FieldMetadataType.RELATION,
            universalSettings: { relationType: RelationType.MANY_TO_ONE },
            relationTargetObjectMetadataUniversalIdentifier: WORKSPACE_MEMBER,
          }),
          [COMPANY_PEOPLE]: buildField({
            universalIdentifier: COMPANY_PEOPLE,
            name: 'people',
            type: FieldMetadataType.RELATION,
            universalSettings: { relationType: RelationType.ONE_TO_MANY },
          }),
        },
      },
    ],
    eventMaps: [
      {
        byUniversalIdentifier: {
          [OWN_EVENT]: {
            universalIdentifier: OWN_EVENT,
            applicationUniversalIdentifier: APPLICATION,
          },
          [FOREIGN_EVENT]: {
            universalIdentifier: FOREIGN_EVENT,
            applicationUniversalIdentifier: OTHER_APPLICATION,
          },
        },
      },
    ],
  });
