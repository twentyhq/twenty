import {
  defineObject,
  FieldType,
  OnDeleteAction,
  RelationType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import {
  GOOGLE_CHAT_USER_LINK_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_USER_LINK_OBJECT_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_USER_LINK_GOOGLE_CHAT_USER_ID_FIELD_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_USER_LINK_EMAIL_FIELD_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_USER_LINK_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_USER_LINKS_ON_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineObject({
  universalIdentifier: GOOGLE_CHAT_USER_LINK_OBJECT_UNIVERSAL_IDENTIFIER,
  nameSingular: 'googleChatUserLink',
  namePlural: 'googleChatUserLinks',
  labelSingular: 'Google Chat User Link',
  labelPlural: 'Google Chat User Links',
  description:
    'Links a Google Chat account to a workspace member so the app can act with the permissions of that member.',
  icon: 'IconLink',
  disabledObjectPermissionActions: [
    'canUpdateObjectRecords',
    'canSoftDeleteObjectRecords',
    'canDestroyObjectRecords',
  ],
  labelIdentifierFieldMetadataUniversalIdentifier:
    GOOGLE_CHAT_USER_LINK_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  fields: [
    {
      universalIdentifier:
        GOOGLE_CHAT_USER_LINK_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.TEXT,
      label: 'Name',
      description:
        'Display name of the Google account when the link was created',
      icon: 'IconAbc',
      name: 'name',
    },
    {
      universalIdentifier:
        GOOGLE_CHAT_USER_LINK_GOOGLE_CHAT_USER_ID_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.TEXT,
      label: 'Google Chat user ID',
      description: 'Resource name of the Google Chat user the app answers',
      icon: 'IconUser',
      name: 'googleChatUserId',
    },
    {
      universalIdentifier:
        GOOGLE_CHAT_USER_LINK_EMAIL_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.TEXT,
      label: 'Email',
      description: 'Email of the Google account when the link was created',
      icon: 'IconMail',
      name: 'email',
    },
    {
      universalIdentifier:
        GOOGLE_CHAT_USER_LINK_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.RELATION,
      label: 'Workspace member',
      description: 'Member whose permissions the app borrows',
      icon: 'IconUserCircle',
      name: 'workspaceMember',
      isNullable: true,
      relationTargetObjectMetadataUniversalIdentifier:
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workspaceMember
          .universalIdentifier,
      relationTargetFieldMetadataUniversalIdentifier:
        GOOGLE_CHAT_USER_LINKS_ON_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
      universalSettings: {
        relationType: RelationType.MANY_TO_ONE,
        onDelete: OnDeleteAction.CASCADE,
        joinColumnName: 'workspaceMemberId',
      },
    },
  ],
});
