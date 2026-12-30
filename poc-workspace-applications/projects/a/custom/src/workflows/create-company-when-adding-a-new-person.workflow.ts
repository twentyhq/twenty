import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineWorkflow, ViewFilterOperand } from 'twenty-sdk/define';

export default defineWorkflow({
  universalIdentifier: '79c48d9f-2aa0-5eb0-8c88-452fd2e4bfc7',
  name: 'Create company when adding a new person',
  version: {
    trigger: {
      type: 'DATABASE_EVENT',
      nextStepIds: [
        'c30d7cbe-00e0-4966-bc1a-99b0a11a2cca',
      ],
      settings: {
        action: 'upserted',
        fieldUniversalIdentifiers: [
          '20202020-3c51-43fa-8b6e-af39e29368ab',
        ],
        filter: {
          stepFilterGroups: [
            {
              id: '2d9c1f3a-6b4e-4c8a-9f12-7a3b5c6d8e90',
              logicalOperator: 'AND',
            },
          ],
          stepFilters: [
            {
              compositeFieldSubFieldName: 'source',
              fieldMetadataUniversalIdentifier: '91b4c732-ea34-5593-b217-34d2120da23e',
              id: '3e8b2a4c-7c5f-4d9b-8a23-6b4c5d7e9f01',
              operand: ViewFilterOperand.IS_NOT,
              positionInStepFilterGroup: 0,
              stepFilterGroupId: '2d9c1f3a-6b4e-4c8a-9f12-7a3b5c6d8e90',
              stepOutputKey: '{{trigger.properties.after.createdBy.source}}',
              type: 'ACTOR',
              value: '["EMAIL"]',
            },
            {
              compositeFieldSubFieldName: 'source',
              fieldMetadataUniversalIdentifier: '91b4c732-ea34-5593-b217-34d2120da23e',
              id: '4f9c3b5d-8d6a-4e0c-9b34-7c5d6e8f0a12',
              operand: ViewFilterOperand.IS_NOT,
              positionInStepFilterGroup: 1,
              stepFilterGroupId: '2d9c1f3a-6b4e-4c8a-9f12-7a3b5c6d8e90',
              stepOutputKey: '{{trigger.properties.after.createdBy.source}}',
              type: 'ACTOR',
              value: '["CALENDAR"]',
            },
          ],
        },
        objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
      },
      outputSchema: {
        _outputSchemaType: 'RECORD',
        fields: {
          'properties.after.avatarFile': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-4f2f86940d25',
            icon: 'IconFileUpload',
            isLeaf: true,
            label: 'Avatar File',
            type: 'FILES',
            value: null,
          },
          'properties.after.avatarUrl': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-4a15ac05abe5',
            icon: 'IconFileUpload',
            isLeaf: true,
            label: 'Avatar',
            type: 'TEXT',
            value: 'My text',
          },
          'properties.after.companyId': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-532d0d43ae45',
            icon: 'IconBuildingSkyscraper',
            isLeaf: true,
            label: 'Company Id',
            type: 'UUID',
            value: '123e4567-e89b-12d3-a456-426614174000',
          },
          'properties.after.createdAt': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-1b29a14b44e1',
            icon: 'IconCalendar',
            isLeaf: true,
            label: 'Creation date',
            type: 'DATE_TIME',
            value: '01/23/2025 15:16',
          },
          'properties.after.createdBy': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-24cb0e649b5a',
            icon: 'IconCreativeCommonsSa',
            isLeaf: false,
            label: 'Created by',
            type: 'ACTOR',
            value: {
              context: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-24cb0e649b5a',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Context',
                type: 'RAW_JSON',
                value: null,
              },
              name: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-24cb0e649b5a',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Name',
                type: 'TEXT',
                value: 'My text',
              },
              source: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-24cb0e649b5a',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Source',
                type: 'SELECT',
                value: null,
              },
              workspaceMemberId: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-24cb0e649b5a',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Workspace Member Id',
                type: 'UUID',
                value: '123e4567-e89b-12d3-a456-426614174000',
              },
            },
          },
          'properties.after.deletedAt': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-22ac394612c7',
            icon: 'IconCalendarMinus',
            isLeaf: true,
            label: 'Deleted at',
            type: 'DATE_TIME',
            value: '01/23/2025 15:16',
          },
          'properties.after.emails': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-39036c40feb2',
            icon: 'IconMail',
            isLeaf: false,
            label: 'Emails',
            type: 'EMAILS',
            value: {
              additionalEmails: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-39036c40feb2',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Additional Emails',
                type: 'RAW_JSON',
                value: null,
              },
              categories: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-39036c40feb2',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Categories',
                type: 'RAW_JSON',
                value: null,
              },
              primaryEmail: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-39036c40feb2',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Primary Email',
                type: 'TEXT',
                value: 'My text',
              },
            },
          },
          'properties.after.id': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-146373ed1d40',
            icon: 'Icon123',
            isLeaf: true,
            label: 'ID',
            type: 'UUID',
            value: '123e4567-e89b-12d3-a456-426614174000',
          },
          'properties.after.intro': {
            fieldMetadataId: '01a2c688-71d1-705e-8204-ac21af2ad086',
            icon: 'IconNote',
            isLeaf: true,
            label: 'Intro',
            type: 'TEXT',
            value: 'My text',
          },
          'properties.after.jobTitle': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-40e276157520',
            icon: 'IconBriefcase',
            isLeaf: true,
            label: 'Job Title',
            type: 'TEXT',
            value: 'My text',
          },
          'properties.after.linkedinLink': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-3ef02c021b1b',
            icon: 'IconBrandLinkedin',
            isLeaf: false,
            label: 'Linkedin',
            type: 'LINKS',
            value: {
              primaryLinkLabel: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-3ef02c021b1b',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Primary Link Label',
                type: 'TEXT',
                value: 'My text',
              },
              primaryLinkUrl: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-3ef02c021b1b',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Primary Link Url',
                type: 'TEXT',
                value: 'My text',
              },
              secondaryLinks: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-3ef02c021b1b',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Secondary Links',
                type: 'RAW_JSON',
                value: null,
              },
            },
          },
          'properties.after.name': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-3687e6d4b5ab',
            icon: 'IconUser',
            isLeaf: false,
            label: 'Name',
            type: 'FULL_NAME',
            value: {
              firstName: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-3687e6d4b5ab',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'First Name',
                type: 'TEXT',
                value: 'My text',
              },
              lastName: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-3687e6d4b5ab',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Last Name',
                type: 'TEXT',
                value: 'My text',
              },
            },
          },
          'properties.after.performanceRating': {
            fieldMetadataId: '01a2c688-71d1-705e-8204-bbdd27b0a387',
            icon: 'IconStars',
            isLeaf: true,
            label: 'Performance Rating',
            type: 'RATING',
            value: null,
          },
          'properties.after.phones': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-443de911e2ff',
            icon: 'IconPhone',
            isLeaf: false,
            label: 'Phones',
            type: 'PHONES',
            value: {
              additionalPhones: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-443de911e2ff',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Additional Phones',
                type: 'RAW_JSON',
                value: null,
              },
              primaryPhoneCallingCode: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-443de911e2ff',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Primary Phone Calling Code',
                type: 'TEXT',
                value: 'My text',
              },
              primaryPhoneCategory: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-443de911e2ff',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Primary Phone Category',
                type: 'TEXT',
                value: 'My text',
              },
              primaryPhoneCountryCode: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-443de911e2ff',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Primary Phone Country Code',
                type: 'TEXT',
                value: 'My text',
              },
              primaryPhoneNumber: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-443de911e2ff',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Primary Phone Number',
                type: 'TEXT',
                value: 'My text',
              },
            },
          },
          'properties.after.updatedAt': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-1da6b5ad4c03',
            icon: 'IconCalendarClock',
            isLeaf: true,
            label: 'Last update',
            type: 'DATE_TIME',
            value: '01/23/2025 15:16',
          },
          'properties.after.updatedBy': {
            fieldMetadataId: '01a2c688-6063-753b-97dc-29084fb90eb6',
            icon: 'IconUserCircle',
            isLeaf: false,
            label: 'Updated by',
            type: 'ACTOR',
            value: {
              context: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-29084fb90eb6',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Context',
                type: 'RAW_JSON',
                value: null,
              },
              name: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-29084fb90eb6',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Name',
                type: 'TEXT',
                value: 'My text',
              },
              source: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-29084fb90eb6',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Source',
                type: 'SELECT',
                value: null,
              },
              workspaceMemberId: {
                fieldMetadataId: '01a2c688-6063-753b-97dc-29084fb90eb6',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Workspace Member Id',
                type: 'UUID',
                value: '123e4567-e89b-12d3-a456-426614174000',
              },
            },
          },
          'properties.after.whatsapp': {
            fieldMetadataId: '01a2c688-71d1-705e-8204-b37b85b55d5d',
            icon: 'IconBrandWhatsapp',
            isLeaf: false,
            label: 'Whatsapp',
            type: 'PHONES',
            value: {
              additionalPhones: {
                fieldMetadataId: '01a2c688-71d1-705e-8204-b37b85b55d5d',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Additional Phones',
                type: 'RAW_JSON',
                value: null,
              },
              primaryPhoneCallingCode: {
                fieldMetadataId: '01a2c688-71d1-705e-8204-b37b85b55d5d',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Primary Phone Calling Code',
                type: 'TEXT',
                value: 'My text',
              },
              primaryPhoneCategory: {
                fieldMetadataId: '01a2c688-71d1-705e-8204-b37b85b55d5d',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Primary Phone Category',
                type: 'TEXT',
                value: 'My text',
              },
              primaryPhoneCountryCode: {
                fieldMetadataId: '01a2c688-71d1-705e-8204-b37b85b55d5d',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Primary Phone Country Code',
                type: 'TEXT',
                value: 'My text',
              },
              primaryPhoneNumber: {
                fieldMetadataId: '01a2c688-71d1-705e-8204-b37b85b55d5d',
                isCompositeSubField: true,
                isLeaf: true,
                label: 'Primary Phone Number',
                type: 'TEXT',
                value: 'My text',
              },
            },
          },
          'properties.after.workPreference': {
            fieldMetadataId: '01a2c688-71d1-705e-8204-b780e8b848d1',
            icon: 'IconHome',
            isLeaf: true,
            label: 'Work Preference',
            type: 'MULTI_SELECT',
            value: null,
          },
        },
        object: {
          fieldIdName: 'properties.after.id',
          icon: 'IconUser',
          isLeaf: true,
          label: 'Person',
          objectMetadataId: '01a2c688-6063-753b-97dd-18a6c5c93d9e',
          value: 'A person',
        },
      },
    },
    steps: [
      {
        universalIdentifier: 'c30d7cbe-00e0-4966-bc1a-99b0a11a2cca',
        name: 'Is this a personal email?',
        type: 'CODE',
        nextStepIds: [
          '01f3db05-aae5-4e4b-b361-96684f09c704',
        ],
        input: {
          code: readFileSync(join(__dirname, 'create-company-when-adding-a-new-person', 'is-this-a-personal-email.code.ts'), 'utf8'),
          logicFunctionInput: {
            primaryEmail: '{{trigger.properties.after.emails.primaryEmail}}',
          },
        },
        outputSchema: {
          isPersonal: {
            isLeaf: true,
            label: 'isPersonal',
            type: 'boolean',
            value: true,
          },
        },
      },
      {
        universalIdentifier: '01f3db05-aae5-4e4b-b361-96684f09c704',
        name: 'If business email',
        type: 'FILTER',
        nextStepIds: [
          '1b01193b-8300-4d79-940b-44464bf45505',
        ],
        input: {
          stepFilterGroups: [
            {
              id: '5204d5f5-7b23-428c-9f84-c37971d497d3',
              logicalOperator: 'AND',
            },
          ],
          stepFilters: [
            {
              id: '0e595385-9e18-4869-abfd-cf72952b124c',
              isFullRecord: false,
              operand: ViewFilterOperand.IS,
              positionInStepFilterGroup: 0,
              stepFilterGroupId: '5204d5f5-7b23-428c-9f84-c37971d497d3',
              stepOutputKey: '{{c30d7cbe-00e0-4966-bc1a-99b0a11a2cca.isPersonal}}',
              type: 'boolean',
              value: 'false',
            },
          ],
        },
      },
      {
        universalIdentifier: '1b01193b-8300-4d79-940b-44464bf45505',
        name: 'Extract domain from email',
        type: 'CODE',
        nextStepIds: [
          'becb3acf-79bb-4672-8a42-3696e94957b5',
        ],
        input: {
          code: readFileSync(join(__dirname, 'create-company-when-adding-a-new-person', 'extract-domain-from-email.code.ts'), 'utf8'),
          logicFunctionInput: {
            email: '{{trigger.properties.after.emails.primaryEmail}}',
          },
        },
        outputSchema: {
          domain: {
            icon: 'IconVariable',
            isLeaf: true,
            label: 'domain',
            type: 'string',
            value: 'twenty.com',
          },
          url: {
            icon: 'IconVariable',
            isLeaf: true,
            label: 'url',
            type: 'string',
            value: 'https://twenty.com',
          },
        },
      },
      {
        universalIdentifier: 'becb3acf-79bb-4672-8a42-3696e94957b5',
        name: 'Search Company',
        type: 'FIND_RECORDS',
        nextStepIds: [
          '9d0b6ef2-aad2-4853-92e1-95f2abf10d5b',
        ],
        input: {
          filter: {
            recordFilterGroups: [
              {
                id: '194e151c-cf46-4e8f-a48b-649c36082dfa',
                logicalOperator: 'AND',
              },
            ],
            recordFilters: [
              {
                fieldMetadataUniversalIdentifier: '20202020-0c28-43d8-8ba5-3659924d3489',
                id: 'a9b917a0-5c4c-4e8f-bf91-160d0b888693',
                operand: ViewFilterOperand.CONTAINS,
                recordFilterGroupId: '194e151c-cf46-4e8f-a48b-649c36082dfa',
                subFieldName: 'primaryLinkUrl',
                value: '{{1b01193b-8300-4d79-940b-44464bf45505.domain}}',
              },
            ],
          },
          limit: 25,
          objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
        },
      },
      {
        universalIdentifier: '9d0b6ef2-aad2-4853-92e1-95f2abf10d5b',
        name: 'Find exact company match',
        type: 'CODE',
        nextStepIds: [
          '0c99a900-656a-40e8-977e-5a7357be33b9',
        ],
        input: {
          code: readFileSync(join(__dirname, 'create-company-when-adding-a-new-person', 'find-exact-company-match.code.ts'), 'utf8'),
          logicFunctionInput: {
            companies: '{{becb3acf-79bb-4672-8a42-3696e94957b5.all}}',
            domain: '{{1b01193b-8300-4d79-940b-44464bf45505.domain}}',
          },
        },
        outputSchema: {
          companyId: {
            isLeaf: true,
            label: 'companyId',
            type: 'string',
            value: '00000000-0000-0000-0000-000000000000',
          },
          hasMatch: {
            isLeaf: true,
            label: 'hasMatch',
            type: 'boolean',
            value: true,
          },
        },
      },
      {
        universalIdentifier: '0c99a900-656a-40e8-977e-5a7357be33b9',
        name: 'If a company already exists',
        type: 'IF_ELSE',
        nextStepIds: [],
        input: {
          branches: [
            {
              filterGroupId: 'f5c41047-2a6e-49fb-968a-fa7789a90ee5',
              id: '1344c151-15ff-40e2-a1a3-925fabaf5b1c',
              nextStepIds: [
                'ffdd4271-75d4-4805-b1f8-2167a113c3b2',
              ],
            },
            {
              id: 'fe6dd152-1103-4324-af51-3ff994d1f8a7',
              nextStepIds: [
                'ddafb9db-a94f-40b9-a5c9-becce857edf7',
              ],
            },
          ],
          stepFilterGroups: [
            {
              id: 'f5c41047-2a6e-49fb-968a-fa7789a90ee5',
              logicalOperator: 'AND',
            },
          ],
          stepFilters: [
            {
              id: '290cc6a3-08fd-4be5-b42e-966d0bb90ff7',
              isFullRecord: false,
              operand: ViewFilterOperand.IS,
              positionInStepFilterGroup: 0,
              stepFilterGroupId: 'f5c41047-2a6e-49fb-968a-fa7789a90ee5',
              stepOutputKey: '{{9d0b6ef2-aad2-4853-92e1-95f2abf10d5b.hasMatch}}',
              type: 'boolean',
              value: 'true',
            },
          ],
        },
      },
      {
        universalIdentifier: 'ffdd4271-75d4-4805-b1f8-2167a113c3b2',
        name: 'Attach person to existing company',
        type: 'UPDATE_RECORD',
        nextStepIds: [],
        input: {
          fieldsToUpdate: [
            'companyId',
          ],
          objectRecord: {
            companyId: '{{9d0b6ef2-aad2-4853-92e1-95f2abf10d5b.companyId}}',
          },
          objectRecordId: '{{trigger.properties.after.id}}',
          objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
        },
      },
      {
        universalIdentifier: 'ddafb9db-a94f-40b9-a5c9-becce857edf7',
        name: 'Create a new company',
        type: 'CREATE_RECORD',
        nextStepIds: [
          'd5d5d6e1-391f-4142-83c1-670f7087f079',
        ],
        input: {
          objectRecord: {
            domainName: {
              primaryLinkLabel: '{{1b01193b-8300-4d79-940b-44464bf45505.domain}}',
              primaryLinkUrl: '{{1b01193b-8300-4d79-940b-44464bf45505.url}}',
            },
            name: '{{1b01193b-8300-4d79-940b-44464bf45505.domain}}',
          },
          objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
        },
      },
      {
        universalIdentifier: 'd5d5d6e1-391f-4142-83c1-670f7087f079',
        name: 'Attach person to this company',
        type: 'UPDATE_RECORD',
        nextStepIds: [],
        input: {
          fieldsToUpdate: [
            'companyId',
          ],
          objectRecord: {
            companyId: '{{ddafb9db-a94f-40b9-a5c9-becce857edf7.id}}',
          },
          objectRecordId: '{{trigger.properties.after.id}}',
          objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
        },
      },
    ],
  },
});
