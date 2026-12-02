import { doNotTranslate } from 'twenty-shared/i18n';

export const CREATE_CHAT_THREAD_MUTATION = doNotTranslate(
  'mutation OutlookAddinCreateChatThread { createChatThread { id } }',
);

export const SEND_CHAT_MESSAGE_MUTATION = doNotTranslate(
  'mutation OutlookAddinSendChatMessage($threadId: UUID!, $text: String!, $messageId: UUID!, $modelId: String) { sendChatMessage(threadId: $threadId, text: $text, messageId: $messageId, modelId: $modelId) { messageId queued streamId } }',
);

export const CHAT_MESSAGES_QUERY = doNotTranslate(
  'query OutlookAddinChatMessages($threadId: UUID!) { chatMessages(threadId: $threadId) { id threadId turnId senderWorkspaceMemberId senderApplicationId role status createdAt processedAt parts { type orderIndex textContent reasoningContent toolName toolCallId toolInput toolOutput state providerExecuted errorMessage } } }',
);

export const AGENT_CHAT_EVENT_SUBSCRIPTION = doNotTranslate(
  'subscription OutlookAddinAgentChatEvent($threadId: UUID) { onAgentChatEvent(threadId: $threadId) { threadId event } }',
);

export const ANSWER_TOOL_CALL_MUTATION = doNotTranslate(
  'mutation OutlookAddinAnswerToolCall($input: AnswerToolCallInput!) { answerToolCall(input: $input) { streamId } }',
);

export const OBJECT_METADATA_QUERY = doNotTranslate(
  'query OutlookAddinObjectMetadata { objects(paging: { first: 1000 }) { edges { node { nameSingular namePlural labelSingular icon isSystem labelIdentifierFieldMetadataId fieldsList { id name label icon type isSystem isActive options relation { type targetObjectMetadata { nameSingular } } } } } } }',
);

export const SEARCH_QUERY = doNotTranslate(
  'query OutlookAddinSearch($searchInput: String!, $limit: Int!) { search(searchInput: $searchInput, limit: $limit) { edges { node { recordId objectNameSingular objectLabelSingular label imageUrl } } } }',
);

export const FIND_PEOPLE_BY_EMAIL_QUERY = doNotTranslate(
  'query OutlookAddinFindPeople($filter: PersonFilterInput) { people(filter: $filter, first: 20) { edges { node { id name { firstName lastName } emails { primaryEmail additionalEmails } } } } }',
);

export const FIND_COMPANIES_BY_DOMAIN_QUERY = doNotTranslate(
  'query OutlookAddinFindCompanies($filter: CompanyFilterInput) { companies(filter: $filter, first: 20) { edges { node { id name domainName { primaryLinkUrl } } } } }',
);

export const CURRENT_WORKSPACE_MEMBER_QUERY = doNotTranslate(
  'query OutlookAddinCurrentWorkspaceMember { currentUser { workspaceMember { id } } }',
);

export const UPDATE_INBOX_THREAD_STATE_MUTATION = doNotTranslate(
  'mutation OutlookAddinUpdateInboxThreadState($threadIds: [UUID!]!, $action: AgentChatInboxAction!, $snoozedUntil: DateTime) { updateAgentChatThreadInboxState(threadIds: $threadIds, action: $action, snoozedUntil: $snoozedUntil) { id } }',
);

export const INBOX_UNREAD_COUNT_QUERY = doNotTranslate(
  'query OutlookAddinInboxUnreadCount { agentChatOpenThreadsSummary { unreadOpenThreadCount } }',
);
