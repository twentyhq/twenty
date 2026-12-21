import {
  defineObject,
  FieldType,
  OnDeleteAction,
  RelationType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { GOOGLE_CHAT_ASSISTANT_REQUEST_OBJECT_NAME_SINGULAR } from 'src/constants/google-chat-assistant-request-object-name-singular';
import {
  GOOGLE_CHAT_ASSISTANT_REQUEST_SPACE_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_ASSISTANT_REQUEST_ERROR_FIELD_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_ASSISTANT_REQUEST_MESSAGE_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_ASSISTANT_REQUEST_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_ASSISTANT_REQUEST_OBJECT_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_ASSISTANT_REQUEST_RESPONSE_FIELD_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_ASSISTANT_REQUEST_TEXT_FIELD_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_ASSISTANT_REQUEST_USER_ID_FIELD_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_ASSISTANT_REQUEST_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_ASSISTANT_REQUESTS_ON_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS } from 'src/logic-functions/constants/google-chat-assistant-request-status';

export default defineObject({
  universalIdentifier:
    GOOGLE_CHAT_ASSISTANT_REQUEST_OBJECT_UNIVERSAL_IDENTIFIER,
  nameSingular: GOOGLE_CHAT_ASSISTANT_REQUEST_OBJECT_NAME_SINGULAR,
  namePlural: 'googleChatAssistantRequests',
  labelSingular: 'Google Chat Assistant Request',
  labelPlural: 'Google Chat Assistant Requests',
  description:
    'A request sent to the Twenty assistant in Google Chat, with its processing status and response.',
  icon: 'IconMessage',
  labelIdentifierFieldMetadataUniversalIdentifier:
    GOOGLE_CHAT_ASSISTANT_REQUEST_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  fields: [
    {
      universalIdentifier:
        GOOGLE_CHAT_ASSISTANT_REQUEST_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.TEXT,
      label: 'Name',
      description: 'Start of the request text',
      icon: 'IconAbc',
      name: 'name',
    },
    {
      universalIdentifier:
        GOOGLE_CHAT_ASSISTANT_REQUEST_SPACE_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.TEXT,
      label: 'Google Chat space',
      description:
        'Resource name of the space or direct message the request was sent in',
      icon: 'IconMessages',
      name: 'googleChatSpaceName',
    },
    {
      universalIdentifier:
        GOOGLE_CHAT_ASSISTANT_REQUEST_MESSAGE_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.TEXT,
      label: 'Google Chat message',
      description:
        'Resource name of the message, used to record each message once',
      icon: 'IconHash',
      name: 'googleChatMessageName',
    },
    {
      universalIdentifier:
        GOOGLE_CHAT_ASSISTANT_REQUEST_USER_ID_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.TEXT,
      label: 'Google Chat user ID',
      description: 'Google Chat account that sent the request',
      icon: 'IconUser',
      name: 'googleChatUserId',
    },
    {
      universalIdentifier:
        GOOGLE_CHAT_ASSISTANT_REQUEST_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.RELATION,
      label: 'Ran as',
      description: 'Workspace member the assistant acted as',
      icon: 'IconUserCircle',
      name: 'workspaceMember',
      isNullable: true,
      relationTargetObjectMetadataUniversalIdentifier:
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workspaceMember
          .universalIdentifier,
      relationTargetFieldMetadataUniversalIdentifier:
        GOOGLE_CHAT_ASSISTANT_REQUESTS_ON_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
      universalSettings: {
        relationType: RelationType.MANY_TO_ONE,
        onDelete: OnDeleteAction.SET_NULL,
        joinColumnName: 'workspaceMemberId',
      },
    },
    {
      universalIdentifier:
        GOOGLE_CHAT_ASSISTANT_REQUEST_TEXT_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.RICH_TEXT,
      label: 'Request',
      description: 'Message text the member sent',
      icon: 'IconMessage',
      name: 'requestText',
    },
    {
      universalIdentifier:
        GOOGLE_CHAT_ASSISTANT_REQUEST_RESPONSE_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.RICH_TEXT,
      label: 'Response',
      description: 'Assistant answer posted back to Google Chat',
      icon: 'IconMessageReply',
      name: 'responseText',
    },
    {
      universalIdentifier:
        GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.SELECT,
      label: 'Status',
      description: 'Where the request is in its processing',
      icon: 'IconProgress',
      defaultValue: `'${GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.PENDING}'`,
      options: [
        {
          id: 'b1cfa8d3-1200-4d0d-81ff-608c3606c1cb',
          value: GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.PENDING,
          label: 'Pending',
          position: 0,
          color: 'gray',
        },
        {
          id: 'a65d4137-10bd-45e0-9ed4-f74b38005251',
          value: GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.PROCESSING,
          label: 'Processing',
          position: 1,
          color: 'blue',
        },
        {
          id: '6cedaf71-912d-4c0c-ac14-6c4a9ccc8f1f',
          value: GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.STILL_RUNNING,
          label: 'Still running',
          position: 2,
          color: 'orange',
        },
        {
          id: '19445938-5610-4f29-89ee-5ab13dd7f711',
          value: GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.DONE,
          label: 'Done',
          position: 3,
          color: 'green',
        },
        {
          id: '26ef8117-f369-4cfa-92e4-b69bb2fddd39',
          value: GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.FAILED,
          label: 'Failed',
          position: 4,
          color: 'red',
        },
      ],
      name: 'status',
    },
    {
      universalIdentifier:
        GOOGLE_CHAT_ASSISTANT_REQUEST_ERROR_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.TEXT,
      label: 'Error',
      description: 'Why the request failed, for admins',
      icon: 'IconAlertTriangle',
      name: 'errorMessage',
    },
  ],
});
