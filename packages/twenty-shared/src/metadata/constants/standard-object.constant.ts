import { STANDARD_OBJECT_FIELDS } from '@/metadata/constants/standard-object-fields.constant';
import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from '@/metadata/constants/standard-object-universal-identifiers.constant';
import { buildStandardObjectIndexView } from '@/metadata/utils/internal/build-standard-object-index-view.util';
import { buildStandardObjectRecordPageFieldsView } from '@/metadata/utils/internal/build-standard-object-record-page-fields-view.util';
import { type StandardObjectDefinition } from '@/metadata/types/StandardObjectDefinition';

// Never mutate an existing universal identifier, and delete one only rarely.
// Group names passed to buildStandardObjectRecordPageFieldsView MUST match the server's standard view-field-group builders.
export const STANDARD_OBJECTS = {
  attachment: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
    fields: STANDARD_OBJECT_FIELDS.attachment,
    morphIds: {
      targetMorphId: {
        morphId: STANDARD_OBJECT_FIELDS.attachment.target.universalIdentifier,
      },
    },
    indexes: {
      taskIdIndex: {
        universalIdentifier: 'b8d4f9a3-0c25-4e7b-9f6a-2d3e4c5b6f70',
      },
      noteIdIndex: {
        universalIdentifier: '9d31ea73-13b6-4e06-84ee-c66c72bf7787',
      },
      personIdIndex: {
        universalIdentifier: '55637a5a-1edc-4351-8d76-d40020bf8944',
      },
      companyIdIndex: {
        universalIdentifier: '4137ba06-184d-438f-b484-080f02a97659',
      },
      opportunityIdIndex: {
        universalIdentifier: '8cc162d1-c127-4981-878d-f78622f8f12d',
      },
      dashboardIdIndex: {
        universalIdentifier: 'c10eba2d-ff1a-4eab-9285-50481c12a003',
      },
      inboxThreadIdIndex: {
        universalIdentifier: '69857371-6ff9-48fa-a9de-db4f71593431',
      },
      messageIdIndex: {
        universalIdentifier: '83c77988-2dc4-4575-bac5-f0f50c05568e',
      },
    },
    views: {
      allAttachments: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
        fields: STANDARD_OBJECT_FIELDS.attachment,
        viewFieldNames: [
          'name',
          'file',
          'createdBy',
          'createdAt',
          'targetPerson',
          'targetCompany',
          'targetOpportunity',
          'targetTask',
          'targetNote',
          'targetDashboard',
        ],
      }),
      attachmentRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
        fields: STANDARD_OBJECT_FIELDS.attachment,
        viewFieldNames: ['createdBy', 'createdAt'],
        viewFieldGroupNames: {},
      }),
    },
  },
  blocklist: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.blocklist,
    fields: STANDARD_OBJECT_FIELDS.blocklist,
    indexes: {
      workspaceMemberIdIndex: {
        universalIdentifier: '4daf320e-74d0-4f24-a45a-af3a09d741cb',
      },
    },
    views: {
      allBlocklists: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.blocklist,
        fields: STANDARD_OBJECT_FIELDS.blocklist,
        viewFieldNames: ['handle', 'workspaceMember', 'createdAt'],
      }),
      blocklistRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.blocklist,
        fields: STANDARD_OBJECT_FIELDS.blocklist,
        viewFieldNames: ['workspaceMember', 'createdAt', 'createdBy'],
        viewFieldGroupNames: {
          general: 'General',
          system: 'System',
        },
      }),
    },
  },
  calendarChannelEventAssociation: {
    universalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarChannelEventAssociation,
    fields: STANDARD_OBJECT_FIELDS.calendarChannelEventAssociation,
    indexes: {
      calendarChannelIdIndex: {
        universalIdentifier: 'ff6b86c1-3112-4dfa-b734-c4789111a716',
      },
      calendarEventIdIndex: {
        universalIdentifier: '47a3c8d2-9f14-4b6e-8c5d-1a2b3f4e5c69',
      },
      eventExternalIdIndex: {
        universalIdentifier: 'b14d63d0-c1ab-470f-927d-9c0c05277caa',
      },
      accountOwnerIdIndex: {
        universalIdentifier: '740776d1-fe14-41b9-80b9-11c610765f0c',
      },
    },
    views: {
      allCalendarChannelEventAssociations: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarChannelEventAssociation,
        fields: STANDARD_OBJECT_FIELDS.calendarChannelEventAssociation,
        viewFieldNames: [
          'calendarChannelId',
          'calendarEvent',
          'eventExternalId',
          'createdAt',
        ],
      }),
      calendarChannelEventAssociationRecordPageFields:
        buildStandardObjectRecordPageFieldsView({
          objectUniversalIdentifier:
            STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarChannelEventAssociation,
          fields: STANDARD_OBJECT_FIELDS.calendarChannelEventAssociation,
          viewFieldNames: [
            'calendarChannelId',
            'calendarEvent',
            'eventExternalId',
            'createdAt',
            'createdBy',
          ],
          viewFieldGroupNames: {
            general: 'General',
            system: 'System',
          },
        }),
    },
  },
  calendarEventParticipant: {
    universalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEventParticipant,
    fields: STANDARD_OBJECT_FIELDS.calendarEventParticipant,
    indexes: {
      calendarEventIdIndex: {
        universalIdentifier: 'c458ad97-8b95-43de-9003-88eb68576049',
      },
      personIdIndex: {
        universalIdentifier: '30e9b75a-881f-4a85-aaf1-f2d2464be1cf',
      },
      workspaceMemberIdIndex: {
        universalIdentifier: '898aa202-428f-4a7a-a3b3-8f0a17a6658e',
      },
    },
    views: {
      allCalendarEventParticipants: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEventParticipant,
        fields: STANDARD_OBJECT_FIELDS.calendarEventParticipant,
        viewFieldNames: [
          'calendarEvent',
          'handle',
          'displayName',
          'isOrganizer',
          'responseStatus',
          'person',
          'workspaceMember',
          'createdAt',
        ],
      }),
      calendarEventParticipantRecordPageFields:
        buildStandardObjectRecordPageFieldsView({
          objectUniversalIdentifier:
            STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEventParticipant,
          fields: STANDARD_OBJECT_FIELDS.calendarEventParticipant,
          viewFieldNames: [
            'calendarEvent',
            'handle',
            'displayName',
            'isOrganizer',
            'responseStatus',
            'person',
            'workspaceMember',
            'createdAt',
            'createdBy',
          ],
          viewFieldGroupNames: {
            general: 'General',
            system: 'System',
          },
        }),
    },
  },
  calendarEvent: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEvent,
    fields: STANDARD_OBJECT_FIELDS.calendarEvent,
    indexes: {
      iCalUidIndex: {
        universalIdentifier: 'e38d1418-f994-4f0d-b0cd-41d4da240ea0',
      },
    },
    views: {
      allCalendarEvents: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEvent,
        fields: STANDARD_OBJECT_FIELDS.calendarEvent,
        viewFieldNames: [
          'title',
          'startsAt',
          'endsAt',
          'isFullDay',
          'location',
          'conferenceLink',
          'isCanceled',
          'createdAt',
        ],
      }),
      calendarEventRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEvent,
        fields: STANDARD_OBJECT_FIELDS.calendarEvent,
        viewFieldNames: [
          'title',
          'startsAt',
          'endsAt',
          'isFullDay',
          'isCanceled',
          'conferenceLink',
          'location',
          'description',
          'calendarEventTargets',
          'externalCreatedAt',
          'externalUpdatedAt',
          'iCalUid',
          'conferenceSolution',
        ],
        viewFieldGroupNames: {
          general: 'General',
          system: 'System',
        },
      }),
    },
  },
  calendarEventTarget: {
    universalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEventTarget,
    fields: STANDARD_OBJECT_FIELDS.calendarEventTarget,
    morphIds: {
      targetMorphId: {
        morphId:
          STANDARD_OBJECT_FIELDS.calendarEventTarget.target.universalIdentifier,
      },
    },
    indexes: {
      calendarEventIdIndex: {
        universalIdentifier: 'ce1c180c-0236-4673-ad1d-359dddf59f93',
      },
      personIdIndex: {
        universalIdentifier: 'f151bc84-ba45-40cb-b064-02ef359ac17b',
      },
      companyIdIndex: {
        universalIdentifier: '30413277-505d-4f08-be38-a56257460f9f',
      },
      opportunityIdIndex: {
        universalIdentifier: '7920092d-281f-473a-8ea4-53c209b36a37',
      },
      calendarEventPersonUniqueIndex: {
        universalIdentifier: '15b9e394-d451-4186-aaf0-612f6be1ea91',
      },
      calendarEventCompanyUniqueIndex: {
        universalIdentifier: '3fa22398-6e7d-47a5-95eb-4971f9d62135',
      },
      calendarEventOpportunityUniqueIndex: {
        universalIdentifier: 'c8183b17-5dfe-4e02-8d9d-aef8e54ef07d',
      },
    },
    views: {},
  },
  call: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.call,
    fields: STANDARD_OBJECT_FIELDS.call,
    indexes: {
      externalIdIndex: {
        universalIdentifier: 'dab9ba51-b111-41a6-8b99-73677a955d3a',
      },
    },
    views: {
      allCalls: buildStandardObjectIndexView({
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.call,
        fields: STANDARD_OBJECT_FIELDS.call,
        viewFieldNames: [
          'title',
          'direction',
          'status',
          'outcome',
          'startedAt',
          'endedAt',
          'callParticipants',
          'callTargets',
        ],
      }),
      callRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.call,
        fields: STANDARD_OBJECT_FIELDS.call,
        viewFieldNames: [
          'title',
          'direction',
          'status',
          'outcome',
          'startedAt',
          'answeredAt',
          'endedAt',
          'callTargets',
          'externalId',
          'createdAt',
          'createdBy',
        ],
        viewFieldGroupNames: {
          general: 'General',
          system: 'System',
        },
      }),
    },
  },
  callParticipant: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callParticipant,
    fields: STANDARD_OBJECT_FIELDS.callParticipant,
    indexes: {
      callIdIndex: {
        universalIdentifier: 'c50d4060-3605-4c8e-a5c5-2de9509adbbb',
      },
      personIdIndex: {
        universalIdentifier: '6e091290-9d58-4b50-82bb-182acdc1f797',
      },
      workspaceMemberIdIndex: {
        universalIdentifier: 'cfadeecc-cc33-4db1-ad56-0ba3d59620ac',
      },
    },
    views: {
      allCallParticipants: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callParticipant,
        fields: STANDARD_OBJECT_FIELDS.callParticipant,
        viewFieldNames: [
          'handle',
          'displayName',
          'call',
          'role',
          'person',
          'workspaceMember',
          'createdAt',
        ],
      }),
      callParticipantRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callParticipant,
        fields: STANDARD_OBJECT_FIELDS.callParticipant,
        viewFieldNames: [
          'displayName',
          'handle',
          'call',
          'role',
          'person',
          'workspaceMember',
          'createdAt',
          'createdBy',
        ],
        viewFieldGroupNames: {
          general: 'General',
          system: 'System',
        },
      }),
    },
  },
  callTarget: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callTarget,
    fields: STANDARD_OBJECT_FIELDS.callTarget,
    morphIds: {
      targetMorphId: {
        morphId: STANDARD_OBJECT_FIELDS.callTarget.target.universalIdentifier,
      },
    },
    indexes: {
      callIdIndex: {
        universalIdentifier: '4ab7e748-9b78-41c7-8aac-1132648ca04c',
      },
      personIdIndex: {
        universalIdentifier: 'daa559f3-cad6-4a9a-a86c-7421bf73b08f',
      },
      companyIdIndex: {
        universalIdentifier: '02f26faa-121b-47f4-9c4b-d052190b6cbc',
      },
      opportunityIdIndex: {
        universalIdentifier: 'dde453cb-5d63-4f4e-ab03-648386409026',
      },
      callPersonUniqueIndex: {
        universalIdentifier: 'c1717b4a-b010-44a4-8535-f48d02e30979',
      },
      callCompanyUniqueIndex: {
        universalIdentifier: 'dcc50f48-5f0e-4f9a-88c0-ad7bca856302',
      },
      callOpportunityUniqueIndex: {
        universalIdentifier: 'd30e8e85-2c24-4cf8-b058-0cd74bdee87b',
      },
    },
    views: {},
  },
  callRecording: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callRecording,
    fields: STANDARD_OBJECT_FIELDS.callRecording,
    indexes: {
      calendarEventIdIndex: {
        universalIdentifier: '8be3cc47-9352-4a1b-ad19-bb186bc0865d',
      },
      callIdIndex: {
        universalIdentifier: '6a1d5e91-a8d2-4d7b-960d-2e01a063f68b',
      },
    },
    views: {
      allCallRecordings: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callRecording,
        fields: STANDARD_OBJECT_FIELDS.callRecording,
        viewFieldNames: [
          'status',
          'recordingRequestStatus',
          'title',
          'startedAt',
        ],
      }),
      callRecordingRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callRecording,
        fields: STANDARD_OBJECT_FIELDS.callRecording,
        viewFieldNames: [
          'title',
          'status',
          'recordingRequestStatus',
          'startedAt',
          'endedAt',
          'video',
          'audio',
          'transcript',
          'summary',
        ],
        viewFieldGroupNames: {
          general: 'General',
        },
      }),
    },
  },
  company: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
    fields: STANDARD_OBJECT_FIELDS.company,
    indexes: {
      accountOwnerIdIndex: {
        universalIdentifier: 'ec2ebfc9-0c9b-4597-a87d-aa295e2d8bfe',
      },
      domainNameUniqueIndex: {
        universalIdentifier: 'dd300c61-f422-467a-91f4-de4f83c4175b',
      },
      searchVectorGinIndex: {
        universalIdentifier: 'c3eb62df-2cc1-4cc3-b7aa-e96a4d65c633',
      },
    },
    views: {
      allCompanies: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
        fields: STANDARD_OBJECT_FIELDS.company,
        viewFieldNames: [
          'name',
          'domainName',
          'createdBy',
          'accountOwner',
          'createdAt',
          'linkedinLink',
          'address',
        ],
      }),
      companyRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
        fields: STANDARD_OBJECT_FIELDS.company,
        viewFieldNames: [
          'domainName',
          'accountOwner',
          'annualRevenue',
          'linkedinLink',
          'address',
          'createdAt',
          'createdBy',
          'updatedAt',
          'updatedBy',
          'people',
          'taskTargets',
          'noteTargets',
          'opportunities',
          'attachments',
          'timelineActivities',
        ],
        viewFieldGroupNames: {
          general: 'General',
          business: 'Business',
          contact: 'Contact',
          system: 'System',
        },
      }),
    },
  },
  dashboard: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.dashboard,
    fields: STANDARD_OBJECT_FIELDS.dashboard,
    indexes: {
      searchVectorGinIndex: {
        universalIdentifier: 'e69f71aa-de0f-4b70-845f-7a8369c47928',
      },
    },
    views: {
      allDashboards: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.dashboard,
        fields: STANDARD_OBJECT_FIELDS.dashboard,
        viewFieldNames: ['title', 'createdBy', 'createdAt', 'updatedAt'],
      }),
    },
  },
  messageCampaign: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageCampaign,
    fields: STANDARD_OBJECT_FIELDS.messageCampaign,
    indexes: {
      unsubscribeTopicIdIndex: {
        universalIdentifier: 'efe8c20e-d12b-4475-969e-e86e0bbfe444',
      },
      listIdIndex: {
        universalIdentifier: '17bffd6a-714a-458d-a547-f9e2183d9520',
      },
      searchVectorGinIndex: {
        universalIdentifier: '975823ad-9b97-4f39-b2c7-fbd7d77f4bd1',
      },
    },
    views: {
      allMessageCampaigns: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageCampaign,
        fields: STANDARD_OBJECT_FIELDS.messageCampaign,
        viewFieldNames: [
          'name',
          'subject',
          'status',
          'list',
          'fromAddress',
          'scheduledAt',
          'sentAt',
          'recipients',
          'createdAt',
        ],
      }),
      messageCampaignList: {
        universalIdentifier: '99ca5417-e5e0-4fd4-8e64-67acd7b21e25',
        viewFields: {
          name: {
            universalIdentifier: 'fcda0c3b-7ee3-40dd-b280-da3ff4da5452',
          },
          subject: {
            universalIdentifier: '700087d2-bd10-4ab9-b8a9-b0710146927c',
          },
          status: {
            universalIdentifier: 'ff29b192-5a52-42a1-8a1e-1a03d26f5464',
          },
          list: {
            universalIdentifier: '8e28bc70-eaa0-4768-bb13-606571e65ac8',
          },
          fromAddress: {
            universalIdentifier: 'b9798ecc-de06-4717-8b42-057181437dbc',
          },
          scheduledAt: {
            universalIdentifier: 'caba5417-964d-416c-a5a9-b64ef71e5964',
          },
          sentAt: {
            universalIdentifier: '9d546249-b029-4b01-8389-65a88ae583c8',
          },
          recipients: {
            universalIdentifier: 'e065a2d1-1352-4869-b527-58e3c37557c0',
          },
          createdAt: {
            universalIdentifier: '27548f0a-5ed4-4412-b23a-718b99eb697e',
          },
        },
      },
      messageCampaignRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageCampaign,
        fields: STANDARD_OBJECT_FIELDS.messageCampaign,
        viewFieldNames: [
          'status',
          'scheduledAt',
          'sentAt',
          'sentCount',
          'deliveredCount',
          'failedCount',
          'skippedCount',
          'bouncedCount',
          'complainedCount',
          'uniqueClickCount',
          'clickRate',
          'uniqueOpenCount',
          'openRate',
        ],
        viewFieldGroupNames: {
          stats: 'Stats',
        },
      }),
    },
  },
  messageList: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageList,
    fields: STANDARD_OBJECT_FIELDS.messageList,
    indexes: {
      searchVectorGinIndex: {
        universalIdentifier: '8e205171-ed74-4620-b7d2-674aab85033a',
      },
    },
    views: {
      allMessageLists: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageList,
        fields: STANDARD_OBJECT_FIELDS.messageList,
        viewFieldNames: [
          'name',
          'description',
          'members',
          'campaigns',
          'createdAt',
        ],
      }),
    },
  },
  messageListMember: {
    universalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageListMember,
    fields: STANDARD_OBJECT_FIELDS.messageListMember,
    indexes: {
      listIdIndex: {
        universalIdentifier: '61188470-6dcb-4b2a-b1a9-baeb688bccae',
      },
      personListUniqueIndex: {
        universalIdentifier: 'e5497dc2-1d72-418c-a389-a0645ca0195a',
      },
    },
    views: {
      allMessageListMembers: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageListMember,
        fields: STANDARD_OBJECT_FIELDS.messageListMember,
        viewFieldNames: ['id', 'person', 'list', 'createdAt'],
      }),
    },
  },
  messageChannelMessageAssociation: {
    universalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageChannelMessageAssociation,
    fields: STANDARD_OBJECT_FIELDS.messageChannelMessageAssociation,
    indexes: {
      messageChannelIdIndex: {
        universalIdentifier: '9894f9a3-0225-4e7b-9f6a-23d4e2576784',
      },
      messageIdIndex: {
        universalIdentifier: '9bb24d40-60dd-4beb-8c64-a74e8c67f9ee',
      },
      messageChannelIdMessageIdUniqueIndex: {
        universalIdentifier: '1b86ece8-7ce3-4df3-8771-fd4b5d45b2f2',
      },
      accountOwnerIdIndex: {
        universalIdentifier: '0797b417-8f87-4df1-b838-d85fbb663110',
      },
    },
    views: {
      allMessageChannelMessageAssociations: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageChannelMessageAssociation,
        fields: STANDARD_OBJECT_FIELDS.messageChannelMessageAssociation,
        viewFieldNames: [
          'messageChannelId',
          'message',
          'messageExternalId',
          'direction',
          'createdAt',
        ],
      }),
      messageChannelMessageAssociationRecordPageFields:
        buildStandardObjectRecordPageFieldsView({
          objectUniversalIdentifier:
            STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageChannelMessageAssociation,
          fields: STANDARD_OBJECT_FIELDS.messageChannelMessageAssociation,
          viewFieldNames: [
            'messageChannelId',
            'message',
            'messageExternalId',
            'direction',
            'createdAt',
            'createdBy',
          ],
          viewFieldGroupNames: {
            general: 'General',
            system: 'System',
          },
        }),
    },
  },
  messageChannelMessageAssociationMessageFolder: {
    universalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageChannelMessageAssociationMessageFolder,
    fields:
      STANDARD_OBJECT_FIELDS.messageChannelMessageAssociationMessageFolder,
    indexes: {
      messageChannelMessageAssociationIdIndex: {
        universalIdentifier: '8e6038aa-1f79-4a84-87b5-f33caa172e98',
      },
      messageFolderIdIndex: {
        universalIdentifier: '905299c3-ca81-435d-901c-f68b87562516',
      },
      messageChannelMessageAssociationIdMessageFolderIdUniqueIndex: {
        universalIdentifier: 'a3de1788-5dff-4849-ac5a-0dabe5fab216',
      },
    },
    views: {
      allMessageChannelMessageAssociationMessageFolders:
        buildStandardObjectIndexView({
          objectUniversalIdentifier:
            STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageChannelMessageAssociationMessageFolder,
          fields:
            STANDARD_OBJECT_FIELDS.messageChannelMessageAssociationMessageFolder,
          viewFieldNames: [
            'messageChannelMessageAssociation',
            'messageFolderId',
            'createdAt',
          ],
        }),
      messageChannelMessageAssociationMessageFolderRecordPageFields:
        buildStandardObjectRecordPageFieldsView({
          objectUniversalIdentifier:
            STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageChannelMessageAssociationMessageFolder,
          fields:
            STANDARD_OBJECT_FIELDS.messageChannelMessageAssociationMessageFolder,
          viewFieldNames: [
            'messageChannelMessageAssociation',
            'messageFolderId',
            'createdAt',
            'createdBy',
          ],
          viewFieldGroupNames: {
            general: 'General',
            system: 'System',
          },
        }),
    },
  },
  messageParticipant: {
    universalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageParticipant,
    fields: STANDARD_OBJECT_FIELDS.messageParticipant,
    indexes: {
      messageIdIndex: {
        universalIdentifier: 'ab0863ba-f95e-493c-b86c-56e1bc7e5bc2',
      },
      personIdIndex: {
        universalIdentifier: 'df805c2e-3bfe-4d51-8309-75e5eb4052fe',
      },
      workspaceMemberIdIndex: {
        universalIdentifier: 'ce1e3a9e-afe9-439d-abb7-6cc98a6fa405',
      },
      messageCampaignIdIndex: {
        universalIdentifier: 'e9bcdd77-cc8b-4532-833c-124dfdc8e5ff',
      },
    },
    views: {
      allMessageParticipants: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageParticipant,
        fields: STANDARD_OBJECT_FIELDS.messageParticipant,
        viewFieldNames: [
          'message',
          'role',
          'handle',
          'displayName',
          'person',
          'workspaceMember',
          'createdAt',
        ],
      }),
      messageParticipantRecordPageFields:
        buildStandardObjectRecordPageFieldsView({
          objectUniversalIdentifier:
            STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageParticipant,
          fields: STANDARD_OBJECT_FIELDS.messageParticipant,
          viewFieldNames: [
            'message',
            'role',
            'displayName',
            'person',
            'workspaceMember',
            'createdAt',
            'createdBy',
          ],
          viewFieldGroupNames: {
            general: 'General',
            system: 'System',
          },
        }),
    },
  },
  messageThread: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageThread,
    fields: STANDARD_OBJECT_FIELDS.messageThread,
    indexes: {},
    views: {
      allMessageThreads: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageThread,
        fields: STANDARD_OBJECT_FIELDS.messageThread,
        viewFieldNames: ['subject', 'messages', 'updatedAt', 'createdAt'],
      }),
    },
  },
  messageThreadTarget: {
    universalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageThreadTarget,
    fields: STANDARD_OBJECT_FIELDS.messageThreadTarget,
    morphIds: {
      targetMorphId: {
        morphId:
          STANDARD_OBJECT_FIELDS.messageThreadTarget.target.universalIdentifier,
      },
    },
    indexes: {
      messageThreadIdIndex: {
        universalIdentifier: '222fdd8b-0863-4f2a-816a-29745537b6b6',
      },
      personIdIndex: {
        universalIdentifier: '280ee419-ac3c-4599-bd62-3e5cb268342c',
      },
      companyIdIndex: {
        universalIdentifier: 'b98005e4-3811-41b6-82d0-3ccd27757eba',
      },
      opportunityIdIndex: {
        universalIdentifier: '7679ee05-cf6c-40a7-9ee6-c3e8053caca5',
      },
      messageThreadPersonUniqueIndex: {
        universalIdentifier: '087f97cb-8c3c-4ea1-9556-933acde6c83b',
      },
      messageThreadCompanyUniqueIndex: {
        universalIdentifier: '30d4f1af-8b6f-4685-802f-8a7cf29f318b',
      },
      messageThreadOpportunityUniqueIndex: {
        universalIdentifier: '1dc0e37e-afb1-4e90-90b4-052374126a6a',
      },
    },
    views: {},
  },
  message: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.message,
    fields: STANDARD_OBJECT_FIELDS.message,
    indexes: {
      messageThreadIdIndex: {
        universalIdentifier: '7a05b45e-7aa6-4a7e-9bbc-299cbed53c96',
      },
      messageCampaignIdIndex: {
        universalIdentifier: '79e777ca-7008-46c5-b3a6-3108b7c7dfb6',
      },
      headerMessageIdIndex: {
        universalIdentifier: '0904b3e4-6052-4a8d-bf41-f12a27c7e34a',
      },
    },
    views: {
      allMessages: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.message,
        fields: STANDARD_OBJECT_FIELDS.message,
        viewFieldNames: [
          'subject',
          'messageThread',
          'messageParticipants',
          'receivedAt',
          'headerMessageId',
          'text',
          'createdAt',
        ],
      }),
      messageRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.message,
        fields: STANDARD_OBJECT_FIELDS.message,
        viewFieldNames: [
          'messageThread',
          'messageParticipants',
          'receivedAt',
          'text',
          'headerMessageId',
          'createdAt',
          'createdBy',
        ],
        viewFieldGroupNames: {
          general: 'General',
          system: 'System',
        },
      }),
    },
  },
  note: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.note,
    fields: STANDARD_OBJECT_FIELDS.note,
    indexes: {
      searchVectorGinIndex: {
        universalIdentifier: '8183c8d2-9114-4b6e-8c5d-12a3b14a5a13',
      },
    },
    views: {
      allNotes: buildStandardObjectIndexView({
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.note,
        fields: STANDARD_OBJECT_FIELDS.note,
        viewFieldNames: [
          'title',
          'noteTargets',
          'bodyV2',
          'createdBy',
          'createdAt',
        ],
      }),
      noteRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.note,
        fields: STANDARD_OBJECT_FIELDS.note,
        viewFieldNames: ['noteTargets', 'attachments', 'timelineActivities'],
        viewFieldGroupNames: {
          general: 'General',
        },
      }),
    },
  },
  noteTarget: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.noteTarget,
    fields: STANDARD_OBJECT_FIELDS.noteTarget,
    morphIds: {
      targetMorphId: {
        morphId: STANDARD_OBJECT_FIELDS.noteTarget.target.universalIdentifier,
      },
    },
    indexes: {
      noteIdIndex: {
        universalIdentifier: '9294d9e3-0225-4c7f-9d6e-23b4c25b6b24',
      },
      personIdIndex: {
        universalIdentifier: '7c069dc0-e83b-4cd5-aaa2-cac7f3e00d80',
      },
      companyIdIndex: {
        universalIdentifier: '2d83909a-a383-4e82-b00a-8b7739f3f906',
      },
      opportunityIdIndex: {
        universalIdentifier: '0d1a59b4-cc87-4b7d-804a-656e8504f371',
      },
      notePersonUniqueIndex: {
        universalIdentifier: '29be76d1-ff4f-4f0f-b05c-f679a234e90a',
      },
      noteCompanyUniqueIndex: {
        universalIdentifier: 'e3b92659-04cf-4496-8fd4-4f32c747c26a',
      },
      noteOpportunityUniqueIndex: {
        universalIdentifier: '58002741-8aa7-4812-b7af-f4cf98dd2433',
      },
    },
    views: {
      allNoteTargets: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.noteTarget,
        fields: STANDARD_OBJECT_FIELDS.noteTarget,
        viewFieldNames: [
          'id',
          'note',
          'targetPerson',
          'targetCompany',
          'targetOpportunity',
        ],
      }),
    },
  },
  opportunity: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
    fields: STANDARD_OBJECT_FIELDS.opportunity,
    indexes: {
      pointOfContactIdIndex: {
        universalIdentifier: 'b8c2a673-a981-4357-a43d-313a358e4daa',
      },
      companyIdIndex: {
        universalIdentifier: 'e161072d-37b1-477a-b944-ef0d65289574',
      },
      stageIndex: {
        universalIdentifier: 'ae60d580-b562-44f2-a24d-7b8040063f83',
      },
      searchVectorGinIndex: {
        universalIdentifier: 'f53fdd28-a26b-47ba-81b5-6813ad622720',
      },
    },
    views: {
      allOpportunities: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
        fields: STANDARD_OBJECT_FIELDS.opportunity,
        viewFieldNames: [
          'name',
          'amount',
          'createdBy',
          'closeDate',
          'company',
          'pointOfContact',
        ],
      }),
      byStage: {
        universalIdentifier: '20202020-a004-4a04-8a04-0aa0b1ca1ba0',
        viewFields: {
          name: {
            universalIdentifier: '20202020-af04-4a04-8a04-0aa0b2ca2baf',
          },
          amount: {
            universalIdentifier: '20202020-af04-4a04-8a04-0aa0b2ca2bb0',
          },
          createdBy: {
            universalIdentifier: '20202020-af04-4a04-8a04-0aa0b2ca2bb1',
          },
          closeDate: {
            universalIdentifier: '20202020-af04-4a04-8a04-0aa0b2ca2bb2',
          },
          company: {
            universalIdentifier: '20202020-af04-4a04-8a04-0aa0b2ca2bb3',
          },
          pointOfContact: {
            universalIdentifier: '20202020-af04-4a04-8a04-0aa0b2ca2bb4',
          },
        },
        viewGroups: {
          new: {
            universalIdentifier: '20202020-af14-4a04-8a04-0aa0b2ca2bf1',
          },
          screening: {
            universalIdentifier: '20202020-af14-4a04-8a04-0aa0b2ca2bf2',
          },
          meeting: {
            universalIdentifier: '20202020-af14-4a04-8a04-0aa0b2ca2bf3',
          },
          proposal: {
            universalIdentifier: '20202020-af14-4a04-8a04-0aa0b2ca2bf4',
          },
          customer: {
            universalIdentifier: '20202020-af14-4a04-8a04-0aa0b2ca2bf5',
          },
        },
      },
      opportunityRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
        fields: STANDARD_OBJECT_FIELDS.opportunity,
        viewFieldNames: [
          'amount',
          'closeDate',
          'stage',
          'company',
          'pointOfContact',
          'owner',
          'createdAt',
          'createdBy',
          'updatedAt',
          'updatedBy',
          'taskTargets',
          'noteTargets',
          'attachments',
          'timelineActivities',
        ],
        viewFieldGroupNames: {
          deal: 'Deal',
          relations: 'Relations',
          system: 'System',
        },
      }),
    },
  },
  person: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
    fields: STANDARD_OBJECT_FIELDS.person,
    indexes: {
      companyIdIndex: {
        universalIdentifier: '8a265a5c-d3ae-47dc-bdf9-b42cfa2ba639',
      },
      emailsUniqueIndex: {
        universalIdentifier: '8183a8b2-9114-4f6c-8a5b-12e3f14e5e13',
      },
      searchVectorGinIndex: {
        universalIdentifier: '9294b9c3-0225-4a7d-9b6c-23f4a25f6f24',
      },
    },
    views: {
      allPeople: buildStandardObjectIndexView({
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
        fields: STANDARD_OBJECT_FIELDS.person,
        viewFieldNames: [
          'name',
          'emails',
          'createdBy',
          'company',
          'phones',
          'createdAt',
          'jobTitle',
          'linkedinLink',
        ],
      }),
      personRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
        fields: STANDARD_OBJECT_FIELDS.person,
        viewFieldNames: [
          'emails',
          'phones',
          'company',
          'jobTitle',
          'linkedinLink',
          'avatarUrl',
          'createdAt',
          'createdBy',
          'updatedAt',
          'updatedBy',
          'avatarFile',
          'pointOfContactForOpportunities',
          'taskTargets',
          'noteTargets',
          'attachments',
          'messageParticipants',
          'calendarEventParticipants',
          'timelineActivities',
        ],
        viewFieldGroupNames: {
          general: 'General',
          work: 'Work',
          social: 'Social',
          system: 'System',
        },
      }),
      messageListRecordPageMembers: {
        universalIdentifier: 'bef79e8e-9ef3-4458-81ed-78a299e2566f',
        viewFields: {
          name: {
            universalIdentifier: 'a4f0d7b4-3956-44a6-8bb2-df45a699609b',
          },
          emails: {
            universalIdentifier: '180e9cbb-34c2-4e27-8648-2915be88a50e',
          },
          company: {
            universalIdentifier: '3db54119-df4d-449b-91c9-22fca1e5d599',
          },
        },
        viewFilters: {
          listMembershipsListIsCurrentRecord: {
            universalIdentifier: '256dceea-a9b5-42b7-8461-a6ce62e7fa6c',
          },
        },
      },
    },
  },
  accessGroup: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.accessGroup,
    fields: STANDARD_OBJECT_FIELDS.accessGroup,
    indexes: {
      roleIdIndex: {
        universalIdentifier: '933f2eee-0856-46fd-b144-ffd4bad7e9c8',
      },
      groupHashUniqueIndex: {
        universalIdentifier: 'dcb0d254-43ae-442e-9223-8ac052eddb28',
      },
      objectMetadataIdIndex: {
        universalIdentifier: '60e48c2a-a3db-4f11-b25b-49c7e8a385bc',
      },
    },
    views: {},
  },
  recordShare: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.recordShare,
    fields: STANDARD_OBJECT_FIELDS.recordShare,
    indexes: {
      recordPrincipalCauseSourceUniqueIndex: {
        universalIdentifier: '4580f104-47a7-4110-87a8-26cb6f63ce7b',
      },
      principalIdIndex: {
        universalIdentifier: '66fbc3d2-6126-4e29-a306-dbe9995bf062',
      },
      sourceIdIndex: {
        universalIdentifier: '21b84593-c647-40ce-bdf4-a8b4ac658f57',
      },
    },
    views: {},
  },
  shortLink: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.shortLink,
    fields: STANDARD_OBJECT_FIELDS.shortLink,
    indexes: {
      templateAndResolvedUrlHashUniqueIndex: {
        universalIdentifier: 'b1330e3c-bd74-4bd1-a9dc-1ecefe41f199',
      },
    },
    views: {},
  },
  task: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task,
    fields: STANDARD_OBJECT_FIELDS.task,
    indexes: {
      assigneeIdIndex: {
        universalIdentifier: 'f48fa3b1-0cec-44da-a9e5-f8a5e766637e',
      },
      searchVectorGinIndex: {
        universalIdentifier: 'a86b32b3-01d3-4302-a152-8b7f247db7b4',
      },
    },
    views: {
      allTasks: buildStandardObjectIndexView({
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task,
        fields: STANDARD_OBJECT_FIELDS.task,
        viewFieldNames: [
          'title',
          'status',
          'taskTargets',
          'createdBy',
          'dueAt',
          'assignee',
          'bodyV2',
          'createdAt',
        ],
      }),
      assignedToMe: {
        universalIdentifier: '20202020-a007-4a07-8a07-ba5ca551aaed',
        viewFields: {
          title: {
            universalIdentifier: '20202020-af07-4a07-8a07-ba5ca551aaed',
          },
          taskTargets: {
            universalIdentifier: '20202020-af07-4a07-8a07-ba5ca551aaee',
          },
          createdBy: {
            universalIdentifier: '20202020-af07-4a07-8a07-ba5ca551aaef',
          },
          dueAt: {
            universalIdentifier: '20202020-af07-4a07-8a07-ba5ca551aaf0',
          },
          assignee: {
            universalIdentifier: '20202020-af07-4a07-8a07-ba5ca551aaf1',
          },
          bodyV2: {
            universalIdentifier: '20202020-af07-4a07-8a07-ba5ca551aaf2',
          },
          createdAt: {
            universalIdentifier: '20202020-af07-4a07-8a07-ba5ca551aaf3',
          },
        },
        viewFilters: {
          assigneeIsMe: {
            universalIdentifier: '20202020-af17-4a07-8a07-ba5ca551abf1',
          },
        },
        viewGroups: {
          todo: {
            universalIdentifier: '20202020-af17-4a07-8a07-ba5ca551abf2',
          },
          inProgress: {
            universalIdentifier: '20202020-af17-4a07-8a07-ba5ca551abf3',
          },
          done: {
            universalIdentifier: '20202020-af17-4a07-8a07-ba5ca551abf4',
          },
          empty: {
            universalIdentifier: '20202020-af17-4a07-8a07-ba5ca551abf5',
          },
        },
      },
      byStatus: {
        universalIdentifier: '20202020-a008-4a08-8a08-ba5cba51aba5',
        viewFields: {
          title: {
            universalIdentifier: '20202020-af08-4a08-8a08-ba5cba5babf0',
          },
          status: {
            universalIdentifier: '20202020-af08-4a08-8a08-ba5cba5babf1',
          },
          dueAt: {
            universalIdentifier: '20202020-af08-4a08-8a08-ba5cba5babf2',
          },
          assignee: {
            universalIdentifier: '20202020-af08-4a08-8a08-ba5cba5babf3',
          },
          createdAt: {
            universalIdentifier: '20202020-af08-4a08-8a08-ba5cba5babf4',
          },
        },
        viewGroups: {
          todo: {
            universalIdentifier: '20202020-af18-4a08-8a08-ba5cba5bbf01',
          },
          inProgress: {
            universalIdentifier: '20202020-af18-4a08-8a08-ba5cba5bbf02',
          },
          done: {
            universalIdentifier: '20202020-af18-4a08-8a08-ba5cba5bbf03',
          },
        },
      },
      taskRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task,
        fields: STANDARD_OBJECT_FIELDS.task,
        viewFieldNames: [
          'dueAt',
          'status',
          'assignee',
          'taskTargets',
          'attachments',
          'timelineActivities',
        ],
        viewFieldGroupNames: {
          general: 'General',
        },
      }),
    },
  },
  taskTarget: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.taskTarget,
    fields: STANDARD_OBJECT_FIELDS.taskTarget,
    morphIds: {
      targetMorphId: {
        morphId: STANDARD_OBJECT_FIELDS.taskTarget.target.universalIdentifier,
      },
    },
    indexes: {
      taskIdIndex: {
        universalIdentifier: 'c882f7a4-b025-4d32-aa26-5ef2595bdbf9',
      },
      personIdIndex: {
        universalIdentifier: 'b7d305d1-6fae-4ed6-9bdc-354fe9032c0e',
      },
      companyIdIndex: {
        universalIdentifier: 'c0af54c7-751b-4bb2-b102-677cc4e47402',
      },
      opportunityIdIndex: {
        universalIdentifier: '6942e0ba-90f6-4c33-bf40-7f00b1ec35ab',
      },
      taskPersonUniqueIndex: {
        universalIdentifier: '4adf4d5a-ad69-4c5c-bc62-2807816b3aa8',
      },
      taskCompanyUniqueIndex: {
        universalIdentifier: '637dce5e-f609-49f4-89e3-c0ef9e330d3a',
      },
      taskOpportunityUniqueIndex: {
        universalIdentifier: 'eb5422ff-7a41-48d2-a2df-3de1cbf7bced',
      },
    },
    views: {
      allTaskTargets: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.taskTarget,
        fields: STANDARD_OBJECT_FIELDS.taskTarget,
        viewFieldNames: [
          'id',
          'task',
          'targetPerson',
          'targetCompany',
          'targetOpportunity',
        ],
      }),
    },
  },
  timelineActivity: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
    fields: STANDARD_OBJECT_FIELDS.timelineActivity,
    morphIds: {
      targetMorphId: {
        morphId:
          STANDARD_OBJECT_FIELDS.timelineActivity.target.universalIdentifier,
      },
    },
    indexes: {
      workspaceMemberIdIndex: {
        universalIdentifier: '5e0b2391-85ca-4a66-aef4-52d74245bec2',
      },
      personIdIndex: {
        universalIdentifier: '3e89a914-7bec-47bd-9cf9-743c6b83d001',
      },
      companyIdIndex: {
        universalIdentifier: '8183e8f2-9114-4d6a-8e5f-12c3d14c5c13',
      },
      opportunityIdIndex: {
        universalIdentifier: '9294f9a3-0225-4e7b-9f6a-23d4e25d6d24',
      },
      noteIdIndex: {
        universalIdentifier: '995db1d8-0d3e-40f7-b0eb-5e6897bc9966',
      },
      taskIdIndex: {
        universalIdentifier: '609cf622-86ef-48d1-812b-e1cab610a46c',
      },
      workflowRunIdIndex: {
        universalIdentifier: '1a2bd046-7c23-4e0a-9f8a-c3ca3a16d3b9',
      },
      dashboardIdIndex: {
        universalIdentifier: 'e8821da9-728d-470a-bf5b-5a981fff7880',
      },
      messageListIdIndex: {
        universalIdentifier: 'a251f71a-c698-4526-8817-0e7c803c158e',
      },
      messageCampaignIdIndex: {
        universalIdentifier: 'e808e721-91cc-4b9b-b24b-806d64b4d5e2',
      },
      linkedRecordIdIndex: {
        universalIdentifier: '00e9bf50-0e98-4105-8cb7-31c94995ff55',
      },
    },
    views: {
      allTimelineActivities: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
        fields: STANDARD_OBJECT_FIELDS.timelineActivity,
        viewFieldNames: [
          'linkedRecordCachedName',
          'happensAt',
          'workspaceMember',
          'targetPerson',
          'targetCompany',
          'targetOpportunity',
          'targetTask',
          'targetNote',
          'targetWorkflowRun',
          'targetDashboard',
        ],
      }),
    },
  },
  workflowRun: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workflowRun,
    fields: STANDARD_OBJECT_FIELDS.workflowRun,
    indexes: {
      coreWorkflowIdCreatedAtIndex: {
        universalIdentifier: '5f16fa40-7dd4-4a30-8331-9ad4a106f6be',
      },
      searchVectorGinIndex: {
        universalIdentifier: 'e0ac5ad2-d0c8-4f72-b710-8e53b9dc18d9',
      },
    },
    views: {
      allWorkflowRuns: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workflowRun,
        fields: STANDARD_OBJECT_FIELDS.workflowRun,
        viewFieldNames: ['name', 'coreWorkflowId', 'status'],
      }),
      workflowRunRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workflowRun,
        fields: STANDARD_OBJECT_FIELDS.workflowRun,
        viewFieldNames: [
          'status',
          'coreWorkflowId',
          'startedAt',
          'endedAt',
          'createdAt',
          'createdBy',
          'enqueuedAt',
          'state',
          'updatedAt',
          'updatedBy',
          'timelineActivities',
        ],
        viewFieldGroupNames: {
          general: 'General',
          system: 'System',
        },
      }),
    },
  },
  workspaceMember: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workspaceMember,
    fields: STANDARD_OBJECT_FIELDS.workspaceMember,
    indexes: {
      userEmailUniqueIndex: {
        universalIdentifier: '76da5f27-523c-44b6-ad06-12954f6b949f',
      },
      searchVectorGinIndex: {
        universalIdentifier: '8678dde9-a804-4a9e-80e3-9af35e471ec5',
      },
    },
    views: {
      workspaceMemberRecordPageFields: buildStandardObjectRecordPageFieldsView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workspaceMember,
        fields: STANDARD_OBJECT_FIELDS.workspaceMember,
        viewFieldNames: [
          'userEmail',
          'jobTitle',
          'createdAt',
          'updatedAt',
          'assignedTasks',
          'accountOwnerForCompanies',
          'ownedOpportunities',
        ],
        viewFieldGroupNames: {
          general: 'General',
          system: 'System',
          relations: 'Relations',
        },
      }),
      allWorkspaceMembers: buildStandardObjectIndexView({
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workspaceMember,
        fields: STANDARD_OBJECT_FIELDS.workspaceMember,
        viewFieldNames: [
          'name',
          'createdAt',
          'ownedOpportunities',
          'assignedTasks',
        ],
      }),
    },
  },
  inboxThread: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThread,
    fields: STANDARD_OBJECT_FIELDS.inboxThread,
    indexes: {
      directMessagePairUniqueIndex: {
        universalIdentifier: '365c5b24-cd52-4ebc-98d2-23c5684216d5',
      },
      workspaceMemberIndex: {
        universalIdentifier: '079f2dd7-6c11-4eae-be8a-cce2d1bee0fb',
      },
      assigneeIndex: {
        universalIdentifier: 'a65524f8-c999-448b-b9f4-c9ecce15fd13',
      },
      channelLastActivityIndex: {
        universalIdentifier: 'bd129bd1-db66-4c74-a64e-819d2edd3062',
      },
    },
    views: {
      open: {
        universalIdentifier: 'e9a3781b-db78-41bb-a0e4-f6324770432a',
        viewFields: {
          title: {
            universalIdentifier: 'ee0068ac-e2e1-41f3-ab91-7e170f8d57e9',
          },
          channelId: {
            universalIdentifier: '11bb7c71-b3b8-40ac-83bc-7b898c143396',
          },
          lastMessageSenderWorkspaceMemberId: {
            universalIdentifier: '80112b71-a98a-4bd1-9368-75c4def1e1d2',
          },
          lastMessageText: {
            universalIdentifier: 'b2a48e39-4497-40a2-ab6d-fc149e14b86b',
          },
          assignee: {
            universalIdentifier: '66d7c094-38ae-48ec-b13e-b0ab1524191d',
          },
          createdAt: {
            universalIdentifier: 'dddf8ac0-a06b-42c6-a046-ea4c6c5b3fea',
          },
        },
        viewSorts: {
          lastActivityAtDescending: {
            universalIdentifier: '0a9fe4a9-4660-4898-adde-918c998a5393',
          },
        },
      },
      needsInput: {
        universalIdentifier: '0b97f7e4-423a-4e2f-93b9-7a5bcde62c03',
        viewFields: {
          title: {
            universalIdentifier: '21f4b070-eae9-4ee6-bd12-d8d32a49051a',
          },
          channelId: {
            universalIdentifier: '3bb7d1e3-3f20-45fe-bb21-60129f802503',
          },
          lastMessageSenderWorkspaceMemberId: {
            universalIdentifier: '0efa3f82-9f99-4144-8eef-0e5a51459ee9',
          },
          lastMessageText: {
            universalIdentifier: 'a856d3ac-dc8c-48b8-8b3a-9294a9a4ed9e',
          },
          assignee: {
            universalIdentifier: '8c6353a2-a98a-4872-9c08-bbaa5009d1a0',
          },
          createdAt: {
            universalIdentifier: 'c0cdc31f-35d1-411b-8f76-0ff3bc4ff1be',
          },
        },
        viewFilters: {
          pendingQuestionMessageIdIsNotEmpty: {
            universalIdentifier: '05baa741-58a6-4641-abe2-267a1268e53b',
          },
        },
        viewSorts: {
          lastActivityAtDescending: {
            universalIdentifier: '9be5f9a2-1c40-4789-9591-1d170627b745',
          },
        },
      },
      mentions: {
        universalIdentifier: '0a5d7727-2263-46b1-a795-9227559faf6f',
        viewFields: {
          title: {
            universalIdentifier: '3bb06dae-01f9-419c-8713-b578fb6db17e',
          },
          channelId: {
            universalIdentifier: '2908aae6-ddac-43da-8126-ec723064d176',
          },
          lastMessageSenderWorkspaceMemberId: {
            universalIdentifier: '0cc4c6ad-85aa-42a5-8753-d8e9c8f6006f',
          },
          lastMessageText: {
            universalIdentifier: '7da6c3f5-d109-4172-a1ac-e8dd51a628cf',
          },
          assignee: {
            universalIdentifier: '923ab6e6-6b33-484c-922b-b1d2b498ee6f',
          },
          createdAt: {
            universalIdentifier: '9260f1b6-d144-4c3e-86ef-a94a9b7a3886',
          },
        },
        viewSorts: {
          lastActivityAtDescending: {
            universalIdentifier: '267ab0cb-7080-4f58-a71b-339d102ebae5',
          },
        },
      },
      assignedToMe: {
        universalIdentifier: '1cddfa2c-38c0-4fda-80f3-cd01e37bf8e3',
        viewFields: {
          title: {
            universalIdentifier: '842e98ae-5749-41c2-890e-d802a69103c2',
          },
          channelId: {
            universalIdentifier: 'c98ab809-cb33-45a3-8060-b935578dab4d',
          },
          lastMessageSenderWorkspaceMemberId: {
            universalIdentifier: 'b72268ee-b72c-4e76-a4bd-43d3efb8ecd7',
          },
          lastMessageText: {
            universalIdentifier: 'bc270344-a41b-4b32-8c51-9c244ffc3261',
          },
          assignee: {
            universalIdentifier: '86d1e298-5878-43bb-bac8-3d856ac94ee8',
          },
          createdAt: {
            universalIdentifier: 'f30f67f7-ea19-48fa-acf9-e0a3530fbe01',
          },
        },
        viewFilters: {
          assigneeIsMe: {
            universalIdentifier: 'defbcad5-d91f-4e9a-90c6-9bac578ef374',
          },
        },
        viewSorts: {
          lastActivityAtDescending: {
            universalIdentifier: '34dfbe10-ae07-4125-a8b2-313d088a2db0',
          },
        },
      },
      assigned: {
        universalIdentifier: '64ad278f-7a20-4eef-9df2-3d59c24f8116',
        viewFields: {
          title: {
            universalIdentifier: '4118aced-defc-4ee1-a8d7-ff7090e4a7dc',
          },
          channelId: {
            universalIdentifier: '4beba5b7-934d-4c64-86e1-a56ef7fbac9f',
          },
          lastMessageSenderWorkspaceMemberId: {
            universalIdentifier: '44692f56-e05e-42cc-af8b-788f39b71005',
          },
          lastMessageText: {
            universalIdentifier: '5650c533-6bdd-47bc-827a-d6c898c43ef3',
          },
          assignee: {
            universalIdentifier: 'c4e40bf1-b98e-44f9-833f-1c5557943312',
          },
          createdAt: {
            universalIdentifier: '2edefa89-5909-4b26-b33d-9f47bec7775a',
          },
        },
        viewFilters: {
          assigneeIsNotEmpty: {
            universalIdentifier: '043f6794-9872-4adf-8d1a-79c6116bbef5',
          },
        },
        viewSorts: {
          lastActivityAtDescending: {
            universalIdentifier: 'cbabc45f-6ca7-4bb6-ad0c-9e10a15a601e',
          },
        },
      },
      unassigned: {
        universalIdentifier: 'a3c7fc26-5626-484d-b681-dab5e49ef38f',
        viewFields: {
          title: {
            universalIdentifier: '29f845ce-4fa1-411f-9160-fcbd98d09cd3',
          },
          channelId: {
            universalIdentifier: '988220d9-56d3-439b-a4bf-9b8860f89cf5',
          },
          lastMessageSenderWorkspaceMemberId: {
            universalIdentifier: '7279251c-ca6f-4976-8413-1ef8a7fd1e48',
          },
          lastMessageText: {
            universalIdentifier: '86389e6e-ca76-4c91-9767-dacecd5c098a',
          },
          assignee: {
            universalIdentifier: '01ba7afa-aa13-4203-9625-974d3abae74c',
          },
          createdAt: {
            universalIdentifier: '14c39350-d383-4748-9860-e252bf2a834d',
          },
        },
        viewFilters: {
          assigneeIsEmpty: {
            universalIdentifier: 'f10a5f4b-06ca-41e0-b2b1-617f62386d3b',
          },
        },
        viewSorts: {
          lastActivityAtDescending: {
            universalIdentifier: '379db5a1-7077-4c0f-aeb9-3c400d2c5d1e',
          },
        },
      },
      snoozed: {
        universalIdentifier: '31e8f41f-53ed-4dfd-aaa7-6d0d5dd2d56d',
        viewFields: {
          title: {
            universalIdentifier: 'c178dd98-fd51-488c-9c79-3d05dcba71e8',
          },
          channelId: {
            universalIdentifier: 'fcf7ec22-671a-4da0-afd1-268adc014419',
          },
          lastMessageSenderWorkspaceMemberId: {
            universalIdentifier: 'f2e2b179-2422-40d9-8283-d71911f363d8',
          },
          lastMessageText: {
            universalIdentifier: 'a7723344-d641-4065-a227-2cc12eceedb8',
          },
          assignee: {
            universalIdentifier: 'cf4acc66-0a78-4674-a857-93c54d555515',
          },
          createdAt: {
            universalIdentifier: 'fecf62fb-bbe8-4047-94b8-98dc5b81025f',
          },
        },
        viewSorts: {
          lastActivityAtDescending: {
            universalIdentifier: '11688023-51ac-4ebf-bf17-c8f802f773c2',
          },
        },
      },
      done: {
        universalIdentifier: '81ee1b41-8035-46d1-85ae-18a75616954a',
        viewFields: {
          title: {
            universalIdentifier: 'bd6443df-ffd7-4f47-8c21-0ae9d2ebf914',
          },
          channelId: {
            universalIdentifier: 'd21a5acf-35a2-4336-8cb8-08d9cc5a3178',
          },
          lastMessageSenderWorkspaceMemberId: {
            universalIdentifier: '39d57c55-54ef-4120-8419-51f70b2b1619',
          },
          lastMessageText: {
            universalIdentifier: 'f7d8f9ee-a16a-4fd5-b66a-67bb07ca9ae6',
          },
          assignee: {
            universalIdentifier: '7f42091b-4767-4c79-ac8f-0764356d89df',
          },
          createdAt: {
            universalIdentifier: '5b0fa198-535c-47df-91fd-4f57c2cf5daa',
          },
        },
        viewSorts: {
          lastActivityAtDescending: {
            universalIdentifier: '92433286-0730-482a-9a65-488e25767773',
          },
        },
      },
    },
  },
  inboxThreadParticipant: {
    universalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThreadParticipant,
    fields: STANDARD_OBJECT_FIELDS.inboxThreadParticipant,
    indexes: {
      threadWorkspaceMemberUniqueIndex: {
        universalIdentifier: 'e5bbe244-cf74-49a3-938a-e6fff7a8710b',
      },
      workspaceMemberIndex: {
        universalIdentifier: '73d8bb5d-18eb-47bb-89e6-12d8f89aecf6',
      },
    },
  },
  inboxThreadTarget: {
    universalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThreadTarget,
    fields: STANDARD_OBJECT_FIELDS.inboxThreadTarget,
    morphIds: {
      targetMorphId: {
        morphId:
          STANDARD_OBJECT_FIELDS.inboxThreadTarget.target.universalIdentifier,
      },
    },
    indexes: {
      threadIdIndex: {
        universalIdentifier: '19291d2c-15ab-43a0-91f7-1694b34813dd',
      },
      personIdIndex: {
        universalIdentifier: 'fe9c48d0-5b2a-4a51-bd47-f9205ea0c09d',
      },
      companyIdIndex: {
        universalIdentifier: 'ab45593a-3614-41c8-aab1-20aa91f1095c',
      },
      opportunityIdIndex: {
        universalIdentifier: 'b68e2031-73c6-4bc4-b062-5f795539e452',
      },
      threadPersonUniqueIndex: {
        universalIdentifier: '5a12050f-4de2-4076-aecc-959b863e14b2',
      },
      threadCompanyUniqueIndex: {
        universalIdentifier: 'd9067628-fd16-4843-955b-5fd47fea52a9',
      },
      threadOpportunityUniqueIndex: {
        universalIdentifier: '1b9bec10-2788-40be-9435-44937b9f7018',
      },
    },
    views: {},
  },
  agentTurn: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.agentTurn,
    fields: STANDARD_OBJECT_FIELDS.agentTurn,
    indexes: {
      agentIndex: {
        universalIdentifier: '606e8ba3-f322-426b-bef8-2208f67a541a',
      },
      agentIdCreatedAtIndex: {
        universalIdentifier: '39fbc85e-22ec-4279-8c67-f3f0850b68c9',
      },
      threadIndex: {
        universalIdentifier: '7d351559-4546-4307-ba28-de9fc4c40ef4',
      },
    },
  },
  inboxMessage: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxMessage,
    fields: STANDARD_OBJECT_FIELDS.inboxMessage,
    indexes: {
      agentIndex: {
        universalIdentifier: '465b20e1-d4cd-4d80-a85b-78bd1f0e70ad',
      },
      threadIndex: {
        universalIdentifier: '2054f1a5-554f-42ac-a41a-b8ccd6ba72ec',
      },
      turnIndex: {
        universalIdentifier: 'dc46f804-a55f-4283-884e-9cb938741da3',
      },
      senderWorkspaceMemberIndex: {
        universalIdentifier: '8ecdac01-7bbe-411e-8461-6ff265c90759',
      },
    },
  },
  inboxMessageReaction: {
    universalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxMessageReaction,
    fields: STANDARD_OBJECT_FIELDS.inboxMessageReaction,
    indexes: {
      messageWorkspaceMemberEmojiUniqueIndex: {
        universalIdentifier: '4089a239-e2d0-4e3e-83e8-e9b555a8a31d',
      },
      workspaceMemberIndex: {
        universalIdentifier: '565d89ab-2c11-4ebe-aaaf-8dbc4d79a9e5',
      },
    },
  },
  inboxMessagePart: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxMessagePart,
    fields: STANDARD_OBJECT_FIELDS.inboxMessagePart,
    indexes: {
      messageOrderIndex: {
        universalIdentifier: 'f5a08f6f-cf91-4996-9c21-2af64a17ca83',
      },
    },
  },
  campaignDelivery: {
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.campaignDelivery,
    fields: STANDARD_OBJECT_FIELDS.campaignDelivery,
    indexes: {
      campaignPersonUniqueIndex: {
        universalIdentifier: '8d719548-d34f-4891-bbc9-e0e09f0e363b',
      },
      expiredClaimIndex: {
        universalIdentifier: 'a4d7e8ed-0008-4f6a-a20c-a2b821487481',
      },
      countsIndex: {
        universalIdentifier: '1ea1ae7a-158f-436a-95a0-e9c998ad94f7',
      },
      claimTokenIndex: {
        universalIdentifier: '91640dcd-3f6b-4378-b284-bb02cc8b81ec',
      },
      providerMessageIdUniqueIndex: {
        universalIdentifier: '4de6f73d-ef3a-4c80-b71a-88739213f1c0',
      },
    },
  },
  messageSuppression: {
    universalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageSuppression,
    fields: STANDARD_OBJECT_FIELDS.messageSuppression,
    indexes: {
      emailAddressTopicUniqueIndex: {
        universalIdentifier: 'a6c1f4dc-d925-49f9-8205-3e7f95545966',
      },
    },
  },
} as const satisfies Record<string, StandardObjectDefinition>;
