import { buildStandardObjectBaseFields } from '@/metadata/utils/internal/build-standard-object-base-fields.util';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from '@/application/constants/TwentyStandardApplicationUniversalIdentifier';
import { getSystemRelationFieldUniversalIdentifier } from '@/application/deterministic-identifier/get-system-relation-field-universal-identifier.util';
import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from '@/metadata/constants/standard-object-universal-identifiers.constant';
import { buildStandardObjectSystemFields } from '@/metadata/utils/internal/build-standard-object-system-fields.util';

// Never mutate an existing universal identifier, and delete one only rarely.
// System field ids come from buildStandardObjectSystemFields and getSystemRelationFieldUniversalIdentifier;
// name is a default field, not a system one, and keeps its hardcoded id.
export const STANDARD_OBJECT_FIELDS = {
  inboxThread: {
    ...buildStandardObjectBaseFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThread,
    ),
    archivedAt: { universalIdentifier: 'b42eaf6f-240f-41ef-af61-51d5ac9cde7d' },
    workspaceMember: {
      universalIdentifier: '6f3ed3b5-0642-4a2a-9558-98376adb60f4',
    },
    title: { universalIdentifier: '9283c05e-127c-46ec-82e9-6424a7c0a2f1' },
    conversationType: {
      universalIdentifier: '66f93c2f-ae10-4c1a-8510-355a521f7899',
    },
    directMessageFirstWorkspaceMemberId: {
      universalIdentifier: 'dd7e093b-06af-47f3-a246-57ae2de33244',
    },
    directMessageSecondWorkspaceMemberId: {
      universalIdentifier: '730c7491-35fa-4bce-90e1-29901e08eba3',
    },
    isAssistantParticipant: {
      universalIdentifier: 'd901f5bc-23ba-48ac-9103-145da4b76afe',
    },
    totalInputTokens: {
      universalIdentifier: '2705f4af-24b8-4660-a8a8-8eff689298d1',
    },
    totalOutputTokens: {
      universalIdentifier: '77790c9c-0e91-4142-8482-d70576b8093b',
    },
    contextWindowTokens: {
      universalIdentifier: 'c58dc0b0-bd0e-4ee2-8a80-615a2d8fc7c8',
    },
    conversationSize: {
      universalIdentifier: 'f34617ff-a0de-4116-a5ad-7cfd1d0c6d5a',
    },
    totalInputCredits: {
      universalIdentifier: '3c0a9aa3-01b8-4191-bce4-dc9e77e2fe7a',
    },
    totalOutputCredits: {
      universalIdentifier: '40b2f6e5-eced-44f7-b391-0278ea7df7ef',
    },
    totalCacheReadTokens: {
      universalIdentifier: '494abfc8-d2f6-452c-913e-1f55d148f47f',
    },
    totalCacheCreationTokens: {
      universalIdentifier: '68bdb978-5ccb-4f64-9df2-8203b100c76a',
    },
    activeStreamId: {
      universalIdentifier: 'bcead20f-75b3-45be-92b9-ea7ec4bddfcd',
    },
    pendingQuestionMessageId: {
      universalIdentifier: '51a9b421-7d90-4a59-9712-036ea9721e65',
    },
    icon: { universalIdentifier: '36f4c02e-7b22-4a43-b696-79d5b99d224b' },
    color: { universalIdentifier: '385c9e7c-3f46-40bc-9bdf-d4734828252a' },
    avatarFile: { universalIdentifier: 'ecbe39a4-733e-48cd-88e9-f6a199b20e6f' },
    turns: { universalIdentifier: 'd5c88fbc-d318-4ee1-b70a-751a925bef5b' },
    messages: { universalIdentifier: '5c851a60-e5d9-4b1e-9926-c2eab6fc9e62' },
    attachments: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThread,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
      }),
    },
    recordTargets: {
      universalIdentifier: '5b37eceb-2992-4d27-9897-14af3e3ce9b2',
    },
    participants: {
      universalIdentifier: '2ede85e4-216b-4308-8556-b045971414e7',
    },
    assignee: {
      universalIdentifier: 'e77858ef-4b01-4a32-b921-8b88b1fd3020',
    },
    channelId: {
      universalIdentifier: '5a3f55ff-a486-4a69-a673-7873deb306bd',
    },
    channelArchivedAt: {
      universalIdentifier: 'ec6f5b94-277e-4f06-85f9-08d724518eda',
    },
    channelSnoozedUntil: {
      universalIdentifier: '6d2963a4-7266-42b9-8d76-a06c3f2b7520',
    },
    lastActivityAt: {
      universalIdentifier: 'b3847509-8e98-4038-88de-dd891767d6fc',
    },
    lastMessageText: {
      universalIdentifier: '1c16eaef-172b-4778-b14b-f302bc6021e4',
    },
    lastMessageSenderWorkspaceMemberId: {
      universalIdentifier: '5c3611a7-7324-472e-9b43-4c7779e5e7cf',
    },
    writerWorkspaceMemberIds: {
      universalIdentifier: 'c8fe2406-ad9c-4274-aeb5-9beb74d4b353',
    },
  },
  inboxThreadParticipant: {
    ...buildStandardObjectBaseFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThreadParticipant,
    ),
    thread: { universalIdentifier: '7d0282a5-11ce-4da8-a165-30909ffdf383' },
    workspaceMember: {
      universalIdentifier: '4345764d-878b-4a3a-b1c9-822378f868e6',
    },
    lastReadAt: { universalIdentifier: '7e3a8319-c127-4c4f-add4-6feac37ea555' },
    archivedAt: { universalIdentifier: 'ee092c9d-f27e-4fbc-8dad-9ec950936216' },
    snoozedUntil: {
      universalIdentifier: '65bc5785-877d-4363-b65c-95175ba20fd0',
    },
    isSubscribed: {
      universalIdentifier: '146b1d5e-6603-4493-944b-c3bd2817569b',
    },
    lastMentionedAt: {
      universalIdentifier: '52a54602-633f-496a-966a-9a70437fa887',
    },
    mentionsResolvedAt: {
      universalIdentifier: '12c0b0c8-86b2-48e5-8e2f-56a9eb9162c4',
    },
    unreadMessageCount: {
      universalIdentifier: '37905988-844c-4e88-958f-2b54fb16b070',
    },
  },
  inboxThreadTarget: {
    target: { universalIdentifier: '2c4cc537-39a2-4df9-81a1-dda26eb19658' },
    ...buildStandardObjectBaseFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThreadTarget,
    ),
    thread: { universalIdentifier: '54664c16-3c3d-4d5e-904c-59e1b3707cfb' },
    targetPerson: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThreadTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
      }),
    },
    targetCompany: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThreadTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
      }),
    },
    targetOpportunity: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThreadTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
      }),
    },
  },
  agentTurn: {
    ...buildStandardObjectBaseFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.agentTurn,
    ),
    agentId: { universalIdentifier: '4ac55a9a-95e8-4fd9-8c03-47ee3b618ae7' },
    thread: { universalIdentifier: '4e9b4f1f-c1bb-42d0-bb38-eb2b2f830e64' },
    messages: { universalIdentifier: '737c3559-ea1a-4269-aea4-e672b17afbb1' },
    status: { universalIdentifier: 'c17a4d49-f4f5-40e2-b084-11c5c4bae431' },
    error: { universalIdentifier: 'b0ed90f6-5953-4c85-aff8-407a28ec8cc7' },
    startedAt: { universalIdentifier: '578977d7-b0d9-48d1-83f7-29ad6215a6f0' },
    endedAt: { universalIdentifier: '2b13f528-738b-402c-a033-7bbb0cce73a4' },
    modelId: { universalIdentifier: 'b1e1c27b-03dc-40b1-8052-4474c15b8233' },
    inputTokens: {
      universalIdentifier: '0e419986-4255-4858-b252-e6a161d55f58',
    },
    outputTokens: {
      universalIdentifier: '3e7f5fb8-f9cf-45b2-b1a7-b36c1e8ff2fd',
    },
    cacheReadTokens: {
      universalIdentifier: 'c2bcbbf5-81ce-4679-8f08-f6a3cc00569c',
    },
    cacheCreationTokens: {
      universalIdentifier: '4d9feae2-2a80-43b2-965d-8ad40f129503',
    },
    inputCredits: {
      universalIdentifier: '740456a7-c0be-4bc9-8429-52dc3e3a3707',
    },
    outputCredits: {
      universalIdentifier: '1ca5da82-b797-43a8-a2ee-d1a062a24ca5',
    },
    createdBy: { universalIdentifier: 'c3d5e8a2-fde8-452d-a74d-04436aaf17bc' },
  },
  inboxMessage: {
    ...buildStandardObjectBaseFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxMessage,
    ),
    agentId: { universalIdentifier: '880a91ad-4ab1-4067-87f6-970a53aa2234' },
    senderWorkspaceMember: {
      universalIdentifier: '69bea8e1-451d-4c3c-9d34-505b5a67e06e',
    },
    senderApplicationId: {
      universalIdentifier: 'd204d45a-6ccc-40cb-8281-b6ed635c247b',
    },
    role: { universalIdentifier: '5dc985f3-edad-4ebf-9844-b34ca686855b' },
    status: { universalIdentifier: '3845ccfa-9394-4cb9-a75c-4ca704414b83' },
    processedAt: {
      universalIdentifier: 'b1a72274-095e-41f6-95d3-e5b407ff3f0b',
    },
    thread: { universalIdentifier: '48ea202f-ed6d-4ad9-8c9b-71a419b96237' },
    turn: { universalIdentifier: 'b36513fc-ffaf-4e99-8686-b1aefca70b76' },
    parts: { universalIdentifier: '017e4930-118d-4624-8ce4-4e574f89f86d' },
    reactions: { universalIdentifier: '945e1e83-af08-45c9-8d6c-fb49f1e4a21c' },
  },
  inboxMessageReaction: {
    ...buildStandardObjectBaseFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxMessageReaction,
    ),
    message: { universalIdentifier: '18fec29f-89bd-4f33-8b80-f7a83a9a2e31' },
    workspaceMember: {
      universalIdentifier: '77265b6b-b634-426a-8972-8601947ca6ad',
    },
    agentId: { universalIdentifier: '08851641-cb7e-442c-a698-145ade9dd611' },
    emoji: { universalIdentifier: '88eeecdd-08a7-4744-bdd1-86b7f4a14394' },
  },
  inboxMessagePart: {
    ...buildStandardObjectBaseFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxMessagePart,
    ),
    orderIndex: { universalIdentifier: 'd2b3e277-380c-4133-977d-f23f8092aebc' },
    type: { universalIdentifier: '16a59a7f-dc43-4483-84be-19c8ffd6c7a7' },
    textContent: {
      universalIdentifier: 'd66ed60a-6c09-4427-a62a-1735e31b02de',
    },
    reasoningContent: {
      universalIdentifier: '34c24bb6-a34a-4373-b8b3-8be22fea3325',
    },
    toolName: { universalIdentifier: 'ed705120-349b-4fce-afd4-15b8cab0df07' },
    toolCallId: { universalIdentifier: '151b6115-7071-4a1b-920d-43818907c69b' },
    toolInput: { universalIdentifier: '14476bb3-8b73-4428-b138-37bd7931e1d6' },
    toolOutput: { universalIdentifier: '5fe8ca78-52ab-466f-8fe7-cbfa618c5463' },
    state: { universalIdentifier: '6fa1fb8e-2335-4b48-838b-dd227958cab2' },
    providerExecuted: {
      universalIdentifier: 'cbfee5eb-748e-4296-88be-ddc13393d88d',
    },
    errorMessage: {
      universalIdentifier: 'f910bb7a-d1f8-4893-ad97-40342af62c21',
    },
    errorDetails: {
      universalIdentifier: 'b9e6f2cf-b2ce-44fe-9507-d47805582654',
    },
    sourceUrlSourceId: {
      universalIdentifier: 'cb66237e-f48a-4858-a882-2330978dcfdc',
    },
    sourceUrlUrl: {
      universalIdentifier: '31a94d35-03f2-41b7-aa2b-5615f286d2bb',
    },
    sourceUrlTitle: {
      universalIdentifier: 'ad17f626-17fc-45e0-a09f-a61790a0f906',
    },
    sourceDocumentSourceId: {
      universalIdentifier: 'a2afae35-4e3e-4fe5-bc96-9bb654adb810',
    },
    sourceDocumentMediaType: {
      universalIdentifier: '44a4e4f9-d005-493d-9832-3a217730eaf8',
    },
    sourceDocumentTitle: {
      universalIdentifier: '2951cfaa-d05e-47be-af17-c7af4685e4c0',
    },
    sourceDocumentFilename: {
      universalIdentifier: '2cdea0b3-0a4d-4fa8-b713-c0fbf0e0a2d4',
    },
    fileFilename: {
      universalIdentifier: 'e908f82c-88d0-477b-a5f2-1798fc4090b8',
    },
    fileId: { universalIdentifier: '060b366e-bb3d-40b5-83e6-166629a40444' },
    providerMetadata: {
      universalIdentifier: '689d988e-3883-4ab6-9cf3-c36a3002f865',
    },
    message: { universalIdentifier: 'efd41407-a49d-4a3a-97b4-94fd180e7652' },
  },
  campaignDelivery: {
    ...buildStandardObjectBaseFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.campaignDelivery,
    ),
    campaignId: { universalIdentifier: '5b3b48cd-71ec-4ff6-bd4f-8ea99965d611' },
    personId: { universalIdentifier: 'd12ac3bc-7d2c-4317-9c80-663e58ffbea2' },
    recipientEmail: {
      universalIdentifier: '28e61664-054b-4b41-b33b-d06b2fc7618f',
    },
    state: { universalIdentifier: '668eb863-852e-4846-b3f6-f74fc5d25cf9' },
    skipReason: { universalIdentifier: '86e995b9-467f-4570-a8f8-a647772e0944' },
    failureReason: {
      universalIdentifier: '5a080f14-de17-41a8-a2d7-e9287628db30',
    },
    claimToken: { universalIdentifier: '66b78eb0-7a53-4ad6-929a-156183490eb3' },
    claimExpiresAt: {
      universalIdentifier: 'ba84a4ba-65ca-43dd-b72c-4b0f2f5b2f44',
    },
    providerMessageId: {
      universalIdentifier: 'a560bd1a-716b-4fc3-b931-a34ff46bca6f',
    },
    sentAt: { universalIdentifier: 'c4db7935-d927-49bd-80bd-01a6f39685a4' },
    deliveredAt: {
      universalIdentifier: '2cba1c4e-df5c-496d-8d0d-9f43fc371b5f',
    },
    bouncedAt: { universalIdentifier: 'c3db41d4-3c48-4110-b3b3-a68cb82a1a78' },
    complainedAt: {
      universalIdentifier: '322301c5-62d6-428a-bc33-89f8eee75a47',
    },
    rejectedAt: { universalIdentifier: 'de3599c8-d91b-42fb-a76f-34cd1826dd04' },
    renderingFailedAt: {
      universalIdentifier: 'eca2b84e-a8d0-4641-bf16-48005e1826bd',
    },
  },
  messageSuppression: {
    ...buildStandardObjectBaseFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageSuppression,
    ),
    emailAddress: {
      universalIdentifier: 'd44cd615-c3ff-4ac5-a0cc-bfbda700df8e',
    },
    reason: { universalIdentifier: '2829a0be-f463-423c-810f-abf7b7a38454' },
    source: { universalIdentifier: 'c0111315-babb-44ab-b4bb-8393ca7a4f98' },
    providerEventId: {
      universalIdentifier: '4959b0da-3ce2-42f7-8cc0-36fd20799a20',
    },
    unsubscribeTopicId: {
      universalIdentifier: '42c74315-d6d3-47f7-8f72-d7d40e41cc84',
    },
  },
  timelineActivity: {
    target: { universalIdentifier: '20202020-9a2b-4c3d-a4e5-f6a7b8c9d0e1' },
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
    ),
    timelineActivityTypeId: {
      universalIdentifier: '20202020-e5f8-4839-9dcf-781e260624ee',
    },
    timelineActivityTypeSnapshot: {
      universalIdentifier: '20202020-e006-493a-9b07-f2a768a204ca',
    },
    happensAt: {
      universalIdentifier: '20202020-9526-4993-b339-c4318c4d39f0',
    },
    properties: {
      universalIdentifier: '20202020-f142-4b04-b91b-6a2b4af3bf11',
    },
    workspaceMember: {
      universalIdentifier: '20202020-af23-4479-9a30-868edc474b36',
    },
    targetPerson: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
      }),
    },
    targetCompany: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
      }),
    },
    targetOpportunity: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
      }),
    },
    targetTask: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task,
      }),
    },
    targetNote: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.note,
      }),
    },
    targetWorkflowRun: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workflowRun,
      }),
    },
    targetDashboard: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.dashboard,
      }),
    },
    targetMessageList: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageList,
      }),
    },
    targetMessageCampaign: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageCampaign,
      }),
    },
    linkedRecordCachedName: {
      universalIdentifier: '20202020-cfdb-4bef-bbce-a29f41230934',
    },
    linkedRecordId: {
      universalIdentifier: '20202020-2e0e-48c0-b445-ee6c1e61687d',
    },
    linkedObjectMetadataId: {
      universalIdentifier: '20202020-c595-449d-9f89-562758c9ee69',
    },
  },
  attachment: {
    target: { universalIdentifier: '20202020-f634-435d-ab8d-e1168b375c69' },
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
    ),
    name: { universalIdentifier: '20202020-87a5-48f8-bbf7-ade388825a57' },
    file: { universalIdentifier: '20202020-15db-460e-8166-c7b5d87ad4be' },
    //deprecated
    fullPath: { universalIdentifier: '20202020-0d19-453d-8e8d-fbcda8ca3747' },
    //deprecated
    fileCategory: {
      universalIdentifier: '20202020-8c3f-4d9e-9a1b-2e5f7a8c9d0e',
    },
    targetTask: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task,
      }),
    },
    targetNote: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.note,
      }),
    },
    targetPerson: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
      }),
    },
    targetCompany: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
      }),
    },
    targetOpportunity: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
      }),
    },
    targetDashboard: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.dashboard,
      }),
    },
    targetInboxThread: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThread,
      }),
    },
    targetMessage: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.message,
      }),
    },
  },
  blocklist: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.blocklist,
    ),
    handle: { universalIdentifier: '20202020-eef3-44ed-aa32-4641d7fd4a3e' },
    scope: { universalIdentifier: '20202020-1a5f-4c9e-9b3e-7d2a6f4c8e11' },
    workspaceMember: {
      universalIdentifier: '20202020-548d-4084-a947-fa20a39f7c06',
    },
  },
  calendarChannelEventAssociation: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarChannelEventAssociation,
    ),
    calendarChannelId: {
      universalIdentifier: '20202020-93ee-4da4-8d58-0282c4a9cb7d',
    },
    calendarEvent: {
      universalIdentifier: '20202020-5aa5-437e-bb86-f42d457783e3',
    },
    eventExternalId: {
      universalIdentifier: '20202020-9ec8-48bb-b279-21d0734a75a1',
    },
    recurringEventExternalId: {
      universalIdentifier: '20202020-c58f-4c69-9bf8-9518fa31aa50',
    },
    accountOwner: {
      universalIdentifier: 'c87b6c5a-d761-4d8f-b62e-af459a11ba1f',
    },
    handle: {
      universalIdentifier: 'f3a2e285-abb7-44c5-a4bf-06a44101a33f',
    },
  },
  calendarEventParticipant: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEventParticipant,
    ),
    calendarEvent: {
      universalIdentifier: '20202020-fe3a-401c-b889-af4f4657a861',
    },
    handle: {
      universalIdentifier: '20202020-8692-4580-8210-9e09cbd031a7',
    },
    displayName: {
      universalIdentifier: '20202020-ee1e-4f9f-8ac1-5c0b2f69691e',
    },
    isOrganizer: {
      universalIdentifier: '20202020-66e7-4e00-9e06-d06c92650580',
    },
    responseStatus: {
      universalIdentifier: '20202020-cec0-4be8-8fba-c366abc23147',
    },
    person: {
      universalIdentifier: '20202020-5761-4842-8186-e1898ef93966',
    },
    workspaceMember: {
      universalIdentifier: '20202020-20e4-4591-93ed-aeb17a4dcbd2',
    },
  },
  calendarEvent: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEvent,
    ),
    title: { universalIdentifier: '20202020-080e-49d1-b21d-9702a7e2525c' },
    isCanceled: {
      universalIdentifier: '20202020-335b-4e04-b470-43b84b64863c',
    },
    isFullDay: {
      universalIdentifier: '20202020-551c-402c-bb6d-dfe9efe86bcb',
    },
    startsAt: {
      universalIdentifier: '20202020-2c57-4c75-93c5-2ac950a6ed67',
    },
    endsAt: { universalIdentifier: '20202020-2554-4ee1-a617-17907f6bab21' },
    externalCreatedAt: {
      universalIdentifier: '20202020-9f03-4058-a898-346c62181599',
    },
    externalUpdatedAt: {
      universalIdentifier: '20202020-b355-4c18-8825-ef42c8a5a755',
    },
    description: {
      universalIdentifier: '20202020-52c4-4266-a98f-e90af0b4d271',
    },
    location: {
      universalIdentifier: '20202020-641a-4ffe-960d-c3c186d95b17',
    },
    iCalUid: {
      universalIdentifier: '20202020-f24b-45f4-b6a3-d2f9fcb98714',
    },
    conferenceSolution: {
      universalIdentifier: '20202020-1c3f-4b5a-b526-5411a82179eb',
    },
    conferenceLink: {
      universalIdentifier: '20202020-35da-43ef-9ca0-e936e9dc237b',
    },
    calendarChannelEventAssociations: {
      universalIdentifier: '20202020-bdf8-4572-a2cc-ecbb6bcc3a02',
    },
    calendarEventParticipants: {
      universalIdentifier: '20202020-e07e-4ccb-88f5-6f3d00458eec',
    },
    calendarEventTargets: {
      universalIdentifier: '2b4a0785-3462-485f-b1a8-79ebb2078eab',
    },
    callRecordings: {
      universalIdentifier: '48d6d151-18e2-4111-b405-d85fb9d860d8',
    },
  },
  calendarEventTarget: {
    target: { universalIdentifier: '676e9f68-7b5c-41e6-b46d-2fb9527b7051' },
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEventTarget,
    ),
    calendarEvent: {
      universalIdentifier: 'a47824b0-0e64-4c1f-bbad-ce45209d119b',
    },
    isAutomaticallyAssigned: {
      universalIdentifier: 'b6374fed-9cf2-49ef-b45a-1d6814c16264',
    },
    isManuallyAssigned: {
      universalIdentifier: '6afbd5b8-25b5-4c04-82e5-281e6f90f453',
    },
    targetPerson: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEventTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
      }),
    },
    targetCompany: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEventTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
      }),
    },
    targetOpportunity: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEventTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
      }),
    },
  },
  call: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.call,
    ),
    title: {
      universalIdentifier: '2d42c335-eff0-40c7-8d43-45b79a52dde4',
    },
    direction: {
      universalIdentifier: '5eca9c3c-d987-4029-9666-3b1733751606',
    },
    status: {
      universalIdentifier: 'b1f1b9f0-f82f-4227-92d0-c8df95c2cdf7',
    },
    outcome: {
      universalIdentifier: '229da893-9de8-4959-b25c-b90efbb27637',
    },
    startedAt: {
      universalIdentifier: '80214423-c9cb-4719-804e-4c2873f1fa1a',
    },
    answeredAt: {
      universalIdentifier: '99322812-8337-4baf-9a3d-7ace13b359a0',
    },
    endedAt: {
      universalIdentifier: '67f541ab-a2da-45d3-90c4-86409d011b74',
    },
    externalId: {
      universalIdentifier: 'ee4d963d-bbd8-4afd-8e84-783091cf7231',
    },
    applicationId: {
      universalIdentifier: 'ea8d2987-ee93-4590-b01b-bf8d89993576',
    },
    callParticipants: {
      universalIdentifier: '7e6caa79-80b0-4442-9c2b-c9186563833c',
    },
    callTargets: {
      universalIdentifier: '7daf1bee-5e14-436b-9222-c9d197d9e358',
    },
    callRecordings: {
      universalIdentifier: '36e0026a-30b1-4f72-bcd2-d210239220e8',
    },
  },
  callParticipant: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callParticipant,
    ),
    call: {
      universalIdentifier: '3ad33be2-3424-419d-a542-7ec1fc725ab3',
    },
    handle: {
      universalIdentifier: '654f96a5-fd45-4846-aecd-463ddf69f788',
    },
    displayName: {
      universalIdentifier: '5d64c546-ab06-45f7-9b4b-1790336c5cbb',
    },
    role: {
      universalIdentifier: '365484ed-1d72-4640-9fc7-5eb4e3a4172d',
    },
    person: {
      universalIdentifier: '0c3ea4ae-cc44-4640-b006-65e547fd6e90',
    },
    workspaceMember: {
      universalIdentifier: '81b2c14f-66f6-45c6-8d59-db5d9f9aad89',
    },
  },
  callTarget: {
    target: {
      universalIdentifier: 'a55eea60-ffcd-4f7a-8acb-4b183ef495b9',
    },
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callTarget,
    ),
    call: {
      universalIdentifier: '572dd424-0291-480d-a4a3-30013711f2b2',
    },
    isAutomaticallyAssigned: {
      universalIdentifier: 'a8c61ceb-6fe9-419d-b11c-5b480de51b63',
    },
    isManuallyAssigned: {
      universalIdentifier: '9bee67d9-bc5b-41dc-a8da-31094113ffce',
    },
    targetPerson: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
      }),
    },
    targetCompany: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
      }),
    },
    targetOpportunity: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
      }),
    },
  },
  callRecording: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callRecording,
    ),
    title: {
      universalIdentifier: '4cff8863-a1d1-45fd-a370-4eb6aa1f2a5b',
    },
    status: {
      universalIdentifier: '3e617680-d93e-4309-a54f-90f69528bfd7',
    },
    recordingRequestStatus: {
      universalIdentifier: '7fd681c9-244c-4e98-8939-7b175d472638',
    },
    applicationId: {
      universalIdentifier: '24ec1239-1240-42cb-8a2d-302632378e09',
    },
    externalBotId: {
      universalIdentifier: '0a2da128-9bcc-488b-bc31-65318c41bdf9',
    },
    externalRecordingId: {
      universalIdentifier: '6d17fb71-324b-4625-a5be-b3580607e2c7',
    },
    startedAt: {
      universalIdentifier: '6c56c23f-1987-410a-860a-df3b2b3f9a33',
    },
    endedAt: {
      universalIdentifier: '7a38a9cf-8424-4d6e-b80a-6883d3c662ef',
    },
    video: {
      universalIdentifier: 'bb9523d3-457e-4f4b-8c79-27a77afb87da',
    },
    audio: {
      universalIdentifier: '2eafc2d0-8fec-430c-a939-65ca5fbc0f08',
    },
    transcript: {
      universalIdentifier: '27b86d68-57d1-4607-aca0-191896b1ad43',
    },
    summary: {
      universalIdentifier: 'adb0f472-756b-4d3f-b21e-ea32bf73a5e4',
    },
    calendarEvent: {
      universalIdentifier: '49e64b28-bd98-4775-80ea-4781bdd45e35',
    },
    call: {
      universalIdentifier: 'f666ca29-f367-42e3-80f3-fe135b849d77',
    },
  },
  company: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
    ),
    name: { universalIdentifier: '20202020-4d99-4e2e-a84c-4a27837b1ece' },
    domainName: {
      universalIdentifier: '20202020-0c28-43d8-8ba5-3659924d3489',
    },
    address: { universalIdentifier: '20202020-c5ce-4adc-b7b6-9c0979fc55e7' },
    linkedinLink: {
      universalIdentifier: '20202020-ebeb-4beb-b9ad-6848036fb451',
    },
    annualRevenue: {
      universalIdentifier: '60f533b7-2166-4071-a767-ceb0286822fd',
    },
    people: { universalIdentifier: '20202020-3213-4ddf-9494-6422bcff8d7c' },
    accountOwner: {
      universalIdentifier: '20202020-95b8-4e10-9881-edb5d4765f9d',
    },
    taskTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.taskTarget,
      }),
    },
    noteTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.noteTarget,
      }),
    },
    inboxThreadTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThreadTarget,
      }),
    },
    calendarEventTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEventTarget,
      }),
    },
    callTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callTarget,
      }),
    },
    messageThreadTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageThreadTarget,
      }),
    },
    opportunities: {
      universalIdentifier: '20202020-add3-4658-8e23-d70dccb6d0ec',
    },
    attachments: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
      }),
    },
    timelineActivities: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
      }),
    },
  },
  dashboard: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.dashboard,
    ),
    title: { universalIdentifier: '20202020-20ee-4091-95dc-44b57eda3a89' },
    pageLayoutId: {
      universalIdentifier: '20202020-bb53-4648-aa36-1d9d54e6f7f2',
    },
    timelineActivities: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.dashboard,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
      }),
    },
    attachments: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.dashboard,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
      }),
    },
  },
  messageCampaign: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageCampaign,
    ),
    name: { universalIdentifier: 'dc8bca0e-37c4-4b78-814d-2e91124274e3' },
    subject: { universalIdentifier: '7251544c-b07a-4f0d-9d0a-48514367f230' },
    bodyTemplate: {
      universalIdentifier: 'b3a69d08-31ca-4a8d-8359-5ca462899342',
    },
    fromAddress: {
      universalIdentifier: '91e1a33c-c1ff-411a-b720-9085e13c05db',
    },
    status: { universalIdentifier: 'c7117256-3de6-48e1-87df-c99c32bad610' },
    scheduledAt: {
      universalIdentifier: '0b281092-f5a5-4dd6-969b-5229f6620071',
    },
    sentAt: { universalIdentifier: 'e2315b4f-9edf-4df2-96b9-961e76368671' },
    sentCount: {
      universalIdentifier: '2f333d2b-37b8-4ddc-ad0d-c07c6ce066ad',
    },
    deliveredCount: {
      universalIdentifier: 'f4ee1d33-7379-42fe-ad63-e023449baea6',
    },
    failedCount: {
      universalIdentifier: 'd373fcd7-b1ce-4c77-8031-a5785c475028',
    },
    bouncedCount: {
      universalIdentifier: '20d884a9-34dd-4667-8ecb-ceec224258e2',
    },
    complainedCount: {
      universalIdentifier: '82842cfa-f12a-4bab-bbde-b2cf587d0406',
    },
    skippedCount: {
      universalIdentifier: 'a1f4c6d2-5e8b-4a37-9c60-31b7f0d2a984',
    },
    uniqueClickCount: {
      universalIdentifier: 'd9a4e1c6-5b3f-4e0a-9c8d-4f7b9a3e6c12',
    },
    clickRate: {
      universalIdentifier: '7999aebc-51f4-4b93-9925-717db707c703',
    },
    uniqueOpenCount: {
      universalIdentifier: '865d188f-3178-4173-a986-80d01a8c7147',
    },
    openRate: {
      universalIdentifier: '77529a55-d723-4c91-9df7-0190fd760e93',
    },
    unsubscribeTopicId: {
      universalIdentifier: '0648e7ad-1769-4ff6-a4d5-72da79ef169c',
    },
    list: { universalIdentifier: 'cb24dcdf-f0e8-4c71-8cff-70b714e86530' },
    timelineActivities: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageCampaign,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
      }),
    },
    messages: { universalIdentifier: 'e5a177a7-512b-4778-928e-69777a528f7c' },
    recipients: {
      universalIdentifier: '05a3271c-5b91-493c-8f30-2d27b31d019e',
    },
  },
  messageList: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageList,
    ),
    name: { universalIdentifier: '69b9ed8b-7b26-4108-894f-05700ef7e8ee' },
    description: {
      universalIdentifier: '2484463a-12e0-411e-9586-81892bd7721c',
    },
    members: {
      universalIdentifier: '92df3493-91cf-4665-8587-1b08917d299b',
    },
    campaigns: {
      universalIdentifier: 'e098d838-31ab-4812-91a8-f055f45a6832',
    },
    timelineActivities: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageList,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
      }),
    },
  },
  messageListMember: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageListMember,
    ),
    person: { universalIdentifier: '34288425-8805-42fb-8b98-ee13d09be3d3' },
    list: {
      universalIdentifier: 'd5402005-e8f9-4fbe-8696-b6723cd85018',
    },
  },
  messageChannelMessageAssociation: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageChannelMessageAssociation,
    ),
    messageChannelId: {
      universalIdentifier: '20202020-b658-408f-bd46-3bd2d15d7e52',
    },
    message: {
      universalIdentifier: '20202020-da5d-4ac5-8743-342ab0a0336b',
    },
    messageExternalId: {
      universalIdentifier: '20202020-37d6-438f-b6fd-6503596c8f34',
    },
    messageThread: {
      universalIdentifier: '20202020-fac8-42a8-94dd-44dbc920ae16',
    },
    messageThreadExternalId: {
      universalIdentifier: '20202020-35fb-421e-afa0-0b8e8f7f9018',
    },
    direction: {
      universalIdentifier: '75c9b0f7-9e76-44d4-a2f9-47051e61eec7',
    },
    messageFolders: {
      universalIdentifier: '9bfc9da7-ae2d-44fd-9563-ede90c5d6222',
    },
    accountOwner: {
      universalIdentifier: 'a54a940b-d839-4c47-a02c-5bab7e300841',
    },
    handle: {
      universalIdentifier: 'ff274ea7-69e0-4d54-9389-8ec8f14c7073',
    },
  },
  messageChannelMessageAssociationMessageFolder: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageChannelMessageAssociationMessageFolder,
    ),
    messageChannelMessageAssociation: {
      universalIdentifier: '7411cfa3-4fd9-4b90-a636-940015fd7243',
    },
    messageFolderId: {
      universalIdentifier: 'b3369d31-3856-4a7a-b007-ee353918127c',
    },
  },
  messageParticipant: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageParticipant,
    ),
    message: {
      universalIdentifier: '20202020-985b-429a-9db9-9e55f4898a2a',
    },
    role: {
      universalIdentifier: '20202020-65d1-42f4-8729-c9ec1f52aecd',
    },
    handle: {
      universalIdentifier: '20202020-2456-464e-b422-b965a4db4a0b',
    },
    displayName: {
      universalIdentifier: '20202020-36dd-4a4f-ac02-228425be9fac',
    },
    person: {
      universalIdentifier: '20202020-249d-4e0f-82cd-1b9df5cd3da2',
    },
    workspaceMember: {
      universalIdentifier: '20202020-77a7-4845-99ed-1bcbb478be6f',
    },
    messageCampaign: {
      universalIdentifier: '5bc768db-919f-41da-8c43-df08084d526f',
    },
  },
  messageThread: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageThread,
    ),
    messages: {
      universalIdentifier: '20202020-3115-404f-aade-e1154b28e35a',
    },
    messageChannelMessageAssociations: {
      universalIdentifier: '20202020-314e-40a4-906d-a5d5d6c285f6',
    },
    subject: {
      universalIdentifier: 'a8ddbf8c-1137-45d1-b89e-5ffbd83f67c8',
    },
    messageThreadTargets: {
      universalIdentifier: '8d7c8b17-b835-4082-96bd-de704c491d49',
    },
  },
  messageThreadTarget: {
    target: { universalIdentifier: 'e85e853d-c26e-41b3-bec0-7afc4bdbc2f7' },
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageThreadTarget,
    ),
    messageThread: {
      universalIdentifier: '23ca09e6-149d-452f-bed7-a4aad24d1314',
    },
    isAutomaticallyAssigned: {
      universalIdentifier: '04403730-e960-415a-8790-f0c0f82f3477',
    },
    isManuallyAssigned: {
      universalIdentifier: '16efa36f-d195-42e9-959f-6928164f2395',
    },
    targetPerson: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageThreadTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
      }),
    },
    targetCompany: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageThreadTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
      }),
    },
    targetOpportunity: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageThreadTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
      }),
    },
  },
  message: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.message,
    ),
    headerMessageId: {
      universalIdentifier: '20202020-72b5-416d-aed8-b55609067d01',
    },
    messageThread: {
      universalIdentifier: '20202020-30f2-4ccd-9f5c-e41bb9d26214',
    },
    subject: { universalIdentifier: '20202020-52d1-4036-b9ae-84bd722bb37a' },
    text: { universalIdentifier: '20202020-d2ee-4e7e-89de-9a0a9044a143' },
    receivedAt: {
      universalIdentifier: '20202020-140a-4a2a-9f86-f13b6a979afc',
    },
    messageParticipants: {
      universalIdentifier: '20202020-7cff-4a74-b63c-73228448cbd9',
    },
    messageChannelMessageAssociations: {
      universalIdentifier: '20202020-3cef-43a3-82c6-50e7cfbc9ae4',
    },
    messageCampaign: {
      universalIdentifier: '77cff00b-a0ba-48d6-80de-0d5ccf14e45b',
    },
    isDraft: {
      universalIdentifier: '20202020-4d3a-4b6e-9c1f-2a5e7b9d0c34',
    },
    isEdited: {
      universalIdentifier: '5d7b8309-e564-4c83-89b9-54063921612d',
    },
    attachments: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.message,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
      }),
    },
  },
  note: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.note,
    ),
    title: { universalIdentifier: '20202020-faeb-4c76-8ba6-ccbb0b4a965f' },
    bodyV2: { universalIdentifier: '20202020-a7bb-4d94-be51-8f25181502c8' },
    noteTargets: {
      universalIdentifier: '20202020-1f25-43fe-8b00-af212fdde823',
    },
    attachments: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.note,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
      }),
    },
    timelineActivities: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.note,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
      }),
    },
  },
  noteTarget: {
    target: { universalIdentifier: '20202020-f635-435d-ab8d-e1168b375c70' },
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.noteTarget,
    ),
    note: { universalIdentifier: '20202020-57f3-4f50-9599-fc0f671df003' },
    targetPerson: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.noteTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
      }),
    },
    targetCompany: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.noteTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
      }),
    },
    targetOpportunity: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.noteTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
      }),
    },
  },
  opportunity: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
    ),
    name: { universalIdentifier: '20202020-8609-4f65-a2d9-44009eb422b5' },
    amount: { universalIdentifier: '20202020-583e-4642-8533-db761d5fa82f' },
    closeDate: {
      universalIdentifier: '20202020-527e-44d6-b1ac-c4158d307b97',
    },
    stage: { universalIdentifier: '20202020-6f76-477d-8551-28cd65b2b4b9' },
    pointOfContact: {
      universalIdentifier: '20202020-8dfb-42fc-92b6-01afb759ed16',
    },
    company: { universalIdentifier: '20202020-cbac-457e-b565-adece5fc815f' },
    owner: { universalIdentifier: '20202020-be7e-4d1e-8e19-3d5c7c4b9f2a' },
    taskTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.taskTarget,
      }),
    },
    noteTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.noteTarget,
      }),
    },
    inboxThreadTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThreadTarget,
      }),
    },
    calendarEventTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEventTarget,
      }),
    },
    callTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callTarget,
      }),
    },
    messageThreadTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageThreadTarget,
      }),
    },
    attachments: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
      }),
    },
    timelineActivities: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
      }),
    },
  },
  person: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
    ),
    name: { universalIdentifier: '20202020-3875-44d5-8c33-a6239011cab8' },
    emails: { universalIdentifier: '20202020-3c51-43fa-8b6e-af39e29368ab' },
    linkedinLink: {
      universalIdentifier: '20202020-f1af-48f7-893b-2007a73dd508',
    },
    jobTitle: { universalIdentifier: '20202020-b0d0-415a-bef9-640a26dacd9b' },
    phones: { universalIdentifier: '20202020-0638-448e-8825-439134618022' },
    avatarUrl: {
      universalIdentifier: '20202020-b8a6-40df-961c-373dc5d2ec21',
    },
    avatarFile: {
      universalIdentifier: '20202020-a7c9-4e3d-8f1b-2d5a6b7c8e9f',
    },
    company: { universalIdentifier: '20202020-e2f3-448e-b34c-2d625f0025fd' },
    pointOfContactForOpportunities: {
      universalIdentifier: '20202020-911b-4a7d-b67b-918aa9a5b33a',
    },
    taskTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.taskTarget,
      }),
    },
    noteTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.noteTarget,
      }),
    },
    inboxThreadTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.inboxThreadTarget,
      }),
    },
    calendarEventTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEventTarget,
      }),
    },
    callTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callTarget,
      }),
    },
    messageThreadTargets: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageThreadTarget,
      }),
    },
    attachments: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
      }),
    },
    messageParticipants: {
      universalIdentifier: '20202020-498e-4c61-8158-fa04f0638334',
    },
    calendarEventParticipants: {
      universalIdentifier: '20202020-52ee-45e9-a702-b64b3753e3a9',
    },
    callParticipants: {
      universalIdentifier: '291ccf19-d301-4fe1-b089-1b77e3a87a04',
    },
    timelineActivities: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
      }),
    },
    listMemberships: {
      universalIdentifier: '8b8d1be0-4c94-4413-a2c9-c7ede205a81d',
    },
  },
  accessGroup: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.accessGroup,
    ),
    objectMetadataId: {
      universalIdentifier: 'a1e1a495-ed2e-4e8d-8814-6ef0d1e484d0',
    },
    roleId: {
      universalIdentifier: '0f8c81b0-6d46-4593-97cb-97216de930ff',
    },
    rowLevelPermissionPredicateGroupId: {
      universalIdentifier: '03f12114-2b40-4dc0-9963-6c2e059bc4b3',
    },
    memberFieldValues: {
      universalIdentifier: 'a0d519f8-cc6b-4bb5-b107-89213d683705',
    },
    groupHash: {
      universalIdentifier: '04687cce-1268-4774-b47e-04076a152630',
    },
  },
  recordShare: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.recordShare,
    ),
    recordId: {
      universalIdentifier: '01edb657-6339-475c-b581-784a0c3e0509',
    },
    objectMetadataId: {
      universalIdentifier: '504cec47-6aae-4e5b-85fd-1581b62602e3',
    },
    principalId: {
      universalIdentifier: 'c1849ee2-1d2a-409e-800d-16fc16621257',
    },
    principalType: {
      universalIdentifier: '556161f6-1a01-478e-8f01-acc413102e44',
    },
    accessLevel: {
      universalIdentifier: '943b9926-9620-43de-8a46-8ebfee74dea3',
    },
    rowCause: {
      universalIdentifier: 'be27640e-f739-4d07-8979-dba4526e406a',
    },
    sourceId: {
      universalIdentifier: '534a2244-9feb-4d21-afd9-c9a20052b300',
    },
  },
  shortLink: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.shortLink,
    ),
    authoredTemplateUrl: {
      universalIdentifier: '6f588340-ddff-4113-984b-c37c045d496c',
    },
    resolvedDestinationUrl: {
      universalIdentifier: '5ba068eb-0594-4945-9183-7174a37a9406',
    },
    templateAndResolvedUrlHash: {
      universalIdentifier: '175f7743-b027-4374-b577-6503679d00fc',
    },
  },
  task: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task,
    ),
    title: { universalIdentifier: '20202020-b386-4cb7-aa5a-08d4a4d92680' },
    bodyV2: { universalIdentifier: '20202020-4aa0-4ae8-898d-7df0afd47ab1' },
    dueAt: { universalIdentifier: '20202020-fd99-40da-951b-4cb9a352fce3' },
    status: { universalIdentifier: '20202020-70bc-48f9-89c5-6aa730b151e0' },
    taskTargets: {
      universalIdentifier: '20202020-de9c-4d0e-a452-713d4a3e5fc7',
    },
    attachments: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.attachment,
      }),
    },
    assignee: { universalIdentifier: '20202020-065a-4f42-a906-e20422c1753f' },
    timelineActivities: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
      }),
    },
  },
  taskTarget: {
    target: { universalIdentifier: '20202020-f636-435d-ab8d-e1168b375c71' },
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.taskTarget,
    ),
    task: { universalIdentifier: '20202020-e881-457a-8758-74aaef4ae78a' },
    targetPerson: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.taskTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
      }),
    },
    targetCompany: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.taskTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
      }),
    },
    targetOpportunity: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.taskTarget,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
      }),
    },
  },
  workflowRun: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workflowRun,
    ),
    name: { universalIdentifier: '20202020-b840-4253-aef9-4e5013694587' },
    enqueuedAt: {
      universalIdentifier: '20202020-f1e3-4de1-a461-b5c4fdbc861d',
    },
    startedAt: {
      universalIdentifier: '20202020-a234-4e2d-bd15-85bcea6bb183',
    },
    endedAt: { universalIdentifier: '20202020-e1c1-4b6b-bbbd-b2beaf2e159e' },
    status: { universalIdentifier: '20202020-6b3e-4f9c-8c2b-2e5b8e6d6f3b' },
    state: { universalIdentifier: '20202020-611f-45f3-9cde-d64927e8ec57' },
    stepLogs: {
      universalIdentifier: '20202020-7c4e-4e1a-8fc1-1e3a55d6c2a1',
    },
    coreWorkflowId: {
      universalIdentifier: 'e07d8ac0-6b6e-4685-81fa-50d82ae7f880',
    },
    coreWorkflowVersionId: {
      universalIdentifier: '58e3f476-425d-4c66-b391-779d0412e107',
    },
    timelineActivities: {
      universalIdentifier: getSystemRelationFieldUniversalIdentifier({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workflowRun,
        relationTargetObjectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.timelineActivity,
      }),
    },
  },
  workspaceMember: {
    ...buildStandardObjectSystemFields(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workspaceMember,
    ),
    name: { universalIdentifier: '20202020-e914-43a6-9c26-3603c59065f4' },
    colorScheme: {
      universalIdentifier: '20202020-66bc-47f2-adac-f2ef7c598b63',
    },
    uiScale: {
      universalIdentifier: '20202020-1581-4bfb-b87d-58fa9cd5b817',
    },
    openRecordIn: {
      universalIdentifier: '20202020-1b16-419d-9323-6f3ea850e5d9',
    },
    locale: {
      universalIdentifier: '20202020-402e-4695-b169-794fa015afbe',
    },
    avatarUrl: {
      universalIdentifier: '20202020-0ced-4c4f-a376-c98a966af3f6',
    },
    userEmail: {
      universalIdentifier: '20202020-4c5f-4e09-bebc-9e624e21ecf4',
    },
    jobTitle: {
      universalIdentifier: '20202020-4dd4-4619-826e-08f6c06b374d',
    },
    userId: {
      universalIdentifier: '20202020-75a9-4dfc-bf25-2e4b43e89820',
    },
    assignedTasks: {
      universalIdentifier: '20202020-61dc-4a1c-99e8-38ebf8d2bbeb',
    },
    ownedOpportunities: {
      universalIdentifier: '20202020-9e4d-4b3a-8c1f-6d7e8f9a0b1c',
    },
    accountOwnerForCompanies: {
      universalIdentifier: '20202020-dc29-4bd4-a3c1-29eafa324bee',
    },
    messageParticipants: {
      universalIdentifier: '20202020-8f99-48bc-a5eb-edd33dd54188',
    },
    blocklist: {
      universalIdentifier: '20202020-6cb2-4161-9f29-a4b7f1283859',
    },
    calendarEventParticipants: {
      universalIdentifier: '20202020-0dbc-4841-9ce1-3e793b5b3512',
    },
    callParticipants: {
      universalIdentifier: '13346485-7b1c-43d1-87b1-3f32814a1bc4',
    },
    accountOwnerForCalendarChannelEventAssociations: {
      universalIdentifier: '56aec2c7-5ae1-413c-81e8-880623b8f8b2',
    },
    accountOwnerForMessageChannelMessageAssociations: {
      universalIdentifier: 'cfe10518-02e1-456f-a41a-0cc99b1686fe',
    },
    timelineActivities: {
      universalIdentifier: '20202020-e15b-47b8-94fe-8200e3c66615',
    },
    inboxMessages: {
      universalIdentifier: '211b2717-450a-4f5f-808f-39695c819319',
    },
    inboxThreads: {
      universalIdentifier: 'fbaf92a6-44ae-4b6d-9d10-2c15d84eaea1',
    },
    inboxThreadParticipants: {
      universalIdentifier: 'd1de909f-a0eb-4e94-8903-abec012864c9',
    },
    inboxMessageReactions: {
      universalIdentifier: '9242d7b0-bb3a-4bb6-a830-5e84e722c684',
    },
    assignedInboxThreads: {
      universalIdentifier: 'a89c46f5-cdb7-40e9-9a87-a8ecf0818c3c',
    },
    timeZone: {
      universalIdentifier: '20202020-2d33-4c21-a86e-5943b050dd54',
    },
    dateFormat: {
      universalIdentifier: '20202020-af13-4e11-b1e7-b8cf5ea13dc0',
    },
    timeFormat: {
      universalIdentifier: '20202020-8acb-4cf8-a851-a6ed443c8d81',
    },
    calendarStartDay: {
      universalIdentifier: '20202020-1ecc-4562-84c9-ff3a2f6cce85',
    },
    numberFormat: {
      universalIdentifier: '20202020-7f40-4e7f-b126-11c0eda6b141',
    },
  },
} satisfies Record<string, Record<string, { universalIdentifier: string }>>;
