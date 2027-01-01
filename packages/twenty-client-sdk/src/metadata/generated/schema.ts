// @ts-nocheck
export type Scalars = {
    Boolean: boolean,
    Int: number,
    String: string,
    Float: number,
    ID: string,
    BigInt: any,
    ConnectionCursor: any,
    DateTime: string,
    JSON: Record<string, unknown>,
    JSONObject: any,
    RoleManifest: any,
    UUID: string,
    Upload: File,
}

export interface AccessGroupPropagationProgress {
    isInProgress: Scalars['Boolean']
    remainingRecordCount: Scalars['Int']
    totalRecordCount: Scalars['Int']
    __typename: 'AccessGroupPropagationProgress'
}

export interface Agent {
    applicationId?: Scalars['UUID']
    avatarColor?: Scalars['String']
    avatarFace?: Scalars['String']
    avatarShape?: Scalars['String']
    callerPermissions: AgentCallerPermissions
    createdAt: Scalars['DateTime']
    description?: Scalars['String']
    humanReview?: Scalars['JSON']
    icon?: Scalars['String']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    /** @deprecated Derived from applicationId and removed in 2.54: compare applicationId with the workspace custom application instead. */
    isCustom: Scalars['Boolean']
    isPrivate: Scalars['Boolean']
    isSystem: Scalars['Boolean']
    label: Scalars['String']
    modelConfiguration?: Scalars['JSON']
    modelId: Scalars['String']
    name: Scalars['String']
    prompt: Scalars['String']
    responseFormat?: Scalars['JSON']
    roleId?: Scalars['UUID']
    universalIdentifier: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    __typename: 'Agent'
}

export interface AgentCallerPermissions {
    canDelete: Scalars['Boolean']
    canRun: Scalars['Boolean']
    canShare: Scalars['Boolean']
    canUpdate: Scalars['Boolean']
    __typename: 'AgentCallerPermissions'
}

export interface AgentChatChannel {
    applicationId: Scalars['UUID']
    color?: Scalars['String']
    icon?: Scalars['String']
    id: Scalars['UUID']
    isAccessible?: Scalars['Boolean']
    /** @deprecated Derived from applicationId and removed in 2.54: compare applicationId with the workspace custom application instead. */
    isCustom: Scalars['Boolean']
    name: Scalars['String']
    position: Scalars['Float']
    roleIds: Scalars['UUID'][]
    __typename: 'AgentChatChannel'
}

export type AgentChatChannelAssignmentFilter = 'ANY' | 'ASSIGNED' | 'ASSIGNED_TO_ME' | 'UNASSIGNED'

export interface AgentChatChannelRole {
    /** @deprecated Use canAccessAllInboxChannels instead. */
    canAccessAllAgentChatChannels: Scalars['Boolean']
    canAccessAllInboxChannels: Scalars['Boolean']
    icon?: Scalars['String']
    id: Scalars['UUID']
    label: Scalars['String']
    __typename: 'AgentChatChannelRole'
}

export interface AgentChatChannelShare {
    hasAiAccess: Scalars['Boolean']
    id: Scalars['ID']
    principalId: Scalars['UUID']
    principalType: RecordSharePrincipalType
    rowCause: RecordShareRowCause
    __typename: 'AgentChatChannelShare'
}

export interface AgentChatChannelSharing {
    roles: AgentChatChannelSharingRole[]
    shares: AgentChatChannelShare[]
    __typename: 'AgentChatChannelSharing'
}

export interface AgentChatChannelSharingRole {
    id: Scalars['UUID']
    label: Scalars['String']
    __typename: 'AgentChatChannelSharingRole'
}

export interface AgentChatChannelSummary {
    assignedCount: Scalars['Int']
    assignedToMeCount: Scalars['Int']
    channelId: Scalars['UUID']
    doneCount: Scalars['Int']
    mentionedCount: Scalars['Int']
    needsInputCount: Scalars['Int']
    openCount: Scalars['Int']
    snoozedCount: Scalars['Int']
    unassignedCount: Scalars['Int']
    __typename: 'AgentChatChannelSummary'
}

export type AgentChatChannelThreadFilter = 'ANY' | 'MENTIONED' | 'NEEDS_INPUT'

export interface AgentChatChannelThreadIds {
    endCursor?: Scalars['String']
    hasNextPage: Scalars['Boolean']
    threadIds: Scalars['UUID'][]
    __typename: 'AgentChatChannelThreadIds'
}

export type AgentChatChannelThreadStatus = 'DONE' | 'OPEN' | 'SNOOZED'

export interface AgentChatEvent {
    event: Scalars['JSON']
    threadId?: Scalars['String']
    __typename: 'AgentChatEvent'
}

export type AgentChatInboxAction = 'ARCHIVE' | 'MOVE_TO_INBOX' | 'READ' | 'SNOOZE' | 'SUBSCRIBE' | 'UNREAD' | 'UNSUBSCRIBE'

export interface AgentChatThread {
    contextWindowTokens?: Scalars['Int']
    conversationSize: Scalars['Int']
    createdAt: Scalars['DateTime']
    deletedAt?: Scalars['DateTime']
    id: Scalars['ID']
    isAssistantParticipant: Scalars['Boolean']
    title?: Scalars['String']
    totalCacheReadTokens: Scalars['Int']
    totalInputCredits: Scalars['Float']
    totalInputTokens: Scalars['Int']
    totalOutputCredits: Scalars['Float']
    totalOutputTokens: Scalars['Int']
    updatedAt: Scalars['DateTime']
    __typename: 'AgentChatThread'
}

export interface AgentChatThreadParticipant {
    archivedAt?: Scalars['DateTime']
    id: Scalars['UUID']
    isSubscribed: Scalars['Boolean']
    lastMentionedAt?: Scalars['DateTime']
    lastReadAt?: Scalars['DateTime']
    mentionsResolvedAt?: Scalars['DateTime']
    snoozedUntil?: Scalars['DateTime']
    threadId: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    __typename: 'AgentChatThreadParticipant'
}

export interface AgentDailyRunCount {
    completedRunCount: Scalars['Int']
    credits: Scalars['Float']
    /** Day in the requested time zone, as YYYY-MM-DD */
    day: Scalars['String']
    failedRunCount: Scalars['Int']
    /** Runs neither completed nor failed, such as running or cancelled */
    otherRunCount: Scalars['Int']
    __typename: 'AgentDailyRunCount'
}

export interface AgentMessage {
    agentId?: Scalars['UUID']
    createdAt: Scalars['DateTime']
    id: Scalars['UUID']
    isBuiltInAssistant: Scalars['Boolean']
    parts: AgentMessagePart[]
    processedAt?: Scalars['DateTime']
    reactions: AgentMessageReactionSummary[]
    role: Scalars['String']
    senderApplicationId?: Scalars['UUID']
    senderWorkspaceMemberId?: Scalars['UUID']
    status: Scalars['String']
    threadId: Scalars['UUID']
    turnId?: Scalars['UUID']
    __typename: 'AgentMessage'
}

export interface AgentMessagePart {
    createdAt: Scalars['DateTime']
    errorMessage?: Scalars['String']
    fileFilename?: Scalars['String']
    fileId?: Scalars['UUID']
    fileMediaType?: Scalars['String']
    fileUrl?: Scalars['String']
    id: Scalars['UUID']
    messageId: Scalars['UUID']
    orderIndex: Scalars['Int']
    providerExecuted?: Scalars['Boolean']
    providerMetadata?: Scalars['JSON']
    reasoningContent?: Scalars['String']
    sourceDocumentFilename?: Scalars['String']
    sourceDocumentMediaType?: Scalars['String']
    sourceDocumentSourceId?: Scalars['String']
    sourceDocumentTitle?: Scalars['String']
    sourceUrlSourceId?: Scalars['String']
    sourceUrlTitle?: Scalars['String']
    sourceUrlUrl?: Scalars['String']
    state?: Scalars['String']
    textContent?: Scalars['String']
    toolCallId?: Scalars['String']
    toolInput?: Scalars['JSON']
    toolName?: Scalars['String']
    toolOutput?: Scalars['JSON']
    type: Scalars['String']
    __typename: 'AgentMessagePart'
}

export interface AgentMessageReactionSummary {
    agentIds: Scalars['UUID'][]
    emoji: Scalars['String']
    hasAssistantReacted: Scalars['Boolean']
    workspaceMemberIds: Scalars['UUID'][]
    __typename: 'AgentMessageReactionSummary'
}

export interface AgentRecentRun {
    createdAt: Scalars['DateTime']
    id: Scalars['UUID']
    status: AgentTurnStatus
    __typename: 'AgentRecentRun'
}

export interface AgentRun {
    canReadThread: Scalars['Boolean']
    createdAt: Scalars['DateTime']
    creatorName: Scalars['String']
    creatorSource: Scalars['String']
    credits?: Scalars['Float']
    endedAt?: Scalars['DateTime']
    errorMessage?: Scalars['String']
    id: Scalars['UUID']
    input?: Scalars['String']
    inputTokens?: Scalars['Int']
    modelId?: Scalars['String']
    outputTokens?: Scalars['Int']
    reply?: Scalars['String']
    startedAt?: Scalars['DateTime']
    status: AgentTurnStatus
    threadId?: Scalars['UUID']
    threadTitle?: Scalars['String']
    toolNames: Scalars['String'][]
    /** Inbox channel whose members must answer before a waiting run continues */
    waitingForInboxChannelId?: Scalars['UUID']
    /** Member who must answer before a waiting run continues */
    waitingForWorkspaceMemberId?: Scalars['UUID']
    __typename: 'AgentRun'
}

export interface AgentRunInsights {
    agentId: Scalars['UUID']
    /** Average duration of completed runs over the same 14 days */
    averageDurationInMs?: Scalars['Float']
    /** Credits spent over the same 14 days */
    credits: Scalars['Float']
    /** One entry per calendar day of the last 14 days in the requested time zone, oldest first */
    dailyRunCounts: AgentDailyRunCount[]
    /** Runs over the last 14 days, the same window as the agents list run count */
    runCount: Scalars['Int']
    /** Input and output tokens used over the same 14 days */
    tokenCount: Scalars['Float']
    __typename: 'AgentRunInsights'
}

export interface AgentRunSummary {
    agentId: Scalars['UUID']
    /** Most recent runs first */
    recentRuns: AgentRecentRun[]
    runCountLast14Days: Scalars['Int']
    __typename: 'AgentRunSummary'
}

export type AgentTurnStatus = 'CANCELLED' | 'COMPLETED' | 'FAILED' | 'RUNNING' | 'WAITING_FOR_INPUT'

export interface AggregateChartConfiguration {
    aggregateFieldMetadataId: Scalars['UUID']
    aggregateOperation: AggregateOperations
    configurationType: WidgetConfigurationType
    description?: Scalars['String']
    displayDataLabel?: Scalars['Boolean']
    filter?: Scalars['JSON']
    firstDayOfTheWeek?: Scalars['Int']
    label?: Scalars['String']
    numberFormat?: ChartNumberFormat
    prefix?: Scalars['String']
    ratioAggregateConfig?: RatioAggregateConfig
    suffix?: Scalars['String']
    timezone?: Scalars['String']
    __typename: 'AggregateChartConfiguration'
}

export type AggregateOperations = 'AVG' | 'COUNT' | 'COUNT_EMPTY' | 'COUNT_FALSE' | 'COUNT_NOT_EMPTY' | 'COUNT_TRUE' | 'COUNT_UNIQUE_VALUES' | 'MAX' | 'MIN' | 'PERCENTAGE_EMPTY' | 'PERCENTAGE_NOT_EMPTY' | 'SUM'

export type AiChatAssistantMode = 'AUTOMATIC' | 'MENTION_ONLY' | 'NEVER'

export interface AiChatAssistantProfile {
    avatarColor: Scalars['String']
    avatarFace: Scalars['String']
    avatarShape: Scalars['String']
    displayName: Scalars['String']
    isAvatarAnimated: Scalars['Boolean']
    __typename: 'AiChatAssistantProfile'
}

export interface AiChatUsage {
    consumedValue?: Scalars['BigInt']
    kind: Scalars['String']
    limitValue: Scalars['BigInt']
    periodEnd?: Scalars['DateTime']
    __typename: 'AiChatUsage'
}

export interface AiChatUserCreditsUsage {
    consumedValue?: Scalars['BigInt']
    limitValue: Scalars['BigInt']
    periodEnd: Scalars['DateTime']
    __typename: 'AiChatUserCreditsUsage'
}

export interface AiDataPolicy {
    isProductImprovementDataSharingEnabled: Scalars['Boolean']
    isZeroDataRetentionRequired: Scalars['Boolean']
    requiredDataResidencyRegion?: Scalars['String']
    __typename: 'AiDataPolicy'
}

export type AiModelTier = 'balanced' | 'extraFast' | 'extraSmart' | 'fast' | 'smart'

export interface AiRunUsage {
    inputTokens: Scalars['Int']
    outputTokens: Scalars['Int']
    __typename: 'AiRunUsage'
}

export interface AiSystemPromptPreview {
    estimatedTokenCount: Scalars['Int']
    sections: AiSystemPromptSection[]
    __typename: 'AiSystemPromptPreview'
}

export interface AiSystemPromptSection {
    content: Scalars['String']
    estimatedTokenCount: Scalars['Int']
    title: Scalars['String']
    __typename: 'AiSystemPromptSection'
}

export type AllMetadataName = 'agent' | 'agentChatChannel' | 'agentChatChannelRole' | 'applicationVariable' | 'commandMenuItem' | 'connectionProvider' | 'eventMetadata' | 'fieldMetadata' | 'fieldMetadataOption' | 'fieldPermission' | 'frontComponent' | 'index' | 'logicFunction' | 'mcpServer' | 'messagingProvider' | 'navigationMenuItem' | 'objectMetadata' | 'objectPermission' | 'pageLayout' | 'pageLayoutFilter' | 'pageLayoutFilterBinding' | 'pageLayoutTab' | 'pageLayoutWidget' | 'permissionFlag' | 'relatedRecordPath' | 'role' | 'roleApplication' | 'rolePermissionFlag' | 'roleTarget' | 'rowLevelPermissionPredicate' | 'rowLevelPermissionPredicateGroup' | 'rowLevelPermissionRule' | 'searchFieldMetadata' | 'settingsMenuItem' | 'skill' | 'timelineActivityType' | 'trigger' | 'validationRule' | 'view' | 'viewField' | 'viewFieldGroup' | 'viewFilter' | 'viewFilterGroup' | 'viewGroup' | 'viewSort' | 'webhook' | 'workflow' | 'workflowVersion'

export interface Analytics {
    /** Boolean that confirms query was dispatched */
    success: Scalars['Boolean']
    __typename: 'Analytics'
}

export type AnalyticsType = 'PAGEVIEW' | 'TRACK'

export interface ApiConfig {
    mutationMaximumAffectedRecords: Scalars['Float']
    __typename: 'ApiConfig'
}

export interface ApiKey {
    createdAt: Scalars['DateTime']
    expiresAt: Scalars['DateTime']
    id: Scalars['UUID']
    name: Scalars['String']
    revokedAt?: Scalars['DateTime']
    role: Role
    updatedAt: Scalars['DateTime']
    __typename: 'ApiKey'
}

export interface ApiKeyForRole {
    expiresAt: Scalars['DateTime']
    id: Scalars['UUID']
    name: Scalars['String']
    revokedAt?: Scalars['DateTime']
    __typename: 'ApiKeyForRole'
}

export interface ApiKeyToken {
    token: Scalars['String']
    __typename: 'ApiKeyToken'
}

export interface AppConnection {
    accessToken?: Scalars['String']
    authFailedAt?: Scalars['String']
    authFailedReason?: Scalars['String']
    externalAccountId?: Scalars['String']
    handle: Scalars['String']
    id: Scalars['ID']
    logoUrl?: Scalars['String']
    name: Scalars['String']
    providerName: Scalars['String']
    providerType: Scalars['String']
    scope: ConnectedAccountScope
    scopes: Scalars['String'][]
    userWorkspaceId: Scalars['String']
    /** @deprecated Use scope instead. */
    visibility: Scalars['String']
    workspaceMemberId?: Scalars['String']
    __typename: 'AppConnection'
}

export interface AppKeyValue {
    key: Scalars['String']
    scope: AppKeyValueScope
    value?: Scalars['JSON']
    __typename: 'AppKeyValue'
}


/** WORKSPACE entries are private to one workspace install of the application. SERVER entries are shared across every install: the value is always the claiming workspaceId and only that workspace can overwrite or delete the key. */
export type AppKeyValueScope = 'SERVER' | 'WORKSPACE'

export interface Application {
    agents: Agent[]
    applicationRegistration?: ApplicationRegistrationSummary
    applicationRegistrationId?: Scalars['UUID']
    applicationVariables: ApplicationVariable[]
    autoUpgrade: Scalars['Boolean']
    availablePackages: Scalars['JSON']
    canBeUninstalled: Scalars['Boolean']
    commandMenuItems: CommandMenuItem[]
    content?: ApplicationContent
    createdAt: Scalars['DateTime']
    defaultLogicFunctionRole?: Role
    /** @deprecated Use requestedRoleId instead */
    defaultRoleId?: Scalars['String']
    description?: Scalars['String']
    frontComponents: FrontComponent[]
    functionsBaseUrl?: Scalars['String']
    grantRoleId?: Scalars['UUID']
    grantedIframeMediaPermissions: IframeMediaPermission[]
    healthCheckLogicFunctionId?: Scalars['UUID']
    id: Scalars['UUID']
    isUninstallBlockedByOtherWorkspaceInstallations: Scalars['Boolean']
    logicFunctions: LogicFunction[]
    logoFileId?: Scalars['UUID']
    logoUrl?: Scalars['String']
    name: Scalars['String']
    objects: Object[]
    packageJsonChecksum?: Scalars['String']
    packageJsonFileId?: Scalars['UUID']
    pendingPermissions?: ApplicationPendingPermissions
    primaryPublicDomainId?: Scalars['UUID']
    requestedIframeMediaPermissions: IframeMediaPermission[]
    requestedRoleId?: Scalars['UUID']
    runHealthCheckOnUserPreferences: Scalars['Boolean']
    settingsCustomTabFrontComponentId?: Scalars['UUID']
    settingsMenuItems?: SettingsMenuItem[]
    universalIdentifier: Scalars['String']
    version?: Scalars['String']
    yarnLockChecksum?: Scalars['String']
    yarnLockFileId?: Scalars['UUID']
    __typename: 'Application'
}

export interface ApplicationAuthorization {
    applicationId: Scalars['UUID']
    applicationLogoUrl?: Scalars['String']
    applicationName: Scalars['String']
    applicationUniversalIdentifier?: Scalars['String']
    createdAt: Scalars['DateTime']
    id: Scalars['UUID']
    lastAuthorizedAt?: Scalars['DateTime']
    lastUsedAt: Scalars['DateTime']
    marketplaceAppUniversalIdentifier?: Scalars['String']
    scopes?: Scalars['String'][]
    userId: Scalars['UUID']
    workspaceId: Scalars['UUID']
    __typename: 'ApplicationAuthorization'
}

export interface ApplicationBillingOperationAmount {
    creditsPerUnitMicro?: Scalars['Int']
    label: Scalars['String']
    operation: Scalars['String']
    status: ApplicationBillingOperationAmountStatus
    __typename: 'ApplicationBillingOperationAmount'
}

export type ApplicationBillingOperationAmountStatus = 'DECLARED' | 'PENDING' | 'RETIRED'

export interface ApplicationBillingPrice {
    amountCents: Scalars['Int']
    billingPeriod: ApplicationBillingPricePeriod
    currency: ApplicationBillingPriceCurrency
    freeQuantity?: Scalars['Int']
    label: Scalars['String']
    per?: ApplicationBillingPriceUnit
    type: ApplicationBillingPriceType
    universalIdentifier: Scalars['String']
    __typename: 'ApplicationBillingPrice'
}

export type ApplicationBillingPriceCurrency = 'USD'

export type ApplicationBillingPricePeriod = 'MONTHLY'

export type ApplicationBillingPriceType = 'RECURRING'

export type ApplicationBillingPriceUnit = 'CONNECTED_ACCOUNT' | 'WORKSPACE_MEMBER'

export interface ApplicationCapabilityGrant {
    grantedCapabilities: Scalars['String'][]
    id: Scalars['UUID']
    __typename: 'ApplicationCapabilityGrant'
}

export interface ApplicationConnectedAccountDTO {
    applicationId?: Scalars['UUID']
    archivedAt?: Scalars['DateTime']
    authFailedAt?: Scalars['DateTime']
    authFailedReason?: Scalars['String']
    connectionParameters?: PublicImapSmtpCaldavConnectionParameters
    connectionProviderId?: Scalars['UUID']
    createdAt: Scalars['DateTime']
    handle: Scalars['String']
    handleAliases?: Scalars['String'][]
    id: Scalars['UUID']
    /** @deprecated Ownership no longer gates connection actions, every application admin manages a workspace-shared connection */
    isOwnedByCurrentUser: Scalars['Boolean']
    lastCredentialsRefreshedAt?: Scalars['DateTime']
    lastSignedInAt?: Scalars['DateTime']
    name?: Scalars['String']
    provider: Scalars['String']
    scope: ConnectedAccountScope
    scopes?: Scalars['String'][]
    updatedAt: Scalars['DateTime']
    userWorkspaceId: Scalars['UUID']
    /** @deprecated Use scope instead. */
    visibility: Scalars['String']
    __typename: 'ApplicationConnectedAccountDTO'
}

export interface ApplicationConnectedMemberCount {
    applicationId: Scalars['UUID']
    connectedMemberCount: Scalars['Int']
    __typename: 'ApplicationConnectedMemberCount'
}

export interface ApplicationConnectionProvider {
    applicationId: Scalars['String']
    displayName: Scalars['String']
    hasConnectionCheck: Scalars['Boolean']
    id: Scalars['UUID']
    logoUrl?: Scalars['String']
    name: Scalars['String']
    oauth?: ApplicationConnectionProviderOAuthConfig
    scope: ConnectionProviderScope
    type: Scalars['String']
    __typename: 'ApplicationConnectionProvider'
}

export interface ApplicationConnectionProviderOAuthConfig {
    isClientCredentialsConfigured: Scalars['Boolean']
    scopes: Scalars['String'][]
    __typename: 'ApplicationConnectionProviderOAuthConfig'
}

export interface ApplicationContent {
    agents: ApplicationContentItem[]
    commandMenuItems: ApplicationContentItem[]
    connectionProviders: ApplicationContentItem[]
    fields: ApplicationContentItem[]
    frontComponents: ApplicationContentItem[]
    indexes: ApplicationContentItem[]
    logicFunctions: ApplicationContentItem[]
    mcpServers: ApplicationContentItem[]
    navigationMenuItems: ApplicationContentItem[]
    objects: ApplicationContentItem[]
    pageLayoutTabs: ApplicationContentItem[]
    pageLayouts: ApplicationContentItem[]
    permissionFlags: ApplicationContentItem[]
    publicAssets: ApplicationContentItem[]
    roles: ApplicationContentItem[]
    skills: ApplicationContentItem[]
    translations: ApplicationContentItem[]
    viewFields: ApplicationContentItem[]
    views: ApplicationContentItem[]
    workflows: ApplicationContentItem[]
    __typename: 'ApplicationContent'
}

export interface ApplicationContentItem {
    color?: Scalars['String']
    count?: Scalars['Int']
    description?: Scalars['String']
    fieldUniversalIdentifier?: Scalars['String']
    icon?: Scalars['String']
    id?: Scalars['String']
    label: Scalars['String']
    objectUniversalIdentifier?: Scalars['String']
    parentLabel?: Scalars['String']
    parentUniversalIdentifier?: Scalars['String']
    position?: Scalars['Float']
    tag?: Scalars['String']
    timeoutSeconds?: Scalars['Int']
    universalIdentifier: Scalars['String']
    __typename: 'ApplicationContentItem'
}

export interface ApplicationExport {
    application: ApplicationExportApplication
    coverage: ApplicationExportCoverageEntry[]
    files: ApplicationExportFile[]
    manifest: Scalars['JSON']
    __typename: 'ApplicationExport'
}

export interface ApplicationExportApplication {
    displayName: Scalars['String']
    sourceType: ApplicationRegistrationSourceType
    universalIdentifier: Scalars['String']
    __typename: 'ApplicationExportApplication'
}

export interface ApplicationExportCoverageEntry {
    metadataName: Scalars['String']
    reason?: Scalars['String']
    status: ApplicationExportCoverageStatus
    universalIdentifier: Scalars['String']
    __typename: 'ApplicationExportCoverageEntry'
}

export type ApplicationExportCoverageStatus = 'ENGINE_DERIVED' | 'EXCLUDED' | 'EXPORTED' | 'FOREIGN_OWNED' | 'UNSUPPORTED'

export interface ApplicationExportFile {
    /** Base64 for public-asset files or when encoding is base64, otherwise UTF-8 text. */
    content: Scalars['String']
    encoding?: Scalars['String']
    folder: Scalars['String']
    path: Scalars['String']
    __typename: 'ApplicationExportFile'
}

export interface ApplicationFile {
    fileFolder: FileFolder
    path: Scalars['String']
    sha256?: Scalars['String']
    __typename: 'ApplicationFile'
}

export interface ApplicationFileCompletionError {
    fileId: Scalars['UUID']
    message: Scalars['String']
    __typename: 'ApplicationFileCompletionError'
}

export interface ApplicationFileUploadError {
    fileFolder: FileFolder
    filePath: Scalars['String']
    message: Scalars['String']
    __typename: 'ApplicationFileUploadError'
}

export interface ApplicationFileUploadTarget {
    contentType: Scalars['String']
    expiresAt: Scalars['DateTime']
    fileFolder: FileFolder
    fileId: Scalars['UUID']
    filePath: Scalars['String']
    uploadUrl: Scalars['String']
    __typename: 'ApplicationFileUploadTarget'
}

export interface ApplicationHealthCheckAction {
    label: Scalars['String']
    location?: Scalars['String']
    __typename: 'ApplicationHealthCheckAction'
}

export interface ApplicationHealthCheckResult {
    action?: ApplicationHealthCheckAction
    description?: Scalars['String']
    status: ApplicationHealthStatus
    title?: Scalars['String']
    __typename: 'ApplicationHealthCheckResult'
}

export type ApplicationHealthStatus = 'ERROR' | 'INFO' | 'NEUTRAL' | 'OK' | 'SUCCESS' | 'UNKNOWN' | 'WARNING'

export interface ApplicationMonitoring {
    activity: ApplicationMonitoringActivityBucket[]
    bucketSizeInSeconds: Scalars['Int']
    creditUsage?: ApplicationMonitoringCreditBucket[]
    creditsUsed?: Scalars['Float']
    failedRunCount: Scalars['Int']
    functions: ApplicationMonitoringFunction[]
    issues: ApplicationMonitoringIssue[]
    lifecycle: ApplicationMonitoringLifecycleBucket[]
    lifecycleFailureCount: Scalars['Int']
    lookbackInHours: Scalars['Int']
    periodEnd: Scalars['DateTime']
    periodStart: Scalars['DateTime']
    rateLimitEventCount: Scalars['Int']
    runCount: Scalars['Int']
    subscriptions?: ApplicationMonitoringSubscriptions
    versions: ApplicationMonitoringVersion[]
    __typename: 'ApplicationMonitoring'
}

export interface ApplicationMonitoringActivityBucket {
    bucketStart: Scalars['DateTime']
    errorCount: Scalars['Int']
    rateLimitedJobCount: Scalars['Int']
    rateLimitedRequestCount: Scalars['Int']
    __typename: 'ApplicationMonitoringActivityBucket'
}

export interface ApplicationMonitoringCreditBucket {
    bucketStart: Scalars['DateTime']
    creditsUsed: Scalars['Float']
    operationLabel?: Scalars['String']
    operationType: Scalars['String']
    __typename: 'ApplicationMonitoringCreditBucket'
}

export interface ApplicationMonitoringFunction {
    failedRunCount: Scalars['Int']
    logicFunctionName: Scalars['String']
    p95DurationMs: Scalars['Float']
    runCount: Scalars['Int']
    __typename: 'ApplicationMonitoringFunction'
}

export interface ApplicationMonitoringIssue {
    affectedInstallCount: Scalars['Int']
    errorCode: Scalars['String']
    eventCount: Scalars['Int']
    lastSeenAt: Scalars['DateTime']
    level: Scalars['String']
    logicFunctionName: Scalars['String']
    source: Scalars['String']
    versions: Scalars['String'][]
    __typename: 'ApplicationMonitoringIssue'
}

export interface ApplicationMonitoringLifecycleBucket {
    bucketStart: Scalars['DateTime']
    failedCount: Scalars['Int']
    installCount: Scalars['Int']
    uninstallCount: Scalars['Int']
    upgradeCount: Scalars['Int']
    __typename: 'ApplicationMonitoringLifecycleBucket'
}

export interface ApplicationMonitoringSubscriptionPrice {
    activeSubscriptionCount: Scalars['Int']
    amountCents: Scalars['Int']
    billedQuantity: Scalars['Int']
    label: Scalars['String']
    monthlyRecurringRevenueCents: Scalars['Int']
    per?: ApplicationBillingPriceUnit
    priceUniversalIdentifier: Scalars['String']
    trialingSubscriptionCount: Scalars['Int']
    __typename: 'ApplicationMonitoringSubscriptionPrice'
}

export interface ApplicationMonitoringSubscriptions {
    activeSubscriptionCount: Scalars['Int']
    monthlyRecurringRevenueCents: Scalars['Int']
    prices: ApplicationMonitoringSubscriptionPrice[]
    trialingSubscriptionCount: Scalars['Int']
    __typename: 'ApplicationMonitoringSubscriptions'
}

export interface ApplicationMonitoringVersion {
    activeInstallCount: Scalars['Int']
    failedRunCount: Scalars['Int']
    runCount: Scalars['Int']
    version: Scalars['String']
    __typename: 'ApplicationMonitoringVersion'
}

export interface ApplicationPendingApplicationPermission {
    applicationUniversalIdentifier: Scalars['String']
    canAccessAllPermissionFlags: Scalars['Boolean']
    canAccessApplication: Scalars['Boolean']
    __typename: 'ApplicationPendingApplicationPermission'
}

export interface ApplicationPendingObjectRecordsPermissions {
    canCreateAllRecords: Scalars['Boolean']
    canDestroyAllRecords: Scalars['Boolean']
    canReadAllRecords: Scalars['Boolean']
    canSoftDeleteAllRecords: Scalars['Boolean']
    canUpdateAllRecords: Scalars['Boolean']
    objectMetadataId: Scalars['UUID']
    objectUniversalIdentifier: Scalars['String']
    __typename: 'ApplicationPendingObjectRecordsPermissions'
}

export interface ApplicationPendingPermissions {
    applicationPermissions: ApplicationPendingApplicationPermission[]
    /** @deprecated Use canAccessAllInboxChannels instead. */
    canAccessAllAgentChatChannels: Scalars['Boolean']
    canAccessAllApplications: Scalars['Boolean']
    canAccessAllInboxChannels: Scalars['Boolean']
    canAccessAllTools: Scalars['Boolean']
    canUpdateAllSettings: Scalars['Boolean']
    permissionFlagUniversalIdentifiers: Scalars['String'][]
    recordsPermissions: ApplicationPendingRecordsPermissions
    __typename: 'ApplicationPendingPermissions'
}

export interface ApplicationPendingRecordsPermissions {
    canCreateAllRecords: Scalars['Boolean']
    canDestroyAllRecords: Scalars['Boolean']
    canReadAllRecords: Scalars['Boolean']
    canSoftDeleteAllRecords: Scalars['Boolean']
    canUpdateAllRecords: Scalars['Boolean']
    objects: ApplicationPendingObjectRecordsPermissions[]
    __typename: 'ApplicationPendingRecordsPermissions'
}

export interface ApplicationPlanPriceInclusion {
    includedPerWorkspace?: Scalars['Int']
    includedPerWorkspaceMember?: Scalars['Int']
    isFullyIncluded: Scalars['Boolean']
    priceUniversalIdentifier: Scalars['String']
    __typename: 'ApplicationPlanPriceInclusion'
}

export interface ApplicationPreferences {
    applicationId: Scalars['UUID']
    connectionProviders: ApplicationConnectionProvider[]
    settingsMenuItems: SettingsMenuItem[]
    variables: UserApplicationVariableValue[]
    __typename: 'ApplicationPreferences'
}

export interface ApplicationRegistration {
    billingOperationAmounts: ApplicationBillingOperationAmount[]
    billingPrices: ApplicationBillingPrice[]
    createdAt: Scalars['DateTime']
    galleryImagesUrls: Scalars['String'][]
    id: Scalars['UUID']
    isConfigured: Scalars['Boolean']
    isListed: Scalars['Boolean']
    isPreInstalled: Scalars['Boolean']
    latestAvailableVersion?: Scalars['String']
    logoUrl?: Scalars['String']
    name: Scalars['String']
    oAuthClientId: Scalars['String']
    oAuthRedirectUris: Scalars['String'][]
    oAuthScopes: Scalars['String'][]
    ownerWorkspaceId?: Scalars['UUID']
    sourcePackage?: Scalars['String']
    sourceType: ApplicationRegistrationSourceType
    universalIdentifier: Scalars['String']
    updatedAt: Scalars['DateTime']
    __typename: 'ApplicationRegistration'
}

export type ApplicationRegistrationSourceType = 'BUNDLED' | 'LOCAL' | 'NPM' | 'OAUTH_ONLY' | 'TARBALL'

export interface ApplicationRegistrationStats {
    activeInstalls: Scalars['Int']
    autoUpdateEnabled: Scalars['Int']
    creditsUsedBreakdown?: CreditUsedItem[]
    mostInstalledVersion?: Scalars['String']
    suspendedInstalls: Scalars['Int']
    totalCreditsUsed?: Scalars['Float']
    versionDistribution: VersionDistributionEntry[]
    __typename: 'ApplicationRegistrationStats'
}

export interface ApplicationRegistrationSummary {
    id: Scalars['UUID']
    latestAvailableVersion?: Scalars['String']
    logoUrl?: Scalars['String']
    sourceType: ApplicationRegistrationSourceType
    __typename: 'ApplicationRegistrationSummary'
}

export interface ApplicationRegistrationVariable {
    createdAt: Scalars['DateTime']
    description: Scalars['String']
    id: Scalars['UUID']
    isDeprecated: Scalars['Boolean']
    isFilled: Scalars['Boolean']
    isRequired: Scalars['Boolean']
    isSecret: Scalars['Boolean']
    key: Scalars['String']
    options?: Scalars['JSON']
    type: Scalars['String']
    updatedAt: Scalars['DateTime']
    value?: Scalars['String']
    __typename: 'ApplicationRegistrationVariable'
}

export interface ApplicationTokenPair {
    applicationAccessToken: AuthToken
    applicationRefreshToken: AuthToken
    __typename: 'ApplicationTokenPair'
}

export interface ApplicationVariable {
    description: Scalars['String']
    id: Scalars['UUID']
    isDeprecated: Scalars['Boolean']
    isRequired: Scalars['Boolean']
    isSecret: Scalars['Boolean']
    key: Scalars['String']
    label: Scalars['String']
    options?: Scalars['JSON']
    scope: ApplicationVariableScope
    type: Scalars['String']
    value: Scalars['String']
    __typename: 'ApplicationVariable'
}

export type ApplicationVariableScope = 'USER' | 'WORKSPACE'

export interface ApprovedAccessDomain {
    createdAt: Scalars['DateTime']
    domain: Scalars['String']
    id: Scalars['UUID']
    isValidated: Scalars['Boolean']
    __typename: 'ApprovedAccessDomain'
}

export interface AuthBypassProviders {
    google: Scalars['Boolean']
    microsoft: Scalars['Boolean']
    password: Scalars['Boolean']
    __typename: 'AuthBypassProviders'
}

export interface AuthProviders {
    google: Scalars['Boolean']
    magicLink: Scalars['Boolean']
    microsoft: Scalars['Boolean']
    password: Scalars['Boolean']
    sso: SSOIdentityProvider[]
    __typename: 'AuthProviders'
}

export interface AuthToken {
    expiresAt: Scalars['DateTime']
    token: Scalars['String']
    __typename: 'AuthToken'
}

export interface AuthTokenPair {
    accessOrWorkspaceAgnosticToken: AuthToken
    /** @deprecated Always null. Will be removed. */
    refreshToken?: AuthToken
    __typename: 'AuthTokenPair'
}

export interface AuthTokens {
    tokens: AuthTokenPair
    __typename: 'AuthTokens'
}

export interface AuthorizeApp {
    redirectUrl: Scalars['String']
    __typename: 'AuthorizeApp'
}

export interface AutocompleteResult {
    placeId: Scalars['String']
    text: Scalars['String']
    __typename: 'AutocompleteResult'
}

export interface AvailableWorkspace {
    displayName?: Scalars['String']
    id: Scalars['UUID']
    /** @deprecated Always null. Will be removed. */
    inviteHash?: Scalars['String']
    loginToken?: Scalars['String']
    logo?: Scalars['String']
    personalInviteToken?: Scalars['String']
    sso: SSOConnection[]
    workspaceUrls: WorkspaceUrls
    __typename: 'AvailableWorkspace'
}

export interface AvailableWorkspaces {
    availableWorkspacesForSignIn: AvailableWorkspace[]
    availableWorkspacesForSignUp: AvailableWorkspace[]
    __typename: 'AvailableWorkspaces'
}

export interface AvailableWorkspacesAndAccessTokens {
    availableWorkspaces: AvailableWorkspaces
    tokens: AuthTokenPair
    __typename: 'AvailableWorkspacesAndAccessTokens'
}


/** Which axes should display labels */
export type AxisNameDisplay = 'BOTH' | 'NONE' | 'X' | 'Y'

export interface BarChartConfiguration {
    aggregateFieldMetadataId: Scalars['UUID']
    aggregateOperation: AggregateOperations
    axisNameDisplay?: AxisNameDisplay
    color?: Scalars['String']
    configurationType: WidgetConfigurationType
    description?: Scalars['String']
    displayDataLabel?: Scalars['Boolean']
    displayLegend?: Scalars['Boolean']
    filter?: Scalars['JSON']
    firstDayOfTheWeek?: Scalars['Int']
    groupMode?: BarChartGroupMode
    isCumulative?: Scalars['Boolean']
    layout: BarChartLayout
    numberFormat?: ChartNumberFormat
    omitNullValues?: Scalars['Boolean']
    primaryAxisDateGranularity?: ObjectRecordGroupByDateGranularity
    primaryAxisGroupByFieldMetadataId: Scalars['UUID']
    primaryAxisGroupBySubFieldName?: Scalars['String']
    primaryAxisManualSortOrder?: Scalars['String'][]
    primaryAxisOrderBy?: GraphOrderBy
    rangeMax?: Scalars['Float']
    rangeMin?: Scalars['Float']
    secondaryAxisGroupByDateGranularity?: ObjectRecordGroupByDateGranularity
    secondaryAxisGroupByFieldMetadataId?: Scalars['UUID']
    secondaryAxisGroupBySubFieldName?: Scalars['String']
    secondaryAxisManualSortOrder?: Scalars['String'][]
    secondaryAxisOrderBy?: GraphOrderBy
    splitMultiValueFields?: Scalars['Boolean']
    timezone?: Scalars['String']
    __typename: 'BarChartConfiguration'
}

export interface BarChartData {
    data: Scalars['JSON'][]
    formattedToRawLookup: Scalars['JSON']
    groupMode: BarChartGroupMode
    hasTooManyGroups: Scalars['Boolean']
    indexBy: Scalars['String']
    keys: Scalars['String'][]
    layout: BarChartLayout
    series: BarChartSeries[]
    showDataLabels: Scalars['Boolean']
    showLegend: Scalars['Boolean']
    xAxisLabel: Scalars['String']
    yAxisLabel: Scalars['String']
    __typename: 'BarChartData'
}


/** Display mode for bar charts with secondary grouping */
export type BarChartGroupMode = 'GROUPED' | 'STACKED'


/** Layout orientation for bar charts */
export type BarChartLayout = 'HORIZONTAL' | 'VERTICAL'

export interface BarChartSeries {
    key: Scalars['String']
    label: Scalars['String']
    __typename: 'BarChartSeries'
}

export interface Billing {
    billingUrl?: Scalars['String']
    isBillingEnabled: Scalars['Boolean']
    sellablePlanKeys: BillingPlanKey[]
    stripePublishableKey?: Scalars['String']
    trialPeriods: BillingTrialPeriod[]
    __typename: 'Billing'
}

export interface BillingApplicationConnectedAccountOwner {
    billingSubscriptionItemId: Scalars['UUID']
    connectedAccountCount: Scalars['Int']
    userWorkspaceId: Scalars['UUID']
    __typename: 'BillingApplicationConnectedAccountOwner'
}

export interface BillingApplicationInclusion {
    applicationId: Scalars['UUID']
    applicationName: Scalars['String']
    billingSubscriptionItemId?: Scalars['UUID']
    freeQuantity: Scalars['Int']
    includedInPlanQuantity: Scalars['Int']
    pricePer?: ApplicationBillingPriceUnit
    priceUniversalIdentifier: Scalars['String']
    __typename: 'BillingApplicationInclusion'
}

export interface BillingCreditOneTimeTopUp {
    /** Stripe page where the customer completes a payment that needs their action */
    hostedInvoiceUrl?: Scalars['String']
    status: BillingCreditOneTimeTopUpStatus
    __typename: 'BillingCreditOneTimeTopUp'
}


/** Where a one-time credit top-up stands */
export type BillingCreditOneTimeTopUpStatus = 'PAID' | 'PROCESSING' | 'REQUIRES_ACTION'

export interface BillingCustomer {
    hasPaymentMethod?: Scalars['Boolean']
    id: Scalars['UUID']
    stripeCustomerEmail?: Scalars['String']
    userCreditsFallback: UserCreditsFallback
    __typename: 'BillingCustomer'
}

export interface BillingEndTrialPeriod {
    /** Billing portal URL for payment method update (returned when no payment method exists) */
    billingPortalUrl?: Scalars['String']
    /** All billing subscriptions */
    billingSubscriptions?: BillingSubscription[]
    /** Updated current billing subscription */
    currentBillingSubscription?: BillingSubscription
    /** Boolean that confirms if a payment method was found */
    hasPaymentMethod: Scalars['Boolean']
    /** Updated subscription status */
    status?: SubscriptionStatus
    __typename: 'BillingEndTrialPeriod'
}

export interface BillingEntitlement {
    key: BillingEntitlementKey
    value: Scalars['Boolean']
    __typename: 'BillingEntitlement'
}

export type BillingEntitlementKey = 'AUDIT_LOGS' | 'CUSTOM_DOMAIN' | 'CUSTOM_INDEXES' | 'CUSTOM_ROLES' | 'RECORD_SHARING' | 'RLS' | 'SSO' | 'USAGE_LIMIT' | 'VALIDATION_RULES'

export interface BillingLicensedProduct {
    description: Scalars['String']
    images?: Scalars['String'][]
    metadata: BillingProductMetadata
    name: Scalars['String']
    prices?: BillingPriceLicensed[]
    __typename: 'BillingLicensedProduct'
}

export interface BillingPartnerCode {
    isEditable: Scalars['Boolean']
    partnerCode?: Scalars['String']
    __typename: 'BillingPartnerCode'
}

export interface BillingPaymentIntent {
    clientSecret: Scalars['String']
    paymentIntentType: Scalars['String']
    __typename: 'BillingPaymentIntent'
}

export interface BillingPlan {
    baseProducts: BillingLicensedProduct[]
    downgradePlanKeys: BillingPlanKey[]
    isCheckoutDefault: Scalars['Boolean']
    isSellable: Scalars['Boolean']
    planKey: BillingPlanKey
    resourceCreditProducts: BillingLicensedProduct[]
    upgradePlanKeys: BillingPlanKey[]
    __typename: 'BillingPlan'
}


/** The different billing plans available */
export type BillingPlanKey = 'ENTERPRISE' | 'ENTERPRISE_V2' | 'ORGANIZATION_V2' | 'ORGANIZATION_V3' | 'PRO' | 'PRO_V2'

export interface BillingPriceLicensed {
    creditAmount?: Scalars['Float']
    isSellable: Scalars['Boolean']
    recurringInterval: SubscriptionInterval
    stripePriceId: Scalars['String']
    unitAmount: Scalars['Float']
    __typename: 'BillingPriceLicensed'
}

export interface BillingProduct {
    description: Scalars['String']
    images?: Scalars['String'][]
    metadata: BillingProductMetadata
    name: Scalars['String']
    __typename: 'BillingProduct'
}


/** The different billing products available */
export type BillingProductKey = 'APPLICATION' | 'BASE_PRODUCT' | 'FULL_SEAT' | 'RESOURCE_CREDIT'

export interface BillingProductMetadata {
    isLegacy?: Scalars['String']
    planKey?: BillingPlanKey
    productKey: BillingProductKey
    __typename: 'BillingProductMetadata'
}

export interface BillingResourceCreditUsage {
    periodEnd: Scalars['DateTime']
    periodStart: Scalars['DateTime']
    productKey: BillingProductKey
    unitPriceCents: Scalars['Float']
    userCreditsUsed: Scalars['Float']
    workspaceCreditsExtraGranted: Scalars['Float']
    workspaceCreditsGranted: Scalars['Float']
    workspaceCreditsGrantedForSeats: Scalars['Float']
    workspaceCreditsSeats: Scalars['Int']
    workspaceCreditsTotalGranted: Scalars['Float']
    workspaceCreditsUsed: Scalars['Float']
    __typename: 'BillingResourceCreditUsage'
}

export interface BillingSession {
    url?: Scalars['String']
    __typename: 'BillingSession'
}

export interface BillingSubscription {
    billingSubscriptionItems?: BillingSubscriptionItem[]
    cancelAt?: Scalars['DateTime']
    cancelAtPeriodEnd?: Scalars['Boolean']
    collectionMethod?: BillingSubscriptionCollectionMethod
    currency?: Scalars['String']
    currentPeriodEnd?: Scalars['DateTime']
    hasUserCredits?: Scalars['Boolean']
    id: Scalars['UUID']
    interval?: SubscriptionInterval
    metadata: Scalars['JSON']
    phases: BillingSubscriptionSchedulePhase[]
    status: SubscriptionStatus
    __typename: 'BillingSubscription'
}

export type BillingSubscriptionCollectionMethod = 'CHARGE_AUTOMATICALLY' | 'SEND_INVOICE'

export interface BillingSubscriptionItem {
    applicationLogoUrl?: Scalars['String']
    applicationName?: Scalars['String']
    applicationPricePer?: ApplicationBillingPriceUnit
    billingProduct: BillingProduct
    creditAmount?: Scalars['Float']
    hasReachedCurrentPeriodCap: Scalars['Boolean']
    id: Scalars['UUID']
    quantity?: Scalars['Float']
    stripePriceId: Scalars['String']
    unitAmount?: Scalars['Float']
    __typename: 'BillingSubscriptionItem'
}

export interface BillingSubscriptionSchedulePhase {
    end_date: Scalars['Float']
    items: BillingSubscriptionSchedulePhaseItem[]
    start_date: Scalars['Float']
    __typename: 'BillingSubscriptionSchedulePhase'
}

export interface BillingSubscriptionSchedulePhaseItem {
    price: Scalars['String']
    quantity?: Scalars['Float']
    __typename: 'BillingSubscriptionSchedulePhaseItem'
}

export interface BillingTrialPeriod {
    duration: Scalars['Float']
    isCreditCardRequired: Scalars['Boolean']
    __typename: 'BillingTrialPeriod'
}

export interface BillingUpdate {
    /** All billing subscriptions */
    billingSubscriptions: BillingSubscription[]
    /** Current billing subscription */
    currentBillingSubscription: BillingSubscription
    __typename: 'BillingUpdate'
}

export interface CalendarChannel {
    connectedAccount?: ConnectedAccountPublicDTO
    connectedAccountId: Scalars['UUID']
    contactAutoCreationPolicy: CalendarChannelContactAutoCreationPolicy
    createdAt: Scalars['DateTime']
    excludePrivateEvents: Scalars['Boolean']
    handle: Scalars['String']
    id: Scalars['UUID']
    isContactAutoCreationEnabled: Scalars['Boolean']
    isSyncEnabled: Scalars['Boolean']
    syncStage: CalendarChannelSyncStage
    syncStageStartedAt?: Scalars['DateTime']
    syncStatus: CalendarChannelSyncStatus
    syncedAt?: Scalars['DateTime']
    throttleFailureCount: Scalars['Float']
    updatedAt: Scalars['DateTime']
    visibility: CalendarChannelVisibility
    __typename: 'CalendarChannel'
}

export type CalendarChannelContactAutoCreationPolicy = 'AS_ORGANIZER' | 'AS_PARTICIPANT' | 'AS_PARTICIPANT_AND_ORGANIZER' | 'NONE'

export type CalendarChannelSyncStage = 'CALENDAR_EVENTS_IMPORT_ONGOING' | 'CALENDAR_EVENTS_IMPORT_PENDING' | 'CALENDAR_EVENTS_IMPORT_SCHEDULED' | 'CALENDAR_EVENT_LIST_FETCH_ONGOING' | 'CALENDAR_EVENT_LIST_FETCH_PENDING' | 'CALENDAR_EVENT_LIST_FETCH_SCHEDULED' | 'FAILED' | 'PENDING_CONFIGURATION'

export type CalendarChannelSyncStatus = 'ACTIVE' | 'FAILED_INSUFFICIENT_PERMISSIONS' | 'FAILED_UNKNOWN' | 'NOT_SYNCED' | 'ONGOING'

export type CalendarChannelVisibility = 'METADATA' | 'NONE' | 'SHARE_EVERYTHING'

export interface CalendarConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'CalendarConfiguration'
}

export type CalendarEventRecurrenceFrequency = 'DAILY' | 'MONTHLY' | 'WEEKLY' | 'YEARLY'

export type CalendarEventRecurrenceWeekday = 'FRIDAY' | 'MONDAY' | 'SATURDAY' | 'SUNDAY' | 'THURSDAY' | 'TUESDAY' | 'WEDNESDAY'

export interface CallRecordingSummaryConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'CallRecordingSummaryConfiguration'
}

export interface CallRecordingTranscriptConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'CallRecordingTranscriptConfiguration'
}

export interface CampaignAudiencePreviewDTO {
    duplicateEmails: Scalars['Int']
    globallyUnsubscribed: Scalars['Int']
    hardSuppressed: Scalars['Int']
    sendable: Scalars['Int']
    topicUnsubscribed: Scalars['Int']
    totalMembers: Scalars['Int']
    trackingRefused: Scalars['Int']
    withoutEmail: Scalars['Int']
    __typename: 'CampaignAudiencePreviewDTO'
}

export interface CancelMessageCampaignOutputDTO {
    campaignId: Scalars['String']
    canceledMessageCount: Scalars['Int']
    __typename: 'CancelMessageCampaignOutputDTO'
}

export interface Captcha {
    provider?: CaptchaDriverType
    siteKey?: Scalars['String']
    __typename: 'Captcha'
}

export type CaptchaDriverType = 'GOOGLE_RECAPTCHA' | 'TURNSTILE'

export interface ChannelSyncSuccess {
    success: Scalars['Boolean']
    __typename: 'ChannelSyncSuccess'
}

export interface ChannelVisibilityBypassingRoles {
    isAdminRoleIncluded: Scalars['Boolean']
    otherRoleCount: Scalars['Int']
    __typename: 'ChannelVisibilityBypassingRoles'
}


/** Format used to display the chart value */
export type ChartNumberFormat = 'FULL' | 'SHORT'

export interface ChatConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'ChatConfiguration'
}

export interface ChatFollowUp {
    appEventApplicationName?: Scalars['String']
    appEventLabel?: Scalars['String']
    cronPattern?: Scalars['String']
    expiresAt?: Scalars['DateTime']
    id: Scalars['UUID']
    instructions: Scalars['String']
    recordEventName?: Scalars['String']
    runsOnceAt?: Scalars['DateTime']
    __typename: 'ChatFollowUp'
}

export interface ChatStreamCatchupChunks {
    chunks: Scalars['JSON'][]
    error?: ChatStreamError
    maxSeq: Scalars['Int']
    __typename: 'ChatStreamCatchupChunks'
}

export interface ChatStreamError {
    code: Scalars['String']
    message: Scalars['String']
    __typename: 'ChatStreamError'
}

export interface ChatThreadsConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'ChatThreadsConfiguration'
}

export interface CheckUserExist {
    availableWorkspacesCount: Scalars['Float']
    exists: Scalars['Boolean']
    isEmailVerified: Scalars['Boolean']
    __typename: 'CheckUserExist'
}

export interface ClaimableApplicationRegistration {
    author?: Scalars['String']
    description?: Scalars['String']
    id: Scalars['String']
    isOwned: Scalars['Boolean']
    logoUrl?: Scalars['String']
    name: Scalars['String']
    sourcePackage?: Scalars['String']
    universalIdentifier: Scalars['String']
    __typename: 'ClaimableApplicationRegistration'
}

export interface ClientAiEvaluationModelConfig {
    dataResidency?: Scalars['String']
    description?: Scalars['String']
    inputCostPerMillionTokens?: Scalars['Float']
    isAvailable: Scalars['Boolean']
    isDeprecated?: Scalars['Boolean']
    label: Scalars['String']
    maxCriteriaPerQuestion?: Scalars['Float']
    maxScoreLevels?: Scalars['Float']
    medianLatencyMs?: Scalars['Float']
    modelId: Scalars['String']
    outputCostPerMillionTokens?: Scalars['Float']
    providerLabel?: Scalars['String']
    supportedQuestionTypes: Scalars['String'][]
    zeroDataRetention?: Scalars['Boolean']
    __typename: 'ClientAiEvaluationModelConfig'
}

export interface ClientAiModelConfig {
    contextWindowTokens?: Scalars['Float']
    costPerTask?: Scalars['Float']
    dataResidency?: Scalars['String']
    effort?: Scalars['String']
    efforts?: Scalars['String'][]
    inputCostPerMillionTokens?: Scalars['Float']
    intelligenceIndex?: Scalars['Float']
    isBenchmarkInherited?: Scalars['Boolean']
    isDeprecated?: Scalars['Boolean']
    label: Scalars['String']
    maxOutputTokens?: Scalars['Float']
    modelFamily?: ModelFamily
    modelFamilyLabel?: Scalars['String']
    modelId: Scalars['String']
    nativeCapabilities?: NativeModelCapabilities
    outputCostPerMillionTokens?: Scalars['Float']
    outputTokensPerSecond?: Scalars['Float']
    providerLabel?: Scalars['String']
    providerName?: Scalars['String']
    sdkPackage?: Scalars['String']
    zeroDataRetention?: Scalars['Boolean']
    __typename: 'ClientAiModelConfig'
}

export interface ClientAiModelTierConfig {
    isZeroDataRetentionRequired: Scalars['Boolean']
    modelId: Scalars['String']
    requiredDataResidencyRegion?: Scalars['String']
    tier: AiModelTier
    __typename: 'ClientAiModelTierConfig'
}

export interface ClientConfig {
    aiEvaluationModels: ClientAiEvaluationModelConfig[]
    aiModelTiers: ClientAiModelTierConfig[]
    aiModels: ClientAiModelConfig[]
    allowRequestsToTwentyIcons: Scalars['Boolean']
    analyticsEnabled: Scalars['Boolean']
    api: ApiConfig
    appVersion?: Scalars['String']
    authProviders: AuthProviders
    billing: Billing
    calendarBookingPageId?: Scalars['String']
    canManageFeatureFlags: Scalars['Boolean']
    captcha: Captcha
    defaultSubdomain?: Scalars['String']
    enterpriseInstanceType: Scalars['String']
    frontDomain: Scalars['String']
    isAttachmentPreviewEnabled: Scalars['Boolean']
    isClickHouseConfigured: Scalars['Boolean']
    isCloudflareIntegrationEnabled: Scalars['Boolean']
    isCompanyEnrichmentEnabled: Scalars['Boolean']
    isConfigVariablesInDbEnabled: Scalars['Boolean']
    isCookieSessionEnabled: Scalars['Boolean']
    isEmailVerificationRequired: Scalars['Boolean']
    isEmailingDomainInDemoMode: Scalars['Boolean']
    isGoogleCalendarEnabled: Scalars['Boolean']
    isGoogleMessagingEnabled: Scalars['Boolean']
    isImapSmtpCaldavEnabled: Scalars['Boolean']
    isMicrosoftCalendarEnabled: Scalars['Boolean']
    isMicrosoftMessagingEnabled: Scalars['Boolean']
    isMultiWorkspaceEnabled: Scalars['Boolean']
    isOnboardingAiChatEnabled: Scalars['Boolean']
    isWorkspaceSchemaDDLLocked: Scalars['Boolean']
    maintenance?: ClientConfigMaintenanceMode
    publicFeatureFlags: PublicFeatureFlag[]
    publicFunctionDomain?: Scalars['String']
    sentry: Sentry
    serverUrl: Scalars['String']
    signInPrefilled: Scalars['Boolean']
    support: Support
    webPushVapidPublicKey: Scalars['String']
    __typename: 'ClientConfig'
}

export interface ClientConfigMaintenanceMode {
    endAt: Scalars['DateTime']
    link?: Scalars['String']
    startAt: Scalars['DateTime']
    __typename: 'ClientConfigMaintenanceMode'
}

export interface CollectionHash {
    collectionName: AllMetadataName
    hash: Scalars['String']
    __typename: 'CollectionHash'
}

export interface CommandMenuItem {
    applicationId?: Scalars['UUID']
    /** @deprecated Use availabilityNativePageKey instead. */
    availabilityCoreObjectName?: Scalars['String']
    availabilityNativePageKey?: Scalars['String']
    availabilityObjectMetadataId?: Scalars['UUID']
    availabilityType: CommandMenuItemAvailabilityType
    conditionalAvailability?: Scalars['JSON']
    /** @deprecated Use conditionalAvailability instead */
    conditionalAvailabilityExpression?: Scalars['String']
    conditionalPinned?: Scalars['JSON']
    /** @deprecated Use conditionalPinned instead */
    conditionalPinnedExpression?: Scalars['String']
    coreWorkflowVersionId?: Scalars['UUID']
    createdAt: Scalars['DateTime']
    engineComponentKey: EngineComponentKey
    frontComponent?: FrontComponent
    frontComponentId?: Scalars['UUID']
    hotKeys?: Scalars['String'][]
    icon?: Scalars['String']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    isPinned: Scalars['Boolean']
    label: Scalars['String']
    navigationTargetObjectMetadataId?: Scalars['UUID']
    pageLayoutId?: Scalars['UUID']
    payload?: CommandMenuItemPayload
    position: Scalars['Float']
    shortLabel?: Scalars['String']
    universalIdentifier?: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    workflowVersionId?: Scalars['UUID']
    __typename: 'CommandMenuItem'
}

export type CommandMenuItemAvailabilityType = 'FALLBACK' | 'GLOBAL' | 'GLOBAL_OBJECT_CONTEXT' | 'RECORD_SELECTION'

export type CommandMenuItemPayload = (ObjectMetadataCommandMenuItemPayload | PathCommandMenuItemPayload) & { __isUnion?: true }

export interface CompiledEmailDocumentHtml {
    html: Scalars['String']
    __typename: 'CompiledEmailDocumentHtml'
}

export interface CompleteApplicationFileUploadsResult {
    errors: ApplicationFileCompletionError[]
    files: File[]
    __typename: 'CompleteApplicationFileUploadsResult'
}

export interface ConnectedAccountPublicDTO {
    applicationId?: Scalars['UUID']
    archivedAt?: Scalars['DateTime']
    authFailedAt?: Scalars['DateTime']
    authFailedReason?: Scalars['String']
    connectionParameters?: PublicImapSmtpCaldavConnectionParameters
    connectionProviderId?: Scalars['UUID']
    createdAt: Scalars['DateTime']
    handle: Scalars['String']
    handleAliases?: Scalars['String'][]
    id: Scalars['UUID']
    lastCredentialsRefreshedAt?: Scalars['DateTime']
    lastSignedInAt?: Scalars['DateTime']
    name?: Scalars['String']
    provider: Scalars['String']
    scope: ConnectedAccountScope
    scopes?: Scalars['String'][]
    updatedAt: Scalars['DateTime']
    userWorkspaceId: Scalars['UUID']
    /** @deprecated Use scope instead. */
    visibility: Scalars['String']
    __typename: 'ConnectedAccountPublicDTO'
}

export type ConnectedAccountScope = 'USER' | 'WORKSPACE'

export interface ConnectedImapSmtpCaldavAccount {
    connectionParameters?: ImapSmtpCaldavPublicConnectionParameters
    handle: Scalars['String']
    id: Scalars['UUID']
    provider: Scalars['String']
    userWorkspaceId: Scalars['UUID']
    __typename: 'ConnectedImapSmtpCaldavAccount'
}

export interface ConnectionCheckResult {
    connectedAccountId: Scalars['UUID']
    result: ApplicationHealthCheckResult
    __typename: 'ConnectionCheckResult'
}

export type ConnectionProviderScope = 'USER' | 'WORKSPACE'

export interface CreateApplicationFileUploadsResult {
    errors: ApplicationFileUploadError[]
    targets: ApplicationFileUploadTarget[]
    __typename: 'CreateApplicationFileUploadsResult'
}

export interface CreateApplicationRegistration {
    applicationRegistration: ApplicationRegistration
    clientSecret: Scalars['String']
    __typename: 'CreateApplicationRegistration'
}

export interface CreateCalendarEventOutput {
    calendarEventId?: Scalars['String']
    conferenceLink?: Scalars['String']
    error?: Scalars['String']
    iCalUid?: Scalars['String']
    success: Scalars['Boolean']
    __typename: 'CreateCalendarEventOutput'
}

export interface CreateEmailGroupChannelOutput {
    forwardingAddress: Scalars['String']
    messageChannel: MessageChannel
    __typename: 'CreateEmailGroupChannelOutput'
}

export interface CreditUsedItem {
    creditsUsed: Scalars['Float']
    icon?: Scalars['String']
    label?: Scalars['String']
    operation?: UsageOperationType
    resource?: UsageResourceType
    __typename: 'CreditUsedItem'
}


/** Database Event Action */
export type DatabaseEventAction = 'CREATED' | 'DELETED' | 'DESTROYED' | 'RESTORED' | 'UPDATED' | 'UPSERTED'

export interface DeleteSso {
    identityProviderId: Scalars['UUID']
    __typename: 'DeleteSso'
}

export interface DeleteTwoFactorAuthenticationMethod {
    /** Boolean that confirms query was dispatched */
    success: Scalars['Boolean']
    __typename: 'DeleteTwoFactorAuthenticationMethod'
}

export interface DeletedWorkspaceMember {
    avatarUrl?: Scalars['String']
    id: Scalars['UUID']
    name: FullName
    userEmail: Scalars['String']
    userWorkspaceId?: Scalars['UUID']
    __typename: 'DeletedWorkspaceMember'
}

export interface DevelopmentApplication {
    id: Scalars['String']
    universalIdentifier: Scalars['String']
    __typename: 'DevelopmentApplication'
}

export interface DomainRecord {
    key: Scalars['String']
    status: Scalars['String']
    type: Scalars['String']
    validationType: Scalars['String']
    value: Scalars['String']
    __typename: 'DomainRecord'
}

export interface DomainValidRecords {
    domain: Scalars['String']
    id: Scalars['UUID']
    isCustomDomainEnabled?: Scalars['Boolean']
    records: DomainRecord[]
    __typename: 'DomainValidRecords'
}

export interface DuplicatedDashboard {
    createdAt: Scalars['String']
    id: Scalars['UUID']
    pageLayoutId?: Scalars['UUID']
    position: Scalars['Float']
    title?: Scalars['String']
    updatedAt: Scalars['String']
    __typename: 'DuplicatedDashboard'
}

export interface DuplicatedMessageList {
    createdAt: Scalars['String']
    description?: Scalars['String']
    id: Scalars['UUID']
    memberCount: Scalars['Float']
    name?: Scalars['String']
    position: Scalars['Float']
    updatedAt: Scalars['String']
    __typename: 'DuplicatedMessageList'
}

export interface EditSso {
    id: Scalars['UUID']
    issuer: Scalars['String']
    name: Scalars['String']
    status: SSOIdentityProviderStatus
    type: IdentityProviderType
    __typename: 'EditSso'
}

export type EmailConnectionSecurity = 'NONE' | 'SSL_TLS' | 'STARTTLS'

export interface EmailPasswordResetLink {
    /** Boolean that confirms query was dispatched */
    success: Scalars['Boolean']
    __typename: 'EmailPasswordResetLink'
}

export interface EmailThreadConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'EmailThreadConfiguration'
}

export interface EmailingDomain {
    createdAt: Scalars['DateTime']
    domain: Scalars['String']
    id: Scalars['UUID']
    status: EmailingDomainStatus
    tenantStatus: EmailingDomainTenantStatus
    unsubscribeHostnameStatus?: UnsubscribeHostnameStatus
    updatedAt: Scalars['DateTime']
    verificationRecords?: VerificationRecord[]
    verifiedAt?: Scalars['DateTime']
    __typename: 'EmailingDomain'
}

export type EmailingDomainStatus = 'FAILED' | 'PENDING' | 'TEMPORARY_FAILURE' | 'VERIFIED'

export type EmailingDomainTenantStatus = 'ACTIVE' | 'PAUSED' | 'SANDBOX'

export interface EmailsConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'EmailsConfiguration'
}

export interface EmitAppEventOutput {
    id: Scalars['String']
    occurredAt: Scalars['String']
    __typename: 'EmitAppEventOutput'
}

export type EngineComponentKey = 'ACTIVATE_WORKFLOW' | 'ADD_NODE_WORKFLOW' | 'ADD_TO_FAVORITES' | 'ADD_TO_MESSAGE_LIST' | 'ADD_VIEW_TO_MESSAGE_LIST' | 'ASK_AI' | 'ASSIGN_AI_CHAT' | 'CANCEL_DASHBOARD_LAYOUT' | 'CANCEL_MESSAGE_CAMPAIGN' | 'CHANGE_RECORD_AVATAR' | 'COMPOSE_CAMPAIGN' | 'COMPOSE_EMAIL' | 'CREATE_NEW_RECORD' | 'CREATE_NEW_VIEW' | 'DEACTIVATE_WORKFLOW' | 'DELETE_MULTIPLE_RECORDS' | 'DELETE_RECORDS' | 'DELETE_SINGLE_RECORD' | 'DESTROY_MULTIPLE_RECORDS' | 'DESTROY_RECORDS' | 'DESTROY_SINGLE_RECORD' | 'DISCARD_DRAFT_WORKFLOW' | 'DUPLICATE_DASHBOARD' | 'DUPLICATE_MESSAGE_CAMPAIGN' | 'DUPLICATE_MESSAGE_LIST' | 'DUPLICATE_WORKFLOW' | 'EDIT_DASHBOARD_LAYOUT' | 'EDIT_RECORD_PAGE_LAYOUT' | 'EMAIL_BLOCK_SETTINGS' | 'EMAIL_PAGE_STYLE' | 'EXPORT_RECORDS' | 'EXPORT_VIEW' | 'FRONT_COMPONENT_RENDERER' | 'GO_TO_COMPANIES' | 'GO_TO_DASHBOARDS' | 'GO_TO_NOTES' | 'GO_TO_OPPORTUNITIES' | 'GO_TO_PEOPLE' | 'GO_TO_RUNS' | 'GO_TO_SETTINGS' | 'GO_TO_TASKS' | 'GO_TO_WORKFLOWS' | 'HIDE_DELETED_RECORDS' | 'IMPORT_RECORDS' | 'LINK_AI_CHAT_TO_RECORDS' | 'MANAGE_AI_CHAT_PARTICIPANTS' | 'MARK_AI_CHAT_AS_DONE' | 'MARK_AI_CHAT_AS_READ' | 'MARK_AI_CHAT_AS_UNREAD' | 'MERGE_MULTIPLE_RECORDS' | 'MERGE_WITH_RECORD' | 'MOVE_AI_CHAT_TO_CHANNEL' | 'NAVIGATE_TO_NEXT_RECORD' | 'NAVIGATE_TO_PREVIOUS_RECORD' | 'NAVIGATION' | 'NEW_AI_CHAT' | 'REMOVE_FROM_FAVORITES' | 'REOPEN_AI_CHAT' | 'REPLY_TO_EMAIL_THREAD' | 'RESTORE_MULTIPLE_RECORDS' | 'RESTORE_RECORDS' | 'RESTORE_SINGLE_RECORD' | 'RETRY_WORKFLOW_RUN' | 'SAVE_DASHBOARD_LAYOUT' | 'SEARCH_RECORDS' | 'SEARCH_RECORDS_FALLBACK' | 'SEE_ACTIVE_VERSION_WORKFLOW' | 'SEE_DELETED_RECORDS' | 'SEE_RUNS_WORKFLOW' | 'SEE_RUNS_WORKFLOW_VERSION' | 'SEE_SETTINGS_WORKFLOW' | 'SEE_VERSIONS_WORKFLOW' | 'SEE_VERSIONS_WORKFLOW_VERSION' | 'SEE_WORKFLOW_WORKFLOW_RUN' | 'SEE_WORKFLOW_WORKFLOW_VERSION' | 'SEND_MESSAGE_CAMPAIGN' | 'SEND_MESSAGE_CAMPAIGN_TEST' | 'SHARE_RECORD' | 'SHARE_WORKFLOW' | 'SNOOZE_AI_CHAT' | 'STOP_WORKFLOW_RUN' | 'SUBSCRIBE_TO_AI_CHAT' | 'TEST_WORKFLOW' | 'TIDY_UP_WORKFLOW' | 'TOGGLE_WORKFLOW_VISIBILITY' | 'TRIGGER_WORKFLOW_VERSION' | 'UNSUBSCRIBE_FROM_AI_CHAT' | 'UPDATE_MULTIPLE_RECORDS' | 'USE_AS_DRAFT_WORKFLOW_VERSION' | 'VIEW_PREVIOUS_AI_CHATS'

export interface EnqueueJobResult {
    enqueued: Scalars['Boolean']
    jobId: Scalars['String']
    logicFunctionUniversalIdentifier: Scalars['String']
    __typename: 'EnqueueJobResult'
}

export interface EnqueueJobsResult {
    availableBytes?: Scalars['Float']
    enqueued: Scalars['Boolean']
    enqueuedJobsCount: Scalars['Int']
    jobIds: Scalars['String'][]
    jobs: EnqueuedJob[]
    logicFunctionUniversalIdentifier: Scalars['String']
    __typename: 'EnqueueJobsResult'
}

export interface EnqueuedJob {
    jobId: Scalars['String']
    scheduledAt: Scalars['Float']
    sizeBytes: Scalars['Int']
    __typename: 'EnqueuedJob'
}

export interface EnterpriseLicenseInfoDTO {
    expiresAt?: Scalars['DateTime']
    isValid: Scalars['Boolean']
    licensee?: Scalars['String']
    subscriptionId?: Scalars['String']
    __typename: 'EnterpriseLicenseInfoDTO'
}

export interface EnterpriseSubscriptionStatusDTO {
    cancelAt?: Scalars['DateTime']
    currentPeriodEnd?: Scalars['DateTime']
    expiresAt?: Scalars['DateTime']
    isCancellationScheduled: Scalars['Boolean']
    licensee?: Scalars['String']
    status: Scalars['String']
    __typename: 'EnterpriseSubscriptionStatusDTO'
}

export type EventLogFilterOperand = 'IS' | 'IS_NOT'

export interface EventLogPageInfo {
    endCursor?: Scalars['String']
    hasNextPage: Scalars['Boolean']
    __typename: 'EventLogPageInfo'
}

export interface EventLogQueryResult {
    pageInfo: EventLogPageInfo
    records: EventLogRecord[]
    totalCount: Scalars['Int']
    __typename: 'EventLogQueryResult'
}

export interface EventLogRecord {
    event: Scalars['String']
    isCustom?: Scalars['Boolean']
    objectMetadataId?: Scalars['String']
    properties?: Scalars['JSON']
    recordId?: Scalars['String']
    timestamp: Scalars['DateTime']
    userId?: Scalars['String']
    __typename: 'EventLogRecord'
}

export type EventLogTable = 'APPLICATION_LOG' | 'OBJECT_EVENT' | 'PAGEVIEW' | 'USAGE_EVENT' | 'WORKSPACE_EVENT'

export interface EventMetadata {
    applicationId: Scalars['UUID']
    /** Whether the caller may add a trigger that listens to it */
    canStartTrigger: Scalars['Boolean']
    description?: Scalars['String']
    icon?: Scalars['String']
    id: Scalars['UUID']
    label: Scalars['String']
    name: Scalars['String']
    schema: Scalars['JSON']
    universalIdentifier: Scalars['UUID']
    __typename: 'EventMetadata'
}

export interface EventSubscription {
    eventStreamId: Scalars['String']
    metadataEvents: MetadataEvent[]
    objectRecordEventsWithQueryIds: ObjectRecordEventWithQueryIds[]
    queueJobEvents: JobStatus[]
    __typename: 'EventSubscription'
}

export interface FeatureFlag {
    key: FeatureFlagKey
    value: Scalars['Boolean']
    __typename: 'FeatureFlag'
}

export type FeatureFlagKey = 'IS_AI_CHAT_INBOX_ENABLED' | 'IS_AI_DATA_POLICY_ENABLED' | 'IS_ALL_VIEWS_ENABLED' | 'IS_CHANNEL_VISIBILITY_ENFORCED_ON_API_KEYS' | 'IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED' | 'IS_CONFIGURABLE_SEARCH_FIELDS_ENABLED' | 'IS_DASHBOARD_FILTERS_ENABLED' | 'IS_EGRESS_PROXY_FOR_ALL_LOGIC_FUNCTIONS_ENABLED' | 'IS_EVENT_TYPES_ENABLED' | 'IS_FRONT_COMPONENT_IFRAME_RENDERER_ENABLED' | 'IS_INTERNAL_IMPORT_COLUMN_ENABLED' | 'IS_MCP_APPS_ENABLED' | 'IS_METADATA_SHARING_ENABLED' | 'IS_PRIVATE_RECORDS_ENABLED' | 'IS_RECORD_GROUP_TABS_ENABLED' | 'IS_RECORD_LEVEL_SHARING_ENABLED' | 'IS_REST_METADATA_API_NEW_FORMAT_DIRECT'

export interface Field {
    applicationId: Scalars['UUID']
    createdAt: Scalars['DateTime']
    defaultValue?: Scalars['JSON']
    description?: Scalars['String']
    disabledFieldPermissionActions?: Scalars['String'][]
    formula?: Scalars['JSON']
    icon?: Scalars['String']
    id: Scalars['UUID']
    isActive?: Scalars['Boolean']
    isAuditLogged?: Scalars['Boolean']
    isLabelSyncedWithName?: Scalars['Boolean']
    isNullable?: Scalars['Boolean']
    isSearchable?: Scalars['Boolean']
    isSystem?: Scalars['Boolean']
    isSystemSideEffect?: Scalars['Boolean']
    isUIEditable?: Scalars['Boolean']
    /** @deprecated Use isUIEditable */
    isUIReadOnly?: Scalars['Boolean']
    isUnique?: Scalars['Boolean']
    label: Scalars['String']
    morphId?: Scalars['UUID']
    morphRelations?: Relation[]
    name: Scalars['String']
    object?: Object
    objectMetadataId: Scalars['UUID']
    options?: Scalars['JSON']
    relation?: Relation
    settings?: Scalars['JSON']
    type: FieldMetadataType
    universalIdentifier: Scalars['String']
    updatedAt: Scalars['DateTime']
    __typename: 'Field'
}

export interface FieldConfiguration {
    configurationType: WidgetConfigurationType
    fieldDisplayMode: FieldDisplayMode
    fieldMetadataId: Scalars['String']
    isUIEditable?: Scalars['Boolean']
    nestedRelationFieldMetadataId?: Scalars['String']
    viewId?: Scalars['String']
    __typename: 'FieldConfiguration'
}

export interface FieldConnection {
    /** Array of edges. */
    edges: FieldEdge[]
    /** Paging information */
    pageInfo: PageInfo
    __typename: 'FieldConnection'
}


/** Display mode for field configuration widgets */
export type FieldDisplayMode = 'CARD' | 'EDITOR' | 'FIELD' | 'TABLE' | 'VIEW'

export interface FieldEdge {
    /** Cursor for this node. */
    cursor: Scalars['ConnectionCursor']
    /** The node containing the Field */
    node: Field
    __typename: 'FieldEdge'
}


/** Type of the field */
export type FieldMetadataType = 'ACTOR' | 'ADDRESS' | 'ARRAY' | 'AVATAR' | 'BOOLEAN' | 'CURRENCY' | 'DATE' | 'DATE_TIME' | 'EMAILS' | 'FILES' | 'FULL_NAME' | 'ICON' | 'LINKS' | 'MORPH_RELATION' | 'MULTI_SELECT' | 'NUMBER' | 'NUMERIC' | 'PHONES' | 'POSITION' | 'RATING' | 'RAW_JSON' | 'RELATION' | 'RICH_TEXT' | 'SELECT' | 'TEXT' | 'TS_VECTOR' | 'UUID'

export interface FieldPermission {
    canReadFieldValue?: Scalars['Boolean']
    canUpdateFieldValue?: Scalars['Boolean']
    fieldMetadataId: Scalars['UUID']
    id: Scalars['UUID']
    objectMetadataId: Scalars['UUID']
    roleId: Scalars['UUID']
    rowLevelPermissionPredicateGroupId?: Scalars['UUID']
    __typename: 'FieldPermission'
}

export interface FieldRichTextConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'FieldRichTextConfiguration'
}

export interface FieldsConfiguration {
    configurationType: WidgetConfigurationType
    newFieldDefaultVisibility?: Scalars['Boolean']
    shouldAllowUserToSeeHiddenFields?: Scalars['Boolean']
    viewId?: Scalars['String']
    __typename: 'FieldsConfiguration'
}

export interface File {
    createdAt: Scalars['DateTime']
    id: Scalars['UUID']
    path: Scalars['String']
    size: Scalars['Float']
    __typename: 'File'
}

export type FileFolder = 'AgentChat' | 'AppTarball' | 'BuiltFrontComponent' | 'BuiltLogicFunction' | 'CorePicture' | 'Dependencies' | 'Dpa' | 'EmailAttachment' | 'EmailImage' | 'FilesField' | 'GeneratedSdkClient' | 'PublicAsset' | 'RecordExport' | 'Source' | 'Workflow' | 'WorkspaceDataExport'

export interface FileUploadTarget {
    contentType: Scalars['String']
    expiresAt: Scalars['DateTime']
    fileId: Scalars['UUID']
    uploadUrl: Scalars['String']
    __typename: 'FileUploadTarget'
}

export interface FileWithSignedUrl {
    createdAt: Scalars['DateTime']
    id: Scalars['UUID']
    path: Scalars['String']
    size: Scalars['Float']
    url: Scalars['String']
    __typename: 'FileWithSignedUrl'
}

export interface FilesConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'FilesConfiguration'
}

export interface FindAvailableSSOIDP {
    id: Scalars['UUID']
    issuer: Scalars['String']
    name: Scalars['String']
    status: SSOIdentityProviderStatus
    type: IdentityProviderType
    workspace: WorkspaceNameAndId
    __typename: 'FindAvailableSSOIDP'
}

export interface FormFieldConfiguration {
    configurationType: WidgetConfigurationType
    fieldMetadataId: Scalars['String']
    __typename: 'FormFieldConfiguration'
}

export interface FrontComponent {
    applicationFunctionsBaseUrl?: Scalars['String']
    applicationGrantedCapabilities?: Scalars['String'][]
    applicationGrantedIframeMediaPermissions?: IframeMediaPermission[]
    applicationId: Scalars['UUID']
    applicationName?: Scalars['String']
    /** @deprecated Use generateFrontComponentApplicationTokenPair */
    applicationTokenPair?: ApplicationTokenPair
    applicationVariables?: Scalars['JSON']
    builtComponentChecksum: Scalars['String']
    builtComponentPath: Scalars['String']
    componentName: Scalars['String']
    createdAt: Scalars['DateTime']
    description?: Scalars['String']
    frontComponentSharedDependenciesChecksum?: Scalars['String']
    id: Scalars['UUID']
    isHeadless: Scalars['Boolean']
    name: Scalars['String']
    sourceComponentPath: Scalars['String']
    universalIdentifier?: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    usesSdkClient: Scalars['Boolean']
    widgetAvailability: FrontComponentWidgetAvailability[]
    __typename: 'FrontComponent'
}

export interface FrontComponentConfiguration {
    configurationType: WidgetConfigurationType
    frontComponentId: Scalars['UUID']
    headerCommandMenuItemUniversalIdentifiers?: Scalars['UUID'][]
    __typename: 'FrontComponentConfiguration'
}

export interface FrontComponentWidgetAvailability {
    objectMetadataId?: Scalars['UUID']
    pageLayoutType: PageLayoutType
    __typename: 'FrontComponentWidgetAvailability'
}

export interface FullName {
    firstName: Scalars['String']
    lastName: Scalars['String']
    __typename: 'FullName'
}

export interface GenerateResult {
    error?: Scalars['String']
    object?: Scalars['JSON']
    runId: Scalars['UUID']
    success: Scalars['Boolean']
    text?: Scalars['String']
    usage: AiRunUsage
    __typename: 'GenerateResult'
}

export interface GetAuthorizationUrlForSSO {
    authorizationURL: Scalars['String']
    id: Scalars['UUID']
    type: Scalars['String']
    __typename: 'GetAuthorizationUrlForSSO'
}

export interface GettingStartedProgress {
    completedStepActionKeys: GettingStartedStepActionKey[]
    isHidden: Scalars['Boolean']
    selectedStepActionKey?: GettingStartedStepActionKey
    snoozedUntil?: Scalars['String']
    steps: GettingStartedStepDefinition[]
    __typename: 'GettingStartedProgress'
}

export type GettingStartedStepActionKey = 'BOOK_CALL' | 'CONNECT_MAILBOX' | 'CUSTOMIZE_DATA_MODEL' | 'FOLLOW_UP_DEALS' | 'HANDOVER_DEALS' | 'IMPORT_DATA' | 'INSTALL_APP' | 'INVITE_TEAM'

export interface GettingStartedStepDefinition {
    actionKey: GettingStartedStepActionKey
    description: Scalars['String']
    doneChatThreadId?: Scalars['String']
    doneDescription: Scalars['String']
    doneTitle: Scalars['String']
    doneWorkflowId?: Scalars['String']
    icon: Scalars['String']
    iconColor: Scalars['String']
    kind: GettingStartedStepKind
    prompt?: Scalars['String']
    promptLabel?: Scalars['String']
    title: Scalars['String']
    __typename: 'GettingStartedStepDefinition'
}

export type GettingStartedStepKind = 'CUSTOM' | 'PROMPT' | 'WORKFLOW'

export interface GettingStartedWorkflow {
    versionId: Scalars['String']
    workflowId: Scalars['String']
    __typename: 'GettingStartedWorkflow'
}

export interface GettingStartedWorkflowPreview {
    actions: GettingStartedWorkflowPreviewAction[]
    stepActionKey: GettingStartedStepActionKey
    trigger: GettingStartedWorkflowPreviewTrigger
    __typename: 'GettingStartedWorkflowPreview'
}

export interface GettingStartedWorkflowPreviewAction {
    title: Scalars['String']
    type: WorkflowActionType
    __typename: 'GettingStartedWorkflowPreviewAction'
}

export interface GettingStartedWorkflowPreviewTrigger {
    databaseEventAction?: Scalars['String']
    title: Scalars['String']
    type: Scalars['String']
    __typename: 'GettingStartedWorkflowPreviewTrigger'
}


/** Order by options for graph widgets */
export type GraphOrderBy = 'FIELD_ASC' | 'FIELD_DESC' | 'FIELD_POSITION_ASC' | 'FIELD_POSITION_DESC' | 'MANUAL' | 'VALUE_ASC' | 'VALUE_DESC'

export interface GridPosition {
    column: Scalars['Float']
    columnSpan: Scalars['Float']
    row: Scalars['Float']
    rowSpan: Scalars['Float']
    __typename: 'GridPosition'
}

export type IdentityProviderType = 'OIDC' | 'SAML'

export interface IframeConfiguration {
    configurationType: WidgetConfigurationType
    url?: Scalars['String']
    __typename: 'IframeConfiguration'
}

export interface IframeMediaPermission {
    camera: Scalars['Boolean']
    microphone: Scalars['Boolean']
    origin: Scalars['String']
    __typename: 'IframeMediaPermission'
}

export interface ImapSmtpCaldavConnectionSuccess {
    connectedAccountId: Scalars['String']
    success: Scalars['Boolean']
    __typename: 'ImapSmtpCaldavConnectionSuccess'
}

export interface ImapSmtpCaldavPublicConnectionParameters {
    CALDAV?: ImapSmtpCaldavPublicConnectionParams
    IMAP?: ImapSmtpCaldavPublicConnectionParams
    SMTP?: ImapSmtpCaldavPublicConnectionParams
    name?: Scalars['String']
    __typename: 'ImapSmtpCaldavPublicConnectionParameters'
}

export interface ImapSmtpCaldavPublicConnectionParams {
    connectionSecurity?: EmailConnectionSecurity
    host: Scalars['String']
    port: Scalars['Float']
    username?: Scalars['String']
    __typename: 'ImapSmtpCaldavPublicConnectionParams'
}

export interface Impersonate {
    loginToken: AuthToken
    workspace: WorkspaceUrlsAndId
    __typename: 'Impersonate'
}

export interface InboxAttention {
    channels: InboxChannelAttention[]
    directMessages: InboxDirectMessageAttention[]
    total: InboxAttentionCount
    triage: InboxAttentionCount
    triageCounts: InboxTriageCounts
    __typename: 'InboxAttention'
}

export interface InboxAttentionCount {
    count: Scalars['Int']
    level: InboxAttentionLevel
    __typename: 'InboxAttentionCount'
}

export type InboxAttentionLevel = 'GRAY' | 'NONE' | 'RED'

export interface InboxAttentionPreferences {
    member: InboxPreference[]
    __typename: 'InboxAttentionPreferences'
}

export interface InboxChannelAttention {
    channelId: Scalars['UUID']
    count: Scalars['Int']
    level: InboxAttentionLevel
    __typename: 'InboxChannelAttention'
}

export interface InboxDirectMessageAttention {
    level: InboxAttentionLevel
    threadId: Scalars['UUID']
    __typename: 'InboxDirectMessageAttention'
}

export interface InboxPreference {
    badge?: InboxAttentionLevel
    key: InboxPreferenceKey
    push?: Scalars['Boolean']
    __typename: 'InboxPreference'
}

export type InboxPreferenceKey = 'ASSIGNED' | 'ASSIGNED_INPUT' | 'DIRECT_MESSAGE' | 'FOLLOWED' | 'MENTION'

export interface InboxTriageCounts {
    assignedCount: Scalars['Int']
    assignedToMeCount: Scalars['Int']
    mentionedCount: Scalars['Int']
    needsInputCount: Scalars['Int']
    openCount: Scalars['Int']
    unassignedCount: Scalars['Int']
    __typename: 'InboxTriageCounts'
}

export interface Index {
    applicationId: Scalars['UUID']
    createdAt: Scalars['DateTime']
    id: Scalars['UUID']
    indexFieldMetadataList: IndexField[]
    indexType: IndexType
    indexWhereClause?: Scalars['String']
    /** @deprecated Derived from applicationId and removed in 2.54: compare applicationId with the workspace custom application instead. */
    isCustom?: Scalars['Boolean']
    isSystemSideEffect: Scalars['Boolean']
    isUnique: Scalars['Boolean']
    name: Scalars['String']
    updatedAt: Scalars['DateTime']
    __typename: 'Index'
}

export interface IndexEdge {
    /** Cursor for this node. */
    cursor: Scalars['ConnectionCursor']
    /** The node containing the Index */
    node: Index
    __typename: 'IndexEdge'
}

export interface IndexField {
    createdAt: Scalars['DateTime']
    fieldMetadataId: Scalars['UUID']
    id: Scalars['UUID']
    order: Scalars['Float']
    subFieldName?: Scalars['String']
    updatedAt: Scalars['DateTime']
    __typename: 'IndexField'
}


/** Type of the index */
export type IndexType = 'BTREE' | 'GIN'

export interface IngestAppMessagesOutput {
    messages: IngestedAppMessage[]
    __typename: 'IngestAppMessagesOutput'
}

export interface IngestedAppMessage {
    externalId: Scalars['String']
    hasAttachments: Scalars['Boolean']
    messageId: Scalars['UUID']
    messageThreadId: Scalars['UUID']
    __typename: 'IngestedAppMessage'
}

export interface InitiateTwoFactorAuthenticationProvisioning {
    uri: Scalars['String']
    __typename: 'InitiateTwoFactorAuthenticationProvisioning'
}

export interface InvalidatePassword {
    /** Boolean that confirms query was dispatched */
    success: Scalars['Boolean']
    __typename: 'InvalidatePassword'
}

export interface InviteSuggestion {
    displayName?: Scalars['String']
    email: Scalars['String']
    __typename: 'InviteSuggestion'
}


/** Job state in the queue */
export type JobState = 'ACTIVE' | 'COMPLETED' | 'DELAYED' | 'FAILED' | 'PRIORITIZED' | 'WAITING' | 'WAITING_CHILDREN'

export interface JobStatus {
    attemptsMade: Scalars['Int']
    enqueuedAt: Scalars['Float']
    failedReason?: Scalars['String']
    finishedAt?: Scalars['Float']
    jobId: Scalars['String']
    progress?: Scalars['Int']
    scheduledAt: Scalars['Float']
    startedAt?: Scalars['Float']
    state: JobState
    __typename: 'JobStatus'
}

export interface LineChartConfiguration {
    aggregateFieldMetadataId: Scalars['UUID']
    aggregateOperation: AggregateOperations
    axisNameDisplay?: AxisNameDisplay
    color?: Scalars['String']
    configurationType: WidgetConfigurationType
    description?: Scalars['String']
    displayDataLabel?: Scalars['Boolean']
    displayLegend?: Scalars['Boolean']
    filter?: Scalars['JSON']
    firstDayOfTheWeek?: Scalars['Int']
    isCumulative?: Scalars['Boolean']
    isStacked?: Scalars['Boolean']
    numberFormat?: ChartNumberFormat
    omitNullValues?: Scalars['Boolean']
    primaryAxisDateGranularity?: ObjectRecordGroupByDateGranularity
    primaryAxisGroupByFieldMetadataId: Scalars['UUID']
    primaryAxisGroupBySubFieldName?: Scalars['String']
    primaryAxisManualSortOrder?: Scalars['String'][]
    primaryAxisOrderBy?: GraphOrderBy
    rangeMax?: Scalars['Float']
    rangeMin?: Scalars['Float']
    secondaryAxisGroupByDateGranularity?: ObjectRecordGroupByDateGranularity
    secondaryAxisGroupByFieldMetadataId?: Scalars['UUID']
    secondaryAxisGroupBySubFieldName?: Scalars['String']
    secondaryAxisManualSortOrder?: Scalars['String'][]
    secondaryAxisOrderBy?: GraphOrderBy
    splitMultiValueFields?: Scalars['Boolean']
    timezone?: Scalars['String']
    __typename: 'LineChartConfiguration'
}

export interface LineChartData {
    formattedToRawLookup: Scalars['JSON']
    hasTooManyGroups: Scalars['Boolean']
    series: LineChartSeries[]
    showDataLabels: Scalars['Boolean']
    showLegend: Scalars['Boolean']
    xAxisLabel: Scalars['String']
    yAxisLabel: Scalars['String']
    __typename: 'LineChartData'
}

export interface LineChartDataPoint {
    x: Scalars['String']
    y: Scalars['Float']
    __typename: 'LineChartDataPoint'
}

export interface LineChartSeries {
    data: LineChartDataPoint[]
    key: Scalars['String']
    label: Scalars['String']
    __typename: 'LineChartSeries'
}

export interface Location {
    lat?: Scalars['Float']
    lng?: Scalars['Float']
    __typename: 'Location'
}

export interface LogicFunction {
    applicationId?: Scalars['UUID']
    canRunOnDemand?: Scalars['Boolean']
    createdAt: Scalars['DateTime']
    description?: Scalars['String']
    executionMode: LogicFunctionExecutionMode
    handlerName: Scalars['String']
    id: Scalars['UUID']
    name: Scalars['String']
    runtime: Scalars['String']
    serverRouteTriggerSettings?: Scalars['JSON']
    sourceHandlerPath: Scalars['String']
    timeoutSeconds: Scalars['Float']
    toolTriggerSettings?: Scalars['JSON']
    triggerTypes: TriggerType[]
    universalIdentifier?: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    workflowActionTriggerSettings?: Scalars['JSON']
    __typename: 'LogicFunction'
}

export type LogicFunctionExecutionMode = 'LIVE' | 'PREBUILT'

export interface LogicFunctionExecutionResult {
    /** Execution result in JSON format */
    data?: Scalars['JSON']
    /** Execution duration in milliseconds */
    duration: Scalars['Float']
    /** Execution error in JSON format */
    error?: Scalars['JSON']
    /** Execution Logs */
    logs: Scalars['String']
    /** Execution status */
    status: LogicFunctionExecutionStatus
    __typename: 'LogicFunctionExecutionResult'
}


/** Status of the logic function execution */
export type LogicFunctionExecutionStatus = 'ERROR' | 'IDLE' | 'SUCCESS'

export interface LogicFunctionLogs {
    /** Execution Logs */
    logs: Scalars['String']
    name?: Scalars['String']
    universalIdentifier?: Scalars['UUID']
    __typename: 'LogicFunctionLogs'
}

export interface LoginToken {
    loginToken: AuthToken
    __typename: 'LoginToken'
}

export interface MarketplaceApp {
    author: Scalars['String']
    categories: Scalars['String'][]
    /** @deprecated Use categories instead */
    category: Scalars['String']
    connectUrl?: Scalars['String']
    description: Scalars['String']
    hasMcpServers: Scalars['Boolean']
    id: Scalars['String']
    isListed: Scalars['Boolean']
    logoUrl?: Scalars['String']
    name: Scalars['String']
    sourcePackage?: Scalars['String']
    __typename: 'MarketplaceApp'
}

export interface MarketplaceAppDetail {
    aboutDescription?: Scalars['String']
    author?: Scalars['String']
    billingPrices: ApplicationBillingPrice[]
    billsCredits: Scalars['Boolean']
    categories: Scalars['String'][]
    /** @deprecated Use categories instead */
    category?: Scalars['String']
    connectUrl?: Scalars['String']
    content?: ApplicationContent
    defaultRole?: Scalars['RoleManifest']
    defaultRoleUniversalIdentifier?: Scalars['String']
    description?: Scalars['String']
    emailSupport?: Scalars['String']
    galleryImages: Scalars['String'][]
    id: Scalars['String']
    installCount: Scalars['Int']
    isListed: Scalars['Boolean']
    issueReportUrl?: Scalars['String']
    latestAvailableVersion?: Scalars['String']
    logoUrl?: Scalars['String']
    /** @deprecated Use the explicit MarketplaceAppDetail fields (description, author, defaultRole, ...) instead */
    manifest?: Scalars['JSON']
    name: Scalars['String']
    objects?: MarketplaceAppObject[]
    planPriceInclusions?: ApplicationPlanPriceInclusion[]
    pricingDescription?: Scalars['String']
    requestedCapabilities: Scalars['String'][]
    requestedIframeMediaPermissions: IframeMediaPermission[]
    /** @deprecated Use defaultRole instead */
    roles?: MarketplaceAppRole[]
    /** @deprecated Use galleryImages instead */
    screenshots: Scalars['String'][]
    sourcePackage?: Scalars['String']
    sourceType: ApplicationRegistrationSourceType
    termsUrl?: Scalars['String']
    universalIdentifier: Scalars['String']
    websiteUrl?: Scalars['String']
    __typename: 'MarketplaceAppDetail'
}

export interface MarketplaceAppObject {
    labelPlural: Scalars['String']
    labelSingular: Scalars['String']
    universalIdentifier: Scalars['String']
    __typename: 'MarketplaceAppObject'
}

export interface MarketplaceAppRole {
    applicationPermissions?: MarketplaceAppRoleApplicationPermission[]
    canAccessAllApplications?: Scalars['Boolean']
    canAccessAllInboxChannels?: Scalars['Boolean']
    canAccessAllTools?: Scalars['Boolean']
    canDestroyAllObjectRecords?: Scalars['Boolean']
    canReadAllObjectRecords?: Scalars['Boolean']
    canSoftDeleteAllObjectRecords?: Scalars['Boolean']
    canUpdateAllObjectRecords?: Scalars['Boolean']
    canUpdateAllSettings?: Scalars['Boolean']
    description?: Scalars['String']
    fieldPermissions?: MarketplaceAppRoleFieldPermission[]
    icon?: Scalars['String']
    label: Scalars['String']
    objectPermissions?: MarketplaceAppRoleObjectPermission[]
    permissionFlagUniversalIdentifiers?: Scalars['String'][]
    universalIdentifier: Scalars['String']
    __typename: 'MarketplaceAppRole'
}

export interface MarketplaceAppRoleApplicationPermission {
    applicationUniversalIdentifier: Scalars['String']
    canAccessAllPermissionFlags?: Scalars['Boolean']
    canAccessApplication?: Scalars['Boolean']
    __typename: 'MarketplaceAppRoleApplicationPermission'
}

export interface MarketplaceAppRoleFieldPermission {
    canReadFieldValue?: Scalars['Boolean']
    canUpdateFieldValue?: Scalars['Boolean']
    fieldUniversalIdentifier: Scalars['String']
    objectUniversalIdentifier: Scalars['String']
    universalIdentifier: Scalars['String']
    __typename: 'MarketplaceAppRoleFieldPermission'
}

export interface MarketplaceAppRoleObjectPermission {
    canDestroyObjectRecords?: Scalars['Boolean']
    canReadObjectRecords?: Scalars['Boolean']
    canSoftDeleteObjectRecords?: Scalars['Boolean']
    canUpdateObjectRecords?: Scalars['Boolean']
    objectUniversalIdentifier: Scalars['String']
    universalIdentifier: Scalars['String']
    __typename: 'MarketplaceAppRoleObjectPermission'
}

export interface McpServer {
    applicationId: Scalars['UUID']
    connectionProviderId?: Scalars['UUID']
    createdAt: Scalars['DateTime']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    label: Scalars['String']
    name: Scalars['String']
    signInScope?: ConnectionProviderScope
    tools: McpServerTool[]
    toolsSyncError?: Scalars['String']
    toolsSyncedAt?: Scalars['DateTime']
    updatedAt: Scalars['DateTime']
    url: Scalars['String']
    __typename: 'McpServer'
}

export interface McpServerTool {
    annotations?: Scalars['JSON']
    description?: Scalars['String']
    inputSchema: Scalars['JSON']
    name: Scalars['String']
    __typename: 'McpServerTool'
}

export interface MessageCampaignBodyConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'MessageCampaignBodyConfiguration'
}

export interface MessageCampaignDetailsConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'MessageCampaignDetailsConfiguration'
}

export interface MessageCampaignSendBlockerDTO {
    code: Scalars['String']
    message: Scalars['String']
    __typename: 'MessageCampaignSendBlockerDTO'
}

export interface MessageChannel {
    canStartConversation: Scalars['Boolean']
    connectedAccount?: ConnectedAccountPublicDTO
    connectedAccountId: Scalars['UUID']
    contactAutoCreationPolicy: MessageChannelContactAutoCreationPolicy
    createdAt: Scalars['DateTime']
    displayName?: Scalars['String']
    excludeGroupEmails: Scalars['Boolean']
    excludeNonProfessionalEmails: Scalars['Boolean']
    handle: Scalars['String']
    id: Scalars['UUID']
    importProgress?: Scalars['Int']
    isContactAutoCreationEnabled: Scalars['Boolean']
    isSyncEnabled: Scalars['Boolean']
    messageFolderImportPolicy: MessageFolderImportPolicy
    messagingProviderUniversalIdentifier?: Scalars['UUID']
    participantHandleFieldUniversalIdentifier?: Scalars['UUID']
    pendingGroupEmailsAction: MessageChannelPendingGroupEmailsAction
    syncStage: MessageChannelSyncStage
    syncStageStartedAt?: Scalars['DateTime']
    syncStatus: MessageChannelSyncStatus
    syncedAt?: Scalars['DateTime']
    throttleFailureCount: Scalars['Float']
    throttleRetryAfter?: Scalars['DateTime']
    type: MessageChannelType
    updatedAt: Scalars['DateTime']
    visibility: MessageChannelVisibility
    __typename: 'MessageChannel'
}

export type MessageChannelContactAutoCreationPolicy = 'NONE' | 'SENT' | 'SENT_AND_RECEIVED'

export type MessageChannelPendingGroupEmailsAction = 'GROUP_EMAILS_DELETION' | 'GROUP_EMAILS_IMPORT' | 'NONE'

export type MessageChannelSyncStage = 'FAILED' | 'MESSAGES_IMPORT_ONGOING' | 'MESSAGES_IMPORT_PENDING' | 'MESSAGES_IMPORT_SCHEDULED' | 'MESSAGE_LIST_FETCH_ONGOING' | 'MESSAGE_LIST_FETCH_PENDING' | 'MESSAGE_LIST_FETCH_SCHEDULED' | 'PENDING_CONFIGURATION'

export type MessageChannelSyncStatus = 'ACTIVE' | 'FAILED_INSUFFICIENT_PERMISSIONS' | 'FAILED_UNKNOWN' | 'NOT_SYNCED' | 'ONGOING'

export type MessageChannelType = 'APP' | 'EMAIL' | 'EMAIL_GROUP' | 'SMS'

export type MessageChannelVisibility = 'METADATA' | 'NONE' | 'SHARE_EVERYTHING' | 'SUBJECT'

export interface MessageFolder {
    createdAt: Scalars['DateTime']
    externalId?: Scalars['String']
    id: Scalars['UUID']
    isSentFolder: Scalars['Boolean']
    isSynced: Scalars['Boolean']
    messageChannelId: Scalars['UUID']
    name?: Scalars['String']
    parentFolderId?: Scalars['String']
    pendingSyncAction: MessageFolderPendingSyncAction
    updatedAt: Scalars['DateTime']
    __typename: 'MessageFolder'
}

export type MessageFolderImportPolicy = 'ALL_FOLDERS' | 'SELECTED_FOLDERS'

export type MessageFolderPendingSyncAction = 'FOLDER_DELETION' | 'FOLDER_IMPORT' | 'NONE'

export type MessageParticipantRole = 'BCC' | 'CC' | 'FROM' | 'REPLY_TO' | 'TO'

export interface MessageSuppression {
    createdAt: Scalars['DateTime']
    emailAddress: Scalars['String']
    id: Scalars['UUID']
    reason: MessageSuppressionReason
    source: MessageSuppressionSource
    unsubscribeTopicId?: Scalars['UUID']
    __typename: 'MessageSuppression'
}

export interface MessageSuppressionList {
    records: MessageSuppression[]
    totalCount: Scalars['Int']
    __typename: 'MessageSuppressionList'
}

export type MessageSuppressionReason = 'BOUNCE' | 'COMPLAINT' | 'TRACKING' | 'UNSUBSCRIBE'

export type MessageSuppressionSource = 'SYSTEM' | 'WEBHOOK'

export interface MetadataEvent {
    metadataName: Scalars['String']
    properties: ObjectRecordEventProperties
    recordId: Scalars['String']
    type: MetadataEventAction
    updatedCollectionHash?: Scalars['String']
    __typename: 'MetadataEvent'
}


/** Metadata Event Action */
export type MetadataEventAction = 'CREATED' | 'DELETED' | 'UPDATED'

export type MetadataShareAccessLevel = 'EDITOR' | 'RUNNER' | 'VIEWER'

export interface MetadataShareDTO {
    accessLevel: MetadataShareAccessLevel
    id: Scalars['ID']
    principalId: Scalars['UUID']
    principalType: RecordSharePrincipalType
    __typename: 'MetadataShareDTO'
}

export interface MetadataSharingDTO {
    roles: MetadataSharingRoleDTO[]
    shares: MetadataShareDTO[]
    __typename: 'MetadataSharingDTO'
}

export interface MetadataSharingRoleDTO {
    id: Scalars['UUID']
    label: Scalars['String']
    __typename: 'MetadataSharingRoleDTO'
}

export interface MetadataTranslation {
    canonicalValue: Scalars['String']
    locale: Scalars['String']
    metadataName: Scalars['String']
    objectMetadataId?: Scalars['UUID']
    property: Scalars['String']
    provenance: MetadataTranslationProvenance
    recordId: Scalars['UUID']
    sourceValue: Scalars['String']
    value: Scalars['String']
    __typename: 'MetadataTranslation'
}


/** Where a resolved metadata label comes from: a workspace-authored translation, a shipped application catalog, or inheritance from the canonical value */
export type MetadataTranslationProvenance = 'INHERITED' | 'SHIPPED' | 'WORKSPACE'

export interface MinimalMetadata {
    collectionHashes: CollectionHash[]
    objectMetadataItems: MinimalObjectMetadata[]
    views: MinimalView[]
    __typename: 'MinimalMetadata'
}

export interface MinimalObjectMetadata {
    color?: Scalars['String']
    icon?: Scalars['String']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    isRemote: Scalars['Boolean']
    isSystem: Scalars['Boolean']
    labelPlural: Scalars['String']
    labelSingular: Scalars['String']
    namePlural: Scalars['String']
    nameSingular: Scalars['String']
    __typename: 'MinimalObjectMetadata'
}

export interface MinimalView {
    icon: Scalars['String']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    isPrivate: Scalars['Boolean']
    key?: ViewKey
    name: Scalars['String']
    objectMetadataId: Scalars['UUID']
    position: Scalars['Float']
    type: ViewType
    universalIdentifier: Scalars['UUID']
    __typename: 'MinimalView'
}

export type ModelFamily = 'CLAUDE' | 'GEMINI' | 'GPT' | 'GROK' | 'MISTRAL'

export interface Mutation {
    acceptOAuthClientInstallRequest: Scalars['Boolean']
    activateSkill: Skill
    activateWorkspace: Workspace
    addAgentChatMessageReaction: AgentMessageReactionSummary[]
    addAgentChatThreadParticipants: Scalars['UUID'][]
    addQueryToEventStream: Scalars['Boolean']
    approveApplicationIframeMediaPermissions: Application
    approveApplicationPendingPermissions: Application
    archiveInboxThread: Scalars['Boolean']
    assignAgentChatThread: Scalars['Boolean']
    /** Assigns up to 200 threads and returns the number skipped. */
    assignAgentChatThreads: Scalars['Int']
    assignRoleToAgent: Scalars['Boolean']
    assignRoleToApiKey: Scalars['Boolean']
    attachRecordToInboxThread: Scalars['Boolean']
    authorizeApp: AuthorizeApp
    cancelMessageCampaign: CancelMessageCampaignOutputDTO
    cancelSwitchBillingInterval: BillingUpdate
    cancelSwitchBillingPlan: BillingUpdate
    cancelSwitchResourceCreditPrice: BillingUpdate
    checkCustomDomainValidRecords?: DomainValidRecords
    checkPublicDomainValidRecords?: DomainValidRecords
    checkoutSession: BillingSession
    claimApplicationRegistrationOwnership: ApplicationRegistration
    completeAppTarballUpload: ApplicationRegistration
    completeApplicationFileUploads: CompleteApplicationFileUploadsResult
    completeFileUpload: FileWithSignedUrl
    completeNewWorkspaceLogoUpload: FileWithSignedUrl
    completeWorkspaceLogoUpload: FileWithSignedUrl
    completeWorkspaceMemberProfilePictureUpload: FileWithSignedUrl
    connectApplicationWithApiKey: Scalars['UUID']
    createAgentChatChannel: AgentChatChannel
    createApiKey: ApiKey
    createAppMessageChannel: MessageChannel
    createApplicationFileUploads: CreateApplicationFileUploadsResult
    createApplicationRegistration: CreateApplicationRegistration
    createApplicationRegistrationBillingPrice: ApplicationRegistration
    createApprovedAccessDomain: ApprovedAccessDomain
    createBillingPaymentMethodSetupIntent: BillingPaymentIntent
    createCalendarEvent: CreateCalendarEventOutput
    createChatThread: AgentChatThread
    createCommandMenuItem: CommandMenuItem
    createDevelopmentApplication: DevelopmentApplication
    createEmailGroupChannel: CreateEmailGroupChannelOutput
    createEmailingDomain: EmailingDomain
    createFileUpload: FileUploadTarget
    createFrontComponent: FrontComponent
    createManyNavigationMenuItems: NavigationMenuItem[]
    createManyViewFieldGroups: ViewFieldGroup[]
    createManyViewFields: ViewField[]
    createManyViewGroups: ViewGroup[]
    createMcpServer: McpServer
    createMessageSuppression: MessageSuppression
    createNavigationMenuItem: NavigationMenuItem
    createNewWorkspaceLogoUpload: FileUploadTarget
    createOIDCIdentityProvider: SetupSso
    createObjectEvent: Analytics
    createOneAgent: Agent
    createOneField: Field
    createOneIndex: Index
    createOneLogicFunction: LogicFunction
    createOneObject: Object
    createOneRole: Role
    createPageLayout: PageLayout
    createPageLayoutTab: PageLayoutTab
    createPageLayoutWidget: PageLayoutWidget
    createPublicDomain: PublicDomain
    createRelatedRecordPath: RelatedRecordPath
    createSAMLIdentityProvider: SetupSso
    createSkill: Skill
    createSubscriptionPaymentIntent: BillingPaymentIntent
    createTrigger: Trigger
    createUnsubscribeTopic: UnsubscribeTopic
    createUsageLimit: UsageLimit
    createValidationRule: ValidationRule
    createView: View
    createViewField: ViewField
    createViewFieldGroup: ViewFieldGroup
    createViewFilter: ViewFilter
    createViewFilterGroup: ViewFilterGroup
    createViewGroup: ViewGroup
    createViewSort: ViewSort
    createWebhook: Webhook
    deactivateSkill: Skill
    declineOAuthClientInstallRequest: Scalars['Boolean']
    deleteAgentChatChannel: Scalars['Boolean']
    deleteAppKeyValue: Scalars['Boolean']
    deleteAppMessageChannel: MessageChannel
    deleteApplicationRegistration: Scalars['Boolean']
    deleteApplicationRegistrationBillingPrice: ApplicationRegistration
    deleteApprovedAccessDomain: Scalars['Boolean']
    deleteChatFollowUp: Scalars['Boolean']
    deleteCommandMenuItem: CommandMenuItem
    deleteConnectedAccount: ConnectedAccountPublicDTO
    deleteCurrentWorkspace: Workspace
    deleteEmailGroupChannel: MessageChannel
    deleteEmailingDomain: Scalars['Boolean']
    deleteFrontComponent: FrontComponent
    deleteManyNavigationMenuItems: NavigationMenuItem[]
    deleteMcpServer: McpServer
    deleteMessageSuppression: Scalars['Boolean']
    deleteNavigationMenuItem: NavigationMenuItem
    deleteOneAgent: Agent
    deleteOneField: Field
    deleteOneIndex: Index
    deleteOneLogicFunction: LogicFunction
    deleteOneObject: Object
    deleteOneRole: Scalars['String']
    deletePublicDomain: Scalars['Boolean']
    deleteQueuedChatMessage: Scalars['Boolean']
    deleteRelatedRecordPath: RelatedRecordPath
    deleteSSOIdentityProvider: DeleteSso
    deleteSkill: Skill
    deleteTrigger: Trigger
    deleteTwoFactorAuthenticationMethod: DeleteTwoFactorAuthenticationMethod
    deleteUnsubscribeTopic: Scalars['Boolean']
    deleteUsageLimit: Scalars['Boolean']
    deleteUser: User
    deleteUserFromWorkspace: UserWorkspace
    deleteValidationRule: ValidationRule
    deleteView: Scalars['Boolean']
    deleteViewField: ViewField
    deleteViewFieldGroup: ViewFieldGroup
    deleteViewFilter: ViewFilter
    deleteViewFilterGroup: Scalars['Boolean']
    deleteViewGroup: ViewGroup
    deleteViewSort: Scalars['Boolean']
    deleteWebhook: Webhook
    deleteWorkspaceInvitation: Scalars['String']
    destroyPageLayout: Scalars['Boolean']
    destroyPageLayoutTab: Scalars['Boolean']
    destroyPageLayoutWidget: Scalars['Boolean']
    destroyView: Scalars['Boolean']
    destroyViewField: ViewField
    destroyViewFieldGroup: ViewFieldGroup
    destroyViewFilter: ViewFilter
    destroyViewFilterGroup: Scalars['Boolean']
    destroyViewGroup: ViewGroup
    destroyViewSort: Scalars['Boolean']
    detachRecordFromInboxThread: Scalars['Boolean']
    disconnectConnectedAccount: ConnectedAccountPublicDTO
    duplicateDashboard: DuplicatedDashboard
    duplicateMessageList: DuplicatedMessageList
    editSSOIdentityProvider: EditSso
    emailPasswordResetLink: EmailPasswordResetLink
    emitAppEvent: EmitAppEventOutput
    endSubscriptionTrialPeriod: BillingEndTrialPeriod
    /** @deprecated Use enqueueJobs instead. */
    enqueueJob: EnqueueJobResult
    enqueueJobs: EnqueueJobsResult
    enrichWorkspaceCompany: WorkspaceCompanyEnrichmentResult
    executeOneLogicFunction: LogicFunctionExecutionResult
    generate: GenerateResult
    generateApiKeyToken: ApiKeyToken
    generateFrontComponentApplicationTokenPair: ApplicationTokenPair
    generatePlaygroundToken: AuthToken
    generateTransientToken: TransientToken
    generateTwoFactorAuthenticationBackupCodes: TwoFactorAuthenticationBackupCodes
    generateTwoFactorAuthenticationRecoveryCode: TwoFactorAuthenticationRecoveryCode
    getAuthTokensFromLoginToken: AuthTokens
    getAuthTokensFromOTP: AuthTokens
    getAuthTokensFromSSOExchangeToken: AuthTokens
    getAuthTokensFromTwoFactorAuthenticationRecoveryCode: TwoFactorAuthenticationRecoveryCodeRedemption
    getAuthorizationUrlForSSO: GetAuthorizationUrlForSSO
    getLoginTokenFromCredentials: LoginToken
    goBackToPreviousOnboardingStep: OnboardingStepNavigation
    grantApplicationCapabilities: ApplicationCapabilityGrant
    impersonate: Impersonate
    ingestAppMessages: IngestAppMessagesOutput
    initiateOTPProvisioning: InitiateTwoFactorAuthenticationProvisioning
    initiateOTPProvisioningForAuthenticatedUser: InitiateTwoFactorAuthenticationProvisioning
    installApplication: Application
    /** @deprecated Use installApplication instead */
    installMarketplaceApp: Scalars['Boolean']
    /** @deprecated Use updateAgentChatThreadChannelInboxState instead */
    markAgentChatThreadAsDoneInChannel: Scalars['Boolean']
    markAppChannelThreadAsRead: Scalars['Boolean']
    moveAgentChatThreadToChannel: Scalars['Boolean']
    openDirectMessage: Scalars['UUID']
    prepareGettingStartedWorkflow: GettingStartedWorkflow
    purchaseCreditOneTimeTopUp: BillingCreditOneTimeTopUp
    reactivateWorkspaceMember: UserWorkspace
    refreshEnterpriseValidityToken: Scalars['Boolean']
    releaseEnterpriseServerBinding: EnterpriseLicenseInfoDTO
    removeAgentChatChannelShare: AgentChatChannelSharing
    removeAgentChatMessageReaction: AgentMessageReactionSummary[]
    removeMetadataShare: MetadataSharingDTO
    removeQueryFromEventStream: Scalars['Boolean']
    removeRecordShare: RecordSharingDTO
    removeRoleFromAgent: Scalars['Boolean']
    renewApplicationToken: ApplicationTokenPair
    /** @deprecated Refresh tokens are no longer issued; this is removed once the last one expires. */
    renewToken: AuthTokens
    /** @deprecated Use updateAgentChatThreadChannelInboxState instead */
    reopenAgentChatThreadInChannel: Scalars['Boolean']
    reportAppConnectionAuthFailure: Scalars['Boolean']
    requestOAuthClientInstall: OAuthClientInstallRequestStatus
    resendEmailVerificationToken: ResendEmailVerificationToken
    resendWorkspaceInvitation: SendInvitations
    resetAiChatAssistantProfile: AiChatAssistantProfile
    resetCommandMenuItem: CommandMenuItem
    resetNavigationMenuHomeToDefault: NavigationMenuItem[]
    resetPageLayoutTabToDefault: PageLayoutTab
    resetPageLayoutToDefault: PageLayout
    resetPageLayoutWidgetToDefault: PageLayoutWidget
    resetTimelineActivityType: TimelineActivityType
    retryChatMessage: SendChatMessageResult
    revokeAllOtherUserSessions: Scalars['Int']
    revokeApiKey?: ApiKey
    revokeApplicationAuthorization: Scalars['Boolean']
    revokeTwoFactorAuthenticationRecoveryCode: Scalars['Boolean']
    revokeUserSession: Scalars['Boolean']
    revokeWorkspaceApplicationAuthorization: Scalars['Boolean']
    rotateApplicationRegistrationClientSecret: RotateClientSecret
    runAgent: RunAgentResult
    runApplicationHealthCheck?: ApplicationHealthCheckResult
    runMyApplicationHealthCheck?: ApplicationHealthCheckResult
    runSettingsFormAi: SettingsFormAiResult
    saveImapSmtpCaldavAccount: ImapSmtpCaldavConnectionSuccess
    saveRole: Role
    sendAppChannelMessage: SendAppChannelMessageOutput
    sendChatMessage: SendChatMessageResult
    sendEmail: SendEmailOutput
    sendInboxMessage: SendInboxMessageResult
    sendInvitations: SendInvitations
    sendMessageCampaign: SendMessageCampaignOutputDTO
    sendMessageCampaignTest: SendEmailViaDomainOutput
    sendQueuedChatMessagesNow: Scalars['Boolean']
    setAgentChatChannelShare: AgentChatChannelSharing
    setAppKeyValue: AppKeyValue
    setApplicationPrimaryPublicDomain: PublicDomain
    setBillingPartnerCode: BillingPartnerCode
    setEnterpriseKey: EnterpriseLicenseInfoDTO
    setInboxAttentionPreferences: UserWorkspace
    setMetadataShare: MetadataSharingDTO
    setRecordPrivate: RecordSharingDTO
    setRecordShare: RecordSharingDTO
    setResourceCreditSubscriptionPrice: BillingUpdate
    signIn: AvailableWorkspacesAndAccessTokens
    signOut: Scalars['Boolean']
    signUp: AvailableWorkspacesAndAccessTokens
    signUpInNewWorkspace: SignUp
    signUpInWorkspace: SignUp
    skipSyncEmailOnboardingStep: OnboardingStepSuccess
    /** @deprecated Use updateAgentChatThreadChannelInboxState instead */
    snoozeAgentChatThreadInChannel: Scalars['Boolean']
    startAppChannelConversation: SendAppChannelMessageOutput
    startChannelSync: ChannelSyncSuccess
    startWorkspaceSetupChat: StartWorkspaceSetupChatResult
    stopAgentChatStream: Scalars['Boolean']
    stopGenerate: Scalars['Boolean']
    stopImpersonation: StopImpersonation
    suspendWorkspaceMember: UserWorkspace
    switchBillingPlan: BillingUpdate
    switchSubscriptionInterval: BillingUpdate
    syncAppMessageFolders: MessageFolder[]
    syncApplication: WorkspaceMigration
    syncMarketplaceCatalog: Scalars['Boolean']
    syncMcpServerTools: McpServer
    trackAnalytics: Analytics
    transferApplicationRegistrationOwnership: ApplicationRegistration
    triggerAddPeopleToMessageListJob: TriggerAddPeopleToMessageListJobResult
    triggerInstallApplication: TriggerInstallApplicationResult
    /** @deprecated Use triggerInstallApplication instead */
    triggerInstallApplicationJob: TriggerInstallApplicationJobResult
    triggerUninstallApplication: TriggerUninstallApplicationResult
    /** @deprecated Use triggerUninstallApplication instead */
    triggerUninstallApplicationJob: TriggerUninstallApplicationJobResult
    triggerUpgradeApplication: TriggerUpgradeApplicationResult
    uninstallApplication: Scalars['Boolean']
    updateAgentChatChannel: AgentChatChannel
    updateAgentChatThreadChannelInboxState: Scalars['Boolean']
    updateAgentChatThreadInboxState: AgentChatThreadParticipant[]
    updateApiKey?: ApiKey
    updateAppMessageChannel: MessageChannel
    updateApplication: Application
    updateApplicationRegistration: ApplicationRegistration
    updateApplicationRegistrationBilling: ApplicationRegistration
    updateApplicationRegistrationBillingPrice: ApplicationRegistration
    updateApplicationRegistrationVariable: ApplicationRegistrationVariable
    updateCalendarChannel: CalendarChannel
    updateCommandMenuItem: CommandMenuItem
    updateEmailGroupChannel: MessageChannel
    updateFrontComponent: FrontComponent
    updateGettingStarted: GettingStartedProgress
    updateInboxNotificationSettings: UserWorkspace
    updateLabPublicFeatureFlag: FeatureFlag
    updateManyNavigationMenuItems: NavigationMenuItem[]
    updateManyObjects: Object[]
    updateManyViewGroups: ViewGroup[]
    updateMcpServer: McpServer
    updateMessageChannel: MessageChannel
    updateMessageFolder: MessageFolder
    updateMessageFolders: MessageFolder[]
    updateMyUserApplicationVariable: Scalars['Boolean']
    updateNavigationMenuItem: NavigationMenuItem
    updateOneAgent: Agent
    updateOneApplicationVariable: Scalars['Boolean']
    updateOneField: Field
    updateOneLogicFunction: Scalars['Boolean']
    updateOneObject: Object
    updateOneRole: Role
    updatePageLayout: PageLayout
    updatePageLayoutTab: PageLayoutTab
    updatePageLayoutWidget: PageLayoutWidget
    updatePageLayoutWithTabsAndWidgets: PageLayout
    updatePasswordViaResetToken: InvalidatePassword
    updateRelatedRecordPath: RelatedRecordPath
    updateSkill: Skill
    updateTabPresence: Scalars['Boolean']
    updateTimelineActivityType: TimelineActivityType
    updateTrigger: Trigger
    updateUnsubscribeTopic: UnsubscribeTopic
    updateUsageLimit: UsageLimit
    updateUserCreditsFallback: BillingCustomer
    updateUserEmail: Scalars['Boolean']
    updateValidationRule: ValidationRule
    updateView: View
    updateViewField: ViewField
    updateViewFieldGroup: ViewFieldGroup
    updateViewFilter: ViewFilter
    updateViewFilterGroup: ViewFilterGroup
    updateViewGroup: ViewGroup
    updateViewSort: ViewSort
    updateWebhook: Webhook
    updateWorkspace: Workspace
    updateWorkspaceAllowedEmbeddingOrigins: Workspace
    updateWorkspaceIframeMediaPermissions: Workspace
    updateWorkspaceMemberRole: WorkspaceMember
    updateWorkspaceMemberSettings: Scalars['Boolean']
    /** @deprecated Use createFileUpload with the AppTarball folder and completeAppTarballUpload, which send the tarball straight to file storage. */
    uploadAppTarball: ApplicationRegistration
    /** @deprecated Use createApplicationFileUploads and completeApplicationFileUploads, which send the files straight to file storage. */
    uploadApplicationFile: File
    /** @deprecated Use createFileUpload with the FilesField folder and the fieldMetadataUniversalIdentifier, then completeFileUpload, which send the file straight to file storage. */
    uploadFilesFieldFileByUniversalIdentifier: FileWithSignedUrl
    /** @deprecated Use createNewWorkspaceLogoUpload and completeNewWorkspaceLogoUpload, which send the logo straight to file storage. */
    uploadNewWorkspaceLogo: FileWithSignedUrl
    /** @deprecated Use createFileUpload with the CorePicture folder and completeWorkspaceLogoUpload, which send the logo straight to file storage. */
    uploadWorkspaceLogo: FileWithSignedUrl
    /** @deprecated Use createFileUpload with the CorePicture folder and completeWorkspaceMemberProfilePictureUpload, which send the picture straight to file storage. */
    uploadWorkspaceMemberProfilePicture: FileWithSignedUrl
    upsertFieldPermissions: FieldPermission[]
    upsertFieldsWidget: View
    upsertObjectPermissions: ObjectPermission[]
    upsertPermissionFlags: RolePermissionFlag[]
    upsertRowLevelPermissionRules: UpsertRowLevelPermissionRulesResult
    upsertViewWidget: View
    upsertWebPushSubscription: Scalars['Boolean']
    validateApprovedAccessDomain: ApprovedAccessDomain
    verifyEmailAndGetLoginToken: VerifyEmailAndGetLoginToken
    verifyEmailAndGetWorkspaceAgnosticToken: AvailableWorkspacesAndAccessTokens
    verifyEmailingDomain: EmailingDomain
    verifyTwoFactorAuthenticationMethodForAuthenticatedUser: VerifyTwoFactorAuthenticationMethod
    __typename: 'Mutation'
}

export interface NativeModelCapabilities {
    twitterSearch?: Scalars['Boolean']
    webSearch?: Scalars['Boolean']
    __typename: 'NativeModelCapabilities'
}

export interface NavigationMenuItem {
    /** @deprecated Use inboxChannelId instead. */
    agentChatChannelId?: Scalars['UUID']
    agentId?: Scalars['UUID']
    applicationId?: Scalars['UUID']
    builtInSectionKey?: Scalars['String']
    color?: Scalars['String']
    conditionalAvailability?: Scalars['JSON']
    createdAt: Scalars['DateTime']
    /** @deprecated Use parentId instead. */
    folderId?: Scalars['UUID']
    icon?: Scalars['String']
    id: Scalars['UUID']
    inboxChannelId?: Scalars['UUID']
    isActive: Scalars['Boolean']
    link?: Scalars['String']
    name?: Scalars['String']
    nativePageKey?: Scalars['String']
    pageLayoutId?: Scalars['UUID']
    parentId?: Scalars['UUID']
    position: Scalars['Float']
    targetObjectMetadataId?: Scalars['UUID']
    targetRecordId?: Scalars['UUID']
    targetRecordIdentifier?: RecordIdentifier
    type: NavigationMenuItemType
    universalIdentifier?: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    userWorkspaceId?: Scalars['UUID']
    viewId?: Scalars['UUID']
    visibleItemLimit?: Scalars['Int']
    workflowId?: Scalars['UUID']
    __typename: 'NavigationMenuItem'
}

export type NavigationMenuItemType = 'AGENT' | 'AGENT_CHAT_CHANNEL' | 'FOLDER' | 'INBOX_CHANNEL' | 'LINK' | 'NATIVE_PAGE' | 'OBJECT' | 'PAGE_LAYOUT' | 'RECORD' | 'SECTION' | 'TAB' | 'VIEW' | 'WORKFLOW'

export interface NotesConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'NotesConfiguration'
}

export interface OAuthClientInstallRequest {
    applicationRegistration: PublicApplicationRegistration
    id: Scalars['UUID']
    redirectUris: Scalars['String'][]
    userId: Scalars['UUID']
    __typename: 'OAuthClientInstallRequest'
}

export type OAuthClientInstallRequestStatus = 'CAN_REQUEST' | 'DECLINED' | 'NOT_NEEDED' | 'PENDING'

export interface Object {
    applicationId: Scalars['UUID']
    color?: Scalars['String']
    createdAt: Scalars['DateTime']
    description?: Scalars['String']
    disabledObjectPermissionActions?: Scalars['String'][]
    duplicateCriteria?: Scalars['String'][][]
    fields: ObjectFieldsConnection
    fieldsList: Field[]
    icon?: Scalars['String']
    id: Scalars['UUID']
    imageIdentifierFieldMetadataId?: Scalars['UUID']
    indexMetadataList: Index[]
    indexMetadatas: ObjectIndexMetadatasConnection
    isActive: Scalars['Boolean']
    isAuditLogged: Scalars['Boolean']
    isLabelSyncedWithName: Scalars['Boolean']
    isRemote: Scalars['Boolean']
    isSearchable: Scalars['Boolean']
    isSystem: Scalars['Boolean']
    isUICreatable: Scalars['Boolean']
    isUIEditable: Scalars['Boolean']
    /** @deprecated Use isUIEditable */
    isUIReadOnly: Scalars['Boolean']
    labelIdentifierFieldMetadataId?: Scalars['UUID']
    labelPlural: Scalars['String']
    labelSingular: Scalars['String']
    namePlural: Scalars['String']
    nameSingular: Scalars['String']
    openRecordIn: ObjectOpenRecordIn
    searchFieldMetadataList: SearchField[]
    shortcut?: Scalars['String']
    universalIdentifier: Scalars['String']
    updatedAt: Scalars['DateTime']
    __typename: 'Object'
}

export interface ObjectConnection {
    /** Array of edges. */
    edges: ObjectEdge[]
    /** Paging information */
    pageInfo: PageInfo
    __typename: 'ObjectConnection'
}

export interface ObjectEdge {
    /** Cursor for this node. */
    cursor: Scalars['ConnectionCursor']
    /** The node containing the Object */
    node: Object
    __typename: 'ObjectEdge'
}

export interface ObjectFieldsConnection {
    /** Array of edges. */
    edges: FieldEdge[]
    /** Paging information */
    pageInfo: PageInfo
    __typename: 'ObjectFieldsConnection'
}

export interface ObjectIndexMetadatasConnection {
    /** Array of edges. */
    edges: IndexEdge[]
    /** Paging information */
    pageInfo: PageInfo
    __typename: 'ObjectIndexMetadatasConnection'
}

export interface ObjectMetadataCommandMenuItemPayload {
    /** @deprecated Never returned anymore: navigation targets moved to CommandMenuItem.navigationTargetObjectMetadataId. This variant only remains one release so frontends deployed after the server keep validating; it will be removed in the next release. */
    objectMetadataItemId: Scalars['UUID']
    __typename: 'ObjectMetadataCommandMenuItemPayload'
}

export type ObjectOpenRecordIn = 'RECORD_PAGE' | 'SIDE_PANEL' | 'SPLIT_VIEW' | 'USER_CHOICE'

export interface ObjectPermission {
    canDestroyObjectRecords?: Scalars['Boolean']
    canReadObjectRecords?: Scalars['Boolean']
    canSoftDeleteObjectRecords?: Scalars['Boolean']
    canUpdateObjectRecords?: Scalars['Boolean']
    objectMetadataId: Scalars['UUID']
    /** @deprecated Use unreadableFields and uneditableFields */
    restrictedFields?: Scalars['JSON']
    rowLevelPermissionPredicateGroups?: RowLevelPermissionPredicateGroup[]
    rowLevelPermissionPredicates?: RowLevelPermissionPredicate[]
    uneditableFields?: Scalars['UUID'][]
    unreadableFields?: Scalars['UUID'][]
    __typename: 'ObjectPermission'
}

export interface ObjectRecordCount {
    objectNamePlural: Scalars['String']
    totalCount: Scalars['Int']
    __typename: 'ObjectRecordCount'
}

export interface ObjectRecordEvent {
    action: DatabaseEventAction
    objectNameSingular: Scalars['String']
    properties: ObjectRecordEventProperties
    recordId: Scalars['String']
    userId?: Scalars['String']
    workspaceMemberId?: Scalars['String']
    __typename: 'ObjectRecordEvent'
}

export interface ObjectRecordEventProperties {
    after?: Scalars['JSON']
    before?: Scalars['JSON']
    diff?: Scalars['JSON']
    updatedFields?: Scalars['String'][]
    __typename: 'ObjectRecordEventProperties'
}

export interface ObjectRecordEventWithQueryIds {
    objectRecordEvent: ObjectRecordEvent
    queryIds: Scalars['String'][]
    __typename: 'ObjectRecordEventWithQueryIds'
}


/** Date granularity options (e.g. DAY, MONTH, QUARTER, YEAR, WEEK, DAY_OF_THE_WEEK, MONTH_OF_THE_YEAR, QUARTER_OF_THE_YEAR) */
export type ObjectRecordGroupByDateGranularity = 'DAY' | 'DAY_OF_THE_WEEK' | 'MONTH' | 'MONTH_OF_THE_YEAR' | 'NONE' | 'QUARTER' | 'QUARTER_OF_THE_YEAR' | 'WEEK' | 'YEAR'

export interface ObjectRecordsPermissions {
    canCreateAllRecords: Scalars['Boolean']
    canDestroyAllRecords: Scalars['Boolean']
    canReadAllRecords: Scalars['Boolean']
    canReadSomeRecords: Scalars['Boolean']
    canSoftDeleteAllRecords: Scalars['Boolean']
    canUpdateAllRecords: Scalars['Boolean']
    objectMetadataId: Scalars['UUID']
    /** @deprecated Use unreadableFields and uneditableFields */
    restrictedFields: Scalars['JSON']
    rowLevelRecordsPermissions?: RowLevelRecordsPermissions[]
    uneditableFields: Scalars['UUID'][]
    unreadableFields: Scalars['UUID'][]
    __typename: 'ObjectRecordsPermissions'
}


/** Onboarding status */
export type OnboardingStatus = 'COMPLETED' | 'INVITE_TEAM' | 'PLAN_REQUIRED' | 'PROFILE_CREATION' | 'SYNC_EMAIL' | 'WORKSPACE_ACTIVATION'

export interface OnboardingStepNavigation {
    /** Onboarding status the user landed on */
    onboardingStatus?: OnboardingStatus
    /** Step the user can go back to from there, if any */
    previousOnboardingStatus?: OnboardingStatus
    __typename: 'OnboardingStepNavigation'
}

export interface OnboardingStepSuccess {
    /** Boolean that confirms query was dispatched */
    success: Scalars['Boolean']
    __typename: 'OnboardingStepSuccess'
}

export type OpenRecordIn = 'RECORD_PAGE' | 'SIDE_PANEL' | 'SPLIT_VIEW'

export interface PageInfo {
    /** The cursor of the last returned record. */
    endCursor?: Scalars['ConnectionCursor']
    /** true if paging forward and there are more records. */
    hasNextPage?: Scalars['Boolean']
    /** true if paging backwards and there are more records. */
    hasPreviousPage?: Scalars['Boolean']
    /** The cursor of the first returned record. */
    startCursor?: Scalars['ConnectionCursor']
    __typename: 'PageInfo'
}

export interface PageLayout {
    applicationId: Scalars['UUID']
    createdAt: Scalars['DateTime']
    createdByUserWorkspaceId?: Scalars['UUID']
    defaultTabToFocusOnMobileAndSidePanelId?: Scalars['UUID']
    deletedAt?: Scalars['DateTime']
    filters: PageLayoutFilter[]
    id: Scalars['UUID']
    isFirstTabPinned: Scalars['Boolean']
    isPrivate: Scalars['Boolean']
    isSystemSideEffect: Scalars['Boolean']
    name: Scalars['String']
    objectMetadataId?: Scalars['UUID']
    tabs?: PageLayoutTab[]
    type: PageLayoutType
    universalIdentifier: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    width: PageLayoutWidth
    __typename: 'PageLayout'
}

export interface PageLayoutFilter {
    bindings: PageLayoutFilterBinding[]
    defaultValue?: PageLayoutFilterDefaultValue
    fieldMetadataId?: Scalars['UUID']
    icon?: Scalars['String']
    id: Scalars['UUID']
    label: Scalars['String']
    position: Scalars['Float']
    targetObjectMetadataId?: Scalars['UUID']
    type: PageLayoutFilterType
    __typename: 'PageLayoutFilter'
}

export interface PageLayoutFilterBinding {
    fieldMetadataId: Scalars['UUID']
    id: Scalars['UUID']
    pageLayoutWidgetId: Scalars['UUID']
    relationTargetFieldMetadataId?: Scalars['UUID']
    subFieldName?: Scalars['String']
    __typename: 'PageLayoutFilterBinding'
}

export interface PageLayoutFilterDefaultValue {
    operand: ViewFilterOperand
    value: Scalars['String']
    __typename: 'PageLayoutFilterDefaultValue'
}

export type PageLayoutFilterType = 'BOOLEAN' | 'DATE' | 'NUMBER' | 'RELATION' | 'SELECT' | 'TEXT'

export interface PageLayoutTab {
    applicationId: Scalars['UUID']
    conditionalAvailability?: Scalars['JSON']
    createdAt: Scalars['DateTime']
    deletedAt?: Scalars['DateTime']
    icon?: Scalars['String']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    /** @deprecated isOverridden is deprecated */
    isOverridden?: Scalars['Boolean']
    isSystemSideEffect: Scalars['Boolean']
    layoutMode?: PageLayoutTabLayoutMode
    pageLayoutId: Scalars['UUID']
    position: Scalars['Float']
    title: Scalars['String']
    universalIdentifier: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    widgets?: PageLayoutWidget[]
    __typename: 'PageLayoutTab'
}

export type PageLayoutTabLayoutMode = 'CANVAS' | 'GRID' | 'VERTICAL_LIST'

export type PageLayoutType = 'DASHBOARD' | 'RECORD_FORM' | 'RECORD_INDEX' | 'RECORD_PAGE' | 'STANDALONE_PAGE'

export interface PageLayoutWidget {
    applicationGrantedIframeMediaPermissions?: IframeMediaPermission[]
    applicationId: Scalars['UUID']
    applicationName?: Scalars['String']
    conditionalAvailability?: Scalars['JSON']
    /** @deprecated Use conditionalAvailability instead */
    conditionalAvailabilityExpression?: Scalars['String']
    /** @deprecated Use conditionalAvailability instead */
    conditionalDisplay?: Scalars['JSON']
    configuration: WidgetConfiguration
    createdAt: Scalars['DateTime']
    deletedAt?: Scalars['DateTime']
    /** @deprecated Use `position` instead. */
    gridPosition?: GridPosition
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    /** @deprecated isOverridden is deprecated */
    isOverridden?: Scalars['Boolean']
    isSystemSideEffect: Scalars['Boolean']
    objectMetadataId?: Scalars['UUID']
    pageLayoutTabId: Scalars['UUID']
    position?: PageLayoutWidgetPosition
    title: Scalars['String']
    type: WidgetType
    universalIdentifier: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    __typename: 'PageLayoutWidget'
}

export interface PageLayoutWidgetCanvasPosition {
    layoutMode: PageLayoutTabLayoutMode
    __typename: 'PageLayoutWidgetCanvasPosition'
}

export interface PageLayoutWidgetGridPosition {
    column: Scalars['Int']
    columnSpan: Scalars['Int']
    layoutMode: PageLayoutTabLayoutMode
    row: Scalars['Int']
    rowSpan: Scalars['Int']
    __typename: 'PageLayoutWidgetGridPosition'
}

export type PageLayoutWidgetPosition = (PageLayoutWidgetCanvasPosition | PageLayoutWidgetGridPosition | PageLayoutWidgetVerticalListPosition) & { __isUnion?: true }

export type PageLayoutWidgetVerticalListHeightBehavior = 'FIT_CONTENT' | 'TAB_VIEWPORT'

export interface PageLayoutWidgetVerticalListPosition {
    heightBehavior?: PageLayoutWidgetVerticalListHeightBehavior
    index: Scalars['Int']
    layoutMode: PageLayoutTabLayoutMode
    __typename: 'PageLayoutWidgetVerticalListPosition'
}

export type PageLayoutWidth = 'FULL' | 'NARROW' | 'WIDE'

export interface PathCommandMenuItemPayload {
    path: Scalars['String']
    __typename: 'PathCommandMenuItemPayload'
}

export interface PermissionFlag {
    applicationId: Scalars['UUID']
    createdAt: Scalars['DateTime']
    description?: Scalars['String']
    icon?: Scalars['String']
    id: Scalars['UUID']
    isRelevantForAgents: Scalars['Boolean']
    isRelevantForApiKeys: Scalars['Boolean']
    isRelevantForUsers: Scalars['Boolean']
    key: Scalars['String']
    label: Scalars['String']
    permissionType: Scalars['String']
    position: Scalars['Float']
    universalIdentifier: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    __typename: 'PermissionFlag'
}

export type PermissionFlagType = 'AGENT_CREATE' | 'AGENT_CREATE_PRIVATE' | 'AGENT_DELETE' | 'AGENT_READ' | 'AGENT_RUN' | 'AGENT_UPDATE' | 'AI' | 'AI_SETTINGS' | 'API_KEYS_AND_WEBHOOKS' | 'APPLICATIONS' | 'BILLING' | 'CODE_INTERPRETER_TOOL' | 'CONNECTED_ACCOUNTS' | 'CREATE_CALENDAR_EVENT_TOOL' | 'DATA_MODEL' | 'DOWNLOAD_FILE' | 'EXPORT_CSV' | 'FRONT_COMPONENT_CREATE' | 'FRONT_COMPONENT_DELETE' | 'FRONT_COMPONENT_UPDATE' | 'HTTP_REQUEST_TOOL' | 'IMPERSONATE' | 'IMPORT_CSV' | 'INBOX_CHANNEL_OPEN' | 'LAYOUTS' | 'LOGIC_FUNCTION_CREATE' | 'LOGIC_FUNCTION_DELETE' | 'LOGIC_FUNCTION_READ' | 'LOGIC_FUNCTION_RUN' | 'LOGIC_FUNCTION_UPDATE' | 'MARKETPLACE_APPS' | 'NAVIGATION_UPDATE' | 'PAGE_CREATE' | 'PAGE_CREATE_PRIVATE' | 'PAGE_DELETE' | 'PAGE_READ' | 'PAGE_UPDATE' | 'PROFILE_INFORMATION' | 'READ_PRIVATE_CHANNELS' | 'RECORD_LAYOUT_UPDATE' | 'ROLES' | 'SECURITY' | 'SEND_EMAIL_TOOL' | 'SSO_BYPASS' | 'UPLOAD_FILE' | 'VIEWS' | 'VIEW_CREATE' | 'VIEW_DELETE' | 'VIEW_READ' | 'VIEW_UPDATE' | 'WEBHOOK_CREATE' | 'WEBHOOK_DELETE' | 'WEBHOOK_READ' | 'WEBHOOK_UPDATE' | 'WORKFLOWS' | 'WORKFLOW_CREATE' | 'WORKFLOW_CREATE_PRIVATE' | 'WORKFLOW_DELETE' | 'WORKFLOW_READ' | 'WORKFLOW_RUN' | 'WORKFLOW_UPDATE' | 'WORKSPACE' | 'WORKSPACE_MEMBERS'

export interface PieChartConfiguration {
    aggregateFieldMetadataId: Scalars['UUID']
    aggregateOperation: AggregateOperations
    color?: Scalars['String']
    configurationType: WidgetConfigurationType
    dateGranularity?: ObjectRecordGroupByDateGranularity
    description?: Scalars['String']
    displayCategoryLabel?: Scalars['Boolean']
    displayDataLabel?: Scalars['Boolean']
    displayLegend?: Scalars['Boolean']
    filter?: Scalars['JSON']
    firstDayOfTheWeek?: Scalars['Int']
    groupByFieldMetadataId: Scalars['UUID']
    groupBySubFieldName?: Scalars['String']
    hideEmptyCategory?: Scalars['Boolean']
    manualSortOrder?: Scalars['String'][]
    numberFormat?: ChartNumberFormat
    orderBy?: GraphOrderBy
    showCenterMetric?: Scalars['Boolean']
    splitMultiValueFields?: Scalars['Boolean']
    timezone?: Scalars['String']
    __typename: 'PieChartConfiguration'
}

export interface PieChartData {
    centerMetricRawValue?: Scalars['String']
    data: PieChartDataItem[]
    formattedToRawLookup: Scalars['JSON']
    hasTooManyGroups: Scalars['Boolean']
    showCenterMetric: Scalars['Boolean']
    showDataLabels: Scalars['Boolean']
    showLegend: Scalars['Boolean']
    __typename: 'PieChartData'
}

export interface PieChartDataItem {
    key: Scalars['String']
    value: Scalars['Float']
    __typename: 'PieChartDataItem'
}

export interface PlaceDetailsResult {
    city?: Scalars['String']
    country?: Scalars['String']
    location?: Location
    postcode?: Scalars['String']
    state?: Scalars['String']
    street?: Scalars['String']
    __typename: 'PlaceDetailsResult'
}

export interface PreviewMessageCampaignSendOutputDTO {
    audience?: CampaignAudiencePreviewDTO
    blockers: MessageCampaignSendBlockerDTO[]
    __typename: 'PreviewMessageCampaignSendOutputDTO'
}

export interface PublicApplicationRegistration {
    id: Scalars['UUID']
    isClaimingVerifiedClientName: Scalars['Boolean']
    isVerified: Scalars['Boolean']
    logoUrl?: Scalars['String']
    name: Scalars['String']
    oAuthScopes: Scalars['String'][]
    websiteUrl?: Scalars['String']
    __typename: 'PublicApplicationRegistration'
}

export interface PublicCalendarChannel {
    connectedAccount?: ConnectedAccountPublicDTO
    connectedAccountId: Scalars['UUID']
    handle: Scalars['String']
    id: Scalars['UUID']
    visibility: CalendarChannelVisibility
    __typename: 'PublicCalendarChannel'
}

export interface PublicConnectionParametersOutput {
    connectionSecurity?: EmailConnectionSecurity
    host: Scalars['String']
    port: Scalars['Float']
    username?: Scalars['String']
    __typename: 'PublicConnectionParametersOutput'
}

export interface PublicDomain {
    applicationId?: Scalars['UUID']
    createdAt: Scalars['DateTime']
    domain: Scalars['String']
    id: Scalars['UUID']
    isValidated: Scalars['Boolean']
    __typename: 'PublicDomain'
}

export interface PublicFeatureFlag {
    key: FeatureFlagKey
    metadata: PublicFeatureFlagMetadata
    __typename: 'PublicFeatureFlag'
}

export interface PublicFeatureFlagMetadata {
    description: Scalars['String']
    icon: Scalars['String']
    imagePath?: Scalars['String']
    label: Scalars['String']
    __typename: 'PublicFeatureFlagMetadata'
}

export interface PublicImapSmtpCaldavConnectionParameters {
    CALDAV?: PublicConnectionParametersOutput
    IMAP?: PublicConnectionParametersOutput
    SMTP?: PublicConnectionParametersOutput
    __typename: 'PublicImapSmtpCaldavConnectionParameters'
}

export interface PublicWorkspaceData {
    accentColor?: Scalars['String']
    authBypassProviders?: AuthBypassProviders
    authProviders: AuthProviders
    displayName?: Scalars['String']
    id: Scalars['UUID']
    logo?: Scalars['String']
    uiScale?: Scalars['String']
    workspaceUrls: WorkspaceUrls
    __typename: 'PublicWorkspaceData'
}

export interface PublicWorkspaceDataSummary {
    displayName?: Scalars['String']
    id: Scalars['UUID']
    logo?: Scalars['String']
    __typename: 'PublicWorkspaceDataSummary'
}

export interface Query {
    accessGroupPropagationProgress: AccessGroupPropagationProgress
    /** @deprecated Use agentChatChannelSharing instead */
    agentChatChannelRoles: AgentChatChannelRole[]
    agentChatChannelSharing: AgentChatChannelSharing
    agentChatChannelSummaries: AgentChatChannelSummary[]
    agentChatChannelThreadIds: AgentChatChannelThreadIds
    agentChatChannels: AgentChatChannel[]
    agentRunInsights: AgentRunInsights
    agentRunSummaries: AgentRunSummary[]
    agentRuns: AgentRun[]
    aiChatUsage?: AiChatUsage
    aiChatUserCreditsUsage?: AiChatUserCreditsUsage
    apiKey?: ApiKey
    apiKeys: ApiKey[]
    appConnection: AppConnection
    appConnections: AppConnection[]
    appKeyValue?: AppKeyValue
    appMessageChannels: MessageChannel[]
    appMessageFolders: MessageFolder[]
    applicationConnectedAccounts: ApplicationConnectedAccountDTO[]
    applicationConnectionProviders: ApplicationConnectionProvider[]
    applicationCoreGraphqlSchema: Scalars['String']
    applicationRegistrationTarballUrl?: Scalars['String']
    applicationSdkClientChecksums?: SdkClientChecksums
    barChartData: BarChartData
    billingApplicationConnectedAccountOwners: BillingApplicationConnectedAccountOwner[]
    billingApplicationInclusions: BillingApplicationInclusion[]
    billingPartnerCode: BillingPartnerCode
    billingPlans: BillingPlan[]
    billingPortalSession: BillingSession
    calendarChannels: PublicCalendarChannel[]
    callRecordingIdForCalendarEvent?: Scalars['UUID']
    callRecordingIdForCall?: Scalars['UUID']
    chatFollowUps: ChatFollowUp[]
    chatMessages: AgentMessage[]
    chatStreamCatchupChunks: ChatStreamCatchupChunks
    chatThread: AgentChatThread
    checkUserExists: CheckUserExist
    checkWorkspaceInviteHashIsValid: WorkspaceInviteHashValid
    checkWorkspaceSubdomainAvailability: SubdomainAvailabilityDTO
    commandMenuItem?: CommandMenuItem
    commandMenuItems: CommandMenuItem[]
    compileEmailDocumentHtml: CompiledEmailDocumentHtml
    connectionChecks: ConnectionCheckResult[]
    currentUser: User
    currentUserApplicationAuthorizations: ApplicationAuthorization[]
    currentUserSessions: UserSession[]
    currentWorkspace: Workspace
    enterpriseCheckoutSession?: Scalars['String']
    enterprisePortalSession?: Scalars['String']
    enterpriseSubscriptionStatus?: EnterpriseSubscriptionStatusDTO
    eventLogs: EventLogQueryResult
    exportApplication: ApplicationExport
    field: Field
    fields: FieldConnection
    findApplicationFiles: ApplicationFile[]
    findApplicationPendingDeferredOperationCount: Scalars['Int']
    findApplicationRegistrationByClientId?: PublicApplicationRegistration
    findApplicationRegistrationByUniversalIdentifier?: ApplicationRegistration
    findApplicationRegistrationMonitoring: ApplicationMonitoring
    findApplicationRegistrationStats: ApplicationRegistrationStats
    findApplicationRegistrationVariables: ApplicationRegistrationVariable[]
    findClaimableApplicationRegistration?: ClaimableApplicationRegistration
    findInstallApplicationJobStatus?: JobStatus
    findManyAgents: Agent[]
    findManyApplicationRegistrations: ApplicationRegistration[]
    findManyApplications: Application[]
    findManyEventMetadata: EventMetadata[]
    findManyLogicFunctions: LogicFunction[]
    findManyMarketplaceApps: MarketplaceApp[]
    findManyPublicDomains: PublicDomain[]
    findMarketplaceAppDetail: MarketplaceAppDetail
    findOneAgent: Agent
    findOneApplication: Application
    findOneApplicationRegistration: ApplicationRegistration
    findOneLogicFunction: LogicFunction
    findUninstallApplicationJobStatus?: JobStatus
    findUpgradeApplicationJobStatus?: JobStatus
    findWorkspaceAiStats: WorkspaceAiStats
    findWorkspaceFromInviteHash: WorkspaceFromInviteHash
    findWorkspaceInvitations: WorkspaceInvitation[]
    frontComponent?: FrontComponent
    frontComponents: FrontComponent[]
    getAddressDetails: PlaceDetailsResult
    getAiSystemPromptPreview: AiSystemPromptPreview
    getApiKeyRoles: Role[]
    getApprovedAccessDomains: ApprovedAccessDomain[]
    getAutoCompleteAddress: AutocompleteResult[]
    getAvailablePackages: Scalars['JSON']
    getConnectedImapSmtpCaldavAccount: ConnectedImapSmtpCaldavAccount
    getEmailingDomains: EmailingDomain[]
    getInviteSuggestions: InviteSuggestion[]
    getJobs: JobStatus[]
    getLogicFunctionSourceCode?: Scalars['String']
    getPageLayout?: PageLayout
    getPageLayoutTab: PageLayoutTab
    getPageLayoutTabs: PageLayoutTab[]
    getPageLayoutWidget: PageLayoutWidget
    getPageLayoutWidgets: PageLayoutWidget[]
    getPageLayouts: PageLayout[]
    getPermissionFlags: PermissionFlag[]
    getPublicWorkspaceDataByDomain: PublicWorkspaceData
    getPublicWorkspaceDataById: PublicWorkspaceDataSummary
    getResourceCreditUsage: BillingResourceCreditUsage[]
    getRole: Role
    getRoles: Role[]
    getSSOIdentityProviders: FindAvailableSSOIDP[]
    getToolIndex: ToolIndexEntry[]
    getToolInputSchema?: Scalars['JSON']
    getUsageAnalytics: UsageAnalytics
    getView?: View
    getViewField?: ViewField
    getViewFieldGroup?: ViewFieldGroup
    getViewFieldGroups: ViewFieldGroup[]
    getViewFields: ViewField[]
    getViewFilter?: ViewFilter
    getViewFilterGroup?: ViewFilterGroup
    getViewFilterGroups: ViewFilterGroup[]
    getViewFilters: ViewFilter[]
    getViewGroup?: ViewGroup
    getViewGroups: ViewGroup[]
    getViewSort?: ViewSort
    getViewSorts: ViewSort[]
    getViews: View[]
    getWorkspaceCreationDefaults: WorkspaceCreationDefaultsDTO
    gettingStartedProgress: GettingStartedProgress
    gettingStartedWorkflowPreviews: GettingStartedWorkflowPreview[]
    githubClaimAuthorizationUrl: Scalars['String']
    inboxAttention: InboxAttention
    isApplicationStopped: Scalars['Boolean']
    lineChartData: LineChartData
    mcpServer?: McpServer
    mcpServers: McpServer[]
    messageSuppressions: MessageSuppressionList
    metadataSharing: MetadataSharingDTO
    metadataTranslations: MetadataTranslation[]
    minimalMetadata: MinimalMetadata
    mostlyEmptyFieldMetadataIds: Scalars['UUID'][]
    myApplicationPreferences: ApplicationPreferences[]
    myCalendarChannels: CalendarChannel[]
    myConnectedAccounts: ConnectedAccountPublicDTO[]
    myMessageChannels: MessageChannel[]
    myMessageFolders: MessageFolder[]
    myUserApplicationVariables: WorkspaceMemberApplicationVariables[]
    navigationMenuItem?: NavigationMenuItem
    navigationMenuItems: NavigationMenuItem[]
    oAuthClientInstallRequestStatus: OAuthClientInstallRequestStatus
    object: Object
    objectRecordCounts: ObjectRecordCount[]
    objects: ObjectConnection
    onlineWorkspaceMemberIds: Scalars['UUID'][]
    pendingOAuthClientInstallRequests: OAuthClientInstallRequest[]
    pieChartData: PieChartData
    previewMessageCampaignAudience: CampaignAudiencePreviewDTO
    previewMessageCampaignSend: PreviewMessageCampaignSendOutputDTO
    publicMarketplaceAppDetail: MarketplaceAppDetail
    publicMarketplaceApps: MarketplaceApp[]
    recordPermissions: RecordPermissionsResult[]
    recordSharing: RecordSharingDTO
    relatedRecordPaths: RelatedRecordPath[]
    rolesBypassingChannelVisibility: RolesBypassingChannelVisibility
    sharedItems: SharedItemDTO[]
    skill?: Skill
    skills: Skill[]
    suspendedUserWorkspaces: UserWorkspace[]
    timelineActivityTypes: TimelineActivityType[]
    /** The triggers of one logic function, agent or workflow: pass exactly one id */
    triggers: Trigger[]
    /** The triggers an event starts, among those whose target the caller may read */
    triggersOfEvent: Trigger[]
    twoFactorAuthenticationBackupCodeStatus: TwoFactorAuthenticationBackupCodeStatus
    twoFactorAuthenticationRecoveryStatus: TwoFactorAuthenticationRecoveryStatus
    unsubscribeTopics: UnsubscribeTopic[]
    usageLimits: UsageLimit[]
    usageQuotaDefinitions: UsageQuotaDefinitions
    usageQuotaScopeConsumption?: UsageQuotaScopeConsumption
    usageQuotasWithConsumption: UsageQuotaWithConsumption[]
    validatePasswordResetToken: ValidatePasswordResetToken
    validationRules: ValidationRule[]
    validationRulesReadingField: ValidationRule[]
    webhook?: Webhook
    webhooks: Webhook[]
    workspaceApplicationAuthorizations: ApplicationAuthorization[]
    workspaceApplicationConnectedMemberCounts: ApplicationConnectedMemberCount[]
    __typename: 'Query'
}

export interface RatioAggregateConfig {
    fieldMetadataId: Scalars['UUID']
    optionValue: Scalars['String']
    __typename: 'RatioAggregateConfig'
}

export interface RecordExport {
    downloadPath?: Scalars['String']
    errorMessage?: Scalars['String']
    filename: Scalars['String']
    id: Scalars['UUID']
    progress: Scalars['Int']
    __typename: 'RecordExport'
}

export interface RecordIdentifier {
    id: Scalars['UUID']
    imageIdentifier?: Scalars['String']
    labelIdentifier: Scalars['String']
    __typename: 'RecordIdentifier'
}

export interface RecordPermissionsDTO {
    canDelete: Scalars['Boolean']
    canRead: Scalars['Boolean']
    canSoftDelete: Scalars['Boolean']
    canUpdate: Scalars['Boolean']
    __typename: 'RecordPermissionsDTO'
}

export interface RecordPermissionsResult {
    objectMetadataId: Scalars['UUID']
    permissions: RecordPermissionsDTO
    recordId: Scalars['UUID']
    __typename: 'RecordPermissionsResult'
}

export type RecordShareAccessLevel = 'FULL' | 'NONE' | 'READ' | 'READ_WRITE'

export type RecordSharePrincipalType = 'EVERYONE' | 'ROLE' | 'WORKSPACE_MEMBER'

export type RecordShareRowCause = 'APPLICATION' | 'MANUAL' | 'OWNER' | 'RULE'

export interface RecordSharingDTO {
    canManageSharing: Scalars['Boolean']
    hasManagedGeneralAccess: Scalars['Boolean']
    isPrivate: Scalars['Boolean']
    isShareable: Scalars['Boolean']
    permissions: RecordPermissionsDTO
    roles: RecordSharingRoleDTO[]
    shares: RecordSharingGrantDTO[]
    __typename: 'RecordSharingDTO'
}

export interface RecordSharingGrantDTO {
    accessLevel: RecordShareAccessLevel
    id: Scalars['ID']
    principalId: Scalars['UUID']
    principalRoleId?: Scalars['UUID']
    principalType: RecordSharePrincipalType
    rowCause: RecordShareRowCause
    __typename: 'RecordSharingGrantDTO'
}

export interface RecordSharingRoleDTO {
    canRead?: Scalars['Boolean']
    canUpdate?: Scalars['Boolean']
    id: Scalars['UUID']
    label: Scalars['String']
    __typename: 'RecordSharingRoleDTO'
}

export interface RecordTableConfiguration {
    configurationType: WidgetConfigurationType
    isUIEditable?: Scalars['Boolean']
    recordLimit?: Scalars['Int']
    viewId?: Scalars['String']
    __typename: 'RecordTableConfiguration'
}

export interface RelatedRecordPath {
    firstFieldMetadataId: Scalars['UUID']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    isInherent: Scalars['Boolean']
    objectMetadataId: Scalars['UUID']
    secondFieldMetadataId?: Scalars['UUID']
    thirdFieldMetadataId?: Scalars['UUID']
    __typename: 'RelatedRecordPath'
}

export interface Relation {
    sourceFieldMetadata: Field
    sourceObjectMetadata: Object
    targetFieldMetadata: Field
    targetObjectMetadata: Object
    type: RelationType
    __typename: 'Relation'
}


/** Relation type */
export type RelationType = 'MANY_TO_ONE' | 'ONE_TO_MANY'

export interface ResendEmailVerificationToken {
    success: Scalars['Boolean']
    __typename: 'ResendEmailVerificationToken'
}

export interface RichTextBody {
    /** @deprecated Use markdown or tiptap instead. This value is cleared whenever the field is written in another format. */
    blocknote?: Scalars['String']
    markdown?: Scalars['String']
    tiptap?: Scalars['String']
    __typename: 'RichTextBody'
}

export interface Role {
    agents: Agent[]
    apiKeys: ApiKeyForRole[]
    applicationId: Scalars['UUID']
    areRecordPermissionsEditable: Scalars['Boolean']
    /** @deprecated Use canAccessAllInboxChannels instead. */
    canAccessAllAgentChatChannels: Scalars['Boolean']
    /** Applies to applications without their own role application entry: the role can use them with all their permissions */
    canAccessAllApplications: Scalars['Boolean']
    canAccessAllInboxChannels: Scalars['Boolean']
    canAccessAllTools: Scalars['Boolean']
    canBeAssignedToAgents: Scalars['Boolean']
    canBeAssignedToApiKeys: Scalars['Boolean']
    canBeAssignedToUsers: Scalars['Boolean']
    canDestroyAllObjectRecords: Scalars['Boolean']
    canReadAllObjectRecords: Scalars['Boolean']
    canSoftDeleteAllObjectRecords: Scalars['Boolean']
    canUpdateAllObjectRecords: Scalars['Boolean']
    canUpdateAllSettings: Scalars['Boolean']
    description?: Scalars['String']
    fieldPermissions?: FieldPermission[]
    icon?: Scalars['String']
    id: Scalars['UUID']
    isEditable: Scalars['Boolean']
    label: Scalars['String']
    /** The whole role, as saveRole takes it */
    manifest: Scalars['RoleManifest']
    objectPermissions?: ObjectPermission[]
    permissionFlags?: RolePermissionFlag[]
    roleApplications: RoleApplication[]
    rowLevelPermissionFieldPermissions?: FieldPermission[]
    rowLevelPermissionPredicateGroups?: RowLevelPermissionPredicateGroup[]
    rowLevelPermissionPredicates?: RowLevelPermissionPredicate[]
    rowLevelPermissionRules?: RowLevelPermissionRule[]
    universalIdentifier?: Scalars['UUID']
    workspaceMembers: WorkspaceMember[]
    __typename: 'Role'
}

export interface RoleApplication {
    authorizedApplicationId: Scalars['UUID']
    authorizedApplicationUniversalIdentifier: Scalars['UUID']
    canAccessAllPermissionFlags: Scalars['Boolean']
    canAccessApplication: Scalars['Boolean']
    id: Scalars['UUID']
    roleId: Scalars['UUID']
    __typename: 'RoleApplication'
}

export interface RolePermissionFlag {
    /** @deprecated Use permissionFlagUniversalIdentifier */
    flag: Scalars['String']
    id: Scalars['UUID']
    permissionFlagUniversalIdentifier: Scalars['UUID']
    roleId: Scalars['UUID']
    __typename: 'RolePermissionFlag'
}

export interface RolesBypassingChannelVisibility {
    calendarEvents: ChannelVisibilityBypassingRoles
    messages: ChannelVisibilityBypassingRoles
    __typename: 'RolesBypassingChannelVisibility'
}

export interface RotateClientSecret {
    clientSecret: Scalars['String']
    __typename: 'RotateClientSecret'
}

export interface RowLevelPermissionPredicate {
    fieldMetadataId: Scalars['String']
    id: Scalars['String']
    objectMetadataId: Scalars['String']
    operand: RowLevelPermissionPredicateOperand
    positionInRowLevelPermissionPredicateGroup?: Scalars['Float']
    relationFieldMetadataId?: Scalars['String']
    roleId: Scalars['String']
    rowLevelPermissionPredicateGroupId?: Scalars['String']
    rowLevelPermissionRuleId?: Scalars['String']
    subFieldName?: Scalars['String']
    universalIdentifier: Scalars['String']
    value?: Scalars['JSON']
    workspaceMemberFieldMetadataId?: Scalars['String']
    workspaceMemberRelationFieldMetadataId?: Scalars['String']
    workspaceMemberRelationFilterFieldMetadataId?: Scalars['String']
    workspaceMemberRelationFilterValues?: Scalars['String'][]
    workspaceMemberSubFieldName?: Scalars['String']
    __typename: 'RowLevelPermissionPredicate'
}

export interface RowLevelPermissionPredicateGroup {
    canDestroyRecords: Scalars['Boolean']
    canReadRecords: Scalars['Boolean']
    canSoftDeleteRecords: Scalars['Boolean']
    canUpdateRecords: Scalars['Boolean']
    id: Scalars['String']
    logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator
    objectMetadataId: Scalars['String']
    parentRowLevelPermissionPredicateGroupId?: Scalars['String']
    positionInRowLevelPermissionPredicateGroup?: Scalars['Float']
    roleId: Scalars['String']
    rowLevelPermissionRuleId?: Scalars['String']
    universalIdentifier: Scalars['String']
    __typename: 'RowLevelPermissionPredicateGroup'
}

export type RowLevelPermissionPredicateGroupLogicalOperator = 'AND' | 'OR'

export type RowLevelPermissionPredicateOperand = 'CONTAINS' | 'DOES_NOT_CONTAIN' | 'GREATER_THAN_OR_EQUAL' | 'IS' | 'IS_AFTER' | 'IS_BEFORE' | 'IS_BETWEEN' | 'IS_EMPTY' | 'IS_IN_FUTURE' | 'IS_IN_PAST' | 'IS_NOT' | 'IS_NOT_EMPTY' | 'IS_NOT_NULL' | 'IS_RELATIVE' | 'IS_TODAY' | 'LESS_THAN_OR_EQUAL' | 'VECTOR_SEARCH'

export interface RowLevelPermissionRule {
    canCreateRecords: Scalars['Boolean']
    canDestroyRecords: Scalars['Boolean']
    canReadRecords: Scalars['Boolean']
    canSoftDeleteRecords: Scalars['Boolean']
    canUpdateRecords: Scalars['Boolean']
    id: Scalars['UUID']
    objectMetadataId: Scalars['UUID']
    universalIdentifier: Scalars['String']
    __typename: 'RowLevelPermissionRule'
}

export interface RowLevelRecordsPermissions {
    canCreateRecords: Scalars['Boolean']
    canDestroyRecords: Scalars['Boolean']
    canReadRecords: Scalars['Boolean']
    canSoftDeleteRecords: Scalars['Boolean']
    canUpdateRecords: Scalars['Boolean']
    predicateGroups: RowLevelPermissionPredicateGroup[]
    predicates: RowLevelPermissionPredicate[]
    ruleId: Scalars['UUID']
    uneditableFields: Scalars['UUID'][]
    unreadableFields: Scalars['UUID'][]
    __typename: 'RowLevelRecordsPermissions'
}

export type RunAgentMessageRole = 'assistant' | 'user'

export interface RunAgentResult {
    error?: Scalars['String']
    result?: Scalars['JSON']
    runId: Scalars['UUID']
    status: Scalars['String']
    success: Scalars['Boolean']
    threadId: Scalars['UUID']
    __typename: 'RunAgentResult'
}

export interface SSOConnection {
    id: Scalars['UUID']
    issuer: Scalars['String']
    name: Scalars['String']
    status: SSOIdentityProviderStatus
    type: IdentityProviderType
    __typename: 'SSOConnection'
}

export interface SSOIdentityProvider {
    id: Scalars['UUID']
    issuer: Scalars['String']
    name: Scalars['String']
    status: SSOIdentityProviderStatus
    type: IdentityProviderType
    __typename: 'SSOIdentityProvider'
}

export type SSOIdentityProviderStatus = 'Active' | 'Error' | 'Inactive'

export interface SdkClientChecksums {
    core?: Scalars['String']
    metadata: Scalars['String']
    __typename: 'SdkClientChecksums'
}

export interface SearchField {
    createdAt: Scalars['DateTime']
    fieldMetadataId: Scalars['UUID']
    id: Scalars['UUID']
    position: Scalars['Float']
    tsVectorFieldMetadataId: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    __typename: 'SearchField'
}

export interface SendAppChannelMessageOutput {
    messageId: Scalars['UUID']
    messageThreadId: Scalars['UUID']
    __typename: 'SendAppChannelMessageOutput'
}

export interface SendChatMessageResult {
    mentionedParticipantWorkspaceMemberIds?: Scalars['UUID'][]
    messageId?: Scalars['String']
    queued: Scalars['Boolean']
    recipientParticipantWorkspaceMemberIds?: Scalars['UUID'][]
    streamId?: Scalars['String']
    __typename: 'SendChatMessageResult'
}

export interface SendEmailOutput {
    error?: Scalars['String']
    messageThreadId?: Scalars['String']
    success: Scalars['Boolean']
    __typename: 'SendEmailOutput'
}

export interface SendEmailViaDomainOutput {
    messageId: Scalars['String']
    __typename: 'SendEmailViaDomainOutput'
}

export interface SendInboxMessageResult {
    threadId: Scalars['UUID']
    __typename: 'SendInboxMessageResult'
}

export interface SendInvitations {
    errors: Scalars['String'][]
    result: WorkspaceInvitation[]
    /** Boolean that confirms query was dispatched */
    success: Scalars['Boolean']
    __typename: 'SendInvitations'
}

export interface SendMessageCampaignOutputDTO {
    audience: CampaignAudiencePreviewDTO
    campaignId: Scalars['String']
    queuedCount: Scalars['Int']
    __typename: 'SendMessageCampaignOutputDTO'
}

export interface Sentry {
    dsn?: Scalars['String']
    environment?: Scalars['String']
    release?: Scalars['String']
    tracesSampleRate?: Scalars['Float']
    __typename: 'Sentry'
}

export type SettingsFormAiFormType = 'FIELD' | 'INDEX' | 'OBJECT' | 'ROLE' | 'SKILL' | 'VALIDATION_RULE' | 'WEBHOOK'

export interface SettingsFormAiResult {
    error?: Scalars['String']
    formUpdate: Scalars['JSON']
    object?: Scalars['JSON']
    runId: Scalars['UUID']
    success: Scalars['Boolean']
    text?: Scalars['String']
    usage: AiRunUsage
    __typename: 'SettingsFormAiResult'
}

export interface SettingsMenuItem {
    applicationId: Scalars['UUID']
    createdAt: Scalars['DateTime']
    frontComponentId: Scalars['UUID']
    icon?: Scalars['String']
    id: Scalars['UUID']
    position: Scalars['Float']
    scope: SettingsMenuItemScope
    slug?: Scalars['String']
    title: Scalars['String']
    universalIdentifier: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    __typename: 'SettingsMenuItem'
}

export type SettingsMenuItemScope = 'USER' | 'WORKSPACE'

export interface SetupSso {
    id: Scalars['UUID']
    issuer: Scalars['String']
    name: Scalars['String']
    status: SSOIdentityProviderStatus
    type: IdentityProviderType
    __typename: 'SetupSso'
}

export type ShareableMetadataName = 'AGENT' | 'PAGE_LAYOUT' | 'VIEW' | 'WORKFLOW'

export interface SharedItemDTO {
    accessLevel: MetadataShareAccessLevel
    id: Scalars['ID']
    label?: Scalars['String']
    metadataId: Scalars['UUID']
    metadataName: ShareableMetadataName
    ownerWorkspaceMemberId?: Scalars['UUID']
    principalId: Scalars['UUID']
    principalType: RecordSharePrincipalType
    __typename: 'SharedItemDTO'
}

export interface SignUp {
    isEmailVerified: Scalars['Boolean']
    loginToken: AuthToken
    workspace: WorkspaceUrlsAndId
    __typename: 'SignUp'
}

export interface Skill {
    applicationId?: Scalars['UUID']
    content: Scalars['String']
    createdAt: Scalars['DateTime']
    description?: Scalars['String']
    icon?: Scalars['String']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    /** @deprecated Derived from applicationId and removed in 2.54: compare applicationId with the workspace custom application instead. */
    isCustom: Scalars['Boolean']
    isSystem: Scalars['Boolean']
    label: Scalars['String']
    name: Scalars['String']
    updatedAt: Scalars['DateTime']
    __typename: 'Skill'
}

export interface StandaloneRichTextConfiguration {
    body: RichTextBody
    configurationType: WidgetConfigurationType
    __typename: 'StandaloneRichTextConfiguration'
}

export interface StartWorkspaceSetupChatResult {
    outcome: WorkspaceSetupChatOutcome
    thread?: AgentChatThread
    __typename: 'StartWorkspaceSetupChatResult'
}

export interface StopImpersonation {
    canRestoreImpersonatorSession: Scalars['Boolean']
    __typename: 'StopImpersonation'
}

export interface SubdomainAvailabilityDTO {
    available: Scalars['Boolean']
    isValid: Scalars['Boolean']
    suggestedSubdomain: Scalars['String']
    suggestedSubdomains: Scalars['String'][]
    __typename: 'SubdomainAvailabilityDTO'
}

export interface Subscription {
    eventLogsLive?: EventLogRecord[]
    exportQueryResults: RecordExport
    logicFunctionLogs: LogicFunctionLogs
    onAgentChatEvent: AgentChatEvent
    onEventSubscription?: EventSubscription
    __typename: 'Subscription'
}

export type SubscriptionInterval = 'Month' | 'Year'

export type SubscriptionStatus = 'Active' | 'Canceled' | 'Incomplete' | 'IncompleteExpired' | 'PastDue' | 'Paused' | 'Trialing' | 'Unpaid'

export interface Support {
    supportDriver: SupportDriver
    supportFrontChatId?: Scalars['String']
    __typename: 'Support'
}

export type SupportDriver = 'FRONT' | 'NONE'

export type TabPresenceStatus = 'FOCUSED' | 'OPEN'

export interface TasksConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'TasksConfiguration'
}

export interface TimelineActivityType {
    /** @deprecated Use emit.on */
    action?: Scalars['String']
    applicationId?: Scalars['UUID']
    createdAt: Scalars['DateTime']
    emit?: TimelineActivityTypeEmit
    frontComponentUniversalIdentifier?: Scalars['UUID']
    icon?: Scalars['String']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    label: Scalars['String']
    name: Scalars['String']
    /** @deprecated Use emit.objectUniversalIdentifier */
    objectUniversalIdentifier?: Scalars['UUID']
    replacesTimelineActivityTypeUniversalIdentifier?: Scalars['UUID']
    universalIdentifier: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    __typename: 'TimelineActivityType'
}

export interface TimelineActivityTypeEmit {
    objectUniversalIdentifier?: Scalars['UUID']
    on: Scalars['String']
    through?: TimelineActivityTypeEmitThrough
    __typename: 'TimelineActivityTypeEmit'
}

export interface TimelineActivityTypeEmitThrough {
    happensAtFieldUniversalIdentifier?: Scalars['UUID']
    relationFieldUniversalIdentifier: Scalars['UUID']
    triggerFieldUniversalIdentifiers?: Scalars['UUID'][]
    __typename: 'TimelineActivityTypeEmitThrough'
}

export interface TimelineConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'TimelineConfiguration'
}

export interface ToolIndexEntry {
    category: Scalars['String']
    description: Scalars['String']
    frontComponentId?: Scalars['String']
    icon?: Scalars['String']
    /** @deprecated Use getToolInputSchema instead. */
    inputSchema?: Scalars['JSON']
    label: Scalars['String']
    name: Scalars['String']
    objectName?: Scalars['String']
    operation?: Scalars['String']
    /** @deprecated No longer set: a tool call renders with its frontComponentId, if any. */
    widgetName?: Scalars['String']
    __typename: 'ToolIndexEntry'
}

export interface TransientToken {
    transientToken: AuthToken
    __typename: 'TransientToken'
}

export interface Trigger {
    agentId?: Scalars['UUID']
    applicationId: Scalars['UUID']
    createdAt: Scalars['DateTime']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    logicFunctionId?: Scalars['UUID']
    settings: TriggerSettings
    targetName?: Scalars['String']
    /** How the target runs: instructions and conversation for an agent, null otherwise */
    targetSettings?: Scalars['JSON']
    type: TriggerType
    universalIdentifier: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    workflowId?: Scalars['UUID']
    __typename: 'Trigger'
}

export interface TriggerAddPeopleToMessageListJobResult {
    jobId: Scalars['String']
    __typename: 'TriggerAddPeopleToMessageListJobResult'
}

export interface TriggerAppEventSettings {
    condition?: Scalars['String']
    connectedAccountId?: Scalars['UUID']
    eventUniversalIdentifier: Scalars['UUID']
    __typename: 'TriggerAppEventSettings'
}

export interface TriggerCronSettings {
    pattern: Scalars['String']
    spreadMs?: Scalars['Float']
    __typename: 'TriggerCronSettings'
}

export interface TriggerDatabaseEventSettings {
    /** Null for a trigger that listens to every action */
    action?: Scalars['String']
    batchMode?: Scalars['Boolean']
    condition?: Scalars['String']
    /** Null for a trigger that listens to every object */
    objectMetadataId?: Scalars['UUID']
    watchedFieldMetadataIds?: Scalars['UUID'][]
    __typename: 'TriggerDatabaseEventSettings'
}

export interface TriggerInstallApplicationJobResult {
    jobId: Scalars['String']
    __typename: 'TriggerInstallApplicationJobResult'
}

export interface TriggerInstallApplicationResult {
    jobId: Scalars['String']
    __typename: 'TriggerInstallApplicationResult'
}

export interface TriggerRouteSettings {
    forwardedRequestHeaders?: Scalars['String'][]
    httpMethods: Scalars['String'][]
    isAuthRequired: Scalars['Boolean']
    /** Null for a workflow, which is called at its own address */
    path?: Scalars['String']
    __typename: 'TriggerRouteSettings'
}

export type TriggerSettings = (TriggerAppEventSettings | TriggerCronSettings | TriggerDatabaseEventSettings | TriggerRouteSettings) & { __isUnion?: true }

export type TriggerType = 'APP_EVENT' | 'CRON' | 'DATABASE_EVENT' | 'ROUTE'

export interface TriggerUninstallApplicationJobResult {
    jobId: Scalars['String']
    __typename: 'TriggerUninstallApplicationJobResult'
}

export interface TriggerUninstallApplicationResult {
    jobId: Scalars['String']
    __typename: 'TriggerUninstallApplicationResult'
}

export interface TriggerUpgradeApplicationResult {
    jobId: Scalars['String']
    __typename: 'TriggerUpgradeApplicationResult'
}

export interface TwoFactorAuthenticationBackupCodeStatus {
    remainingBackupCodeCount: Scalars['Int']
    __typename: 'TwoFactorAuthenticationBackupCodeStatus'
}

export interface TwoFactorAuthenticationBackupCodes {
    backupCodes: Scalars['String'][]
    __typename: 'TwoFactorAuthenticationBackupCodes'
}

export interface TwoFactorAuthenticationMethodSummary {
    status: Scalars['String']
    strategy: Scalars['String']
    twoFactorAuthenticationMethodId: Scalars['UUID']
    __typename: 'TwoFactorAuthenticationMethodSummary'
}

export interface TwoFactorAuthenticationRecoveryCode {
    expiresAt: Scalars['DateTime']
    recoveryCode: Scalars['String']
    __typename: 'TwoFactorAuthenticationRecoveryCode'
}

export interface TwoFactorAuthenticationRecoveryCodeRedemption {
    isTwoFactorAuthenticationReset: Scalars['Boolean']
    provisioningUri?: Scalars['String']
    tokens?: AuthTokenPair
    __typename: 'TwoFactorAuthenticationRecoveryCodeRedemption'
}

export interface TwoFactorAuthenticationRecoveryStatus {
    hasVerifiedTwoFactorAuthenticationMethod: Scalars['Boolean']
    isAwaitingRecoveryEnrollment: Scalars['Boolean']
    pendingRecoveryCodeExpiresAt?: Scalars['DateTime']
    __typename: 'TwoFactorAuthenticationRecoveryStatus'
}

export type UnsubscribeHostnameStatus = 'ACTIVE' | 'FAILED' | 'PENDING'

export interface UnsubscribeTopic {
    createdAt: Scalars['DateTime']
    description?: Scalars['String']
    id: Scalars['UUID']
    name?: Scalars['String']
    updatedAt: Scalars['DateTime']
    visibility: UnsubscribeTopicVisibility
    __typename: 'UnsubscribeTopic'
}

export type UnsubscribeTopicVisibility = 'PRIVATE' | 'PUBLIC'

export interface UpsertRowLevelPermissionRulesResult {
    predicateGroups: RowLevelPermissionPredicateGroup[]
    predicates: RowLevelPermissionPredicate[]
    rules: RowLevelPermissionRule[]
    __typename: 'UpsertRowLevelPermissionRulesResult'
}

export interface UsageAnalytics {
    periodEnd: Scalars['DateTime']
    periodStart: Scalars['DateTime']
    timeSeries: UsageTimeSeries[]
    usageByApplication: UsageBreakdownItem[]
    usageByModel: UsageBreakdownItem[]
    usageByOperationType: UsageBreakdownItem[]
    usageByUser: UsageBreakdownItem[]
    userDailyUsage?: UsageUserDaily
    __typename: 'UsageAnalytics'
}

export interface UsageBreakdownItem {
    creditsUsed: Scalars['Float']
    key: Scalars['String']
    label?: Scalars['String']
    userCreditsUsed: Scalars['Float']
    workspaceCreditsUsed: Scalars['Float']
    __typename: 'UsageBreakdownItem'
}

export interface UsageLimit {
    burstValue?: Scalars['BigInt']
    createdAt: Scalars['DateTime']
    id: Scalars['UUID']
    limitKind: Scalars['String']
    limitValue: Scalars['BigInt']
    operationType: UsageOperationType
    periodCount: Scalars['Int']
    periodUnit: Scalars['String']
    resourceType: UsageResourceType
    spenderId?: Scalars['String']
    spenderType: Scalars['String']
    unit: UsageUnit
    updatedAt: Scalars['DateTime']
    __typename: 'UsageLimit'
}

export interface UsageLimitOperationDefinition {
    allowedUnits: UsageUnit[]
    operationType: UsageOperationType
    __typename: 'UsageLimitOperationDefinition'
}

export type UsageOperationType = 'AI_CHAT_TOKEN' | 'AI_WORKFLOW_TOKEN' | 'AI_WORKFLOW_WEB_SEARCH' | 'ALL' | 'API_REQUEST' | 'APP_OPERATION' | 'CALL_RECORDING' | 'CODE_EXECUTION' | 'EMAIL_SEND' | 'MESSAGE_CAMPAIGN_SEND' | 'MESSAGE_CAMPAIGN_TEST_SEND' | 'RECORD_WRITE' | 'STORAGE_FILE' | 'SUBSCRIPTION' | 'WEBHOOK_CALL' | 'WEB_SEARCH' | 'WORKFLOW_EXECUTION'

export interface UsageQuotaDefinition {
    allowedOperations: UsageLimitOperationDefinition[]
    allowedSpenderTypes: Scalars['String'][]
    limitKind: Scalars['String']
    operatorOnlyScopes: UsageQuotaOperatorOnlyScope[]
    resourceType: UsageResourceType
    __typename: 'UsageQuotaDefinition'
}

export interface UsageQuotaDefinitions {
    definitions: UsageQuotaDefinition[]
    hasAllowancePeriod: Scalars['Boolean']
    isIntraWorkspaceLimitEntitled: Scalars['Boolean']
    __typename: 'UsageQuotaDefinitions'
}

export interface UsageQuotaOperatorOnlyScope {
    operationType: UsageOperationType
    periodUnit: Scalars['String']
    spenderType: Scalars['String']
    unit: UsageUnit
    __typename: 'UsageQuotaOperatorOnlyScope'
}

export interface UsageQuotaScopeConsumption {
    consumedValue?: Scalars['BigInt']
    periodEnd: Scalars['DateTime']
    periodStart: Scalars['DateTime']
    __typename: 'UsageQuotaScopeConsumption'
}

export interface UsageQuotaWithConsumption {
    consumedValue?: Scalars['BigInt']
    id: Scalars['UUID']
    isEnforced: Scalars['Boolean']
    limitValue: Scalars['BigInt']
    operationType: UsageOperationType
    periodEnd?: Scalars['DateTime']
    periodStart?: Scalars['DateTime']
    periodUnit: Scalars['String']
    remainingValue?: Scalars['BigInt']
    resourceType: UsageResourceType
    spenderId?: Scalars['String']
    spenderLabel?: Scalars['String']
    spenderType: Scalars['String']
    unit: UsageUnit
    __typename: 'UsageQuotaWithConsumption'
}

export type UsageResourceType = 'AI' | 'ALL' | 'API' | 'APP' | 'EMAIL' | 'LOGIC_FUNCTION' | 'RECORD' | 'STORAGE' | 'WEBHOOK' | 'WORKFLOW'

export interface UsageTimeSeries {
    creditsUsed: Scalars['Float']
    date: Scalars['String']
    workspaceCreditsUsed: Scalars['Float']
    __typename: 'UsageTimeSeries'
}

export type UsageUnit = 'BYTE' | 'COMPLEXITY' | 'CREDIT' | 'FILE' | 'INVOCATION' | 'MILLISECOND' | 'MINUTE' | 'RECORD' | 'REQUEST' | 'SEAT' | 'TOKEN' | 'USER_CREDIT'

export interface UsageUserDaily {
    dailyUsage: UsageTimeSeries[]
    userWorkspaceId: Scalars['String']
    __typename: 'UsageUserDaily'
}

export interface User {
    availableWorkspaces: AvailableWorkspaces
    canAccessFullAdminPanel: Scalars['Boolean']
    canDeleteUser: Scalars['Boolean']
    canImpersonate: Scalars['Boolean']
    createdAt: Scalars['DateTime']
    currentUserWorkspace?: UserWorkspace
    currentWorkspace?: Workspace
    deletedAt?: Scalars['DateTime']
    deletedWorkspaceMembers?: DeletedWorkspaceMember[]
    disabled?: Scalars['Boolean']
    email: Scalars['String']
    firstName: Scalars['String']
    hasPassword: Scalars['Boolean']
    id: Scalars['UUID']
    isEmailVerified: Scalars['Boolean']
    isWorkspaceCreator?: Scalars['Boolean']
    lastName: Scalars['String']
    locale: Scalars['String']
    onboardingStatus?: OnboardingStatus
    previousOnboardingStatus?: OnboardingStatus
    supportUserHash?: Scalars['String']
    updatedAt: Scalars['DateTime']
    userVars?: Scalars['JSONObject']
    userWorkspaces: UserWorkspace[]
    workspaceMember?: WorkspaceMember
    workspaceMembers?: WorkspaceMember[]
    workspaces: UserWorkspace[]
    __typename: 'User'
}

export interface UserApplicationVariableValue {
    description: Scalars['String']
    isDeprecated: Scalars['Boolean']
    isRequired: Scalars['Boolean']
    isSecret: Scalars['Boolean']
    key: Scalars['String']
    label: Scalars['String']
    options?: Scalars['JSON']
    type: Scalars['String']
    value: Scalars['String']
    __typename: 'UserApplicationVariableValue'
}

export type UserCreditsFallback = 'STOP' | 'WORKSPACE_CREDITS'

export interface UserSession {
    authProvider: Scalars['String']
    city?: Scalars['String']
    country?: Scalars['String']
    createdAt: Scalars['DateTime']
    expiresAt: Scalars['DateTime']
    id: Scalars['UUID']
    ipAddress?: Scalars['String']
    isCurrent: Scalars['Boolean']
    isImpersonating: Scalars['Boolean']
    lastActiveAt: Scalars['DateTime']
    region?: Scalars['String']
    userAgent?: Scalars['String']
    workspaceId?: Scalars['UUID']
    __typename: 'UserSession'
}

export interface UserWorkspace {
    createdAt: Scalars['DateTime']
    deletedAt?: Scalars['DateTime']
    id: Scalars['UUID']
    inboxAttentionPreferences: InboxAttentionPreferences
    /** @deprecated Use inboxAttentionPreferences instead. */
    inboxNotificationLevel?: Scalars['String']
    isImpersonating?: Scalars['Boolean']
    isInboxNotificationPreviewEnabled?: Scalars['Boolean']
    locale: Scalars['String']
    objectRecordsPermissions?: ObjectRecordsPermissions[]
    permissionFlags?: PermissionFlagType[]
    suspendedAt?: Scalars['DateTime']
    twoFactorAuthenticationMethodSummary?: TwoFactorAuthenticationMethodSummary[]
    updatedAt: Scalars['DateTime']
    user: User
    userId: Scalars['UUID']
    __typename: 'UserWorkspace'
}

export interface ValidatePasswordResetToken {
    email: Scalars['String']
    hasPassword: Scalars['Boolean']
    id: Scalars['UUID']
    __typename: 'ValidatePasswordResetToken'
}

export interface ValidationRule {
    description?: Scalars['String']
    errorFieldMetadataId?: Scalars['UUID']
    expression: Scalars['String']
    icon?: Scalars['String']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    message: Scalars['String']
    name: Scalars['String']
    objectMetadataId: Scalars['UUID']
    __typename: 'ValidationRule'
}

export interface VerificationRecord {
    key: Scalars['String']
    priority?: Scalars['Float']
    status?: Scalars['String']
    type: Scalars['String']
    value: Scalars['String']
    __typename: 'VerificationRecord'
}

export interface VerifyEmailAndGetLoginToken {
    loginToken: AuthToken
    workspaceUrls: WorkspaceUrls
    __typename: 'VerifyEmailAndGetLoginToken'
}

export interface VerifyTwoFactorAuthenticationMethod {
    backupCodes?: Scalars['String'][]
    success: Scalars['Boolean']
    __typename: 'VerifyTwoFactorAuthenticationMethod'
}

export interface VersionDistributionEntry {
    count: Scalars['Int']
    version: Scalars['String']
    __typename: 'VersionDistributionEntry'
}

export interface View {
    anyFieldFilterValue?: Scalars['String']
    applicationId: Scalars['UUID']
    calendarEndFieldMetadataId?: Scalars['UUID']
    calendarFieldMetadataId?: Scalars['UUID']
    calendarLayout?: ViewCalendarLayout
    callerPermissions: ViewCallerPermissions
    createdAt: Scalars['DateTime']
    createdByUserWorkspaceId?: Scalars['UUID']
    groupLoadLimit?: Scalars['Int']
    icon: Scalars['String']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    isCompact: Scalars['Boolean']
    /** @deprecated Derived from applicationId and removed in 2.54: compare applicationId with the workspace custom application instead. */
    isCustom: Scalars['Boolean']
    isPrivate: Scalars['Boolean']
    isSystemSideEffect: Scalars['Boolean']
    kanbanAggregateOperation?: AggregateOperations
    kanbanAggregateOperationFieldMetadataId?: Scalars['UUID']
    kanbanColumnWidth?: Scalars['Int']
    key?: ViewKey
    listPinnedFieldMetadataId?: Scalars['UUID']
    mainGroupByFieldMetadataId?: Scalars['UUID']
    name: Scalars['String']
    objectMetadataId: Scalars['UUID']
    /** @deprecated Superseded by objectMetadata.openRecordIn and the workspace member preference; kept one release for API compatibility, no longer read by the frontend. */
    openRecordIn: ViewOpenRecordIn
    position: Scalars['Float']
    presetFilter?: ViewPresetFilter
    shouldDisplayGroupsAsTabs?: Scalars['Boolean']
    shouldHideEmptyGroups: Scalars['Boolean']
    type: ViewType
    universalIdentifier: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    viewFieldGroups: ViewFieldGroup[]
    viewFields: ViewField[]
    viewFilterGroups: ViewFilterGroup[]
    viewFilters: ViewFilter[]
    viewGroups: ViewGroup[]
    viewSorts: ViewSort[]
    workspaceId: Scalars['UUID']
    __typename: 'View'
}

export type ViewCalendarLayout = 'DAY' | 'MONTH' | 'WEEK'

export interface ViewCallerPermissions {
    canDelete: Scalars['Boolean']
    canShare: Scalars['Boolean']
    canUpdate: Scalars['Boolean']
    __typename: 'ViewCallerPermissions'
}

export interface ViewConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'ViewConfiguration'
}

export interface ViewField {
    aggregateOperation?: AggregateOperations
    applicationId: Scalars['UUID']
    conditionalAvailability?: Scalars['JSON']
    createdAt: Scalars['DateTime']
    fieldMetadataId: Scalars['UUID']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    isCanonical: Scalars['Boolean']
    /** @deprecated isOverridden is deprecated */
    isOverridden?: Scalars['Boolean']
    isSystemSideEffect: Scalars['Boolean']
    isVisible: Scalars['Boolean']
    label?: Scalars['String']
    position: Scalars['Float']
    relationScope?: ViewFieldRelationScope
    relationTargetFieldMetadataId?: Scalars['UUID']
    size: Scalars['Float']
    universalIdentifier: Scalars['UUID']
    updatedAt: Scalars['DateTime']
    viewFieldGroupId?: Scalars['UUID']
    viewId: Scalars['UUID']
    workspaceId: Scalars['UUID']
    __typename: 'ViewField'
}

export interface ViewFieldGroup {
    createdAt: Scalars['DateTime']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    isCollapsedByDefault: Scalars['Boolean']
    /** @deprecated isOverridden is deprecated */
    isOverridden: Scalars['Boolean']
    isVisible: Scalars['Boolean']
    name: Scalars['String']
    position: Scalars['Float']
    updatedAt: Scalars['DateTime']
    viewFields: ViewField[]
    viewId: Scalars['UUID']
    workspaceId: Scalars['UUID']
    __typename: 'ViewFieldGroup'
}

export interface ViewFieldRelationScope {
    aggregateOperation?: AggregateOperations
    filterGroups: ViewFieldRelationScopeFilterGroup[]
    filters: ViewFieldRelationScopeFilter[]
    limit?: Scalars['Int']
    sorts: ViewFieldRelationScopeSort[]
    __typename: 'ViewFieldRelationScope'
}

export interface ViewFieldRelationScopeFilter {
    fieldMetadataId: Scalars['UUID']
    filterGroupId?: Scalars['UUID']
    id: Scalars['UUID']
    operand: ViewFilterOperand
    relationTargetFieldMetadataId?: Scalars['UUID']
    subFieldName?: Scalars['String']
    value: Scalars['JSON']
    __typename: 'ViewFieldRelationScopeFilter'
}

export interface ViewFieldRelationScopeFilterGroup {
    id: Scalars['UUID']
    logicalOperator: ViewFilterGroupLogicalOperator
    parentFilterGroupId?: Scalars['UUID']
    __typename: 'ViewFieldRelationScopeFilterGroup'
}

export interface ViewFieldRelationScopeSort {
    direction: ViewSortDirection
    fieldMetadataId: Scalars['UUID']
    relationTargetFieldMetadataId?: Scalars['UUID']
    subFieldName?: Scalars['String']
    __typename: 'ViewFieldRelationScopeSort'
}

export interface ViewFilter {
    createdAt: Scalars['DateTime']
    fieldMetadataId: Scalars['UUID']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    operand: ViewFilterOperand
    positionInViewFilterGroup?: Scalars['Float']
    relationTargetFieldMetadataId?: Scalars['UUID']
    subFieldName?: Scalars['String']
    updatedAt: Scalars['DateTime']
    value: Scalars['JSON']
    viewFilterGroupId?: Scalars['UUID']
    viewId: Scalars['UUID']
    workspaceId: Scalars['UUID']
    __typename: 'ViewFilter'
}

export interface ViewFilterGroup {
    createdAt: Scalars['DateTime']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    logicalOperator: ViewFilterGroupLogicalOperator
    parentViewFilterGroupId?: Scalars['UUID']
    positionInViewFilterGroup?: Scalars['Float']
    updatedAt: Scalars['DateTime']
    viewId: Scalars['UUID']
    workspaceId: Scalars['UUID']
    __typename: 'ViewFilterGroup'
}

export type ViewFilterGroupLogicalOperator = 'AND' | 'NOT' | 'OR'

export type ViewFilterOperand = 'CONTAINS' | 'DOES_NOT_CONTAIN' | 'GREATER_THAN_OR_EQUAL' | 'IS' | 'IS_AFTER' | 'IS_BEFORE' | 'IS_BETWEEN' | 'IS_EMPTY' | 'IS_IN_FUTURE' | 'IS_IN_PAST' | 'IS_NOT' | 'IS_NOT_EMPTY' | 'IS_NOT_NULL' | 'IS_RELATIVE' | 'IS_TODAY' | 'LESS_THAN_OR_EQUAL' | 'VECTOR_SEARCH'

export interface ViewGroup {
    createdAt: Scalars['DateTime']
    fieldValue: Scalars['String']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    isVisible: Scalars['Boolean']
    position: Scalars['Float']
    updatedAt: Scalars['DateTime']
    viewId: Scalars['UUID']
    workspaceId: Scalars['UUID']
    __typename: 'ViewGroup'
}

export type ViewKey = 'INDEX'

export type ViewOpenRecordIn = 'RECORD_PAGE' | 'SIDE_PANEL'

export type ViewPresetFilter = 'INBOX_CHANNEL_DONE' | 'INBOX_CHANNEL_OPEN' | 'INBOX_CHANNEL_SNOOZED' | 'INBOX_DONE' | 'INBOX_MENTIONS' | 'INBOX_OPEN' | 'INBOX_SNOOZED'

export interface ViewSort {
    createdAt: Scalars['DateTime']
    direction: ViewSortDirection
    fieldMetadataId: Scalars['UUID']
    id: Scalars['UUID']
    isActive: Scalars['Boolean']
    relationTargetFieldMetadataId?: Scalars['UUID']
    subFieldName?: Scalars['String']
    updatedAt: Scalars['DateTime']
    viewId: Scalars['UUID']
    workspaceId: Scalars['UUID']
    __typename: 'ViewSort'
}

export type ViewSortDirection = 'ASC' | 'DESC'

export type ViewType = 'CALENDAR' | 'CALENDAR_WIDGET' | 'FIELDS_WIDGET' | 'KANBAN' | 'KANBAN_WIDGET' | 'LIST' | 'LIST_WIDGET' | 'TABLE' | 'TABLE_WIDGET'

export interface Webhook {
    applicationId: Scalars['UUID']
    createdAt: Scalars['DateTime']
    deletedAt?: Scalars['DateTime']
    description?: Scalars['String']
    id: Scalars['UUID']
    operations: Scalars['String'][]
    role?: Role
    secret: Scalars['String']
    targetUrl: Scalars['String']
    updatedAt: Scalars['DateTime']
    __typename: 'Webhook'
}

export type WidgetConfiguration = (AggregateChartConfiguration | BarChartConfiguration | CalendarConfiguration | CallRecordingSummaryConfiguration | CallRecordingTranscriptConfiguration | ChatConfiguration | ChatThreadsConfiguration | EmailThreadConfiguration | EmailsConfiguration | FieldConfiguration | FieldRichTextConfiguration | FieldsConfiguration | FilesConfiguration | FormFieldConfiguration | FrontComponentConfiguration | IframeConfiguration | LineChartConfiguration | MessageCampaignBodyConfiguration | MessageCampaignDetailsConfiguration | NotesConfiguration | PieChartConfiguration | RecordTableConfiguration | StandaloneRichTextConfiguration | TasksConfiguration | TimelineConfiguration | ViewConfiguration | WorkflowConfiguration | WorkflowRunConfiguration | WorkflowVersionConfiguration) & { __isUnion?: true }

export type WidgetConfigurationType = 'AGGREGATE_CHART' | 'BAR_CHART' | 'CALENDAR' | 'CALL_RECORDING_SUMMARY' | 'CALL_RECORDING_TRANSCRIPT' | 'CHAT' | 'CHAT_THREADS' | 'EMAILS' | 'EMAIL_THREAD' | 'FIELD' | 'FIELDS' | 'FIELD_RICH_TEXT' | 'FILES' | 'FORM_FIELD' | 'FRONT_COMPONENT' | 'IFRAME' | 'LINE_CHART' | 'MESSAGE_CAMPAIGN_BODY' | 'MESSAGE_CAMPAIGN_DETAILS' | 'NOTES' | 'PIE_CHART' | 'RECORD_TABLE' | 'STANDALONE_RICH_TEXT' | 'TASKS' | 'TIMELINE' | 'VIEW' | 'WORKFLOW' | 'WORKFLOW_RUN' | 'WORKFLOW_VERSION'

export type WidgetType = 'CALENDAR' | 'CALL_RECORDING_SUMMARY' | 'CALL_RECORDING_TRANSCRIPT' | 'CHAT' | 'CHAT_THREADS' | 'EMAILS' | 'EMAIL_THREAD' | 'FIELD' | 'FIELDS' | 'FIELD_RICH_TEXT' | 'FILES' | 'FORM_FIELD' | 'FRONT_COMPONENT' | 'GRAPH' | 'IFRAME' | 'MESSAGE_CAMPAIGN_BODY' | 'MESSAGE_CAMPAIGN_DETAILS' | 'NOTES' | 'RECORD_TABLE' | 'STANDALONE_RICH_TEXT' | 'TASKS' | 'TIMELINE' | 'VIEW' | 'WORKFLOW' | 'WORKFLOW_RUN' | 'WORKFLOW_VERSION'

export type WorkflowActionType = 'AI_AGENT' | 'CLASSIFY' | 'CODE' | 'CREATE_CALENDAR_EVENT' | 'CREATE_RECORD' | 'DELAY' | 'DELETE_RECORD' | 'DRAFT_EMAIL' | 'EMPTY' | 'FILTER' | 'FIND_RECORDS' | 'FORM' | 'HTTP_REQUEST' | 'IF_ELSE' | 'ITERATOR' | 'LOGIC_FUNCTION' | 'MCP_TOOL' | 'PICK_RECORD' | 'SEND_CHAT_MESSAGE' | 'SEND_EMAIL' | 'UPDATE_RECORD' | 'UPSERT_RECORD' | 'WAIT_FOR_EVENT'

export interface WorkflowConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'WorkflowConfiguration'
}

export interface WorkflowRunConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'WorkflowRunConfiguration'
}

export interface WorkflowVersionConfiguration {
    configurationType: WidgetConfigurationType
    __typename: 'WorkflowVersionConfiguration'
}

export interface Workspace {
    accentColor: Scalars['String']
    activationStatus: WorkspaceActivationStatus
    aiAdditionalInstructions?: Scalars['String']
    aiAgentModelTier: AiModelTier
    aiChatAssistantProfile: AiChatAssistantProfile
    aiChatDirectMessageAssistantMode: AiChatAssistantMode
    aiChatInboxAssistantMode: AiChatAssistantMode
    aiChatModelTier: AiModelTier
    aiDataPolicy?: AiDataPolicy
    aiEvaluationModelId?: Scalars['String']
    aiModelIdByTier: Scalars['JSON']
    allowImpersonation: Scalars['Boolean']
    allowedEmbeddingOrigins?: Scalars['String'][]
    billingCustomer?: BillingCustomer
    billingEntitlements: BillingEntitlement[]
    billingSubscriptions: BillingSubscription[]
    createdAt: Scalars['DateTime']
    currentBillingSubscription?: BillingSubscription
    customDomain?: Scalars['String']
    databaseSchema?: Scalars['String']
    defaultRole?: Role
    deletedAt?: Scalars['DateTime']
    displayName?: Scalars['String']
    editableProfileFields?: Scalars['String'][]
    eventLogRetentionDays: Scalars['Float']
    featureFlags?: FeatureFlag[]
    hasValidEnterpriseValidityToken: Scalars['Boolean']
    hasValidSignedEnterpriseKey: Scalars['Boolean']
    id: Scalars['UUID']
    iframeMediaPermissions?: IframeMediaPermission[]
    installedApplications: Application[]
    inviteHash?: Scalars['String']
    isAutoModelSelectionEnabled: Scalars['Boolean']
    isCampaignClickTrackingEnabled: Scalars['Boolean']
    isCampaignOpenTrackingEnabled: Scalars['Boolean']
    isCustomDomainEnabled: Scalars['Boolean']
    isGoogleAuthBypassEnabled: Scalars['Boolean']
    isGoogleAuthEnabled: Scalars['Boolean']
    isInternalImportEnabled: Scalars['Boolean']
    /** @deprecated Use isInternalImportEnabled */
    isInternalMessagesImportEnabled: Scalars['Boolean']
    isMicrosoftAuthBypassEnabled: Scalars['Boolean']
    isMicrosoftAuthEnabled: Scalars['Boolean']
    isOAuthClientInstallRestricted?: Scalars['Boolean']
    isPasswordAuthBypassEnabled: Scalars['Boolean']
    isPasswordAuthEnabled: Scalars['Boolean']
    isPublicInviteLinkEnabled: Scalars['Boolean']
    isTrialAvailable: Scalars['Boolean']
    isTwoFactorAuthenticationEnforced: Scalars['Boolean']
    logo?: Scalars['String']
    logoFileId?: Scalars['UUID']
    /** @deprecated No longer used for metadata cache invalidation, will be removed */
    metadataVersion: Scalars['Float']
    subdomain: Scalars['String']
    trashRetentionDays: Scalars['Float']
    uiScale: Scalars['String']
    updatedAt: Scalars['DateTime']
    viewFields?: ViewField[]
    viewFilterGroups?: ViewFilterGroup[]
    viewFilters?: ViewFilter[]
    viewGroups?: ViewGroup[]
    viewSorts?: ViewSort[]
    views?: View[]
    workspaceCustomApplication?: Application
    workspaceCustomApplicationId: Scalars['String']
    workspaceDiscoverability: WorkspaceDiscoverability
    workspaceMembersCount?: Scalars['Float']
    workspaceUrls: WorkspaceUrls
    __typename: 'Workspace'
}

export type WorkspaceActivationStatus = 'ACTIVE' | 'CREATED' | 'INACTIVE' | 'ONGOING_CREATION' | 'PENDING_CREATION' | 'PRE_CREATED' | 'SUSPENDED'

export interface WorkspaceAiStats {
    conversationsCount: Scalars['Int']
    skillsCount: Scalars['Int']
    toolsCount: Scalars['Int']
    __typename: 'WorkspaceAiStats'
}

export type WorkspaceCompanyEnrichmentOutcome = 'matched' | 'transientError' | 'unavailable'

export interface WorkspaceCompanyEnrichmentResult {
    enrichment?: Scalars['JSON']
    outcome: WorkspaceCompanyEnrichmentOutcome
    personEnrichment?: Scalars['JSON']
    personOutcome: WorkspacePersonEnrichmentOutcome
    __typename: 'WorkspaceCompanyEnrichmentResult'
}

export interface WorkspaceCreationDefaultsDTO {
    displayName: Scalars['String']
    subdomain: Scalars['String']
    __typename: 'WorkspaceCreationDefaultsDTO'
}

export type WorkspaceDiscoverability = 'HIDDEN' | 'MEMBERS_AND_INVITEES' | 'PUBLIC'

export interface WorkspaceFromInviteHash {
    allowImpersonation: Scalars['Boolean']
    displayName?: Scalars['String']
    id: Scalars['UUID']
    logo?: Scalars['String']
    __typename: 'WorkspaceFromInviteHash'
}

export interface WorkspaceInvitation {
    email: Scalars['String']
    expiresAt: Scalars['DateTime']
    id: Scalars['UUID']
    roleId?: Scalars['UUID']
    __typename: 'WorkspaceInvitation'
}

export interface WorkspaceInviteHashValid {
    isValid: Scalars['Boolean']
    __typename: 'WorkspaceInviteHashValid'
}

export interface WorkspaceMember {
    avatarUrl?: Scalars['String']
    calendarStartDay?: Scalars['Int']
    colorScheme: Scalars['String']
    dateFormat?: WorkspaceMemberDateFormatEnum
    id: Scalars['UUID']
    locale?: Scalars['String']
    name: FullName
    numberFormat?: WorkspaceMemberNumberFormatEnum
    openRecordIn: OpenRecordIn
    roles?: Role[]
    timeFormat?: WorkspaceMemberTimeFormatEnum
    timeZone?: Scalars['String']
    uiScale: Scalars['String']
    userEmail: Scalars['String']
    userId: Scalars['UUID']
    userWorkspaceId?: Scalars['UUID']
    __typename: 'WorkspaceMember'
}

export interface WorkspaceMemberApplicationVariables {
    userWorkspaceId: Scalars['UUID']
    variables: UserApplicationVariableValue[]
    workspaceMemberId: Scalars['UUID']
    __typename: 'WorkspaceMemberApplicationVariables'
}


/** Date format as Month first, Day first, Year first or system as default */
export type WorkspaceMemberDateFormatEnum = 'DAY_FIRST' | 'MONTH_FIRST' | 'SYSTEM' | 'YEAR_FIRST'


/** Number format for displaying numbers */
export type WorkspaceMemberNumberFormatEnum = 'APOSTROPHE_AND_DOT' | 'COMMAS_AND_DOT' | 'DOTS_AND_COMMA' | 'SPACES_AND_COMMA' | 'SYSTEM'


/** Time time as Military, Standard or system as default */
export type WorkspaceMemberTimeFormatEnum = 'HOUR_12' | 'HOUR_24' | 'SYSTEM'

export interface WorkspaceMigration {
    actions: Scalars['JSON']
    applicationUniversalIdentifier: Scalars['String']
    __typename: 'WorkspaceMigration'
}

export interface WorkspaceNameAndId {
    displayName?: Scalars['String']
    id: Scalars['UUID']
    __typename: 'WorkspaceNameAndId'
}

export type WorkspacePersonEnrichmentOutcome = 'matched' | 'transientError' | 'unavailable'

export type WorkspaceSetupChatOutcome = 'ALREADY_STARTED' | 'STARTED' | 'UNAVAILABLE'

export interface WorkspaceUrls {
    customUrl?: Scalars['String']
    subdomainUrl: Scalars['String']
    __typename: 'WorkspaceUrls'
}

export interface WorkspaceUrlsAndId {
    id: Scalars['UUID']
    workspaceUrls: WorkspaceUrls
    __typename: 'WorkspaceUrlsAndId'
}

export interface AccessGroupPropagationProgressGenqlSelection{
    isInProgress?: boolean | number
    remainingRecordCount?: boolean | number
    totalRecordCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ActivateWorkspaceInput {
/** Deprecated: the workspace name is set at creation (signUpInNewWorkspace) and this field is ignored during activation. Kept for backward compatibility. */
displayName?: (Scalars['String'] | null)}

export interface AddAgentChatThreadParticipantsInput {threadId: Scalars['UUID'],workspaceMemberIds: Scalars['UUID'][]}

export interface AddQuerySubscriptionInput {eventStreamId: Scalars['String'],operationSignature: Scalars['JSON'],queryId: Scalars['String']}

export interface AgentGenqlSelection{
    applicationId?: boolean | number
    avatarColor?: boolean | number
    avatarFace?: boolean | number
    avatarShape?: boolean | number
    callerPermissions?: AgentCallerPermissionsGenqlSelection
    createdAt?: boolean | number
    description?: boolean | number
    humanReview?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    /** @deprecated Derived from applicationId and removed in 2.54: compare applicationId with the workspace custom application instead. */
    isCustom?: boolean | number
    isPrivate?: boolean | number
    isSystem?: boolean | number
    label?: boolean | number
    modelConfiguration?: boolean | number
    modelId?: boolean | number
    name?: boolean | number
    prompt?: boolean | number
    responseFormat?: boolean | number
    roleId?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentCallerPermissionsGenqlSelection{
    canDelete?: boolean | number
    canRun?: boolean | number
    canShare?: boolean | number
    canUpdate?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentChatChannelGenqlSelection{
    applicationId?: boolean | number
    color?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    isAccessible?: boolean | number
    /** @deprecated Derived from applicationId and removed in 2.54: compare applicationId with the workspace custom application instead. */
    isCustom?: boolean | number
    name?: boolean | number
    position?: boolean | number
    roleIds?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentChatChannelRoleGenqlSelection{
    /** @deprecated Use canAccessAllInboxChannels instead. */
    canAccessAllAgentChatChannels?: boolean | number
    canAccessAllInboxChannels?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    label?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentChatChannelShareGenqlSelection{
    hasAiAccess?: boolean | number
    id?: boolean | number
    principalId?: boolean | number
    principalType?: boolean | number
    rowCause?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentChatChannelSharingGenqlSelection{
    roles?: AgentChatChannelSharingRoleGenqlSelection
    shares?: AgentChatChannelShareGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentChatChannelSharingRoleGenqlSelection{
    id?: boolean | number
    label?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentChatChannelSummaryGenqlSelection{
    assignedCount?: boolean | number
    assignedToMeCount?: boolean | number
    channelId?: boolean | number
    doneCount?: boolean | number
    mentionedCount?: boolean | number
    needsInputCount?: boolean | number
    openCount?: boolean | number
    snoozedCount?: boolean | number
    unassignedCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentChatChannelThreadIdsGenqlSelection{
    endCursor?: boolean | number
    hasNextPage?: boolean | number
    threadIds?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentChatEventGenqlSelection{
    event?: boolean | number
    threadId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentChatThreadGenqlSelection{
    contextWindowTokens?: boolean | number
    conversationSize?: boolean | number
    createdAt?: boolean | number
    deletedAt?: boolean | number
    id?: boolean | number
    isAssistantParticipant?: boolean | number
    title?: boolean | number
    totalCacheReadTokens?: boolean | number
    totalInputCredits?: boolean | number
    totalInputTokens?: boolean | number
    totalOutputCredits?: boolean | number
    totalOutputTokens?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentChatThreadParticipantGenqlSelection{
    archivedAt?: boolean | number
    id?: boolean | number
    isSubscribed?: boolean | number
    lastMentionedAt?: boolean | number
    lastReadAt?: boolean | number
    mentionsResolvedAt?: boolean | number
    snoozedUntil?: boolean | number
    threadId?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentDailyRunCountGenqlSelection{
    completedRunCount?: boolean | number
    credits?: boolean | number
    /** Day in the requested time zone, as YYYY-MM-DD */
    day?: boolean | number
    failedRunCount?: boolean | number
    /** Runs neither completed nor failed, such as running or cancelled */
    otherRunCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentIdInput {
/** The id of the agent. */
id: Scalars['UUID']}

export interface AgentMessageGenqlSelection{
    agentId?: boolean | number
    createdAt?: boolean | number
    id?: boolean | number
    isBuiltInAssistant?: boolean | number
    parts?: AgentMessagePartGenqlSelection
    processedAt?: boolean | number
    reactions?: AgentMessageReactionSummaryGenqlSelection
    role?: boolean | number
    senderApplicationId?: boolean | number
    senderWorkspaceMemberId?: boolean | number
    status?: boolean | number
    threadId?: boolean | number
    turnId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentMessagePartGenqlSelection{
    createdAt?: boolean | number
    errorMessage?: boolean | number
    fileFilename?: boolean | number
    fileId?: boolean | number
    fileMediaType?: boolean | number
    fileUrl?: boolean | number
    id?: boolean | number
    messageId?: boolean | number
    orderIndex?: boolean | number
    providerExecuted?: boolean | number
    providerMetadata?: boolean | number
    reasoningContent?: boolean | number
    sourceDocumentFilename?: boolean | number
    sourceDocumentMediaType?: boolean | number
    sourceDocumentSourceId?: boolean | number
    sourceDocumentTitle?: boolean | number
    sourceUrlSourceId?: boolean | number
    sourceUrlTitle?: boolean | number
    sourceUrlUrl?: boolean | number
    state?: boolean | number
    textContent?: boolean | number
    toolCallId?: boolean | number
    toolInput?: boolean | number
    toolName?: boolean | number
    toolOutput?: boolean | number
    type?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentMessageReactionSummaryGenqlSelection{
    agentIds?: boolean | number
    emoji?: boolean | number
    hasAssistantReacted?: boolean | number
    workspaceMemberIds?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentRecentRunGenqlSelection{
    createdAt?: boolean | number
    id?: boolean | number
    status?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentRunGenqlSelection{
    canReadThread?: boolean | number
    createdAt?: boolean | number
    creatorName?: boolean | number
    creatorSource?: boolean | number
    credits?: boolean | number
    endedAt?: boolean | number
    errorMessage?: boolean | number
    id?: boolean | number
    input?: boolean | number
    inputTokens?: boolean | number
    modelId?: boolean | number
    outputTokens?: boolean | number
    reply?: boolean | number
    startedAt?: boolean | number
    status?: boolean | number
    threadId?: boolean | number
    threadTitle?: boolean | number
    toolNames?: boolean | number
    /** Inbox channel whose members must answer before a waiting run continues */
    waitingForInboxChannelId?: boolean | number
    /** Member who must answer before a waiting run continues */
    waitingForWorkspaceMemberId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentRunInsightsGenqlSelection{
    agentId?: boolean | number
    /** Average duration of completed runs over the same 14 days */
    averageDurationInMs?: boolean | number
    /** Credits spent over the same 14 days */
    credits?: boolean | number
    /** One entry per calendar day of the last 14 days in the requested time zone, oldest first */
    dailyRunCounts?: AgentDailyRunCountGenqlSelection
    /** Runs over the last 14 days, the same window as the agents list run count */
    runCount?: boolean | number
    /** Input and output tokens used over the same 14 days */
    tokenCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AgentRunSummaryGenqlSelection{
    agentId?: boolean | number
    /** Most recent runs first */
    recentRuns?: AgentRecentRunGenqlSelection
    runCountLast14Days?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AggregateChartConfigurationGenqlSelection{
    aggregateFieldMetadataId?: boolean | number
    aggregateOperation?: boolean | number
    configurationType?: boolean | number
    description?: boolean | number
    displayDataLabel?: boolean | number
    filter?: boolean | number
    firstDayOfTheWeek?: boolean | number
    label?: boolean | number
    numberFormat?: boolean | number
    prefix?: boolean | number
    ratioAggregateConfig?: RatioAggregateConfigGenqlSelection
    suffix?: boolean | number
    timezone?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AiChatAssistantProfileGenqlSelection{
    avatarColor?: boolean | number
    avatarFace?: boolean | number
    avatarShape?: boolean | number
    displayName?: boolean | number
    isAvatarAnimated?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AiChatAssistantProfileInput {avatarColor?: (Scalars['String'] | null),avatarFace?: (Scalars['String'] | null),avatarShape?: (Scalars['String'] | null),displayName?: (Scalars['String'] | null),isAvatarAnimated?: (Scalars['Boolean'] | null)}

export interface AiChatUsageGenqlSelection{
    consumedValue?: boolean | number
    kind?: boolean | number
    limitValue?: boolean | number
    periodEnd?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AiChatUserCreditsUsageGenqlSelection{
    consumedValue?: boolean | number
    limitValue?: boolean | number
    periodEnd?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AiDataPolicyGenqlSelection{
    isProductImprovementDataSharingEnabled?: boolean | number
    isZeroDataRetentionRequired?: boolean | number
    requiredDataResidencyRegion?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AiDataPolicyInput {isProductImprovementDataSharingEnabled?: (Scalars['Boolean'] | null),isZeroDataRetentionRequired: Scalars['Boolean'],requiredDataResidencyRegion?: (Scalars['String'] | null)}

export interface AiRunUsageGenqlSelection{
    inputTokens?: boolean | number
    outputTokens?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AiSystemPromptPreviewGenqlSelection{
    estimatedTokenCount?: boolean | number
    sections?: AiSystemPromptSectionGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AiSystemPromptSectionGenqlSelection{
    content?: boolean | number
    estimatedTokenCount?: boolean | number
    title?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AnalyticsGenqlSelection{
    /** Boolean that confirms query was dispatched */
    success?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApiConfigGenqlSelection{
    mutationMaximumAffectedRecords?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApiKeyGenqlSelection{
    createdAt?: boolean | number
    expiresAt?: boolean | number
    id?: boolean | number
    name?: boolean | number
    revokedAt?: boolean | number
    role?: RoleGenqlSelection
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApiKeyForRoleGenqlSelection{
    expiresAt?: boolean | number
    id?: boolean | number
    name?: boolean | number
    revokedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApiKeyTokenGenqlSelection{
    token?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AppConnectionGenqlSelection{
    accessToken?: boolean | number
    authFailedAt?: boolean | number
    authFailedReason?: boolean | number
    externalAccountId?: boolean | number
    handle?: boolean | number
    id?: boolean | number
    logoUrl?: boolean | number
    name?: boolean | number
    providerName?: boolean | number
    providerType?: boolean | number
    scope?: boolean | number
    scopes?: boolean | number
    userWorkspaceId?: boolean | number
    /** @deprecated Use scope instead. */
    visibility?: boolean | number
    workspaceMemberId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AppKeyValueGenqlSelection{
    key?: boolean | number
    scope?: boolean | number
    value?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AppMessageAttachmentInput {fileId: Scalars['UUID'],label: Scalars['String']}

export interface AppMessageFolderInput {externalId: Scalars['String'],isSynced?: (Scalars['Boolean'] | null),name: Scalars['String']}

export interface AppMessageInput {attachments?: (AppMessageAttachmentInput[] | null),externalId: Scalars['String'],folderExternalIds?: (Scalars['String'][] | null),isEdited?: (Scalars['Boolean'] | null),participants: AppMessageParticipantInput[],receivedAt: Scalars['DateTime'],subject?: (Scalars['String'] | null),text: Scalars['String'],threadExternalId: Scalars['String']}

export interface AppMessageParticipantInput {displayName?: (Scalars['String'] | null),handle: Scalars['String'],personId?: (Scalars['UUID'] | null),role: MessageParticipantRole,workspaceMemberId?: (Scalars['UUID'] | null)}

export interface ApplicationGenqlSelection{
    agents?: AgentGenqlSelection
    applicationRegistration?: ApplicationRegistrationSummaryGenqlSelection
    applicationRegistrationId?: boolean | number
    applicationVariables?: ApplicationVariableGenqlSelection
    autoUpgrade?: boolean | number
    availablePackages?: boolean | number
    canBeUninstalled?: boolean | number
    commandMenuItems?: CommandMenuItemGenqlSelection
    content?: ApplicationContentGenqlSelection
    createdAt?: boolean | number
    defaultLogicFunctionRole?: RoleGenqlSelection
    /** @deprecated Use requestedRoleId instead */
    defaultRoleId?: boolean | number
    description?: boolean | number
    frontComponents?: FrontComponentGenqlSelection
    functionsBaseUrl?: boolean | number
    grantRoleId?: boolean | number
    grantedIframeMediaPermissions?: IframeMediaPermissionGenqlSelection
    healthCheckLogicFunctionId?: boolean | number
    id?: boolean | number
    isUninstallBlockedByOtherWorkspaceInstallations?: boolean | number
    logicFunctions?: LogicFunctionGenqlSelection
    logoFileId?: boolean | number
    logoUrl?: boolean | number
    name?: boolean | number
    objects?: ObjectGenqlSelection
    packageJsonChecksum?: boolean | number
    packageJsonFileId?: boolean | number
    pendingPermissions?: ApplicationPendingPermissionsGenqlSelection
    primaryPublicDomainId?: boolean | number
    requestedIframeMediaPermissions?: IframeMediaPermissionGenqlSelection
    requestedRoleId?: boolean | number
    runHealthCheckOnUserPreferences?: boolean | number
    settingsCustomTabFrontComponentId?: boolean | number
    settingsMenuItems?: SettingsMenuItemGenqlSelection
    universalIdentifier?: boolean | number
    version?: boolean | number
    yarnLockChecksum?: boolean | number
    yarnLockFileId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationAuthorizationGenqlSelection{
    applicationId?: boolean | number
    applicationLogoUrl?: boolean | number
    applicationName?: boolean | number
    applicationUniversalIdentifier?: boolean | number
    createdAt?: boolean | number
    id?: boolean | number
    lastAuthorizedAt?: boolean | number
    lastUsedAt?: boolean | number
    marketplaceAppUniversalIdentifier?: boolean | number
    scopes?: boolean | number
    userId?: boolean | number
    workspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationBillingOperationAmountGenqlSelection{
    creditsPerUnitMicro?: boolean | number
    label?: boolean | number
    operation?: boolean | number
    status?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationBillingOperationAmountInput {creditsPerUnitMicro: Scalars['Int'],operation: Scalars['String']}

export interface ApplicationBillingPriceGenqlSelection{
    amountCents?: boolean | number
    billingPeriod?: boolean | number
    currency?: boolean | number
    freeQuantity?: boolean | number
    label?: boolean | number
    per?: boolean | number
    type?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationCapabilityGrantGenqlSelection{
    grantedCapabilities?: boolean | number
    id?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationConnectedAccountDTOGenqlSelection{
    applicationId?: boolean | number
    archivedAt?: boolean | number
    authFailedAt?: boolean | number
    authFailedReason?: boolean | number
    connectionParameters?: PublicImapSmtpCaldavConnectionParametersGenqlSelection
    connectionProviderId?: boolean | number
    createdAt?: boolean | number
    handle?: boolean | number
    handleAliases?: boolean | number
    id?: boolean | number
    /** @deprecated Ownership no longer gates connection actions, every application admin manages a workspace-shared connection */
    isOwnedByCurrentUser?: boolean | number
    lastCredentialsRefreshedAt?: boolean | number
    lastSignedInAt?: boolean | number
    name?: boolean | number
    provider?: boolean | number
    scope?: boolean | number
    scopes?: boolean | number
    updatedAt?: boolean | number
    userWorkspaceId?: boolean | number
    /** @deprecated Use scope instead. */
    visibility?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationConnectedMemberCountGenqlSelection{
    applicationId?: boolean | number
    connectedMemberCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationConnectionProviderGenqlSelection{
    applicationId?: boolean | number
    displayName?: boolean | number
    hasConnectionCheck?: boolean | number
    id?: boolean | number
    logoUrl?: boolean | number
    name?: boolean | number
    oauth?: ApplicationConnectionProviderOAuthConfigGenqlSelection
    scope?: boolean | number
    type?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationConnectionProviderOAuthConfigGenqlSelection{
    isClientCredentialsConfigured?: boolean | number
    scopes?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationContentGenqlSelection{
    agents?: ApplicationContentItemGenqlSelection
    commandMenuItems?: ApplicationContentItemGenqlSelection
    connectionProviders?: ApplicationContentItemGenqlSelection
    fields?: ApplicationContentItemGenqlSelection
    frontComponents?: ApplicationContentItemGenqlSelection
    indexes?: ApplicationContentItemGenqlSelection
    logicFunctions?: ApplicationContentItemGenqlSelection
    mcpServers?: ApplicationContentItemGenqlSelection
    navigationMenuItems?: ApplicationContentItemGenqlSelection
    objects?: ApplicationContentItemGenqlSelection
    pageLayoutTabs?: ApplicationContentItemGenqlSelection
    pageLayouts?: ApplicationContentItemGenqlSelection
    permissionFlags?: ApplicationContentItemGenqlSelection
    publicAssets?: ApplicationContentItemGenqlSelection
    roles?: ApplicationContentItemGenqlSelection
    skills?: ApplicationContentItemGenqlSelection
    translations?: ApplicationContentItemGenqlSelection
    viewFields?: ApplicationContentItemGenqlSelection
    views?: ApplicationContentItemGenqlSelection
    workflows?: ApplicationContentItemGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationContentItemGenqlSelection{
    color?: boolean | number
    count?: boolean | number
    description?: boolean | number
    fieldUniversalIdentifier?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    label?: boolean | number
    objectUniversalIdentifier?: boolean | number
    parentLabel?: boolean | number
    parentUniversalIdentifier?: boolean | number
    position?: boolean | number
    tag?: boolean | number
    timeoutSeconds?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationExportGenqlSelection{
    application?: ApplicationExportApplicationGenqlSelection
    coverage?: ApplicationExportCoverageEntryGenqlSelection
    files?: ApplicationExportFileGenqlSelection
    manifest?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationExportApplicationGenqlSelection{
    displayName?: boolean | number
    sourceType?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationExportCoverageEntryGenqlSelection{
    metadataName?: boolean | number
    reason?: boolean | number
    status?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationExportFileGenqlSelection{
    /** Base64 for public-asset files or when encoding is base64, otherwise UTF-8 text. */
    content?: boolean | number
    encoding?: boolean | number
    folder?: boolean | number
    path?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationFileGenqlSelection{
    fileFolder?: boolean | number
    path?: boolean | number
    sha256?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationFileCompletionErrorGenqlSelection{
    fileId?: boolean | number
    message?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationFileUploadErrorGenqlSelection{
    fileFolder?: boolean | number
    filePath?: boolean | number
    message?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationFileUploadRequestInput {fileFolder: FileFolder,filePath: Scalars['String'],size: Scalars['Int']}

export interface ApplicationFileUploadTargetGenqlSelection{
    contentType?: boolean | number
    expiresAt?: boolean | number
    fileFolder?: boolean | number
    fileId?: boolean | number
    filePath?: boolean | number
    uploadUrl?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationHealthCheckActionGenqlSelection{
    label?: boolean | number
    location?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationHealthCheckResultGenqlSelection{
    action?: ApplicationHealthCheckActionGenqlSelection
    description?: boolean | number
    status?: boolean | number
    title?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationMonitoringGenqlSelection{
    activity?: ApplicationMonitoringActivityBucketGenqlSelection
    bucketSizeInSeconds?: boolean | number
    creditUsage?: ApplicationMonitoringCreditBucketGenqlSelection
    creditsUsed?: boolean | number
    failedRunCount?: boolean | number
    functions?: ApplicationMonitoringFunctionGenqlSelection
    issues?: ApplicationMonitoringIssueGenqlSelection
    lifecycle?: ApplicationMonitoringLifecycleBucketGenqlSelection
    lifecycleFailureCount?: boolean | number
    lookbackInHours?: boolean | number
    periodEnd?: boolean | number
    periodStart?: boolean | number
    rateLimitEventCount?: boolean | number
    runCount?: boolean | number
    subscriptions?: ApplicationMonitoringSubscriptionsGenqlSelection
    versions?: ApplicationMonitoringVersionGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationMonitoringActivityBucketGenqlSelection{
    bucketStart?: boolean | number
    errorCount?: boolean | number
    rateLimitedJobCount?: boolean | number
    rateLimitedRequestCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationMonitoringCreditBucketGenqlSelection{
    bucketStart?: boolean | number
    creditsUsed?: boolean | number
    operationLabel?: boolean | number
    operationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationMonitoringFunctionGenqlSelection{
    failedRunCount?: boolean | number
    logicFunctionName?: boolean | number
    p95DurationMs?: boolean | number
    runCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationMonitoringIssueGenqlSelection{
    affectedInstallCount?: boolean | number
    errorCode?: boolean | number
    eventCount?: boolean | number
    lastSeenAt?: boolean | number
    level?: boolean | number
    logicFunctionName?: boolean | number
    source?: boolean | number
    versions?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationMonitoringLifecycleBucketGenqlSelection{
    bucketStart?: boolean | number
    failedCount?: boolean | number
    installCount?: boolean | number
    uninstallCount?: boolean | number
    upgradeCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationMonitoringSubscriptionPriceGenqlSelection{
    activeSubscriptionCount?: boolean | number
    amountCents?: boolean | number
    billedQuantity?: boolean | number
    label?: boolean | number
    monthlyRecurringRevenueCents?: boolean | number
    per?: boolean | number
    priceUniversalIdentifier?: boolean | number
    trialingSubscriptionCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationMonitoringSubscriptionsGenqlSelection{
    activeSubscriptionCount?: boolean | number
    monthlyRecurringRevenueCents?: boolean | number
    prices?: ApplicationMonitoringSubscriptionPriceGenqlSelection
    trialingSubscriptionCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationMonitoringVersionGenqlSelection{
    activeInstallCount?: boolean | number
    failedRunCount?: boolean | number
    runCount?: boolean | number
    version?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationPendingApplicationPermissionGenqlSelection{
    applicationUniversalIdentifier?: boolean | number
    canAccessAllPermissionFlags?: boolean | number
    canAccessApplication?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationPendingObjectRecordsPermissionsGenqlSelection{
    canCreateAllRecords?: boolean | number
    canDestroyAllRecords?: boolean | number
    canReadAllRecords?: boolean | number
    canSoftDeleteAllRecords?: boolean | number
    canUpdateAllRecords?: boolean | number
    objectMetadataId?: boolean | number
    objectUniversalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationPendingPermissionsGenqlSelection{
    applicationPermissions?: ApplicationPendingApplicationPermissionGenqlSelection
    /** @deprecated Use canAccessAllInboxChannels instead. */
    canAccessAllAgentChatChannels?: boolean | number
    canAccessAllApplications?: boolean | number
    canAccessAllInboxChannels?: boolean | number
    canAccessAllTools?: boolean | number
    canUpdateAllSettings?: boolean | number
    permissionFlagUniversalIdentifiers?: boolean | number
    recordsPermissions?: ApplicationPendingRecordsPermissionsGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationPendingRecordsPermissionsGenqlSelection{
    canCreateAllRecords?: boolean | number
    canDestroyAllRecords?: boolean | number
    canReadAllRecords?: boolean | number
    canSoftDeleteAllRecords?: boolean | number
    canUpdateAllRecords?: boolean | number
    objects?: ApplicationPendingObjectRecordsPermissionsGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationPlanPriceInclusionGenqlSelection{
    includedPerWorkspace?: boolean | number
    includedPerWorkspaceMember?: boolean | number
    isFullyIncluded?: boolean | number
    priceUniversalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationPreferencesGenqlSelection{
    applicationId?: boolean | number
    connectionProviders?: ApplicationConnectionProviderGenqlSelection
    settingsMenuItems?: SettingsMenuItemGenqlSelection
    variables?: UserApplicationVariableValueGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationRegistrationGenqlSelection{
    billingOperationAmounts?: ApplicationBillingOperationAmountGenqlSelection
    billingPrices?: ApplicationBillingPriceGenqlSelection
    createdAt?: boolean | number
    galleryImagesUrls?: boolean | number
    id?: boolean | number
    isConfigured?: boolean | number
    isListed?: boolean | number
    isPreInstalled?: boolean | number
    latestAvailableVersion?: boolean | number
    logoUrl?: boolean | number
    name?: boolean | number
    oAuthClientId?: boolean | number
    oAuthRedirectUris?: boolean | number
    oAuthScopes?: boolean | number
    ownerWorkspaceId?: boolean | number
    sourcePackage?: boolean | number
    sourceType?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationRegistrationStatsGenqlSelection{
    activeInstalls?: boolean | number
    autoUpdateEnabled?: boolean | number
    creditsUsedBreakdown?: CreditUsedItemGenqlSelection
    mostInstalledVersion?: boolean | number
    suspendedInstalls?: boolean | number
    totalCreditsUsed?: boolean | number
    versionDistribution?: VersionDistributionEntryGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationRegistrationSummaryGenqlSelection{
    id?: boolean | number
    latestAvailableVersion?: boolean | number
    logoUrl?: boolean | number
    sourceType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationRegistrationVariableGenqlSelection{
    createdAt?: boolean | number
    description?: boolean | number
    id?: boolean | number
    isDeprecated?: boolean | number
    isFilled?: boolean | number
    isRequired?: boolean | number
    isSecret?: boolean | number
    key?: boolean | number
    options?: boolean | number
    type?: boolean | number
    updatedAt?: boolean | number
    value?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationTokenPairGenqlSelection{
    applicationAccessToken?: AuthTokenGenqlSelection
    applicationRefreshToken?: AuthTokenGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApplicationVariableGenqlSelection{
    description?: boolean | number
    id?: boolean | number
    isDeprecated?: boolean | number
    isRequired?: boolean | number
    isSecret?: boolean | number
    key?: boolean | number
    label?: boolean | number
    options?: boolean | number
    scope?: boolean | number
    type?: boolean | number
    value?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ApprovedAccessDomainGenqlSelection{
    createdAt?: boolean | number
    domain?: boolean | number
    id?: boolean | number
    isValidated?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ArchiveInboxThreadInput {threadId: Scalars['UUID'],workspaceMemberIds?: (Scalars['UUID'][] | null)}

export interface AuthBypassProvidersGenqlSelection{
    google?: boolean | number
    microsoft?: boolean | number
    password?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AuthProvidersGenqlSelection{
    google?: boolean | number
    magicLink?: boolean | number
    microsoft?: boolean | number
    password?: boolean | number
    sso?: SSOIdentityProviderGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AuthTokenGenqlSelection{
    expiresAt?: boolean | number
    token?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AuthTokenPairGenqlSelection{
    accessOrWorkspaceAgnosticToken?: AuthTokenGenqlSelection
    /** @deprecated Always null. Will be removed. */
    refreshToken?: AuthTokenGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AuthTokensGenqlSelection{
    tokens?: AuthTokenPairGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AuthorizeAppGenqlSelection{
    redirectUrl?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AutocompleteResultGenqlSelection{
    placeId?: boolean | number
    text?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AvailableWorkspaceGenqlSelection{
    displayName?: boolean | number
    id?: boolean | number
    /** @deprecated Always null. Will be removed. */
    inviteHash?: boolean | number
    loginToken?: boolean | number
    logo?: boolean | number
    personalInviteToken?: boolean | number
    sso?: SSOConnectionGenqlSelection
    workspaceUrls?: WorkspaceUrlsGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AvailableWorkspacesGenqlSelection{
    availableWorkspacesForSignIn?: AvailableWorkspaceGenqlSelection
    availableWorkspacesForSignUp?: AvailableWorkspaceGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface AvailableWorkspacesAndAccessTokensGenqlSelection{
    availableWorkspaces?: AvailableWorkspacesGenqlSelection
    tokens?: AuthTokenPairGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BarChartConfigurationGenqlSelection{
    aggregateFieldMetadataId?: boolean | number
    aggregateOperation?: boolean | number
    axisNameDisplay?: boolean | number
    color?: boolean | number
    configurationType?: boolean | number
    description?: boolean | number
    displayDataLabel?: boolean | number
    displayLegend?: boolean | number
    filter?: boolean | number
    firstDayOfTheWeek?: boolean | number
    groupMode?: boolean | number
    isCumulative?: boolean | number
    layout?: boolean | number
    numberFormat?: boolean | number
    omitNullValues?: boolean | number
    primaryAxisDateGranularity?: boolean | number
    primaryAxisGroupByFieldMetadataId?: boolean | number
    primaryAxisGroupBySubFieldName?: boolean | number
    primaryAxisManualSortOrder?: boolean | number
    primaryAxisOrderBy?: boolean | number
    rangeMax?: boolean | number
    rangeMin?: boolean | number
    secondaryAxisGroupByDateGranularity?: boolean | number
    secondaryAxisGroupByFieldMetadataId?: boolean | number
    secondaryAxisGroupBySubFieldName?: boolean | number
    secondaryAxisManualSortOrder?: boolean | number
    secondaryAxisOrderBy?: boolean | number
    splitMultiValueFields?: boolean | number
    timezone?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BarChartDataGenqlSelection{
    data?: boolean | number
    formattedToRawLookup?: boolean | number
    groupMode?: boolean | number
    hasTooManyGroups?: boolean | number
    indexBy?: boolean | number
    keys?: boolean | number
    layout?: boolean | number
    series?: BarChartSeriesGenqlSelection
    showDataLabels?: boolean | number
    showLegend?: boolean | number
    xAxisLabel?: boolean | number
    yAxisLabel?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BarChartDataInput {configuration: Scalars['JSON'],objectMetadataId: Scalars['UUID'],pageFilterValues?: (PageFilterValueInput[] | null),widgetId?: (Scalars['UUID'] | null)}

export interface BarChartSeriesGenqlSelection{
    key?: boolean | number
    label?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingGenqlSelection{
    billingUrl?: boolean | number
    isBillingEnabled?: boolean | number
    sellablePlanKeys?: boolean | number
    stripePublishableKey?: boolean | number
    trialPeriods?: BillingTrialPeriodGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingApplicationConnectedAccountOwnerGenqlSelection{
    billingSubscriptionItemId?: boolean | number
    connectedAccountCount?: boolean | number
    userWorkspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingApplicationInclusionGenqlSelection{
    applicationId?: boolean | number
    applicationName?: boolean | number
    billingSubscriptionItemId?: boolean | number
    freeQuantity?: boolean | number
    includedInPlanQuantity?: boolean | number
    pricePer?: boolean | number
    priceUniversalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingCreditOneTimeTopUpGenqlSelection{
    /** Stripe page where the customer completes a payment that needs their action */
    hostedInvoiceUrl?: boolean | number
    status?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingCustomerGenqlSelection{
    hasPaymentMethod?: boolean | number
    id?: boolean | number
    stripeCustomerEmail?: boolean | number
    userCreditsFallback?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingEndTrialPeriodGenqlSelection{
    /** Billing portal URL for payment method update (returned when no payment method exists) */
    billingPortalUrl?: boolean | number
    /** All billing subscriptions */
    billingSubscriptions?: BillingSubscriptionGenqlSelection
    /** Updated current billing subscription */
    currentBillingSubscription?: BillingSubscriptionGenqlSelection
    /** Boolean that confirms if a payment method was found */
    hasPaymentMethod?: boolean | number
    /** Updated subscription status */
    status?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingEntitlementGenqlSelection{
    key?: boolean | number
    value?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingLicensedProductGenqlSelection{
    description?: boolean | number
    images?: boolean | number
    metadata?: BillingProductMetadataGenqlSelection
    name?: boolean | number
    prices?: BillingPriceLicensedGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingPartnerCodeGenqlSelection{
    isEditable?: boolean | number
    partnerCode?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingPaymentIntentGenqlSelection{
    clientSecret?: boolean | number
    paymentIntentType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingPlanGenqlSelection{
    baseProducts?: BillingLicensedProductGenqlSelection
    downgradePlanKeys?: boolean | number
    isCheckoutDefault?: boolean | number
    isSellable?: boolean | number
    planKey?: boolean | number
    resourceCreditProducts?: BillingLicensedProductGenqlSelection
    upgradePlanKeys?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingPriceLicensedGenqlSelection{
    creditAmount?: boolean | number
    isSellable?: boolean | number
    recurringInterval?: boolean | number
    stripePriceId?: boolean | number
    unitAmount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingProductGenqlSelection{
    description?: boolean | number
    images?: boolean | number
    metadata?: BillingProductMetadataGenqlSelection
    name?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingProductMetadataGenqlSelection{
    isLegacy?: boolean | number
    planKey?: boolean | number
    productKey?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingResourceCreditUsageGenqlSelection{
    periodEnd?: boolean | number
    periodStart?: boolean | number
    productKey?: boolean | number
    unitPriceCents?: boolean | number
    userCreditsUsed?: boolean | number
    workspaceCreditsExtraGranted?: boolean | number
    workspaceCreditsGranted?: boolean | number
    workspaceCreditsGrantedForSeats?: boolean | number
    workspaceCreditsSeats?: boolean | number
    workspaceCreditsTotalGranted?: boolean | number
    workspaceCreditsUsed?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingSessionGenqlSelection{
    url?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingSubscriptionGenqlSelection{
    billingSubscriptionItems?: BillingSubscriptionItemGenqlSelection
    cancelAt?: boolean | number
    cancelAtPeriodEnd?: boolean | number
    collectionMethod?: boolean | number
    currency?: boolean | number
    currentPeriodEnd?: boolean | number
    hasUserCredits?: boolean | number
    id?: boolean | number
    interval?: boolean | number
    metadata?: boolean | number
    phases?: BillingSubscriptionSchedulePhaseGenqlSelection
    status?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingSubscriptionItemGenqlSelection{
    applicationLogoUrl?: boolean | number
    applicationName?: boolean | number
    applicationPricePer?: boolean | number
    billingProduct?: BillingProductGenqlSelection
    creditAmount?: boolean | number
    hasReachedCurrentPeriodCap?: boolean | number
    id?: boolean | number
    quantity?: boolean | number
    stripePriceId?: boolean | number
    unitAmount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingSubscriptionSchedulePhaseGenqlSelection{
    end_date?: boolean | number
    items?: BillingSubscriptionSchedulePhaseItemGenqlSelection
    start_date?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingSubscriptionSchedulePhaseItemGenqlSelection{
    price?: boolean | number
    quantity?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingTrialPeriodGenqlSelection{
    duration?: boolean | number
    isCreditCardRequired?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BillingUpdateGenqlSelection{
    /** All billing subscriptions */
    billingSubscriptions?: BillingSubscriptionGenqlSelection
    /** Current billing subscription */
    currentBillingSubscription?: BillingSubscriptionGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface BooleanFieldComparison {is?: (Scalars['Boolean'] | null),isNot?: (Scalars['Boolean'] | null)}

export interface CalendarChannelGenqlSelection{
    connectedAccount?: ConnectedAccountPublicDTOGenqlSelection
    connectedAccountId?: boolean | number
    contactAutoCreationPolicy?: boolean | number
    createdAt?: boolean | number
    excludePrivateEvents?: boolean | number
    handle?: boolean | number
    id?: boolean | number
    isContactAutoCreationEnabled?: boolean | number
    isSyncEnabled?: boolean | number
    syncStage?: boolean | number
    syncStageStartedAt?: boolean | number
    syncStatus?: boolean | number
    syncedAt?: boolean | number
    throttleFailureCount?: boolean | number
    updatedAt?: boolean | number
    visibility?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CalendarConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CalendarEventRecurrenceInput {daysOfWeek?: (CalendarEventRecurrenceWeekday[] | null),endDate?: (Scalars['String'] | null),endOccurrenceCount?: (Scalars['Int'] | null),frequency: CalendarEventRecurrenceFrequency,interval?: (Scalars['Int'] | null)}

export interface CallRecordingSummaryConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CallRecordingTranscriptConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CampaignAudiencePreviewDTOGenqlSelection{
    duplicateEmails?: boolean | number
    globallyUnsubscribed?: boolean | number
    hardSuppressed?: boolean | number
    sendable?: boolean | number
    topicUnsubscribed?: boolean | number
    totalMembers?: boolean | number
    trackingRefused?: boolean | number
    withoutEmail?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CancelMessageCampaignInput {campaignId: Scalars['String']}

export interface CancelMessageCampaignOutputDTOGenqlSelection{
    campaignId?: boolean | number
    canceledMessageCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CaptchaGenqlSelection{
    provider?: boolean | number
    siteKey?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ChannelSyncSuccessGenqlSelection{
    success?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ChannelVisibilityBypassingRolesGenqlSelection{
    isAdminRoleIncluded?: boolean | number
    otherRoleCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ChatConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ChatFollowUpGenqlSelection{
    appEventApplicationName?: boolean | number
    appEventLabel?: boolean | number
    cronPattern?: boolean | number
    expiresAt?: boolean | number
    id?: boolean | number
    instructions?: boolean | number
    recordEventName?: boolean | number
    runsOnceAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ChatStreamCatchupChunksGenqlSelection{
    chunks?: boolean | number
    error?: ChatStreamErrorGenqlSelection
    maxSeq?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ChatStreamErrorGenqlSelection{
    code?: boolean | number
    message?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ChatThreadsConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CheckUserExistGenqlSelection{
    availableWorkspacesCount?: boolean | number
    exists?: boolean | number
    isEmailVerified?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ClaimableApplicationRegistrationGenqlSelection{
    author?: boolean | number
    description?: boolean | number
    id?: boolean | number
    isOwned?: boolean | number
    logoUrl?: boolean | number
    name?: boolean | number
    sourcePackage?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ClientAiEvaluationModelConfigGenqlSelection{
    dataResidency?: boolean | number
    description?: boolean | number
    inputCostPerMillionTokens?: boolean | number
    isAvailable?: boolean | number
    isDeprecated?: boolean | number
    label?: boolean | number
    maxCriteriaPerQuestion?: boolean | number
    maxScoreLevels?: boolean | number
    medianLatencyMs?: boolean | number
    modelId?: boolean | number
    outputCostPerMillionTokens?: boolean | number
    providerLabel?: boolean | number
    supportedQuestionTypes?: boolean | number
    zeroDataRetention?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ClientAiModelConfigGenqlSelection{
    contextWindowTokens?: boolean | number
    costPerTask?: boolean | number
    dataResidency?: boolean | number
    effort?: boolean | number
    efforts?: boolean | number
    inputCostPerMillionTokens?: boolean | number
    intelligenceIndex?: boolean | number
    isBenchmarkInherited?: boolean | number
    isDeprecated?: boolean | number
    label?: boolean | number
    maxOutputTokens?: boolean | number
    modelFamily?: boolean | number
    modelFamilyLabel?: boolean | number
    modelId?: boolean | number
    nativeCapabilities?: NativeModelCapabilitiesGenqlSelection
    outputCostPerMillionTokens?: boolean | number
    outputTokensPerSecond?: boolean | number
    providerLabel?: boolean | number
    providerName?: boolean | number
    sdkPackage?: boolean | number
    zeroDataRetention?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ClientAiModelTierConfigGenqlSelection{
    isZeroDataRetentionRequired?: boolean | number
    modelId?: boolean | number
    requiredDataResidencyRegion?: boolean | number
    tier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ClientConfigGenqlSelection{
    aiEvaluationModels?: ClientAiEvaluationModelConfigGenqlSelection
    aiModelTiers?: ClientAiModelTierConfigGenqlSelection
    aiModels?: ClientAiModelConfigGenqlSelection
    allowRequestsToTwentyIcons?: boolean | number
    analyticsEnabled?: boolean | number
    api?: ApiConfigGenqlSelection
    appVersion?: boolean | number
    authProviders?: AuthProvidersGenqlSelection
    billing?: BillingGenqlSelection
    calendarBookingPageId?: boolean | number
    canManageFeatureFlags?: boolean | number
    captcha?: CaptchaGenqlSelection
    defaultSubdomain?: boolean | number
    enterpriseInstanceType?: boolean | number
    frontDomain?: boolean | number
    isAttachmentPreviewEnabled?: boolean | number
    isClickHouseConfigured?: boolean | number
    isCloudflareIntegrationEnabled?: boolean | number
    isCompanyEnrichmentEnabled?: boolean | number
    isConfigVariablesInDbEnabled?: boolean | number
    isCookieSessionEnabled?: boolean | number
    isEmailVerificationRequired?: boolean | number
    isEmailingDomainInDemoMode?: boolean | number
    isGoogleCalendarEnabled?: boolean | number
    isGoogleMessagingEnabled?: boolean | number
    isImapSmtpCaldavEnabled?: boolean | number
    isMicrosoftCalendarEnabled?: boolean | number
    isMicrosoftMessagingEnabled?: boolean | number
    isMultiWorkspaceEnabled?: boolean | number
    isOnboardingAiChatEnabled?: boolean | number
    isWorkspaceSchemaDDLLocked?: boolean | number
    maintenance?: ClientConfigMaintenanceModeGenqlSelection
    publicFeatureFlags?: PublicFeatureFlagGenqlSelection
    publicFunctionDomain?: boolean | number
    sentry?: SentryGenqlSelection
    serverUrl?: boolean | number
    signInPrefilled?: boolean | number
    support?: SupportGenqlSelection
    webPushVapidPublicKey?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ClientConfigMaintenanceModeGenqlSelection{
    endAt?: boolean | number
    link?: boolean | number
    startAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CollectionHashGenqlSelection{
    collectionName?: boolean | number
    hash?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CommandMenuItemGenqlSelection{
    applicationId?: boolean | number
    /** @deprecated Use availabilityNativePageKey instead. */
    availabilityCoreObjectName?: boolean | number
    availabilityNativePageKey?: boolean | number
    availabilityObjectMetadataId?: boolean | number
    availabilityType?: boolean | number
    conditionalAvailability?: boolean | number
    /** @deprecated Use conditionalAvailability instead */
    conditionalAvailabilityExpression?: boolean | number
    conditionalPinned?: boolean | number
    /** @deprecated Use conditionalPinned instead */
    conditionalPinnedExpression?: boolean | number
    coreWorkflowVersionId?: boolean | number
    createdAt?: boolean | number
    engineComponentKey?: boolean | number
    frontComponent?: FrontComponentGenqlSelection
    frontComponentId?: boolean | number
    hotKeys?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    isPinned?: boolean | number
    label?: boolean | number
    navigationTargetObjectMetadataId?: boolean | number
    pageLayoutId?: boolean | number
    payload?: CommandMenuItemPayloadGenqlSelection
    position?: boolean | number
    shortLabel?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    workflowVersionId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CommandMenuItemPayloadGenqlSelection{
    on_ObjectMetadataCommandMenuItemPayload?:ObjectMetadataCommandMenuItemPayloadGenqlSelection,
    on_PathCommandMenuItemPayload?:PathCommandMenuItemPayloadGenqlSelection,
    __typename?: boolean | number
}

export interface CompiledEmailDocumentHtmlGenqlSelection{
    html?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CompleteApplicationFileUploadsResultGenqlSelection{
    errors?: ApplicationFileCompletionErrorGenqlSelection
    files?: FileGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ConnectApplicationWithApiKeyInput {apiKey: Scalars['String'],applicationId: Scalars['UUID'],providerName: Scalars['String'],reconnectingConnectedAccountId?: (Scalars['UUID'] | null)}

export interface ConnectedAccountPublicDTOGenqlSelection{
    applicationId?: boolean | number
    archivedAt?: boolean | number
    authFailedAt?: boolean | number
    authFailedReason?: boolean | number
    connectionParameters?: PublicImapSmtpCaldavConnectionParametersGenqlSelection
    connectionProviderId?: boolean | number
    createdAt?: boolean | number
    handle?: boolean | number
    handleAliases?: boolean | number
    id?: boolean | number
    lastCredentialsRefreshedAt?: boolean | number
    lastSignedInAt?: boolean | number
    name?: boolean | number
    provider?: boolean | number
    scope?: boolean | number
    scopes?: boolean | number
    updatedAt?: boolean | number
    userWorkspaceId?: boolean | number
    /** @deprecated Use scope instead. */
    visibility?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ConnectedImapSmtpCaldavAccountGenqlSelection{
    connectionParameters?: ImapSmtpCaldavPublicConnectionParametersGenqlSelection
    handle?: boolean | number
    id?: boolean | number
    provider?: boolean | number
    userWorkspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ConnectionCheckResultGenqlSelection{
    connectedAccountId?: boolean | number
    result?: ApplicationHealthCheckResultGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ConnectionParametersInput {connectionSecurity?: (EmailConnectionSecurity | null),host: Scalars['String'],password?: (Scalars['String'] | null),port: Scalars['Float'],username?: (Scalars['String'] | null)}

export interface CreateAgentChatChannelInput {color?: (Scalars['String'] | null),icon?: (Scalars['String'] | null),name: Scalars['String'],roleIds: Scalars['UUID'][]}

export interface CreateAgentInput {avatarColor?: (Scalars['String'] | null),avatarFace?: (Scalars['String'] | null),avatarShape?: (Scalars['String'] | null),description?: (Scalars['String'] | null),humanReview?: (Scalars['JSON'] | null),icon?: (Scalars['String'] | null),isPrivate?: (Scalars['Boolean'] | null),label: Scalars['String'],modelConfiguration?: (Scalars['JSON'] | null),modelId: Scalars['String'],name?: (Scalars['String'] | null),prompt: Scalars['String'],responseFormat?: (Scalars['JSON'] | null),roleId?: (Scalars['UUID'] | null)}

export interface CreateApiKeyInput {expiresAt: Scalars['String'],name: Scalars['String'],revokedAt?: (Scalars['String'] | null),roleId: Scalars['UUID']}

export interface CreateAppMessageChannelInput {connectedAccountId: Scalars['UUID'],displayName?: (Scalars['String'] | null),handle: Scalars['String'],messagingProviderUniversalIdentifier?: (Scalars['UUID'] | null),participantHandleFieldUniversalIdentifier?: (Scalars['UUID'] | null),visibility: MessageChannelVisibility}

export interface CreateApplicationFileUploadsResultGenqlSelection{
    errors?: ApplicationFileUploadErrorGenqlSelection
    targets?: ApplicationFileUploadTargetGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CreateApplicationRegistrationGenqlSelection{
    applicationRegistration?: ApplicationRegistrationGenqlSelection
    clientSecret?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CreateApplicationRegistrationBillingPriceInput {amountCents: Scalars['Int'],applicationRegistrationId: Scalars['String'],freeQuantity?: (Scalars['Int'] | null),label: Scalars['String'],per?: (ApplicationBillingPriceUnit | null)}

export interface CreateApplicationRegistrationInput {name: Scalars['String'],oAuthRedirectUris?: (Scalars['String'][] | null),oAuthScopes?: (Scalars['String'][] | null),universalIdentifier?: (Scalars['String'] | null)}

export interface CreateApprovedAccessDomainInput {domain: Scalars['String'],email: Scalars['String']}

export interface CreateCalendarEventInput {addConferencing?: (Scalars['Boolean'] | null),attendees?: (Scalars['String'] | null),connectedAccountId: Scalars['String'],description?: (Scalars['String'] | null),endsAt: Scalars['String'],isFullDay?: (Scalars['Boolean'] | null),location?: (Scalars['String'] | null),recurrence?: (CalendarEventRecurrenceInput | null),sendInvitations?: (Scalars['Boolean'] | null),startsAt: Scalars['String'],timeZone?: (Scalars['String'] | null),title: Scalars['String']}

export interface CreateCalendarEventOutputGenqlSelection{
    calendarEventId?: boolean | number
    conferenceLink?: boolean | number
    error?: boolean | number
    iCalUid?: boolean | number
    success?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CreateCommandMenuItemInput {availabilityCoreObjectName?: (Scalars['String'] | null),availabilityNativePageKey?: (Scalars['String'] | null),availabilityObjectMetadataId?: (Scalars['UUID'] | null),availabilityType?: (CommandMenuItemAvailabilityType | null),conditionalAvailability?: (Scalars['JSON'] | null),conditionalAvailabilityExpression?: (Scalars['String'] | null),conditionalPinnedExpression?: (Scalars['String'] | null),coreWorkflowVersionId?: (Scalars['UUID'] | null),engineComponentKey: EngineComponentKey,frontComponentId?: (Scalars['UUID'] | null),hotKeys?: (Scalars['String'][] | null),icon?: (Scalars['String'] | null),isPinned?: (Scalars['Boolean'] | null),label: Scalars['String'],navigationTargetObjectMetadataId?: (Scalars['UUID'] | null),pageLayoutId?: (Scalars['UUID'] | null),payload?: (Scalars['JSON'] | null),position?: (Scalars['Float'] | null),shortLabel?: (Scalars['String'] | null),workflowVersionId?: (Scalars['UUID'] | null)}

export interface CreateEmailGroupChannelInput {displayName?: (Scalars['String'] | null),handle: Scalars['String']}

export interface CreateEmailGroupChannelOutputGenqlSelection{
    forwardingAddress?: boolean | number
    messageChannel?: MessageChannelGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CreateEmailingDomainInput {domain: Scalars['String']}

export interface CreateFieldInput {defaultValue?: (Scalars['JSON'] | null),description?: (Scalars['String'] | null),formula?: (Scalars['JSON'] | null),icon?: (Scalars['String'] | null),isActive?: (Scalars['Boolean'] | null),isAuditLogged?: (Scalars['Boolean'] | null),isLabelSyncedWithName?: (Scalars['Boolean'] | null),isNullable?: (Scalars['Boolean'] | null),isRemoteCreation?: (Scalars['Boolean'] | null),isSearchable?: (Scalars['Boolean'] | null),isSystem?: (Scalars['Boolean'] | null),isUIEditable?: (Scalars['Boolean'] | null),isUIReadOnly?: (Scalars['Boolean'] | null),isUnique?: (Scalars['Boolean'] | null),label: Scalars['String'],morphRelationsCreationPayload?: (Scalars['JSON'][] | null),name: Scalars['String'],objectMetadataId: Scalars['UUID'],options?: (Scalars['JSON'] | null),relationCreationPayload?: (Scalars['JSON'] | null),settings?: (Scalars['JSON'] | null),type: FieldMetadataType}

export interface CreateFrontComponentInput {builtComponentChecksum: Scalars['String'],builtComponentPath: Scalars['String'],componentName: Scalars['String'],description?: (Scalars['String'] | null),id?: (Scalars['UUID'] | null),name: Scalars['String'],sourceComponentPath: Scalars['String']}

export interface CreateIndexFieldInput {fieldMetadataId: Scalars['UUID'],subFieldName?: (Scalars['String'] | null)}

export interface CreateIndexInput {fields: CreateIndexFieldInput[],indexType: IndexType,objectMetadataId: Scalars['UUID']}

export interface CreateLogicFunctionFromSourceInput {description?: (Scalars['String'] | null),id?: (Scalars['UUID'] | null),name: Scalars['String'],serverRouteTriggerSettings?: (Scalars['JSON'] | null),source?: (Scalars['JSON'] | null),timeoutSeconds?: (Scalars['Float'] | null),toolTriggerSettings?: (Scalars['JSON'] | null),universalIdentifier?: (Scalars['UUID'] | null),workflowActionTriggerSettings?: (Scalars['JSON'] | null)}

export interface CreateMcpServerInput {connectionProviderId?: (Scalars['UUID'] | null),id?: (Scalars['UUID'] | null),isActive?: (Scalars['Boolean'] | null),label: Scalars['String'],name: Scalars['String'],signInScope?: (ConnectionProviderScope | null),url: Scalars['String']}

export interface CreateMessageSuppressionInput {emailAddress: Scalars['String'],unsubscribeTopicId?: (Scalars['UUID'] | null)}

export interface CreateNavigationMenuItemInput {agentChatChannelId?: (Scalars['UUID'] | null),agentId?: (Scalars['UUID'] | null),builtInSectionKey?: (Scalars['String'] | null),color?: (Scalars['String'] | null),conditionalAvailability?: (Scalars['JSON'] | null),folderId?: (Scalars['UUID'] | null),icon?: (Scalars['String'] | null),id?: (Scalars['UUID'] | null),inboxChannelId?: (Scalars['UUID'] | null),link?: (Scalars['String'] | null),name?: (Scalars['String'] | null),nativePageKey?: (Scalars['String'] | null),pageLayoutId?: (Scalars['UUID'] | null),parentId?: (Scalars['UUID'] | null),position?: (Scalars['Float'] | null),targetObjectMetadataId?: (Scalars['UUID'] | null),targetRecordId?: (Scalars['UUID'] | null),type: NavigationMenuItemType,userWorkspaceId?: (Scalars['UUID'] | null),viewId?: (Scalars['UUID'] | null),visibleItemLimit?: (Scalars['Int'] | null),workflowId?: (Scalars['UUID'] | null)}

export interface CreateObjectInput {color?: (Scalars['String'] | null),description?: (Scalars['String'] | null),icon?: (Scalars['String'] | null),isLabelSyncedWithName?: (Scalars['Boolean'] | null),isRemote?: (Scalars['Boolean'] | null),labelPlural: Scalars['String'],labelSingular: Scalars['String'],namePlural: Scalars['String'],nameSingular: Scalars['String'],primaryKeyColumnType?: (Scalars['String'] | null),primaryKeyFieldMetadataSettings?: (Scalars['JSON'] | null),shortcut?: (Scalars['String'] | null),skipNameField?: (Scalars['Boolean'] | null)}

export interface CreateOneFieldMetadataInput {
/** The record to create */
field: CreateFieldInput}

export interface CreateOneIndexInput {
/** The custom index to create */
index: CreateIndexInput}

export interface CreateOneObjectInput {
/** The object to create */
object: CreateObjectInput}

export interface CreatePageLayoutInput {isPrivate?: (Scalars['Boolean'] | null),name: Scalars['String'],objectMetadataId?: (Scalars['UUID'] | null),type?: (PageLayoutType | null)}

export interface CreatePageLayoutTabInput {conditionalAvailability?: (Scalars['JSON'] | null),layoutMode?: (PageLayoutTabLayoutMode | null),pageLayoutId: Scalars['UUID'],position?: (Scalars['Float'] | null),title: Scalars['String']}

export interface CreatePageLayoutWidgetInput {conditionalAvailability?: (Scalars['JSON'] | null),configuration: Scalars['JSON'],objectMetadataId?: (Scalars['UUID'] | null),pageLayoutTabId: Scalars['UUID'],position?: (Scalars['JSON'] | null),title: Scalars['String'],type: WidgetType}

export interface CreateRelatedRecordPathInput {firstFieldMetadataId?: (Scalars['UUID'] | null),isInherent?: (Scalars['Boolean'] | null),objectMetadataId?: (Scalars['UUID'] | null),secondFieldMetadataId?: (Scalars['UUID'] | null),thirdFieldMetadataId?: (Scalars['UUID'] | null)}

export interface CreateRoleInput {canAccessAllAgentChatChannels?: (Scalars['Boolean'] | null),
/** Applies to applications without their own role application entry: the role can use them with all their permissions */
canAccessAllApplications?: (Scalars['Boolean'] | null),canAccessAllInboxChannels?: (Scalars['Boolean'] | null),canAccessAllTools?: (Scalars['Boolean'] | null),canBeAssignedToAgents?: (Scalars['Boolean'] | null),canBeAssignedToApiKeys?: (Scalars['Boolean'] | null),canBeAssignedToUsers?: (Scalars['Boolean'] | null),canDestroyAllObjectRecords?: (Scalars['Boolean'] | null),canReadAllObjectRecords?: (Scalars['Boolean'] | null),canSoftDeleteAllObjectRecords?: (Scalars['Boolean'] | null),canUpdateAllObjectRecords?: (Scalars['Boolean'] | null),canUpdateAllSettings?: (Scalars['Boolean'] | null),description?: (Scalars['String'] | null),icon?: (Scalars['String'] | null),id?: (Scalars['String'] | null),label: Scalars['String']}

export interface CreateSkillInput {content: Scalars['String'],description?: (Scalars['String'] | null),icon?: (Scalars['String'] | null),id?: (Scalars['UUID'] | null),label: Scalars['String'],name: Scalars['String']}

export interface CreateTriggerInput {agentId?: (Scalars['UUID'] | null),isActive?: (Scalars['Boolean'] | null),logicFunctionId?: (Scalars['UUID'] | null),settings: Scalars['JSON'],targetSettings?: (Scalars['JSON'] | null),type: TriggerType}

export interface CreateUnsubscribeTopicInput {description?: (Scalars['String'] | null),name: Scalars['String'],visibility?: (UnsubscribeTopicVisibility | null)}

export interface CreateUsageLimitInput {burstValue?: (Scalars['BigInt'] | null),limitKind: Scalars['String'],limitValue: Scalars['BigInt'],operationType: UsageOperationType,periodCount: Scalars['Int'],periodUnit: Scalars['String'],resourceType: UsageResourceType,spenderId?: (Scalars['String'] | null),spenderType: Scalars['String'],unit: UsageUnit}

export interface CreateValidationRuleInput {description?: (Scalars['String'] | null),errorFieldMetadataId?: (Scalars['UUID'] | null),expression: Scalars['String'],icon?: (Scalars['String'] | null),isActive?: (Scalars['Boolean'] | null),message: Scalars['String'],name: Scalars['String'],objectMetadataId: Scalars['UUID']}

export interface CreateViewFieldGroupInput {id?: (Scalars['UUID'] | null),isCollapsedByDefault?: (Scalars['Boolean'] | null),isVisible?: (Scalars['Boolean'] | null),name: Scalars['String'],position?: (Scalars['Float'] | null),viewId: Scalars['UUID']}

export interface CreateViewFieldInput {aggregateOperation?: (AggregateOperations | null),conditionalAvailability?: (Scalars['JSON'] | null),fieldMetadataId: Scalars['UUID'],id?: (Scalars['UUID'] | null),isCanonical?: (Scalars['Boolean'] | null),isVisible?: (Scalars['Boolean'] | null),label?: (Scalars['String'] | null),position?: (Scalars['Float'] | null),relationScope?: (ViewFieldRelationScopeInput | null),relationTargetFieldMetadataId?: (Scalars['UUID'] | null),size?: (Scalars['Float'] | null),viewFieldGroupId?: (Scalars['UUID'] | null),viewId: Scalars['UUID']}

export interface CreateViewFilterGroupInput {id?: (Scalars['UUID'] | null),logicalOperator?: (ViewFilterGroupLogicalOperator | null),parentViewFilterGroupId?: (Scalars['UUID'] | null),positionInViewFilterGroup?: (Scalars['Float'] | null),viewId: Scalars['UUID']}

export interface CreateViewFilterInput {fieldMetadataId: Scalars['UUID'],id?: (Scalars['UUID'] | null),operand?: (ViewFilterOperand | null),positionInViewFilterGroup?: (Scalars['Float'] | null),relationTargetFieldMetadataId?: (Scalars['UUID'] | null),subFieldName?: (Scalars['String'] | null),value: Scalars['JSON'],viewFilterGroupId?: (Scalars['UUID'] | null),viewId: Scalars['UUID']}

export interface CreateViewGroupInput {fieldValue: Scalars['String'],id?: (Scalars['UUID'] | null),isVisible?: (Scalars['Boolean'] | null),position?: (Scalars['Float'] | null),viewId: Scalars['UUID']}

export interface CreateViewInput {anyFieldFilterValue?: (Scalars['String'] | null),calendarEndFieldMetadataId?: (Scalars['UUID'] | null),calendarFieldMetadataId?: (Scalars['UUID'] | null),calendarLayout?: (ViewCalendarLayout | null),groupLoadLimit?: (Scalars['Int'] | null),icon: Scalars['String'],id?: (Scalars['UUID'] | null),isCompact?: (Scalars['Boolean'] | null),isPrivate?: (Scalars['Boolean'] | null),kanbanAggregateOperation?: (AggregateOperations | null),kanbanAggregateOperationFieldMetadataId?: (Scalars['UUID'] | null),kanbanColumnWidth?: (Scalars['Int'] | null),key?: (ViewKey | null),listPinnedFieldMetadataId?: (Scalars['UUID'] | null),mainGroupByFieldMetadataId?: (Scalars['UUID'] | null),name: Scalars['String'],objectMetadataId: Scalars['UUID'],
/** Deprecated: Superseded by objectMetadata.openRecordIn and the workspace member preference; kept one release for API compatibility, no longer read by the frontend. */
openRecordIn?: (ViewOpenRecordIn | null),position?: (Scalars['Float'] | null),presetFilter?: (ViewPresetFilter | null),shouldDisplayGroupsAsTabs?: (Scalars['Boolean'] | null),shouldHideEmptyGroups?: (Scalars['Boolean'] | null),type?: (ViewType | null)}

export interface CreateViewSortInput {direction?: (ViewSortDirection | null),fieldMetadataId: Scalars['UUID'],id?: (Scalars['UUID'] | null),relationTargetFieldMetadataId?: (Scalars['UUID'] | null),subFieldName?: (Scalars['String'] | null),viewId: Scalars['UUID']}

export interface CreateWebhookInput {description?: (Scalars['String'] | null),id?: (Scalars['UUID'] | null),operations: Scalars['String'][],roleId: Scalars['UUID'],secret?: (Scalars['String'] | null),targetUrl: Scalars['String']}

export interface CreditUsedItemGenqlSelection{
    creditsUsed?: boolean | number
    icon?: boolean | number
    label?: boolean | number
    operation?: boolean | number
    resource?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface CursorPaging {
/** Paginate after opaque cursor */
after?: (Scalars['ConnectionCursor'] | null),
/** Paginate before opaque cursor */
before?: (Scalars['ConnectionCursor'] | null),
/** Paginate first */
first?: (Scalars['Int'] | null),
/** Paginate last */
last?: (Scalars['Int'] | null)}

export interface DeleteApplicationRegistrationBillingPriceInput {applicationRegistrationId: Scalars['String'],universalIdentifier: Scalars['String']}

export interface DeleteApprovedAccessDomainInput {id: Scalars['UUID']}

export interface DeleteOneFieldInput {
/** The id of the field to delete. */
id: Scalars['UUID']}

export interface DeleteOneIndexInput {
/** The id of the custom index to delete. */
id: Scalars['UUID']}

export interface DeleteOneObjectInput {
/** The id of the record to delete. */
id: Scalars['UUID']}

export interface DeleteSsoGenqlSelection{
    identityProviderId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface DeleteSsoInput {identityProviderId: Scalars['UUID']}

export interface DeleteTriggerInput {id: Scalars['UUID']}

export interface DeleteTwoFactorAuthenticationMethodGenqlSelection{
    /** Boolean that confirms query was dispatched */
    success?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface DeleteViewFieldGroupInput {
/** The id of the view field group to delete. */
id: Scalars['UUID']}

export interface DeleteViewFieldInput {
/** The id of the view field to delete. */
id: Scalars['UUID']}

export interface DeleteViewFilterInput {
/** The id of the view filter to delete. */
id: Scalars['UUID']}

export interface DeleteViewGroupInput {
/** The id of the view group to delete. */
id: Scalars['UUID']}

export interface DeleteViewSortInput {
/** The id of the view sort to delete. */
id: Scalars['UUID']}

export interface DeletedWorkspaceMemberGenqlSelection{
    avatarUrl?: boolean | number
    id?: boolean | number
    name?: FullNameGenqlSelection
    userEmail?: boolean | number
    userWorkspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface DestroyViewFieldGroupInput {
/** The id of the view field group to destroy. */
id: Scalars['UUID']}

export interface DestroyViewFieldInput {
/** The id of the view field to destroy. */
id: Scalars['UUID']}

export interface DestroyViewFilterInput {
/** The id of the view filter to destroy. */
id: Scalars['UUID']}

export interface DestroyViewGroupInput {
/** The id of the view group to destroy. */
id: Scalars['UUID']}

export interface DestroyViewSortInput {
/** The id of the view sort to destroy. */
id: Scalars['UUID']}

export interface DevelopmentApplicationGenqlSelection{
    id?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface DomainRecordGenqlSelection{
    key?: boolean | number
    status?: boolean | number
    type?: boolean | number
    validationType?: boolean | number
    value?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface DomainValidRecordsGenqlSelection{
    domain?: boolean | number
    id?: boolean | number
    isCustomDomainEnabled?: boolean | number
    records?: DomainRecordGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface DuplicatedDashboardGenqlSelection{
    createdAt?: boolean | number
    id?: boolean | number
    pageLayoutId?: boolean | number
    position?: boolean | number
    title?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface DuplicatedMessageListGenqlSelection{
    createdAt?: boolean | number
    description?: boolean | number
    id?: boolean | number
    memberCount?: boolean | number
    name?: boolean | number
    position?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EditSsoGenqlSelection{
    id?: boolean | number
    issuer?: boolean | number
    name?: boolean | number
    status?: boolean | number
    type?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EditSsoInput {id: Scalars['UUID'],status: SSOIdentityProviderStatus}

export interface EmailAccountConnectionParameters {CALDAV?: (ConnectionParametersInput | null),IMAP?: (ConnectionParametersInput | null),SMTP?: (ConnectionParametersInput | null),name?: (Scalars['String'] | null)}

export interface EmailPasswordResetLinkGenqlSelection{
    /** Boolean that confirms query was dispatched */
    success?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EmailThreadConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EmailingDomainGenqlSelection{
    createdAt?: boolean | number
    domain?: boolean | number
    id?: boolean | number
    status?: boolean | number
    tenantStatus?: boolean | number
    unsubscribeHostnameStatus?: boolean | number
    updatedAt?: boolean | number
    verificationRecords?: VerificationRecordGenqlSelection
    verifiedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EmailsConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EmitAppEventInput {event?: (Scalars['String'] | null),eventUniversalIdentifier?: (Scalars['String'] | null),id?: (Scalars['String'] | null),properties?: (Scalars['JSON'] | null)}

export interface EmitAppEventOutputGenqlSelection{
    id?: boolean | number
    occurredAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EnqueueJobInput {delayMs?: (Scalars['Int'] | null),jobId?: (Scalars['String'] | null),logicFunctionUniversalIdentifier: Scalars['String'],payload?: (Scalars['JSON'] | null),retryLimit?: (Scalars['Int'] | null)}

export interface EnqueueJobItemInput {jobId?: (Scalars['String'] | null),payload?: (Scalars['JSON'] | null)}

export interface EnqueueJobResultGenqlSelection{
    enqueued?: boolean | number
    jobId?: boolean | number
    logicFunctionUniversalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EnqueueJobsInput {delayMs?: (Scalars['Int'] | null),jobs?: (EnqueueJobItemInput[] | null),limiter?: (EnqueueJobsLimiterInput | null),logicFunctionUniversalIdentifier: Scalars['String'],payloads?: (Scalars['JSON'][] | null),retryLimit?: (Scalars['Int'] | null)}

export interface EnqueueJobsLimiterInput {durationMs: Scalars['Int'],max: Scalars['Int']}

export interface EnqueueJobsResultGenqlSelection{
    availableBytes?: boolean | number
    enqueued?: boolean | number
    enqueuedJobsCount?: boolean | number
    jobIds?: boolean | number
    jobs?: EnqueuedJobGenqlSelection
    logicFunctionUniversalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EnqueuedJobGenqlSelection{
    jobId?: boolean | number
    scheduledAt?: boolean | number
    sizeBytes?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EnterpriseLicenseInfoDTOGenqlSelection{
    expiresAt?: boolean | number
    isValid?: boolean | number
    licensee?: boolean | number
    subscriptionId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EnterpriseSubscriptionStatusDTOGenqlSelection{
    cancelAt?: boolean | number
    currentPeriodEnd?: boolean | number
    expiresAt?: boolean | number
    isCancellationScheduled?: boolean | number
    licensee?: boolean | number
    status?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EventLogDateRangeInput {end?: (Scalars['DateTime'] | null),start?: (Scalars['DateTime'] | null)}

export interface EventLogFieldFilterInput {field: Scalars['String'],operand: EventLogFilterOperand,values: Scalars['String'][]}

export interface EventLogFiltersInput {dateRange?: (EventLogDateRangeInput | null),eventType?: (Scalars['String'] | null),fieldFilters?: (EventLogFieldFilterInput[] | null),objectMetadataId?: (Scalars['String'] | null),recordId?: (Scalars['String'] | null),userWorkspaceId?: (Scalars['String'] | null)}

export interface EventLogPageInfoGenqlSelection{
    endCursor?: boolean | number
    hasNextPage?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EventLogQueryInput {after?: (Scalars['String'] | null),filters?: (EventLogFiltersInput | null),first?: (Scalars['Int'] | null),table: EventLogTable}

export interface EventLogQueryResultGenqlSelection{
    pageInfo?: EventLogPageInfoGenqlSelection
    records?: EventLogRecordGenqlSelection
    totalCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EventLogRecordGenqlSelection{
    event?: boolean | number
    isCustom?: boolean | number
    objectMetadataId?: boolean | number
    properties?: boolean | number
    recordId?: boolean | number
    timestamp?: boolean | number
    userId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EventMetadataGenqlSelection{
    applicationId?: boolean | number
    /** Whether the caller may add a trigger that listens to it */
    canStartTrigger?: boolean | number
    description?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    label?: boolean | number
    name?: boolean | number
    schema?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface EventSubscriptionGenqlSelection{
    eventStreamId?: boolean | number
    metadataEvents?: MetadataEventGenqlSelection
    objectRecordEventsWithQueryIds?: ObjectRecordEventWithQueryIdsGenqlSelection
    queueJobEvents?: JobStatusGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ExecuteOneLogicFunctionInput {
/** Id of the logic function to execute */
id: Scalars['UUID'],
/** Payload in JSON format */
payload: Scalars['JSON']}

export interface ExportQueryResultsInput {query: Scalars['String'],variables?: (Scalars['JSON'] | null)}

export interface FeatureFlagGenqlSelection{
    key?: boolean | number
    value?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FieldGenqlSelection{
    applicationId?: boolean | number
    createdAt?: boolean | number
    defaultValue?: boolean | number
    description?: boolean | number
    disabledFieldPermissionActions?: boolean | number
    formula?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    isAuditLogged?: boolean | number
    isLabelSyncedWithName?: boolean | number
    isNullable?: boolean | number
    isSearchable?: boolean | number
    isSystem?: boolean | number
    isSystemSideEffect?: boolean | number
    isUIEditable?: boolean | number
    /** @deprecated Use isUIEditable */
    isUIReadOnly?: boolean | number
    isUnique?: boolean | number
    label?: boolean | number
    morphId?: boolean | number
    morphRelations?: RelationGenqlSelection
    name?: boolean | number
    object?: ObjectGenqlSelection
    objectMetadataId?: boolean | number
    options?: boolean | number
    relation?: RelationGenqlSelection
    settings?: boolean | number
    type?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FieldConfigurationGenqlSelection{
    configurationType?: boolean | number
    fieldDisplayMode?: boolean | number
    fieldMetadataId?: boolean | number
    isUIEditable?: boolean | number
    nestedRelationFieldMetadataId?: boolean | number
    viewId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FieldConnectionGenqlSelection{
    /** Array of edges. */
    edges?: FieldEdgeGenqlSelection
    /** Paging information */
    pageInfo?: PageInfoGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FieldEdgeGenqlSelection{
    /** Cursor for this node. */
    cursor?: boolean | number
    /** The node containing the Field */
    node?: FieldGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FieldFilter {and?: (FieldFilter[] | null),id?: (UUIDFilterComparison | null),isActive?: (BooleanFieldComparison | null),isSystem?: (BooleanFieldComparison | null),isUIEditable?: (BooleanFieldComparison | null),isUIReadOnly?: (BooleanFieldComparison | null),objectMetadataId?: (UUIDFilterComparison | null),or?: (FieldFilter[] | null)}

export interface FieldPermissionGenqlSelection{
    canReadFieldValue?: boolean | number
    canUpdateFieldValue?: boolean | number
    fieldMetadataId?: boolean | number
    id?: boolean | number
    objectMetadataId?: boolean | number
    roleId?: boolean | number
    rowLevelPermissionPredicateGroupId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FieldPermissionInput {canReadFieldValue?: (Scalars['Boolean'] | null),canUpdateFieldValue?: (Scalars['Boolean'] | null),fieldMetadataId: Scalars['UUID'],objectMetadataId: Scalars['UUID'],rowLevelPermissionPredicateGroupId?: (Scalars['UUID'] | null)}

export interface FieldRichTextConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FieldsConfigurationGenqlSelection{
    configurationType?: boolean | number
    newFieldDefaultVisibility?: boolean | number
    shouldAllowUserToSeeHiddenFields?: boolean | number
    viewId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FileGenqlSelection{
    createdAt?: boolean | number
    id?: boolean | number
    path?: boolean | number
    size?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FileAttachmentInput {filename: Scalars['String'],id: Scalars['UUID']}

export interface FileUploadTargetGenqlSelection{
    contentType?: boolean | number
    expiresAt?: boolean | number
    fileId?: boolean | number
    uploadUrl?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FileWithSignedUrlGenqlSelection{
    createdAt?: boolean | number
    id?: boolean | number
    path?: boolean | number
    size?: boolean | number
    url?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FilesConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FindAvailableSSOIDPGenqlSelection{
    id?: boolean | number
    issuer?: boolean | number
    name?: boolean | number
    status?: boolean | number
    type?: boolean | number
    workspace?: WorkspaceNameAndIdGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FindMessageSuppressionsInput {limit: Scalars['Int'],offset: Scalars['Int'],reason?: (MessageSuppressionReason | null),searchTerm?: (Scalars['String'] | null),unsubscribeTopicId?: (Scalars['UUID'] | null)}

export interface FormFieldConfigurationGenqlSelection{
    configurationType?: boolean | number
    fieldMetadataId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FrontComponentGenqlSelection{
    applicationFunctionsBaseUrl?: boolean | number
    applicationGrantedCapabilities?: boolean | number
    applicationGrantedIframeMediaPermissions?: IframeMediaPermissionGenqlSelection
    applicationId?: boolean | number
    applicationName?: boolean | number
    /** @deprecated Use generateFrontComponentApplicationTokenPair */
    applicationTokenPair?: ApplicationTokenPairGenqlSelection
    applicationVariables?: boolean | number
    builtComponentChecksum?: boolean | number
    builtComponentPath?: boolean | number
    componentName?: boolean | number
    createdAt?: boolean | number
    description?: boolean | number
    frontComponentSharedDependenciesChecksum?: boolean | number
    id?: boolean | number
    isHeadless?: boolean | number
    name?: boolean | number
    sourceComponentPath?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    usesSdkClient?: boolean | number
    widgetAvailability?: FrontComponentWidgetAvailabilityGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FrontComponentConfigurationGenqlSelection{
    configurationType?: boolean | number
    frontComponentId?: boolean | number
    headerCommandMenuItemUniversalIdentifiers?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FrontComponentWidgetAvailabilityGenqlSelection{
    objectMetadataId?: boolean | number
    pageLayoutType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface FullNameGenqlSelection{
    firstName?: boolean | number
    lastName?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface GenerateInput {input: RunAgentMessageInput[],instructions?: (Scalars['String'] | null),modelId?: (Scalars['String'] | null),responseFormat?: (Scalars['JSON'] | null),runId?: (Scalars['UUID'] | null),scope?: (Scalars['JSON'] | null)}

export interface GenerateResultGenqlSelection{
    error?: boolean | number
    object?: boolean | number
    runId?: boolean | number
    success?: boolean | number
    text?: boolean | number
    usage?: AiRunUsageGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface GetApiKeyInput {id: Scalars['UUID']}

export interface GetAuthorizationUrlForSSOGenqlSelection{
    authorizationURL?: boolean | number
    id?: boolean | number
    type?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface GetAuthorizationUrlForSSOInput {identityProviderId: Scalars['UUID'],workspaceInviteHash?: (Scalars['String'] | null),workspacePersonalInviteToken?: (Scalars['String'] | null)}

export interface GettingStartedProgressGenqlSelection{
    completedStepActionKeys?: boolean | number
    isHidden?: boolean | number
    selectedStepActionKey?: boolean | number
    snoozedUntil?: boolean | number
    steps?: GettingStartedStepDefinitionGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface GettingStartedStepDefinitionGenqlSelection{
    actionKey?: boolean | number
    description?: boolean | number
    doneChatThreadId?: boolean | number
    doneDescription?: boolean | number
    doneTitle?: boolean | number
    doneWorkflowId?: boolean | number
    icon?: boolean | number
    iconColor?: boolean | number
    kind?: boolean | number
    prompt?: boolean | number
    promptLabel?: boolean | number
    title?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface GettingStartedWorkflowGenqlSelection{
    versionId?: boolean | number
    workflowId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface GettingStartedWorkflowPreviewGenqlSelection{
    actions?: GettingStartedWorkflowPreviewActionGenqlSelection
    stepActionKey?: boolean | number
    trigger?: GettingStartedWorkflowPreviewTriggerGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface GettingStartedWorkflowPreviewActionGenqlSelection{
    title?: boolean | number
    type?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface GettingStartedWorkflowPreviewTriggerGenqlSelection{
    databaseEventAction?: boolean | number
    title?: boolean | number
    type?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface GrantApplicationCapabilitiesInput {applicationId: Scalars['UUID'],capabilities: Scalars['String'][]}

export interface GridPositionGenqlSelection{
    column?: boolean | number
    columnSpan?: boolean | number
    row?: boolean | number
    rowSpan?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface IframeConfigurationGenqlSelection{
    configurationType?: boolean | number
    url?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface IframeMediaPermissionGenqlSelection{
    camera?: boolean | number
    microphone?: boolean | number
    origin?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface IframeMediaPermissionInput {camera: Scalars['Boolean'],microphone: Scalars['Boolean'],origin: Scalars['String']}

export interface ImapSmtpCaldavConnectionSuccessGenqlSelection{
    connectedAccountId?: boolean | number
    success?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ImapSmtpCaldavPublicConnectionParametersGenqlSelection{
    CALDAV?: ImapSmtpCaldavPublicConnectionParamsGenqlSelection
    IMAP?: ImapSmtpCaldavPublicConnectionParamsGenqlSelection
    SMTP?: ImapSmtpCaldavPublicConnectionParamsGenqlSelection
    name?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ImapSmtpCaldavPublicConnectionParamsGenqlSelection{
    connectionSecurity?: boolean | number
    host?: boolean | number
    port?: boolean | number
    username?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ImpersonateGenqlSelection{
    loginToken?: AuthTokenGenqlSelection
    workspace?: WorkspaceUrlsAndIdGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface InboxAttentionGenqlSelection{
    channels?: InboxChannelAttentionGenqlSelection
    directMessages?: InboxDirectMessageAttentionGenqlSelection
    total?: InboxAttentionCountGenqlSelection
    triage?: InboxAttentionCountGenqlSelection
    triageCounts?: InboxTriageCountsGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface InboxAttentionCountGenqlSelection{
    count?: boolean | number
    level?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface InboxAttentionPreferencesGenqlSelection{
    member?: InboxPreferenceGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface InboxChannelAttentionGenqlSelection{
    channelId?: boolean | number
    count?: boolean | number
    level?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface InboxDirectMessageAttentionGenqlSelection{
    level?: boolean | number
    threadId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface InboxPreferenceGenqlSelection{
    badge?: boolean | number
    key?: boolean | number
    push?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface InboxPreferenceInput {badge?: (InboxAttentionLevel | null),key: InboxPreferenceKey,push?: (Scalars['Boolean'] | null)}

export interface InboxThreadRecordInput {objectNameSingular: Scalars['String'],recordId: Scalars['UUID'],threadId: Scalars['UUID']}

export interface InboxTriageCountsGenqlSelection{
    assignedCount?: boolean | number
    assignedToMeCount?: boolean | number
    mentionedCount?: boolean | number
    needsInputCount?: boolean | number
    openCount?: boolean | number
    unassignedCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface IndexGenqlSelection{
    applicationId?: boolean | number
    createdAt?: boolean | number
    id?: boolean | number
    indexFieldMetadataList?: IndexFieldGenqlSelection
    indexType?: boolean | number
    indexWhereClause?: boolean | number
    /** @deprecated Derived from applicationId and removed in 2.54: compare applicationId with the workspace custom application instead. */
    isCustom?: boolean | number
    isSystemSideEffect?: boolean | number
    isUnique?: boolean | number
    name?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface IndexEdgeGenqlSelection{
    /** Cursor for this node. */
    cursor?: boolean | number
    /** The node containing the Index */
    node?: IndexGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface IndexFieldGenqlSelection{
    createdAt?: boolean | number
    fieldMetadataId?: boolean | number
    id?: boolean | number
    order?: boolean | number
    subFieldName?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface IndexFilter {and?: (IndexFilter[] | null),id?: (UUIDFilterComparison | null),isCustom?: (BooleanFieldComparison | null),or?: (IndexFilter[] | null)}

export interface IngestAppMessagesInput {messageChannelId: Scalars['UUID'],messages: AppMessageInput[]}

export interface IngestAppMessagesOutputGenqlSelection{
    messages?: IngestedAppMessageGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface IngestedAppMessageGenqlSelection{
    externalId?: boolean | number
    hasAttachments?: boolean | number
    messageId?: boolean | number
    messageThreadId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface InitiateTwoFactorAuthenticationProvisioningGenqlSelection{
    uri?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface InvalidatePasswordGenqlSelection{
    /** Boolean that confirms query was dispatched */
    success?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface InviteSuggestionGenqlSelection{
    displayName?: boolean | number
    email?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface JobStatusGenqlSelection{
    attemptsMade?: boolean | number
    enqueuedAt?: boolean | number
    failedReason?: boolean | number
    finishedAt?: boolean | number
    jobId?: boolean | number
    progress?: boolean | number
    scheduledAt?: boolean | number
    startedAt?: boolean | number
    state?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface LineChartConfigurationGenqlSelection{
    aggregateFieldMetadataId?: boolean | number
    aggregateOperation?: boolean | number
    axisNameDisplay?: boolean | number
    color?: boolean | number
    configurationType?: boolean | number
    description?: boolean | number
    displayDataLabel?: boolean | number
    displayLegend?: boolean | number
    filter?: boolean | number
    firstDayOfTheWeek?: boolean | number
    isCumulative?: boolean | number
    isStacked?: boolean | number
    numberFormat?: boolean | number
    omitNullValues?: boolean | number
    primaryAxisDateGranularity?: boolean | number
    primaryAxisGroupByFieldMetadataId?: boolean | number
    primaryAxisGroupBySubFieldName?: boolean | number
    primaryAxisManualSortOrder?: boolean | number
    primaryAxisOrderBy?: boolean | number
    rangeMax?: boolean | number
    rangeMin?: boolean | number
    secondaryAxisGroupByDateGranularity?: boolean | number
    secondaryAxisGroupByFieldMetadataId?: boolean | number
    secondaryAxisGroupBySubFieldName?: boolean | number
    secondaryAxisManualSortOrder?: boolean | number
    secondaryAxisOrderBy?: boolean | number
    splitMultiValueFields?: boolean | number
    timezone?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface LineChartDataGenqlSelection{
    formattedToRawLookup?: boolean | number
    hasTooManyGroups?: boolean | number
    series?: LineChartSeriesGenqlSelection
    showDataLabels?: boolean | number
    showLegend?: boolean | number
    xAxisLabel?: boolean | number
    yAxisLabel?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface LineChartDataInput {configuration: Scalars['JSON'],objectMetadataId: Scalars['UUID'],pageFilterValues?: (PageFilterValueInput[] | null),widgetId?: (Scalars['UUID'] | null)}

export interface LineChartDataPointGenqlSelection{
    x?: boolean | number
    y?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface LineChartSeriesGenqlSelection{
    data?: LineChartDataPointGenqlSelection
    key?: boolean | number
    label?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ListAppConnectionsInput {providerName?: (Scalars['String'] | null),scope?: (ConnectedAccountScope | null),userWorkspaceId?: (Scalars['String'] | null),visibility?: (Scalars['String'] | null)}

export interface ListAppMessageChannelsInput {connectedAccountId?: (Scalars['UUID'] | null)}

export interface ListAppMessageFoldersInput {messageChannelId?: (Scalars['UUID'] | null)}

export interface LocationGenqlSelection{
    lat?: boolean | number
    lng?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface LogicFunctionGenqlSelection{
    applicationId?: boolean | number
    canRunOnDemand?: boolean | number
    createdAt?: boolean | number
    description?: boolean | number
    executionMode?: boolean | number
    handlerName?: boolean | number
    id?: boolean | number
    name?: boolean | number
    runtime?: boolean | number
    serverRouteTriggerSettings?: boolean | number
    sourceHandlerPath?: boolean | number
    timeoutSeconds?: boolean | number
    toolTriggerSettings?: boolean | number
    triggerTypes?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    workflowActionTriggerSettings?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface LogicFunctionExecutionResultGenqlSelection{
    /** Execution result in JSON format */
    data?: boolean | number
    /** Execution duration in milliseconds */
    duration?: boolean | number
    /** Execution error in JSON format */
    error?: boolean | number
    /** Execution Logs */
    logs?: boolean | number
    /** Execution status */
    status?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface LogicFunctionIdInput {
/** The id of the function. */
id: Scalars['ID']}

export interface LogicFunctionLogsGenqlSelection{
    /** Execution Logs */
    logs?: boolean | number
    name?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface LogicFunctionLogsInput {applicationId?: (Scalars['UUID'] | null),applicationUniversalIdentifier?: (Scalars['UUID'] | null),id?: (Scalars['UUID'] | null),name?: (Scalars['String'] | null),universalIdentifier?: (Scalars['UUID'] | null)}

export interface LoginTokenGenqlSelection{
    loginToken?: AuthTokenGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MarkAppChannelThreadAsReadInput {messageChannelId: Scalars['UUID'],messageThreadId: Scalars['UUID']}

export interface MarketplaceAppGenqlSelection{
    author?: boolean | number
    categories?: boolean | number
    /** @deprecated Use categories instead */
    category?: boolean | number
    connectUrl?: boolean | number
    description?: boolean | number
    hasMcpServers?: boolean | number
    id?: boolean | number
    isListed?: boolean | number
    logoUrl?: boolean | number
    name?: boolean | number
    sourcePackage?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MarketplaceAppDetailGenqlSelection{
    aboutDescription?: boolean | number
    author?: boolean | number
    billingPrices?: ApplicationBillingPriceGenqlSelection
    billsCredits?: boolean | number
    categories?: boolean | number
    /** @deprecated Use categories instead */
    category?: boolean | number
    connectUrl?: boolean | number
    content?: ApplicationContentGenqlSelection
    defaultRole?: boolean | number
    defaultRoleUniversalIdentifier?: boolean | number
    description?: boolean | number
    emailSupport?: boolean | number
    galleryImages?: boolean | number
    id?: boolean | number
    installCount?: boolean | number
    isListed?: boolean | number
    issueReportUrl?: boolean | number
    latestAvailableVersion?: boolean | number
    logoUrl?: boolean | number
    /** @deprecated Use the explicit MarketplaceAppDetail fields (description, author, defaultRole, ...) instead */
    manifest?: boolean | number
    name?: boolean | number
    objects?: MarketplaceAppObjectGenqlSelection
    planPriceInclusions?: ApplicationPlanPriceInclusionGenqlSelection
    pricingDescription?: boolean | number
    requestedCapabilities?: boolean | number
    requestedIframeMediaPermissions?: IframeMediaPermissionGenqlSelection
    /** @deprecated Use defaultRole instead */
    roles?: MarketplaceAppRoleGenqlSelection
    /** @deprecated Use galleryImages instead */
    screenshots?: boolean | number
    sourcePackage?: boolean | number
    sourceType?: boolean | number
    termsUrl?: boolean | number
    universalIdentifier?: boolean | number
    websiteUrl?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MarketplaceAppObjectGenqlSelection{
    labelPlural?: boolean | number
    labelSingular?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MarketplaceAppRoleGenqlSelection{
    applicationPermissions?: MarketplaceAppRoleApplicationPermissionGenqlSelection
    canAccessAllApplications?: boolean | number
    canAccessAllInboxChannels?: boolean | number
    canAccessAllTools?: boolean | number
    canDestroyAllObjectRecords?: boolean | number
    canReadAllObjectRecords?: boolean | number
    canSoftDeleteAllObjectRecords?: boolean | number
    canUpdateAllObjectRecords?: boolean | number
    canUpdateAllSettings?: boolean | number
    description?: boolean | number
    fieldPermissions?: MarketplaceAppRoleFieldPermissionGenqlSelection
    icon?: boolean | number
    label?: boolean | number
    objectPermissions?: MarketplaceAppRoleObjectPermissionGenqlSelection
    permissionFlagUniversalIdentifiers?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MarketplaceAppRoleApplicationPermissionGenqlSelection{
    applicationUniversalIdentifier?: boolean | number
    canAccessAllPermissionFlags?: boolean | number
    canAccessApplication?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MarketplaceAppRoleFieldPermissionGenqlSelection{
    canReadFieldValue?: boolean | number
    canUpdateFieldValue?: boolean | number
    fieldUniversalIdentifier?: boolean | number
    objectUniversalIdentifier?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MarketplaceAppRoleObjectPermissionGenqlSelection{
    canDestroyObjectRecords?: boolean | number
    canReadObjectRecords?: boolean | number
    canSoftDeleteObjectRecords?: boolean | number
    canUpdateObjectRecords?: boolean | number
    objectUniversalIdentifier?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface McpServerGenqlSelection{
    applicationId?: boolean | number
    connectionProviderId?: boolean | number
    createdAt?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    label?: boolean | number
    name?: boolean | number
    signInScope?: boolean | number
    tools?: McpServerToolGenqlSelection
    toolsSyncError?: boolean | number
    toolsSyncedAt?: boolean | number
    updatedAt?: boolean | number
    url?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface McpServerToolGenqlSelection{
    annotations?: boolean | number
    description?: boolean | number
    inputSchema?: boolean | number
    name?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MessageCampaignBodyConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MessageCampaignDetailsConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MessageCampaignSendBlockerDTOGenqlSelection{
    code?: boolean | number
    message?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MessageChannelGenqlSelection{
    canStartConversation?: boolean | number
    connectedAccount?: ConnectedAccountPublicDTOGenqlSelection
    connectedAccountId?: boolean | number
    contactAutoCreationPolicy?: boolean | number
    createdAt?: boolean | number
    displayName?: boolean | number
    excludeGroupEmails?: boolean | number
    excludeNonProfessionalEmails?: boolean | number
    handle?: boolean | number
    id?: boolean | number
    importProgress?: boolean | number
    isContactAutoCreationEnabled?: boolean | number
    isSyncEnabled?: boolean | number
    messageFolderImportPolicy?: boolean | number
    messagingProviderUniversalIdentifier?: boolean | number
    participantHandleFieldUniversalIdentifier?: boolean | number
    pendingGroupEmailsAction?: boolean | number
    syncStage?: boolean | number
    syncStageStartedAt?: boolean | number
    syncStatus?: boolean | number
    syncedAt?: boolean | number
    throttleFailureCount?: boolean | number
    throttleRetryAfter?: boolean | number
    type?: boolean | number
    updatedAt?: boolean | number
    visibility?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MessageFolderGenqlSelection{
    createdAt?: boolean | number
    externalId?: boolean | number
    id?: boolean | number
    isSentFolder?: boolean | number
    isSynced?: boolean | number
    messageChannelId?: boolean | number
    name?: boolean | number
    parentFolderId?: boolean | number
    pendingSyncAction?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MessageSuppressionGenqlSelection{
    createdAt?: boolean | number
    emailAddress?: boolean | number
    id?: boolean | number
    reason?: boolean | number
    source?: boolean | number
    unsubscribeTopicId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MessageSuppressionListGenqlSelection{
    records?: MessageSuppressionGenqlSelection
    totalCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MetadataEventGenqlSelection{
    metadataName?: boolean | number
    properties?: ObjectRecordEventPropertiesGenqlSelection
    recordId?: boolean | number
    type?: boolean | number
    updatedCollectionHash?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MetadataShareDTOGenqlSelection{
    accessLevel?: boolean | number
    id?: boolean | number
    principalId?: boolean | number
    principalType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MetadataSharingDTOGenqlSelection{
    roles?: MetadataSharingRoleDTOGenqlSelection
    shares?: MetadataShareDTOGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MetadataSharingRoleDTOGenqlSelection{
    id?: boolean | number
    label?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MetadataTranslationGenqlSelection{
    canonicalValue?: boolean | number
    locale?: boolean | number
    metadataName?: boolean | number
    objectMetadataId?: boolean | number
    property?: boolean | number
    provenance?: boolean | number
    recordId?: boolean | number
    sourceValue?: boolean | number
    value?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MetadataTranslationOverrideInput {locale: Scalars['String'],property: Scalars['String'],value?: (Scalars['String'] | null)}

export interface MetadataTranslationsInput {fieldMetadataId?: (Scalars['UUID'] | null),locale?: (Scalars['String'] | null),objectMetadataId?: (Scalars['UUID'] | null)}

export interface MinimalMetadataGenqlSelection{
    collectionHashes?: CollectionHashGenqlSelection
    objectMetadataItems?: MinimalObjectMetadataGenqlSelection
    views?: MinimalViewGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MinimalObjectMetadataGenqlSelection{
    color?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    isRemote?: boolean | number
    isSystem?: boolean | number
    labelPlural?: boolean | number
    labelSingular?: boolean | number
    namePlural?: boolean | number
    nameSingular?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MinimalViewGenqlSelection{
    icon?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    isPrivate?: boolean | number
    key?: boolean | number
    name?: boolean | number
    objectMetadataId?: boolean | number
    position?: boolean | number
    type?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface MutationGenqlSelection{
    acceptOAuthClientInstallRequest?: { __args: {id: Scalars['UUID']} }
    activateSkill?: (SkillGenqlSelection & { __args: {id: Scalars['UUID']} })
    activateWorkspace?: (WorkspaceGenqlSelection & { __args: {data: ActivateWorkspaceInput} })
    addAgentChatMessageReaction?: (AgentMessageReactionSummaryGenqlSelection & { __args: {emoji: Scalars['String'], messageId: Scalars['UUID']} })
    addAgentChatThreadParticipants?: { __args: {input: AddAgentChatThreadParticipantsInput} }
    addQueryToEventStream?: { __args: {input: AddQuerySubscriptionInput} }
    approveApplicationIframeMediaPermissions?: (ApplicationGenqlSelection & { __args: {applicationId: Scalars['UUID'], approvedIframeMediaPermissions: IframeMediaPermissionInput[]} })
    approveApplicationPendingPermissions?: (ApplicationGenqlSelection & { __args: {applicationId: Scalars['UUID'], applicationVersion: Scalars['String']} })
    archiveInboxThread?: { __args: {input: ArchiveInboxThreadInput} }
    assignAgentChatThread?: { __args: {assigneeWorkspaceMemberId?: (Scalars['UUID'] | null), threadId: Scalars['UUID']} }
    /** Assigns up to 200 threads and returns the number skipped. */
    assignAgentChatThreads?: { __args: {assigneeWorkspaceMemberId?: (Scalars['UUID'] | null), threadIds: Scalars['UUID'][]} }
    assignRoleToAgent?: { __args: {agentId: Scalars['UUID'], roleId: Scalars['UUID']} }
    assignRoleToApiKey?: { __args: {apiKeyId: Scalars['UUID'], roleId: Scalars['UUID']} }
    attachRecordToInboxThread?: { __args: {input: InboxThreadRecordInput} }
    authorizeApp?: (AuthorizeAppGenqlSelection & { __args: {clientId: Scalars['String'], codeChallenge?: (Scalars['String'] | null), issuer?: (Scalars['String'] | null), redirectUrl: Scalars['String'], resource?: (Scalars['String'] | null), scope?: (Scalars['String'] | null), state?: (Scalars['String'] | null)} })
    cancelMessageCampaign?: (CancelMessageCampaignOutputDTOGenqlSelection & { __args: {input: CancelMessageCampaignInput} })
    cancelSwitchBillingInterval?: BillingUpdateGenqlSelection
    cancelSwitchBillingPlan?: BillingUpdateGenqlSelection
    cancelSwitchResourceCreditPrice?: BillingUpdateGenqlSelection
    checkCustomDomainValidRecords?: DomainValidRecordsGenqlSelection
    checkPublicDomainValidRecords?: (DomainValidRecordsGenqlSelection & { __args: {domain: Scalars['String']} })
    checkoutSession?: (BillingSessionGenqlSelection & { __args: {plan: BillingPlanKey, recurringInterval: SubscriptionInterval, requirePaymentMethod: Scalars['Boolean'], successUrlPath?: (Scalars['String'] | null)} })
    claimApplicationRegistrationOwnership?: (ApplicationRegistrationGenqlSelection & { __args: {applicationRegistrationId: Scalars['String']} })
    completeAppTarballUpload?: (ApplicationRegistrationGenqlSelection & { __args: {fileId: Scalars['UUID']} })
    completeApplicationFileUploads?: (CompleteApplicationFileUploadsResultGenqlSelection & { __args: {applicationUniversalIdentifier: Scalars['String'], fileIds: Scalars['UUID'][]} })
    completeFileUpload?: (FileWithSignedUrlGenqlSelection & { __args: {fileId: Scalars['String']} })
    completeNewWorkspaceLogoUpload?: (FileWithSignedUrlGenqlSelection & { __args: {fileId: Scalars['String'], workspaceId: Scalars['String']} })
    completeWorkspaceLogoUpload?: (FileWithSignedUrlGenqlSelection & { __args: {fileId: Scalars['String']} })
    completeWorkspaceMemberProfilePictureUpload?: (FileWithSignedUrlGenqlSelection & { __args: {fileId: Scalars['String']} })
    connectApplicationWithApiKey?: { __args: {input: ConnectApplicationWithApiKeyInput} }
    createAgentChatChannel?: (AgentChatChannelGenqlSelection & { __args: {input: CreateAgentChatChannelInput} })
    createApiKey?: (ApiKeyGenqlSelection & { __args: {input: CreateApiKeyInput} })
    createAppMessageChannel?: (MessageChannelGenqlSelection & { __args: {input: CreateAppMessageChannelInput} })
    createApplicationFileUploads?: (CreateApplicationFileUploadsResultGenqlSelection & { __args: {applicationUniversalIdentifier: Scalars['String'], files: ApplicationFileUploadRequestInput[]} })
    createApplicationRegistration?: (CreateApplicationRegistrationGenqlSelection & { __args: {input: CreateApplicationRegistrationInput} })
    createApplicationRegistrationBillingPrice?: (ApplicationRegistrationGenqlSelection & { __args: {input: CreateApplicationRegistrationBillingPriceInput} })
    createApprovedAccessDomain?: (ApprovedAccessDomainGenqlSelection & { __args: {input: CreateApprovedAccessDomainInput} })
    createBillingPaymentMethodSetupIntent?: BillingPaymentIntentGenqlSelection
    createCalendarEvent?: (CreateCalendarEventOutputGenqlSelection & { __args: {input: CreateCalendarEventInput} })
    createChatThread?: (AgentChatThreadGenqlSelection & { __args?: {channelId?: (Scalars['UUID'] | null)} })
    createCommandMenuItem?: (CommandMenuItemGenqlSelection & { __args: {input: CreateCommandMenuItemInput} })
    createDevelopmentApplication?: (DevelopmentApplicationGenqlSelection & { __args: {name: Scalars['String'], universalIdentifier: Scalars['String']} })
    createEmailGroupChannel?: (CreateEmailGroupChannelOutputGenqlSelection & { __args: {input: CreateEmailGroupChannelInput} })
    createEmailingDomain?: (EmailingDomainGenqlSelection & { __args: {input: CreateEmailingDomainInput} })
    createFileUpload?: (FileUploadTargetGenqlSelection & { __args: {fieldMetadataId?: (Scalars['String'] | null), fieldMetadataUniversalIdentifier?: (Scalars['String'] | null), fileFolder: FileFolder, filename: Scalars['String'], size: Scalars['Float']} })
    createFrontComponent?: (FrontComponentGenqlSelection & { __args: {input: CreateFrontComponentInput} })
    createManyNavigationMenuItems?: (NavigationMenuItemGenqlSelection & { __args: {inputs: CreateNavigationMenuItemInput[]} })
    createManyViewFieldGroups?: (ViewFieldGroupGenqlSelection & { __args: {inputs: CreateViewFieldGroupInput[]} })
    createManyViewFields?: (ViewFieldGenqlSelection & { __args: {inputs: CreateViewFieldInput[]} })
    createManyViewGroups?: (ViewGroupGenqlSelection & { __args: {inputs: CreateViewGroupInput[]} })
    createMcpServer?: (McpServerGenqlSelection & { __args: {input: CreateMcpServerInput} })
    createMessageSuppression?: (MessageSuppressionGenqlSelection & { __args: {input: CreateMessageSuppressionInput} })
    createNavigationMenuItem?: (NavigationMenuItemGenqlSelection & { __args: {input: CreateNavigationMenuItemInput} })
    createNewWorkspaceLogoUpload?: (FileUploadTargetGenqlSelection & { __args: {filename: Scalars['String'], size: Scalars['Float'], workspaceId: Scalars['String']} })
    createOIDCIdentityProvider?: (SetupSsoGenqlSelection & { __args: {input: SetupOIDCSsoInput} })
    createObjectEvent?: (AnalyticsGenqlSelection & { __args: {event: Scalars['String'], objectMetadataId: Scalars['UUID'], properties?: (Scalars['JSON'] | null), recordId: Scalars['UUID']} })
    createOneAgent?: (AgentGenqlSelection & { __args: {input: CreateAgentInput} })
    createOneField?: (FieldGenqlSelection & { __args: {input: CreateOneFieldMetadataInput} })
    createOneIndex?: (IndexGenqlSelection & { __args: {input: CreateOneIndexInput} })
    createOneLogicFunction?: (LogicFunctionGenqlSelection & { __args: {input: CreateLogicFunctionFromSourceInput} })
    createOneObject?: (ObjectGenqlSelection & { __args: {input: CreateOneObjectInput} })
    createOneRole?: (RoleGenqlSelection & { __args: {createRoleInput: CreateRoleInput} })
    createPageLayout?: (PageLayoutGenqlSelection & { __args: {input: CreatePageLayoutInput} })
    createPageLayoutTab?: (PageLayoutTabGenqlSelection & { __args: {input: CreatePageLayoutTabInput} })
    createPageLayoutWidget?: (PageLayoutWidgetGenqlSelection & { __args: {input: CreatePageLayoutWidgetInput} })
    createPublicDomain?: (PublicDomainGenqlSelection & { __args: {applicationId: Scalars['String'], domain: Scalars['String']} })
    createRelatedRecordPath?: (RelatedRecordPathGenqlSelection & { __args: {input: CreateRelatedRecordPathInput} })
    createSAMLIdentityProvider?: (SetupSsoGenqlSelection & { __args: {input: SetupSAMLSsoInput} })
    createSkill?: (SkillGenqlSelection & { __args: {input: CreateSkillInput} })
    createSubscriptionPaymentIntent?: (BillingPaymentIntentGenqlSelection & { __args: {idempotencyKey: Scalars['String'], plan: BillingPlanKey, recurringInterval: SubscriptionInterval, requirePaymentMethod: Scalars['Boolean'], successUrlPath?: (Scalars['String'] | null)} })
    createTrigger?: (TriggerGenqlSelection & { __args: {input: CreateTriggerInput} })
    createUnsubscribeTopic?: (UnsubscribeTopicGenqlSelection & { __args: {input: CreateUnsubscribeTopicInput} })
    createUsageLimit?: (UsageLimitGenqlSelection & { __args: {input: CreateUsageLimitInput} })
    createValidationRule?: (ValidationRuleGenqlSelection & { __args: {input: CreateValidationRuleInput} })
    createView?: (ViewGenqlSelection & { __args: {input: CreateViewInput} })
    createViewField?: (ViewFieldGenqlSelection & { __args: {input: CreateViewFieldInput} })
    createViewFieldGroup?: (ViewFieldGroupGenqlSelection & { __args: {input: CreateViewFieldGroupInput} })
    createViewFilter?: (ViewFilterGenqlSelection & { __args: {input: CreateViewFilterInput} })
    createViewFilterGroup?: (ViewFilterGroupGenqlSelection & { __args: {input: CreateViewFilterGroupInput} })
    createViewGroup?: (ViewGroupGenqlSelection & { __args: {input: CreateViewGroupInput} })
    createViewSort?: (ViewSortGenqlSelection & { __args: {input: CreateViewSortInput} })
    createWebhook?: (WebhookGenqlSelection & { __args: {input: CreateWebhookInput} })
    deactivateSkill?: (SkillGenqlSelection & { __args: {id: Scalars['UUID']} })
    declineOAuthClientInstallRequest?: { __args: {id: Scalars['UUID']} }
    deleteAgentChatChannel?: { __args: {channelId: Scalars['UUID'], destinationChannelId?: (Scalars['UUID'] | null)} }
    deleteAppKeyValue?: { __args: {key: Scalars['String'], scope?: (AppKeyValueScope | null)} }
    deleteAppMessageChannel?: (MessageChannelGenqlSelection & { __args: {id: Scalars['UUID']} })
    deleteApplicationRegistration?: { __args: {id: Scalars['String']} }
    deleteApplicationRegistrationBillingPrice?: (ApplicationRegistrationGenqlSelection & { __args: {input: DeleteApplicationRegistrationBillingPriceInput} })
    deleteApprovedAccessDomain?: { __args: {input: DeleteApprovedAccessDomainInput} }
    deleteChatFollowUp?: { __args: {id: Scalars['UUID'], threadId: Scalars['UUID']} }
    deleteCommandMenuItem?: (CommandMenuItemGenqlSelection & { __args: {id: Scalars['UUID']} })
    deleteConnectedAccount?: (ConnectedAccountPublicDTOGenqlSelection & { __args: {id: Scalars['UUID']} })
    deleteCurrentWorkspace?: WorkspaceGenqlSelection
    deleteEmailGroupChannel?: (MessageChannelGenqlSelection & { __args: {id: Scalars['UUID']} })
    deleteEmailingDomain?: { __args: {id: Scalars['String']} }
    deleteFrontComponent?: (FrontComponentGenqlSelection & { __args: {id: Scalars['UUID']} })
    deleteManyNavigationMenuItems?: (NavigationMenuItemGenqlSelection & { __args: {ids: Scalars['UUID'][]} })
    deleteMcpServer?: (McpServerGenqlSelection & { __args: {id: Scalars['UUID']} })
    deleteMessageSuppression?: { __args: {id: Scalars['UUID']} }
    deleteNavigationMenuItem?: (NavigationMenuItemGenqlSelection & { __args: {id: Scalars['UUID']} })
    deleteOneAgent?: (AgentGenqlSelection & { __args: {input: AgentIdInput} })
    deleteOneField?: (FieldGenqlSelection & { __args: {input: DeleteOneFieldInput} })
    deleteOneIndex?: (IndexGenqlSelection & { __args: {input: DeleteOneIndexInput} })
    deleteOneLogicFunction?: (LogicFunctionGenqlSelection & { __args: {input: LogicFunctionIdInput} })
    deleteOneObject?: (ObjectGenqlSelection & { __args: {input: DeleteOneObjectInput} })
    deleteOneRole?: { __args: {roleId: Scalars['UUID']} }
    deletePublicDomain?: { __args: {domain: Scalars['String']} }
    deleteQueuedChatMessage?: { __args: {messageId: Scalars['UUID']} }
    deleteRelatedRecordPath?: (RelatedRecordPathGenqlSelection & { __args: {id: Scalars['UUID']} })
    deleteSSOIdentityProvider?: (DeleteSsoGenqlSelection & { __args: {input: DeleteSsoInput} })
    deleteSkill?: (SkillGenqlSelection & { __args: {id: Scalars['UUID']} })
    deleteTrigger?: (TriggerGenqlSelection & { __args: {input: DeleteTriggerInput} })
    deleteTwoFactorAuthenticationMethod?: (DeleteTwoFactorAuthenticationMethodGenqlSelection & { __args: {twoFactorAuthenticationMethodId: Scalars['UUID']} })
    deleteUnsubscribeTopic?: { __args: {id: Scalars['String']} }
    deleteUsageLimit?: { __args: {usageLimitId: Scalars['UUID']} }
    deleteUser?: UserGenqlSelection
    deleteUserFromWorkspace?: (UserWorkspaceGenqlSelection & { __args: {workspaceMemberIdToDelete: Scalars['String']} })
    deleteValidationRule?: (ValidationRuleGenqlSelection & { __args: {id: Scalars['UUID']} })
    deleteView?: { __args: {id: Scalars['String']} }
    deleteViewField?: (ViewFieldGenqlSelection & { __args: {input: DeleteViewFieldInput} })
    deleteViewFieldGroup?: (ViewFieldGroupGenqlSelection & { __args: {input: DeleteViewFieldGroupInput} })
    deleteViewFilter?: (ViewFilterGenqlSelection & { __args: {input: DeleteViewFilterInput} })
    deleteViewFilterGroup?: { __args: {id: Scalars['String']} }
    deleteViewGroup?: (ViewGroupGenqlSelection & { __args: {input: DeleteViewGroupInput} })
    deleteViewSort?: { __args: {input: DeleteViewSortInput} }
    deleteWebhook?: (WebhookGenqlSelection & { __args: {id: Scalars['UUID']} })
    deleteWorkspaceInvitation?: { __args: {appTokenId: Scalars['String']} }
    destroyPageLayout?: { __args: {id: Scalars['String']} }
    destroyPageLayoutTab?: { __args: {id: Scalars['String']} }
    destroyPageLayoutWidget?: { __args: {id: Scalars['String']} }
    destroyView?: { __args: {id: Scalars['String']} }
    destroyViewField?: (ViewFieldGenqlSelection & { __args: {input: DestroyViewFieldInput} })
    destroyViewFieldGroup?: (ViewFieldGroupGenqlSelection & { __args: {input: DestroyViewFieldGroupInput} })
    destroyViewFilter?: (ViewFilterGenqlSelection & { __args: {input: DestroyViewFilterInput} })
    destroyViewFilterGroup?: { __args: {id: Scalars['String']} }
    destroyViewGroup?: (ViewGroupGenqlSelection & { __args: {input: DestroyViewGroupInput} })
    destroyViewSort?: { __args: {input: DestroyViewSortInput} }
    detachRecordFromInboxThread?: { __args: {input: InboxThreadRecordInput} }
    disconnectConnectedAccount?: (ConnectedAccountPublicDTOGenqlSelection & { __args: {id: Scalars['UUID']} })
    duplicateDashboard?: (DuplicatedDashboardGenqlSelection & { __args: {id: Scalars['UUID']} })
    duplicateMessageList?: (DuplicatedMessageListGenqlSelection & { __args: {id: Scalars['UUID']} })
    editSSOIdentityProvider?: (EditSsoGenqlSelection & { __args: {input: EditSsoInput} })
    emailPasswordResetLink?: (EmailPasswordResetLinkGenqlSelection & { __args: {captchaToken?: (Scalars['String'] | null), email: Scalars['String'], workspaceId?: (Scalars['UUID'] | null)} })
    emitAppEvent?: (EmitAppEventOutputGenqlSelection & { __args: {input: EmitAppEventInput} })
    endSubscriptionTrialPeriod?: BillingEndTrialPeriodGenqlSelection
    /** @deprecated Use enqueueJobs instead. */
    enqueueJob?: (EnqueueJobResultGenqlSelection & { __args: {input: EnqueueJobInput} })
    enqueueJobs?: (EnqueueJobsResultGenqlSelection & { __args: {input: EnqueueJobsInput} })
    enrichWorkspaceCompany?: WorkspaceCompanyEnrichmentResultGenqlSelection
    executeOneLogicFunction?: (LogicFunctionExecutionResultGenqlSelection & { __args: {input: ExecuteOneLogicFunctionInput} })
    generate?: (GenerateResultGenqlSelection & { __args: {input: GenerateInput} })
    generateApiKeyToken?: (ApiKeyTokenGenqlSelection & { __args: {apiKeyId: Scalars['UUID'], expiresAt: Scalars['String']} })
    generateFrontComponentApplicationTokenPair?: (ApplicationTokenPairGenqlSelection & { __args: {applicationId: Scalars['UUID']} })
    generatePlaygroundToken?: AuthTokenGenqlSelection
    generateTransientToken?: TransientTokenGenqlSelection
    generateTwoFactorAuthenticationBackupCodes?: (TwoFactorAuthenticationBackupCodesGenqlSelection & { __args?: {otp?: (Scalars['String'] | null)} })
    generateTwoFactorAuthenticationRecoveryCode?: (TwoFactorAuthenticationRecoveryCodeGenqlSelection & { __args: {otp?: (Scalars['String'] | null), userId: Scalars['UUID']} })
    getAuthTokensFromLoginToken?: (AuthTokensGenqlSelection & { __args: {loginToken: Scalars['String'], origin: Scalars['String']} })
    getAuthTokensFromOTP?: (AuthTokensGenqlSelection & { __args: {captchaToken?: (Scalars['String'] | null), loginToken: Scalars['String'], origin: Scalars['String'], otp: Scalars['String']} })
    getAuthTokensFromSSOExchangeToken?: (AuthTokensGenqlSelection & { __args: {ssoExchangeToken: Scalars['String']} })
    getAuthTokensFromTwoFactorAuthenticationRecoveryCode?: (TwoFactorAuthenticationRecoveryCodeRedemptionGenqlSelection & { __args: {captchaToken?: (Scalars['String'] | null), loginToken: Scalars['String'], origin: Scalars['String'], recoveryCode: Scalars['String']} })
    getAuthorizationUrlForSSO?: (GetAuthorizationUrlForSSOGenqlSelection & { __args: {input: GetAuthorizationUrlForSSOInput} })
    getLoginTokenFromCredentials?: (LoginTokenGenqlSelection & { __args: {captchaToken?: (Scalars['String'] | null), email: Scalars['String'], locale?: (Scalars['String'] | null), origin: Scalars['String'], password: Scalars['String'], verifyEmailRedirectPath?: (Scalars['String'] | null)} })
    goBackToPreviousOnboardingStep?: OnboardingStepNavigationGenqlSelection
    grantApplicationCapabilities?: (ApplicationCapabilityGrantGenqlSelection & { __args: {input: GrantApplicationCapabilitiesInput} })
    impersonate?: (ImpersonateGenqlSelection & { __args: {userId: Scalars['UUID'], workspaceId: Scalars['UUID']} })
    ingestAppMessages?: (IngestAppMessagesOutputGenqlSelection & { __args: {input: IngestAppMessagesInput} })
    initiateOTPProvisioning?: (InitiateTwoFactorAuthenticationProvisioningGenqlSelection & { __args: {loginToken: Scalars['String'], origin: Scalars['String']} })
    initiateOTPProvisioningForAuthenticatedUser?: InitiateTwoFactorAuthenticationProvisioningGenqlSelection
    installApplication?: (ApplicationGenqlSelection & { __args: {universalIdentifier: Scalars['String'], version?: (Scalars['String'] | null)} })
    /** @deprecated Use installApplication instead */
    installMarketplaceApp?: { __args: {universalIdentifier: Scalars['String'], version?: (Scalars['String'] | null)} }
    /** @deprecated Use updateAgentChatThreadChannelInboxState instead */
    markAgentChatThreadAsDoneInChannel?: { __args: {threadId: Scalars['UUID']} }
    markAppChannelThreadAsRead?: { __args: {input: MarkAppChannelThreadAsReadInput} }
    moveAgentChatThreadToChannel?: { __args: {channelId?: (Scalars['UUID'] | null), threadId: Scalars['UUID']} }
    openDirectMessage?: { __args: {workspaceMemberId: Scalars['UUID']} }
    prepareGettingStartedWorkflow?: (GettingStartedWorkflowGenqlSelection & { __args: {stepActionKey: GettingStartedStepActionKey} })
    purchaseCreditOneTimeTopUp?: (BillingCreditOneTimeTopUpGenqlSelection & { __args: {creditAmount: Scalars['Int'], idempotencyKey: Scalars['UUID']} })
    reactivateWorkspaceMember?: (UserWorkspaceGenqlSelection & { __args: {workspaceMemberId: Scalars['UUID']} })
    refreshEnterpriseValidityToken?: boolean | number
    releaseEnterpriseServerBinding?: EnterpriseLicenseInfoDTOGenqlSelection
    removeAgentChatChannelShare?: (AgentChatChannelSharingGenqlSelection & { __args: {channelId: Scalars['UUID'], principal: RecordSharePrincipalInput} })
    removeAgentChatMessageReaction?: (AgentMessageReactionSummaryGenqlSelection & { __args: {emoji: Scalars['String'], messageId: Scalars['UUID']} })
    removeMetadataShare?: (MetadataSharingDTOGenqlSelection & { __args: {metadata: ShareableMetadataInput, principal: RecordSharePrincipalInput} })
    removeQueryFromEventStream?: { __args: {input: RemoveQueryFromEventStreamInput} }
    removeRecordShare?: (RecordSharingDTOGenqlSelection & { __args: {principal: RecordSharePrincipalInput, target: RecordTargetInput} })
    removeRoleFromAgent?: { __args: {agentId: Scalars['UUID']} }
    renewApplicationToken?: (ApplicationTokenPairGenqlSelection & { __args: {applicationRefreshToken: Scalars['String']} })
    /** @deprecated Refresh tokens are no longer issued; this is removed once the last one expires. */
    renewToken?: (AuthTokensGenqlSelection & { __args: {appToken: Scalars['String']} })
    /** @deprecated Use updateAgentChatThreadChannelInboxState instead */
    reopenAgentChatThreadInChannel?: { __args: {threadId: Scalars['UUID']} }
    reportAppConnectionAuthFailure?: { __args: {input: ReportAppConnectionAuthFailureInput} }
    requestOAuthClientInstall?: { __args: {clientId: Scalars['String']} }
    resendEmailVerificationToken?: (ResendEmailVerificationTokenGenqlSelection & { __args: {affiliatePartnerName?: (Scalars['String'] | null), email: Scalars['String'], origin: Scalars['String']} })
    resendWorkspaceInvitation?: (SendInvitationsGenqlSelection & { __args: {appTokenId: Scalars['String']} })
    resetAiChatAssistantProfile?: AiChatAssistantProfileGenqlSelection
    resetCommandMenuItem?: (CommandMenuItemGenqlSelection & { __args: {id: Scalars['UUID']} })
    resetNavigationMenuHomeToDefault?: NavigationMenuItemGenqlSelection
    resetPageLayoutTabToDefault?: (PageLayoutTabGenqlSelection & { __args: {id: Scalars['String']} })
    resetPageLayoutToDefault?: (PageLayoutGenqlSelection & { __args: {id: Scalars['String']} })
    resetPageLayoutWidgetToDefault?: (PageLayoutWidgetGenqlSelection & { __args: {id: Scalars['String']} })
    resetTimelineActivityType?: (TimelineActivityTypeGenqlSelection & { __args: {id: Scalars['UUID']} })
    retryChatMessage?: (SendChatMessageResultGenqlSelection & { __args: {modelId?: (Scalars['String'] | null), threadId: Scalars['UUID']} })
    revokeAllOtherUserSessions?: boolean | number
    revokeApiKey?: (ApiKeyGenqlSelection & { __args: {input: RevokeApiKeyInput} })
    revokeApplicationAuthorization?: { __args: {applicationAuthorizationId: Scalars['UUID']} }
    revokeTwoFactorAuthenticationRecoveryCode?: { __args: {userId: Scalars['UUID']} }
    revokeUserSession?: { __args: {userSessionId: Scalars['UUID']} }
    revokeWorkspaceApplicationAuthorization?: { __args: {applicationAuthorizationId: Scalars['UUID']} }
    rotateApplicationRegistrationClientSecret?: (RotateClientSecretGenqlSelection & { __args: {id: Scalars['String']} })
    runAgent?: (RunAgentResultGenqlSelection & { __args: {input: RunAgentInput} })
    runApplicationHealthCheck?: (ApplicationHealthCheckResultGenqlSelection & { __args: {applicationId: Scalars['UUID']} })
    runMyApplicationHealthCheck?: (ApplicationHealthCheckResultGenqlSelection & { __args: {applicationId: Scalars['UUID']} })
    runSettingsFormAi?: (SettingsFormAiResultGenqlSelection & { __args: {input: RunSettingsFormAiInput} })
    saveImapSmtpCaldavAccount?: (ImapSmtpCaldavConnectionSuccessGenqlSelection & { __args: {connectionParameters: EmailAccountConnectionParameters, handle: Scalars['String'], id?: (Scalars['UUID'] | null)} })
    saveRole?: (RoleGenqlSelection & { __args: {role: Scalars['RoleManifest']} })
    sendAppChannelMessage?: (SendAppChannelMessageOutputGenqlSelection & { __args: {input: SendAppChannelMessageInput} })
    sendChatMessage?: (SendChatMessageResultGenqlSelection & { __args: {browsingContext?: (Scalars['JSON'] | null), channelId?: (Scalars['UUID'] | null), fileAttachments?: (FileAttachmentInput[] | null), isAssistantMentioned?: (Scalars['Boolean'] | null), isAssistantParticipant?: (Scalars['Boolean'] | null), mentionedWorkspaceMemberIds?: (Scalars['UUID'][] | null), messageId: Scalars['UUID'], modelId?: (Scalars['String'] | null), quotedMessageId?: (Scalars['UUID'] | null), recipientWorkspaceMemberIds?: (Scalars['UUID'][] | null), shouldAssistantReply?: (Scalars['Boolean'] | null), text: Scalars['String'], threadId: Scalars['UUID']} })
    sendEmail?: (SendEmailOutputGenqlSelection & { __args: {input: SendEmailInput} })
    sendInboxMessage?: (SendInboxMessageResultGenqlSelection & { __args: {input: SendInboxMessageInput} })
    sendInvitations?: (SendInvitationsGenqlSelection & { __args: {emails: Scalars['String'][], roleId?: (Scalars['UUID'] | null)} })
    sendMessageCampaign?: (SendMessageCampaignOutputDTOGenqlSelection & { __args: {input: SendMessageCampaignInput} })
    sendMessageCampaignTest?: (SendEmailViaDomainOutputGenqlSelection & { __args: {input: SendMessageCampaignTestInput} })
    sendQueuedChatMessagesNow?: { __args: {threadId: Scalars['UUID']} }
    setAgentChatChannelShare?: (AgentChatChannelSharingGenqlSelection & { __args: {channelId: Scalars['UUID'], principal: RecordSharePrincipalInput} })
    setAppKeyValue?: (AppKeyValueGenqlSelection & { __args: {input: SetAppKeyValueInput} })
    setApplicationPrimaryPublicDomain?: (PublicDomainGenqlSelection & { __args: {applicationId: Scalars['String'], publicDomainId: Scalars['String']} })
    setBillingPartnerCode?: (BillingPartnerCodeGenqlSelection & { __args: {partnerCode: Scalars['String']} })
    setEnterpriseKey?: (EnterpriseLicenseInfoDTOGenqlSelection & { __args: {enterpriseKey: Scalars['String']} })
    setInboxAttentionPreferences?: (UserWorkspaceGenqlSelection & { __args: {input: SetInboxAttentionPreferencesInput} })
    setMetadataShare?: (MetadataSharingDTOGenqlSelection & { __args: {accessLevel: MetadataShareAccessLevel, metadata: ShareableMetadataInput, principal: RecordSharePrincipalInput} })
    setRecordPrivate?: (RecordSharingDTOGenqlSelection & { __args: {isPrivate: Scalars['Boolean'], target: RecordTargetInput} })
    setRecordShare?: (RecordSharingDTOGenqlSelection & { __args: {accessLevel: RecordShareAccessLevel, principal: RecordSharePrincipalInput, target: RecordTargetInput} })
    setResourceCreditSubscriptionPrice?: (BillingUpdateGenqlSelection & { __args: {priceId: Scalars['String']} })
    signIn?: (AvailableWorkspacesAndAccessTokensGenqlSelection & { __args: {captchaToken?: (Scalars['String'] | null), email: Scalars['String'], locale?: (Scalars['String'] | null), password: Scalars['String'], verifyEmailRedirectPath?: (Scalars['String'] | null)} })
    signOut?: { __args: {refreshToken?: (Scalars['String'] | null)} } | boolean | number
    signUp?: (AvailableWorkspacesAndAccessTokensGenqlSelection & { __args: {affiliatePartnerName?: (Scalars['String'] | null), captchaToken?: (Scalars['String'] | null), email: Scalars['String'], locale?: (Scalars['String'] | null), password: Scalars['String'], verifyEmailRedirectPath?: (Scalars['String'] | null)} })
    signUpInNewWorkspace?: (SignUpGenqlSelection & { __args?: {input?: (SignUpInNewWorkspaceInput | null)} })
    signUpInWorkspace?: (SignUpGenqlSelection & { __args: {captchaToken?: (Scalars['String'] | null), email: Scalars['String'], locale?: (Scalars['String'] | null), password: Scalars['String'], verifyEmailRedirectPath?: (Scalars['String'] | null), workspaceId?: (Scalars['UUID'] | null), workspaceInviteHash?: (Scalars['String'] | null), workspacePersonalInviteToken?: (Scalars['String'] | null)} })
    skipSyncEmailOnboardingStep?: (OnboardingStepSuccessGenqlSelection & { __args: {isAutoSkipped: Scalars['Boolean']} })
    /** @deprecated Use updateAgentChatThreadChannelInboxState instead */
    snoozeAgentChatThreadInChannel?: { __args: {snoozedUntil: Scalars['DateTime'], threadId: Scalars['UUID']} }
    startAppChannelConversation?: (SendAppChannelMessageOutputGenqlSelection & { __args: {input: StartAppChannelConversationInput} })
    startChannelSync?: (ChannelSyncSuccessGenqlSelection & { __args: {connectedAccountId: Scalars['UUID']} })
    startWorkspaceSetupChat?: (StartWorkspaceSetupChatResultGenqlSelection & { __args?: {companyContext?: (Scalars['JSON'] | null), personContext?: (Scalars['JSON'] | null)} })
    stopAgentChatStream?: { __args: {threadId: Scalars['UUID']} }
    stopGenerate?: { __args: {input: StopGenerateInput} }
    stopImpersonation?: StopImpersonationGenqlSelection
    suspendWorkspaceMember?: (UserWorkspaceGenqlSelection & { __args: {workspaceMemberId: Scalars['UUID']} })
    switchBillingPlan?: (BillingUpdateGenqlSelection & { __args?: {plan?: (BillingPlanKey | null)} })
    switchSubscriptionInterval?: BillingUpdateGenqlSelection
    syncAppMessageFolders?: (MessageFolderGenqlSelection & { __args: {input: SyncAppMessageFoldersInput} })
    syncApplication?: (WorkspaceMigrationGenqlSelection & { __args: {dryRun?: (Scalars['Boolean'] | null), inferDeletionFromMissingEntities?: (Scalars['Boolean'] | null), manifest: Scalars['JSON']} })
    syncMarketplaceCatalog?: boolean | number
    syncMcpServerTools?: (McpServerGenqlSelection & { __args: {id: Scalars['UUID']} })
    trackAnalytics?: (AnalyticsGenqlSelection & { __args: {event?: (Scalars['String'] | null), name?: (Scalars['String'] | null), properties?: (Scalars['JSON'] | null), type: AnalyticsType} })
    transferApplicationRegistrationOwnership?: (ApplicationRegistrationGenqlSelection & { __args: {applicationRegistrationId: Scalars['String'], targetWorkspaceSubdomain: Scalars['String']} })
    triggerAddPeopleToMessageListJob?: (TriggerAddPeopleToMessageListJobResultGenqlSelection & { __args: {input: TriggerAddPeopleToMessageListJobInput} })
    triggerInstallApplication?: (TriggerInstallApplicationResultGenqlSelection & { __args: {input: TriggerInstallApplicationInput} })
    /** @deprecated Use triggerInstallApplication instead */
    triggerInstallApplicationJob?: (TriggerInstallApplicationJobResultGenqlSelection & { __args: {input: TriggerInstallApplicationJobInput} })
    triggerUninstallApplication?: (TriggerUninstallApplicationResultGenqlSelection & { __args: {input: TriggerUninstallApplicationInput} })
    /** @deprecated Use triggerUninstallApplication instead */
    triggerUninstallApplicationJob?: (TriggerUninstallApplicationJobResultGenqlSelection & { __args: {input: TriggerUninstallApplicationJobInput} })
    triggerUpgradeApplication?: (TriggerUpgradeApplicationResultGenqlSelection & { __args: {input: TriggerUpgradeApplicationInput} })
    uninstallApplication?: { __args: {universalIdentifier: Scalars['String']} }
    updateAgentChatChannel?: (AgentChatChannelGenqlSelection & { __args: {channelId: Scalars['UUID'], input: UpdateAgentChatChannelInput} })
    updateAgentChatThreadChannelInboxState?: { __args: {action: AgentChatInboxAction, snoozedUntil?: (Scalars['DateTime'] | null), threadIds: Scalars['UUID'][]} }
    updateAgentChatThreadInboxState?: (AgentChatThreadParticipantGenqlSelection & { __args: {action: AgentChatInboxAction, snoozedUntil?: (Scalars['DateTime'] | null), threadIds: Scalars['UUID'][]} })
    updateApiKey?: (ApiKeyGenqlSelection & { __args: {input: UpdateApiKeyInput} })
    updateAppMessageChannel?: (MessageChannelGenqlSelection & { __args: {input: UpdateAppMessageChannelInput} })
    updateApplication?: (ApplicationGenqlSelection & { __args: {id: Scalars['UUID'], input: UpdateApplicationInput} })
    updateApplicationRegistration?: (ApplicationRegistrationGenqlSelection & { __args: {input: UpdateApplicationRegistrationInput} })
    updateApplicationRegistrationBilling?: (ApplicationRegistrationGenqlSelection & { __args: {input: UpdateApplicationRegistrationBillingInput} })
    updateApplicationRegistrationBillingPrice?: (ApplicationRegistrationGenqlSelection & { __args: {input: UpdateApplicationRegistrationBillingPriceInput} })
    updateApplicationRegistrationVariable?: (ApplicationRegistrationVariableGenqlSelection & { __args: {input: UpdateApplicationRegistrationVariableInput} })
    updateCalendarChannel?: (CalendarChannelGenqlSelection & { __args: {input: UpdateCalendarChannelInput} })
    updateCommandMenuItem?: (CommandMenuItemGenqlSelection & { __args: {input: UpdateCommandMenuItemInput} })
    updateEmailGroupChannel?: (MessageChannelGenqlSelection & { __args: {input: UpdateEmailGroupChannelInput} })
    updateFrontComponent?: (FrontComponentGenqlSelection & { __args: {input: UpdateFrontComponentInput} })
    updateGettingStarted?: (GettingStartedProgressGenqlSelection & { __args: {input: UpdateGettingStartedInput} })
    updateInboxNotificationSettings?: (UserWorkspaceGenqlSelection & { __args: {input: UpdateInboxNotificationSettingsInput} })
    updateLabPublicFeatureFlag?: (FeatureFlagGenqlSelection & { __args: {input: UpdateLabPublicFeatureFlagInput} })
    updateManyNavigationMenuItems?: (NavigationMenuItemGenqlSelection & { __args: {inputs: UpdateOneNavigationMenuItemInput[]} })
    updateManyObjects?: (ObjectGenqlSelection & { __args: {inputs: UpdateOneObjectInput[]} })
    updateManyViewGroups?: (ViewGroupGenqlSelection & { __args: {inputs: UpdateViewGroupInput[]} })
    updateMcpServer?: (McpServerGenqlSelection & { __args: {input: UpdateMcpServerInput} })
    updateMessageChannel?: (MessageChannelGenqlSelection & { __args: {input: UpdateMessageChannelInput} })
    updateMessageFolder?: (MessageFolderGenqlSelection & { __args: {input: UpdateMessageFolderInput} })
    updateMessageFolders?: (MessageFolderGenqlSelection & { __args: {input: UpdateMessageFoldersInput} })
    updateMyUserApplicationVariable?: { __args: {applicationUniversalIdentifier: Scalars['String'], key: Scalars['String'], value: Scalars['String']} }
    updateNavigationMenuItem?: (NavigationMenuItemGenqlSelection & { __args: {input: UpdateOneNavigationMenuItemInput} })
    updateOneAgent?: (AgentGenqlSelection & { __args: {input: UpdateAgentInput} })
    updateOneApplicationVariable?: { __args: {applicationId?: (Scalars['UUID'] | null), key: Scalars['String'], value: Scalars['String']} }
    updateOneField?: (FieldGenqlSelection & { __args: {input: UpdateOneFieldMetadataInput} })
    updateOneLogicFunction?: { __args: {input: UpdateLogicFunctionFromSourceInput} }
    updateOneObject?: (ObjectGenqlSelection & { __args: {input: UpdateOneObjectInput} })
    updateOneRole?: (RoleGenqlSelection & { __args: {updateRoleInput: UpdateRoleInput} })
    updatePageLayout?: (PageLayoutGenqlSelection & { __args: {id: Scalars['String'], input: UpdatePageLayoutInput} })
    updatePageLayoutTab?: (PageLayoutTabGenqlSelection & { __args: {id: Scalars['String'], input: UpdatePageLayoutTabInput} })
    updatePageLayoutWidget?: (PageLayoutWidgetGenqlSelection & { __args: {id: Scalars['String'], input: UpdatePageLayoutWidgetInput} })
    updatePageLayoutWithTabsAndWidgets?: (PageLayoutGenqlSelection & { __args: {id: Scalars['String'], input: UpdatePageLayoutWithTabsInput} })
    updatePasswordViaResetToken?: (InvalidatePasswordGenqlSelection & { __args: {newPassword: Scalars['String'], passwordResetToken: Scalars['String']} })
    updateRelatedRecordPath?: (RelatedRecordPathGenqlSelection & { __args: {input: UpdateRelatedRecordPathInput} })
    updateSkill?: (SkillGenqlSelection & { __args: {input: UpdateSkillInput} })
    updateTabPresence?: { __args: {input: UpdateTabPresenceInput} }
    updateTimelineActivityType?: (TimelineActivityTypeGenqlSelection & { __args: {input: UpdateTimelineActivityTypeInput} })
    updateTrigger?: (TriggerGenqlSelection & { __args: {input: UpdateTriggerInput} })
    updateUnsubscribeTopic?: (UnsubscribeTopicGenqlSelection & { __args: {input: UpdateUnsubscribeTopicInput} })
    updateUsageLimit?: (UsageLimitGenqlSelection & { __args: {input: UpdateUsageLimitInput} })
    updateUserCreditsFallback?: (BillingCustomerGenqlSelection & { __args: {userCreditsFallback: UserCreditsFallback} })
    updateUserEmail?: { __args: {newEmail: Scalars['String'], otp?: (Scalars['String'] | null), verifyEmailRedirectPath?: (Scalars['String'] | null)} }
    updateValidationRule?: (ValidationRuleGenqlSelection & { __args: {input: UpdateValidationRuleInput} })
    updateView?: (ViewGenqlSelection & { __args: {id: Scalars['String'], input: UpdateViewInput} })
    updateViewField?: (ViewFieldGenqlSelection & { __args: {input: UpdateViewFieldInput} })
    updateViewFieldGroup?: (ViewFieldGroupGenqlSelection & { __args: {input: UpdateViewFieldGroupInput} })
    updateViewFilter?: (ViewFilterGenqlSelection & { __args: {input: UpdateViewFilterInput} })
    updateViewFilterGroup?: (ViewFilterGroupGenqlSelection & { __args: {id: Scalars['String'], input: UpdateViewFilterGroupInput} })
    updateViewGroup?: (ViewGroupGenqlSelection & { __args: {input: UpdateViewGroupInput} })
    updateViewSort?: (ViewSortGenqlSelection & { __args: {input: UpdateViewSortInput} })
    updateWebhook?: (WebhookGenqlSelection & { __args: {input: UpdateWebhookInput} })
    updateWorkspace?: (WorkspaceGenqlSelection & { __args: {data: UpdateWorkspaceInput} })
    updateWorkspaceAllowedEmbeddingOrigins?: (WorkspaceGenqlSelection & { __args: {data: UpdateWorkspaceAllowedEmbeddingOriginsInput} })
    updateWorkspaceIframeMediaPermissions?: (WorkspaceGenqlSelection & { __args: {data: UpdateWorkspaceIframeMediaPermissionsInput} })
    updateWorkspaceMemberRole?: (WorkspaceMemberGenqlSelection & { __args: {roleId: Scalars['UUID'], workspaceMemberId: Scalars['UUID']} })
    updateWorkspaceMemberSettings?: { __args: {input: UpdateWorkspaceMemberSettingsInput} }
    /** @deprecated Use createFileUpload with the AppTarball folder and completeAppTarballUpload, which send the tarball straight to file storage. */
    uploadAppTarball?: (ApplicationRegistrationGenqlSelection & { __args: {file: Scalars['Upload'], universalIdentifier?: (Scalars['String'] | null)} })
    /** @deprecated Use createApplicationFileUploads and completeApplicationFileUploads, which send the files straight to file storage. */
    uploadApplicationFile?: (FileGenqlSelection & { __args: {applicationUniversalIdentifier: Scalars['String'], file: Scalars['Upload'], fileFolder: FileFolder, filePath: Scalars['String']} })
    /** @deprecated Use createFileUpload with the FilesField folder and the fieldMetadataUniversalIdentifier, then completeFileUpload, which send the file straight to file storage. */
    uploadFilesFieldFileByUniversalIdentifier?: (FileWithSignedUrlGenqlSelection & { __args: {fieldMetadataUniversalIdentifier: Scalars['String'], file: Scalars['Upload']} })
    /** @deprecated Use createNewWorkspaceLogoUpload and completeNewWorkspaceLogoUpload, which send the logo straight to file storage. */
    uploadNewWorkspaceLogo?: (FileWithSignedUrlGenqlSelection & { __args: {file: Scalars['Upload'], workspaceId: Scalars['String']} })
    /** @deprecated Use createFileUpload with the CorePicture folder and completeWorkspaceLogoUpload, which send the logo straight to file storage. */
    uploadWorkspaceLogo?: (FileWithSignedUrlGenqlSelection & { __args: {file: Scalars['Upload']} })
    /** @deprecated Use createFileUpload with the CorePicture folder and completeWorkspaceMemberProfilePictureUpload, which send the picture straight to file storage. */
    uploadWorkspaceMemberProfilePicture?: (FileWithSignedUrlGenqlSelection & { __args: {file: Scalars['Upload']} })
    upsertFieldPermissions?: (FieldPermissionGenqlSelection & { __args: {upsertFieldPermissionsInput: UpsertFieldPermissionsInput} })
    upsertFieldsWidget?: (ViewGenqlSelection & { __args: {input: UpsertFieldsWidgetInput} })
    upsertObjectPermissions?: (ObjectPermissionGenqlSelection & { __args: {upsertObjectPermissionsInput: UpsertObjectPermissionsInput} })
    upsertPermissionFlags?: (RolePermissionFlagGenqlSelection & { __args: {upsertPermissionFlagsInput: UpsertPermissionFlagsInput} })
    upsertRowLevelPermissionRules?: (UpsertRowLevelPermissionRulesResultGenqlSelection & { __args: {input: UpsertRowLevelPermissionRulesInput} })
    upsertViewWidget?: (ViewGenqlSelection & { __args: {input: UpsertViewWidgetInput} })
    upsertWebPushSubscription?: { __args: {input: UpsertWebPushSubscriptionInput} }
    validateApprovedAccessDomain?: (ApprovedAccessDomainGenqlSelection & { __args: {input: ValidateApprovedAccessDomainInput} })
    verifyEmailAndGetLoginToken?: (VerifyEmailAndGetLoginTokenGenqlSelection & { __args: {captchaToken?: (Scalars['String'] | null), email: Scalars['String'], emailVerificationToken: Scalars['String'], origin: Scalars['String']} })
    verifyEmailAndGetWorkspaceAgnosticToken?: (AvailableWorkspacesAndAccessTokensGenqlSelection & { __args: {captchaToken?: (Scalars['String'] | null), email: Scalars['String'], emailVerificationToken: Scalars['String']} })
    verifyEmailingDomain?: (EmailingDomainGenqlSelection & { __args: {id: Scalars['String']} })
    verifyTwoFactorAuthenticationMethodForAuthenticatedUser?: (VerifyTwoFactorAuthenticationMethodGenqlSelection & { __args: {otp: Scalars['String']} })
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface NativeModelCapabilitiesGenqlSelection{
    twitterSearch?: boolean | number
    webSearch?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface NavigationMenuItemGenqlSelection{
    /** @deprecated Use inboxChannelId instead. */
    agentChatChannelId?: boolean | number
    agentId?: boolean | number
    applicationId?: boolean | number
    builtInSectionKey?: boolean | number
    color?: boolean | number
    conditionalAvailability?: boolean | number
    createdAt?: boolean | number
    /** @deprecated Use parentId instead. */
    folderId?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    inboxChannelId?: boolean | number
    isActive?: boolean | number
    link?: boolean | number
    name?: boolean | number
    nativePageKey?: boolean | number
    pageLayoutId?: boolean | number
    parentId?: boolean | number
    position?: boolean | number
    targetObjectMetadataId?: boolean | number
    targetRecordId?: boolean | number
    targetRecordIdentifier?: RecordIdentifierGenqlSelection
    type?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    userWorkspaceId?: boolean | number
    viewId?: boolean | number
    visibleItemLimit?: boolean | number
    workflowId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface NotesConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface OAuthClientInstallRequestGenqlSelection{
    applicationRegistration?: PublicApplicationRegistrationGenqlSelection
    id?: boolean | number
    redirectUris?: boolean | number
    userId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ObjectGenqlSelection{
    applicationId?: boolean | number
    color?: boolean | number
    createdAt?: boolean | number
    description?: boolean | number
    disabledObjectPermissionActions?: boolean | number
    duplicateCriteria?: boolean | number
    fields?: (ObjectFieldsConnectionGenqlSelection & { __args: {
    /** Specify to filter the records returned. */
    filter: FieldFilter, 
    /** Limit or page results. */
    paging: CursorPaging} })
    fieldsList?: FieldGenqlSelection
    icon?: boolean | number
    id?: boolean | number
    imageIdentifierFieldMetadataId?: boolean | number
    indexMetadataList?: IndexGenqlSelection
    indexMetadatas?: (ObjectIndexMetadatasConnectionGenqlSelection & { __args: {
    /** Specify to filter the records returned. */
    filter: IndexFilter, 
    /** Limit or page results. */
    paging: CursorPaging} })
    isActive?: boolean | number
    isAuditLogged?: boolean | number
    isLabelSyncedWithName?: boolean | number
    isRemote?: boolean | number
    isSearchable?: boolean | number
    isSystem?: boolean | number
    isUICreatable?: boolean | number
    isUIEditable?: boolean | number
    /** @deprecated Use isUIEditable */
    isUIReadOnly?: boolean | number
    labelIdentifierFieldMetadataId?: boolean | number
    labelPlural?: boolean | number
    labelSingular?: boolean | number
    namePlural?: boolean | number
    nameSingular?: boolean | number
    openRecordIn?: boolean | number
    searchFieldMetadataList?: SearchFieldGenqlSelection
    shortcut?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ObjectConnectionGenqlSelection{
    /** Array of edges. */
    edges?: ObjectEdgeGenqlSelection
    /** Paging information */
    pageInfo?: PageInfoGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ObjectEdgeGenqlSelection{
    /** Cursor for this node. */
    cursor?: boolean | number
    /** The node containing the Object */
    node?: ObjectGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ObjectFieldsConnectionGenqlSelection{
    /** Array of edges. */
    edges?: FieldEdgeGenqlSelection
    /** Paging information */
    pageInfo?: PageInfoGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ObjectFilter {and?: (ObjectFilter[] | null),id?: (UUIDFilterComparison | null),isActive?: (BooleanFieldComparison | null),isRemote?: (BooleanFieldComparison | null),isSearchable?: (BooleanFieldComparison | null),isSystem?: (BooleanFieldComparison | null),isUICreatable?: (BooleanFieldComparison | null),isUIEditable?: (BooleanFieldComparison | null),isUIReadOnly?: (BooleanFieldComparison | null),or?: (ObjectFilter[] | null),universalIdentifier?: (UUIDFilterComparison | null)}

export interface ObjectIndexMetadatasConnectionGenqlSelection{
    /** Array of edges. */
    edges?: IndexEdgeGenqlSelection
    /** Paging information */
    pageInfo?: PageInfoGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ObjectMetadataCommandMenuItemPayloadGenqlSelection{
    /** @deprecated Never returned anymore: navigation targets moved to CommandMenuItem.navigationTargetObjectMetadataId. This variant only remains one release so frontends deployed after the server keep validating; it will be removed in the next release. */
    objectMetadataItemId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ObjectPermissionGenqlSelection{
    canDestroyObjectRecords?: boolean | number
    canReadObjectRecords?: boolean | number
    canSoftDeleteObjectRecords?: boolean | number
    canUpdateObjectRecords?: boolean | number
    objectMetadataId?: boolean | number
    /** @deprecated Use unreadableFields and uneditableFields */
    restrictedFields?: boolean | number
    rowLevelPermissionPredicateGroups?: RowLevelPermissionPredicateGroupGenqlSelection
    rowLevelPermissionPredicates?: RowLevelPermissionPredicateGenqlSelection
    uneditableFields?: boolean | number
    unreadableFields?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ObjectPermissionInput {canDestroyObjectRecords?: (Scalars['Boolean'] | null),canReadObjectRecords?: (Scalars['Boolean'] | null),canSoftDeleteObjectRecords?: (Scalars['Boolean'] | null),canUpdateObjectRecords?: (Scalars['Boolean'] | null),objectMetadataId: Scalars['UUID']}

export interface ObjectRecordCountGenqlSelection{
    objectNamePlural?: boolean | number
    totalCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ObjectRecordEventGenqlSelection{
    action?: boolean | number
    objectNameSingular?: boolean | number
    properties?: ObjectRecordEventPropertiesGenqlSelection
    recordId?: boolean | number
    userId?: boolean | number
    workspaceMemberId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ObjectRecordEventPropertiesGenqlSelection{
    after?: boolean | number
    before?: boolean | number
    diff?: boolean | number
    updatedFields?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ObjectRecordEventWithQueryIdsGenqlSelection{
    objectRecordEvent?: ObjectRecordEventGenqlSelection
    queryIds?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ObjectRecordsPermissionsGenqlSelection{
    canCreateAllRecords?: boolean | number
    canDestroyAllRecords?: boolean | number
    canReadAllRecords?: boolean | number
    canReadSomeRecords?: boolean | number
    canSoftDeleteAllRecords?: boolean | number
    canUpdateAllRecords?: boolean | number
    objectMetadataId?: boolean | number
    /** @deprecated Use unreadableFields and uneditableFields */
    restrictedFields?: boolean | number
    rowLevelRecordsPermissions?: RowLevelRecordsPermissionsGenqlSelection
    uneditableFields?: boolean | number
    unreadableFields?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface OnboardingStepNavigationGenqlSelection{
    /** Onboarding status the user landed on */
    onboardingStatus?: boolean | number
    /** Step the user can go back to from there, if any */
    previousOnboardingStatus?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface OnboardingStepSuccessGenqlSelection{
    /** Boolean that confirms query was dispatched */
    success?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PageFilterValueInput {operand: ViewFilterOperand,pageLayoutFilterId: Scalars['UUID'],value: Scalars['String']}

export interface PageInfoGenqlSelection{
    /** The cursor of the last returned record. */
    endCursor?: boolean | number
    /** true if paging forward and there are more records. */
    hasNextPage?: boolean | number
    /** true if paging backwards and there are more records. */
    hasPreviousPage?: boolean | number
    /** The cursor of the first returned record. */
    startCursor?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PageLayoutGenqlSelection{
    applicationId?: boolean | number
    createdAt?: boolean | number
    createdByUserWorkspaceId?: boolean | number
    defaultTabToFocusOnMobileAndSidePanelId?: boolean | number
    deletedAt?: boolean | number
    filters?: PageLayoutFilterGenqlSelection
    id?: boolean | number
    isFirstTabPinned?: boolean | number
    isPrivate?: boolean | number
    isSystemSideEffect?: boolean | number
    name?: boolean | number
    objectMetadataId?: boolean | number
    tabs?: PageLayoutTabGenqlSelection
    type?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    width?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PageLayoutFilterGenqlSelection{
    bindings?: PageLayoutFilterBindingGenqlSelection
    defaultValue?: PageLayoutFilterDefaultValueGenqlSelection
    fieldMetadataId?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    label?: boolean | number
    position?: boolean | number
    targetObjectMetadataId?: boolean | number
    type?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PageLayoutFilterBindingGenqlSelection{
    fieldMetadataId?: boolean | number
    id?: boolean | number
    pageLayoutWidgetId?: boolean | number
    relationTargetFieldMetadataId?: boolean | number
    subFieldName?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PageLayoutFilterDefaultValueGenqlSelection{
    operand?: boolean | number
    value?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PageLayoutFilterDefaultValueInput {operand: ViewFilterOperand,value: Scalars['String']}

export interface PageLayoutTabGenqlSelection{
    applicationId?: boolean | number
    conditionalAvailability?: boolean | number
    createdAt?: boolean | number
    deletedAt?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    /** @deprecated isOverridden is deprecated */
    isOverridden?: boolean | number
    isSystemSideEffect?: boolean | number
    layoutMode?: boolean | number
    pageLayoutId?: boolean | number
    position?: boolean | number
    title?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    widgets?: PageLayoutWidgetGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PageLayoutWidgetGenqlSelection{
    applicationGrantedIframeMediaPermissions?: IframeMediaPermissionGenqlSelection
    applicationId?: boolean | number
    applicationName?: boolean | number
    conditionalAvailability?: boolean | number
    /** @deprecated Use conditionalAvailability instead */
    conditionalAvailabilityExpression?: boolean | number
    /** @deprecated Use conditionalAvailability instead */
    conditionalDisplay?: boolean | number
    configuration?: WidgetConfigurationGenqlSelection
    createdAt?: boolean | number
    deletedAt?: boolean | number
    /** @deprecated Use `position` instead. */
    gridPosition?: GridPositionGenqlSelection
    id?: boolean | number
    isActive?: boolean | number
    /** @deprecated isOverridden is deprecated */
    isOverridden?: boolean | number
    isSystemSideEffect?: boolean | number
    objectMetadataId?: boolean | number
    pageLayoutTabId?: boolean | number
    position?: PageLayoutWidgetPositionGenqlSelection
    title?: boolean | number
    type?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PageLayoutWidgetCanvasPositionGenqlSelection{
    layoutMode?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PageLayoutWidgetGridPositionGenqlSelection{
    column?: boolean | number
    columnSpan?: boolean | number
    layoutMode?: boolean | number
    row?: boolean | number
    rowSpan?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PageLayoutWidgetPositionGenqlSelection{
    on_PageLayoutWidgetCanvasPosition?:PageLayoutWidgetCanvasPositionGenqlSelection,
    on_PageLayoutWidgetGridPosition?:PageLayoutWidgetGridPositionGenqlSelection,
    on_PageLayoutWidgetVerticalListPosition?:PageLayoutWidgetVerticalListPositionGenqlSelection,
    __typename?: boolean | number
}

export interface PageLayoutWidgetVerticalListPositionGenqlSelection{
    heightBehavior?: boolean | number
    index?: boolean | number
    layoutMode?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PathCommandMenuItemPayloadGenqlSelection{
    path?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PermissionFlagGenqlSelection{
    applicationId?: boolean | number
    createdAt?: boolean | number
    description?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    isRelevantForAgents?: boolean | number
    isRelevantForApiKeys?: boolean | number
    isRelevantForUsers?: boolean | number
    key?: boolean | number
    label?: boolean | number
    permissionType?: boolean | number
    position?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PieChartConfigurationGenqlSelection{
    aggregateFieldMetadataId?: boolean | number
    aggregateOperation?: boolean | number
    color?: boolean | number
    configurationType?: boolean | number
    dateGranularity?: boolean | number
    description?: boolean | number
    displayCategoryLabel?: boolean | number
    displayDataLabel?: boolean | number
    displayLegend?: boolean | number
    filter?: boolean | number
    firstDayOfTheWeek?: boolean | number
    groupByFieldMetadataId?: boolean | number
    groupBySubFieldName?: boolean | number
    hideEmptyCategory?: boolean | number
    manualSortOrder?: boolean | number
    numberFormat?: boolean | number
    orderBy?: boolean | number
    showCenterMetric?: boolean | number
    splitMultiValueFields?: boolean | number
    timezone?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PieChartDataGenqlSelection{
    centerMetricRawValue?: boolean | number
    data?: PieChartDataItemGenqlSelection
    formattedToRawLookup?: boolean | number
    hasTooManyGroups?: boolean | number
    showCenterMetric?: boolean | number
    showDataLabels?: boolean | number
    showLegend?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PieChartDataInput {configuration: Scalars['JSON'],objectMetadataId: Scalars['UUID'],pageFilterValues?: (PageFilterValueInput[] | null),widgetId?: (Scalars['UUID'] | null)}

export interface PieChartDataItemGenqlSelection{
    key?: boolean | number
    value?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PlaceDetailsResultGenqlSelection{
    city?: boolean | number
    country?: boolean | number
    location?: LocationGenqlSelection
    postcode?: boolean | number
    state?: boolean | number
    street?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PreviewMessageCampaignAudienceInput {listId: Scalars['String'],unsubscribeTopicId?: (Scalars['String'] | null)}

export interface PreviewMessageCampaignSendInput {campaignId: Scalars['String'],scheduledAt?: (Scalars['DateTime'] | null)}

export interface PreviewMessageCampaignSendOutputDTOGenqlSelection{
    audience?: CampaignAudiencePreviewDTOGenqlSelection
    blockers?: MessageCampaignSendBlockerDTOGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PublicApplicationRegistrationGenqlSelection{
    id?: boolean | number
    isClaimingVerifiedClientName?: boolean | number
    isVerified?: boolean | number
    logoUrl?: boolean | number
    name?: boolean | number
    oAuthScopes?: boolean | number
    websiteUrl?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PublicCalendarChannelGenqlSelection{
    connectedAccount?: ConnectedAccountPublicDTOGenqlSelection
    connectedAccountId?: boolean | number
    handle?: boolean | number
    id?: boolean | number
    visibility?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PublicConnectionParametersOutputGenqlSelection{
    connectionSecurity?: boolean | number
    host?: boolean | number
    port?: boolean | number
    username?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PublicDomainGenqlSelection{
    applicationId?: boolean | number
    createdAt?: boolean | number
    domain?: boolean | number
    id?: boolean | number
    isValidated?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PublicFeatureFlagGenqlSelection{
    key?: boolean | number
    metadata?: PublicFeatureFlagMetadataGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PublicFeatureFlagMetadataGenqlSelection{
    description?: boolean | number
    icon?: boolean | number
    imagePath?: boolean | number
    label?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PublicImapSmtpCaldavConnectionParametersGenqlSelection{
    CALDAV?: PublicConnectionParametersOutputGenqlSelection
    IMAP?: PublicConnectionParametersOutputGenqlSelection
    SMTP?: PublicConnectionParametersOutputGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PublicWorkspaceDataGenqlSelection{
    accentColor?: boolean | number
    authBypassProviders?: AuthBypassProvidersGenqlSelection
    authProviders?: AuthProvidersGenqlSelection
    displayName?: boolean | number
    id?: boolean | number
    logo?: boolean | number
    uiScale?: boolean | number
    workspaceUrls?: WorkspaceUrlsGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface PublicWorkspaceDataSummaryGenqlSelection{
    displayName?: boolean | number
    id?: boolean | number
    logo?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface QueryGenqlSelection{
    accessGroupPropagationProgress?: AccessGroupPropagationProgressGenqlSelection
    /** @deprecated Use agentChatChannelSharing instead */
    agentChatChannelRoles?: AgentChatChannelRoleGenqlSelection
    agentChatChannelSharing?: (AgentChatChannelSharingGenqlSelection & { __args: {channelId: Scalars['UUID']} })
    agentChatChannelSummaries?: AgentChatChannelSummaryGenqlSelection
    agentChatChannelThreadIds?: (AgentChatChannelThreadIdsGenqlSelection & { __args: {after?: (Scalars['String'] | null), assignment?: (AgentChatChannelAssignmentFilter | null), channelId: Scalars['UUID'], filter?: (AgentChatChannelThreadFilter | null), first?: (Scalars['Int'] | null), status?: (AgentChatChannelThreadStatus | null)} })
    agentChatChannels?: AgentChatChannelGenqlSelection
    agentRunInsights?: (AgentRunInsightsGenqlSelection & { __args: {agentId: Scalars['UUID'], 
    /** IANA time zone the days are counted in */
    timeZone: Scalars['String']} })
    agentRunSummaries?: AgentRunSummaryGenqlSelection
    agentRuns?: (AgentRunGenqlSelection & { __args: {agentId: Scalars['UUID'], limit: Scalars['Int']} })
    aiChatUsage?: AiChatUsageGenqlSelection
    aiChatUserCreditsUsage?: AiChatUserCreditsUsageGenqlSelection
    apiKey?: (ApiKeyGenqlSelection & { __args: {input: GetApiKeyInput} })
    apiKeys?: ApiKeyGenqlSelection
    appConnection?: (AppConnectionGenqlSelection & { __args: {id: Scalars['ID']} })
    appConnections?: (AppConnectionGenqlSelection & { __args?: {filter?: (ListAppConnectionsInput | null)} })
    appKeyValue?: (AppKeyValueGenqlSelection & { __args: {key: Scalars['String'], scope?: (AppKeyValueScope | null)} })
    appMessageChannels?: (MessageChannelGenqlSelection & { __args?: {filter?: (ListAppMessageChannelsInput | null)} })
    appMessageFolders?: (MessageFolderGenqlSelection & { __args?: {filter?: (ListAppMessageFoldersInput | null)} })
    applicationConnectedAccounts?: (ApplicationConnectedAccountDTOGenqlSelection & { __args: {applicationId: Scalars['UUID']} })
    applicationConnectionProviders?: (ApplicationConnectionProviderGenqlSelection & { __args: {applicationId: Scalars['UUID']} })
    applicationCoreGraphqlSchema?: { __args: {applicationUniversalIdentifier: Scalars['String']} }
    applicationRegistrationTarballUrl?: { __args: {id: Scalars['String']} }
    applicationSdkClientChecksums?: (SdkClientChecksumsGenqlSelection & { __args: {applicationId: Scalars['UUID']} })
    barChartData?: (BarChartDataGenqlSelection & { __args: {input: BarChartDataInput} })
    billingApplicationConnectedAccountOwners?: BillingApplicationConnectedAccountOwnerGenqlSelection
    billingApplicationInclusions?: BillingApplicationInclusionGenqlSelection
    billingPartnerCode?: BillingPartnerCodeGenqlSelection
    billingPlans?: BillingPlanGenqlSelection
    billingPortalSession?: (BillingSessionGenqlSelection & { __args?: {forPaymentMethodUpdate?: (Scalars['Boolean'] | null), returnUrlPath?: (Scalars['String'] | null)} })
    calendarChannels?: PublicCalendarChannelGenqlSelection
    callRecordingIdForCalendarEvent?: { __args: {calendarEventId: Scalars['UUID']} }
    callRecordingIdForCall?: { __args: {callId: Scalars['UUID']} }
    chatFollowUps?: (ChatFollowUpGenqlSelection & { __args: {threadId: Scalars['UUID']} })
    chatMessages?: (AgentMessageGenqlSelection & { __args?: {agentUniversalIdentifier?: (Scalars['UUID'] | null), threadId?: (Scalars['UUID'] | null), threadKey?: (Scalars['String'] | null)} })
    chatStreamCatchupChunks?: (ChatStreamCatchupChunksGenqlSelection & { __args?: {agentUniversalIdentifier?: (Scalars['UUID'] | null), threadId?: (Scalars['UUID'] | null), threadKey?: (Scalars['String'] | null)} })
    chatThread?: (AgentChatThreadGenqlSelection & { __args: {id: Scalars['UUID']} })
    checkUserExists?: (CheckUserExistGenqlSelection & { __args: {captchaToken?: (Scalars['String'] | null), email: Scalars['String']} })
    checkWorkspaceInviteHashIsValid?: (WorkspaceInviteHashValidGenqlSelection & { __args: {inviteHash: Scalars['String']} })
    checkWorkspaceSubdomainAvailability?: (SubdomainAvailabilityDTOGenqlSelection & { __args: {subdomain: Scalars['String']} })
    commandMenuItem?: (CommandMenuItemGenqlSelection & { __args: {id: Scalars['UUID']} })
    commandMenuItems?: CommandMenuItemGenqlSelection
    compileEmailDocumentHtml?: (CompiledEmailDocumentHtmlGenqlSelection & { __args: {body: Scalars['String'], shouldPrettify?: (Scalars['Boolean'] | null)} })
    connectionChecks?: (ConnectionCheckResultGenqlSelection & { __args: {connectionProviderId: Scalars['UUID']} })
    currentUser?: UserGenqlSelection
    currentUserApplicationAuthorizations?: ApplicationAuthorizationGenqlSelection
    currentUserSessions?: UserSessionGenqlSelection
    currentWorkspace?: WorkspaceGenqlSelection
    enterpriseCheckoutSession?: { __args: {billingInterval?: (Scalars['String'] | null)} } | boolean | number
    enterprisePortalSession?: { __args: {returnUrlPath?: (Scalars['String'] | null)} } | boolean | number
    enterpriseSubscriptionStatus?: EnterpriseSubscriptionStatusDTOGenqlSelection
    eventLogs?: (EventLogQueryResultGenqlSelection & { __args: {input: EventLogQueryInput} })
    exportApplication?: (ApplicationExportGenqlSelection & { __args: {shouldIncludeDependencies?: (Scalars['Boolean'] | null), shouldIncludeLogicFunctionSources?: (Scalars['Boolean'] | null), shouldIncludePublicAssets?: (Scalars['Boolean'] | null), shouldIncludeSourceDependencies?: (Scalars['Boolean'] | null), shouldIncludeSourceFiles?: (Scalars['Boolean'] | null), universalIdentifier: Scalars['UUID']} })
    field?: (FieldGenqlSelection & { __args: {
    /** The id of the record to find. */
    id: Scalars['UUID']} })
    fields?: (FieldConnectionGenqlSelection & { __args: {
    /** Specify to filter the records returned. */
    filter: FieldFilter, 
    /** Limit or page results. */
    paging: CursorPaging} })
    findApplicationFiles?: (ApplicationFileGenqlSelection & { __args: {applicationUniversalIdentifier: Scalars['String']} })
    findApplicationPendingDeferredOperationCount?: { __args: {universalIdentifier: Scalars['String']} }
    findApplicationRegistrationByClientId?: (PublicApplicationRegistrationGenqlSelection & { __args: {clientId: Scalars['String']} })
    findApplicationRegistrationByUniversalIdentifier?: (ApplicationRegistrationGenqlSelection & { __args: {universalIdentifier: Scalars['String']} })
    findApplicationRegistrationMonitoring?: (ApplicationMonitoringGenqlSelection & { __args: {id: Scalars['String'], periodEnd?: (Scalars['DateTime'] | null), periodStart?: (Scalars['DateTime'] | null)} })
    findApplicationRegistrationStats?: (ApplicationRegistrationStatsGenqlSelection & { __args: {id: Scalars['String'], periodEnd?: (Scalars['DateTime'] | null), periodStart?: (Scalars['DateTime'] | null)} })
    findApplicationRegistrationVariables?: (ApplicationRegistrationVariableGenqlSelection & { __args: {applicationRegistrationId: Scalars['String']} })
    findClaimableApplicationRegistration?: (ClaimableApplicationRegistrationGenqlSelection & { __args?: {sourcePackage?: (Scalars['String'] | null), universalIdentifier?: (Scalars['String'] | null)} })
    findInstallApplicationJobStatus?: (JobStatusGenqlSelection & { __args: {jobId?: (Scalars['String'] | null), universalIdentifier: Scalars['String']} })
    findManyAgents?: AgentGenqlSelection
    findManyApplicationRegistrations?: ApplicationRegistrationGenqlSelection
    findManyApplications?: ApplicationGenqlSelection
    findManyEventMetadata?: EventMetadataGenqlSelection
    findManyLogicFunctions?: LogicFunctionGenqlSelection
    findManyMarketplaceApps?: (MarketplaceAppGenqlSelection & { __args?: {universalIdentifiers?: (Scalars['String'][] | null)} })
    findManyPublicDomains?: PublicDomainGenqlSelection
    findMarketplaceAppDetail?: (MarketplaceAppDetailGenqlSelection & { __args: {universalIdentifier: Scalars['String']} })
    findOneAgent?: (AgentGenqlSelection & { __args: {input: AgentIdInput} })
    findOneApplication?: (ApplicationGenqlSelection & { __args?: {id?: (Scalars['UUID'] | null), universalIdentifier?: (Scalars['UUID'] | null)} })
    findOneApplicationRegistration?: (ApplicationRegistrationGenqlSelection & { __args: {id: Scalars['String']} })
    findOneLogicFunction?: (LogicFunctionGenqlSelection & { __args: {input: LogicFunctionIdInput} })
    findUninstallApplicationJobStatus?: (JobStatusGenqlSelection & { __args: {jobId?: (Scalars['String'] | null), universalIdentifier: Scalars['String']} })
    findUpgradeApplicationJobStatus?: (JobStatusGenqlSelection & { __args: {jobId?: (Scalars['String'] | null), universalIdentifier: Scalars['String']} })
    findWorkspaceAiStats?: WorkspaceAiStatsGenqlSelection
    findWorkspaceFromInviteHash?: (WorkspaceFromInviteHashGenqlSelection & { __args: {inviteHash: Scalars['String']} })
    findWorkspaceInvitations?: WorkspaceInvitationGenqlSelection
    frontComponent?: (FrontComponentGenqlSelection & { __args: {id: Scalars['UUID']} })
    frontComponents?: FrontComponentGenqlSelection
    getAddressDetails?: (PlaceDetailsResultGenqlSelection & { __args: {placeId: Scalars['String'], token: Scalars['String']} })
    getAiSystemPromptPreview?: AiSystemPromptPreviewGenqlSelection
    getApiKeyRoles?: RoleGenqlSelection
    getApprovedAccessDomains?: ApprovedAccessDomainGenqlSelection
    getAutoCompleteAddress?: (AutocompleteResultGenqlSelection & { __args: {address: Scalars['String'], country?: (Scalars['String'] | null), isFieldCity?: (Scalars['Boolean'] | null), token: Scalars['String']} })
    getAvailablePackages?: { __args: {input: LogicFunctionIdInput} }
    getConnectedImapSmtpCaldavAccount?: (ConnectedImapSmtpCaldavAccountGenqlSelection & { __args: {id: Scalars['UUID']} })
    getEmailingDomains?: EmailingDomainGenqlSelection
    getInviteSuggestions?: InviteSuggestionGenqlSelection
    getJobs?: (JobStatusGenqlSelection & { __args: {jobIds: Scalars['String'][]} })
    getLogicFunctionSourceCode?: { __args: {input: LogicFunctionIdInput} }
    getPageLayout?: (PageLayoutGenqlSelection & { __args: {id: Scalars['String']} })
    getPageLayoutTab?: (PageLayoutTabGenqlSelection & { __args: {id: Scalars['String']} })
    getPageLayoutTabs?: (PageLayoutTabGenqlSelection & { __args: {pageLayoutId: Scalars['String']} })
    getPageLayoutWidget?: (PageLayoutWidgetGenqlSelection & { __args: {id: Scalars['String']} })
    getPageLayoutWidgets?: (PageLayoutWidgetGenqlSelection & { __args: {pageLayoutTabId: Scalars['String']} })
    getPageLayouts?: (PageLayoutGenqlSelection & { __args?: {objectMetadataId?: (Scalars['String'] | null), pageLayoutType?: (PageLayoutType | null)} })
    getPermissionFlags?: PermissionFlagGenqlSelection
    getPublicWorkspaceDataByDomain?: (PublicWorkspaceDataGenqlSelection & { __args?: {origin?: (Scalars['String'] | null)} })
    getPublicWorkspaceDataById?: (PublicWorkspaceDataSummaryGenqlSelection & { __args: {id: Scalars['UUID']} })
    getResourceCreditUsage?: BillingResourceCreditUsageGenqlSelection
    getRole?: (RoleGenqlSelection & { __args: {id: Scalars['UUID']} })
    getRoles?: RoleGenqlSelection
    getSSOIdentityProviders?: FindAvailableSSOIDPGenqlSelection
    getToolIndex?: ToolIndexEntryGenqlSelection
    getToolInputSchema?: { __args: {toolName: Scalars['String']} }
    getUsageAnalytics?: (UsageAnalyticsGenqlSelection & { __args?: {input?: (UsageAnalyticsInput | null)} })
    getView?: (ViewGenqlSelection & { __args: {id: Scalars['String']} })
    getViewField?: (ViewFieldGenqlSelection & { __args: {id: Scalars['String']} })
    getViewFieldGroup?: (ViewFieldGroupGenqlSelection & { __args: {id: Scalars['String']} })
    getViewFieldGroups?: (ViewFieldGroupGenqlSelection & { __args: {viewId: Scalars['String']} })
    getViewFields?: (ViewFieldGenqlSelection & { __args: {viewId: Scalars['String']} })
    getViewFilter?: (ViewFilterGenqlSelection & { __args: {id: Scalars['String']} })
    getViewFilterGroup?: (ViewFilterGroupGenqlSelection & { __args: {id: Scalars['String']} })
    getViewFilterGroups?: (ViewFilterGroupGenqlSelection & { __args?: {viewId?: (Scalars['String'] | null)} })
    getViewFilters?: (ViewFilterGenqlSelection & { __args?: {viewId?: (Scalars['String'] | null)} })
    getViewGroup?: (ViewGroupGenqlSelection & { __args: {id: Scalars['String']} })
    getViewGroups?: (ViewGroupGenqlSelection & { __args?: {viewId?: (Scalars['String'] | null)} })
    getViewSort?: (ViewSortGenqlSelection & { __args: {id: Scalars['String']} })
    getViewSorts?: (ViewSortGenqlSelection & { __args?: {viewId?: (Scalars['String'] | null)} })
    getViews?: (ViewGenqlSelection & { __args?: {objectMetadataId?: (Scalars['String'] | null), viewTypes?: (ViewType[] | null)} })
    getWorkspaceCreationDefaults?: WorkspaceCreationDefaultsDTOGenqlSelection
    gettingStartedProgress?: GettingStartedProgressGenqlSelection
    gettingStartedWorkflowPreviews?: GettingStartedWorkflowPreviewGenqlSelection
    githubClaimAuthorizationUrl?: { __args: {applicationRegistrationId: Scalars['String']} }
    inboxAttention?: InboxAttentionGenqlSelection
    isApplicationStopped?: { __args: {applicationUniversalIdentifier: Scalars['String']} }
    lineChartData?: (LineChartDataGenqlSelection & { __args: {input: LineChartDataInput} })
    mcpServer?: (McpServerGenqlSelection & { __args: {id: Scalars['UUID']} })
    mcpServers?: McpServerGenqlSelection
    messageSuppressions?: (MessageSuppressionListGenqlSelection & { __args: {input: FindMessageSuppressionsInput} })
    metadataSharing?: (MetadataSharingDTOGenqlSelection & { __args: {metadata: ShareableMetadataInput} })
    metadataTranslations?: (MetadataTranslationGenqlSelection & { __args: {input: MetadataTranslationsInput} })
    minimalMetadata?: MinimalMetadataGenqlSelection
    mostlyEmptyFieldMetadataIds?: { __args: {objectMetadataId: Scalars['UUID']} }
    myApplicationPreferences?: ApplicationPreferencesGenqlSelection
    myCalendarChannels?: (CalendarChannelGenqlSelection & { __args?: {connectedAccountId?: (Scalars['UUID'] | null)} })
    myConnectedAccounts?: ConnectedAccountPublicDTOGenqlSelection
    myMessageChannels?: (MessageChannelGenqlSelection & { __args?: {connectedAccountId?: (Scalars['UUID'] | null)} })
    myMessageFolders?: (MessageFolderGenqlSelection & { __args?: {messageChannelId?: (Scalars['UUID'] | null)} })
    myUserApplicationVariables?: WorkspaceMemberApplicationVariablesGenqlSelection
    navigationMenuItem?: (NavigationMenuItemGenqlSelection & { __args: {id: Scalars['UUID']} })
    navigationMenuItems?: NavigationMenuItemGenqlSelection
    oAuthClientInstallRequestStatus?: { __args: {clientId: Scalars['String']} }
    object?: (ObjectGenqlSelection & { __args: {
    /** The id of the record to find. */
    id: Scalars['UUID']} })
    objectRecordCounts?: ObjectRecordCountGenqlSelection
    objects?: (ObjectConnectionGenqlSelection & { __args: {
    /** Specify to filter the records returned. */
    filter: ObjectFilter, 
    /** Limit or page results. */
    paging: CursorPaging} })
    onlineWorkspaceMemberIds?: boolean | number
    pendingOAuthClientInstallRequests?: OAuthClientInstallRequestGenqlSelection
    pieChartData?: (PieChartDataGenqlSelection & { __args: {input: PieChartDataInput} })
    previewMessageCampaignAudience?: (CampaignAudiencePreviewDTOGenqlSelection & { __args: {input: PreviewMessageCampaignAudienceInput} })
    previewMessageCampaignSend?: (PreviewMessageCampaignSendOutputDTOGenqlSelection & { __args: {input: PreviewMessageCampaignSendInput} })
    publicMarketplaceAppDetail?: (MarketplaceAppDetailGenqlSelection & { __args: {universalIdentifier: Scalars['String']} })
    publicMarketplaceApps?: MarketplaceAppGenqlSelection
    recordPermissions?: (RecordPermissionsResultGenqlSelection & { __args: {targets: RecordTargetInput[]} })
    recordSharing?: (RecordSharingDTOGenqlSelection & { __args: {target: RecordTargetInput} })
    relatedRecordPaths?: RelatedRecordPathGenqlSelection
    rolesBypassingChannelVisibility?: RolesBypassingChannelVisibilityGenqlSelection
    sharedItems?: (SharedItemDTOGenqlSelection & { __args: {principal: RecordSharePrincipalInput} })
    skill?: (SkillGenqlSelection & { __args: {id: Scalars['UUID']} })
    skills?: SkillGenqlSelection
    suspendedUserWorkspaces?: UserWorkspaceGenqlSelection
    timelineActivityTypes?: TimelineActivityTypeGenqlSelection
    /** The triggers of one logic function, agent or workflow: pass exactly one id */
    triggers?: (TriggerGenqlSelection & { __args?: {agentId?: (Scalars['UUID'] | null), logicFunctionId?: (Scalars['UUID'] | null), workflowId?: (Scalars['UUID'] | null)} })
    /** The triggers an event starts, among those whose target the caller may read */
    triggersOfEvent?: (TriggerGenqlSelection & { __args: {eventUniversalIdentifier: Scalars['UUID']} })
    twoFactorAuthenticationBackupCodeStatus?: TwoFactorAuthenticationBackupCodeStatusGenqlSelection
    twoFactorAuthenticationRecoveryStatus?: (TwoFactorAuthenticationRecoveryStatusGenqlSelection & { __args: {userId: Scalars['UUID']} })
    unsubscribeTopics?: UnsubscribeTopicGenqlSelection
    usageLimits?: UsageLimitGenqlSelection
    usageQuotaDefinitions?: UsageQuotaDefinitionsGenqlSelection
    usageQuotaScopeConsumption?: (UsageQuotaScopeConsumptionGenqlSelection & { __args: {input: UsageQuotaScopeInput} })
    usageQuotasWithConsumption?: UsageQuotaWithConsumptionGenqlSelection
    validatePasswordResetToken?: (ValidatePasswordResetTokenGenqlSelection & { __args: {passwordResetToken: Scalars['String']} })
    validationRules?: (ValidationRuleGenqlSelection & { __args: {objectMetadataId: Scalars['UUID']} })
    validationRulesReadingField?: (ValidationRuleGenqlSelection & { __args: {fieldMetadataId: Scalars['UUID']} })
    webhook?: (WebhookGenqlSelection & { __args: {id: Scalars['UUID']} })
    webhooks?: WebhookGenqlSelection
    workspaceApplicationAuthorizations?: (ApplicationAuthorizationGenqlSelection & { __args?: {applicationId?: (Scalars['UUID'] | null)} })
    workspaceApplicationConnectedMemberCounts?: ApplicationConnectedMemberCountGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RatioAggregateConfigGenqlSelection{
    fieldMetadataId?: boolean | number
    optionValue?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RecordExportGenqlSelection{
    downloadPath?: boolean | number
    errorMessage?: boolean | number
    filename?: boolean | number
    id?: boolean | number
    progress?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RecordIdentifierGenqlSelection{
    id?: boolean | number
    imageIdentifier?: boolean | number
    labelIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RecordPermissionsDTOGenqlSelection{
    canDelete?: boolean | number
    canRead?: boolean | number
    canSoftDelete?: boolean | number
    canUpdate?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RecordPermissionsResultGenqlSelection{
    objectMetadataId?: boolean | number
    permissions?: RecordPermissionsDTOGenqlSelection
    recordId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RecordSharePrincipalInput {roleId?: (Scalars['UUID'] | null),workspaceMemberId?: (Scalars['UUID'] | null)}

export interface RecordSharingDTOGenqlSelection{
    canManageSharing?: boolean | number
    hasManagedGeneralAccess?: boolean | number
    isPrivate?: boolean | number
    isShareable?: boolean | number
    permissions?: RecordPermissionsDTOGenqlSelection
    roles?: RecordSharingRoleDTOGenqlSelection
    shares?: RecordSharingGrantDTOGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RecordSharingGrantDTOGenqlSelection{
    accessLevel?: boolean | number
    id?: boolean | number
    principalId?: boolean | number
    principalRoleId?: boolean | number
    principalType?: boolean | number
    rowCause?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RecordSharingRoleDTOGenqlSelection{
    canRead?: boolean | number
    canUpdate?: boolean | number
    id?: boolean | number
    label?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RecordTableConfigurationGenqlSelection{
    configurationType?: boolean | number
    isUIEditable?: boolean | number
    recordLimit?: boolean | number
    viewId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RecordTargetInput {objectMetadataId: Scalars['UUID'],recordId: Scalars['UUID']}

export interface RelatedRecordPathGenqlSelection{
    firstFieldMetadataId?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    isInherent?: boolean | number
    objectMetadataId?: boolean | number
    secondFieldMetadataId?: boolean | number
    thirdFieldMetadataId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RelationGenqlSelection{
    sourceFieldMetadata?: FieldGenqlSelection
    sourceObjectMetadata?: ObjectGenqlSelection
    targetFieldMetadata?: FieldGenqlSelection
    targetObjectMetadata?: ObjectGenqlSelection
    type?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RemoveQueryFromEventStreamInput {eventStreamId: Scalars['String'],queryId: Scalars['String']}

export interface ReportAppConnectionAuthFailureInput {id: Scalars['ID'],reason?: (Scalars['String'] | null)}

export interface ResendEmailVerificationTokenGenqlSelection{
    success?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RevokeApiKeyInput {id: Scalars['UUID']}

export interface RichTextBodyGenqlSelection{
    /** @deprecated Use markdown or tiptap instead. This value is cleared whenever the field is written in another format. */
    blocknote?: boolean | number
    markdown?: boolean | number
    tiptap?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RoleGenqlSelection{
    agents?: AgentGenqlSelection
    apiKeys?: ApiKeyForRoleGenqlSelection
    applicationId?: boolean | number
    areRecordPermissionsEditable?: boolean | number
    /** @deprecated Use canAccessAllInboxChannels instead. */
    canAccessAllAgentChatChannels?: boolean | number
    /** Applies to applications without their own role application entry: the role can use them with all their permissions */
    canAccessAllApplications?: boolean | number
    canAccessAllInboxChannels?: boolean | number
    canAccessAllTools?: boolean | number
    canBeAssignedToAgents?: boolean | number
    canBeAssignedToApiKeys?: boolean | number
    canBeAssignedToUsers?: boolean | number
    canDestroyAllObjectRecords?: boolean | number
    canReadAllObjectRecords?: boolean | number
    canSoftDeleteAllObjectRecords?: boolean | number
    canUpdateAllObjectRecords?: boolean | number
    canUpdateAllSettings?: boolean | number
    description?: boolean | number
    fieldPermissions?: FieldPermissionGenqlSelection
    icon?: boolean | number
    id?: boolean | number
    isEditable?: boolean | number
    label?: boolean | number
    /** The whole role, as saveRole takes it */
    manifest?: boolean | number
    objectPermissions?: ObjectPermissionGenqlSelection
    permissionFlags?: RolePermissionFlagGenqlSelection
    roleApplications?: RoleApplicationGenqlSelection
    rowLevelPermissionFieldPermissions?: FieldPermissionGenqlSelection
    rowLevelPermissionPredicateGroups?: RowLevelPermissionPredicateGroupGenqlSelection
    rowLevelPermissionPredicates?: RowLevelPermissionPredicateGenqlSelection
    rowLevelPermissionRules?: RowLevelPermissionRuleGenqlSelection
    universalIdentifier?: boolean | number
    workspaceMembers?: WorkspaceMemberGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RoleApplicationGenqlSelection{
    authorizedApplicationId?: boolean | number
    authorizedApplicationUniversalIdentifier?: boolean | number
    canAccessAllPermissionFlags?: boolean | number
    canAccessApplication?: boolean | number
    id?: boolean | number
    roleId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RolePermissionFlagGenqlSelection{
    /** @deprecated Use permissionFlagUniversalIdentifier */
    flag?: boolean | number
    id?: boolean | number
    permissionFlagUniversalIdentifier?: boolean | number
    roleId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RolesBypassingChannelVisibilityGenqlSelection{
    calendarEvents?: ChannelVisibilityBypassingRolesGenqlSelection
    messages?: ChannelVisibilityBypassingRolesGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RotateClientSecretGenqlSelection{
    clientSecret?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RowLevelPermissionPredicateGenqlSelection{
    fieldMetadataId?: boolean | number
    id?: boolean | number
    objectMetadataId?: boolean | number
    operand?: boolean | number
    positionInRowLevelPermissionPredicateGroup?: boolean | number
    relationFieldMetadataId?: boolean | number
    roleId?: boolean | number
    rowLevelPermissionPredicateGroupId?: boolean | number
    rowLevelPermissionRuleId?: boolean | number
    subFieldName?: boolean | number
    universalIdentifier?: boolean | number
    value?: boolean | number
    workspaceMemberFieldMetadataId?: boolean | number
    workspaceMemberRelationFieldMetadataId?: boolean | number
    workspaceMemberRelationFilterFieldMetadataId?: boolean | number
    workspaceMemberRelationFilterValues?: boolean | number
    workspaceMemberSubFieldName?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RowLevelPermissionPredicateGroupGenqlSelection{
    canDestroyRecords?: boolean | number
    canReadRecords?: boolean | number
    canSoftDeleteRecords?: boolean | number
    canUpdateRecords?: boolean | number
    id?: boolean | number
    logicalOperator?: boolean | number
    objectMetadataId?: boolean | number
    parentRowLevelPermissionPredicateGroupId?: boolean | number
    positionInRowLevelPermissionPredicateGroup?: boolean | number
    roleId?: boolean | number
    rowLevelPermissionRuleId?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RowLevelPermissionRuleGenqlSelection{
    canCreateRecords?: boolean | number
    canDestroyRecords?: boolean | number
    canReadRecords?: boolean | number
    canSoftDeleteRecords?: boolean | number
    canUpdateRecords?: boolean | number
    id?: boolean | number
    objectMetadataId?: boolean | number
    universalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RowLevelPermissionRuleInput {canCreateRecords?: (Scalars['Boolean'] | null),canDestroyRecords?: (Scalars['Boolean'] | null),canReadRecords?: (Scalars['Boolean'] | null),canSoftDeleteRecords?: (Scalars['Boolean'] | null),canUpdateRecords?: (Scalars['Boolean'] | null),id?: (Scalars['UUID'] | null),predicateGroups?: (RowLevelPermissionRulePredicateGroupInput[] | null),predicates?: (RowLevelPermissionRulePredicateInput[] | null)}

export interface RowLevelPermissionRulePredicateGroupInput {id?: (Scalars['UUID'] | null),logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator,position?: (Scalars['Float'] | null),predicateGroups?: (RowLevelPermissionRulePredicateGroupInput[] | null),predicates?: (RowLevelPermissionRulePredicateInput[] | null)}

export interface RowLevelPermissionRulePredicateInput {fieldMetadataId: Scalars['UUID'],id?: (Scalars['UUID'] | null),operand: RowLevelPermissionPredicateOperand,position?: (Scalars['Float'] | null),relationFieldMetadataId?: (Scalars['UUID'] | null),subFieldName?: (Scalars['String'] | null),value?: (Scalars['JSON'] | null),workspaceMemberFieldMetadataId?: (Scalars['String'] | null),workspaceMemberRelationFieldMetadataId?: (Scalars['UUID'] | null),workspaceMemberRelationFilterFieldMetadataId?: (Scalars['UUID'] | null),workspaceMemberRelationFilterValues?: (Scalars['String'][] | null),workspaceMemberSubFieldName?: (Scalars['String'] | null)}

export interface RowLevelRecordsPermissionsGenqlSelection{
    canCreateRecords?: boolean | number
    canDestroyRecords?: boolean | number
    canReadRecords?: boolean | number
    canSoftDeleteRecords?: boolean | number
    canUpdateRecords?: boolean | number
    predicateGroups?: RowLevelPermissionPredicateGroupGenqlSelection
    predicates?: RowLevelPermissionPredicateGenqlSelection
    ruleId?: boolean | number
    uneditableFields?: boolean | number
    unreadableFields?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RunAgentInput {additionalInstructions?: (Scalars['String'] | null),agentUniversalIdentifier: Scalars['String'],input?: (RunAgentMessageInput[] | null),messages?: (RunAgentMessageInput[] | null),prompt?: (Scalars['String'] | null),responseFormat?: (Scalars['JSON'] | null),runAsWorkspaceMemberId?: (Scalars['UUID'] | null),thread?: (RunAgentThreadInput | null),waitForCompletion?: (Scalars['Boolean'] | null)}

export interface RunAgentMessageAttachmentInput {fileId: Scalars['UUID'],filename?: (Scalars['String'] | null)}

export interface RunAgentMessageInput {attachments?: (RunAgentMessageAttachmentInput[] | null),content: Scalars['String'],role: RunAgentMessageRole}

export interface RunAgentResultGenqlSelection{
    error?: boolean | number
    result?: boolean | number
    runId?: boolean | number
    status?: boolean | number
    success?: boolean | number
    threadId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface RunAgentThreadInput {key: Scalars['String'],title?: (Scalars['String'] | null)}

export interface RunSettingsFormAiInput {form: Scalars['JSON'],formType: SettingsFormAiFormType,messages: RunAgentMessageInput[],modelId?: (Scalars['String'] | null),runId: Scalars['UUID']}

export interface SSOConnectionGenqlSelection{
    id?: boolean | number
    issuer?: boolean | number
    name?: boolean | number
    status?: boolean | number
    type?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SSOIdentityProviderGenqlSelection{
    id?: boolean | number
    issuer?: boolean | number
    name?: boolean | number
    status?: boolean | number
    type?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SdkClientChecksumsGenqlSelection{
    core?: boolean | number
    metadata?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SearchFieldGenqlSelection{
    createdAt?: boolean | number
    fieldMetadataId?: boolean | number
    id?: boolean | number
    position?: boolean | number
    tsVectorFieldMetadataId?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SendAppChannelMessageAttachmentInput {id: Scalars['UUID'],name: Scalars['String']}

export interface SendAppChannelMessageEmailInput {bcc?: (Scalars['String'] | null),body: Scalars['String'],cc?: (Scalars['String'] | null),inReplyTo?: (Scalars['String'] | null),subject: Scalars['String'],to: Scalars['String']}

export interface SendAppChannelMessageInput {attachments?: (SendAppChannelMessageAttachmentInput[] | null),email?: (SendAppChannelMessageEmailInput | null),idempotencyKey: Scalars['UUID'],messageChannelId: Scalars['UUID'],messageThreadId: Scalars['UUID'],text?: (Scalars['String'] | null)}

export interface SendAppChannelMessageOutputGenqlSelection{
    messageId?: boolean | number
    messageThreadId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SendChatMessageResultGenqlSelection{
    mentionedParticipantWorkspaceMemberIds?: boolean | number
    messageId?: boolean | number
    queued?: boolean | number
    recipientParticipantWorkspaceMemberIds?: boolean | number
    streamId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SendEmailAttachmentInput {id: Scalars['String'],name: Scalars['String']}

export interface SendEmailInput {bcc?: (Scalars['String'] | null),body: Scalars['String'],cc?: (Scalars['String'] | null),connectedAccountId: Scalars['String'],draftMessageId?: (Scalars['String'] | null),files?: (SendEmailAttachmentInput[] | null),fromHandle?: (Scalars['String'] | null),inReplyTo?: (Scalars['String'] | null),subject: Scalars['String'],targetRecord?: (SendEmailTargetRecordInput | null),to: Scalars['String']}

export interface SendEmailOutputGenqlSelection{
    error?: boolean | number
    messageThreadId?: boolean | number
    success?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SendEmailTargetRecordInput {objectNameSingular: Scalars['String'],recordId: Scalars['UUID']}

export interface SendEmailViaDomainOutputGenqlSelection{
    messageId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SendInboxMessageInput {assigneeWorkspaceMemberId?: (Scalars['UUID'] | null),idempotencyKey: Scalars['String'],inboxChannelUniversalIdentifier?: (Scalars['UUID'] | null),text: Scalars['String'],threadKey: Scalars['String'],title: Scalars['String'],toolCall?: (Scalars['JSON'] | null),toolCalls?: (Scalars['JSON'][] | null),workspaceMemberIds?: (Scalars['UUID'][] | null)}

export interface SendInboxMessageResultGenqlSelection{
    threadId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SendInvitationsGenqlSelection{
    errors?: boolean | number
    result?: WorkspaceInvitationGenqlSelection
    /** Boolean that confirms query was dispatched */
    success?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SendMessageCampaignInput {campaignId: Scalars['String'],scheduledAt?: (Scalars['DateTime'] | null)}

export interface SendMessageCampaignOutputDTOGenqlSelection{
    audience?: CampaignAudiencePreviewDTOGenqlSelection
    campaignId?: boolean | number
    queuedCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SendMessageCampaignTestInput {body: Scalars['String'],fromAddress: Scalars['String'],subject: Scalars['String'],toAddress: Scalars['String'],unsubscribeTopicId?: (Scalars['String'] | null)}

export interface SentryGenqlSelection{
    dsn?: boolean | number
    environment?: boolean | number
    release?: boolean | number
    tracesSampleRate?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SetAppKeyValueInput {key: Scalars['String'],scope?: (AppKeyValueScope | null),value?: (Scalars['JSON'] | null)}

export interface SetInboxAttentionPreferencesInput {preferences: InboxPreferenceInput[]}

export interface SettingsFormAiResultGenqlSelection{
    error?: boolean | number
    formUpdate?: boolean | number
    object?: boolean | number
    runId?: boolean | number
    success?: boolean | number
    text?: boolean | number
    usage?: AiRunUsageGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SettingsMenuItemGenqlSelection{
    applicationId?: boolean | number
    createdAt?: boolean | number
    frontComponentId?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    position?: boolean | number
    scope?: boolean | number
    slug?: boolean | number
    title?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SetupOIDCSsoInput {clientID: Scalars['String'],clientSecret: Scalars['String'],issuer: Scalars['String'],name: Scalars['String']}

export interface SetupSAMLSsoInput {certificate: Scalars['String'],fingerprint?: (Scalars['String'] | null),id: Scalars['UUID'],issuer: Scalars['String'],name: Scalars['String'],ssoURL: Scalars['String']}

export interface SetupSsoGenqlSelection{
    id?: boolean | number
    issuer?: boolean | number
    name?: boolean | number
    status?: boolean | number
    type?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ShareableMetadataInput {metadataId: Scalars['UUID'],metadataName: ShareableMetadataName}

export interface SharedItemDTOGenqlSelection{
    accessLevel?: boolean | number
    id?: boolean | number
    label?: boolean | number
    metadataId?: boolean | number
    metadataName?: boolean | number
    ownerWorkspaceMemberId?: boolean | number
    principalId?: boolean | number
    principalType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SignUpGenqlSelection{
    isEmailVerified?: boolean | number
    loginToken?: AuthTokenGenqlSelection
    workspace?: WorkspaceUrlsAndIdGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SignUpInNewWorkspaceInput {affiliatePartnerName?: (Scalars['String'] | null),captchaToken?: (Scalars['String'] | null),displayName?: (Scalars['String'] | null),subdomain?: (Scalars['String'] | null)}

export interface SkillGenqlSelection{
    applicationId?: boolean | number
    content?: boolean | number
    createdAt?: boolean | number
    description?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    /** @deprecated Derived from applicationId and removed in 2.54: compare applicationId with the workspace custom application instead. */
    isCustom?: boolean | number
    isSystem?: boolean | number
    label?: boolean | number
    name?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface StandaloneRichTextConfigurationGenqlSelection{
    body?: RichTextBodyGenqlSelection
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface StartAppChannelConversationInput {idempotencyKey: Scalars['UUID'],messageChannelId: Scalars['UUID'],personId: Scalars['UUID'],text: Scalars['String']}

export interface StartWorkspaceSetupChatResultGenqlSelection{
    outcome?: boolean | number
    thread?: AgentChatThreadGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface StopGenerateInput {runId: Scalars['UUID']}

export interface StopImpersonationGenqlSelection{
    canRestoreImpersonatorSession?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SubdomainAvailabilityDTOGenqlSelection{
    available?: boolean | number
    isValid?: boolean | number
    suggestedSubdomain?: boolean | number
    suggestedSubdomains?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SubscriptionGenqlSelection{
    eventLogsLive?: (EventLogRecordGenqlSelection & { __args: {fieldFilters?: (EventLogFieldFilterInput[] | null), table: EventLogTable} })
    exportQueryResults?: (RecordExportGenqlSelection & { __args: {input: ExportQueryResultsInput} })
    logicFunctionLogs?: (LogicFunctionLogsGenqlSelection & { __args: {input: LogicFunctionLogsInput} })
    onAgentChatEvent?: (AgentChatEventGenqlSelection & { __args?: {agentUniversalIdentifier?: (Scalars['UUID'] | null), runId?: (Scalars['UUID'] | null), threadId?: (Scalars['UUID'] | null), threadKey?: (Scalars['String'] | null)} })
    onEventSubscription?: (EventSubscriptionGenqlSelection & { __args: {eventStreamId: Scalars['String']} })
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SupportGenqlSelection{
    supportDriver?: boolean | number
    supportFrontChatId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface SyncAppMessageFoldersInput {folders: AppMessageFolderInput[],messageChannelId: Scalars['UUID']}

export interface TasksConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TimelineActivityTypeGenqlSelection{
    /** @deprecated Use emit.on */
    action?: boolean | number
    applicationId?: boolean | number
    createdAt?: boolean | number
    emit?: TimelineActivityTypeEmitGenqlSelection
    frontComponentUniversalIdentifier?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    label?: boolean | number
    name?: boolean | number
    /** @deprecated Use emit.objectUniversalIdentifier */
    objectUniversalIdentifier?: boolean | number
    replacesTimelineActivityTypeUniversalIdentifier?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TimelineActivityTypeEmitGenqlSelection{
    objectUniversalIdentifier?: boolean | number
    on?: boolean | number
    through?: TimelineActivityTypeEmitThroughGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TimelineActivityTypeEmitThroughGenqlSelection{
    happensAtFieldUniversalIdentifier?: boolean | number
    relationFieldUniversalIdentifier?: boolean | number
    triggerFieldUniversalIdentifiers?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TimelineConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ToolIndexEntryGenqlSelection{
    category?: boolean | number
    description?: boolean | number
    frontComponentId?: boolean | number
    icon?: boolean | number
    /** @deprecated Use getToolInputSchema instead. */
    inputSchema?: boolean | number
    label?: boolean | number
    name?: boolean | number
    objectName?: boolean | number
    operation?: boolean | number
    /** @deprecated No longer set: a tool call renders with its frontComponentId, if any. */
    widgetName?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TransientTokenGenqlSelection{
    transientToken?: AuthTokenGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TriggerGenqlSelection{
    agentId?: boolean | number
    applicationId?: boolean | number
    createdAt?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    logicFunctionId?: boolean | number
    settings?: TriggerSettingsGenqlSelection
    targetName?: boolean | number
    /** How the target runs: instructions and conversation for an agent, null otherwise */
    targetSettings?: boolean | number
    type?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    workflowId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TriggerAddPeopleToMessageListJobInput {messageListId: Scalars['UUID'],personFilter: Scalars['JSON']}

export interface TriggerAddPeopleToMessageListJobResultGenqlSelection{
    jobId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TriggerAppEventSettingsGenqlSelection{
    condition?: boolean | number
    connectedAccountId?: boolean | number
    eventUniversalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TriggerCronSettingsGenqlSelection{
    pattern?: boolean | number
    spreadMs?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TriggerDatabaseEventSettingsGenqlSelection{
    /** Null for a trigger that listens to every action */
    action?: boolean | number
    batchMode?: boolean | number
    condition?: boolean | number
    /** Null for a trigger that listens to every object */
    objectMetadataId?: boolean | number
    watchedFieldMetadataIds?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TriggerInstallApplicationInput {universalIdentifier: Scalars['String']}

export interface TriggerInstallApplicationJobInput {universalIdentifier: Scalars['String']}

export interface TriggerInstallApplicationJobResultGenqlSelection{
    jobId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TriggerInstallApplicationResultGenqlSelection{
    jobId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TriggerRouteSettingsGenqlSelection{
    forwardedRequestHeaders?: boolean | number
    httpMethods?: boolean | number
    isAuthRequired?: boolean | number
    /** Null for a workflow, which is called at its own address */
    path?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TriggerSettingsGenqlSelection{
    on_TriggerAppEventSettings?:TriggerAppEventSettingsGenqlSelection,
    on_TriggerCronSettings?:TriggerCronSettingsGenqlSelection,
    on_TriggerDatabaseEventSettings?:TriggerDatabaseEventSettingsGenqlSelection,
    on_TriggerRouteSettings?:TriggerRouteSettingsGenqlSelection,
    __typename?: boolean | number
}

export interface TriggerUninstallApplicationInput {universalIdentifier: Scalars['String']}

export interface TriggerUninstallApplicationJobInput {universalIdentifier: Scalars['String']}

export interface TriggerUninstallApplicationJobResultGenqlSelection{
    jobId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TriggerUninstallApplicationResultGenqlSelection{
    jobId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TriggerUpgradeApplicationInput {targetVersion: Scalars['String'],universalIdentifier: Scalars['String']}

export interface TriggerUpgradeApplicationResultGenqlSelection{
    jobId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TwoFactorAuthenticationBackupCodeStatusGenqlSelection{
    remainingBackupCodeCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TwoFactorAuthenticationBackupCodesGenqlSelection{
    backupCodes?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TwoFactorAuthenticationMethodSummaryGenqlSelection{
    status?: boolean | number
    strategy?: boolean | number
    twoFactorAuthenticationMethodId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TwoFactorAuthenticationRecoveryCodeGenqlSelection{
    expiresAt?: boolean | number
    recoveryCode?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TwoFactorAuthenticationRecoveryCodeRedemptionGenqlSelection{
    isTwoFactorAuthenticationReset?: boolean | number
    provisioningUri?: boolean | number
    tokens?: AuthTokenPairGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface TwoFactorAuthenticationRecoveryStatusGenqlSelection{
    hasVerifiedTwoFactorAuthenticationMethod?: boolean | number
    isAwaitingRecoveryEnrollment?: boolean | number
    pendingRecoveryCodeExpiresAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UUIDFilterComparison {eq?: (Scalars['UUID'] | null),gt?: (Scalars['UUID'] | null),gte?: (Scalars['UUID'] | null),iLike?: (Scalars['UUID'] | null),in?: (Scalars['UUID'][] | null),is?: (Scalars['Boolean'] | null),isNot?: (Scalars['Boolean'] | null),like?: (Scalars['UUID'] | null),lt?: (Scalars['UUID'] | null),lte?: (Scalars['UUID'] | null),neq?: (Scalars['UUID'] | null),notILike?: (Scalars['UUID'] | null),notIn?: (Scalars['UUID'][] | null),notLike?: (Scalars['UUID'] | null)}

export interface UnsubscribeTopicGenqlSelection{
    createdAt?: boolean | number
    description?: boolean | number
    id?: boolean | number
    name?: boolean | number
    updatedAt?: boolean | number
    visibility?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UpdateAgentChatChannelInput {color?: (Scalars['String'] | null),icon?: (Scalars['String'] | null),name?: (Scalars['String'] | null),position?: (Scalars['Float'] | null),roleIds?: (Scalars['UUID'][] | null)}

export interface UpdateAgentInput {avatarColor?: (Scalars['String'] | null),avatarFace?: (Scalars['String'] | null),avatarShape?: (Scalars['String'] | null),description?: (Scalars['String'] | null),humanReview?: (Scalars['JSON'] | null),icon?: (Scalars['String'] | null),id: Scalars['UUID'],isActive?: (Scalars['Boolean'] | null),isPrivate?: (Scalars['Boolean'] | null),label?: (Scalars['String'] | null),modelConfiguration?: (Scalars['JSON'] | null),modelId?: (Scalars['String'] | null),name?: (Scalars['String'] | null),prompt?: (Scalars['String'] | null),responseFormat?: (Scalars['JSON'] | null),roleId?: (Scalars['UUID'] | null)}

export interface UpdateApiKeyInput {expiresAt?: (Scalars['String'] | null),id: Scalars['UUID'],name?: (Scalars['String'] | null),revokedAt?: (Scalars['String'] | null)}

export interface UpdateAppMessageChannelInput {displayName?: (Scalars['String'] | null),id: Scalars['UUID'],isSyncEnabled?: (Scalars['Boolean'] | null),messagingProviderUniversalIdentifier?: (Scalars['UUID'] | null),visibility?: (MessageChannelVisibility | null)}

export interface UpdateApplicationInput {autoUpgrade?: (Scalars['Boolean'] | null)}

export interface UpdateApplicationRegistrationBillingInput {billingOperationAmounts?: (ApplicationBillingOperationAmountInput[] | null),id: Scalars['String']}

export interface UpdateApplicationRegistrationBillingPriceInput {amountCents: Scalars['Int'],applicationRegistrationId: Scalars['String'],freeQuantity?: (Scalars['Int'] | null),label: Scalars['String'],per?: (ApplicationBillingPriceUnit | null),universalIdentifier: Scalars['String']}

export interface UpdateApplicationRegistrationInput {id: Scalars['String'],update: UpdateApplicationRegistrationPayload}

export interface UpdateApplicationRegistrationPayload {name?: (Scalars['String'] | null),oAuthRedirectUris?: (Scalars['String'][] | null),oAuthScopes?: (Scalars['String'][] | null)}

export interface UpdateApplicationRegistrationVariableInput {id: Scalars['String'],update: UpdateApplicationRegistrationVariablePayload}

export interface UpdateApplicationRegistrationVariablePayload {description?: (Scalars['String'] | null),resetValue?: (Scalars['Boolean'] | null),value?: (Scalars['String'] | null)}

export interface UpdateCalendarChannelInput {id: Scalars['UUID'],update: UpdateCalendarChannelInputUpdates}

export interface UpdateCalendarChannelInputUpdates {contactAutoCreationPolicy?: (CalendarChannelContactAutoCreationPolicy | null),excludePrivateEvents?: (Scalars['Boolean'] | null),isContactAutoCreationEnabled?: (Scalars['Boolean'] | null),isSyncEnabled?: (Scalars['Boolean'] | null),visibility?: (CalendarChannelVisibility | null)}

export interface UpdateCommandMenuItemInput {availabilityCoreObjectName?: (Scalars['String'] | null),availabilityNativePageKey?: (Scalars['String'] | null),availabilityObjectMetadataId?: (Scalars['UUID'] | null),availabilityType?: (CommandMenuItemAvailabilityType | null),engineComponentKey?: (EngineComponentKey | null),hotKeys?: (Scalars['String'][] | null),icon?: (Scalars['String'] | null),id: Scalars['UUID'],isPinned?: (Scalars['Boolean'] | null),label?: (Scalars['String'] | null),pageLayoutId?: (Scalars['UUID'] | null),position?: (Scalars['Float'] | null),shortLabel?: (Scalars['String'] | null)}

export interface UpdateEmailGroupChannelInput {displayName?: (Scalars['String'] | null),id: Scalars['UUID']}

export interface UpdateFieldInput {defaultValue?: (Scalars['JSON'] | null),description?: (Scalars['String'] | null),formula?: (Scalars['JSON'] | null),icon?: (Scalars['String'] | null),isActive?: (Scalars['Boolean'] | null),isAuditLogged?: (Scalars['Boolean'] | null),isLabelSyncedWithName?: (Scalars['Boolean'] | null),isNullable?: (Scalars['Boolean'] | null),isSearchable?: (Scalars['Boolean'] | null),isSystem?: (Scalars['Boolean'] | null),isUIEditable?: (Scalars['Boolean'] | null),isUIReadOnly?: (Scalars['Boolean'] | null),isUnique?: (Scalars['Boolean'] | null),label?: (Scalars['String'] | null),morphRelationsUpdatePayload?: (Scalars['JSON'][] | null),name?: (Scalars['String'] | null),objectMetadataId?: (Scalars['UUID'] | null),options?: (Scalars['JSON'] | null),settings?: (Scalars['JSON'] | null),translations?: (MetadataTranslationOverrideInput[] | null),universalIdentifier?: (Scalars['String'] | null)}

export interface UpdateFrontComponentInput {
/** The id of the front component to update */
id: Scalars['UUID'],
/** The front component fields to update */
update: UpdateFrontComponentInputUpdates}

export interface UpdateFrontComponentInputUpdates {description?: (Scalars['String'] | null),name?: (Scalars['String'] | null)}

export interface UpdateGettingStartedInput {completedStepActionKey?: (GettingStartedStepActionKey | null),completedStepChatThreadId?: (Scalars['String'] | null),isHidden?: (Scalars['Boolean'] | null),selectedStepActionKey?: (GettingStartedStepActionKey | null),snoozedUntil?: (Scalars['String'] | null)}

export interface UpdateInboxNotificationSettingsInput {isInboxNotificationPreviewEnabled: Scalars['Boolean']}

export interface UpdateLabPublicFeatureFlagInput {publicFeatureFlag: Scalars['String'],value: Scalars['Boolean']}

export interface UpdateLogicFunctionFromSourceInput {
/** Id of the logic function to update */
id: Scalars['UUID'],
/** The logic function updates */
update: UpdateLogicFunctionFromSourceInputUpdates}

export interface UpdateLogicFunctionFromSourceInputUpdates {description?: (Scalars['String'] | null),handlerName?: (Scalars['String'] | null),name?: (Scalars['String'] | null),sourceHandlerCode?: (Scalars['String'] | null),sourceHandlerPath?: (Scalars['String'] | null),timeoutSeconds?: (Scalars['Float'] | null),toolTriggerSettings?: (Scalars['JSON'] | null),workflowActionTriggerSettings?: (Scalars['JSON'] | null)}

export interface UpdateMcpServerInput {id: Scalars['UUID'],update: UpdateMcpServerInputUpdates}

export interface UpdateMcpServerInputUpdates {connectionProviderId?: (Scalars['UUID'] | null),isActive?: (Scalars['Boolean'] | null),label?: (Scalars['String'] | null),name?: (Scalars['String'] | null),signInScope?: (ConnectionProviderScope | null),url?: (Scalars['String'] | null)}

export interface UpdateMessageChannelInput {id: Scalars['UUID'],update: UpdateMessageChannelInputUpdates}

export interface UpdateMessageChannelInputUpdates {contactAutoCreationPolicy?: (MessageChannelContactAutoCreationPolicy | null),excludeGroupEmails?: (Scalars['Boolean'] | null),excludeNonProfessionalEmails?: (Scalars['Boolean'] | null),isContactAutoCreationEnabled?: (Scalars['Boolean'] | null),isSyncEnabled?: (Scalars['Boolean'] | null),messageFolderImportPolicy?: (MessageFolderImportPolicy | null),visibility?: (MessageChannelVisibility | null)}

export interface UpdateMessageFolderInput {id: Scalars['UUID'],update: UpdateMessageFolderInputUpdates}

export interface UpdateMessageFolderInputUpdates {isSynced: Scalars['Boolean']}

export interface UpdateMessageFoldersInput {ids: Scalars['UUID'][],update: UpdateMessageFolderInputUpdates}

export interface UpdateNavigationMenuItemInput {color?: (Scalars['String'] | null),conditionalAvailability?: (Scalars['JSON'] | null),folderId?: (Scalars['UUID'] | null),icon?: (Scalars['String'] | null),isActive?: (Scalars['Boolean'] | null),link?: (Scalars['String'] | null),name?: (Scalars['String'] | null),pageLayoutId?: (Scalars['UUID'] | null),parentId?: (Scalars['UUID'] | null),position?: (Scalars['Float'] | null),visibleItemLimit?: (Scalars['Int'] | null)}

export interface UpdateObjectPayload {color?: (Scalars['String'] | null),description?: (Scalars['String'] | null),icon?: (Scalars['String'] | null),imageIdentifierFieldMetadataId?: (Scalars['UUID'] | null),isActive?: (Scalars['Boolean'] | null),isLabelSyncedWithName?: (Scalars['Boolean'] | null),isSearchable?: (Scalars['Boolean'] | null),labelIdentifierFieldMetadataId?: (Scalars['UUID'] | null),labelPlural?: (Scalars['String'] | null),labelSingular?: (Scalars['String'] | null),namePlural?: (Scalars['String'] | null),nameSingular?: (Scalars['String'] | null),openRecordIn?: (ObjectOpenRecordIn | null),shortcut?: (Scalars['String'] | null),translations?: (MetadataTranslationOverrideInput[] | null)}

export interface UpdateOneFieldMetadataInput {
/** The id of the record to update */
id: Scalars['UUID'],
/** The record to update */
update: UpdateFieldInput}

export interface UpdateOneNavigationMenuItemInput {
/** The id of the record to update */
id: Scalars['UUID'],
/** The record to update */
update: UpdateNavigationMenuItemInput}

export interface UpdateOneObjectInput {
/** The id of the object to update */
id: Scalars['UUID'],update: UpdateObjectPayload}

export interface UpdatePageLayoutFilterBindingInput {fieldMetadataId: Scalars['UUID'],pageLayoutWidgetId: Scalars['UUID'],relationTargetFieldMetadataId?: (Scalars['UUID'] | null),subFieldName?: (Scalars['String'] | null)}

export interface UpdatePageLayoutFilterInput {bindings?: (UpdatePageLayoutFilterBindingInput[] | null),defaultValue?: (PageLayoutFilterDefaultValueInput | null),fieldMetadataId?: (Scalars['UUID'] | null),icon?: (Scalars['String'] | null),id: Scalars['UUID'],label: Scalars['String'],position: Scalars['Float'],targetObjectMetadataId?: (Scalars['UUID'] | null),type: PageLayoutFilterType}

export interface UpdatePageLayoutInput {isPrivate?: (Scalars['Boolean'] | null),name?: (Scalars['String'] | null),objectMetadataId?: (Scalars['UUID'] | null),type?: (PageLayoutType | null)}

export interface UpdatePageLayoutTabInput {conditionalAvailability?: (Scalars['JSON'] | null),icon?: (Scalars['String'] | null),layoutMode?: (PageLayoutTabLayoutMode | null),position?: (Scalars['Float'] | null),title?: (Scalars['String'] | null)}

export interface UpdatePageLayoutTabWithWidgetsInput {conditionalAvailability?: (Scalars['JSON'] | null),icon?: (Scalars['String'] | null),id: Scalars['UUID'],layoutMode?: (PageLayoutTabLayoutMode | null),position: Scalars['Float'],title: Scalars['String'],widgets: UpdatePageLayoutWidgetWithIdInput[]}

export interface UpdatePageLayoutWidgetInput {conditionalAvailability?: (Scalars['JSON'] | null),configuration?: (Scalars['JSON'] | null),isActive?: (Scalars['Boolean'] | null),objectMetadataId?: (Scalars['UUID'] | null),pageLayoutTabId?: (Scalars['UUID'] | null),position?: (Scalars['JSON'] | null),title?: (Scalars['String'] | null),type?: (WidgetType | null)}

export interface UpdatePageLayoutWidgetWithIdInput {conditionalAvailability?: (Scalars['JSON'] | null),configuration?: (Scalars['JSON'] | null),id: Scalars['UUID'],objectMetadataId?: (Scalars['UUID'] | null),pageLayoutTabId: Scalars['UUID'],position?: (Scalars['JSON'] | null),title: Scalars['String'],type: WidgetType}

export interface UpdatePageLayoutWithTabsInput {filters?: (UpdatePageLayoutFilterInput[] | null),isFirstTabPinned?: (Scalars['Boolean'] | null),name: Scalars['String'],objectMetadataId?: (Scalars['UUID'] | null),tabs: UpdatePageLayoutTabWithWidgetsInput[],type: PageLayoutType}

export interface UpdateRelatedRecordPathInput {id: Scalars['UUID'],isActive?: (Scalars['Boolean'] | null),isInherent?: (Scalars['Boolean'] | null)}

export interface UpdateRoleInput {
/** The id of the role to update */
id: Scalars['UUID'],update: UpdateRolePayload}

export interface UpdateRolePayload {canAccessAllAgentChatChannels?: (Scalars['Boolean'] | null),
/** Applies to applications without their own role application entry: the role can use them with all their permissions */
canAccessAllApplications?: (Scalars['Boolean'] | null),canAccessAllInboxChannels?: (Scalars['Boolean'] | null),canAccessAllTools?: (Scalars['Boolean'] | null),canBeAssignedToAgents?: (Scalars['Boolean'] | null),canBeAssignedToApiKeys?: (Scalars['Boolean'] | null),canBeAssignedToUsers?: (Scalars['Boolean'] | null),canDestroyAllObjectRecords?: (Scalars['Boolean'] | null),canReadAllObjectRecords?: (Scalars['Boolean'] | null),canSoftDeleteAllObjectRecords?: (Scalars['Boolean'] | null),canUpdateAllObjectRecords?: (Scalars['Boolean'] | null),canUpdateAllSettings?: (Scalars['Boolean'] | null),description?: (Scalars['String'] | null),icon?: (Scalars['String'] | null),label?: (Scalars['String'] | null)}

export interface UpdateSkillInput {content?: (Scalars['String'] | null),description?: (Scalars['String'] | null),icon?: (Scalars['String'] | null),id: Scalars['UUID'],isActive?: (Scalars['Boolean'] | null),label?: (Scalars['String'] | null),name?: (Scalars['String'] | null)}

export interface UpdateTabPresenceInput {status: TabPresenceStatus,tabId: Scalars['String']}

export interface UpdateTimelineActivityTypeInput {icon?: (Scalars['String'] | null),id: Scalars['UUID'],isActive?: (Scalars['Boolean'] | null),label?: (Scalars['String'] | null),translations?: (MetadataTranslationOverrideInput[] | null)}

export interface UpdateTriggerInput {id: Scalars['UUID'],update: UpdateTriggerInputUpdates}

export interface UpdateTriggerInputUpdates {isActive?: (Scalars['Boolean'] | null),
/** Replaces the settings of the trigger */
settings?: (Scalars['JSON'] | null),
/** Replaces how the target runs */
targetSettings?: (Scalars['JSON'] | null)}

export interface UpdateUnsubscribeTopicInput {description?: (Scalars['String'] | null),id: Scalars['String'],name?: (Scalars['String'] | null),visibility?: (UnsubscribeTopicVisibility | null)}

export interface UpdateUsageLimitInput {id: Scalars['UUID'],payload: CreateUsageLimitInput}

export interface UpdateValidationRuleInput {id: Scalars['UUID'],update: UpdateValidationRuleInputUpdates}

export interface UpdateValidationRuleInputUpdates {description?: (Scalars['String'] | null),errorFieldMetadataId?: (Scalars['UUID'] | null),expression?: (Scalars['String'] | null),icon?: (Scalars['String'] | null),isActive?: (Scalars['Boolean'] | null),message?: (Scalars['String'] | null),name?: (Scalars['String'] | null)}

export interface UpdateViewFieldGroupInput {
/** The id of the view field group to update */
id: Scalars['UUID'],
/** The view field group to update */
update: UpdateViewFieldGroupInputUpdates}

export interface UpdateViewFieldGroupInputUpdates {isCollapsedByDefault?: (Scalars['Boolean'] | null),isVisible?: (Scalars['Boolean'] | null),name?: (Scalars['String'] | null),position?: (Scalars['Float'] | null)}

export interface UpdateViewFieldInput {
/** The id of the view field to update */
id: Scalars['UUID'],
/** The view field to update */
update: UpdateViewFieldInputUpdates}

export interface UpdateViewFieldInputUpdates {aggregateOperation?: (AggregateOperations | null),conditionalAvailability?: (Scalars['JSON'] | null),isVisible?: (Scalars['Boolean'] | null),label?: (Scalars['String'] | null),position?: (Scalars['Float'] | null),relationScope?: (ViewFieldRelationScopeInput | null),relationTargetFieldMetadataId?: (Scalars['UUID'] | null),size?: (Scalars['Float'] | null),viewFieldGroupId?: (Scalars['UUID'] | null)}

export interface UpdateViewFilterGroupInput {id?: (Scalars['UUID'] | null),logicalOperator?: (ViewFilterGroupLogicalOperator | null),parentViewFilterGroupId?: (Scalars['UUID'] | null),positionInViewFilterGroup?: (Scalars['Float'] | null),viewId?: (Scalars['UUID'] | null)}

export interface UpdateViewFilterInput {
/** The id of the view filter to update */
id: Scalars['UUID'],
/** The view filter to update */
update: UpdateViewFilterInputUpdates}

export interface UpdateViewFilterInputUpdates {fieldMetadataId?: (Scalars['UUID'] | null),operand?: (ViewFilterOperand | null),positionInViewFilterGroup?: (Scalars['Float'] | null),relationTargetFieldMetadataId?: (Scalars['UUID'] | null),subFieldName?: (Scalars['String'] | null),value?: (Scalars['JSON'] | null),viewFilterGroupId?: (Scalars['UUID'] | null)}

export interface UpdateViewGroupInput {
/** The id of the view group to update */
id: Scalars['UUID'],
/** The view group to update */
update: UpdateViewGroupInputUpdates}

export interface UpdateViewGroupInputUpdates {fieldMetadataId?: (Scalars['UUID'] | null),fieldValue?: (Scalars['String'] | null),isVisible?: (Scalars['Boolean'] | null),position?: (Scalars['Float'] | null)}

export interface UpdateViewInput {anyFieldFilterValue?: (Scalars['String'] | null),calendarEndFieldMetadataId?: (Scalars['UUID'] | null),calendarFieldMetadataId?: (Scalars['UUID'] | null),calendarLayout?: (ViewCalendarLayout | null),groupLoadLimit?: (Scalars['Int'] | null),icon?: (Scalars['String'] | null),id?: (Scalars['UUID'] | null),isCompact?: (Scalars['Boolean'] | null),isPrivate?: (Scalars['Boolean'] | null),kanbanAggregateOperation?: (AggregateOperations | null),kanbanAggregateOperationFieldMetadataId?: (Scalars['UUID'] | null),kanbanColumnWidth?: (Scalars['Int'] | null),listPinnedFieldMetadataId?: (Scalars['UUID'] | null),mainGroupByFieldMetadataId?: (Scalars['UUID'] | null),name?: (Scalars['String'] | null),
/** Deprecated: Superseded by objectMetadata.openRecordIn and the workspace member preference; kept one release for API compatibility, no longer read by the frontend. */
openRecordIn?: (ViewOpenRecordIn | null),position?: (Scalars['Float'] | null),shouldDisplayGroupsAsTabs?: (Scalars['Boolean'] | null),shouldHideEmptyGroups?: (Scalars['Boolean'] | null),translations?: (MetadataTranslationOverrideInput[] | null),type?: (ViewType | null)}

export interface UpdateViewSortInput {
/** The id of the view sort to update */
id: Scalars['UUID'],
/** The view sort to update */
update: UpdateViewSortInputUpdates}

export interface UpdateViewSortInputUpdates {direction?: (ViewSortDirection | null),relationTargetFieldMetadataId?: (Scalars['UUID'] | null),subFieldName?: (Scalars['String'] | null)}

export interface UpdateWebhookInput {
/** The id of the webhook to update */
id: Scalars['UUID'],
/** The webhook fields to update */
update: UpdateWebhookInputUpdates}

export interface UpdateWebhookInputUpdates {description?: (Scalars['String'] | null),operations?: (Scalars['String'][] | null),roleId?: (Scalars['UUID'] | null),secret?: (Scalars['String'] | null),targetUrl?: (Scalars['String'] | null)}

export interface UpdateWorkspaceAllowedEmbeddingOriginsInput {operation: Scalars['String'],origin: Scalars['String']}

export interface UpdateWorkspaceIframeMediaPermissionsInput {camera: Scalars['Boolean'],microphone: Scalars['Boolean'],origin: Scalars['String']}

export interface UpdateWorkspaceInput {accentColor?: (Scalars['String'] | null),aiAdditionalInstructions?: (Scalars['String'] | null),aiAgentModelTier?: (AiModelTier | null),aiChatAssistantProfile?: (AiChatAssistantProfileInput | null),aiChatDirectMessageAssistantMode?: (AiChatAssistantMode | null),aiChatInboxAssistantMode?: (AiChatAssistantMode | null),aiChatModelTier?: (AiModelTier | null),aiDataPolicy?: (AiDataPolicyInput | null),aiEvaluationModelId?: (Scalars['String'] | null),aiModelIdByTier?: (Scalars['JSON'] | null),allowImpersonation?: (Scalars['Boolean'] | null),customDomain?: (Scalars['String'] | null),defaultRoleId?: (Scalars['UUID'] | null),displayName?: (Scalars['String'] | null),editableProfileFields?: (Scalars['String'][] | null),eventLogRetentionDays?: (Scalars['Float'] | null),inviteHash?: (Scalars['String'] | null),isAutoModelSelectionEnabled?: (Scalars['Boolean'] | null),isCampaignClickTrackingEnabled?: (Scalars['Boolean'] | null),isCampaignOpenTrackingEnabled?: (Scalars['Boolean'] | null),isGoogleAuthBypassEnabled?: (Scalars['Boolean'] | null),isGoogleAuthEnabled?: (Scalars['Boolean'] | null),isInternalImportEnabled?: (Scalars['Boolean'] | null),isInternalMessagesImportEnabled?: (Scalars['Boolean'] | null),isMicrosoftAuthBypassEnabled?: (Scalars['Boolean'] | null),isMicrosoftAuthEnabled?: (Scalars['Boolean'] | null),isOAuthClientInstallRestricted?: (Scalars['Boolean'] | null),isPasswordAuthBypassEnabled?: (Scalars['Boolean'] | null),isPasswordAuthEnabled?: (Scalars['Boolean'] | null),isPublicInviteLinkEnabled?: (Scalars['Boolean'] | null),isTwoFactorAuthenticationEnforced?: (Scalars['Boolean'] | null),logo?: (Scalars['String'] | null),subdomain?: (Scalars['String'] | null),trashRetentionDays?: (Scalars['Float'] | null),uiScale?: (Scalars['String'] | null),workspaceDiscoverability?: (WorkspaceDiscoverability | null)}

export interface UpdateWorkspaceMemberSettingsInput {update: Scalars['JSON'],workspaceMemberId: Scalars['UUID']}

export interface UpsertFieldPermissionsInput {fieldPermissions: FieldPermissionInput[],roleId: Scalars['UUID']}

export interface UpsertFieldsWidgetFieldInput {conditionalAvailability?: (Scalars['JSON'] | null),
/** The id of the field metadata. Used to create a new view field when viewFieldId is not provided. */
fieldMetadataId?: (Scalars['UUID'] | null),isVisible: Scalars['Boolean'],position: Scalars['Float'],
/** The id of the view field. Required if fieldMetadataId is not provided. */
viewFieldId?: (Scalars['UUID'] | null)}

export interface UpsertFieldsWidgetGroupInput {fields: UpsertFieldsWidgetFieldInput[],id: Scalars['UUID'],isCollapsedByDefault?: (Scalars['Boolean'] | null),isVisible: Scalars['Boolean'],name: Scalars['String'],position: Scalars['Float']}

export interface UpsertFieldsWidgetInput {
/** The ungrouped fields to upsert. When provided, all existing groups are deleted and fields are detached from groups. Mutually exclusive with "groups". */
fields?: (UpsertFieldsWidgetFieldInput[] | null),
/** The groups (with nested fields) to upsert. Mutually exclusive with "fields". */
groups?: (UpsertFieldsWidgetGroupInput[] | null),
/** The id of the fields widget whose groups and fields to upsert */
widgetId: Scalars['UUID']}

export interface UpsertObjectPermissionsInput {objectPermissions: ObjectPermissionInput[],roleId: Scalars['UUID']}

export interface UpsertPermissionFlagsInput {permissionFlagKeys?: (Scalars['String'][] | null),permissionFlagUniversalIdentifiers?: (Scalars['UUID'][] | null),roleId: Scalars['UUID']}

export interface UpsertRowLevelPermissionRulesInput {objectMetadataId: Scalars['UUID'],roleId: Scalars['UUID'],rules: RowLevelPermissionRuleInput[]}

export interface UpsertRowLevelPermissionRulesResultGenqlSelection{
    predicateGroups?: RowLevelPermissionPredicateGroupGenqlSelection
    predicates?: RowLevelPermissionPredicateGenqlSelection
    rules?: RowLevelPermissionRuleGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UpsertViewWidgetInput {
/** View-level settings (layout type, group by, kanban and calendar settings) to apply to the widget view. */
view?: (UpsertViewWidgetViewSettingsInput | null),
/** The view fields to upsert. */
viewFields?: (UpsertViewWidgetViewFieldInput[] | null),
/** The view filter groups to upsert. */
viewFilterGroups?: (UpsertViewWidgetViewFilterGroupInput[] | null),
/** The view filters to upsert. */
viewFilters?: (UpsertViewWidgetViewFilterInput[] | null),
/** The view sorts to upsert. */
viewSorts?: (UpsertViewWidgetViewSortInput[] | null),
/** The id of the view widget (page layout widget). */
widgetId: Scalars['UUID']}

export interface UpsertViewWidgetViewFieldInput {aggregateOperation?: (AggregateOperations | null),
/** The field metadata id. Used to create a new view field when viewFieldId is not provided. */
fieldMetadataId?: (Scalars['UUID'] | null),isVisible: Scalars['Boolean'],position: Scalars['Float'],size?: (Scalars['Float'] | null),
/** The id of an existing view field to update. */
viewFieldId?: (Scalars['UUID'] | null)}

export interface UpsertViewWidgetViewFilterGroupInput {id?: (Scalars['UUID'] | null),logicalOperator?: (ViewFilterGroupLogicalOperator | null),parentViewFilterGroupId?: (Scalars['UUID'] | null),positionInViewFilterGroup?: (Scalars['Float'] | null)}

export interface UpsertViewWidgetViewFilterInput {fieldMetadataId: Scalars['UUID'],id?: (Scalars['UUID'] | null),operand?: (ViewFilterOperand | null),positionInViewFilterGroup?: (Scalars['Float'] | null),relationTargetFieldMetadataId?: (Scalars['UUID'] | null),subFieldName?: (Scalars['String'] | null),value: Scalars['JSON'],viewFilterGroupId?: (Scalars['UUID'] | null)}

export interface UpsertViewWidgetViewSettingsInput {calendarEndFieldMetadataId?: (Scalars['UUID'] | null),calendarFieldMetadataId?: (Scalars['UUID'] | null),calendarLayout?: (ViewCalendarLayout | null),kanbanAggregateOperation?: (AggregateOperations | null),kanbanAggregateOperationFieldMetadataId?: (Scalars['UUID'] | null),kanbanColumnWidth?: (Scalars['Int'] | null),mainGroupByFieldMetadataId?: (Scalars['UUID'] | null),
/** Deprecated: Superseded by objectMetadata.openRecordIn and the workspace member preference; kept one release for API compatibility, no longer read by the frontend. */
openRecordIn?: (ViewOpenRecordIn | null),shouldHideEmptyGroups?: (Scalars['Boolean'] | null),
/** The layout type of the widget view. Only widget view types (TABLE_WIDGET, KANBAN_WIDGET, LIST_WIDGET, CALENDAR_WIDGET) are allowed. */
type?: (ViewType | null)}

export interface UpsertViewWidgetViewSortInput {direction?: (ViewSortDirection | null),fieldMetadataId: Scalars['UUID'],id?: (Scalars['UUID'] | null)}

export interface UpsertWebPushSubscriptionInput {browserAuthSecret: Scalars['String'],browserPublicKey: Scalars['String'],endpoint: Scalars['String'],vapidPublicKey: Scalars['String']}

export interface UsageAnalyticsGenqlSelection{
    periodEnd?: boolean | number
    periodStart?: boolean | number
    timeSeries?: UsageTimeSeriesGenqlSelection
    usageByApplication?: UsageBreakdownItemGenqlSelection
    usageByModel?: UsageBreakdownItemGenqlSelection
    usageByOperationType?: UsageBreakdownItemGenqlSelection
    usageByUser?: UsageBreakdownItemGenqlSelection
    userDailyUsage?: UsageUserDailyGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UsageAnalyticsInput {operationTypes?: (UsageOperationType[] | null),periodEnd?: (Scalars['DateTime'] | null),periodStart?: (Scalars['DateTime'] | null),userWorkspaceId?: (Scalars['String'] | null)}

export interface UsageBreakdownItemGenqlSelection{
    creditsUsed?: boolean | number
    key?: boolean | number
    label?: boolean | number
    userCreditsUsed?: boolean | number
    workspaceCreditsUsed?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UsageLimitGenqlSelection{
    burstValue?: boolean | number
    createdAt?: boolean | number
    id?: boolean | number
    limitKind?: boolean | number
    limitValue?: boolean | number
    operationType?: boolean | number
    periodCount?: boolean | number
    periodUnit?: boolean | number
    resourceType?: boolean | number
    spenderId?: boolean | number
    spenderType?: boolean | number
    unit?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UsageLimitOperationDefinitionGenqlSelection{
    allowedUnits?: boolean | number
    operationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UsageQuotaDefinitionGenqlSelection{
    allowedOperations?: UsageLimitOperationDefinitionGenqlSelection
    allowedSpenderTypes?: boolean | number
    limitKind?: boolean | number
    operatorOnlyScopes?: UsageQuotaOperatorOnlyScopeGenqlSelection
    resourceType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UsageQuotaDefinitionsGenqlSelection{
    definitions?: UsageQuotaDefinitionGenqlSelection
    hasAllowancePeriod?: boolean | number
    isIntraWorkspaceLimitEntitled?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UsageQuotaOperatorOnlyScopeGenqlSelection{
    operationType?: boolean | number
    periodUnit?: boolean | number
    spenderType?: boolean | number
    unit?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UsageQuotaScopeConsumptionGenqlSelection{
    consumedValue?: boolean | number
    periodEnd?: boolean | number
    periodStart?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UsageQuotaScopeInput {operationType: UsageOperationType,periodUnit: Scalars['String'],resourceType: UsageResourceType,spenderId?: (Scalars['String'] | null),spenderType: Scalars['String'],unit: UsageUnit}

export interface UsageQuotaWithConsumptionGenqlSelection{
    consumedValue?: boolean | number
    id?: boolean | number
    isEnforced?: boolean | number
    limitValue?: boolean | number
    operationType?: boolean | number
    periodEnd?: boolean | number
    periodStart?: boolean | number
    periodUnit?: boolean | number
    remainingValue?: boolean | number
    resourceType?: boolean | number
    spenderId?: boolean | number
    spenderLabel?: boolean | number
    spenderType?: boolean | number
    unit?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UsageTimeSeriesGenqlSelection{
    creditsUsed?: boolean | number
    date?: boolean | number
    workspaceCreditsUsed?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UsageUserDailyGenqlSelection{
    dailyUsage?: UsageTimeSeriesGenqlSelection
    userWorkspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UserGenqlSelection{
    availableWorkspaces?: AvailableWorkspacesGenqlSelection
    canAccessFullAdminPanel?: boolean | number
    canDeleteUser?: boolean | number
    canImpersonate?: boolean | number
    createdAt?: boolean | number
    currentUserWorkspace?: UserWorkspaceGenqlSelection
    currentWorkspace?: WorkspaceGenqlSelection
    deletedAt?: boolean | number
    deletedWorkspaceMembers?: DeletedWorkspaceMemberGenqlSelection
    disabled?: boolean | number
    email?: boolean | number
    firstName?: boolean | number
    hasPassword?: boolean | number
    id?: boolean | number
    isEmailVerified?: boolean | number
    isWorkspaceCreator?: boolean | number
    lastName?: boolean | number
    locale?: boolean | number
    onboardingStatus?: boolean | number
    previousOnboardingStatus?: boolean | number
    supportUserHash?: boolean | number
    updatedAt?: boolean | number
    userVars?: boolean | number
    userWorkspaces?: UserWorkspaceGenqlSelection
    workspaceMember?: WorkspaceMemberGenqlSelection
    workspaceMembers?: WorkspaceMemberGenqlSelection
    workspaces?: UserWorkspaceGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UserApplicationVariableValueGenqlSelection{
    description?: boolean | number
    isDeprecated?: boolean | number
    isRequired?: boolean | number
    isSecret?: boolean | number
    key?: boolean | number
    label?: boolean | number
    options?: boolean | number
    type?: boolean | number
    value?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UserSessionGenqlSelection{
    authProvider?: boolean | number
    city?: boolean | number
    country?: boolean | number
    createdAt?: boolean | number
    expiresAt?: boolean | number
    id?: boolean | number
    ipAddress?: boolean | number
    isCurrent?: boolean | number
    isImpersonating?: boolean | number
    lastActiveAt?: boolean | number
    region?: boolean | number
    userAgent?: boolean | number
    workspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface UserWorkspaceGenqlSelection{
    createdAt?: boolean | number
    deletedAt?: boolean | number
    id?: boolean | number
    inboxAttentionPreferences?: InboxAttentionPreferencesGenqlSelection
    /** @deprecated Use inboxAttentionPreferences instead. */
    inboxNotificationLevel?: boolean | number
    isImpersonating?: boolean | number
    isInboxNotificationPreviewEnabled?: boolean | number
    locale?: boolean | number
    objectRecordsPermissions?: ObjectRecordsPermissionsGenqlSelection
    permissionFlags?: boolean | number
    suspendedAt?: boolean | number
    twoFactorAuthenticationMethodSummary?: TwoFactorAuthenticationMethodSummaryGenqlSelection
    updatedAt?: boolean | number
    user?: UserGenqlSelection
    userId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ValidateApprovedAccessDomainInput {approvedAccessDomainId: Scalars['UUID'],validationToken: Scalars['String']}

export interface ValidatePasswordResetTokenGenqlSelection{
    email?: boolean | number
    hasPassword?: boolean | number
    id?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ValidationRuleGenqlSelection{
    description?: boolean | number
    errorFieldMetadataId?: boolean | number
    expression?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    message?: boolean | number
    name?: boolean | number
    objectMetadataId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface VerificationRecordGenqlSelection{
    key?: boolean | number
    priority?: boolean | number
    status?: boolean | number
    type?: boolean | number
    value?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface VerifyEmailAndGetLoginTokenGenqlSelection{
    loginToken?: AuthTokenGenqlSelection
    workspaceUrls?: WorkspaceUrlsGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface VerifyTwoFactorAuthenticationMethodGenqlSelection{
    backupCodes?: boolean | number
    success?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface VersionDistributionEntryGenqlSelection{
    count?: boolean | number
    version?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ViewGenqlSelection{
    anyFieldFilterValue?: boolean | number
    applicationId?: boolean | number
    calendarEndFieldMetadataId?: boolean | number
    calendarFieldMetadataId?: boolean | number
    calendarLayout?: boolean | number
    callerPermissions?: ViewCallerPermissionsGenqlSelection
    createdAt?: boolean | number
    createdByUserWorkspaceId?: boolean | number
    groupLoadLimit?: boolean | number
    icon?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    isCompact?: boolean | number
    /** @deprecated Derived from applicationId and removed in 2.54: compare applicationId with the workspace custom application instead. */
    isCustom?: boolean | number
    isPrivate?: boolean | number
    isSystemSideEffect?: boolean | number
    kanbanAggregateOperation?: boolean | number
    kanbanAggregateOperationFieldMetadataId?: boolean | number
    kanbanColumnWidth?: boolean | number
    key?: boolean | number
    listPinnedFieldMetadataId?: boolean | number
    mainGroupByFieldMetadataId?: boolean | number
    name?: boolean | number
    objectMetadataId?: boolean | number
    /** @deprecated Superseded by objectMetadata.openRecordIn and the workspace member preference; kept one release for API compatibility, no longer read by the frontend. */
    openRecordIn?: boolean | number
    position?: boolean | number
    presetFilter?: boolean | number
    shouldDisplayGroupsAsTabs?: boolean | number
    shouldHideEmptyGroups?: boolean | number
    type?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    viewFieldGroups?: ViewFieldGroupGenqlSelection
    viewFields?: ViewFieldGenqlSelection
    viewFilterGroups?: ViewFilterGroupGenqlSelection
    viewFilters?: ViewFilterGenqlSelection
    viewGroups?: ViewGroupGenqlSelection
    viewSorts?: ViewSortGenqlSelection
    workspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ViewCallerPermissionsGenqlSelection{
    canDelete?: boolean | number
    canShare?: boolean | number
    canUpdate?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ViewConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ViewFieldGenqlSelection{
    aggregateOperation?: boolean | number
    applicationId?: boolean | number
    conditionalAvailability?: boolean | number
    createdAt?: boolean | number
    fieldMetadataId?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    isCanonical?: boolean | number
    /** @deprecated isOverridden is deprecated */
    isOverridden?: boolean | number
    isSystemSideEffect?: boolean | number
    isVisible?: boolean | number
    label?: boolean | number
    position?: boolean | number
    relationScope?: ViewFieldRelationScopeGenqlSelection
    relationTargetFieldMetadataId?: boolean | number
    size?: boolean | number
    universalIdentifier?: boolean | number
    updatedAt?: boolean | number
    viewFieldGroupId?: boolean | number
    viewId?: boolean | number
    workspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ViewFieldGroupGenqlSelection{
    createdAt?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    isCollapsedByDefault?: boolean | number
    /** @deprecated isOverridden is deprecated */
    isOverridden?: boolean | number
    isVisible?: boolean | number
    name?: boolean | number
    position?: boolean | number
    updatedAt?: boolean | number
    viewFields?: ViewFieldGenqlSelection
    viewId?: boolean | number
    workspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ViewFieldRelationScopeGenqlSelection{
    aggregateOperation?: boolean | number
    filterGroups?: ViewFieldRelationScopeFilterGroupGenqlSelection
    filters?: ViewFieldRelationScopeFilterGenqlSelection
    limit?: boolean | number
    sorts?: ViewFieldRelationScopeSortGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ViewFieldRelationScopeFilterGenqlSelection{
    fieldMetadataId?: boolean | number
    filterGroupId?: boolean | number
    id?: boolean | number
    operand?: boolean | number
    relationTargetFieldMetadataId?: boolean | number
    subFieldName?: boolean | number
    value?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ViewFieldRelationScopeFilterGroupGenqlSelection{
    id?: boolean | number
    logicalOperator?: boolean | number
    parentFilterGroupId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ViewFieldRelationScopeFilterGroupInput {id: Scalars['UUID'],logicalOperator: ViewFilterGroupLogicalOperator,parentFilterGroupId?: (Scalars['UUID'] | null)}

export interface ViewFieldRelationScopeFilterInput {fieldMetadataId: Scalars['UUID'],filterGroupId?: (Scalars['UUID'] | null),id: Scalars['UUID'],operand: ViewFilterOperand,relationTargetFieldMetadataId?: (Scalars['UUID'] | null),subFieldName?: (Scalars['String'] | null),value: Scalars['JSON']}

export interface ViewFieldRelationScopeInput {aggregateOperation?: (AggregateOperations | null),filterGroups: ViewFieldRelationScopeFilterGroupInput[],filters: ViewFieldRelationScopeFilterInput[],limit?: (Scalars['Int'] | null),sorts: ViewFieldRelationScopeSortInput[]}

export interface ViewFieldRelationScopeSortGenqlSelection{
    direction?: boolean | number
    fieldMetadataId?: boolean | number
    relationTargetFieldMetadataId?: boolean | number
    subFieldName?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ViewFieldRelationScopeSortInput {direction: ViewSortDirection,fieldMetadataId: Scalars['UUID'],relationTargetFieldMetadataId?: (Scalars['UUID'] | null),subFieldName?: (Scalars['String'] | null)}

export interface ViewFilterGenqlSelection{
    createdAt?: boolean | number
    fieldMetadataId?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    operand?: boolean | number
    positionInViewFilterGroup?: boolean | number
    relationTargetFieldMetadataId?: boolean | number
    subFieldName?: boolean | number
    updatedAt?: boolean | number
    value?: boolean | number
    viewFilterGroupId?: boolean | number
    viewId?: boolean | number
    workspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ViewFilterGroupGenqlSelection{
    createdAt?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    logicalOperator?: boolean | number
    parentViewFilterGroupId?: boolean | number
    positionInViewFilterGroup?: boolean | number
    updatedAt?: boolean | number
    viewId?: boolean | number
    workspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ViewGroupGenqlSelection{
    createdAt?: boolean | number
    fieldValue?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    isVisible?: boolean | number
    position?: boolean | number
    updatedAt?: boolean | number
    viewId?: boolean | number
    workspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface ViewSortGenqlSelection{
    createdAt?: boolean | number
    direction?: boolean | number
    fieldMetadataId?: boolean | number
    id?: boolean | number
    isActive?: boolean | number
    relationTargetFieldMetadataId?: boolean | number
    subFieldName?: boolean | number
    updatedAt?: boolean | number
    viewId?: boolean | number
    workspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WebhookGenqlSelection{
    applicationId?: boolean | number
    createdAt?: boolean | number
    deletedAt?: boolean | number
    description?: boolean | number
    id?: boolean | number
    operations?: boolean | number
    role?: RoleGenqlSelection
    secret?: boolean | number
    targetUrl?: boolean | number
    updatedAt?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WidgetConfigurationGenqlSelection{
    on_AggregateChartConfiguration?:AggregateChartConfigurationGenqlSelection,
    on_BarChartConfiguration?:BarChartConfigurationGenqlSelection,
    on_CalendarConfiguration?:CalendarConfigurationGenqlSelection,
    on_CallRecordingSummaryConfiguration?:CallRecordingSummaryConfigurationGenqlSelection,
    on_CallRecordingTranscriptConfiguration?:CallRecordingTranscriptConfigurationGenqlSelection,
    on_ChatConfiguration?:ChatConfigurationGenqlSelection,
    on_ChatThreadsConfiguration?:ChatThreadsConfigurationGenqlSelection,
    on_EmailThreadConfiguration?:EmailThreadConfigurationGenqlSelection,
    on_EmailsConfiguration?:EmailsConfigurationGenqlSelection,
    on_FieldConfiguration?:FieldConfigurationGenqlSelection,
    on_FieldRichTextConfiguration?:FieldRichTextConfigurationGenqlSelection,
    on_FieldsConfiguration?:FieldsConfigurationGenqlSelection,
    on_FilesConfiguration?:FilesConfigurationGenqlSelection,
    on_FormFieldConfiguration?:FormFieldConfigurationGenqlSelection,
    on_FrontComponentConfiguration?:FrontComponentConfigurationGenqlSelection,
    on_IframeConfiguration?:IframeConfigurationGenqlSelection,
    on_LineChartConfiguration?:LineChartConfigurationGenqlSelection,
    on_MessageCampaignBodyConfiguration?:MessageCampaignBodyConfigurationGenqlSelection,
    on_MessageCampaignDetailsConfiguration?:MessageCampaignDetailsConfigurationGenqlSelection,
    on_NotesConfiguration?:NotesConfigurationGenqlSelection,
    on_PieChartConfiguration?:PieChartConfigurationGenqlSelection,
    on_RecordTableConfiguration?:RecordTableConfigurationGenqlSelection,
    on_StandaloneRichTextConfiguration?:StandaloneRichTextConfigurationGenqlSelection,
    on_TasksConfiguration?:TasksConfigurationGenqlSelection,
    on_TimelineConfiguration?:TimelineConfigurationGenqlSelection,
    on_ViewConfiguration?:ViewConfigurationGenqlSelection,
    on_WorkflowConfiguration?:WorkflowConfigurationGenqlSelection,
    on_WorkflowRunConfiguration?:WorkflowRunConfigurationGenqlSelection,
    on_WorkflowVersionConfiguration?:WorkflowVersionConfigurationGenqlSelection,
    __typename?: boolean | number
}

export interface WorkflowConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkflowRunConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkflowVersionConfigurationGenqlSelection{
    configurationType?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkspaceGenqlSelection{
    accentColor?: boolean | number
    activationStatus?: boolean | number
    aiAdditionalInstructions?: boolean | number
    aiAgentModelTier?: boolean | number
    aiChatAssistantProfile?: AiChatAssistantProfileGenqlSelection
    aiChatDirectMessageAssistantMode?: boolean | number
    aiChatInboxAssistantMode?: boolean | number
    aiChatModelTier?: boolean | number
    aiDataPolicy?: AiDataPolicyGenqlSelection
    aiEvaluationModelId?: boolean | number
    aiModelIdByTier?: boolean | number
    allowImpersonation?: boolean | number
    allowedEmbeddingOrigins?: boolean | number
    billingCustomer?: BillingCustomerGenqlSelection
    billingEntitlements?: BillingEntitlementGenqlSelection
    billingSubscriptions?: BillingSubscriptionGenqlSelection
    createdAt?: boolean | number
    currentBillingSubscription?: BillingSubscriptionGenqlSelection
    customDomain?: boolean | number
    databaseSchema?: boolean | number
    defaultRole?: RoleGenqlSelection
    deletedAt?: boolean | number
    displayName?: boolean | number
    editableProfileFields?: boolean | number
    eventLogRetentionDays?: boolean | number
    featureFlags?: FeatureFlagGenqlSelection
    hasValidEnterpriseValidityToken?: boolean | number
    hasValidSignedEnterpriseKey?: boolean | number
    id?: boolean | number
    iframeMediaPermissions?: IframeMediaPermissionGenqlSelection
    installedApplications?: ApplicationGenqlSelection
    inviteHash?: boolean | number
    isAutoModelSelectionEnabled?: boolean | number
    isCampaignClickTrackingEnabled?: boolean | number
    isCampaignOpenTrackingEnabled?: boolean | number
    isCustomDomainEnabled?: boolean | number
    isGoogleAuthBypassEnabled?: boolean | number
    isGoogleAuthEnabled?: boolean | number
    isInternalImportEnabled?: boolean | number
    /** @deprecated Use isInternalImportEnabled */
    isInternalMessagesImportEnabled?: boolean | number
    isMicrosoftAuthBypassEnabled?: boolean | number
    isMicrosoftAuthEnabled?: boolean | number
    isOAuthClientInstallRestricted?: boolean | number
    isPasswordAuthBypassEnabled?: boolean | number
    isPasswordAuthEnabled?: boolean | number
    isPublicInviteLinkEnabled?: boolean | number
    isTrialAvailable?: boolean | number
    isTwoFactorAuthenticationEnforced?: boolean | number
    logo?: boolean | number
    logoFileId?: boolean | number
    /** @deprecated No longer used for metadata cache invalidation, will be removed */
    metadataVersion?: boolean | number
    subdomain?: boolean | number
    trashRetentionDays?: boolean | number
    uiScale?: boolean | number
    updatedAt?: boolean | number
    viewFields?: ViewFieldGenqlSelection
    viewFilterGroups?: ViewFilterGroupGenqlSelection
    viewFilters?: ViewFilterGenqlSelection
    viewGroups?: ViewGroupGenqlSelection
    viewSorts?: ViewSortGenqlSelection
    views?: ViewGenqlSelection
    workspaceCustomApplication?: ApplicationGenqlSelection
    workspaceCustomApplicationId?: boolean | number
    workspaceDiscoverability?: boolean | number
    workspaceMembersCount?: boolean | number
    workspaceUrls?: WorkspaceUrlsGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkspaceAiStatsGenqlSelection{
    conversationsCount?: boolean | number
    skillsCount?: boolean | number
    toolsCount?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkspaceCompanyEnrichmentResultGenqlSelection{
    enrichment?: boolean | number
    outcome?: boolean | number
    personEnrichment?: boolean | number
    personOutcome?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkspaceCreationDefaultsDTOGenqlSelection{
    displayName?: boolean | number
    subdomain?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkspaceFromInviteHashGenqlSelection{
    allowImpersonation?: boolean | number
    displayName?: boolean | number
    id?: boolean | number
    logo?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkspaceInvitationGenqlSelection{
    email?: boolean | number
    expiresAt?: boolean | number
    id?: boolean | number
    roleId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkspaceInviteHashValidGenqlSelection{
    isValid?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkspaceMemberGenqlSelection{
    avatarUrl?: boolean | number
    calendarStartDay?: boolean | number
    colorScheme?: boolean | number
    dateFormat?: boolean | number
    id?: boolean | number
    locale?: boolean | number
    name?: FullNameGenqlSelection
    numberFormat?: boolean | number
    openRecordIn?: boolean | number
    roles?: RoleGenqlSelection
    timeFormat?: boolean | number
    timeZone?: boolean | number
    uiScale?: boolean | number
    userEmail?: boolean | number
    userId?: boolean | number
    userWorkspaceId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkspaceMemberApplicationVariablesGenqlSelection{
    userWorkspaceId?: boolean | number
    variables?: UserApplicationVariableValueGenqlSelection
    workspaceMemberId?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkspaceMigrationGenqlSelection{
    actions?: boolean | number
    applicationUniversalIdentifier?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkspaceNameAndIdGenqlSelection{
    displayName?: boolean | number
    id?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkspaceUrlsGenqlSelection{
    customUrl?: boolean | number
    subdomainUrl?: boolean | number
    __typename?: boolean | number
    __scalar?: boolean | number
}

export interface WorkspaceUrlsAndIdGenqlSelection{
    id?: boolean | number
    workspaceUrls?: WorkspaceUrlsGenqlSelection
    __typename?: boolean | number
    __scalar?: boolean | number
}


    const AccessGroupPropagationProgress_possibleTypes: string[] = ['AccessGroupPropagationProgress']
    export const isAccessGroupPropagationProgress = (obj?: { __typename?: any } | null): obj is AccessGroupPropagationProgress => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAccessGroupPropagationProgress"')
      return AccessGroupPropagationProgress_possibleTypes.includes(obj.__typename)
    }
    


    const Agent_possibleTypes: string[] = ['Agent']
    export const isAgent = (obj?: { __typename?: any } | null): obj is Agent => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgent"')
      return Agent_possibleTypes.includes(obj.__typename)
    }
    


    const AgentCallerPermissions_possibleTypes: string[] = ['AgentCallerPermissions']
    export const isAgentCallerPermissions = (obj?: { __typename?: any } | null): obj is AgentCallerPermissions => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentCallerPermissions"')
      return AgentCallerPermissions_possibleTypes.includes(obj.__typename)
    }
    


    const AgentChatChannel_possibleTypes: string[] = ['AgentChatChannel']
    export const isAgentChatChannel = (obj?: { __typename?: any } | null): obj is AgentChatChannel => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentChatChannel"')
      return AgentChatChannel_possibleTypes.includes(obj.__typename)
    }
    


    const AgentChatChannelRole_possibleTypes: string[] = ['AgentChatChannelRole']
    export const isAgentChatChannelRole = (obj?: { __typename?: any } | null): obj is AgentChatChannelRole => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentChatChannelRole"')
      return AgentChatChannelRole_possibleTypes.includes(obj.__typename)
    }
    


    const AgentChatChannelShare_possibleTypes: string[] = ['AgentChatChannelShare']
    export const isAgentChatChannelShare = (obj?: { __typename?: any } | null): obj is AgentChatChannelShare => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentChatChannelShare"')
      return AgentChatChannelShare_possibleTypes.includes(obj.__typename)
    }
    


    const AgentChatChannelSharing_possibleTypes: string[] = ['AgentChatChannelSharing']
    export const isAgentChatChannelSharing = (obj?: { __typename?: any } | null): obj is AgentChatChannelSharing => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentChatChannelSharing"')
      return AgentChatChannelSharing_possibleTypes.includes(obj.__typename)
    }
    


    const AgentChatChannelSharingRole_possibleTypes: string[] = ['AgentChatChannelSharingRole']
    export const isAgentChatChannelSharingRole = (obj?: { __typename?: any } | null): obj is AgentChatChannelSharingRole => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentChatChannelSharingRole"')
      return AgentChatChannelSharingRole_possibleTypes.includes(obj.__typename)
    }
    


    const AgentChatChannelSummary_possibleTypes: string[] = ['AgentChatChannelSummary']
    export const isAgentChatChannelSummary = (obj?: { __typename?: any } | null): obj is AgentChatChannelSummary => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentChatChannelSummary"')
      return AgentChatChannelSummary_possibleTypes.includes(obj.__typename)
    }
    


    const AgentChatChannelThreadIds_possibleTypes: string[] = ['AgentChatChannelThreadIds']
    export const isAgentChatChannelThreadIds = (obj?: { __typename?: any } | null): obj is AgentChatChannelThreadIds => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentChatChannelThreadIds"')
      return AgentChatChannelThreadIds_possibleTypes.includes(obj.__typename)
    }
    


    const AgentChatEvent_possibleTypes: string[] = ['AgentChatEvent']
    export const isAgentChatEvent = (obj?: { __typename?: any } | null): obj is AgentChatEvent => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentChatEvent"')
      return AgentChatEvent_possibleTypes.includes(obj.__typename)
    }
    


    const AgentChatThread_possibleTypes: string[] = ['AgentChatThread']
    export const isAgentChatThread = (obj?: { __typename?: any } | null): obj is AgentChatThread => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentChatThread"')
      return AgentChatThread_possibleTypes.includes(obj.__typename)
    }
    


    const AgentChatThreadParticipant_possibleTypes: string[] = ['AgentChatThreadParticipant']
    export const isAgentChatThreadParticipant = (obj?: { __typename?: any } | null): obj is AgentChatThreadParticipant => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentChatThreadParticipant"')
      return AgentChatThreadParticipant_possibleTypes.includes(obj.__typename)
    }
    


    const AgentDailyRunCount_possibleTypes: string[] = ['AgentDailyRunCount']
    export const isAgentDailyRunCount = (obj?: { __typename?: any } | null): obj is AgentDailyRunCount => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentDailyRunCount"')
      return AgentDailyRunCount_possibleTypes.includes(obj.__typename)
    }
    


    const AgentMessage_possibleTypes: string[] = ['AgentMessage']
    export const isAgentMessage = (obj?: { __typename?: any } | null): obj is AgentMessage => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentMessage"')
      return AgentMessage_possibleTypes.includes(obj.__typename)
    }
    


    const AgentMessagePart_possibleTypes: string[] = ['AgentMessagePart']
    export const isAgentMessagePart = (obj?: { __typename?: any } | null): obj is AgentMessagePart => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentMessagePart"')
      return AgentMessagePart_possibleTypes.includes(obj.__typename)
    }
    


    const AgentMessageReactionSummary_possibleTypes: string[] = ['AgentMessageReactionSummary']
    export const isAgentMessageReactionSummary = (obj?: { __typename?: any } | null): obj is AgentMessageReactionSummary => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentMessageReactionSummary"')
      return AgentMessageReactionSummary_possibleTypes.includes(obj.__typename)
    }
    


    const AgentRecentRun_possibleTypes: string[] = ['AgentRecentRun']
    export const isAgentRecentRun = (obj?: { __typename?: any } | null): obj is AgentRecentRun => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentRecentRun"')
      return AgentRecentRun_possibleTypes.includes(obj.__typename)
    }
    


    const AgentRun_possibleTypes: string[] = ['AgentRun']
    export const isAgentRun = (obj?: { __typename?: any } | null): obj is AgentRun => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentRun"')
      return AgentRun_possibleTypes.includes(obj.__typename)
    }
    


    const AgentRunInsights_possibleTypes: string[] = ['AgentRunInsights']
    export const isAgentRunInsights = (obj?: { __typename?: any } | null): obj is AgentRunInsights => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentRunInsights"')
      return AgentRunInsights_possibleTypes.includes(obj.__typename)
    }
    


    const AgentRunSummary_possibleTypes: string[] = ['AgentRunSummary']
    export const isAgentRunSummary = (obj?: { __typename?: any } | null): obj is AgentRunSummary => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAgentRunSummary"')
      return AgentRunSummary_possibleTypes.includes(obj.__typename)
    }
    


    const AggregateChartConfiguration_possibleTypes: string[] = ['AggregateChartConfiguration']
    export const isAggregateChartConfiguration = (obj?: { __typename?: any } | null): obj is AggregateChartConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAggregateChartConfiguration"')
      return AggregateChartConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const AiChatAssistantProfile_possibleTypes: string[] = ['AiChatAssistantProfile']
    export const isAiChatAssistantProfile = (obj?: { __typename?: any } | null): obj is AiChatAssistantProfile => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAiChatAssistantProfile"')
      return AiChatAssistantProfile_possibleTypes.includes(obj.__typename)
    }
    


    const AiChatUsage_possibleTypes: string[] = ['AiChatUsage']
    export const isAiChatUsage = (obj?: { __typename?: any } | null): obj is AiChatUsage => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAiChatUsage"')
      return AiChatUsage_possibleTypes.includes(obj.__typename)
    }
    


    const AiChatUserCreditsUsage_possibleTypes: string[] = ['AiChatUserCreditsUsage']
    export const isAiChatUserCreditsUsage = (obj?: { __typename?: any } | null): obj is AiChatUserCreditsUsage => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAiChatUserCreditsUsage"')
      return AiChatUserCreditsUsage_possibleTypes.includes(obj.__typename)
    }
    


    const AiDataPolicy_possibleTypes: string[] = ['AiDataPolicy']
    export const isAiDataPolicy = (obj?: { __typename?: any } | null): obj is AiDataPolicy => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAiDataPolicy"')
      return AiDataPolicy_possibleTypes.includes(obj.__typename)
    }
    


    const AiRunUsage_possibleTypes: string[] = ['AiRunUsage']
    export const isAiRunUsage = (obj?: { __typename?: any } | null): obj is AiRunUsage => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAiRunUsage"')
      return AiRunUsage_possibleTypes.includes(obj.__typename)
    }
    


    const AiSystemPromptPreview_possibleTypes: string[] = ['AiSystemPromptPreview']
    export const isAiSystemPromptPreview = (obj?: { __typename?: any } | null): obj is AiSystemPromptPreview => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAiSystemPromptPreview"')
      return AiSystemPromptPreview_possibleTypes.includes(obj.__typename)
    }
    


    const AiSystemPromptSection_possibleTypes: string[] = ['AiSystemPromptSection']
    export const isAiSystemPromptSection = (obj?: { __typename?: any } | null): obj is AiSystemPromptSection => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAiSystemPromptSection"')
      return AiSystemPromptSection_possibleTypes.includes(obj.__typename)
    }
    


    const Analytics_possibleTypes: string[] = ['Analytics']
    export const isAnalytics = (obj?: { __typename?: any } | null): obj is Analytics => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAnalytics"')
      return Analytics_possibleTypes.includes(obj.__typename)
    }
    


    const ApiConfig_possibleTypes: string[] = ['ApiConfig']
    export const isApiConfig = (obj?: { __typename?: any } | null): obj is ApiConfig => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApiConfig"')
      return ApiConfig_possibleTypes.includes(obj.__typename)
    }
    


    const ApiKey_possibleTypes: string[] = ['ApiKey']
    export const isApiKey = (obj?: { __typename?: any } | null): obj is ApiKey => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApiKey"')
      return ApiKey_possibleTypes.includes(obj.__typename)
    }
    


    const ApiKeyForRole_possibleTypes: string[] = ['ApiKeyForRole']
    export const isApiKeyForRole = (obj?: { __typename?: any } | null): obj is ApiKeyForRole => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApiKeyForRole"')
      return ApiKeyForRole_possibleTypes.includes(obj.__typename)
    }
    


    const ApiKeyToken_possibleTypes: string[] = ['ApiKeyToken']
    export const isApiKeyToken = (obj?: { __typename?: any } | null): obj is ApiKeyToken => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApiKeyToken"')
      return ApiKeyToken_possibleTypes.includes(obj.__typename)
    }
    


    const AppConnection_possibleTypes: string[] = ['AppConnection']
    export const isAppConnection = (obj?: { __typename?: any } | null): obj is AppConnection => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAppConnection"')
      return AppConnection_possibleTypes.includes(obj.__typename)
    }
    


    const AppKeyValue_possibleTypes: string[] = ['AppKeyValue']
    export const isAppKeyValue = (obj?: { __typename?: any } | null): obj is AppKeyValue => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAppKeyValue"')
      return AppKeyValue_possibleTypes.includes(obj.__typename)
    }
    


    const Application_possibleTypes: string[] = ['Application']
    export const isApplication = (obj?: { __typename?: any } | null): obj is Application => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplication"')
      return Application_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationAuthorization_possibleTypes: string[] = ['ApplicationAuthorization']
    export const isApplicationAuthorization = (obj?: { __typename?: any } | null): obj is ApplicationAuthorization => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationAuthorization"')
      return ApplicationAuthorization_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationBillingOperationAmount_possibleTypes: string[] = ['ApplicationBillingOperationAmount']
    export const isApplicationBillingOperationAmount = (obj?: { __typename?: any } | null): obj is ApplicationBillingOperationAmount => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationBillingOperationAmount"')
      return ApplicationBillingOperationAmount_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationBillingPrice_possibleTypes: string[] = ['ApplicationBillingPrice']
    export const isApplicationBillingPrice = (obj?: { __typename?: any } | null): obj is ApplicationBillingPrice => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationBillingPrice"')
      return ApplicationBillingPrice_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationCapabilityGrant_possibleTypes: string[] = ['ApplicationCapabilityGrant']
    export const isApplicationCapabilityGrant = (obj?: { __typename?: any } | null): obj is ApplicationCapabilityGrant => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationCapabilityGrant"')
      return ApplicationCapabilityGrant_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationConnectedAccountDTO_possibleTypes: string[] = ['ApplicationConnectedAccountDTO']
    export const isApplicationConnectedAccountDTO = (obj?: { __typename?: any } | null): obj is ApplicationConnectedAccountDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationConnectedAccountDTO"')
      return ApplicationConnectedAccountDTO_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationConnectedMemberCount_possibleTypes: string[] = ['ApplicationConnectedMemberCount']
    export const isApplicationConnectedMemberCount = (obj?: { __typename?: any } | null): obj is ApplicationConnectedMemberCount => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationConnectedMemberCount"')
      return ApplicationConnectedMemberCount_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationConnectionProvider_possibleTypes: string[] = ['ApplicationConnectionProvider']
    export const isApplicationConnectionProvider = (obj?: { __typename?: any } | null): obj is ApplicationConnectionProvider => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationConnectionProvider"')
      return ApplicationConnectionProvider_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationConnectionProviderOAuthConfig_possibleTypes: string[] = ['ApplicationConnectionProviderOAuthConfig']
    export const isApplicationConnectionProviderOAuthConfig = (obj?: { __typename?: any } | null): obj is ApplicationConnectionProviderOAuthConfig => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationConnectionProviderOAuthConfig"')
      return ApplicationConnectionProviderOAuthConfig_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationContent_possibleTypes: string[] = ['ApplicationContent']
    export const isApplicationContent = (obj?: { __typename?: any } | null): obj is ApplicationContent => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationContent"')
      return ApplicationContent_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationContentItem_possibleTypes: string[] = ['ApplicationContentItem']
    export const isApplicationContentItem = (obj?: { __typename?: any } | null): obj is ApplicationContentItem => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationContentItem"')
      return ApplicationContentItem_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationExport_possibleTypes: string[] = ['ApplicationExport']
    export const isApplicationExport = (obj?: { __typename?: any } | null): obj is ApplicationExport => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationExport"')
      return ApplicationExport_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationExportApplication_possibleTypes: string[] = ['ApplicationExportApplication']
    export const isApplicationExportApplication = (obj?: { __typename?: any } | null): obj is ApplicationExportApplication => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationExportApplication"')
      return ApplicationExportApplication_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationExportCoverageEntry_possibleTypes: string[] = ['ApplicationExportCoverageEntry']
    export const isApplicationExportCoverageEntry = (obj?: { __typename?: any } | null): obj is ApplicationExportCoverageEntry => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationExportCoverageEntry"')
      return ApplicationExportCoverageEntry_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationExportFile_possibleTypes: string[] = ['ApplicationExportFile']
    export const isApplicationExportFile = (obj?: { __typename?: any } | null): obj is ApplicationExportFile => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationExportFile"')
      return ApplicationExportFile_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationFile_possibleTypes: string[] = ['ApplicationFile']
    export const isApplicationFile = (obj?: { __typename?: any } | null): obj is ApplicationFile => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationFile"')
      return ApplicationFile_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationFileCompletionError_possibleTypes: string[] = ['ApplicationFileCompletionError']
    export const isApplicationFileCompletionError = (obj?: { __typename?: any } | null): obj is ApplicationFileCompletionError => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationFileCompletionError"')
      return ApplicationFileCompletionError_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationFileUploadError_possibleTypes: string[] = ['ApplicationFileUploadError']
    export const isApplicationFileUploadError = (obj?: { __typename?: any } | null): obj is ApplicationFileUploadError => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationFileUploadError"')
      return ApplicationFileUploadError_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationFileUploadTarget_possibleTypes: string[] = ['ApplicationFileUploadTarget']
    export const isApplicationFileUploadTarget = (obj?: { __typename?: any } | null): obj is ApplicationFileUploadTarget => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationFileUploadTarget"')
      return ApplicationFileUploadTarget_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationHealthCheckAction_possibleTypes: string[] = ['ApplicationHealthCheckAction']
    export const isApplicationHealthCheckAction = (obj?: { __typename?: any } | null): obj is ApplicationHealthCheckAction => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationHealthCheckAction"')
      return ApplicationHealthCheckAction_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationHealthCheckResult_possibleTypes: string[] = ['ApplicationHealthCheckResult']
    export const isApplicationHealthCheckResult = (obj?: { __typename?: any } | null): obj is ApplicationHealthCheckResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationHealthCheckResult"')
      return ApplicationHealthCheckResult_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationMonitoring_possibleTypes: string[] = ['ApplicationMonitoring']
    export const isApplicationMonitoring = (obj?: { __typename?: any } | null): obj is ApplicationMonitoring => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationMonitoring"')
      return ApplicationMonitoring_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationMonitoringActivityBucket_possibleTypes: string[] = ['ApplicationMonitoringActivityBucket']
    export const isApplicationMonitoringActivityBucket = (obj?: { __typename?: any } | null): obj is ApplicationMonitoringActivityBucket => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationMonitoringActivityBucket"')
      return ApplicationMonitoringActivityBucket_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationMonitoringCreditBucket_possibleTypes: string[] = ['ApplicationMonitoringCreditBucket']
    export const isApplicationMonitoringCreditBucket = (obj?: { __typename?: any } | null): obj is ApplicationMonitoringCreditBucket => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationMonitoringCreditBucket"')
      return ApplicationMonitoringCreditBucket_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationMonitoringFunction_possibleTypes: string[] = ['ApplicationMonitoringFunction']
    export const isApplicationMonitoringFunction = (obj?: { __typename?: any } | null): obj is ApplicationMonitoringFunction => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationMonitoringFunction"')
      return ApplicationMonitoringFunction_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationMonitoringIssue_possibleTypes: string[] = ['ApplicationMonitoringIssue']
    export const isApplicationMonitoringIssue = (obj?: { __typename?: any } | null): obj is ApplicationMonitoringIssue => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationMonitoringIssue"')
      return ApplicationMonitoringIssue_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationMonitoringLifecycleBucket_possibleTypes: string[] = ['ApplicationMonitoringLifecycleBucket']
    export const isApplicationMonitoringLifecycleBucket = (obj?: { __typename?: any } | null): obj is ApplicationMonitoringLifecycleBucket => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationMonitoringLifecycleBucket"')
      return ApplicationMonitoringLifecycleBucket_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationMonitoringSubscriptionPrice_possibleTypes: string[] = ['ApplicationMonitoringSubscriptionPrice']
    export const isApplicationMonitoringSubscriptionPrice = (obj?: { __typename?: any } | null): obj is ApplicationMonitoringSubscriptionPrice => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationMonitoringSubscriptionPrice"')
      return ApplicationMonitoringSubscriptionPrice_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationMonitoringSubscriptions_possibleTypes: string[] = ['ApplicationMonitoringSubscriptions']
    export const isApplicationMonitoringSubscriptions = (obj?: { __typename?: any } | null): obj is ApplicationMonitoringSubscriptions => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationMonitoringSubscriptions"')
      return ApplicationMonitoringSubscriptions_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationMonitoringVersion_possibleTypes: string[] = ['ApplicationMonitoringVersion']
    export const isApplicationMonitoringVersion = (obj?: { __typename?: any } | null): obj is ApplicationMonitoringVersion => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationMonitoringVersion"')
      return ApplicationMonitoringVersion_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationPendingApplicationPermission_possibleTypes: string[] = ['ApplicationPendingApplicationPermission']
    export const isApplicationPendingApplicationPermission = (obj?: { __typename?: any } | null): obj is ApplicationPendingApplicationPermission => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationPendingApplicationPermission"')
      return ApplicationPendingApplicationPermission_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationPendingObjectRecordsPermissions_possibleTypes: string[] = ['ApplicationPendingObjectRecordsPermissions']
    export const isApplicationPendingObjectRecordsPermissions = (obj?: { __typename?: any } | null): obj is ApplicationPendingObjectRecordsPermissions => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationPendingObjectRecordsPermissions"')
      return ApplicationPendingObjectRecordsPermissions_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationPendingPermissions_possibleTypes: string[] = ['ApplicationPendingPermissions']
    export const isApplicationPendingPermissions = (obj?: { __typename?: any } | null): obj is ApplicationPendingPermissions => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationPendingPermissions"')
      return ApplicationPendingPermissions_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationPendingRecordsPermissions_possibleTypes: string[] = ['ApplicationPendingRecordsPermissions']
    export const isApplicationPendingRecordsPermissions = (obj?: { __typename?: any } | null): obj is ApplicationPendingRecordsPermissions => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationPendingRecordsPermissions"')
      return ApplicationPendingRecordsPermissions_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationPlanPriceInclusion_possibleTypes: string[] = ['ApplicationPlanPriceInclusion']
    export const isApplicationPlanPriceInclusion = (obj?: { __typename?: any } | null): obj is ApplicationPlanPriceInclusion => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationPlanPriceInclusion"')
      return ApplicationPlanPriceInclusion_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationPreferences_possibleTypes: string[] = ['ApplicationPreferences']
    export const isApplicationPreferences = (obj?: { __typename?: any } | null): obj is ApplicationPreferences => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationPreferences"')
      return ApplicationPreferences_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationRegistration_possibleTypes: string[] = ['ApplicationRegistration']
    export const isApplicationRegistration = (obj?: { __typename?: any } | null): obj is ApplicationRegistration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationRegistration"')
      return ApplicationRegistration_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationRegistrationStats_possibleTypes: string[] = ['ApplicationRegistrationStats']
    export const isApplicationRegistrationStats = (obj?: { __typename?: any } | null): obj is ApplicationRegistrationStats => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationRegistrationStats"')
      return ApplicationRegistrationStats_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationRegistrationSummary_possibleTypes: string[] = ['ApplicationRegistrationSummary']
    export const isApplicationRegistrationSummary = (obj?: { __typename?: any } | null): obj is ApplicationRegistrationSummary => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationRegistrationSummary"')
      return ApplicationRegistrationSummary_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationRegistrationVariable_possibleTypes: string[] = ['ApplicationRegistrationVariable']
    export const isApplicationRegistrationVariable = (obj?: { __typename?: any } | null): obj is ApplicationRegistrationVariable => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationRegistrationVariable"')
      return ApplicationRegistrationVariable_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationTokenPair_possibleTypes: string[] = ['ApplicationTokenPair']
    export const isApplicationTokenPair = (obj?: { __typename?: any } | null): obj is ApplicationTokenPair => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationTokenPair"')
      return ApplicationTokenPair_possibleTypes.includes(obj.__typename)
    }
    


    const ApplicationVariable_possibleTypes: string[] = ['ApplicationVariable']
    export const isApplicationVariable = (obj?: { __typename?: any } | null): obj is ApplicationVariable => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApplicationVariable"')
      return ApplicationVariable_possibleTypes.includes(obj.__typename)
    }
    


    const ApprovedAccessDomain_possibleTypes: string[] = ['ApprovedAccessDomain']
    export const isApprovedAccessDomain = (obj?: { __typename?: any } | null): obj is ApprovedAccessDomain => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isApprovedAccessDomain"')
      return ApprovedAccessDomain_possibleTypes.includes(obj.__typename)
    }
    


    const AuthBypassProviders_possibleTypes: string[] = ['AuthBypassProviders']
    export const isAuthBypassProviders = (obj?: { __typename?: any } | null): obj is AuthBypassProviders => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAuthBypassProviders"')
      return AuthBypassProviders_possibleTypes.includes(obj.__typename)
    }
    


    const AuthProviders_possibleTypes: string[] = ['AuthProviders']
    export const isAuthProviders = (obj?: { __typename?: any } | null): obj is AuthProviders => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAuthProviders"')
      return AuthProviders_possibleTypes.includes(obj.__typename)
    }
    


    const AuthToken_possibleTypes: string[] = ['AuthToken']
    export const isAuthToken = (obj?: { __typename?: any } | null): obj is AuthToken => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAuthToken"')
      return AuthToken_possibleTypes.includes(obj.__typename)
    }
    


    const AuthTokenPair_possibleTypes: string[] = ['AuthTokenPair']
    export const isAuthTokenPair = (obj?: { __typename?: any } | null): obj is AuthTokenPair => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAuthTokenPair"')
      return AuthTokenPair_possibleTypes.includes(obj.__typename)
    }
    


    const AuthTokens_possibleTypes: string[] = ['AuthTokens']
    export const isAuthTokens = (obj?: { __typename?: any } | null): obj is AuthTokens => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAuthTokens"')
      return AuthTokens_possibleTypes.includes(obj.__typename)
    }
    


    const AuthorizeApp_possibleTypes: string[] = ['AuthorizeApp']
    export const isAuthorizeApp = (obj?: { __typename?: any } | null): obj is AuthorizeApp => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAuthorizeApp"')
      return AuthorizeApp_possibleTypes.includes(obj.__typename)
    }
    


    const AutocompleteResult_possibleTypes: string[] = ['AutocompleteResult']
    export const isAutocompleteResult = (obj?: { __typename?: any } | null): obj is AutocompleteResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAutocompleteResult"')
      return AutocompleteResult_possibleTypes.includes(obj.__typename)
    }
    


    const AvailableWorkspace_possibleTypes: string[] = ['AvailableWorkspace']
    export const isAvailableWorkspace = (obj?: { __typename?: any } | null): obj is AvailableWorkspace => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAvailableWorkspace"')
      return AvailableWorkspace_possibleTypes.includes(obj.__typename)
    }
    


    const AvailableWorkspaces_possibleTypes: string[] = ['AvailableWorkspaces']
    export const isAvailableWorkspaces = (obj?: { __typename?: any } | null): obj is AvailableWorkspaces => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAvailableWorkspaces"')
      return AvailableWorkspaces_possibleTypes.includes(obj.__typename)
    }
    


    const AvailableWorkspacesAndAccessTokens_possibleTypes: string[] = ['AvailableWorkspacesAndAccessTokens']
    export const isAvailableWorkspacesAndAccessTokens = (obj?: { __typename?: any } | null): obj is AvailableWorkspacesAndAccessTokens => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isAvailableWorkspacesAndAccessTokens"')
      return AvailableWorkspacesAndAccessTokens_possibleTypes.includes(obj.__typename)
    }
    


    const BarChartConfiguration_possibleTypes: string[] = ['BarChartConfiguration']
    export const isBarChartConfiguration = (obj?: { __typename?: any } | null): obj is BarChartConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBarChartConfiguration"')
      return BarChartConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const BarChartData_possibleTypes: string[] = ['BarChartData']
    export const isBarChartData = (obj?: { __typename?: any } | null): obj is BarChartData => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBarChartData"')
      return BarChartData_possibleTypes.includes(obj.__typename)
    }
    


    const BarChartSeries_possibleTypes: string[] = ['BarChartSeries']
    export const isBarChartSeries = (obj?: { __typename?: any } | null): obj is BarChartSeries => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBarChartSeries"')
      return BarChartSeries_possibleTypes.includes(obj.__typename)
    }
    


    const Billing_possibleTypes: string[] = ['Billing']
    export const isBilling = (obj?: { __typename?: any } | null): obj is Billing => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBilling"')
      return Billing_possibleTypes.includes(obj.__typename)
    }
    


    const BillingApplicationConnectedAccountOwner_possibleTypes: string[] = ['BillingApplicationConnectedAccountOwner']
    export const isBillingApplicationConnectedAccountOwner = (obj?: { __typename?: any } | null): obj is BillingApplicationConnectedAccountOwner => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingApplicationConnectedAccountOwner"')
      return BillingApplicationConnectedAccountOwner_possibleTypes.includes(obj.__typename)
    }
    


    const BillingApplicationInclusion_possibleTypes: string[] = ['BillingApplicationInclusion']
    export const isBillingApplicationInclusion = (obj?: { __typename?: any } | null): obj is BillingApplicationInclusion => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingApplicationInclusion"')
      return BillingApplicationInclusion_possibleTypes.includes(obj.__typename)
    }
    


    const BillingCreditOneTimeTopUp_possibleTypes: string[] = ['BillingCreditOneTimeTopUp']
    export const isBillingCreditOneTimeTopUp = (obj?: { __typename?: any } | null): obj is BillingCreditOneTimeTopUp => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingCreditOneTimeTopUp"')
      return BillingCreditOneTimeTopUp_possibleTypes.includes(obj.__typename)
    }
    


    const BillingCustomer_possibleTypes: string[] = ['BillingCustomer']
    export const isBillingCustomer = (obj?: { __typename?: any } | null): obj is BillingCustomer => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingCustomer"')
      return BillingCustomer_possibleTypes.includes(obj.__typename)
    }
    


    const BillingEndTrialPeriod_possibleTypes: string[] = ['BillingEndTrialPeriod']
    export const isBillingEndTrialPeriod = (obj?: { __typename?: any } | null): obj is BillingEndTrialPeriod => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingEndTrialPeriod"')
      return BillingEndTrialPeriod_possibleTypes.includes(obj.__typename)
    }
    


    const BillingEntitlement_possibleTypes: string[] = ['BillingEntitlement']
    export const isBillingEntitlement = (obj?: { __typename?: any } | null): obj is BillingEntitlement => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingEntitlement"')
      return BillingEntitlement_possibleTypes.includes(obj.__typename)
    }
    


    const BillingLicensedProduct_possibleTypes: string[] = ['BillingLicensedProduct']
    export const isBillingLicensedProduct = (obj?: { __typename?: any } | null): obj is BillingLicensedProduct => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingLicensedProduct"')
      return BillingLicensedProduct_possibleTypes.includes(obj.__typename)
    }
    


    const BillingPartnerCode_possibleTypes: string[] = ['BillingPartnerCode']
    export const isBillingPartnerCode = (obj?: { __typename?: any } | null): obj is BillingPartnerCode => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingPartnerCode"')
      return BillingPartnerCode_possibleTypes.includes(obj.__typename)
    }
    


    const BillingPaymentIntent_possibleTypes: string[] = ['BillingPaymentIntent']
    export const isBillingPaymentIntent = (obj?: { __typename?: any } | null): obj is BillingPaymentIntent => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingPaymentIntent"')
      return BillingPaymentIntent_possibleTypes.includes(obj.__typename)
    }
    


    const BillingPlan_possibleTypes: string[] = ['BillingPlan']
    export const isBillingPlan = (obj?: { __typename?: any } | null): obj is BillingPlan => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingPlan"')
      return BillingPlan_possibleTypes.includes(obj.__typename)
    }
    


    const BillingPriceLicensed_possibleTypes: string[] = ['BillingPriceLicensed']
    export const isBillingPriceLicensed = (obj?: { __typename?: any } | null): obj is BillingPriceLicensed => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingPriceLicensed"')
      return BillingPriceLicensed_possibleTypes.includes(obj.__typename)
    }
    


    const BillingProduct_possibleTypes: string[] = ['BillingProduct']
    export const isBillingProduct = (obj?: { __typename?: any } | null): obj is BillingProduct => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingProduct"')
      return BillingProduct_possibleTypes.includes(obj.__typename)
    }
    


    const BillingProductMetadata_possibleTypes: string[] = ['BillingProductMetadata']
    export const isBillingProductMetadata = (obj?: { __typename?: any } | null): obj is BillingProductMetadata => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingProductMetadata"')
      return BillingProductMetadata_possibleTypes.includes(obj.__typename)
    }
    


    const BillingResourceCreditUsage_possibleTypes: string[] = ['BillingResourceCreditUsage']
    export const isBillingResourceCreditUsage = (obj?: { __typename?: any } | null): obj is BillingResourceCreditUsage => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingResourceCreditUsage"')
      return BillingResourceCreditUsage_possibleTypes.includes(obj.__typename)
    }
    


    const BillingSession_possibleTypes: string[] = ['BillingSession']
    export const isBillingSession = (obj?: { __typename?: any } | null): obj is BillingSession => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingSession"')
      return BillingSession_possibleTypes.includes(obj.__typename)
    }
    


    const BillingSubscription_possibleTypes: string[] = ['BillingSubscription']
    export const isBillingSubscription = (obj?: { __typename?: any } | null): obj is BillingSubscription => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingSubscription"')
      return BillingSubscription_possibleTypes.includes(obj.__typename)
    }
    


    const BillingSubscriptionItem_possibleTypes: string[] = ['BillingSubscriptionItem']
    export const isBillingSubscriptionItem = (obj?: { __typename?: any } | null): obj is BillingSubscriptionItem => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingSubscriptionItem"')
      return BillingSubscriptionItem_possibleTypes.includes(obj.__typename)
    }
    


    const BillingSubscriptionSchedulePhase_possibleTypes: string[] = ['BillingSubscriptionSchedulePhase']
    export const isBillingSubscriptionSchedulePhase = (obj?: { __typename?: any } | null): obj is BillingSubscriptionSchedulePhase => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingSubscriptionSchedulePhase"')
      return BillingSubscriptionSchedulePhase_possibleTypes.includes(obj.__typename)
    }
    


    const BillingSubscriptionSchedulePhaseItem_possibleTypes: string[] = ['BillingSubscriptionSchedulePhaseItem']
    export const isBillingSubscriptionSchedulePhaseItem = (obj?: { __typename?: any } | null): obj is BillingSubscriptionSchedulePhaseItem => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingSubscriptionSchedulePhaseItem"')
      return BillingSubscriptionSchedulePhaseItem_possibleTypes.includes(obj.__typename)
    }
    


    const BillingTrialPeriod_possibleTypes: string[] = ['BillingTrialPeriod']
    export const isBillingTrialPeriod = (obj?: { __typename?: any } | null): obj is BillingTrialPeriod => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingTrialPeriod"')
      return BillingTrialPeriod_possibleTypes.includes(obj.__typename)
    }
    


    const BillingUpdate_possibleTypes: string[] = ['BillingUpdate']
    export const isBillingUpdate = (obj?: { __typename?: any } | null): obj is BillingUpdate => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isBillingUpdate"')
      return BillingUpdate_possibleTypes.includes(obj.__typename)
    }
    


    const CalendarChannel_possibleTypes: string[] = ['CalendarChannel']
    export const isCalendarChannel = (obj?: { __typename?: any } | null): obj is CalendarChannel => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCalendarChannel"')
      return CalendarChannel_possibleTypes.includes(obj.__typename)
    }
    


    const CalendarConfiguration_possibleTypes: string[] = ['CalendarConfiguration']
    export const isCalendarConfiguration = (obj?: { __typename?: any } | null): obj is CalendarConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCalendarConfiguration"')
      return CalendarConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const CallRecordingSummaryConfiguration_possibleTypes: string[] = ['CallRecordingSummaryConfiguration']
    export const isCallRecordingSummaryConfiguration = (obj?: { __typename?: any } | null): obj is CallRecordingSummaryConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCallRecordingSummaryConfiguration"')
      return CallRecordingSummaryConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const CallRecordingTranscriptConfiguration_possibleTypes: string[] = ['CallRecordingTranscriptConfiguration']
    export const isCallRecordingTranscriptConfiguration = (obj?: { __typename?: any } | null): obj is CallRecordingTranscriptConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCallRecordingTranscriptConfiguration"')
      return CallRecordingTranscriptConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const CampaignAudiencePreviewDTO_possibleTypes: string[] = ['CampaignAudiencePreviewDTO']
    export const isCampaignAudiencePreviewDTO = (obj?: { __typename?: any } | null): obj is CampaignAudiencePreviewDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCampaignAudiencePreviewDTO"')
      return CampaignAudiencePreviewDTO_possibleTypes.includes(obj.__typename)
    }
    


    const CancelMessageCampaignOutputDTO_possibleTypes: string[] = ['CancelMessageCampaignOutputDTO']
    export const isCancelMessageCampaignOutputDTO = (obj?: { __typename?: any } | null): obj is CancelMessageCampaignOutputDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCancelMessageCampaignOutputDTO"')
      return CancelMessageCampaignOutputDTO_possibleTypes.includes(obj.__typename)
    }
    


    const Captcha_possibleTypes: string[] = ['Captcha']
    export const isCaptcha = (obj?: { __typename?: any } | null): obj is Captcha => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCaptcha"')
      return Captcha_possibleTypes.includes(obj.__typename)
    }
    


    const ChannelSyncSuccess_possibleTypes: string[] = ['ChannelSyncSuccess']
    export const isChannelSyncSuccess = (obj?: { __typename?: any } | null): obj is ChannelSyncSuccess => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isChannelSyncSuccess"')
      return ChannelSyncSuccess_possibleTypes.includes(obj.__typename)
    }
    


    const ChannelVisibilityBypassingRoles_possibleTypes: string[] = ['ChannelVisibilityBypassingRoles']
    export const isChannelVisibilityBypassingRoles = (obj?: { __typename?: any } | null): obj is ChannelVisibilityBypassingRoles => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isChannelVisibilityBypassingRoles"')
      return ChannelVisibilityBypassingRoles_possibleTypes.includes(obj.__typename)
    }
    


    const ChatConfiguration_possibleTypes: string[] = ['ChatConfiguration']
    export const isChatConfiguration = (obj?: { __typename?: any } | null): obj is ChatConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isChatConfiguration"')
      return ChatConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const ChatFollowUp_possibleTypes: string[] = ['ChatFollowUp']
    export const isChatFollowUp = (obj?: { __typename?: any } | null): obj is ChatFollowUp => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isChatFollowUp"')
      return ChatFollowUp_possibleTypes.includes(obj.__typename)
    }
    


    const ChatStreamCatchupChunks_possibleTypes: string[] = ['ChatStreamCatchupChunks']
    export const isChatStreamCatchupChunks = (obj?: { __typename?: any } | null): obj is ChatStreamCatchupChunks => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isChatStreamCatchupChunks"')
      return ChatStreamCatchupChunks_possibleTypes.includes(obj.__typename)
    }
    


    const ChatStreamError_possibleTypes: string[] = ['ChatStreamError']
    export const isChatStreamError = (obj?: { __typename?: any } | null): obj is ChatStreamError => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isChatStreamError"')
      return ChatStreamError_possibleTypes.includes(obj.__typename)
    }
    


    const ChatThreadsConfiguration_possibleTypes: string[] = ['ChatThreadsConfiguration']
    export const isChatThreadsConfiguration = (obj?: { __typename?: any } | null): obj is ChatThreadsConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isChatThreadsConfiguration"')
      return ChatThreadsConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const CheckUserExist_possibleTypes: string[] = ['CheckUserExist']
    export const isCheckUserExist = (obj?: { __typename?: any } | null): obj is CheckUserExist => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCheckUserExist"')
      return CheckUserExist_possibleTypes.includes(obj.__typename)
    }
    


    const ClaimableApplicationRegistration_possibleTypes: string[] = ['ClaimableApplicationRegistration']
    export const isClaimableApplicationRegistration = (obj?: { __typename?: any } | null): obj is ClaimableApplicationRegistration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isClaimableApplicationRegistration"')
      return ClaimableApplicationRegistration_possibleTypes.includes(obj.__typename)
    }
    


    const ClientAiEvaluationModelConfig_possibleTypes: string[] = ['ClientAiEvaluationModelConfig']
    export const isClientAiEvaluationModelConfig = (obj?: { __typename?: any } | null): obj is ClientAiEvaluationModelConfig => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isClientAiEvaluationModelConfig"')
      return ClientAiEvaluationModelConfig_possibleTypes.includes(obj.__typename)
    }
    


    const ClientAiModelConfig_possibleTypes: string[] = ['ClientAiModelConfig']
    export const isClientAiModelConfig = (obj?: { __typename?: any } | null): obj is ClientAiModelConfig => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isClientAiModelConfig"')
      return ClientAiModelConfig_possibleTypes.includes(obj.__typename)
    }
    


    const ClientAiModelTierConfig_possibleTypes: string[] = ['ClientAiModelTierConfig']
    export const isClientAiModelTierConfig = (obj?: { __typename?: any } | null): obj is ClientAiModelTierConfig => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isClientAiModelTierConfig"')
      return ClientAiModelTierConfig_possibleTypes.includes(obj.__typename)
    }
    


    const ClientConfig_possibleTypes: string[] = ['ClientConfig']
    export const isClientConfig = (obj?: { __typename?: any } | null): obj is ClientConfig => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isClientConfig"')
      return ClientConfig_possibleTypes.includes(obj.__typename)
    }
    


    const ClientConfigMaintenanceMode_possibleTypes: string[] = ['ClientConfigMaintenanceMode']
    export const isClientConfigMaintenanceMode = (obj?: { __typename?: any } | null): obj is ClientConfigMaintenanceMode => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isClientConfigMaintenanceMode"')
      return ClientConfigMaintenanceMode_possibleTypes.includes(obj.__typename)
    }
    


    const CollectionHash_possibleTypes: string[] = ['CollectionHash']
    export const isCollectionHash = (obj?: { __typename?: any } | null): obj is CollectionHash => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCollectionHash"')
      return CollectionHash_possibleTypes.includes(obj.__typename)
    }
    


    const CommandMenuItem_possibleTypes: string[] = ['CommandMenuItem']
    export const isCommandMenuItem = (obj?: { __typename?: any } | null): obj is CommandMenuItem => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCommandMenuItem"')
      return CommandMenuItem_possibleTypes.includes(obj.__typename)
    }
    


    const CommandMenuItemPayload_possibleTypes: string[] = ['ObjectMetadataCommandMenuItemPayload','PathCommandMenuItemPayload']
    export const isCommandMenuItemPayload = (obj?: { __typename?: any } | null): obj is CommandMenuItemPayload => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCommandMenuItemPayload"')
      return CommandMenuItemPayload_possibleTypes.includes(obj.__typename)
    }
    


    const CompiledEmailDocumentHtml_possibleTypes: string[] = ['CompiledEmailDocumentHtml']
    export const isCompiledEmailDocumentHtml = (obj?: { __typename?: any } | null): obj is CompiledEmailDocumentHtml => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCompiledEmailDocumentHtml"')
      return CompiledEmailDocumentHtml_possibleTypes.includes(obj.__typename)
    }
    


    const CompleteApplicationFileUploadsResult_possibleTypes: string[] = ['CompleteApplicationFileUploadsResult']
    export const isCompleteApplicationFileUploadsResult = (obj?: { __typename?: any } | null): obj is CompleteApplicationFileUploadsResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCompleteApplicationFileUploadsResult"')
      return CompleteApplicationFileUploadsResult_possibleTypes.includes(obj.__typename)
    }
    


    const ConnectedAccountPublicDTO_possibleTypes: string[] = ['ConnectedAccountPublicDTO']
    export const isConnectedAccountPublicDTO = (obj?: { __typename?: any } | null): obj is ConnectedAccountPublicDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isConnectedAccountPublicDTO"')
      return ConnectedAccountPublicDTO_possibleTypes.includes(obj.__typename)
    }
    


    const ConnectedImapSmtpCaldavAccount_possibleTypes: string[] = ['ConnectedImapSmtpCaldavAccount']
    export const isConnectedImapSmtpCaldavAccount = (obj?: { __typename?: any } | null): obj is ConnectedImapSmtpCaldavAccount => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isConnectedImapSmtpCaldavAccount"')
      return ConnectedImapSmtpCaldavAccount_possibleTypes.includes(obj.__typename)
    }
    


    const ConnectionCheckResult_possibleTypes: string[] = ['ConnectionCheckResult']
    export const isConnectionCheckResult = (obj?: { __typename?: any } | null): obj is ConnectionCheckResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isConnectionCheckResult"')
      return ConnectionCheckResult_possibleTypes.includes(obj.__typename)
    }
    


    const CreateApplicationFileUploadsResult_possibleTypes: string[] = ['CreateApplicationFileUploadsResult']
    export const isCreateApplicationFileUploadsResult = (obj?: { __typename?: any } | null): obj is CreateApplicationFileUploadsResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCreateApplicationFileUploadsResult"')
      return CreateApplicationFileUploadsResult_possibleTypes.includes(obj.__typename)
    }
    


    const CreateApplicationRegistration_possibleTypes: string[] = ['CreateApplicationRegistration']
    export const isCreateApplicationRegistration = (obj?: { __typename?: any } | null): obj is CreateApplicationRegistration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCreateApplicationRegistration"')
      return CreateApplicationRegistration_possibleTypes.includes(obj.__typename)
    }
    


    const CreateCalendarEventOutput_possibleTypes: string[] = ['CreateCalendarEventOutput']
    export const isCreateCalendarEventOutput = (obj?: { __typename?: any } | null): obj is CreateCalendarEventOutput => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCreateCalendarEventOutput"')
      return CreateCalendarEventOutput_possibleTypes.includes(obj.__typename)
    }
    


    const CreateEmailGroupChannelOutput_possibleTypes: string[] = ['CreateEmailGroupChannelOutput']
    export const isCreateEmailGroupChannelOutput = (obj?: { __typename?: any } | null): obj is CreateEmailGroupChannelOutput => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCreateEmailGroupChannelOutput"')
      return CreateEmailGroupChannelOutput_possibleTypes.includes(obj.__typename)
    }
    


    const CreditUsedItem_possibleTypes: string[] = ['CreditUsedItem']
    export const isCreditUsedItem = (obj?: { __typename?: any } | null): obj is CreditUsedItem => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isCreditUsedItem"')
      return CreditUsedItem_possibleTypes.includes(obj.__typename)
    }
    


    const DeleteSso_possibleTypes: string[] = ['DeleteSso']
    export const isDeleteSso = (obj?: { __typename?: any } | null): obj is DeleteSso => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isDeleteSso"')
      return DeleteSso_possibleTypes.includes(obj.__typename)
    }
    


    const DeleteTwoFactorAuthenticationMethod_possibleTypes: string[] = ['DeleteTwoFactorAuthenticationMethod']
    export const isDeleteTwoFactorAuthenticationMethod = (obj?: { __typename?: any } | null): obj is DeleteTwoFactorAuthenticationMethod => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isDeleteTwoFactorAuthenticationMethod"')
      return DeleteTwoFactorAuthenticationMethod_possibleTypes.includes(obj.__typename)
    }
    


    const DeletedWorkspaceMember_possibleTypes: string[] = ['DeletedWorkspaceMember']
    export const isDeletedWorkspaceMember = (obj?: { __typename?: any } | null): obj is DeletedWorkspaceMember => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isDeletedWorkspaceMember"')
      return DeletedWorkspaceMember_possibleTypes.includes(obj.__typename)
    }
    


    const DevelopmentApplication_possibleTypes: string[] = ['DevelopmentApplication']
    export const isDevelopmentApplication = (obj?: { __typename?: any } | null): obj is DevelopmentApplication => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isDevelopmentApplication"')
      return DevelopmentApplication_possibleTypes.includes(obj.__typename)
    }
    


    const DomainRecord_possibleTypes: string[] = ['DomainRecord']
    export const isDomainRecord = (obj?: { __typename?: any } | null): obj is DomainRecord => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isDomainRecord"')
      return DomainRecord_possibleTypes.includes(obj.__typename)
    }
    


    const DomainValidRecords_possibleTypes: string[] = ['DomainValidRecords']
    export const isDomainValidRecords = (obj?: { __typename?: any } | null): obj is DomainValidRecords => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isDomainValidRecords"')
      return DomainValidRecords_possibleTypes.includes(obj.__typename)
    }
    


    const DuplicatedDashboard_possibleTypes: string[] = ['DuplicatedDashboard']
    export const isDuplicatedDashboard = (obj?: { __typename?: any } | null): obj is DuplicatedDashboard => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isDuplicatedDashboard"')
      return DuplicatedDashboard_possibleTypes.includes(obj.__typename)
    }
    


    const DuplicatedMessageList_possibleTypes: string[] = ['DuplicatedMessageList']
    export const isDuplicatedMessageList = (obj?: { __typename?: any } | null): obj is DuplicatedMessageList => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isDuplicatedMessageList"')
      return DuplicatedMessageList_possibleTypes.includes(obj.__typename)
    }
    


    const EditSso_possibleTypes: string[] = ['EditSso']
    export const isEditSso = (obj?: { __typename?: any } | null): obj is EditSso => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEditSso"')
      return EditSso_possibleTypes.includes(obj.__typename)
    }
    


    const EmailPasswordResetLink_possibleTypes: string[] = ['EmailPasswordResetLink']
    export const isEmailPasswordResetLink = (obj?: { __typename?: any } | null): obj is EmailPasswordResetLink => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEmailPasswordResetLink"')
      return EmailPasswordResetLink_possibleTypes.includes(obj.__typename)
    }
    


    const EmailThreadConfiguration_possibleTypes: string[] = ['EmailThreadConfiguration']
    export const isEmailThreadConfiguration = (obj?: { __typename?: any } | null): obj is EmailThreadConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEmailThreadConfiguration"')
      return EmailThreadConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const EmailingDomain_possibleTypes: string[] = ['EmailingDomain']
    export const isEmailingDomain = (obj?: { __typename?: any } | null): obj is EmailingDomain => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEmailingDomain"')
      return EmailingDomain_possibleTypes.includes(obj.__typename)
    }
    


    const EmailsConfiguration_possibleTypes: string[] = ['EmailsConfiguration']
    export const isEmailsConfiguration = (obj?: { __typename?: any } | null): obj is EmailsConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEmailsConfiguration"')
      return EmailsConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const EmitAppEventOutput_possibleTypes: string[] = ['EmitAppEventOutput']
    export const isEmitAppEventOutput = (obj?: { __typename?: any } | null): obj is EmitAppEventOutput => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEmitAppEventOutput"')
      return EmitAppEventOutput_possibleTypes.includes(obj.__typename)
    }
    


    const EnqueueJobResult_possibleTypes: string[] = ['EnqueueJobResult']
    export const isEnqueueJobResult = (obj?: { __typename?: any } | null): obj is EnqueueJobResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEnqueueJobResult"')
      return EnqueueJobResult_possibleTypes.includes(obj.__typename)
    }
    


    const EnqueueJobsResult_possibleTypes: string[] = ['EnqueueJobsResult']
    export const isEnqueueJobsResult = (obj?: { __typename?: any } | null): obj is EnqueueJobsResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEnqueueJobsResult"')
      return EnqueueJobsResult_possibleTypes.includes(obj.__typename)
    }
    


    const EnqueuedJob_possibleTypes: string[] = ['EnqueuedJob']
    export const isEnqueuedJob = (obj?: { __typename?: any } | null): obj is EnqueuedJob => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEnqueuedJob"')
      return EnqueuedJob_possibleTypes.includes(obj.__typename)
    }
    


    const EnterpriseLicenseInfoDTO_possibleTypes: string[] = ['EnterpriseLicenseInfoDTO']
    export const isEnterpriseLicenseInfoDTO = (obj?: { __typename?: any } | null): obj is EnterpriseLicenseInfoDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEnterpriseLicenseInfoDTO"')
      return EnterpriseLicenseInfoDTO_possibleTypes.includes(obj.__typename)
    }
    


    const EnterpriseSubscriptionStatusDTO_possibleTypes: string[] = ['EnterpriseSubscriptionStatusDTO']
    export const isEnterpriseSubscriptionStatusDTO = (obj?: { __typename?: any } | null): obj is EnterpriseSubscriptionStatusDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEnterpriseSubscriptionStatusDTO"')
      return EnterpriseSubscriptionStatusDTO_possibleTypes.includes(obj.__typename)
    }
    


    const EventLogPageInfo_possibleTypes: string[] = ['EventLogPageInfo']
    export const isEventLogPageInfo = (obj?: { __typename?: any } | null): obj is EventLogPageInfo => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEventLogPageInfo"')
      return EventLogPageInfo_possibleTypes.includes(obj.__typename)
    }
    


    const EventLogQueryResult_possibleTypes: string[] = ['EventLogQueryResult']
    export const isEventLogQueryResult = (obj?: { __typename?: any } | null): obj is EventLogQueryResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEventLogQueryResult"')
      return EventLogQueryResult_possibleTypes.includes(obj.__typename)
    }
    


    const EventLogRecord_possibleTypes: string[] = ['EventLogRecord']
    export const isEventLogRecord = (obj?: { __typename?: any } | null): obj is EventLogRecord => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEventLogRecord"')
      return EventLogRecord_possibleTypes.includes(obj.__typename)
    }
    


    const EventMetadata_possibleTypes: string[] = ['EventMetadata']
    export const isEventMetadata = (obj?: { __typename?: any } | null): obj is EventMetadata => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEventMetadata"')
      return EventMetadata_possibleTypes.includes(obj.__typename)
    }
    


    const EventSubscription_possibleTypes: string[] = ['EventSubscription']
    export const isEventSubscription = (obj?: { __typename?: any } | null): obj is EventSubscription => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isEventSubscription"')
      return EventSubscription_possibleTypes.includes(obj.__typename)
    }
    


    const FeatureFlag_possibleTypes: string[] = ['FeatureFlag']
    export const isFeatureFlag = (obj?: { __typename?: any } | null): obj is FeatureFlag => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFeatureFlag"')
      return FeatureFlag_possibleTypes.includes(obj.__typename)
    }
    


    const Field_possibleTypes: string[] = ['Field']
    export const isField = (obj?: { __typename?: any } | null): obj is Field => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isField"')
      return Field_possibleTypes.includes(obj.__typename)
    }
    


    const FieldConfiguration_possibleTypes: string[] = ['FieldConfiguration']
    export const isFieldConfiguration = (obj?: { __typename?: any } | null): obj is FieldConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFieldConfiguration"')
      return FieldConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const FieldConnection_possibleTypes: string[] = ['FieldConnection']
    export const isFieldConnection = (obj?: { __typename?: any } | null): obj is FieldConnection => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFieldConnection"')
      return FieldConnection_possibleTypes.includes(obj.__typename)
    }
    


    const FieldEdge_possibleTypes: string[] = ['FieldEdge']
    export const isFieldEdge = (obj?: { __typename?: any } | null): obj is FieldEdge => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFieldEdge"')
      return FieldEdge_possibleTypes.includes(obj.__typename)
    }
    


    const FieldPermission_possibleTypes: string[] = ['FieldPermission']
    export const isFieldPermission = (obj?: { __typename?: any } | null): obj is FieldPermission => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFieldPermission"')
      return FieldPermission_possibleTypes.includes(obj.__typename)
    }
    


    const FieldRichTextConfiguration_possibleTypes: string[] = ['FieldRichTextConfiguration']
    export const isFieldRichTextConfiguration = (obj?: { __typename?: any } | null): obj is FieldRichTextConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFieldRichTextConfiguration"')
      return FieldRichTextConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const FieldsConfiguration_possibleTypes: string[] = ['FieldsConfiguration']
    export const isFieldsConfiguration = (obj?: { __typename?: any } | null): obj is FieldsConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFieldsConfiguration"')
      return FieldsConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const File_possibleTypes: string[] = ['File']
    export const isFile = (obj?: { __typename?: any } | null): obj is File => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFile"')
      return File_possibleTypes.includes(obj.__typename)
    }
    


    const FileUploadTarget_possibleTypes: string[] = ['FileUploadTarget']
    export const isFileUploadTarget = (obj?: { __typename?: any } | null): obj is FileUploadTarget => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFileUploadTarget"')
      return FileUploadTarget_possibleTypes.includes(obj.__typename)
    }
    


    const FileWithSignedUrl_possibleTypes: string[] = ['FileWithSignedUrl']
    export const isFileWithSignedUrl = (obj?: { __typename?: any } | null): obj is FileWithSignedUrl => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFileWithSignedUrl"')
      return FileWithSignedUrl_possibleTypes.includes(obj.__typename)
    }
    


    const FilesConfiguration_possibleTypes: string[] = ['FilesConfiguration']
    export const isFilesConfiguration = (obj?: { __typename?: any } | null): obj is FilesConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFilesConfiguration"')
      return FilesConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const FindAvailableSSOIDP_possibleTypes: string[] = ['FindAvailableSSOIDP']
    export const isFindAvailableSSOIDP = (obj?: { __typename?: any } | null): obj is FindAvailableSSOIDP => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFindAvailableSSOIDP"')
      return FindAvailableSSOIDP_possibleTypes.includes(obj.__typename)
    }
    


    const FormFieldConfiguration_possibleTypes: string[] = ['FormFieldConfiguration']
    export const isFormFieldConfiguration = (obj?: { __typename?: any } | null): obj is FormFieldConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFormFieldConfiguration"')
      return FormFieldConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const FrontComponent_possibleTypes: string[] = ['FrontComponent']
    export const isFrontComponent = (obj?: { __typename?: any } | null): obj is FrontComponent => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFrontComponent"')
      return FrontComponent_possibleTypes.includes(obj.__typename)
    }
    


    const FrontComponentConfiguration_possibleTypes: string[] = ['FrontComponentConfiguration']
    export const isFrontComponentConfiguration = (obj?: { __typename?: any } | null): obj is FrontComponentConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFrontComponentConfiguration"')
      return FrontComponentConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const FrontComponentWidgetAvailability_possibleTypes: string[] = ['FrontComponentWidgetAvailability']
    export const isFrontComponentWidgetAvailability = (obj?: { __typename?: any } | null): obj is FrontComponentWidgetAvailability => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFrontComponentWidgetAvailability"')
      return FrontComponentWidgetAvailability_possibleTypes.includes(obj.__typename)
    }
    


    const FullName_possibleTypes: string[] = ['FullName']
    export const isFullName = (obj?: { __typename?: any } | null): obj is FullName => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isFullName"')
      return FullName_possibleTypes.includes(obj.__typename)
    }
    


    const GenerateResult_possibleTypes: string[] = ['GenerateResult']
    export const isGenerateResult = (obj?: { __typename?: any } | null): obj is GenerateResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isGenerateResult"')
      return GenerateResult_possibleTypes.includes(obj.__typename)
    }
    


    const GetAuthorizationUrlForSSO_possibleTypes: string[] = ['GetAuthorizationUrlForSSO']
    export const isGetAuthorizationUrlForSSO = (obj?: { __typename?: any } | null): obj is GetAuthorizationUrlForSSO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isGetAuthorizationUrlForSSO"')
      return GetAuthorizationUrlForSSO_possibleTypes.includes(obj.__typename)
    }
    


    const GettingStartedProgress_possibleTypes: string[] = ['GettingStartedProgress']
    export const isGettingStartedProgress = (obj?: { __typename?: any } | null): obj is GettingStartedProgress => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isGettingStartedProgress"')
      return GettingStartedProgress_possibleTypes.includes(obj.__typename)
    }
    


    const GettingStartedStepDefinition_possibleTypes: string[] = ['GettingStartedStepDefinition']
    export const isGettingStartedStepDefinition = (obj?: { __typename?: any } | null): obj is GettingStartedStepDefinition => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isGettingStartedStepDefinition"')
      return GettingStartedStepDefinition_possibleTypes.includes(obj.__typename)
    }
    


    const GettingStartedWorkflow_possibleTypes: string[] = ['GettingStartedWorkflow']
    export const isGettingStartedWorkflow = (obj?: { __typename?: any } | null): obj is GettingStartedWorkflow => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isGettingStartedWorkflow"')
      return GettingStartedWorkflow_possibleTypes.includes(obj.__typename)
    }
    


    const GettingStartedWorkflowPreview_possibleTypes: string[] = ['GettingStartedWorkflowPreview']
    export const isGettingStartedWorkflowPreview = (obj?: { __typename?: any } | null): obj is GettingStartedWorkflowPreview => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isGettingStartedWorkflowPreview"')
      return GettingStartedWorkflowPreview_possibleTypes.includes(obj.__typename)
    }
    


    const GettingStartedWorkflowPreviewAction_possibleTypes: string[] = ['GettingStartedWorkflowPreviewAction']
    export const isGettingStartedWorkflowPreviewAction = (obj?: { __typename?: any } | null): obj is GettingStartedWorkflowPreviewAction => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isGettingStartedWorkflowPreviewAction"')
      return GettingStartedWorkflowPreviewAction_possibleTypes.includes(obj.__typename)
    }
    


    const GettingStartedWorkflowPreviewTrigger_possibleTypes: string[] = ['GettingStartedWorkflowPreviewTrigger']
    export const isGettingStartedWorkflowPreviewTrigger = (obj?: { __typename?: any } | null): obj is GettingStartedWorkflowPreviewTrigger => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isGettingStartedWorkflowPreviewTrigger"')
      return GettingStartedWorkflowPreviewTrigger_possibleTypes.includes(obj.__typename)
    }
    


    const GridPosition_possibleTypes: string[] = ['GridPosition']
    export const isGridPosition = (obj?: { __typename?: any } | null): obj is GridPosition => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isGridPosition"')
      return GridPosition_possibleTypes.includes(obj.__typename)
    }
    


    const IframeConfiguration_possibleTypes: string[] = ['IframeConfiguration']
    export const isIframeConfiguration = (obj?: { __typename?: any } | null): obj is IframeConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isIframeConfiguration"')
      return IframeConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const IframeMediaPermission_possibleTypes: string[] = ['IframeMediaPermission']
    export const isIframeMediaPermission = (obj?: { __typename?: any } | null): obj is IframeMediaPermission => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isIframeMediaPermission"')
      return IframeMediaPermission_possibleTypes.includes(obj.__typename)
    }
    


    const ImapSmtpCaldavConnectionSuccess_possibleTypes: string[] = ['ImapSmtpCaldavConnectionSuccess']
    export const isImapSmtpCaldavConnectionSuccess = (obj?: { __typename?: any } | null): obj is ImapSmtpCaldavConnectionSuccess => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isImapSmtpCaldavConnectionSuccess"')
      return ImapSmtpCaldavConnectionSuccess_possibleTypes.includes(obj.__typename)
    }
    


    const ImapSmtpCaldavPublicConnectionParameters_possibleTypes: string[] = ['ImapSmtpCaldavPublicConnectionParameters']
    export const isImapSmtpCaldavPublicConnectionParameters = (obj?: { __typename?: any } | null): obj is ImapSmtpCaldavPublicConnectionParameters => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isImapSmtpCaldavPublicConnectionParameters"')
      return ImapSmtpCaldavPublicConnectionParameters_possibleTypes.includes(obj.__typename)
    }
    


    const ImapSmtpCaldavPublicConnectionParams_possibleTypes: string[] = ['ImapSmtpCaldavPublicConnectionParams']
    export const isImapSmtpCaldavPublicConnectionParams = (obj?: { __typename?: any } | null): obj is ImapSmtpCaldavPublicConnectionParams => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isImapSmtpCaldavPublicConnectionParams"')
      return ImapSmtpCaldavPublicConnectionParams_possibleTypes.includes(obj.__typename)
    }
    


    const Impersonate_possibleTypes: string[] = ['Impersonate']
    export const isImpersonate = (obj?: { __typename?: any } | null): obj is Impersonate => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isImpersonate"')
      return Impersonate_possibleTypes.includes(obj.__typename)
    }
    


    const InboxAttention_possibleTypes: string[] = ['InboxAttention']
    export const isInboxAttention = (obj?: { __typename?: any } | null): obj is InboxAttention => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isInboxAttention"')
      return InboxAttention_possibleTypes.includes(obj.__typename)
    }
    


    const InboxAttentionCount_possibleTypes: string[] = ['InboxAttentionCount']
    export const isInboxAttentionCount = (obj?: { __typename?: any } | null): obj is InboxAttentionCount => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isInboxAttentionCount"')
      return InboxAttentionCount_possibleTypes.includes(obj.__typename)
    }
    


    const InboxAttentionPreferences_possibleTypes: string[] = ['InboxAttentionPreferences']
    export const isInboxAttentionPreferences = (obj?: { __typename?: any } | null): obj is InboxAttentionPreferences => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isInboxAttentionPreferences"')
      return InboxAttentionPreferences_possibleTypes.includes(obj.__typename)
    }
    


    const InboxChannelAttention_possibleTypes: string[] = ['InboxChannelAttention']
    export const isInboxChannelAttention = (obj?: { __typename?: any } | null): obj is InboxChannelAttention => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isInboxChannelAttention"')
      return InboxChannelAttention_possibleTypes.includes(obj.__typename)
    }
    


    const InboxDirectMessageAttention_possibleTypes: string[] = ['InboxDirectMessageAttention']
    export const isInboxDirectMessageAttention = (obj?: { __typename?: any } | null): obj is InboxDirectMessageAttention => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isInboxDirectMessageAttention"')
      return InboxDirectMessageAttention_possibleTypes.includes(obj.__typename)
    }
    


    const InboxPreference_possibleTypes: string[] = ['InboxPreference']
    export const isInboxPreference = (obj?: { __typename?: any } | null): obj is InboxPreference => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isInboxPreference"')
      return InboxPreference_possibleTypes.includes(obj.__typename)
    }
    


    const InboxTriageCounts_possibleTypes: string[] = ['InboxTriageCounts']
    export const isInboxTriageCounts = (obj?: { __typename?: any } | null): obj is InboxTriageCounts => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isInboxTriageCounts"')
      return InboxTriageCounts_possibleTypes.includes(obj.__typename)
    }
    


    const Index_possibleTypes: string[] = ['Index']
    export const isIndex = (obj?: { __typename?: any } | null): obj is Index => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isIndex"')
      return Index_possibleTypes.includes(obj.__typename)
    }
    


    const IndexEdge_possibleTypes: string[] = ['IndexEdge']
    export const isIndexEdge = (obj?: { __typename?: any } | null): obj is IndexEdge => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isIndexEdge"')
      return IndexEdge_possibleTypes.includes(obj.__typename)
    }
    


    const IndexField_possibleTypes: string[] = ['IndexField']
    export const isIndexField = (obj?: { __typename?: any } | null): obj is IndexField => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isIndexField"')
      return IndexField_possibleTypes.includes(obj.__typename)
    }
    


    const IngestAppMessagesOutput_possibleTypes: string[] = ['IngestAppMessagesOutput']
    export const isIngestAppMessagesOutput = (obj?: { __typename?: any } | null): obj is IngestAppMessagesOutput => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isIngestAppMessagesOutput"')
      return IngestAppMessagesOutput_possibleTypes.includes(obj.__typename)
    }
    


    const IngestedAppMessage_possibleTypes: string[] = ['IngestedAppMessage']
    export const isIngestedAppMessage = (obj?: { __typename?: any } | null): obj is IngestedAppMessage => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isIngestedAppMessage"')
      return IngestedAppMessage_possibleTypes.includes(obj.__typename)
    }
    


    const InitiateTwoFactorAuthenticationProvisioning_possibleTypes: string[] = ['InitiateTwoFactorAuthenticationProvisioning']
    export const isInitiateTwoFactorAuthenticationProvisioning = (obj?: { __typename?: any } | null): obj is InitiateTwoFactorAuthenticationProvisioning => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isInitiateTwoFactorAuthenticationProvisioning"')
      return InitiateTwoFactorAuthenticationProvisioning_possibleTypes.includes(obj.__typename)
    }
    


    const InvalidatePassword_possibleTypes: string[] = ['InvalidatePassword']
    export const isInvalidatePassword = (obj?: { __typename?: any } | null): obj is InvalidatePassword => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isInvalidatePassword"')
      return InvalidatePassword_possibleTypes.includes(obj.__typename)
    }
    


    const InviteSuggestion_possibleTypes: string[] = ['InviteSuggestion']
    export const isInviteSuggestion = (obj?: { __typename?: any } | null): obj is InviteSuggestion => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isInviteSuggestion"')
      return InviteSuggestion_possibleTypes.includes(obj.__typename)
    }
    


    const JobStatus_possibleTypes: string[] = ['JobStatus']
    export const isJobStatus = (obj?: { __typename?: any } | null): obj is JobStatus => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isJobStatus"')
      return JobStatus_possibleTypes.includes(obj.__typename)
    }
    


    const LineChartConfiguration_possibleTypes: string[] = ['LineChartConfiguration']
    export const isLineChartConfiguration = (obj?: { __typename?: any } | null): obj is LineChartConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isLineChartConfiguration"')
      return LineChartConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const LineChartData_possibleTypes: string[] = ['LineChartData']
    export const isLineChartData = (obj?: { __typename?: any } | null): obj is LineChartData => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isLineChartData"')
      return LineChartData_possibleTypes.includes(obj.__typename)
    }
    


    const LineChartDataPoint_possibleTypes: string[] = ['LineChartDataPoint']
    export const isLineChartDataPoint = (obj?: { __typename?: any } | null): obj is LineChartDataPoint => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isLineChartDataPoint"')
      return LineChartDataPoint_possibleTypes.includes(obj.__typename)
    }
    


    const LineChartSeries_possibleTypes: string[] = ['LineChartSeries']
    export const isLineChartSeries = (obj?: { __typename?: any } | null): obj is LineChartSeries => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isLineChartSeries"')
      return LineChartSeries_possibleTypes.includes(obj.__typename)
    }
    


    const Location_possibleTypes: string[] = ['Location']
    export const isLocation = (obj?: { __typename?: any } | null): obj is Location => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isLocation"')
      return Location_possibleTypes.includes(obj.__typename)
    }
    


    const LogicFunction_possibleTypes: string[] = ['LogicFunction']
    export const isLogicFunction = (obj?: { __typename?: any } | null): obj is LogicFunction => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isLogicFunction"')
      return LogicFunction_possibleTypes.includes(obj.__typename)
    }
    


    const LogicFunctionExecutionResult_possibleTypes: string[] = ['LogicFunctionExecutionResult']
    export const isLogicFunctionExecutionResult = (obj?: { __typename?: any } | null): obj is LogicFunctionExecutionResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isLogicFunctionExecutionResult"')
      return LogicFunctionExecutionResult_possibleTypes.includes(obj.__typename)
    }
    


    const LogicFunctionLogs_possibleTypes: string[] = ['LogicFunctionLogs']
    export const isLogicFunctionLogs = (obj?: { __typename?: any } | null): obj is LogicFunctionLogs => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isLogicFunctionLogs"')
      return LogicFunctionLogs_possibleTypes.includes(obj.__typename)
    }
    


    const LoginToken_possibleTypes: string[] = ['LoginToken']
    export const isLoginToken = (obj?: { __typename?: any } | null): obj is LoginToken => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isLoginToken"')
      return LoginToken_possibleTypes.includes(obj.__typename)
    }
    


    const MarketplaceApp_possibleTypes: string[] = ['MarketplaceApp']
    export const isMarketplaceApp = (obj?: { __typename?: any } | null): obj is MarketplaceApp => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMarketplaceApp"')
      return MarketplaceApp_possibleTypes.includes(obj.__typename)
    }
    


    const MarketplaceAppDetail_possibleTypes: string[] = ['MarketplaceAppDetail']
    export const isMarketplaceAppDetail = (obj?: { __typename?: any } | null): obj is MarketplaceAppDetail => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMarketplaceAppDetail"')
      return MarketplaceAppDetail_possibleTypes.includes(obj.__typename)
    }
    


    const MarketplaceAppObject_possibleTypes: string[] = ['MarketplaceAppObject']
    export const isMarketplaceAppObject = (obj?: { __typename?: any } | null): obj is MarketplaceAppObject => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMarketplaceAppObject"')
      return MarketplaceAppObject_possibleTypes.includes(obj.__typename)
    }
    


    const MarketplaceAppRole_possibleTypes: string[] = ['MarketplaceAppRole']
    export const isMarketplaceAppRole = (obj?: { __typename?: any } | null): obj is MarketplaceAppRole => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMarketplaceAppRole"')
      return MarketplaceAppRole_possibleTypes.includes(obj.__typename)
    }
    


    const MarketplaceAppRoleApplicationPermission_possibleTypes: string[] = ['MarketplaceAppRoleApplicationPermission']
    export const isMarketplaceAppRoleApplicationPermission = (obj?: { __typename?: any } | null): obj is MarketplaceAppRoleApplicationPermission => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMarketplaceAppRoleApplicationPermission"')
      return MarketplaceAppRoleApplicationPermission_possibleTypes.includes(obj.__typename)
    }
    


    const MarketplaceAppRoleFieldPermission_possibleTypes: string[] = ['MarketplaceAppRoleFieldPermission']
    export const isMarketplaceAppRoleFieldPermission = (obj?: { __typename?: any } | null): obj is MarketplaceAppRoleFieldPermission => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMarketplaceAppRoleFieldPermission"')
      return MarketplaceAppRoleFieldPermission_possibleTypes.includes(obj.__typename)
    }
    


    const MarketplaceAppRoleObjectPermission_possibleTypes: string[] = ['MarketplaceAppRoleObjectPermission']
    export const isMarketplaceAppRoleObjectPermission = (obj?: { __typename?: any } | null): obj is MarketplaceAppRoleObjectPermission => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMarketplaceAppRoleObjectPermission"')
      return MarketplaceAppRoleObjectPermission_possibleTypes.includes(obj.__typename)
    }
    


    const McpServer_possibleTypes: string[] = ['McpServer']
    export const isMcpServer = (obj?: { __typename?: any } | null): obj is McpServer => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMcpServer"')
      return McpServer_possibleTypes.includes(obj.__typename)
    }
    


    const McpServerTool_possibleTypes: string[] = ['McpServerTool']
    export const isMcpServerTool = (obj?: { __typename?: any } | null): obj is McpServerTool => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMcpServerTool"')
      return McpServerTool_possibleTypes.includes(obj.__typename)
    }
    


    const MessageCampaignBodyConfiguration_possibleTypes: string[] = ['MessageCampaignBodyConfiguration']
    export const isMessageCampaignBodyConfiguration = (obj?: { __typename?: any } | null): obj is MessageCampaignBodyConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMessageCampaignBodyConfiguration"')
      return MessageCampaignBodyConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const MessageCampaignDetailsConfiguration_possibleTypes: string[] = ['MessageCampaignDetailsConfiguration']
    export const isMessageCampaignDetailsConfiguration = (obj?: { __typename?: any } | null): obj is MessageCampaignDetailsConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMessageCampaignDetailsConfiguration"')
      return MessageCampaignDetailsConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const MessageCampaignSendBlockerDTO_possibleTypes: string[] = ['MessageCampaignSendBlockerDTO']
    export const isMessageCampaignSendBlockerDTO = (obj?: { __typename?: any } | null): obj is MessageCampaignSendBlockerDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMessageCampaignSendBlockerDTO"')
      return MessageCampaignSendBlockerDTO_possibleTypes.includes(obj.__typename)
    }
    


    const MessageChannel_possibleTypes: string[] = ['MessageChannel']
    export const isMessageChannel = (obj?: { __typename?: any } | null): obj is MessageChannel => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMessageChannel"')
      return MessageChannel_possibleTypes.includes(obj.__typename)
    }
    


    const MessageFolder_possibleTypes: string[] = ['MessageFolder']
    export const isMessageFolder = (obj?: { __typename?: any } | null): obj is MessageFolder => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMessageFolder"')
      return MessageFolder_possibleTypes.includes(obj.__typename)
    }
    


    const MessageSuppression_possibleTypes: string[] = ['MessageSuppression']
    export const isMessageSuppression = (obj?: { __typename?: any } | null): obj is MessageSuppression => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMessageSuppression"')
      return MessageSuppression_possibleTypes.includes(obj.__typename)
    }
    


    const MessageSuppressionList_possibleTypes: string[] = ['MessageSuppressionList']
    export const isMessageSuppressionList = (obj?: { __typename?: any } | null): obj is MessageSuppressionList => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMessageSuppressionList"')
      return MessageSuppressionList_possibleTypes.includes(obj.__typename)
    }
    


    const MetadataEvent_possibleTypes: string[] = ['MetadataEvent']
    export const isMetadataEvent = (obj?: { __typename?: any } | null): obj is MetadataEvent => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMetadataEvent"')
      return MetadataEvent_possibleTypes.includes(obj.__typename)
    }
    


    const MetadataShareDTO_possibleTypes: string[] = ['MetadataShareDTO']
    export const isMetadataShareDTO = (obj?: { __typename?: any } | null): obj is MetadataShareDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMetadataShareDTO"')
      return MetadataShareDTO_possibleTypes.includes(obj.__typename)
    }
    


    const MetadataSharingDTO_possibleTypes: string[] = ['MetadataSharingDTO']
    export const isMetadataSharingDTO = (obj?: { __typename?: any } | null): obj is MetadataSharingDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMetadataSharingDTO"')
      return MetadataSharingDTO_possibleTypes.includes(obj.__typename)
    }
    


    const MetadataSharingRoleDTO_possibleTypes: string[] = ['MetadataSharingRoleDTO']
    export const isMetadataSharingRoleDTO = (obj?: { __typename?: any } | null): obj is MetadataSharingRoleDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMetadataSharingRoleDTO"')
      return MetadataSharingRoleDTO_possibleTypes.includes(obj.__typename)
    }
    


    const MetadataTranslation_possibleTypes: string[] = ['MetadataTranslation']
    export const isMetadataTranslation = (obj?: { __typename?: any } | null): obj is MetadataTranslation => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMetadataTranslation"')
      return MetadataTranslation_possibleTypes.includes(obj.__typename)
    }
    


    const MinimalMetadata_possibleTypes: string[] = ['MinimalMetadata']
    export const isMinimalMetadata = (obj?: { __typename?: any } | null): obj is MinimalMetadata => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMinimalMetadata"')
      return MinimalMetadata_possibleTypes.includes(obj.__typename)
    }
    


    const MinimalObjectMetadata_possibleTypes: string[] = ['MinimalObjectMetadata']
    export const isMinimalObjectMetadata = (obj?: { __typename?: any } | null): obj is MinimalObjectMetadata => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMinimalObjectMetadata"')
      return MinimalObjectMetadata_possibleTypes.includes(obj.__typename)
    }
    


    const MinimalView_possibleTypes: string[] = ['MinimalView']
    export const isMinimalView = (obj?: { __typename?: any } | null): obj is MinimalView => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMinimalView"')
      return MinimalView_possibleTypes.includes(obj.__typename)
    }
    


    const Mutation_possibleTypes: string[] = ['Mutation']
    export const isMutation = (obj?: { __typename?: any } | null): obj is Mutation => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isMutation"')
      return Mutation_possibleTypes.includes(obj.__typename)
    }
    


    const NativeModelCapabilities_possibleTypes: string[] = ['NativeModelCapabilities']
    export const isNativeModelCapabilities = (obj?: { __typename?: any } | null): obj is NativeModelCapabilities => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isNativeModelCapabilities"')
      return NativeModelCapabilities_possibleTypes.includes(obj.__typename)
    }
    


    const NavigationMenuItem_possibleTypes: string[] = ['NavigationMenuItem']
    export const isNavigationMenuItem = (obj?: { __typename?: any } | null): obj is NavigationMenuItem => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isNavigationMenuItem"')
      return NavigationMenuItem_possibleTypes.includes(obj.__typename)
    }
    


    const NotesConfiguration_possibleTypes: string[] = ['NotesConfiguration']
    export const isNotesConfiguration = (obj?: { __typename?: any } | null): obj is NotesConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isNotesConfiguration"')
      return NotesConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const OAuthClientInstallRequest_possibleTypes: string[] = ['OAuthClientInstallRequest']
    export const isOAuthClientInstallRequest = (obj?: { __typename?: any } | null): obj is OAuthClientInstallRequest => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isOAuthClientInstallRequest"')
      return OAuthClientInstallRequest_possibleTypes.includes(obj.__typename)
    }
    


    const Object_possibleTypes: string[] = ['Object']
    export const isObject = (obj?: { __typename?: any } | null): obj is Object => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isObject"')
      return Object_possibleTypes.includes(obj.__typename)
    }
    


    const ObjectConnection_possibleTypes: string[] = ['ObjectConnection']
    export const isObjectConnection = (obj?: { __typename?: any } | null): obj is ObjectConnection => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isObjectConnection"')
      return ObjectConnection_possibleTypes.includes(obj.__typename)
    }
    


    const ObjectEdge_possibleTypes: string[] = ['ObjectEdge']
    export const isObjectEdge = (obj?: { __typename?: any } | null): obj is ObjectEdge => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isObjectEdge"')
      return ObjectEdge_possibleTypes.includes(obj.__typename)
    }
    


    const ObjectFieldsConnection_possibleTypes: string[] = ['ObjectFieldsConnection']
    export const isObjectFieldsConnection = (obj?: { __typename?: any } | null): obj is ObjectFieldsConnection => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isObjectFieldsConnection"')
      return ObjectFieldsConnection_possibleTypes.includes(obj.__typename)
    }
    


    const ObjectIndexMetadatasConnection_possibleTypes: string[] = ['ObjectIndexMetadatasConnection']
    export const isObjectIndexMetadatasConnection = (obj?: { __typename?: any } | null): obj is ObjectIndexMetadatasConnection => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isObjectIndexMetadatasConnection"')
      return ObjectIndexMetadatasConnection_possibleTypes.includes(obj.__typename)
    }
    


    const ObjectMetadataCommandMenuItemPayload_possibleTypes: string[] = ['ObjectMetadataCommandMenuItemPayload']
    export const isObjectMetadataCommandMenuItemPayload = (obj?: { __typename?: any } | null): obj is ObjectMetadataCommandMenuItemPayload => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isObjectMetadataCommandMenuItemPayload"')
      return ObjectMetadataCommandMenuItemPayload_possibleTypes.includes(obj.__typename)
    }
    


    const ObjectPermission_possibleTypes: string[] = ['ObjectPermission']
    export const isObjectPermission = (obj?: { __typename?: any } | null): obj is ObjectPermission => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isObjectPermission"')
      return ObjectPermission_possibleTypes.includes(obj.__typename)
    }
    


    const ObjectRecordCount_possibleTypes: string[] = ['ObjectRecordCount']
    export const isObjectRecordCount = (obj?: { __typename?: any } | null): obj is ObjectRecordCount => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isObjectRecordCount"')
      return ObjectRecordCount_possibleTypes.includes(obj.__typename)
    }
    


    const ObjectRecordEvent_possibleTypes: string[] = ['ObjectRecordEvent']
    export const isObjectRecordEvent = (obj?: { __typename?: any } | null): obj is ObjectRecordEvent => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isObjectRecordEvent"')
      return ObjectRecordEvent_possibleTypes.includes(obj.__typename)
    }
    


    const ObjectRecordEventProperties_possibleTypes: string[] = ['ObjectRecordEventProperties']
    export const isObjectRecordEventProperties = (obj?: { __typename?: any } | null): obj is ObjectRecordEventProperties => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isObjectRecordEventProperties"')
      return ObjectRecordEventProperties_possibleTypes.includes(obj.__typename)
    }
    


    const ObjectRecordEventWithQueryIds_possibleTypes: string[] = ['ObjectRecordEventWithQueryIds']
    export const isObjectRecordEventWithQueryIds = (obj?: { __typename?: any } | null): obj is ObjectRecordEventWithQueryIds => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isObjectRecordEventWithQueryIds"')
      return ObjectRecordEventWithQueryIds_possibleTypes.includes(obj.__typename)
    }
    


    const ObjectRecordsPermissions_possibleTypes: string[] = ['ObjectRecordsPermissions']
    export const isObjectRecordsPermissions = (obj?: { __typename?: any } | null): obj is ObjectRecordsPermissions => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isObjectRecordsPermissions"')
      return ObjectRecordsPermissions_possibleTypes.includes(obj.__typename)
    }
    


    const OnboardingStepNavigation_possibleTypes: string[] = ['OnboardingStepNavigation']
    export const isOnboardingStepNavigation = (obj?: { __typename?: any } | null): obj is OnboardingStepNavigation => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isOnboardingStepNavigation"')
      return OnboardingStepNavigation_possibleTypes.includes(obj.__typename)
    }
    


    const OnboardingStepSuccess_possibleTypes: string[] = ['OnboardingStepSuccess']
    export const isOnboardingStepSuccess = (obj?: { __typename?: any } | null): obj is OnboardingStepSuccess => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isOnboardingStepSuccess"')
      return OnboardingStepSuccess_possibleTypes.includes(obj.__typename)
    }
    


    const PageInfo_possibleTypes: string[] = ['PageInfo']
    export const isPageInfo = (obj?: { __typename?: any } | null): obj is PageInfo => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPageInfo"')
      return PageInfo_possibleTypes.includes(obj.__typename)
    }
    


    const PageLayout_possibleTypes: string[] = ['PageLayout']
    export const isPageLayout = (obj?: { __typename?: any } | null): obj is PageLayout => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPageLayout"')
      return PageLayout_possibleTypes.includes(obj.__typename)
    }
    


    const PageLayoutFilter_possibleTypes: string[] = ['PageLayoutFilter']
    export const isPageLayoutFilter = (obj?: { __typename?: any } | null): obj is PageLayoutFilter => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPageLayoutFilter"')
      return PageLayoutFilter_possibleTypes.includes(obj.__typename)
    }
    


    const PageLayoutFilterBinding_possibleTypes: string[] = ['PageLayoutFilterBinding']
    export const isPageLayoutFilterBinding = (obj?: { __typename?: any } | null): obj is PageLayoutFilterBinding => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPageLayoutFilterBinding"')
      return PageLayoutFilterBinding_possibleTypes.includes(obj.__typename)
    }
    


    const PageLayoutFilterDefaultValue_possibleTypes: string[] = ['PageLayoutFilterDefaultValue']
    export const isPageLayoutFilterDefaultValue = (obj?: { __typename?: any } | null): obj is PageLayoutFilterDefaultValue => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPageLayoutFilterDefaultValue"')
      return PageLayoutFilterDefaultValue_possibleTypes.includes(obj.__typename)
    }
    


    const PageLayoutTab_possibleTypes: string[] = ['PageLayoutTab']
    export const isPageLayoutTab = (obj?: { __typename?: any } | null): obj is PageLayoutTab => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPageLayoutTab"')
      return PageLayoutTab_possibleTypes.includes(obj.__typename)
    }
    


    const PageLayoutWidget_possibleTypes: string[] = ['PageLayoutWidget']
    export const isPageLayoutWidget = (obj?: { __typename?: any } | null): obj is PageLayoutWidget => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPageLayoutWidget"')
      return PageLayoutWidget_possibleTypes.includes(obj.__typename)
    }
    


    const PageLayoutWidgetCanvasPosition_possibleTypes: string[] = ['PageLayoutWidgetCanvasPosition']
    export const isPageLayoutWidgetCanvasPosition = (obj?: { __typename?: any } | null): obj is PageLayoutWidgetCanvasPosition => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPageLayoutWidgetCanvasPosition"')
      return PageLayoutWidgetCanvasPosition_possibleTypes.includes(obj.__typename)
    }
    


    const PageLayoutWidgetGridPosition_possibleTypes: string[] = ['PageLayoutWidgetGridPosition']
    export const isPageLayoutWidgetGridPosition = (obj?: { __typename?: any } | null): obj is PageLayoutWidgetGridPosition => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPageLayoutWidgetGridPosition"')
      return PageLayoutWidgetGridPosition_possibleTypes.includes(obj.__typename)
    }
    


    const PageLayoutWidgetPosition_possibleTypes: string[] = ['PageLayoutWidgetCanvasPosition','PageLayoutWidgetGridPosition','PageLayoutWidgetVerticalListPosition']
    export const isPageLayoutWidgetPosition = (obj?: { __typename?: any } | null): obj is PageLayoutWidgetPosition => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPageLayoutWidgetPosition"')
      return PageLayoutWidgetPosition_possibleTypes.includes(obj.__typename)
    }
    


    const PageLayoutWidgetVerticalListPosition_possibleTypes: string[] = ['PageLayoutWidgetVerticalListPosition']
    export const isPageLayoutWidgetVerticalListPosition = (obj?: { __typename?: any } | null): obj is PageLayoutWidgetVerticalListPosition => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPageLayoutWidgetVerticalListPosition"')
      return PageLayoutWidgetVerticalListPosition_possibleTypes.includes(obj.__typename)
    }
    


    const PathCommandMenuItemPayload_possibleTypes: string[] = ['PathCommandMenuItemPayload']
    export const isPathCommandMenuItemPayload = (obj?: { __typename?: any } | null): obj is PathCommandMenuItemPayload => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPathCommandMenuItemPayload"')
      return PathCommandMenuItemPayload_possibleTypes.includes(obj.__typename)
    }
    


    const PermissionFlag_possibleTypes: string[] = ['PermissionFlag']
    export const isPermissionFlag = (obj?: { __typename?: any } | null): obj is PermissionFlag => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPermissionFlag"')
      return PermissionFlag_possibleTypes.includes(obj.__typename)
    }
    


    const PieChartConfiguration_possibleTypes: string[] = ['PieChartConfiguration']
    export const isPieChartConfiguration = (obj?: { __typename?: any } | null): obj is PieChartConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPieChartConfiguration"')
      return PieChartConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const PieChartData_possibleTypes: string[] = ['PieChartData']
    export const isPieChartData = (obj?: { __typename?: any } | null): obj is PieChartData => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPieChartData"')
      return PieChartData_possibleTypes.includes(obj.__typename)
    }
    


    const PieChartDataItem_possibleTypes: string[] = ['PieChartDataItem']
    export const isPieChartDataItem = (obj?: { __typename?: any } | null): obj is PieChartDataItem => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPieChartDataItem"')
      return PieChartDataItem_possibleTypes.includes(obj.__typename)
    }
    


    const PlaceDetailsResult_possibleTypes: string[] = ['PlaceDetailsResult']
    export const isPlaceDetailsResult = (obj?: { __typename?: any } | null): obj is PlaceDetailsResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPlaceDetailsResult"')
      return PlaceDetailsResult_possibleTypes.includes(obj.__typename)
    }
    


    const PreviewMessageCampaignSendOutputDTO_possibleTypes: string[] = ['PreviewMessageCampaignSendOutputDTO']
    export const isPreviewMessageCampaignSendOutputDTO = (obj?: { __typename?: any } | null): obj is PreviewMessageCampaignSendOutputDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPreviewMessageCampaignSendOutputDTO"')
      return PreviewMessageCampaignSendOutputDTO_possibleTypes.includes(obj.__typename)
    }
    


    const PublicApplicationRegistration_possibleTypes: string[] = ['PublicApplicationRegistration']
    export const isPublicApplicationRegistration = (obj?: { __typename?: any } | null): obj is PublicApplicationRegistration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPublicApplicationRegistration"')
      return PublicApplicationRegistration_possibleTypes.includes(obj.__typename)
    }
    


    const PublicCalendarChannel_possibleTypes: string[] = ['PublicCalendarChannel']
    export const isPublicCalendarChannel = (obj?: { __typename?: any } | null): obj is PublicCalendarChannel => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPublicCalendarChannel"')
      return PublicCalendarChannel_possibleTypes.includes(obj.__typename)
    }
    


    const PublicConnectionParametersOutput_possibleTypes: string[] = ['PublicConnectionParametersOutput']
    export const isPublicConnectionParametersOutput = (obj?: { __typename?: any } | null): obj is PublicConnectionParametersOutput => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPublicConnectionParametersOutput"')
      return PublicConnectionParametersOutput_possibleTypes.includes(obj.__typename)
    }
    


    const PublicDomain_possibleTypes: string[] = ['PublicDomain']
    export const isPublicDomain = (obj?: { __typename?: any } | null): obj is PublicDomain => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPublicDomain"')
      return PublicDomain_possibleTypes.includes(obj.__typename)
    }
    


    const PublicFeatureFlag_possibleTypes: string[] = ['PublicFeatureFlag']
    export const isPublicFeatureFlag = (obj?: { __typename?: any } | null): obj is PublicFeatureFlag => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPublicFeatureFlag"')
      return PublicFeatureFlag_possibleTypes.includes(obj.__typename)
    }
    


    const PublicFeatureFlagMetadata_possibleTypes: string[] = ['PublicFeatureFlagMetadata']
    export const isPublicFeatureFlagMetadata = (obj?: { __typename?: any } | null): obj is PublicFeatureFlagMetadata => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPublicFeatureFlagMetadata"')
      return PublicFeatureFlagMetadata_possibleTypes.includes(obj.__typename)
    }
    


    const PublicImapSmtpCaldavConnectionParameters_possibleTypes: string[] = ['PublicImapSmtpCaldavConnectionParameters']
    export const isPublicImapSmtpCaldavConnectionParameters = (obj?: { __typename?: any } | null): obj is PublicImapSmtpCaldavConnectionParameters => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPublicImapSmtpCaldavConnectionParameters"')
      return PublicImapSmtpCaldavConnectionParameters_possibleTypes.includes(obj.__typename)
    }
    


    const PublicWorkspaceData_possibleTypes: string[] = ['PublicWorkspaceData']
    export const isPublicWorkspaceData = (obj?: { __typename?: any } | null): obj is PublicWorkspaceData => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPublicWorkspaceData"')
      return PublicWorkspaceData_possibleTypes.includes(obj.__typename)
    }
    


    const PublicWorkspaceDataSummary_possibleTypes: string[] = ['PublicWorkspaceDataSummary']
    export const isPublicWorkspaceDataSummary = (obj?: { __typename?: any } | null): obj is PublicWorkspaceDataSummary => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isPublicWorkspaceDataSummary"')
      return PublicWorkspaceDataSummary_possibleTypes.includes(obj.__typename)
    }
    


    const Query_possibleTypes: string[] = ['Query']
    export const isQuery = (obj?: { __typename?: any } | null): obj is Query => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isQuery"')
      return Query_possibleTypes.includes(obj.__typename)
    }
    


    const RatioAggregateConfig_possibleTypes: string[] = ['RatioAggregateConfig']
    export const isRatioAggregateConfig = (obj?: { __typename?: any } | null): obj is RatioAggregateConfig => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRatioAggregateConfig"')
      return RatioAggregateConfig_possibleTypes.includes(obj.__typename)
    }
    


    const RecordExport_possibleTypes: string[] = ['RecordExport']
    export const isRecordExport = (obj?: { __typename?: any } | null): obj is RecordExport => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRecordExport"')
      return RecordExport_possibleTypes.includes(obj.__typename)
    }
    


    const RecordIdentifier_possibleTypes: string[] = ['RecordIdentifier']
    export const isRecordIdentifier = (obj?: { __typename?: any } | null): obj is RecordIdentifier => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRecordIdentifier"')
      return RecordIdentifier_possibleTypes.includes(obj.__typename)
    }
    


    const RecordPermissionsDTO_possibleTypes: string[] = ['RecordPermissionsDTO']
    export const isRecordPermissionsDTO = (obj?: { __typename?: any } | null): obj is RecordPermissionsDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRecordPermissionsDTO"')
      return RecordPermissionsDTO_possibleTypes.includes(obj.__typename)
    }
    


    const RecordPermissionsResult_possibleTypes: string[] = ['RecordPermissionsResult']
    export const isRecordPermissionsResult = (obj?: { __typename?: any } | null): obj is RecordPermissionsResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRecordPermissionsResult"')
      return RecordPermissionsResult_possibleTypes.includes(obj.__typename)
    }
    


    const RecordSharingDTO_possibleTypes: string[] = ['RecordSharingDTO']
    export const isRecordSharingDTO = (obj?: { __typename?: any } | null): obj is RecordSharingDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRecordSharingDTO"')
      return RecordSharingDTO_possibleTypes.includes(obj.__typename)
    }
    


    const RecordSharingGrantDTO_possibleTypes: string[] = ['RecordSharingGrantDTO']
    export const isRecordSharingGrantDTO = (obj?: { __typename?: any } | null): obj is RecordSharingGrantDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRecordSharingGrantDTO"')
      return RecordSharingGrantDTO_possibleTypes.includes(obj.__typename)
    }
    


    const RecordSharingRoleDTO_possibleTypes: string[] = ['RecordSharingRoleDTO']
    export const isRecordSharingRoleDTO = (obj?: { __typename?: any } | null): obj is RecordSharingRoleDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRecordSharingRoleDTO"')
      return RecordSharingRoleDTO_possibleTypes.includes(obj.__typename)
    }
    


    const RecordTableConfiguration_possibleTypes: string[] = ['RecordTableConfiguration']
    export const isRecordTableConfiguration = (obj?: { __typename?: any } | null): obj is RecordTableConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRecordTableConfiguration"')
      return RecordTableConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const RelatedRecordPath_possibleTypes: string[] = ['RelatedRecordPath']
    export const isRelatedRecordPath = (obj?: { __typename?: any } | null): obj is RelatedRecordPath => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRelatedRecordPath"')
      return RelatedRecordPath_possibleTypes.includes(obj.__typename)
    }
    


    const Relation_possibleTypes: string[] = ['Relation']
    export const isRelation = (obj?: { __typename?: any } | null): obj is Relation => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRelation"')
      return Relation_possibleTypes.includes(obj.__typename)
    }
    


    const ResendEmailVerificationToken_possibleTypes: string[] = ['ResendEmailVerificationToken']
    export const isResendEmailVerificationToken = (obj?: { __typename?: any } | null): obj is ResendEmailVerificationToken => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isResendEmailVerificationToken"')
      return ResendEmailVerificationToken_possibleTypes.includes(obj.__typename)
    }
    


    const RichTextBody_possibleTypes: string[] = ['RichTextBody']
    export const isRichTextBody = (obj?: { __typename?: any } | null): obj is RichTextBody => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRichTextBody"')
      return RichTextBody_possibleTypes.includes(obj.__typename)
    }
    


    const Role_possibleTypes: string[] = ['Role']
    export const isRole = (obj?: { __typename?: any } | null): obj is Role => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRole"')
      return Role_possibleTypes.includes(obj.__typename)
    }
    


    const RoleApplication_possibleTypes: string[] = ['RoleApplication']
    export const isRoleApplication = (obj?: { __typename?: any } | null): obj is RoleApplication => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRoleApplication"')
      return RoleApplication_possibleTypes.includes(obj.__typename)
    }
    


    const RolePermissionFlag_possibleTypes: string[] = ['RolePermissionFlag']
    export const isRolePermissionFlag = (obj?: { __typename?: any } | null): obj is RolePermissionFlag => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRolePermissionFlag"')
      return RolePermissionFlag_possibleTypes.includes(obj.__typename)
    }
    


    const RolesBypassingChannelVisibility_possibleTypes: string[] = ['RolesBypassingChannelVisibility']
    export const isRolesBypassingChannelVisibility = (obj?: { __typename?: any } | null): obj is RolesBypassingChannelVisibility => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRolesBypassingChannelVisibility"')
      return RolesBypassingChannelVisibility_possibleTypes.includes(obj.__typename)
    }
    


    const RotateClientSecret_possibleTypes: string[] = ['RotateClientSecret']
    export const isRotateClientSecret = (obj?: { __typename?: any } | null): obj is RotateClientSecret => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRotateClientSecret"')
      return RotateClientSecret_possibleTypes.includes(obj.__typename)
    }
    


    const RowLevelPermissionPredicate_possibleTypes: string[] = ['RowLevelPermissionPredicate']
    export const isRowLevelPermissionPredicate = (obj?: { __typename?: any } | null): obj is RowLevelPermissionPredicate => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRowLevelPermissionPredicate"')
      return RowLevelPermissionPredicate_possibleTypes.includes(obj.__typename)
    }
    


    const RowLevelPermissionPredicateGroup_possibleTypes: string[] = ['RowLevelPermissionPredicateGroup']
    export const isRowLevelPermissionPredicateGroup = (obj?: { __typename?: any } | null): obj is RowLevelPermissionPredicateGroup => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRowLevelPermissionPredicateGroup"')
      return RowLevelPermissionPredicateGroup_possibleTypes.includes(obj.__typename)
    }
    


    const RowLevelPermissionRule_possibleTypes: string[] = ['RowLevelPermissionRule']
    export const isRowLevelPermissionRule = (obj?: { __typename?: any } | null): obj is RowLevelPermissionRule => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRowLevelPermissionRule"')
      return RowLevelPermissionRule_possibleTypes.includes(obj.__typename)
    }
    


    const RowLevelRecordsPermissions_possibleTypes: string[] = ['RowLevelRecordsPermissions']
    export const isRowLevelRecordsPermissions = (obj?: { __typename?: any } | null): obj is RowLevelRecordsPermissions => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRowLevelRecordsPermissions"')
      return RowLevelRecordsPermissions_possibleTypes.includes(obj.__typename)
    }
    


    const RunAgentResult_possibleTypes: string[] = ['RunAgentResult']
    export const isRunAgentResult = (obj?: { __typename?: any } | null): obj is RunAgentResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isRunAgentResult"')
      return RunAgentResult_possibleTypes.includes(obj.__typename)
    }
    


    const SSOConnection_possibleTypes: string[] = ['SSOConnection']
    export const isSSOConnection = (obj?: { __typename?: any } | null): obj is SSOConnection => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSSOConnection"')
      return SSOConnection_possibleTypes.includes(obj.__typename)
    }
    


    const SSOIdentityProvider_possibleTypes: string[] = ['SSOIdentityProvider']
    export const isSSOIdentityProvider = (obj?: { __typename?: any } | null): obj is SSOIdentityProvider => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSSOIdentityProvider"')
      return SSOIdentityProvider_possibleTypes.includes(obj.__typename)
    }
    


    const SdkClientChecksums_possibleTypes: string[] = ['SdkClientChecksums']
    export const isSdkClientChecksums = (obj?: { __typename?: any } | null): obj is SdkClientChecksums => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSdkClientChecksums"')
      return SdkClientChecksums_possibleTypes.includes(obj.__typename)
    }
    


    const SearchField_possibleTypes: string[] = ['SearchField']
    export const isSearchField = (obj?: { __typename?: any } | null): obj is SearchField => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSearchField"')
      return SearchField_possibleTypes.includes(obj.__typename)
    }
    


    const SendAppChannelMessageOutput_possibleTypes: string[] = ['SendAppChannelMessageOutput']
    export const isSendAppChannelMessageOutput = (obj?: { __typename?: any } | null): obj is SendAppChannelMessageOutput => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSendAppChannelMessageOutput"')
      return SendAppChannelMessageOutput_possibleTypes.includes(obj.__typename)
    }
    


    const SendChatMessageResult_possibleTypes: string[] = ['SendChatMessageResult']
    export const isSendChatMessageResult = (obj?: { __typename?: any } | null): obj is SendChatMessageResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSendChatMessageResult"')
      return SendChatMessageResult_possibleTypes.includes(obj.__typename)
    }
    


    const SendEmailOutput_possibleTypes: string[] = ['SendEmailOutput']
    export const isSendEmailOutput = (obj?: { __typename?: any } | null): obj is SendEmailOutput => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSendEmailOutput"')
      return SendEmailOutput_possibleTypes.includes(obj.__typename)
    }
    


    const SendEmailViaDomainOutput_possibleTypes: string[] = ['SendEmailViaDomainOutput']
    export const isSendEmailViaDomainOutput = (obj?: { __typename?: any } | null): obj is SendEmailViaDomainOutput => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSendEmailViaDomainOutput"')
      return SendEmailViaDomainOutput_possibleTypes.includes(obj.__typename)
    }
    


    const SendInboxMessageResult_possibleTypes: string[] = ['SendInboxMessageResult']
    export const isSendInboxMessageResult = (obj?: { __typename?: any } | null): obj is SendInboxMessageResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSendInboxMessageResult"')
      return SendInboxMessageResult_possibleTypes.includes(obj.__typename)
    }
    


    const SendInvitations_possibleTypes: string[] = ['SendInvitations']
    export const isSendInvitations = (obj?: { __typename?: any } | null): obj is SendInvitations => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSendInvitations"')
      return SendInvitations_possibleTypes.includes(obj.__typename)
    }
    


    const SendMessageCampaignOutputDTO_possibleTypes: string[] = ['SendMessageCampaignOutputDTO']
    export const isSendMessageCampaignOutputDTO = (obj?: { __typename?: any } | null): obj is SendMessageCampaignOutputDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSendMessageCampaignOutputDTO"')
      return SendMessageCampaignOutputDTO_possibleTypes.includes(obj.__typename)
    }
    


    const Sentry_possibleTypes: string[] = ['Sentry']
    export const isSentry = (obj?: { __typename?: any } | null): obj is Sentry => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSentry"')
      return Sentry_possibleTypes.includes(obj.__typename)
    }
    


    const SettingsFormAiResult_possibleTypes: string[] = ['SettingsFormAiResult']
    export const isSettingsFormAiResult = (obj?: { __typename?: any } | null): obj is SettingsFormAiResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSettingsFormAiResult"')
      return SettingsFormAiResult_possibleTypes.includes(obj.__typename)
    }
    


    const SettingsMenuItem_possibleTypes: string[] = ['SettingsMenuItem']
    export const isSettingsMenuItem = (obj?: { __typename?: any } | null): obj is SettingsMenuItem => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSettingsMenuItem"')
      return SettingsMenuItem_possibleTypes.includes(obj.__typename)
    }
    


    const SetupSso_possibleTypes: string[] = ['SetupSso']
    export const isSetupSso = (obj?: { __typename?: any } | null): obj is SetupSso => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSetupSso"')
      return SetupSso_possibleTypes.includes(obj.__typename)
    }
    


    const SharedItemDTO_possibleTypes: string[] = ['SharedItemDTO']
    export const isSharedItemDTO = (obj?: { __typename?: any } | null): obj is SharedItemDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSharedItemDTO"')
      return SharedItemDTO_possibleTypes.includes(obj.__typename)
    }
    


    const SignUp_possibleTypes: string[] = ['SignUp']
    export const isSignUp = (obj?: { __typename?: any } | null): obj is SignUp => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSignUp"')
      return SignUp_possibleTypes.includes(obj.__typename)
    }
    


    const Skill_possibleTypes: string[] = ['Skill']
    export const isSkill = (obj?: { __typename?: any } | null): obj is Skill => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSkill"')
      return Skill_possibleTypes.includes(obj.__typename)
    }
    


    const StandaloneRichTextConfiguration_possibleTypes: string[] = ['StandaloneRichTextConfiguration']
    export const isStandaloneRichTextConfiguration = (obj?: { __typename?: any } | null): obj is StandaloneRichTextConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isStandaloneRichTextConfiguration"')
      return StandaloneRichTextConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const StartWorkspaceSetupChatResult_possibleTypes: string[] = ['StartWorkspaceSetupChatResult']
    export const isStartWorkspaceSetupChatResult = (obj?: { __typename?: any } | null): obj is StartWorkspaceSetupChatResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isStartWorkspaceSetupChatResult"')
      return StartWorkspaceSetupChatResult_possibleTypes.includes(obj.__typename)
    }
    


    const StopImpersonation_possibleTypes: string[] = ['StopImpersonation']
    export const isStopImpersonation = (obj?: { __typename?: any } | null): obj is StopImpersonation => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isStopImpersonation"')
      return StopImpersonation_possibleTypes.includes(obj.__typename)
    }
    


    const SubdomainAvailabilityDTO_possibleTypes: string[] = ['SubdomainAvailabilityDTO']
    export const isSubdomainAvailabilityDTO = (obj?: { __typename?: any } | null): obj is SubdomainAvailabilityDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSubdomainAvailabilityDTO"')
      return SubdomainAvailabilityDTO_possibleTypes.includes(obj.__typename)
    }
    


    const Subscription_possibleTypes: string[] = ['Subscription']
    export const isSubscription = (obj?: { __typename?: any } | null): obj is Subscription => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSubscription"')
      return Subscription_possibleTypes.includes(obj.__typename)
    }
    


    const Support_possibleTypes: string[] = ['Support']
    export const isSupport = (obj?: { __typename?: any } | null): obj is Support => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isSupport"')
      return Support_possibleTypes.includes(obj.__typename)
    }
    


    const TasksConfiguration_possibleTypes: string[] = ['TasksConfiguration']
    export const isTasksConfiguration = (obj?: { __typename?: any } | null): obj is TasksConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTasksConfiguration"')
      return TasksConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const TimelineActivityType_possibleTypes: string[] = ['TimelineActivityType']
    export const isTimelineActivityType = (obj?: { __typename?: any } | null): obj is TimelineActivityType => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTimelineActivityType"')
      return TimelineActivityType_possibleTypes.includes(obj.__typename)
    }
    


    const TimelineActivityTypeEmit_possibleTypes: string[] = ['TimelineActivityTypeEmit']
    export const isTimelineActivityTypeEmit = (obj?: { __typename?: any } | null): obj is TimelineActivityTypeEmit => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTimelineActivityTypeEmit"')
      return TimelineActivityTypeEmit_possibleTypes.includes(obj.__typename)
    }
    


    const TimelineActivityTypeEmitThrough_possibleTypes: string[] = ['TimelineActivityTypeEmitThrough']
    export const isTimelineActivityTypeEmitThrough = (obj?: { __typename?: any } | null): obj is TimelineActivityTypeEmitThrough => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTimelineActivityTypeEmitThrough"')
      return TimelineActivityTypeEmitThrough_possibleTypes.includes(obj.__typename)
    }
    


    const TimelineConfiguration_possibleTypes: string[] = ['TimelineConfiguration']
    export const isTimelineConfiguration = (obj?: { __typename?: any } | null): obj is TimelineConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTimelineConfiguration"')
      return TimelineConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const ToolIndexEntry_possibleTypes: string[] = ['ToolIndexEntry']
    export const isToolIndexEntry = (obj?: { __typename?: any } | null): obj is ToolIndexEntry => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isToolIndexEntry"')
      return ToolIndexEntry_possibleTypes.includes(obj.__typename)
    }
    


    const TransientToken_possibleTypes: string[] = ['TransientToken']
    export const isTransientToken = (obj?: { __typename?: any } | null): obj is TransientToken => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTransientToken"')
      return TransientToken_possibleTypes.includes(obj.__typename)
    }
    


    const Trigger_possibleTypes: string[] = ['Trigger']
    export const isTrigger = (obj?: { __typename?: any } | null): obj is Trigger => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTrigger"')
      return Trigger_possibleTypes.includes(obj.__typename)
    }
    


    const TriggerAddPeopleToMessageListJobResult_possibleTypes: string[] = ['TriggerAddPeopleToMessageListJobResult']
    export const isTriggerAddPeopleToMessageListJobResult = (obj?: { __typename?: any } | null): obj is TriggerAddPeopleToMessageListJobResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTriggerAddPeopleToMessageListJobResult"')
      return TriggerAddPeopleToMessageListJobResult_possibleTypes.includes(obj.__typename)
    }
    


    const TriggerAppEventSettings_possibleTypes: string[] = ['TriggerAppEventSettings']
    export const isTriggerAppEventSettings = (obj?: { __typename?: any } | null): obj is TriggerAppEventSettings => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTriggerAppEventSettings"')
      return TriggerAppEventSettings_possibleTypes.includes(obj.__typename)
    }
    


    const TriggerCronSettings_possibleTypes: string[] = ['TriggerCronSettings']
    export const isTriggerCronSettings = (obj?: { __typename?: any } | null): obj is TriggerCronSettings => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTriggerCronSettings"')
      return TriggerCronSettings_possibleTypes.includes(obj.__typename)
    }
    


    const TriggerDatabaseEventSettings_possibleTypes: string[] = ['TriggerDatabaseEventSettings']
    export const isTriggerDatabaseEventSettings = (obj?: { __typename?: any } | null): obj is TriggerDatabaseEventSettings => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTriggerDatabaseEventSettings"')
      return TriggerDatabaseEventSettings_possibleTypes.includes(obj.__typename)
    }
    


    const TriggerInstallApplicationJobResult_possibleTypes: string[] = ['TriggerInstallApplicationJobResult']
    export const isTriggerInstallApplicationJobResult = (obj?: { __typename?: any } | null): obj is TriggerInstallApplicationJobResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTriggerInstallApplicationJobResult"')
      return TriggerInstallApplicationJobResult_possibleTypes.includes(obj.__typename)
    }
    


    const TriggerInstallApplicationResult_possibleTypes: string[] = ['TriggerInstallApplicationResult']
    export const isTriggerInstallApplicationResult = (obj?: { __typename?: any } | null): obj is TriggerInstallApplicationResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTriggerInstallApplicationResult"')
      return TriggerInstallApplicationResult_possibleTypes.includes(obj.__typename)
    }
    


    const TriggerRouteSettings_possibleTypes: string[] = ['TriggerRouteSettings']
    export const isTriggerRouteSettings = (obj?: { __typename?: any } | null): obj is TriggerRouteSettings => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTriggerRouteSettings"')
      return TriggerRouteSettings_possibleTypes.includes(obj.__typename)
    }
    


    const TriggerSettings_possibleTypes: string[] = ['TriggerAppEventSettings','TriggerCronSettings','TriggerDatabaseEventSettings','TriggerRouteSettings']
    export const isTriggerSettings = (obj?: { __typename?: any } | null): obj is TriggerSettings => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTriggerSettings"')
      return TriggerSettings_possibleTypes.includes(obj.__typename)
    }
    


    const TriggerUninstallApplicationJobResult_possibleTypes: string[] = ['TriggerUninstallApplicationJobResult']
    export const isTriggerUninstallApplicationJobResult = (obj?: { __typename?: any } | null): obj is TriggerUninstallApplicationJobResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTriggerUninstallApplicationJobResult"')
      return TriggerUninstallApplicationJobResult_possibleTypes.includes(obj.__typename)
    }
    


    const TriggerUninstallApplicationResult_possibleTypes: string[] = ['TriggerUninstallApplicationResult']
    export const isTriggerUninstallApplicationResult = (obj?: { __typename?: any } | null): obj is TriggerUninstallApplicationResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTriggerUninstallApplicationResult"')
      return TriggerUninstallApplicationResult_possibleTypes.includes(obj.__typename)
    }
    


    const TriggerUpgradeApplicationResult_possibleTypes: string[] = ['TriggerUpgradeApplicationResult']
    export const isTriggerUpgradeApplicationResult = (obj?: { __typename?: any } | null): obj is TriggerUpgradeApplicationResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTriggerUpgradeApplicationResult"')
      return TriggerUpgradeApplicationResult_possibleTypes.includes(obj.__typename)
    }
    


    const TwoFactorAuthenticationBackupCodeStatus_possibleTypes: string[] = ['TwoFactorAuthenticationBackupCodeStatus']
    export const isTwoFactorAuthenticationBackupCodeStatus = (obj?: { __typename?: any } | null): obj is TwoFactorAuthenticationBackupCodeStatus => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTwoFactorAuthenticationBackupCodeStatus"')
      return TwoFactorAuthenticationBackupCodeStatus_possibleTypes.includes(obj.__typename)
    }
    


    const TwoFactorAuthenticationBackupCodes_possibleTypes: string[] = ['TwoFactorAuthenticationBackupCodes']
    export const isTwoFactorAuthenticationBackupCodes = (obj?: { __typename?: any } | null): obj is TwoFactorAuthenticationBackupCodes => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTwoFactorAuthenticationBackupCodes"')
      return TwoFactorAuthenticationBackupCodes_possibleTypes.includes(obj.__typename)
    }
    


    const TwoFactorAuthenticationMethodSummary_possibleTypes: string[] = ['TwoFactorAuthenticationMethodSummary']
    export const isTwoFactorAuthenticationMethodSummary = (obj?: { __typename?: any } | null): obj is TwoFactorAuthenticationMethodSummary => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTwoFactorAuthenticationMethodSummary"')
      return TwoFactorAuthenticationMethodSummary_possibleTypes.includes(obj.__typename)
    }
    


    const TwoFactorAuthenticationRecoveryCode_possibleTypes: string[] = ['TwoFactorAuthenticationRecoveryCode']
    export const isTwoFactorAuthenticationRecoveryCode = (obj?: { __typename?: any } | null): obj is TwoFactorAuthenticationRecoveryCode => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTwoFactorAuthenticationRecoveryCode"')
      return TwoFactorAuthenticationRecoveryCode_possibleTypes.includes(obj.__typename)
    }
    


    const TwoFactorAuthenticationRecoveryCodeRedemption_possibleTypes: string[] = ['TwoFactorAuthenticationRecoveryCodeRedemption']
    export const isTwoFactorAuthenticationRecoveryCodeRedemption = (obj?: { __typename?: any } | null): obj is TwoFactorAuthenticationRecoveryCodeRedemption => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTwoFactorAuthenticationRecoveryCodeRedemption"')
      return TwoFactorAuthenticationRecoveryCodeRedemption_possibleTypes.includes(obj.__typename)
    }
    


    const TwoFactorAuthenticationRecoveryStatus_possibleTypes: string[] = ['TwoFactorAuthenticationRecoveryStatus']
    export const isTwoFactorAuthenticationRecoveryStatus = (obj?: { __typename?: any } | null): obj is TwoFactorAuthenticationRecoveryStatus => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isTwoFactorAuthenticationRecoveryStatus"')
      return TwoFactorAuthenticationRecoveryStatus_possibleTypes.includes(obj.__typename)
    }
    


    const UnsubscribeTopic_possibleTypes: string[] = ['UnsubscribeTopic']
    export const isUnsubscribeTopic = (obj?: { __typename?: any } | null): obj is UnsubscribeTopic => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUnsubscribeTopic"')
      return UnsubscribeTopic_possibleTypes.includes(obj.__typename)
    }
    


    const UpsertRowLevelPermissionRulesResult_possibleTypes: string[] = ['UpsertRowLevelPermissionRulesResult']
    export const isUpsertRowLevelPermissionRulesResult = (obj?: { __typename?: any } | null): obj is UpsertRowLevelPermissionRulesResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUpsertRowLevelPermissionRulesResult"')
      return UpsertRowLevelPermissionRulesResult_possibleTypes.includes(obj.__typename)
    }
    


    const UsageAnalytics_possibleTypes: string[] = ['UsageAnalytics']
    export const isUsageAnalytics = (obj?: { __typename?: any } | null): obj is UsageAnalytics => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUsageAnalytics"')
      return UsageAnalytics_possibleTypes.includes(obj.__typename)
    }
    


    const UsageBreakdownItem_possibleTypes: string[] = ['UsageBreakdownItem']
    export const isUsageBreakdownItem = (obj?: { __typename?: any } | null): obj is UsageBreakdownItem => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUsageBreakdownItem"')
      return UsageBreakdownItem_possibleTypes.includes(obj.__typename)
    }
    


    const UsageLimit_possibleTypes: string[] = ['UsageLimit']
    export const isUsageLimit = (obj?: { __typename?: any } | null): obj is UsageLimit => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUsageLimit"')
      return UsageLimit_possibleTypes.includes(obj.__typename)
    }
    


    const UsageLimitOperationDefinition_possibleTypes: string[] = ['UsageLimitOperationDefinition']
    export const isUsageLimitOperationDefinition = (obj?: { __typename?: any } | null): obj is UsageLimitOperationDefinition => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUsageLimitOperationDefinition"')
      return UsageLimitOperationDefinition_possibleTypes.includes(obj.__typename)
    }
    


    const UsageQuotaDefinition_possibleTypes: string[] = ['UsageQuotaDefinition']
    export const isUsageQuotaDefinition = (obj?: { __typename?: any } | null): obj is UsageQuotaDefinition => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUsageQuotaDefinition"')
      return UsageQuotaDefinition_possibleTypes.includes(obj.__typename)
    }
    


    const UsageQuotaDefinitions_possibleTypes: string[] = ['UsageQuotaDefinitions']
    export const isUsageQuotaDefinitions = (obj?: { __typename?: any } | null): obj is UsageQuotaDefinitions => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUsageQuotaDefinitions"')
      return UsageQuotaDefinitions_possibleTypes.includes(obj.__typename)
    }
    


    const UsageQuotaOperatorOnlyScope_possibleTypes: string[] = ['UsageQuotaOperatorOnlyScope']
    export const isUsageQuotaOperatorOnlyScope = (obj?: { __typename?: any } | null): obj is UsageQuotaOperatorOnlyScope => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUsageQuotaOperatorOnlyScope"')
      return UsageQuotaOperatorOnlyScope_possibleTypes.includes(obj.__typename)
    }
    


    const UsageQuotaScopeConsumption_possibleTypes: string[] = ['UsageQuotaScopeConsumption']
    export const isUsageQuotaScopeConsumption = (obj?: { __typename?: any } | null): obj is UsageQuotaScopeConsumption => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUsageQuotaScopeConsumption"')
      return UsageQuotaScopeConsumption_possibleTypes.includes(obj.__typename)
    }
    


    const UsageQuotaWithConsumption_possibleTypes: string[] = ['UsageQuotaWithConsumption']
    export const isUsageQuotaWithConsumption = (obj?: { __typename?: any } | null): obj is UsageQuotaWithConsumption => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUsageQuotaWithConsumption"')
      return UsageQuotaWithConsumption_possibleTypes.includes(obj.__typename)
    }
    


    const UsageTimeSeries_possibleTypes: string[] = ['UsageTimeSeries']
    export const isUsageTimeSeries = (obj?: { __typename?: any } | null): obj is UsageTimeSeries => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUsageTimeSeries"')
      return UsageTimeSeries_possibleTypes.includes(obj.__typename)
    }
    


    const UsageUserDaily_possibleTypes: string[] = ['UsageUserDaily']
    export const isUsageUserDaily = (obj?: { __typename?: any } | null): obj is UsageUserDaily => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUsageUserDaily"')
      return UsageUserDaily_possibleTypes.includes(obj.__typename)
    }
    


    const User_possibleTypes: string[] = ['User']
    export const isUser = (obj?: { __typename?: any } | null): obj is User => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUser"')
      return User_possibleTypes.includes(obj.__typename)
    }
    


    const UserApplicationVariableValue_possibleTypes: string[] = ['UserApplicationVariableValue']
    export const isUserApplicationVariableValue = (obj?: { __typename?: any } | null): obj is UserApplicationVariableValue => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUserApplicationVariableValue"')
      return UserApplicationVariableValue_possibleTypes.includes(obj.__typename)
    }
    


    const UserSession_possibleTypes: string[] = ['UserSession']
    export const isUserSession = (obj?: { __typename?: any } | null): obj is UserSession => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUserSession"')
      return UserSession_possibleTypes.includes(obj.__typename)
    }
    


    const UserWorkspace_possibleTypes: string[] = ['UserWorkspace']
    export const isUserWorkspace = (obj?: { __typename?: any } | null): obj is UserWorkspace => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isUserWorkspace"')
      return UserWorkspace_possibleTypes.includes(obj.__typename)
    }
    


    const ValidatePasswordResetToken_possibleTypes: string[] = ['ValidatePasswordResetToken']
    export const isValidatePasswordResetToken = (obj?: { __typename?: any } | null): obj is ValidatePasswordResetToken => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isValidatePasswordResetToken"')
      return ValidatePasswordResetToken_possibleTypes.includes(obj.__typename)
    }
    


    const ValidationRule_possibleTypes: string[] = ['ValidationRule']
    export const isValidationRule = (obj?: { __typename?: any } | null): obj is ValidationRule => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isValidationRule"')
      return ValidationRule_possibleTypes.includes(obj.__typename)
    }
    


    const VerificationRecord_possibleTypes: string[] = ['VerificationRecord']
    export const isVerificationRecord = (obj?: { __typename?: any } | null): obj is VerificationRecord => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isVerificationRecord"')
      return VerificationRecord_possibleTypes.includes(obj.__typename)
    }
    


    const VerifyEmailAndGetLoginToken_possibleTypes: string[] = ['VerifyEmailAndGetLoginToken']
    export const isVerifyEmailAndGetLoginToken = (obj?: { __typename?: any } | null): obj is VerifyEmailAndGetLoginToken => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isVerifyEmailAndGetLoginToken"')
      return VerifyEmailAndGetLoginToken_possibleTypes.includes(obj.__typename)
    }
    


    const VerifyTwoFactorAuthenticationMethod_possibleTypes: string[] = ['VerifyTwoFactorAuthenticationMethod']
    export const isVerifyTwoFactorAuthenticationMethod = (obj?: { __typename?: any } | null): obj is VerifyTwoFactorAuthenticationMethod => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isVerifyTwoFactorAuthenticationMethod"')
      return VerifyTwoFactorAuthenticationMethod_possibleTypes.includes(obj.__typename)
    }
    


    const VersionDistributionEntry_possibleTypes: string[] = ['VersionDistributionEntry']
    export const isVersionDistributionEntry = (obj?: { __typename?: any } | null): obj is VersionDistributionEntry => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isVersionDistributionEntry"')
      return VersionDistributionEntry_possibleTypes.includes(obj.__typename)
    }
    


    const View_possibleTypes: string[] = ['View']
    export const isView = (obj?: { __typename?: any } | null): obj is View => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isView"')
      return View_possibleTypes.includes(obj.__typename)
    }
    


    const ViewCallerPermissions_possibleTypes: string[] = ['ViewCallerPermissions']
    export const isViewCallerPermissions = (obj?: { __typename?: any } | null): obj is ViewCallerPermissions => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isViewCallerPermissions"')
      return ViewCallerPermissions_possibleTypes.includes(obj.__typename)
    }
    


    const ViewConfiguration_possibleTypes: string[] = ['ViewConfiguration']
    export const isViewConfiguration = (obj?: { __typename?: any } | null): obj is ViewConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isViewConfiguration"')
      return ViewConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const ViewField_possibleTypes: string[] = ['ViewField']
    export const isViewField = (obj?: { __typename?: any } | null): obj is ViewField => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isViewField"')
      return ViewField_possibleTypes.includes(obj.__typename)
    }
    


    const ViewFieldGroup_possibleTypes: string[] = ['ViewFieldGroup']
    export const isViewFieldGroup = (obj?: { __typename?: any } | null): obj is ViewFieldGroup => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isViewFieldGroup"')
      return ViewFieldGroup_possibleTypes.includes(obj.__typename)
    }
    


    const ViewFieldRelationScope_possibleTypes: string[] = ['ViewFieldRelationScope']
    export const isViewFieldRelationScope = (obj?: { __typename?: any } | null): obj is ViewFieldRelationScope => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isViewFieldRelationScope"')
      return ViewFieldRelationScope_possibleTypes.includes(obj.__typename)
    }
    


    const ViewFieldRelationScopeFilter_possibleTypes: string[] = ['ViewFieldRelationScopeFilter']
    export const isViewFieldRelationScopeFilter = (obj?: { __typename?: any } | null): obj is ViewFieldRelationScopeFilter => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isViewFieldRelationScopeFilter"')
      return ViewFieldRelationScopeFilter_possibleTypes.includes(obj.__typename)
    }
    


    const ViewFieldRelationScopeFilterGroup_possibleTypes: string[] = ['ViewFieldRelationScopeFilterGroup']
    export const isViewFieldRelationScopeFilterGroup = (obj?: { __typename?: any } | null): obj is ViewFieldRelationScopeFilterGroup => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isViewFieldRelationScopeFilterGroup"')
      return ViewFieldRelationScopeFilterGroup_possibleTypes.includes(obj.__typename)
    }
    


    const ViewFieldRelationScopeSort_possibleTypes: string[] = ['ViewFieldRelationScopeSort']
    export const isViewFieldRelationScopeSort = (obj?: { __typename?: any } | null): obj is ViewFieldRelationScopeSort => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isViewFieldRelationScopeSort"')
      return ViewFieldRelationScopeSort_possibleTypes.includes(obj.__typename)
    }
    


    const ViewFilter_possibleTypes: string[] = ['ViewFilter']
    export const isViewFilter = (obj?: { __typename?: any } | null): obj is ViewFilter => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isViewFilter"')
      return ViewFilter_possibleTypes.includes(obj.__typename)
    }
    


    const ViewFilterGroup_possibleTypes: string[] = ['ViewFilterGroup']
    export const isViewFilterGroup = (obj?: { __typename?: any } | null): obj is ViewFilterGroup => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isViewFilterGroup"')
      return ViewFilterGroup_possibleTypes.includes(obj.__typename)
    }
    


    const ViewGroup_possibleTypes: string[] = ['ViewGroup']
    export const isViewGroup = (obj?: { __typename?: any } | null): obj is ViewGroup => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isViewGroup"')
      return ViewGroup_possibleTypes.includes(obj.__typename)
    }
    


    const ViewSort_possibleTypes: string[] = ['ViewSort']
    export const isViewSort = (obj?: { __typename?: any } | null): obj is ViewSort => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isViewSort"')
      return ViewSort_possibleTypes.includes(obj.__typename)
    }
    


    const Webhook_possibleTypes: string[] = ['Webhook']
    export const isWebhook = (obj?: { __typename?: any } | null): obj is Webhook => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWebhook"')
      return Webhook_possibleTypes.includes(obj.__typename)
    }
    


    const WidgetConfiguration_possibleTypes: string[] = ['AggregateChartConfiguration','BarChartConfiguration','CalendarConfiguration','CallRecordingSummaryConfiguration','CallRecordingTranscriptConfiguration','ChatConfiguration','ChatThreadsConfiguration','EmailThreadConfiguration','EmailsConfiguration','FieldConfiguration','FieldRichTextConfiguration','FieldsConfiguration','FilesConfiguration','FormFieldConfiguration','FrontComponentConfiguration','IframeConfiguration','LineChartConfiguration','MessageCampaignBodyConfiguration','MessageCampaignDetailsConfiguration','NotesConfiguration','PieChartConfiguration','RecordTableConfiguration','StandaloneRichTextConfiguration','TasksConfiguration','TimelineConfiguration','ViewConfiguration','WorkflowConfiguration','WorkflowRunConfiguration','WorkflowVersionConfiguration']
    export const isWidgetConfiguration = (obj?: { __typename?: any } | null): obj is WidgetConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWidgetConfiguration"')
      return WidgetConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const WorkflowConfiguration_possibleTypes: string[] = ['WorkflowConfiguration']
    export const isWorkflowConfiguration = (obj?: { __typename?: any } | null): obj is WorkflowConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkflowConfiguration"')
      return WorkflowConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const WorkflowRunConfiguration_possibleTypes: string[] = ['WorkflowRunConfiguration']
    export const isWorkflowRunConfiguration = (obj?: { __typename?: any } | null): obj is WorkflowRunConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkflowRunConfiguration"')
      return WorkflowRunConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const WorkflowVersionConfiguration_possibleTypes: string[] = ['WorkflowVersionConfiguration']
    export const isWorkflowVersionConfiguration = (obj?: { __typename?: any } | null): obj is WorkflowVersionConfiguration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkflowVersionConfiguration"')
      return WorkflowVersionConfiguration_possibleTypes.includes(obj.__typename)
    }
    


    const Workspace_possibleTypes: string[] = ['Workspace']
    export const isWorkspace = (obj?: { __typename?: any } | null): obj is Workspace => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkspace"')
      return Workspace_possibleTypes.includes(obj.__typename)
    }
    


    const WorkspaceAiStats_possibleTypes: string[] = ['WorkspaceAiStats']
    export const isWorkspaceAiStats = (obj?: { __typename?: any } | null): obj is WorkspaceAiStats => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkspaceAiStats"')
      return WorkspaceAiStats_possibleTypes.includes(obj.__typename)
    }
    


    const WorkspaceCompanyEnrichmentResult_possibleTypes: string[] = ['WorkspaceCompanyEnrichmentResult']
    export const isWorkspaceCompanyEnrichmentResult = (obj?: { __typename?: any } | null): obj is WorkspaceCompanyEnrichmentResult => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkspaceCompanyEnrichmentResult"')
      return WorkspaceCompanyEnrichmentResult_possibleTypes.includes(obj.__typename)
    }
    


    const WorkspaceCreationDefaultsDTO_possibleTypes: string[] = ['WorkspaceCreationDefaultsDTO']
    export const isWorkspaceCreationDefaultsDTO = (obj?: { __typename?: any } | null): obj is WorkspaceCreationDefaultsDTO => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkspaceCreationDefaultsDTO"')
      return WorkspaceCreationDefaultsDTO_possibleTypes.includes(obj.__typename)
    }
    


    const WorkspaceFromInviteHash_possibleTypes: string[] = ['WorkspaceFromInviteHash']
    export const isWorkspaceFromInviteHash = (obj?: { __typename?: any } | null): obj is WorkspaceFromInviteHash => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkspaceFromInviteHash"')
      return WorkspaceFromInviteHash_possibleTypes.includes(obj.__typename)
    }
    


    const WorkspaceInvitation_possibleTypes: string[] = ['WorkspaceInvitation']
    export const isWorkspaceInvitation = (obj?: { __typename?: any } | null): obj is WorkspaceInvitation => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkspaceInvitation"')
      return WorkspaceInvitation_possibleTypes.includes(obj.__typename)
    }
    


    const WorkspaceInviteHashValid_possibleTypes: string[] = ['WorkspaceInviteHashValid']
    export const isWorkspaceInviteHashValid = (obj?: { __typename?: any } | null): obj is WorkspaceInviteHashValid => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkspaceInviteHashValid"')
      return WorkspaceInviteHashValid_possibleTypes.includes(obj.__typename)
    }
    


    const WorkspaceMember_possibleTypes: string[] = ['WorkspaceMember']
    export const isWorkspaceMember = (obj?: { __typename?: any } | null): obj is WorkspaceMember => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkspaceMember"')
      return WorkspaceMember_possibleTypes.includes(obj.__typename)
    }
    


    const WorkspaceMemberApplicationVariables_possibleTypes: string[] = ['WorkspaceMemberApplicationVariables']
    export const isWorkspaceMemberApplicationVariables = (obj?: { __typename?: any } | null): obj is WorkspaceMemberApplicationVariables => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkspaceMemberApplicationVariables"')
      return WorkspaceMemberApplicationVariables_possibleTypes.includes(obj.__typename)
    }
    


    const WorkspaceMigration_possibleTypes: string[] = ['WorkspaceMigration']
    export const isWorkspaceMigration = (obj?: { __typename?: any } | null): obj is WorkspaceMigration => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkspaceMigration"')
      return WorkspaceMigration_possibleTypes.includes(obj.__typename)
    }
    


    const WorkspaceNameAndId_possibleTypes: string[] = ['WorkspaceNameAndId']
    export const isWorkspaceNameAndId = (obj?: { __typename?: any } | null): obj is WorkspaceNameAndId => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkspaceNameAndId"')
      return WorkspaceNameAndId_possibleTypes.includes(obj.__typename)
    }
    


    const WorkspaceUrls_possibleTypes: string[] = ['WorkspaceUrls']
    export const isWorkspaceUrls = (obj?: { __typename?: any } | null): obj is WorkspaceUrls => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkspaceUrls"')
      return WorkspaceUrls_possibleTypes.includes(obj.__typename)
    }
    


    const WorkspaceUrlsAndId_possibleTypes: string[] = ['WorkspaceUrlsAndId']
    export const isWorkspaceUrlsAndId = (obj?: { __typename?: any } | null): obj is WorkspaceUrlsAndId => {
      if (!obj?.__typename) throw new Error('__typename is missing in "isWorkspaceUrlsAndId"')
      return WorkspaceUrlsAndId_possibleTypes.includes(obj.__typename)
    }
    

export const enumAgentChatChannelAssignmentFilter = {
   ANY: 'ANY' as const,
   ASSIGNED: 'ASSIGNED' as const,
   ASSIGNED_TO_ME: 'ASSIGNED_TO_ME' as const,
   UNASSIGNED: 'UNASSIGNED' as const
}

export const enumAgentChatChannelThreadFilter = {
   ANY: 'ANY' as const,
   MENTIONED: 'MENTIONED' as const,
   NEEDS_INPUT: 'NEEDS_INPUT' as const
}

export const enumAgentChatChannelThreadStatus = {
   DONE: 'DONE' as const,
   OPEN: 'OPEN' as const,
   SNOOZED: 'SNOOZED' as const
}

export const enumAgentChatInboxAction = {
   ARCHIVE: 'ARCHIVE' as const,
   MOVE_TO_INBOX: 'MOVE_TO_INBOX' as const,
   READ: 'READ' as const,
   SNOOZE: 'SNOOZE' as const,
   SUBSCRIBE: 'SUBSCRIBE' as const,
   UNREAD: 'UNREAD' as const,
   UNSUBSCRIBE: 'UNSUBSCRIBE' as const
}

export const enumAgentTurnStatus = {
   CANCELLED: 'CANCELLED' as const,
   COMPLETED: 'COMPLETED' as const,
   FAILED: 'FAILED' as const,
   RUNNING: 'RUNNING' as const,
   WAITING_FOR_INPUT: 'WAITING_FOR_INPUT' as const
}

export const enumAggregateOperations = {
   AVG: 'AVG' as const,
   COUNT: 'COUNT' as const,
   COUNT_EMPTY: 'COUNT_EMPTY' as const,
   COUNT_FALSE: 'COUNT_FALSE' as const,
   COUNT_NOT_EMPTY: 'COUNT_NOT_EMPTY' as const,
   COUNT_TRUE: 'COUNT_TRUE' as const,
   COUNT_UNIQUE_VALUES: 'COUNT_UNIQUE_VALUES' as const,
   MAX: 'MAX' as const,
   MIN: 'MIN' as const,
   PERCENTAGE_EMPTY: 'PERCENTAGE_EMPTY' as const,
   PERCENTAGE_NOT_EMPTY: 'PERCENTAGE_NOT_EMPTY' as const,
   SUM: 'SUM' as const
}

export const enumAiChatAssistantMode = {
   AUTOMATIC: 'AUTOMATIC' as const,
   MENTION_ONLY: 'MENTION_ONLY' as const,
   NEVER: 'NEVER' as const
}

export const enumAiModelTier = {
   balanced: 'balanced' as const,
   extraFast: 'extraFast' as const,
   extraSmart: 'extraSmart' as const,
   fast: 'fast' as const,
   smart: 'smart' as const
}

export const enumAllMetadataName = {
   agent: 'agent' as const,
   agentChatChannel: 'agentChatChannel' as const,
   agentChatChannelRole: 'agentChatChannelRole' as const,
   applicationVariable: 'applicationVariable' as const,
   commandMenuItem: 'commandMenuItem' as const,
   connectionProvider: 'connectionProvider' as const,
   eventMetadata: 'eventMetadata' as const,
   fieldMetadata: 'fieldMetadata' as const,
   fieldMetadataOption: 'fieldMetadataOption' as const,
   fieldPermission: 'fieldPermission' as const,
   frontComponent: 'frontComponent' as const,
   index: 'index' as const,
   logicFunction: 'logicFunction' as const,
   mcpServer: 'mcpServer' as const,
   messagingProvider: 'messagingProvider' as const,
   navigationMenuItem: 'navigationMenuItem' as const,
   objectMetadata: 'objectMetadata' as const,
   objectPermission: 'objectPermission' as const,
   pageLayout: 'pageLayout' as const,
   pageLayoutFilter: 'pageLayoutFilter' as const,
   pageLayoutFilterBinding: 'pageLayoutFilterBinding' as const,
   pageLayoutTab: 'pageLayoutTab' as const,
   pageLayoutWidget: 'pageLayoutWidget' as const,
   permissionFlag: 'permissionFlag' as const,
   relatedRecordPath: 'relatedRecordPath' as const,
   role: 'role' as const,
   roleApplication: 'roleApplication' as const,
   rolePermissionFlag: 'rolePermissionFlag' as const,
   roleTarget: 'roleTarget' as const,
   rowLevelPermissionPredicate: 'rowLevelPermissionPredicate' as const,
   rowLevelPermissionPredicateGroup: 'rowLevelPermissionPredicateGroup' as const,
   rowLevelPermissionRule: 'rowLevelPermissionRule' as const,
   searchFieldMetadata: 'searchFieldMetadata' as const,
   settingsMenuItem: 'settingsMenuItem' as const,
   skill: 'skill' as const,
   timelineActivityType: 'timelineActivityType' as const,
   trigger: 'trigger' as const,
   validationRule: 'validationRule' as const,
   view: 'view' as const,
   viewField: 'viewField' as const,
   viewFieldGroup: 'viewFieldGroup' as const,
   viewFilter: 'viewFilter' as const,
   viewFilterGroup: 'viewFilterGroup' as const,
   viewGroup: 'viewGroup' as const,
   viewSort: 'viewSort' as const,
   webhook: 'webhook' as const,
   workflow: 'workflow' as const,
   workflowVersion: 'workflowVersion' as const
}

export const enumAnalyticsType = {
   PAGEVIEW: 'PAGEVIEW' as const,
   TRACK: 'TRACK' as const
}

export const enumAppKeyValueScope = {
   SERVER: 'SERVER' as const,
   WORKSPACE: 'WORKSPACE' as const
}

export const enumApplicationBillingOperationAmountStatus = {
   DECLARED: 'DECLARED' as const,
   PENDING: 'PENDING' as const,
   RETIRED: 'RETIRED' as const
}

export const enumApplicationBillingPriceCurrency = {
   USD: 'USD' as const
}

export const enumApplicationBillingPricePeriod = {
   MONTHLY: 'MONTHLY' as const
}

export const enumApplicationBillingPriceType = {
   RECURRING: 'RECURRING' as const
}

export const enumApplicationBillingPriceUnit = {
   CONNECTED_ACCOUNT: 'CONNECTED_ACCOUNT' as const,
   WORKSPACE_MEMBER: 'WORKSPACE_MEMBER' as const
}

export const enumApplicationExportCoverageStatus = {
   ENGINE_DERIVED: 'ENGINE_DERIVED' as const,
   EXCLUDED: 'EXCLUDED' as const,
   EXPORTED: 'EXPORTED' as const,
   FOREIGN_OWNED: 'FOREIGN_OWNED' as const,
   UNSUPPORTED: 'UNSUPPORTED' as const
}

export const enumApplicationHealthStatus = {
   ERROR: 'ERROR' as const,
   INFO: 'INFO' as const,
   NEUTRAL: 'NEUTRAL' as const,
   OK: 'OK' as const,
   SUCCESS: 'SUCCESS' as const,
   UNKNOWN: 'UNKNOWN' as const,
   WARNING: 'WARNING' as const
}

export const enumApplicationRegistrationSourceType = {
   BUNDLED: 'BUNDLED' as const,
   LOCAL: 'LOCAL' as const,
   NPM: 'NPM' as const,
   OAUTH_ONLY: 'OAUTH_ONLY' as const,
   TARBALL: 'TARBALL' as const
}

export const enumApplicationVariableScope = {
   USER: 'USER' as const,
   WORKSPACE: 'WORKSPACE' as const
}

export const enumAxisNameDisplay = {
   BOTH: 'BOTH' as const,
   NONE: 'NONE' as const,
   X: 'X' as const,
   Y: 'Y' as const
}

export const enumBarChartGroupMode = {
   GROUPED: 'GROUPED' as const,
   STACKED: 'STACKED' as const
}

export const enumBarChartLayout = {
   HORIZONTAL: 'HORIZONTAL' as const,
   VERTICAL: 'VERTICAL' as const
}

export const enumBillingCreditOneTimeTopUpStatus = {
   PAID: 'PAID' as const,
   PROCESSING: 'PROCESSING' as const,
   REQUIRES_ACTION: 'REQUIRES_ACTION' as const
}

export const enumBillingEntitlementKey = {
   AUDIT_LOGS: 'AUDIT_LOGS' as const,
   CUSTOM_DOMAIN: 'CUSTOM_DOMAIN' as const,
   CUSTOM_INDEXES: 'CUSTOM_INDEXES' as const,
   CUSTOM_ROLES: 'CUSTOM_ROLES' as const,
   RECORD_SHARING: 'RECORD_SHARING' as const,
   RLS: 'RLS' as const,
   SSO: 'SSO' as const,
   USAGE_LIMIT: 'USAGE_LIMIT' as const,
   VALIDATION_RULES: 'VALIDATION_RULES' as const
}

export const enumBillingPlanKey = {
   ENTERPRISE: 'ENTERPRISE' as const,
   ENTERPRISE_V2: 'ENTERPRISE_V2' as const,
   ORGANIZATION_V2: 'ORGANIZATION_V2' as const,
   ORGANIZATION_V3: 'ORGANIZATION_V3' as const,
   PRO: 'PRO' as const,
   PRO_V2: 'PRO_V2' as const
}

export const enumBillingProductKey = {
   APPLICATION: 'APPLICATION' as const,
   BASE_PRODUCT: 'BASE_PRODUCT' as const,
   FULL_SEAT: 'FULL_SEAT' as const,
   RESOURCE_CREDIT: 'RESOURCE_CREDIT' as const
}

export const enumBillingSubscriptionCollectionMethod = {
   CHARGE_AUTOMATICALLY: 'CHARGE_AUTOMATICALLY' as const,
   SEND_INVOICE: 'SEND_INVOICE' as const
}

export const enumCalendarChannelContactAutoCreationPolicy = {
   AS_ORGANIZER: 'AS_ORGANIZER' as const,
   AS_PARTICIPANT: 'AS_PARTICIPANT' as const,
   AS_PARTICIPANT_AND_ORGANIZER: 'AS_PARTICIPANT_AND_ORGANIZER' as const,
   NONE: 'NONE' as const
}

export const enumCalendarChannelSyncStage = {
   CALENDAR_EVENTS_IMPORT_ONGOING: 'CALENDAR_EVENTS_IMPORT_ONGOING' as const,
   CALENDAR_EVENTS_IMPORT_PENDING: 'CALENDAR_EVENTS_IMPORT_PENDING' as const,
   CALENDAR_EVENTS_IMPORT_SCHEDULED: 'CALENDAR_EVENTS_IMPORT_SCHEDULED' as const,
   CALENDAR_EVENT_LIST_FETCH_ONGOING: 'CALENDAR_EVENT_LIST_FETCH_ONGOING' as const,
   CALENDAR_EVENT_LIST_FETCH_PENDING: 'CALENDAR_EVENT_LIST_FETCH_PENDING' as const,
   CALENDAR_EVENT_LIST_FETCH_SCHEDULED: 'CALENDAR_EVENT_LIST_FETCH_SCHEDULED' as const,
   FAILED: 'FAILED' as const,
   PENDING_CONFIGURATION: 'PENDING_CONFIGURATION' as const
}

export const enumCalendarChannelSyncStatus = {
   ACTIVE: 'ACTIVE' as const,
   FAILED_INSUFFICIENT_PERMISSIONS: 'FAILED_INSUFFICIENT_PERMISSIONS' as const,
   FAILED_UNKNOWN: 'FAILED_UNKNOWN' as const,
   NOT_SYNCED: 'NOT_SYNCED' as const,
   ONGOING: 'ONGOING' as const
}

export const enumCalendarChannelVisibility = {
   METADATA: 'METADATA' as const,
   NONE: 'NONE' as const,
   SHARE_EVERYTHING: 'SHARE_EVERYTHING' as const
}

export const enumCalendarEventRecurrenceFrequency = {
   DAILY: 'DAILY' as const,
   MONTHLY: 'MONTHLY' as const,
   WEEKLY: 'WEEKLY' as const,
   YEARLY: 'YEARLY' as const
}

export const enumCalendarEventRecurrenceWeekday = {
   FRIDAY: 'FRIDAY' as const,
   MONDAY: 'MONDAY' as const,
   SATURDAY: 'SATURDAY' as const,
   SUNDAY: 'SUNDAY' as const,
   THURSDAY: 'THURSDAY' as const,
   TUESDAY: 'TUESDAY' as const,
   WEDNESDAY: 'WEDNESDAY' as const
}

export const enumCaptchaDriverType = {
   GOOGLE_RECAPTCHA: 'GOOGLE_RECAPTCHA' as const,
   TURNSTILE: 'TURNSTILE' as const
}

export const enumChartNumberFormat = {
   FULL: 'FULL' as const,
   SHORT: 'SHORT' as const
}

export const enumCommandMenuItemAvailabilityType = {
   FALLBACK: 'FALLBACK' as const,
   GLOBAL: 'GLOBAL' as const,
   GLOBAL_OBJECT_CONTEXT: 'GLOBAL_OBJECT_CONTEXT' as const,
   RECORD_SELECTION: 'RECORD_SELECTION' as const
}

export const enumConnectedAccountScope = {
   USER: 'USER' as const,
   WORKSPACE: 'WORKSPACE' as const
}

export const enumConnectionProviderScope = {
   USER: 'USER' as const,
   WORKSPACE: 'WORKSPACE' as const
}

export const enumDatabaseEventAction = {
   CREATED: 'CREATED' as const,
   DELETED: 'DELETED' as const,
   DESTROYED: 'DESTROYED' as const,
   RESTORED: 'RESTORED' as const,
   UPDATED: 'UPDATED' as const,
   UPSERTED: 'UPSERTED' as const
}

export const enumEmailConnectionSecurity = {
   NONE: 'NONE' as const,
   SSL_TLS: 'SSL_TLS' as const,
   STARTTLS: 'STARTTLS' as const
}

export const enumEmailingDomainStatus = {
   FAILED: 'FAILED' as const,
   PENDING: 'PENDING' as const,
   TEMPORARY_FAILURE: 'TEMPORARY_FAILURE' as const,
   VERIFIED: 'VERIFIED' as const
}

export const enumEmailingDomainTenantStatus = {
   ACTIVE: 'ACTIVE' as const,
   PAUSED: 'PAUSED' as const,
   SANDBOX: 'SANDBOX' as const
}

export const enumEngineComponentKey = {
   ACTIVATE_WORKFLOW: 'ACTIVATE_WORKFLOW' as const,
   ADD_NODE_WORKFLOW: 'ADD_NODE_WORKFLOW' as const,
   ADD_TO_FAVORITES: 'ADD_TO_FAVORITES' as const,
   ADD_TO_MESSAGE_LIST: 'ADD_TO_MESSAGE_LIST' as const,
   ADD_VIEW_TO_MESSAGE_LIST: 'ADD_VIEW_TO_MESSAGE_LIST' as const,
   ASK_AI: 'ASK_AI' as const,
   ASSIGN_AI_CHAT: 'ASSIGN_AI_CHAT' as const,
   CANCEL_DASHBOARD_LAYOUT: 'CANCEL_DASHBOARD_LAYOUT' as const,
   CANCEL_MESSAGE_CAMPAIGN: 'CANCEL_MESSAGE_CAMPAIGN' as const,
   CHANGE_RECORD_AVATAR: 'CHANGE_RECORD_AVATAR' as const,
   COMPOSE_CAMPAIGN: 'COMPOSE_CAMPAIGN' as const,
   COMPOSE_EMAIL: 'COMPOSE_EMAIL' as const,
   CREATE_NEW_RECORD: 'CREATE_NEW_RECORD' as const,
   CREATE_NEW_VIEW: 'CREATE_NEW_VIEW' as const,
   DEACTIVATE_WORKFLOW: 'DEACTIVATE_WORKFLOW' as const,
   DELETE_MULTIPLE_RECORDS: 'DELETE_MULTIPLE_RECORDS' as const,
   DELETE_RECORDS: 'DELETE_RECORDS' as const,
   DELETE_SINGLE_RECORD: 'DELETE_SINGLE_RECORD' as const,
   DESTROY_MULTIPLE_RECORDS: 'DESTROY_MULTIPLE_RECORDS' as const,
   DESTROY_RECORDS: 'DESTROY_RECORDS' as const,
   DESTROY_SINGLE_RECORD: 'DESTROY_SINGLE_RECORD' as const,
   DISCARD_DRAFT_WORKFLOW: 'DISCARD_DRAFT_WORKFLOW' as const,
   DUPLICATE_DASHBOARD: 'DUPLICATE_DASHBOARD' as const,
   DUPLICATE_MESSAGE_CAMPAIGN: 'DUPLICATE_MESSAGE_CAMPAIGN' as const,
   DUPLICATE_MESSAGE_LIST: 'DUPLICATE_MESSAGE_LIST' as const,
   DUPLICATE_WORKFLOW: 'DUPLICATE_WORKFLOW' as const,
   EDIT_DASHBOARD_LAYOUT: 'EDIT_DASHBOARD_LAYOUT' as const,
   EDIT_RECORD_PAGE_LAYOUT: 'EDIT_RECORD_PAGE_LAYOUT' as const,
   EMAIL_BLOCK_SETTINGS: 'EMAIL_BLOCK_SETTINGS' as const,
   EMAIL_PAGE_STYLE: 'EMAIL_PAGE_STYLE' as const,
   EXPORT_RECORDS: 'EXPORT_RECORDS' as const,
   EXPORT_VIEW: 'EXPORT_VIEW' as const,
   FRONT_COMPONENT_RENDERER: 'FRONT_COMPONENT_RENDERER' as const,
   GO_TO_COMPANIES: 'GO_TO_COMPANIES' as const,
   GO_TO_DASHBOARDS: 'GO_TO_DASHBOARDS' as const,
   GO_TO_NOTES: 'GO_TO_NOTES' as const,
   GO_TO_OPPORTUNITIES: 'GO_TO_OPPORTUNITIES' as const,
   GO_TO_PEOPLE: 'GO_TO_PEOPLE' as const,
   GO_TO_RUNS: 'GO_TO_RUNS' as const,
   GO_TO_SETTINGS: 'GO_TO_SETTINGS' as const,
   GO_TO_TASKS: 'GO_TO_TASKS' as const,
   GO_TO_WORKFLOWS: 'GO_TO_WORKFLOWS' as const,
   HIDE_DELETED_RECORDS: 'HIDE_DELETED_RECORDS' as const,
   IMPORT_RECORDS: 'IMPORT_RECORDS' as const,
   LINK_AI_CHAT_TO_RECORDS: 'LINK_AI_CHAT_TO_RECORDS' as const,
   MANAGE_AI_CHAT_PARTICIPANTS: 'MANAGE_AI_CHAT_PARTICIPANTS' as const,
   MARK_AI_CHAT_AS_DONE: 'MARK_AI_CHAT_AS_DONE' as const,
   MARK_AI_CHAT_AS_READ: 'MARK_AI_CHAT_AS_READ' as const,
   MARK_AI_CHAT_AS_UNREAD: 'MARK_AI_CHAT_AS_UNREAD' as const,
   MERGE_MULTIPLE_RECORDS: 'MERGE_MULTIPLE_RECORDS' as const,
   MERGE_WITH_RECORD: 'MERGE_WITH_RECORD' as const,
   MOVE_AI_CHAT_TO_CHANNEL: 'MOVE_AI_CHAT_TO_CHANNEL' as const,
   NAVIGATE_TO_NEXT_RECORD: 'NAVIGATE_TO_NEXT_RECORD' as const,
   NAVIGATE_TO_PREVIOUS_RECORD: 'NAVIGATE_TO_PREVIOUS_RECORD' as const,
   NAVIGATION: 'NAVIGATION' as const,
   NEW_AI_CHAT: 'NEW_AI_CHAT' as const,
   REMOVE_FROM_FAVORITES: 'REMOVE_FROM_FAVORITES' as const,
   REOPEN_AI_CHAT: 'REOPEN_AI_CHAT' as const,
   REPLY_TO_EMAIL_THREAD: 'REPLY_TO_EMAIL_THREAD' as const,
   RESTORE_MULTIPLE_RECORDS: 'RESTORE_MULTIPLE_RECORDS' as const,
   RESTORE_RECORDS: 'RESTORE_RECORDS' as const,
   RESTORE_SINGLE_RECORD: 'RESTORE_SINGLE_RECORD' as const,
   RETRY_WORKFLOW_RUN: 'RETRY_WORKFLOW_RUN' as const,
   SAVE_DASHBOARD_LAYOUT: 'SAVE_DASHBOARD_LAYOUT' as const,
   SEARCH_RECORDS: 'SEARCH_RECORDS' as const,
   SEARCH_RECORDS_FALLBACK: 'SEARCH_RECORDS_FALLBACK' as const,
   SEE_ACTIVE_VERSION_WORKFLOW: 'SEE_ACTIVE_VERSION_WORKFLOW' as const,
   SEE_DELETED_RECORDS: 'SEE_DELETED_RECORDS' as const,
   SEE_RUNS_WORKFLOW: 'SEE_RUNS_WORKFLOW' as const,
   SEE_RUNS_WORKFLOW_VERSION: 'SEE_RUNS_WORKFLOW_VERSION' as const,
   SEE_SETTINGS_WORKFLOW: 'SEE_SETTINGS_WORKFLOW' as const,
   SEE_VERSIONS_WORKFLOW: 'SEE_VERSIONS_WORKFLOW' as const,
   SEE_VERSIONS_WORKFLOW_VERSION: 'SEE_VERSIONS_WORKFLOW_VERSION' as const,
   SEE_WORKFLOW_WORKFLOW_RUN: 'SEE_WORKFLOW_WORKFLOW_RUN' as const,
   SEE_WORKFLOW_WORKFLOW_VERSION: 'SEE_WORKFLOW_WORKFLOW_VERSION' as const,
   SEND_MESSAGE_CAMPAIGN: 'SEND_MESSAGE_CAMPAIGN' as const,
   SEND_MESSAGE_CAMPAIGN_TEST: 'SEND_MESSAGE_CAMPAIGN_TEST' as const,
   SHARE_RECORD: 'SHARE_RECORD' as const,
   SHARE_WORKFLOW: 'SHARE_WORKFLOW' as const,
   SNOOZE_AI_CHAT: 'SNOOZE_AI_CHAT' as const,
   STOP_WORKFLOW_RUN: 'STOP_WORKFLOW_RUN' as const,
   SUBSCRIBE_TO_AI_CHAT: 'SUBSCRIBE_TO_AI_CHAT' as const,
   TEST_WORKFLOW: 'TEST_WORKFLOW' as const,
   TIDY_UP_WORKFLOW: 'TIDY_UP_WORKFLOW' as const,
   TOGGLE_WORKFLOW_VISIBILITY: 'TOGGLE_WORKFLOW_VISIBILITY' as const,
   TRIGGER_WORKFLOW_VERSION: 'TRIGGER_WORKFLOW_VERSION' as const,
   UNSUBSCRIBE_FROM_AI_CHAT: 'UNSUBSCRIBE_FROM_AI_CHAT' as const,
   UPDATE_MULTIPLE_RECORDS: 'UPDATE_MULTIPLE_RECORDS' as const,
   USE_AS_DRAFT_WORKFLOW_VERSION: 'USE_AS_DRAFT_WORKFLOW_VERSION' as const,
   VIEW_PREVIOUS_AI_CHATS: 'VIEW_PREVIOUS_AI_CHATS' as const
}

export const enumEventLogFilterOperand = {
   IS: 'IS' as const,
   IS_NOT: 'IS_NOT' as const
}

export const enumEventLogTable = {
   APPLICATION_LOG: 'APPLICATION_LOG' as const,
   OBJECT_EVENT: 'OBJECT_EVENT' as const,
   PAGEVIEW: 'PAGEVIEW' as const,
   USAGE_EVENT: 'USAGE_EVENT' as const,
   WORKSPACE_EVENT: 'WORKSPACE_EVENT' as const
}

export const enumFeatureFlagKey = {
   IS_AI_CHAT_INBOX_ENABLED: 'IS_AI_CHAT_INBOX_ENABLED' as const,
   IS_AI_DATA_POLICY_ENABLED: 'IS_AI_DATA_POLICY_ENABLED' as const,
   IS_ALL_VIEWS_ENABLED: 'IS_ALL_VIEWS_ENABLED' as const,
   IS_CHANNEL_VISIBILITY_ENFORCED_ON_API_KEYS: 'IS_CHANNEL_VISIBILITY_ENFORCED_ON_API_KEYS' as const,
   IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED: 'IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED' as const,
   IS_CONFIGURABLE_SEARCH_FIELDS_ENABLED: 'IS_CONFIGURABLE_SEARCH_FIELDS_ENABLED' as const,
   IS_DASHBOARD_FILTERS_ENABLED: 'IS_DASHBOARD_FILTERS_ENABLED' as const,
   IS_EGRESS_PROXY_FOR_ALL_LOGIC_FUNCTIONS_ENABLED: 'IS_EGRESS_PROXY_FOR_ALL_LOGIC_FUNCTIONS_ENABLED' as const,
   IS_EVENT_TYPES_ENABLED: 'IS_EVENT_TYPES_ENABLED' as const,
   IS_FRONT_COMPONENT_IFRAME_RENDERER_ENABLED: 'IS_FRONT_COMPONENT_IFRAME_RENDERER_ENABLED' as const,
   IS_INTERNAL_IMPORT_COLUMN_ENABLED: 'IS_INTERNAL_IMPORT_COLUMN_ENABLED' as const,
   IS_MCP_APPS_ENABLED: 'IS_MCP_APPS_ENABLED' as const,
   IS_METADATA_SHARING_ENABLED: 'IS_METADATA_SHARING_ENABLED' as const,
   IS_PRIVATE_RECORDS_ENABLED: 'IS_PRIVATE_RECORDS_ENABLED' as const,
   IS_RECORD_GROUP_TABS_ENABLED: 'IS_RECORD_GROUP_TABS_ENABLED' as const,
   IS_RECORD_LEVEL_SHARING_ENABLED: 'IS_RECORD_LEVEL_SHARING_ENABLED' as const,
   IS_REST_METADATA_API_NEW_FORMAT_DIRECT: 'IS_REST_METADATA_API_NEW_FORMAT_DIRECT' as const
}

export const enumFieldDisplayMode = {
   CARD: 'CARD' as const,
   EDITOR: 'EDITOR' as const,
   FIELD: 'FIELD' as const,
   TABLE: 'TABLE' as const,
   VIEW: 'VIEW' as const
}

export const enumFieldMetadataType = {
   ACTOR: 'ACTOR' as const,
   ADDRESS: 'ADDRESS' as const,
   ARRAY: 'ARRAY' as const,
   AVATAR: 'AVATAR' as const,
   BOOLEAN: 'BOOLEAN' as const,
   CURRENCY: 'CURRENCY' as const,
   DATE: 'DATE' as const,
   DATE_TIME: 'DATE_TIME' as const,
   EMAILS: 'EMAILS' as const,
   FILES: 'FILES' as const,
   FULL_NAME: 'FULL_NAME' as const,
   ICON: 'ICON' as const,
   LINKS: 'LINKS' as const,
   MORPH_RELATION: 'MORPH_RELATION' as const,
   MULTI_SELECT: 'MULTI_SELECT' as const,
   NUMBER: 'NUMBER' as const,
   NUMERIC: 'NUMERIC' as const,
   PHONES: 'PHONES' as const,
   POSITION: 'POSITION' as const,
   RATING: 'RATING' as const,
   RAW_JSON: 'RAW_JSON' as const,
   RELATION: 'RELATION' as const,
   RICH_TEXT: 'RICH_TEXT' as const,
   SELECT: 'SELECT' as const,
   TEXT: 'TEXT' as const,
   TS_VECTOR: 'TS_VECTOR' as const,
   UUID: 'UUID' as const
}

export const enumFileFolder = {
   AgentChat: 'AgentChat' as const,
   AppTarball: 'AppTarball' as const,
   BuiltFrontComponent: 'BuiltFrontComponent' as const,
   BuiltLogicFunction: 'BuiltLogicFunction' as const,
   CorePicture: 'CorePicture' as const,
   Dependencies: 'Dependencies' as const,
   Dpa: 'Dpa' as const,
   EmailAttachment: 'EmailAttachment' as const,
   EmailImage: 'EmailImage' as const,
   FilesField: 'FilesField' as const,
   GeneratedSdkClient: 'GeneratedSdkClient' as const,
   PublicAsset: 'PublicAsset' as const,
   RecordExport: 'RecordExport' as const,
   Source: 'Source' as const,
   Workflow: 'Workflow' as const,
   WorkspaceDataExport: 'WorkspaceDataExport' as const
}

export const enumGettingStartedStepActionKey = {
   BOOK_CALL: 'BOOK_CALL' as const,
   CONNECT_MAILBOX: 'CONNECT_MAILBOX' as const,
   CUSTOMIZE_DATA_MODEL: 'CUSTOMIZE_DATA_MODEL' as const,
   FOLLOW_UP_DEALS: 'FOLLOW_UP_DEALS' as const,
   HANDOVER_DEALS: 'HANDOVER_DEALS' as const,
   IMPORT_DATA: 'IMPORT_DATA' as const,
   INSTALL_APP: 'INSTALL_APP' as const,
   INVITE_TEAM: 'INVITE_TEAM' as const
}

export const enumGettingStartedStepKind = {
   CUSTOM: 'CUSTOM' as const,
   PROMPT: 'PROMPT' as const,
   WORKFLOW: 'WORKFLOW' as const
}

export const enumGraphOrderBy = {
   FIELD_ASC: 'FIELD_ASC' as const,
   FIELD_DESC: 'FIELD_DESC' as const,
   FIELD_POSITION_ASC: 'FIELD_POSITION_ASC' as const,
   FIELD_POSITION_DESC: 'FIELD_POSITION_DESC' as const,
   MANUAL: 'MANUAL' as const,
   VALUE_ASC: 'VALUE_ASC' as const,
   VALUE_DESC: 'VALUE_DESC' as const
}

export const enumIdentityProviderType = {
   OIDC: 'OIDC' as const,
   SAML: 'SAML' as const
}

export const enumInboxAttentionLevel = {
   GRAY: 'GRAY' as const,
   NONE: 'NONE' as const,
   RED: 'RED' as const
}

export const enumInboxPreferenceKey = {
   ASSIGNED: 'ASSIGNED' as const,
   ASSIGNED_INPUT: 'ASSIGNED_INPUT' as const,
   DIRECT_MESSAGE: 'DIRECT_MESSAGE' as const,
   FOLLOWED: 'FOLLOWED' as const,
   MENTION: 'MENTION' as const
}

export const enumIndexType = {
   BTREE: 'BTREE' as const,
   GIN: 'GIN' as const
}

export const enumJobState = {
   ACTIVE: 'ACTIVE' as const,
   COMPLETED: 'COMPLETED' as const,
   DELAYED: 'DELAYED' as const,
   FAILED: 'FAILED' as const,
   PRIORITIZED: 'PRIORITIZED' as const,
   WAITING: 'WAITING' as const,
   WAITING_CHILDREN: 'WAITING_CHILDREN' as const
}

export const enumLogicFunctionExecutionMode = {
   LIVE: 'LIVE' as const,
   PREBUILT: 'PREBUILT' as const
}

export const enumLogicFunctionExecutionStatus = {
   ERROR: 'ERROR' as const,
   IDLE: 'IDLE' as const,
   SUCCESS: 'SUCCESS' as const
}

export const enumMessageChannelContactAutoCreationPolicy = {
   NONE: 'NONE' as const,
   SENT: 'SENT' as const,
   SENT_AND_RECEIVED: 'SENT_AND_RECEIVED' as const
}

export const enumMessageChannelPendingGroupEmailsAction = {
   GROUP_EMAILS_DELETION: 'GROUP_EMAILS_DELETION' as const,
   GROUP_EMAILS_IMPORT: 'GROUP_EMAILS_IMPORT' as const,
   NONE: 'NONE' as const
}

export const enumMessageChannelSyncStage = {
   FAILED: 'FAILED' as const,
   MESSAGES_IMPORT_ONGOING: 'MESSAGES_IMPORT_ONGOING' as const,
   MESSAGES_IMPORT_PENDING: 'MESSAGES_IMPORT_PENDING' as const,
   MESSAGES_IMPORT_SCHEDULED: 'MESSAGES_IMPORT_SCHEDULED' as const,
   MESSAGE_LIST_FETCH_ONGOING: 'MESSAGE_LIST_FETCH_ONGOING' as const,
   MESSAGE_LIST_FETCH_PENDING: 'MESSAGE_LIST_FETCH_PENDING' as const,
   MESSAGE_LIST_FETCH_SCHEDULED: 'MESSAGE_LIST_FETCH_SCHEDULED' as const,
   PENDING_CONFIGURATION: 'PENDING_CONFIGURATION' as const
}

export const enumMessageChannelSyncStatus = {
   ACTIVE: 'ACTIVE' as const,
   FAILED_INSUFFICIENT_PERMISSIONS: 'FAILED_INSUFFICIENT_PERMISSIONS' as const,
   FAILED_UNKNOWN: 'FAILED_UNKNOWN' as const,
   NOT_SYNCED: 'NOT_SYNCED' as const,
   ONGOING: 'ONGOING' as const
}

export const enumMessageChannelType = {
   APP: 'APP' as const,
   EMAIL: 'EMAIL' as const,
   EMAIL_GROUP: 'EMAIL_GROUP' as const,
   SMS: 'SMS' as const
}

export const enumMessageChannelVisibility = {
   METADATA: 'METADATA' as const,
   NONE: 'NONE' as const,
   SHARE_EVERYTHING: 'SHARE_EVERYTHING' as const,
   SUBJECT: 'SUBJECT' as const
}

export const enumMessageFolderImportPolicy = {
   ALL_FOLDERS: 'ALL_FOLDERS' as const,
   SELECTED_FOLDERS: 'SELECTED_FOLDERS' as const
}

export const enumMessageFolderPendingSyncAction = {
   FOLDER_DELETION: 'FOLDER_DELETION' as const,
   FOLDER_IMPORT: 'FOLDER_IMPORT' as const,
   NONE: 'NONE' as const
}

export const enumMessageParticipantRole = {
   BCC: 'BCC' as const,
   CC: 'CC' as const,
   FROM: 'FROM' as const,
   REPLY_TO: 'REPLY_TO' as const,
   TO: 'TO' as const
}

export const enumMessageSuppressionReason = {
   BOUNCE: 'BOUNCE' as const,
   COMPLAINT: 'COMPLAINT' as const,
   TRACKING: 'TRACKING' as const,
   UNSUBSCRIBE: 'UNSUBSCRIBE' as const
}

export const enumMessageSuppressionSource = {
   SYSTEM: 'SYSTEM' as const,
   WEBHOOK: 'WEBHOOK' as const
}

export const enumMetadataEventAction = {
   CREATED: 'CREATED' as const,
   DELETED: 'DELETED' as const,
   UPDATED: 'UPDATED' as const
}

export const enumMetadataShareAccessLevel = {
   EDITOR: 'EDITOR' as const,
   RUNNER: 'RUNNER' as const,
   VIEWER: 'VIEWER' as const
}

export const enumMetadataTranslationProvenance = {
   INHERITED: 'INHERITED' as const,
   SHIPPED: 'SHIPPED' as const,
   WORKSPACE: 'WORKSPACE' as const
}

export const enumModelFamily = {
   CLAUDE: 'CLAUDE' as const,
   GEMINI: 'GEMINI' as const,
   GPT: 'GPT' as const,
   GROK: 'GROK' as const,
   MISTRAL: 'MISTRAL' as const
}

export const enumNavigationMenuItemType = {
   AGENT: 'AGENT' as const,
   AGENT_CHAT_CHANNEL: 'AGENT_CHAT_CHANNEL' as const,
   FOLDER: 'FOLDER' as const,
   INBOX_CHANNEL: 'INBOX_CHANNEL' as const,
   LINK: 'LINK' as const,
   NATIVE_PAGE: 'NATIVE_PAGE' as const,
   OBJECT: 'OBJECT' as const,
   PAGE_LAYOUT: 'PAGE_LAYOUT' as const,
   RECORD: 'RECORD' as const,
   SECTION: 'SECTION' as const,
   TAB: 'TAB' as const,
   VIEW: 'VIEW' as const,
   WORKFLOW: 'WORKFLOW' as const
}

export const enumOAuthClientInstallRequestStatus = {
   CAN_REQUEST: 'CAN_REQUEST' as const,
   DECLINED: 'DECLINED' as const,
   NOT_NEEDED: 'NOT_NEEDED' as const,
   PENDING: 'PENDING' as const
}

export const enumObjectOpenRecordIn = {
   RECORD_PAGE: 'RECORD_PAGE' as const,
   SIDE_PANEL: 'SIDE_PANEL' as const,
   SPLIT_VIEW: 'SPLIT_VIEW' as const,
   USER_CHOICE: 'USER_CHOICE' as const
}

export const enumObjectRecordGroupByDateGranularity = {
   DAY: 'DAY' as const,
   DAY_OF_THE_WEEK: 'DAY_OF_THE_WEEK' as const,
   MONTH: 'MONTH' as const,
   MONTH_OF_THE_YEAR: 'MONTH_OF_THE_YEAR' as const,
   NONE: 'NONE' as const,
   QUARTER: 'QUARTER' as const,
   QUARTER_OF_THE_YEAR: 'QUARTER_OF_THE_YEAR' as const,
   WEEK: 'WEEK' as const,
   YEAR: 'YEAR' as const
}

export const enumOnboardingStatus = {
   COMPLETED: 'COMPLETED' as const,
   INVITE_TEAM: 'INVITE_TEAM' as const,
   PLAN_REQUIRED: 'PLAN_REQUIRED' as const,
   PROFILE_CREATION: 'PROFILE_CREATION' as const,
   SYNC_EMAIL: 'SYNC_EMAIL' as const,
   WORKSPACE_ACTIVATION: 'WORKSPACE_ACTIVATION' as const
}

export const enumOpenRecordIn = {
   RECORD_PAGE: 'RECORD_PAGE' as const,
   SIDE_PANEL: 'SIDE_PANEL' as const,
   SPLIT_VIEW: 'SPLIT_VIEW' as const
}

export const enumPageLayoutFilterType = {
   BOOLEAN: 'BOOLEAN' as const,
   DATE: 'DATE' as const,
   NUMBER: 'NUMBER' as const,
   RELATION: 'RELATION' as const,
   SELECT: 'SELECT' as const,
   TEXT: 'TEXT' as const
}

export const enumPageLayoutTabLayoutMode = {
   CANVAS: 'CANVAS' as const,
   GRID: 'GRID' as const,
   VERTICAL_LIST: 'VERTICAL_LIST' as const
}

export const enumPageLayoutType = {
   DASHBOARD: 'DASHBOARD' as const,
   RECORD_FORM: 'RECORD_FORM' as const,
   RECORD_INDEX: 'RECORD_INDEX' as const,
   RECORD_PAGE: 'RECORD_PAGE' as const,
   STANDALONE_PAGE: 'STANDALONE_PAGE' as const
}

export const enumPageLayoutWidgetVerticalListHeightBehavior = {
   FIT_CONTENT: 'FIT_CONTENT' as const,
   TAB_VIEWPORT: 'TAB_VIEWPORT' as const
}

export const enumPageLayoutWidth = {
   FULL: 'FULL' as const,
   NARROW: 'NARROW' as const,
   WIDE: 'WIDE' as const
}

export const enumPermissionFlagType = {
   AGENT_CREATE: 'AGENT_CREATE' as const,
   AGENT_CREATE_PRIVATE: 'AGENT_CREATE_PRIVATE' as const,
   AGENT_DELETE: 'AGENT_DELETE' as const,
   AGENT_READ: 'AGENT_READ' as const,
   AGENT_RUN: 'AGENT_RUN' as const,
   AGENT_UPDATE: 'AGENT_UPDATE' as const,
   AI: 'AI' as const,
   AI_SETTINGS: 'AI_SETTINGS' as const,
   API_KEYS_AND_WEBHOOKS: 'API_KEYS_AND_WEBHOOKS' as const,
   APPLICATIONS: 'APPLICATIONS' as const,
   BILLING: 'BILLING' as const,
   CODE_INTERPRETER_TOOL: 'CODE_INTERPRETER_TOOL' as const,
   CONNECTED_ACCOUNTS: 'CONNECTED_ACCOUNTS' as const,
   CREATE_CALENDAR_EVENT_TOOL: 'CREATE_CALENDAR_EVENT_TOOL' as const,
   DATA_MODEL: 'DATA_MODEL' as const,
   DOWNLOAD_FILE: 'DOWNLOAD_FILE' as const,
   EXPORT_CSV: 'EXPORT_CSV' as const,
   FRONT_COMPONENT_CREATE: 'FRONT_COMPONENT_CREATE' as const,
   FRONT_COMPONENT_DELETE: 'FRONT_COMPONENT_DELETE' as const,
   FRONT_COMPONENT_UPDATE: 'FRONT_COMPONENT_UPDATE' as const,
   HTTP_REQUEST_TOOL: 'HTTP_REQUEST_TOOL' as const,
   IMPERSONATE: 'IMPERSONATE' as const,
   IMPORT_CSV: 'IMPORT_CSV' as const,
   INBOX_CHANNEL_OPEN: 'INBOX_CHANNEL_OPEN' as const,
   LAYOUTS: 'LAYOUTS' as const,
   LOGIC_FUNCTION_CREATE: 'LOGIC_FUNCTION_CREATE' as const,
   LOGIC_FUNCTION_DELETE: 'LOGIC_FUNCTION_DELETE' as const,
   LOGIC_FUNCTION_READ: 'LOGIC_FUNCTION_READ' as const,
   LOGIC_FUNCTION_RUN: 'LOGIC_FUNCTION_RUN' as const,
   LOGIC_FUNCTION_UPDATE: 'LOGIC_FUNCTION_UPDATE' as const,
   MARKETPLACE_APPS: 'MARKETPLACE_APPS' as const,
   NAVIGATION_UPDATE: 'NAVIGATION_UPDATE' as const,
   PAGE_CREATE: 'PAGE_CREATE' as const,
   PAGE_CREATE_PRIVATE: 'PAGE_CREATE_PRIVATE' as const,
   PAGE_DELETE: 'PAGE_DELETE' as const,
   PAGE_READ: 'PAGE_READ' as const,
   PAGE_UPDATE: 'PAGE_UPDATE' as const,
   PROFILE_INFORMATION: 'PROFILE_INFORMATION' as const,
   READ_PRIVATE_CHANNELS: 'READ_PRIVATE_CHANNELS' as const,
   RECORD_LAYOUT_UPDATE: 'RECORD_LAYOUT_UPDATE' as const,
   ROLES: 'ROLES' as const,
   SECURITY: 'SECURITY' as const,
   SEND_EMAIL_TOOL: 'SEND_EMAIL_TOOL' as const,
   SSO_BYPASS: 'SSO_BYPASS' as const,
   UPLOAD_FILE: 'UPLOAD_FILE' as const,
   VIEWS: 'VIEWS' as const,
   VIEW_CREATE: 'VIEW_CREATE' as const,
   VIEW_DELETE: 'VIEW_DELETE' as const,
   VIEW_READ: 'VIEW_READ' as const,
   VIEW_UPDATE: 'VIEW_UPDATE' as const,
   WEBHOOK_CREATE: 'WEBHOOK_CREATE' as const,
   WEBHOOK_DELETE: 'WEBHOOK_DELETE' as const,
   WEBHOOK_READ: 'WEBHOOK_READ' as const,
   WEBHOOK_UPDATE: 'WEBHOOK_UPDATE' as const,
   WORKFLOWS: 'WORKFLOWS' as const,
   WORKFLOW_CREATE: 'WORKFLOW_CREATE' as const,
   WORKFLOW_CREATE_PRIVATE: 'WORKFLOW_CREATE_PRIVATE' as const,
   WORKFLOW_DELETE: 'WORKFLOW_DELETE' as const,
   WORKFLOW_READ: 'WORKFLOW_READ' as const,
   WORKFLOW_RUN: 'WORKFLOW_RUN' as const,
   WORKFLOW_UPDATE: 'WORKFLOW_UPDATE' as const,
   WORKSPACE: 'WORKSPACE' as const,
   WORKSPACE_MEMBERS: 'WORKSPACE_MEMBERS' as const
}

export const enumRecordShareAccessLevel = {
   FULL: 'FULL' as const,
   NONE: 'NONE' as const,
   READ: 'READ' as const,
   READ_WRITE: 'READ_WRITE' as const
}

export const enumRecordSharePrincipalType = {
   EVERYONE: 'EVERYONE' as const,
   ROLE: 'ROLE' as const,
   WORKSPACE_MEMBER: 'WORKSPACE_MEMBER' as const
}

export const enumRecordShareRowCause = {
   APPLICATION: 'APPLICATION' as const,
   MANUAL: 'MANUAL' as const,
   OWNER: 'OWNER' as const,
   RULE: 'RULE' as const
}

export const enumRelationType = {
   MANY_TO_ONE: 'MANY_TO_ONE' as const,
   ONE_TO_MANY: 'ONE_TO_MANY' as const
}

export const enumRowLevelPermissionPredicateGroupLogicalOperator = {
   AND: 'AND' as const,
   OR: 'OR' as const
}

export const enumRowLevelPermissionPredicateOperand = {
   CONTAINS: 'CONTAINS' as const,
   DOES_NOT_CONTAIN: 'DOES_NOT_CONTAIN' as const,
   GREATER_THAN_OR_EQUAL: 'GREATER_THAN_OR_EQUAL' as const,
   IS: 'IS' as const,
   IS_AFTER: 'IS_AFTER' as const,
   IS_BEFORE: 'IS_BEFORE' as const,
   IS_BETWEEN: 'IS_BETWEEN' as const,
   IS_EMPTY: 'IS_EMPTY' as const,
   IS_IN_FUTURE: 'IS_IN_FUTURE' as const,
   IS_IN_PAST: 'IS_IN_PAST' as const,
   IS_NOT: 'IS_NOT' as const,
   IS_NOT_EMPTY: 'IS_NOT_EMPTY' as const,
   IS_NOT_NULL: 'IS_NOT_NULL' as const,
   IS_RELATIVE: 'IS_RELATIVE' as const,
   IS_TODAY: 'IS_TODAY' as const,
   LESS_THAN_OR_EQUAL: 'LESS_THAN_OR_EQUAL' as const,
   VECTOR_SEARCH: 'VECTOR_SEARCH' as const
}

export const enumRunAgentMessageRole = {
   assistant: 'assistant' as const,
   user: 'user' as const
}

export const enumSsoIdentityProviderStatus = {
   Active: 'Active' as const,
   Error: 'Error' as const,
   Inactive: 'Inactive' as const
}

export const enumSettingsFormAiFormType = {
   FIELD: 'FIELD' as const,
   INDEX: 'INDEX' as const,
   OBJECT: 'OBJECT' as const,
   ROLE: 'ROLE' as const,
   SKILL: 'SKILL' as const,
   VALIDATION_RULE: 'VALIDATION_RULE' as const,
   WEBHOOK: 'WEBHOOK' as const
}

export const enumSettingsMenuItemScope = {
   USER: 'USER' as const,
   WORKSPACE: 'WORKSPACE' as const
}

export const enumShareableMetadataName = {
   AGENT: 'AGENT' as const,
   PAGE_LAYOUT: 'PAGE_LAYOUT' as const,
   VIEW: 'VIEW' as const,
   WORKFLOW: 'WORKFLOW' as const
}

export const enumSubscriptionInterval = {
   Month: 'Month' as const,
   Year: 'Year' as const
}

export const enumSubscriptionStatus = {
   Active: 'Active' as const,
   Canceled: 'Canceled' as const,
   Incomplete: 'Incomplete' as const,
   IncompleteExpired: 'IncompleteExpired' as const,
   PastDue: 'PastDue' as const,
   Paused: 'Paused' as const,
   Trialing: 'Trialing' as const,
   Unpaid: 'Unpaid' as const
}

export const enumSupportDriver = {
   FRONT: 'FRONT' as const,
   NONE: 'NONE' as const
}

export const enumTabPresenceStatus = {
   FOCUSED: 'FOCUSED' as const,
   OPEN: 'OPEN' as const
}

export const enumTriggerType = {
   APP_EVENT: 'APP_EVENT' as const,
   CRON: 'CRON' as const,
   DATABASE_EVENT: 'DATABASE_EVENT' as const,
   ROUTE: 'ROUTE' as const
}

export const enumUnsubscribeHostnameStatus = {
   ACTIVE: 'ACTIVE' as const,
   FAILED: 'FAILED' as const,
   PENDING: 'PENDING' as const
}

export const enumUnsubscribeTopicVisibility = {
   PRIVATE: 'PRIVATE' as const,
   PUBLIC: 'PUBLIC' as const
}

export const enumUsageOperationType = {
   AI_CHAT_TOKEN: 'AI_CHAT_TOKEN' as const,
   AI_WORKFLOW_TOKEN: 'AI_WORKFLOW_TOKEN' as const,
   AI_WORKFLOW_WEB_SEARCH: 'AI_WORKFLOW_WEB_SEARCH' as const,
   ALL: 'ALL' as const,
   API_REQUEST: 'API_REQUEST' as const,
   APP_OPERATION: 'APP_OPERATION' as const,
   CALL_RECORDING: 'CALL_RECORDING' as const,
   CODE_EXECUTION: 'CODE_EXECUTION' as const,
   EMAIL_SEND: 'EMAIL_SEND' as const,
   MESSAGE_CAMPAIGN_SEND: 'MESSAGE_CAMPAIGN_SEND' as const,
   MESSAGE_CAMPAIGN_TEST_SEND: 'MESSAGE_CAMPAIGN_TEST_SEND' as const,
   RECORD_WRITE: 'RECORD_WRITE' as const,
   STORAGE_FILE: 'STORAGE_FILE' as const,
   SUBSCRIPTION: 'SUBSCRIPTION' as const,
   WEBHOOK_CALL: 'WEBHOOK_CALL' as const,
   WEB_SEARCH: 'WEB_SEARCH' as const,
   WORKFLOW_EXECUTION: 'WORKFLOW_EXECUTION' as const
}

export const enumUsageResourceType = {
   AI: 'AI' as const,
   ALL: 'ALL' as const,
   API: 'API' as const,
   APP: 'APP' as const,
   EMAIL: 'EMAIL' as const,
   LOGIC_FUNCTION: 'LOGIC_FUNCTION' as const,
   RECORD: 'RECORD' as const,
   STORAGE: 'STORAGE' as const,
   WEBHOOK: 'WEBHOOK' as const,
   WORKFLOW: 'WORKFLOW' as const
}

export const enumUsageUnit = {
   BYTE: 'BYTE' as const,
   COMPLEXITY: 'COMPLEXITY' as const,
   CREDIT: 'CREDIT' as const,
   FILE: 'FILE' as const,
   INVOCATION: 'INVOCATION' as const,
   MILLISECOND: 'MILLISECOND' as const,
   MINUTE: 'MINUTE' as const,
   RECORD: 'RECORD' as const,
   REQUEST: 'REQUEST' as const,
   SEAT: 'SEAT' as const,
   TOKEN: 'TOKEN' as const,
   USER_CREDIT: 'USER_CREDIT' as const
}

export const enumUserCreditsFallback = {
   STOP: 'STOP' as const,
   WORKSPACE_CREDITS: 'WORKSPACE_CREDITS' as const
}

export const enumViewCalendarLayout = {
   DAY: 'DAY' as const,
   MONTH: 'MONTH' as const,
   WEEK: 'WEEK' as const
}

export const enumViewFilterGroupLogicalOperator = {
   AND: 'AND' as const,
   NOT: 'NOT' as const,
   OR: 'OR' as const
}

export const enumViewFilterOperand = {
   CONTAINS: 'CONTAINS' as const,
   DOES_NOT_CONTAIN: 'DOES_NOT_CONTAIN' as const,
   GREATER_THAN_OR_EQUAL: 'GREATER_THAN_OR_EQUAL' as const,
   IS: 'IS' as const,
   IS_AFTER: 'IS_AFTER' as const,
   IS_BEFORE: 'IS_BEFORE' as const,
   IS_BETWEEN: 'IS_BETWEEN' as const,
   IS_EMPTY: 'IS_EMPTY' as const,
   IS_IN_FUTURE: 'IS_IN_FUTURE' as const,
   IS_IN_PAST: 'IS_IN_PAST' as const,
   IS_NOT: 'IS_NOT' as const,
   IS_NOT_EMPTY: 'IS_NOT_EMPTY' as const,
   IS_NOT_NULL: 'IS_NOT_NULL' as const,
   IS_RELATIVE: 'IS_RELATIVE' as const,
   IS_TODAY: 'IS_TODAY' as const,
   LESS_THAN_OR_EQUAL: 'LESS_THAN_OR_EQUAL' as const,
   VECTOR_SEARCH: 'VECTOR_SEARCH' as const
}

export const enumViewKey = {
   INDEX: 'INDEX' as const
}

export const enumViewOpenRecordIn = {
   RECORD_PAGE: 'RECORD_PAGE' as const,
   SIDE_PANEL: 'SIDE_PANEL' as const
}

export const enumViewPresetFilter = {
   INBOX_CHANNEL_DONE: 'INBOX_CHANNEL_DONE' as const,
   INBOX_CHANNEL_OPEN: 'INBOX_CHANNEL_OPEN' as const,
   INBOX_CHANNEL_SNOOZED: 'INBOX_CHANNEL_SNOOZED' as const,
   INBOX_DONE: 'INBOX_DONE' as const,
   INBOX_MENTIONS: 'INBOX_MENTIONS' as const,
   INBOX_OPEN: 'INBOX_OPEN' as const,
   INBOX_SNOOZED: 'INBOX_SNOOZED' as const
}

export const enumViewSortDirection = {
   ASC: 'ASC' as const,
   DESC: 'DESC' as const
}

export const enumViewType = {
   CALENDAR: 'CALENDAR' as const,
   CALENDAR_WIDGET: 'CALENDAR_WIDGET' as const,
   FIELDS_WIDGET: 'FIELDS_WIDGET' as const,
   KANBAN: 'KANBAN' as const,
   KANBAN_WIDGET: 'KANBAN_WIDGET' as const,
   LIST: 'LIST' as const,
   LIST_WIDGET: 'LIST_WIDGET' as const,
   TABLE: 'TABLE' as const,
   TABLE_WIDGET: 'TABLE_WIDGET' as const
}

export const enumWidgetConfigurationType = {
   AGGREGATE_CHART: 'AGGREGATE_CHART' as const,
   BAR_CHART: 'BAR_CHART' as const,
   CALENDAR: 'CALENDAR' as const,
   CALL_RECORDING_SUMMARY: 'CALL_RECORDING_SUMMARY' as const,
   CALL_RECORDING_TRANSCRIPT: 'CALL_RECORDING_TRANSCRIPT' as const,
   CHAT: 'CHAT' as const,
   CHAT_THREADS: 'CHAT_THREADS' as const,
   EMAILS: 'EMAILS' as const,
   EMAIL_THREAD: 'EMAIL_THREAD' as const,
   FIELD: 'FIELD' as const,
   FIELDS: 'FIELDS' as const,
   FIELD_RICH_TEXT: 'FIELD_RICH_TEXT' as const,
   FILES: 'FILES' as const,
   FORM_FIELD: 'FORM_FIELD' as const,
   FRONT_COMPONENT: 'FRONT_COMPONENT' as const,
   IFRAME: 'IFRAME' as const,
   LINE_CHART: 'LINE_CHART' as const,
   MESSAGE_CAMPAIGN_BODY: 'MESSAGE_CAMPAIGN_BODY' as const,
   MESSAGE_CAMPAIGN_DETAILS: 'MESSAGE_CAMPAIGN_DETAILS' as const,
   NOTES: 'NOTES' as const,
   PIE_CHART: 'PIE_CHART' as const,
   RECORD_TABLE: 'RECORD_TABLE' as const,
   STANDALONE_RICH_TEXT: 'STANDALONE_RICH_TEXT' as const,
   TASKS: 'TASKS' as const,
   TIMELINE: 'TIMELINE' as const,
   VIEW: 'VIEW' as const,
   WORKFLOW: 'WORKFLOW' as const,
   WORKFLOW_RUN: 'WORKFLOW_RUN' as const,
   WORKFLOW_VERSION: 'WORKFLOW_VERSION' as const
}

export const enumWidgetType = {
   CALENDAR: 'CALENDAR' as const,
   CALL_RECORDING_SUMMARY: 'CALL_RECORDING_SUMMARY' as const,
   CALL_RECORDING_TRANSCRIPT: 'CALL_RECORDING_TRANSCRIPT' as const,
   CHAT: 'CHAT' as const,
   CHAT_THREADS: 'CHAT_THREADS' as const,
   EMAILS: 'EMAILS' as const,
   EMAIL_THREAD: 'EMAIL_THREAD' as const,
   FIELD: 'FIELD' as const,
   FIELDS: 'FIELDS' as const,
   FIELD_RICH_TEXT: 'FIELD_RICH_TEXT' as const,
   FILES: 'FILES' as const,
   FORM_FIELD: 'FORM_FIELD' as const,
   FRONT_COMPONENT: 'FRONT_COMPONENT' as const,
   GRAPH: 'GRAPH' as const,
   IFRAME: 'IFRAME' as const,
   MESSAGE_CAMPAIGN_BODY: 'MESSAGE_CAMPAIGN_BODY' as const,
   MESSAGE_CAMPAIGN_DETAILS: 'MESSAGE_CAMPAIGN_DETAILS' as const,
   NOTES: 'NOTES' as const,
   RECORD_TABLE: 'RECORD_TABLE' as const,
   STANDALONE_RICH_TEXT: 'STANDALONE_RICH_TEXT' as const,
   TASKS: 'TASKS' as const,
   TIMELINE: 'TIMELINE' as const,
   VIEW: 'VIEW' as const,
   WORKFLOW: 'WORKFLOW' as const,
   WORKFLOW_RUN: 'WORKFLOW_RUN' as const,
   WORKFLOW_VERSION: 'WORKFLOW_VERSION' as const
}

export const enumWorkflowActionType = {
   AI_AGENT: 'AI_AGENT' as const,
   CLASSIFY: 'CLASSIFY' as const,
   CODE: 'CODE' as const,
   CREATE_CALENDAR_EVENT: 'CREATE_CALENDAR_EVENT' as const,
   CREATE_RECORD: 'CREATE_RECORD' as const,
   DELAY: 'DELAY' as const,
   DELETE_RECORD: 'DELETE_RECORD' as const,
   DRAFT_EMAIL: 'DRAFT_EMAIL' as const,
   EMPTY: 'EMPTY' as const,
   FILTER: 'FILTER' as const,
   FIND_RECORDS: 'FIND_RECORDS' as const,
   FORM: 'FORM' as const,
   HTTP_REQUEST: 'HTTP_REQUEST' as const,
   IF_ELSE: 'IF_ELSE' as const,
   ITERATOR: 'ITERATOR' as const,
   LOGIC_FUNCTION: 'LOGIC_FUNCTION' as const,
   MCP_TOOL: 'MCP_TOOL' as const,
   PICK_RECORD: 'PICK_RECORD' as const,
   SEND_CHAT_MESSAGE: 'SEND_CHAT_MESSAGE' as const,
   SEND_EMAIL: 'SEND_EMAIL' as const,
   UPDATE_RECORD: 'UPDATE_RECORD' as const,
   UPSERT_RECORD: 'UPSERT_RECORD' as const,
   WAIT_FOR_EVENT: 'WAIT_FOR_EVENT' as const
}

export const enumWorkspaceActivationStatus = {
   ACTIVE: 'ACTIVE' as const,
   CREATED: 'CREATED' as const,
   INACTIVE: 'INACTIVE' as const,
   ONGOING_CREATION: 'ONGOING_CREATION' as const,
   PENDING_CREATION: 'PENDING_CREATION' as const,
   PRE_CREATED: 'PRE_CREATED' as const,
   SUSPENDED: 'SUSPENDED' as const
}

export const enumWorkspaceCompanyEnrichmentOutcome = {
   matched: 'matched' as const,
   transientError: 'transientError' as const,
   unavailable: 'unavailable' as const
}

export const enumWorkspaceDiscoverability = {
   HIDDEN: 'HIDDEN' as const,
   MEMBERS_AND_INVITEES: 'MEMBERS_AND_INVITEES' as const,
   PUBLIC: 'PUBLIC' as const
}

export const enumWorkspaceMemberDateFormatEnum = {
   DAY_FIRST: 'DAY_FIRST' as const,
   MONTH_FIRST: 'MONTH_FIRST' as const,
   SYSTEM: 'SYSTEM' as const,
   YEAR_FIRST: 'YEAR_FIRST' as const
}

export const enumWorkspaceMemberNumberFormatEnum = {
   APOSTROPHE_AND_DOT: 'APOSTROPHE_AND_DOT' as const,
   COMMAS_AND_DOT: 'COMMAS_AND_DOT' as const,
   DOTS_AND_COMMA: 'DOTS_AND_COMMA' as const,
   SPACES_AND_COMMA: 'SPACES_AND_COMMA' as const,
   SYSTEM: 'SYSTEM' as const
}

export const enumWorkspaceMemberTimeFormatEnum = {
   HOUR_12: 'HOUR_12' as const,
   HOUR_24: 'HOUR_24' as const,
   SYSTEM: 'SYSTEM' as const
}

export const enumWorkspacePersonEnrichmentOutcome = {
   matched: 'matched' as const,
   transientError: 'transientError' as const,
   unavailable: 'unavailable' as const
}

export const enumWorkspaceSetupChatOutcome = {
   ALREADY_STARTED: 'ALREADY_STARTED' as const,
   STARTED: 'STARTED' as const,
   UNAVAILABLE: 'UNAVAILABLE' as const
}
