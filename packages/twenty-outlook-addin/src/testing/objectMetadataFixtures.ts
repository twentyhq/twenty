import { FieldMetadataType } from 'twenty-shared/types';
import {
  type FieldMetadata,
  type ObjectMetadata,
} from '../types/ObjectMetadata';

export const fieldMetadata = (
  overrides: Partial<FieldMetadata> & Pick<FieldMetadata, 'name'>,
): FieldMetadata => ({
  id: `${overrides.name}-id`,
  label: overrides.name,
  icon: null,
  type: FieldMetadataType.TEXT,
  isSystem: false,
  isActive: true,
  options: null,
  settings: null,
  relation: null,
  ...overrides,
});

export const PERSON_METADATA: ObjectMetadata = {
  nameSingular: 'person',
  namePlural: 'people',
  labelSingular: 'Person',
  icon: 'IconUser',
  isSystem: false,
  labelIdentifierFieldMetadataId: 'name-id',
  fieldsList: [
    fieldMetadata({
      name: 'name',
      label: 'Name',
      type: FieldMetadataType.FULL_NAME,
    }),
    fieldMetadata({
      name: 'emails',
      label: 'Emails',
      type: FieldMetadataType.EMAILS,
    }),
    fieldMetadata({
      name: 'phones',
      label: 'Phones',
      type: FieldMetadataType.PHONES,
    }),
    fieldMetadata({ name: 'jobTitle', label: 'Job Title' }),
    fieldMetadata({
      name: 'tier',
      label: 'Tier',
      type: FieldMetadataType.SELECT,
      options: [{ value: 'TIER_1', label: 'Tier 1' }],
    }),
    fieldMetadata({
      name: 'position',
      type: FieldMetadataType.POSITION,
      isSystem: true,
    }),
    fieldMetadata({
      name: 'company',
      label: 'Company',
      type: FieldMetadataType.RELATION,
      settings: { joinColumnName: 'companyId' },
      relation: {
        type: 'MANY_TO_ONE',
        targetObjectMetadata: { nameSingular: 'company' },
      },
    }),
    fieldMetadata({
      name: 'guardian',
      label: 'Guardian',
      type: FieldMetadataType.RELATION,
      relation: {
        type: 'MANY_TO_ONE',
        targetObjectMetadata: { nameSingular: 'workspaceMember' },
      },
    }),
  ],
};

export const COMPANY_METADATA: ObjectMetadata = {
  nameSingular: 'company',
  namePlural: 'companies',
  labelSingular: 'Company',
  icon: 'IconBuildingSkyscraper',
  isSystem: false,
  labelIdentifierFieldMetadataId: 'name-id',
  fieldsList: [
    fieldMetadata({ name: 'name', label: 'Name' }),
    fieldMetadata({
      name: 'domainName',
      label: 'Domain',
      type: FieldMetadataType.LINKS,
    }),
    fieldMetadata({ name: 'attachments', type: FieldMetadataType.FILES }),
    fieldMetadata({
      name: 'createdAt',
      type: FieldMetadataType.DATE_TIME,
      isSystem: true,
    }),
    fieldMetadata({
      name: 'timelineActivities',
      label: 'Timeline Activities',
      type: FieldMetadataType.RELATION,
      relation: {
        type: 'ONE_TO_MANY',
        targetObjectMetadata: { nameSingular: 'timelineActivity' },
      },
    }),
    fieldMetadata({
      name: 'people',
      label: 'People',
      type: FieldMetadataType.RELATION,
      relation: {
        type: 'ONE_TO_MANY',
        targetObjectMetadata: { nameSingular: 'person' },
      },
    }),
  ],
};

export const WORKSPACE_MEMBER_METADATA: ObjectMetadata = {
  nameSingular: 'workspaceMember',
  namePlural: 'workspaceMembers',
  labelSingular: 'Workspace Member',
  icon: 'IconUserCircle',
  isSystem: true,
  labelIdentifierFieldMetadataId: null,
  fieldsList: [
    fieldMetadata({ name: 'name', type: FieldMetadataType.FULL_NAME }),
  ],
};

export const TIMELINE_ACTIVITY_METADATA: ObjectMetadata = {
  nameSingular: 'timelineActivity',
  namePlural: 'timelineActivities',
  labelSingular: 'Timeline Activity',
  icon: 'IconTimelineEvent',
  isSystem: true,
  labelIdentifierFieldMetadataId: null,
  fieldsList: [fieldMetadata({ name: 'name' })],
};

export const OBJECT_METADATA_ITEMS = [
  PERSON_METADATA,
  COMPANY_METADATA,
  WORKSPACE_MEMBER_METADATA,
  TIMELINE_ACTIVITY_METADATA,
];
