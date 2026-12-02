export default {
    "scalars": [
        1,
        2,
        4,
        9,
        10,
        13,
        15,
        18,
        21,
        32,
        34,
        35,
        42,
        46,
        48,
        55,
        63,
        64,
        65,
        66,
        77,
        85,
        95,
        101,
        114,
        118,
        119,
        121,
        126,
        131,
        134,
        139,
        147,
        148,
        149,
        150,
        152,
        154,
        161,
        163,
        177,
        182,
        185,
        187,
        234,
        235,
        262,
        266,
        267,
        271,
        283,
        289,
        295,
        299,
        302,
        309,
        326,
        328,
        334,
        336,
        349,
        356,
        357,
        358,
        370,
        372,
        390,
        391,
        392,
        393,
        394,
        395,
        397,
        398,
        399,
        402,
        403,
        405,
        408,
        413,
        417,
        426,
        433,
        435,
        438,
        442,
        443,
        448,
        452,
        476,
        478,
        479,
        487,
        498,
        499,
        508,
        513,
        535,
        549,
        550,
        552,
        554,
        580,
        582,
        584,
        652,
        673,
        680,
        682,
        686,
        697,
        711,
        712,
        714,
        715,
        716,
        718,
        719,
        722,
        723,
        724,
        729,
        731,
        734,
        740,
        741,
        742,
        745,
        746
    ],
    "types": {
        "AccessGroupPropagationProgress": {
            "isInProgress": [
                1
            ],
            "remainingRecordCount": [
                2
            ],
            "totalRecordCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "Boolean": {},
        "Int": {},
        "ActivateWorkspaceInput": {
            "displayName": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "String": {},
        "AddAgentChatThreadParticipantsInput": {
            "threadId": [
                580
            ],
            "workspaceMemberIds": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "AddQuerySubscriptionInput": {
            "eventStreamId": [
                4
            ],
            "operationSignature": [
                356
            ],
            "queryId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "Agent": {
            "applicationId": [
                580
            ],
            "avatarColor": [
                4
            ],
            "avatarShape": [
                4
            ],
            "createdAt": [
                235
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "isCustom": [
                1
            ],
            "isPrivate": [
                1
            ],
            "isSystem": [
                1
            ],
            "label": [
                4
            ],
            "modelConfiguration": [
                356
            ],
            "modelId": [
                4
            ],
            "name": [
                4
            ],
            "prompt": [
                4
            ],
            "responseFormat": [
                356
            ],
            "roleId": [
                580
            ],
            "triggers": [
                356
            ],
            "universalIdentifier": [
                580
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatChannel": {
            "applicationId": [
                580
            ],
            "color": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isAccessible": [
                1
            ],
            "isCustom": [
                1
            ],
            "name": [
                4
            ],
            "position": [
                9
            ],
            "roleIds": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "Float": {},
        "AgentChatChannelAssignmentFilter": {},
        "AgentChatChannelRole": {
            "canAccessAllAgentChatChannels": [
                1
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "label": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatChannelSummary": {
            "assignedCount": [
                2
            ],
            "assignedToMeCount": [
                2
            ],
            "channelId": [
                580
            ],
            "doneCount": [
                2
            ],
            "hasUnreadAssignedToMe": [
                1
            ],
            "hasUnreadOpen": [
                1
            ],
            "hasUnreadOpenNeedingYou": [
                1
            ],
            "mentionedCount": [
                2
            ],
            "needsInputCount": [
                2
            ],
            "openCount": [
                2
            ],
            "snoozedCount": [
                2
            ],
            "unassignedCount": [
                2
            ],
            "unreadOpenCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatChannelThreadFilter": {},
        "AgentChatChannelThreadIds": {
            "endCursor": [
                4
            ],
            "hasNextPage": [
                1
            ],
            "threadIds": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatChannelThreadStatus": {},
        "AgentChatDirectMessageUnreadCount": {
            "threadId": [
                580
            ],
            "unreadMessageCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatEvent": {
            "event": [
                356
            ],
            "threadId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatInboxAction": {},
        "AgentChatOpenThreadsSummary": {
            "assignedThreadCount": [
                2
            ],
            "assignedToMeThreadCount": [
                2
            ],
            "hasUnreadAssignedThread": [
                1
            ],
            "hasUnreadDirectMessageThread": [
                1
            ],
            "hasUnreadMentionThread": [
                1
            ],
            "hasUnreadNeedsInputThread": [
                1
            ],
            "hasUnreadOpenThread": [
                1
            ],
            "mentionThreadCount": [
                2
            ],
            "needsInputThreadCount": [
                2
            ],
            "openThreadCount": [
                2
            ],
            "unassignedThreadCount": [
                2
            ],
            "unreadOpenThreadCount": [
                2
            ],
            "unreadTriageThreadCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatThread": {
            "contextWindowTokens": [
                2
            ],
            "conversationSize": [
                2
            ],
            "createdAt": [
                235
            ],
            "deletedAt": [
                235
            ],
            "id": [
                21
            ],
            "isAssistantParticipant": [
                1
            ],
            "title": [
                4
            ],
            "totalCacheReadTokens": [
                2
            ],
            "totalInputCredits": [
                9
            ],
            "totalInputTokens": [
                2
            ],
            "totalOutputCredits": [
                9
            ],
            "totalOutputTokens": [
                2
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "ID": {},
        "AgentChatThreadParticipant": {
            "archivedAt": [
                235
            ],
            "id": [
                580
            ],
            "isSubscribed": [
                1
            ],
            "lastMentionedAt": [
                235
            ],
            "lastReadAt": [
                235
            ],
            "mentionsResolvedAt": [
                235
            ],
            "snoozedUntil": [
                235
            ],
            "threadId": [
                580
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "AgentDailyRunCount": {
            "completedRunCount": [
                2
            ],
            "credits": [
                9
            ],
            "day": [
                4
            ],
            "failedRunCount": [
                2
            ],
            "otherRunCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "AgentIdInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "AgentMessage": {
            "agentId": [
                580
            ],
            "createdAt": [
                235
            ],
            "id": [
                580
            ],
            "isBuiltInAssistant": [
                1
            ],
            "parts": [
                26
            ],
            "processedAt": [
                235
            ],
            "reactions": [
                27
            ],
            "role": [
                4
            ],
            "senderApplicationId": [
                580
            ],
            "senderWorkspaceMemberId": [
                580
            ],
            "status": [
                4
            ],
            "threadId": [
                580
            ],
            "turnId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "AgentMessagePart": {
            "createdAt": [
                235
            ],
            "errorMessage": [
                4
            ],
            "fileFilename": [
                4
            ],
            "fileId": [
                580
            ],
            "fileMediaType": [
                4
            ],
            "fileUrl": [
                4
            ],
            "id": [
                580
            ],
            "messageId": [
                580
            ],
            "orderIndex": [
                2
            ],
            "providerExecuted": [
                1
            ],
            "providerMetadata": [
                356
            ],
            "reasoningContent": [
                4
            ],
            "sourceDocumentFilename": [
                4
            ],
            "sourceDocumentMediaType": [
                4
            ],
            "sourceDocumentSourceId": [
                4
            ],
            "sourceDocumentTitle": [
                4
            ],
            "sourceUrlSourceId": [
                4
            ],
            "sourceUrlTitle": [
                4
            ],
            "sourceUrlUrl": [
                4
            ],
            "state": [
                4
            ],
            "textContent": [
                4
            ],
            "toolCallId": [
                4
            ],
            "toolInput": [
                356
            ],
            "toolName": [
                4
            ],
            "toolOutput": [
                356
            ],
            "type": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AgentMessageReactionSummary": {
            "agentIds": [
                580
            ],
            "emoji": [
                4
            ],
            "hasAssistantReacted": [
                1
            ],
            "workspaceMemberIds": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "AgentRecentRun": {
            "createdAt": [
                235
            ],
            "id": [
                580
            ],
            "status": [
                32
            ],
            "__typename": [
                4
            ]
        },
        "AgentRun": {
            "canReadThread": [
                1
            ],
            "createdAt": [
                235
            ],
            "creatorName": [
                4
            ],
            "creatorSource": [
                4
            ],
            "credits": [
                9
            ],
            "endedAt": [
                235
            ],
            "errorMessage": [
                4
            ],
            "id": [
                580
            ],
            "input": [
                4
            ],
            "inputTokens": [
                2
            ],
            "modelId": [
                4
            ],
            "outputTokens": [
                2
            ],
            "reply": [
                4
            ],
            "startedAt": [
                235
            ],
            "status": [
                32
            ],
            "threadId": [
                580
            ],
            "threadTitle": [
                4
            ],
            "toolNames": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AgentRunInsights": {
            "agentId": [
                580
            ],
            "averageDurationInMs": [
                9
            ],
            "credits": [
                9
            ],
            "dailyRunCounts": [
                23
            ],
            "runCount": [
                2
            ],
            "tokenCount": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "AgentRunSummary": {
            "agentId": [
                580
            ],
            "recentRuns": [
                28
            ],
            "runCountLast14Days": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "AgentTurnStatus": {},
        "AggregateChartConfiguration": {
            "aggregateFieldMetadataId": [
                580
            ],
            "aggregateOperation": [
                34
            ],
            "configurationType": [
                722
            ],
            "description": [
                4
            ],
            "displayDataLabel": [
                1
            ],
            "filter": [
                356
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "label": [
                4
            ],
            "numberFormat": [
                163
            ],
            "prefix": [
                4
            ],
            "ratioAggregateConfig": [
                471
            ],
            "suffix": [
                4
            ],
            "timezone": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AggregateOperations": {},
        "AiChatAssistantMode": {},
        "AiChatAssistantProfile": {
            "avatarColor": [
                4
            ],
            "avatarFace": [
                4
            ],
            "avatarShape": [
                4
            ],
            "displayName": [
                4
            ],
            "isAvatarAnimated": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "AiChatAssistantProfileInput": {
            "avatarColor": [
                4
            ],
            "avatarFace": [
                4
            ],
            "avatarShape": [
                4
            ],
            "displayName": [
                4
            ],
            "isAvatarAnimated": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "AiChatUsage": {
            "consumedValue": [
                121
            ],
            "kind": [
                4
            ],
            "limitValue": [
                121
            ],
            "periodEnd": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "AiChatUserCreditsUsage": {
            "consumedValue": [
                121
            ],
            "limitValue": [
                121
            ],
            "periodEnd": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "AiDataPolicy": {
            "isProductImprovementDataSharingEnabled": [
                1
            ],
            "isZeroDataRetentionRequired": [
                1
            ],
            "requiredDataResidencyRegion": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AiDataPolicyInput": {
            "isProductImprovementDataSharingEnabled": [
                1
            ],
            "isZeroDataRetentionRequired": [
                1
            ],
            "requiredDataResidencyRegion": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AiModelTier": {},
        "AiRunUsage": {
            "inputTokens": [
                2
            ],
            "outputTokens": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "AiSystemPromptPreview": {
            "estimatedTokenCount": [
                2
            ],
            "sections": [
                45
            ],
            "__typename": [
                4
            ]
        },
        "AiSystemPromptSection": {
            "content": [
                4
            ],
            "estimatedTokenCount": [
                2
            ],
            "title": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AllMetadataName": {},
        "Analytics": {
            "success": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "AnalyticsType": {},
        "ApiConfig": {
            "mutationMaximumAffectedRecords": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "ApiKey": {
            "createdAt": [
                235
            ],
            "expiresAt": [
                235
            ],
            "id": [
                580
            ],
            "name": [
                4
            ],
            "revokedAt": [
                235
            ],
            "role": [
                493
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "ApiKeyForRole": {
            "expiresAt": [
                235
            ],
            "id": [
                580
            ],
            "name": [
                4
            ],
            "revokedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "ApiKeyToken": {
            "token": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AppConnection": {
            "accessToken": [
                4
            ],
            "authFailedAt": [
                4
            ],
            "authFailedReason": [
                4
            ],
            "externalAccountId": [
                4
            ],
            "handle": [
                4
            ],
            "id": [
                21
            ],
            "name": [
                4
            ],
            "providerName": [
                4
            ],
            "providerType": [
                4
            ],
            "scope": [
                182
            ],
            "scopes": [
                4
            ],
            "userWorkspaceId": [
                4
            ],
            "visibility": [
                4
            ],
            "workspaceMemberId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AppKeyValue": {
            "key": [
                4
            ],
            "scope": [
                55
            ],
            "value": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "AppKeyValueScope": {},
        "AppMessageAttachmentInput": {
            "fileId": [
                580
            ],
            "label": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AppMessageFolderInput": {
            "externalId": [
                4
            ],
            "isSynced": [
                1
            ],
            "name": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AppMessageInput": {
            "attachments": [
                56
            ],
            "externalId": [
                4
            ],
            "folderExternalIds": [
                4
            ],
            "participants": [
                59
            ],
            "receivedAt": [
                235
            ],
            "subject": [
                4
            ],
            "text": [
                4
            ],
            "threadExternalId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AppMessageParticipantInput": {
            "displayName": [
                4
            ],
            "handle": [
                4
            ],
            "personId": [
                580
            ],
            "role": [
                399
            ],
            "workspaceMemberId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "Application": {
            "agents": [
                7
            ],
            "applicationRegistration": [
                97
            ],
            "applicationRegistrationId": [
                580
            ],
            "applicationVariables": [
                100
            ],
            "autoUpgrade": [
                1
            ],
            "availablePackages": [
                356
            ],
            "canBeUninstalled": [
                1
            ],
            "commandMenuItems": [
                176
            ],
            "content": [
                72
            ],
            "createdAt": [
                235
            ],
            "defaultLogicFunctionRole": [
                493
            ],
            "defaultRoleId": [
                4
            ],
            "description": [
                4
            ],
            "frontComponents": [
                316
            ],
            "functionsBaseUrl": [
                4
            ],
            "grantRoleId": [
                580
            ],
            "grantedIframeMediaPermissions": [
                338
            ],
            "healthCheckLogicFunctionId": [
                580
            ],
            "id": [
                580
            ],
            "isUninstallBlockedByOtherWorkspaceInstallations": [
                1
            ],
            "logicFunctions": [
                369
            ],
            "logoFileId": [
                580
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "objects": [
                419
            ],
            "packageJsonChecksum": [
                4
            ],
            "packageJsonFileId": [
                580
            ],
            "primaryPublicDomainId": [
                580
            ],
            "requestedIframeMediaPermissions": [
                338
            ],
            "requestedRoleId": [
                580
            ],
            "runHealthCheckOnUserPreferences": [
                1
            ],
            "settingsCustomTabFrontComponentId": [
                580
            ],
            "settingsMenuItems": [
                534
            ],
            "universalIdentifier": [
                4
            ],
            "version": [
                4
            ],
            "yarnLockChecksum": [
                4
            ],
            "yarnLockFileId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationAuthorization": {
            "applicationId": [
                580
            ],
            "applicationLogoUrl": [
                4
            ],
            "applicationName": [
                4
            ],
            "applicationUniversalIdentifier": [
                4
            ],
            "createdAt": [
                235
            ],
            "id": [
                580
            ],
            "lastAuthorizedAt": [
                235
            ],
            "lastUsedAt": [
                235
            ],
            "marketplaceAppUniversalIdentifier": [
                4
            ],
            "scopes": [
                4
            ],
            "userId": [
                580
            ],
            "workspaceId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationBillingPrice": {
            "amountCents": [
                2
            ],
            "billingPeriod": [
                64
            ],
            "currency": [
                63
            ],
            "label": [
                4
            ],
            "per": [
                66
            ],
            "type": [
                65
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationBillingPriceCurrency": {},
        "ApplicationBillingPricePeriod": {},
        "ApplicationBillingPriceType": {},
        "ApplicationBillingPriceUnit": {},
        "ApplicationCapabilityGrant": {
            "grantedCapabilities": [
                4
            ],
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationConnectedAccountDTO": {
            "applicationId": [
                580
            ],
            "archivedAt": [
                235
            ],
            "authFailedAt": [
                235
            ],
            "authFailedReason": [
                4
            ],
            "connectionParameters": [
                467
            ],
            "connectionProviderId": [
                580
            ],
            "createdAt": [
                235
            ],
            "handle": [
                4
            ],
            "handleAliases": [
                4
            ],
            "id": [
                580
            ],
            "isOwnedByCurrentUser": [
                1
            ],
            "lastCredentialsRefreshedAt": [
                235
            ],
            "lastSignedInAt": [
                235
            ],
            "name": [
                4
            ],
            "provider": [
                4
            ],
            "scope": [
                182
            ],
            "scopes": [
                4
            ],
            "updatedAt": [
                235
            ],
            "userWorkspaceId": [
                580
            ],
            "visibility": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationConnectedMemberCount": {
            "applicationId": [
                580
            ],
            "connectedMemberCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationConnectionProvider": {
            "applicationId": [
                4
            ],
            "displayName": [
                4
            ],
            "hasConnectionCheck": [
                1
            ],
            "id": [
                580
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "oauth": [
                71
            ],
            "scope": [
                187
            ],
            "type": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationConnectionProviderOAuthConfig": {
            "isClientCredentialsConfigured": [
                1
            ],
            "scopes": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationContent": {
            "agents": [
                73
            ],
            "commandMenuItems": [
                73
            ],
            "connectionProviders": [
                73
            ],
            "fields": [
                73
            ],
            "frontComponents": [
                73
            ],
            "indexes": [
                73
            ],
            "logicFunctions": [
                73
            ],
            "mcpServers": [
                73
            ],
            "navigationMenuItems": [
                73
            ],
            "objects": [
                73
            ],
            "pageLayoutTabs": [
                73
            ],
            "pageLayouts": [
                73
            ],
            "permissionFlags": [
                73
            ],
            "publicAssets": [
                73
            ],
            "roles": [
                73
            ],
            "skills": [
                73
            ],
            "translations": [
                73
            ],
            "viewFields": [
                73
            ],
            "views": [
                73
            ],
            "workflows": [
                73
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationContentItem": {
            "color": [
                4
            ],
            "count": [
                2
            ],
            "description": [
                4
            ],
            "fieldUniversalIdentifier": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                4
            ],
            "label": [
                4
            ],
            "objectUniversalIdentifier": [
                4
            ],
            "parentLabel": [
                4
            ],
            "parentUniversalIdentifier": [
                4
            ],
            "position": [
                9
            ],
            "tag": [
                4
            ],
            "timeoutSeconds": [
                2
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationExport": {
            "application": [
                75
            ],
            "coverage": [
                76
            ],
            "files": [
                78
            ],
            "manifest": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationExportApplication": {
            "displayName": [
                4
            ],
            "sourceType": [
                95
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationExportCoverageEntry": {
            "metadataName": [
                4
            ],
            "reason": [
                4
            ],
            "status": [
                77
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationExportCoverageStatus": {},
        "ApplicationExportFile": {
            "content": [
                4
            ],
            "encoding": [
                4
            ],
            "folder": [
                4
            ],
            "path": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationFileCompletionError": {
            "fileId": [
                580
            ],
            "message": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationFileUploadError": {
            "fileFolder": [
                309
            ],
            "filePath": [
                4
            ],
            "message": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationFileUploadRequestInput": {
            "fileFolder": [
                309
            ],
            "filePath": [
                4
            ],
            "size": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationFileUploadTarget": {
            "contentType": [
                4
            ],
            "expiresAt": [
                235
            ],
            "fileFolder": [
                309
            ],
            "fileId": [
                580
            ],
            "filePath": [
                4
            ],
            "uploadUrl": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationHealthCheckAction": {
            "label": [
                4
            ],
            "location": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationHealthCheckResult": {
            "action": [
                83
            ],
            "description": [
                4
            ],
            "status": [
                85
            ],
            "title": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationHealthStatus": {},
        "ApplicationMonitoring": {
            "activity": [
                87
            ],
            "bucketSizeInSeconds": [
                2
            ],
            "creditUsage": [
                88
            ],
            "creditsUsed": [
                9
            ],
            "failedRunCount": [
                2
            ],
            "functions": [
                89
            ],
            "issues": [
                90
            ],
            "lifecycle": [
                91
            ],
            "lifecycleFailureCount": [
                2
            ],
            "lookbackInHours": [
                2
            ],
            "periodEnd": [
                235
            ],
            "periodStart": [
                235
            ],
            "rateLimitEventCount": [
                2
            ],
            "runCount": [
                2
            ],
            "versions": [
                92
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationMonitoringActivityBucket": {
            "bucketStart": [
                235
            ],
            "errorCount": [
                2
            ],
            "rateLimitedJobCount": [
                2
            ],
            "rateLimitedRequestCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationMonitoringCreditBucket": {
            "bucketStart": [
                235
            ],
            "creditsUsed": [
                9
            ],
            "operationLabel": [
                4
            ],
            "operationType": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationMonitoringFunction": {
            "failedRunCount": [
                2
            ],
            "logicFunctionName": [
                4
            ],
            "p95DurationMs": [
                9
            ],
            "runCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationMonitoringIssue": {
            "affectedInstallCount": [
                2
            ],
            "errorCode": [
                4
            ],
            "eventCount": [
                2
            ],
            "lastSeenAt": [
                235
            ],
            "level": [
                4
            ],
            "logicFunctionName": [
                4
            ],
            "source": [
                4
            ],
            "versions": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationMonitoringLifecycleBucket": {
            "bucketStart": [
                235
            ],
            "failedCount": [
                2
            ],
            "installCount": [
                2
            ],
            "uninstallCount": [
                2
            ],
            "upgradeCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationMonitoringVersion": {
            "activeInstallCount": [
                2
            ],
            "failedRunCount": [
                2
            ],
            "runCount": [
                2
            ],
            "version": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationPreferences": {
            "applicationId": [
                580
            ],
            "connectionProviders": [
                70
            ],
            "settingsMenuItems": [
                534
            ],
            "variables": [
                685
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistration": {
            "createdAt": [
                235
            ],
            "galleryImagesUrls": [
                4
            ],
            "id": [
                580
            ],
            "isConfigured": [
                1
            ],
            "isListed": [
                1
            ],
            "isPreInstalled": [
                1
            ],
            "latestAvailableVersion": [
                4
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "oAuthClientId": [
                4
            ],
            "oAuthRedirectUris": [
                4
            ],
            "oAuthScopes": [
                4
            ],
            "ownerWorkspaceId": [
                580
            ],
            "sourcePackage": [
                4
            ],
            "sourceType": [
                95
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistrationSourceType": {},
        "ApplicationRegistrationStats": {
            "activeInstalls": [
                2
            ],
            "autoUpdateEnabled": [
                2
            ],
            "creditsUsedBreakdown": [
                232
            ],
            "mostInstalledVersion": [
                4
            ],
            "suspendedInstalls": [
                2
            ],
            "totalCreditsUsed": [
                9
            ],
            "versionDistribution": [
                695
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistrationSummary": {
            "id": [
                580
            ],
            "latestAvailableVersion": [
                4
            ],
            "logoUrl": [
                4
            ],
            "sourceType": [
                95
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistrationVariable": {
            "createdAt": [
                235
            ],
            "description": [
                4
            ],
            "id": [
                580
            ],
            "isDeprecated": [
                1
            ],
            "isFilled": [
                1
            ],
            "isRequired": [
                1
            ],
            "isSecret": [
                1
            ],
            "key": [
                4
            ],
            "options": [
                356
            ],
            "type": [
                4
            ],
            "updatedAt": [
                235
            ],
            "value": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationTokenPair": {
            "applicationAccessToken": [
                106
            ],
            "applicationRefreshToken": [
                106
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationVariable": {
            "description": [
                4
            ],
            "id": [
                580
            ],
            "isDeprecated": [
                1
            ],
            "isRequired": [
                1
            ],
            "isSecret": [
                1
            ],
            "key": [
                4
            ],
            "label": [
                4
            ],
            "options": [
                356
            ],
            "scope": [
                101
            ],
            "type": [
                4
            ],
            "value": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationVariableScope": {},
        "ApprovedAccessDomain": {
            "createdAt": [
                235
            ],
            "domain": [
                4
            ],
            "id": [
                580
            ],
            "isValidated": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "ArchiveInboxThreadInput": {
            "threadId": [
                580
            ],
            "workspaceMemberIds": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "AuthBypassProviders": {
            "google": [
                1
            ],
            "microsoft": [
                1
            ],
            "password": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "AuthProviders": {
            "google": [
                1
            ],
            "magicLink": [
                1
            ],
            "microsoft": [
                1
            ],
            "password": [
                1
            ],
            "sso": [
                512
            ],
            "__typename": [
                4
            ]
        },
        "AuthToken": {
            "expiresAt": [
                235
            ],
            "token": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AuthTokenPair": {
            "accessOrWorkspaceAgnosticToken": [
                106
            ],
            "refreshToken": [
                106
            ],
            "__typename": [
                4
            ]
        },
        "AuthTokens": {
            "tokens": [
                107
            ],
            "__typename": [
                4
            ]
        },
        "AuthorizeApp": {
            "redirectUrl": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AutocompleteResult": {
            "placeId": [
                4
            ],
            "text": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AvailableWorkspace": {
            "displayName": [
                4
            ],
            "id": [
                580
            ],
            "inviteHash": [
                4
            ],
            "loginToken": [
                4
            ],
            "logo": [
                4
            ],
            "personalInviteToken": [
                4
            ],
            "sso": [
                511
            ],
            "workspaceUrls": [
                747
            ],
            "__typename": [
                4
            ]
        },
        "AvailableWorkspaces": {
            "availableWorkspacesForSignIn": [
                111
            ],
            "availableWorkspacesForSignUp": [
                111
            ],
            "__typename": [
                4
            ]
        },
        "AvailableWorkspacesAndAccessTokens": {
            "availableWorkspaces": [
                112
            ],
            "tokens": [
                107
            ],
            "__typename": [
                4
            ]
        },
        "AxisNameDisplay": {},
        "BarChartConfiguration": {
            "aggregateFieldMetadataId": [
                580
            ],
            "aggregateOperation": [
                34
            ],
            "axisNameDisplay": [
                114
            ],
            "color": [
                4
            ],
            "configurationType": [
                722
            ],
            "description": [
                4
            ],
            "displayDataLabel": [
                1
            ],
            "displayLegend": [
                1
            ],
            "filter": [
                356
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "groupMode": [
                118
            ],
            "isCumulative": [
                1
            ],
            "layout": [
                119
            ],
            "numberFormat": [
                163
            ],
            "omitNullValues": [
                1
            ],
            "primaryAxisDateGranularity": [
                433
            ],
            "primaryAxisGroupByFieldMetadataId": [
                580
            ],
            "primaryAxisGroupBySubFieldName": [
                4
            ],
            "primaryAxisManualSortOrder": [
                4
            ],
            "primaryAxisOrderBy": [
                334
            ],
            "rangeMax": [
                9
            ],
            "rangeMin": [
                9
            ],
            "secondaryAxisGroupByDateGranularity": [
                433
            ],
            "secondaryAxisGroupByFieldMetadataId": [
                580
            ],
            "secondaryAxisGroupBySubFieldName": [
                4
            ],
            "secondaryAxisManualSortOrder": [
                4
            ],
            "secondaryAxisOrderBy": [
                334
            ],
            "splitMultiValueFields": [
                1
            ],
            "timezone": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "BarChartData": {
            "data": [
                356
            ],
            "formattedToRawLookup": [
                356
            ],
            "groupMode": [
                118
            ],
            "hasTooManyGroups": [
                1
            ],
            "indexBy": [
                4
            ],
            "keys": [
                4
            ],
            "layout": [
                119
            ],
            "series": [
                120
            ],
            "showDataLabels": [
                1
            ],
            "showLegend": [
                1
            ],
            "xAxisLabel": [
                4
            ],
            "yAxisLabel": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "BarChartDataInput": {
            "configuration": [
                356
            ],
            "objectMetadataId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "BarChartGroupMode": {},
        "BarChartLayout": {},
        "BarChartSeries": {
            "key": [
                4
            ],
            "label": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "BigInt": {},
        "Billing": {
            "billingUrl": [
                4
            ],
            "isBillingEnabled": [
                1
            ],
            "stripePublishableKey": [
                4
            ],
            "trialPeriods": [
                143
            ],
            "__typename": [
                4
            ]
        },
        "BillingCustomer": {
            "hasPaymentMethod": [
                1
            ],
            "id": [
                580
            ],
            "stripeCustomerEmail": [
                4
            ],
            "userCreditsFallback": [
                686
            ],
            "__typename": [
                4
            ]
        },
        "BillingEndTrialPeriod": {
            "billingPortalUrl": [
                4
            ],
            "billingSubscriptions": [
                138
            ],
            "currentBillingSubscription": [
                138
            ],
            "hasPaymentMethod": [
                1
            ],
            "status": [
                550
            ],
            "__typename": [
                4
            ]
        },
        "BillingEntitlement": {
            "key": [
                126
            ],
            "value": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "BillingEntitlementKey": {},
        "BillingLicensedProduct": {
            "description": [
                4
            ],
            "images": [
                4
            ],
            "metadata": [
                135
            ],
            "name": [
                4
            ],
            "prices": [
                132
            ],
            "__typename": [
                4
            ]
        },
        "BillingPartnerCode": {
            "isEditable": [
                1
            ],
            "partnerCode": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "BillingPaymentIntent": {
            "clientSecret": [
                4
            ],
            "paymentIntentType": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "BillingPlan": {
            "baseProducts": [
                127
            ],
            "downgradePlanKeys": [
                131
            ],
            "isCheckoutDefault": [
                1
            ],
            "isSellable": [
                1
            ],
            "planKey": [
                131
            ],
            "resourceCreditProducts": [
                127
            ],
            "upgradePlanKeys": [
                131
            ],
            "__typename": [
                4
            ]
        },
        "BillingPlanKey": {},
        "BillingPriceLicensed": {
            "creditAmount": [
                9
            ],
            "isSellable": [
                1
            ],
            "recurringInterval": [
                549
            ],
            "stripePriceId": [
                4
            ],
            "unitAmount": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "BillingProduct": {
            "description": [
                4
            ],
            "images": [
                4
            ],
            "metadata": [
                135
            ],
            "name": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "BillingProductKey": {},
        "BillingProductMetadata": {
            "isLegacy": [
                4
            ],
            "planKey": [
                131
            ],
            "productKey": [
                134
            ],
            "__typename": [
                4
            ]
        },
        "BillingResourceCreditUsage": {
            "periodEnd": [
                235
            ],
            "periodStart": [
                235
            ],
            "productKey": [
                134
            ],
            "unitPriceCents": [
                9
            ],
            "userCreditsUsed": [
                9
            ],
            "workspaceCreditsExtraGranted": [
                9
            ],
            "workspaceCreditsGranted": [
                9
            ],
            "workspaceCreditsGrantedForSeats": [
                9
            ],
            "workspaceCreditsSeats": [
                2
            ],
            "workspaceCreditsTotalGranted": [
                9
            ],
            "workspaceCreditsUsed": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "BillingSession": {
            "url": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "BillingSubscription": {
            "billingSubscriptionItems": [
                140
            ],
            "cancelAt": [
                235
            ],
            "collectionMethod": [
                139
            ],
            "currentPeriodEnd": [
                235
            ],
            "hasUserCredits": [
                1
            ],
            "id": [
                580
            ],
            "interval": [
                549
            ],
            "metadata": [
                356
            ],
            "phases": [
                141
            ],
            "status": [
                550
            ],
            "__typename": [
                4
            ]
        },
        "BillingSubscriptionCollectionMethod": {},
        "BillingSubscriptionItem": {
            "applicationLogoUrl": [
                4
            ],
            "applicationName": [
                4
            ],
            "applicationPricePer": [
                66
            ],
            "billingProduct": [
                133
            ],
            "creditAmount": [
                9
            ],
            "hasReachedCurrentPeriodCap": [
                1
            ],
            "id": [
                580
            ],
            "quantity": [
                9
            ],
            "stripePriceId": [
                4
            ],
            "unitAmount": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "BillingSubscriptionSchedulePhase": {
            "end_date": [
                9
            ],
            "items": [
                142
            ],
            "start_date": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "BillingSubscriptionSchedulePhaseItem": {
            "price": [
                4
            ],
            "quantity": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "BillingTrialPeriod": {
            "duration": [
                9
            ],
            "isCreditCardRequired": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "BillingUpdate": {
            "billingSubscriptions": [
                138
            ],
            "currentBillingSubscription": [
                138
            ],
            "__typename": [
                4
            ]
        },
        "BooleanFieldComparison": {
            "is": [
                1
            ],
            "isNot": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "CalendarChannel": {
            "connectedAccount": [
                181
            ],
            "connectedAccountId": [
                580
            ],
            "contactAutoCreationPolicy": [
                147
            ],
            "createdAt": [
                235
            ],
            "excludePrivateEvents": [
                1
            ],
            "handle": [
                4
            ],
            "id": [
                580
            ],
            "isContactAutoCreationEnabled": [
                1
            ],
            "isSyncEnabled": [
                1
            ],
            "syncStage": [
                148
            ],
            "syncStageStartedAt": [
                235
            ],
            "syncStatus": [
                149
            ],
            "syncedAt": [
                235
            ],
            "throttleFailureCount": [
                9
            ],
            "updatedAt": [
                235
            ],
            "visibility": [
                150
            ],
            "__typename": [
                4
            ]
        },
        "CalendarChannelContactAutoCreationPolicy": {},
        "CalendarChannelSyncStage": {},
        "CalendarChannelSyncStatus": {},
        "CalendarChannelVisibility": {},
        "CalendarConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "CalendarEventRecurrenceFrequency": {},
        "CalendarEventRecurrenceInput": {
            "daysOfWeek": [
                154
            ],
            "endDate": [
                4
            ],
            "endOccurrenceCount": [
                2
            ],
            "frequency": [
                152
            ],
            "interval": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "CalendarEventRecurrenceWeekday": {},
        "CallRecordingSummaryConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "CallRecordingTranscriptConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "CampaignAudiencePreviewDTO": {
            "duplicateEmails": [
                2
            ],
            "globallyUnsubscribed": [
                2
            ],
            "hardSuppressed": [
                2
            ],
            "sendable": [
                2
            ],
            "topicUnsubscribed": [
                2
            ],
            "totalMembers": [
                2
            ],
            "trackingRefused": [
                2
            ],
            "withoutEmail": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "CancelMessageCampaignInput": {
            "campaignId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CancelMessageCampaignOutputDTO": {
            "campaignId": [
                4
            ],
            "canceledMessageCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "Captcha": {
            "provider": [
                161
            ],
            "siteKey": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CaptchaDriverType": {},
        "ChannelSyncSuccess": {
            "success": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "ChartNumberFormat": {},
        "ChatConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "ChatStreamCatchupChunks": {
            "chunks": [
                356
            ],
            "error": [
                166
            ],
            "maxSeq": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "ChatStreamError": {
            "code": [
                4
            ],
            "message": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ChatThreadsConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "CheckUserExist": {
            "availableWorkspacesCount": [
                9
            ],
            "exists": [
                1
            ],
            "isEmailVerified": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "ClaimableApplicationRegistration": {
            "author": [
                4
            ],
            "description": [
                4
            ],
            "id": [
                4
            ],
            "isOwned": [
                1
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "sourcePackage": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ClientAiEvaluationModelConfig": {
            "description": [
                4
            ],
            "inputCostPerMillionTokens": [
                9
            ],
            "isAvailable": [
                1
            ],
            "isDeprecated": [
                1
            ],
            "label": [
                4
            ],
            "maxCriteriaPerQuestion": [
                9
            ],
            "maxScoreLevels": [
                9
            ],
            "medianLatencyMs": [
                9
            ],
            "modelId": [
                4
            ],
            "outputCostPerMillionTokens": [
                9
            ],
            "providerLabel": [
                4
            ],
            "supportedQuestionTypes": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ClientAiModelConfig": {
            "contextWindowTokens": [
                9
            ],
            "costPerTask": [
                9
            ],
            "dataResidency": [
                4
            ],
            "effort": [
                4
            ],
            "efforts": [
                4
            ],
            "inputCostPerMillionTokens": [
                9
            ],
            "intelligenceIndex": [
                9
            ],
            "isBenchmarkInherited": [
                1
            ],
            "isDeprecated": [
                1
            ],
            "label": [
                4
            ],
            "maxOutputTokens": [
                9
            ],
            "modelFamily": [
                413
            ],
            "modelFamilyLabel": [
                4
            ],
            "modelId": [
                4
            ],
            "nativeCapabilities": [
                415
            ],
            "outputCostPerMillionTokens": [
                9
            ],
            "outputTokensPerSecond": [
                9
            ],
            "providerLabel": [
                4
            ],
            "providerName": [
                4
            ],
            "sdkPackage": [
                4
            ],
            "zeroDataRetention": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "ClientAiModelTierConfig": {
            "isZeroDataRetentionRequired": [
                1
            ],
            "modelId": [
                4
            ],
            "requiredDataResidencyRegion": [
                4
            ],
            "tier": [
                42
            ],
            "__typename": [
                4
            ]
        },
        "ClientConfig": {
            "aiEvaluationModels": [
                170
            ],
            "aiModelTiers": [
                172
            ],
            "aiModels": [
                171
            ],
            "allowRequestsToTwentyIcons": [
                1
            ],
            "analyticsEnabled": [
                1
            ],
            "api": [
                49
            ],
            "appVersion": [
                4
            ],
            "authProviders": [
                105
            ],
            "billing": [
                122
            ],
            "calendarBookingPageId": [
                4
            ],
            "canManageFeatureFlags": [
                1
            ],
            "captcha": [
                160
            ],
            "defaultSubdomain": [
                4
            ],
            "enterpriseInstanceType": [
                4
            ],
            "frontDomain": [
                4
            ],
            "isAttachmentPreviewEnabled": [
                1
            ],
            "isClickHouseConfigured": [
                1
            ],
            "isCloudflareIntegrationEnabled": [
                1
            ],
            "isCompanyEnrichmentEnabled": [
                1
            ],
            "isConfigVariablesInDbEnabled": [
                1
            ],
            "isCookieSessionEnabled": [
                1
            ],
            "isEmailVerificationRequired": [
                1
            ],
            "isEmailingDomainInDemoMode": [
                1
            ],
            "isGoogleCalendarEnabled": [
                1
            ],
            "isGoogleMessagingEnabled": [
                1
            ],
            "isImapSmtpCaldavEnabled": [
                1
            ],
            "isMicrosoftCalendarEnabled": [
                1
            ],
            "isMicrosoftMessagingEnabled": [
                1
            ],
            "isMultiWorkspaceEnabled": [
                1
            ],
            "isOnboardingAiChatEnabled": [
                1
            ],
            "isWorkspaceSchemaDDLLocked": [
                1
            ],
            "maintenance": [
                174
            ],
            "publicFeatureFlags": [
                465
            ],
            "publicFunctionDomain": [
                4
            ],
            "sentry": [
                532
            ],
            "serverUrl": [
                4
            ],
            "signInPrefilled": [
                1
            ],
            "support": [
                551
            ],
            "webPushVapidPublicKey": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ClientConfigMaintenanceMode": {
            "endAt": [
                235
            ],
            "link": [
                4
            ],
            "startAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "CollectionHash": {
            "collectionName": [
                46
            ],
            "hash": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CommandMenuItem": {
            "applicationId": [
                580
            ],
            "availabilityCoreObjectName": [
                4
            ],
            "availabilityObjectMetadataId": [
                580
            ],
            "availabilityType": [
                177
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalPinnedExpression": [
                4
            ],
            "coreWorkflowVersionId": [
                580
            ],
            "createdAt": [
                235
            ],
            "engineComponentKey": [
                271
            ],
            "frontComponent": [
                316
            ],
            "frontComponentId": [
                580
            ],
            "hotKeys": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "isPinned": [
                1
            ],
            "label": [
                4
            ],
            "navigationTargetObjectMetadataId": [
                580
            ],
            "pageLayoutId": [
                580
            ],
            "payload": [
                178
            ],
            "position": [
                9
            ],
            "shortLabel": [
                4
            ],
            "universalIdentifier": [
                580
            ],
            "updatedAt": [
                235
            ],
            "workflowVersionId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CommandMenuItemAvailabilityType": {},
        "CommandMenuItemPayload": {
            "on_ObjectMetadataCommandMenuItemPayload": [
                425
            ],
            "on_PathCommandMenuItemPayload": [
                450
            ],
            "__typename": [
                4
            ]
        },
        "CompleteApplicationFileUploadsResult": {
            "errors": [
                79
            ],
            "files": [
                307
            ],
            "__typename": [
                4
            ]
        },
        "ConnectApplicationWithApiKeyInput": {
            "apiKey": [
                4
            ],
            "applicationId": [
                580
            ],
            "providerName": [
                4
            ],
            "reconnectingConnectedAccountId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ConnectedAccountPublicDTO": {
            "applicationId": [
                580
            ],
            "archivedAt": [
                235
            ],
            "authFailedAt": [
                235
            ],
            "authFailedReason": [
                4
            ],
            "connectionParameters": [
                467
            ],
            "connectionProviderId": [
                580
            ],
            "createdAt": [
                235
            ],
            "handle": [
                4
            ],
            "handleAliases": [
                4
            ],
            "id": [
                580
            ],
            "lastCredentialsRefreshedAt": [
                235
            ],
            "lastSignedInAt": [
                235
            ],
            "name": [
                4
            ],
            "provider": [
                4
            ],
            "scope": [
                182
            ],
            "scopes": [
                4
            ],
            "updatedAt": [
                235
            ],
            "userWorkspaceId": [
                580
            ],
            "visibility": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ConnectedAccountScope": {},
        "ConnectedImapSmtpCaldavAccount": {
            "connectionParameters": [
                341
            ],
            "handle": [
                4
            ],
            "id": [
                580
            ],
            "provider": [
                4
            ],
            "userWorkspaceId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ConnectionCheckResult": {
            "connectedAccountId": [
                580
            ],
            "result": [
                84
            ],
            "__typename": [
                4
            ]
        },
        "ConnectionCursor": {},
        "ConnectionParametersInput": {
            "connectionSecurity": [
                262
            ],
            "host": [
                4
            ],
            "password": [
                4
            ],
            "port": [
                9
            ],
            "username": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ConnectionProviderScope": {},
        "CreateAgentChatChannelInput": {
            "color": [
                4
            ],
            "icon": [
                4
            ],
            "name": [
                4
            ],
            "roleIds": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateAgentInput": {
            "avatarColor": [
                4
            ],
            "avatarShape": [
                4
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "isPrivate": [
                1
            ],
            "label": [
                4
            ],
            "modelConfiguration": [
                356
            ],
            "modelId": [
                4
            ],
            "name": [
                4
            ],
            "prompt": [
                4
            ],
            "responseFormat": [
                356
            ],
            "roleId": [
                580
            ],
            "triggers": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "CreateApiKeyInput": {
            "expiresAt": [
                4
            ],
            "name": [
                4
            ],
            "revokedAt": [
                4
            ],
            "roleId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateAppMessageChannelInput": {
            "connectedAccountId": [
                580
            ],
            "displayName": [
                4
            ],
            "handle": [
                4
            ],
            "messagingProviderUniversalIdentifier": [
                580
            ],
            "participantHandleFieldUniversalIdentifier": [
                580
            ],
            "visibility": [
                395
            ],
            "__typename": [
                4
            ]
        },
        "CreateApplicationFileUploadsResult": {
            "errors": [
                80
            ],
            "targets": [
                82
            ],
            "__typename": [
                4
            ]
        },
        "CreateApplicationRegistration": {
            "applicationRegistration": [
                94
            ],
            "clientSecret": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreateApplicationRegistrationInput": {
            "name": [
                4
            ],
            "oAuthRedirectUris": [
                4
            ],
            "oAuthScopes": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreateApprovedAccessDomainInput": {
            "domain": [
                4
            ],
            "email": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreateCalendarEventInput": {
            "addConferencing": [
                1
            ],
            "attendees": [
                4
            ],
            "connectedAccountId": [
                4
            ],
            "description": [
                4
            ],
            "endsAt": [
                4
            ],
            "isFullDay": [
                1
            ],
            "location": [
                4
            ],
            "recurrence": [
                153
            ],
            "sendInvitations": [
                1
            ],
            "startsAt": [
                4
            ],
            "timeZone": [
                4
            ],
            "title": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreateCalendarEventOutput": {
            "calendarEventId": [
                4
            ],
            "conferenceLink": [
                4
            ],
            "error": [
                4
            ],
            "iCalUid": [
                4
            ],
            "success": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "CreateCommandMenuItemInput": {
            "availabilityCoreObjectName": [
                4
            ],
            "availabilityObjectMetadataId": [
                580
            ],
            "availabilityType": [
                177
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalPinnedExpression": [
                4
            ],
            "coreWorkflowVersionId": [
                580
            ],
            "engineComponentKey": [
                271
            ],
            "frontComponentId": [
                580
            ],
            "hotKeys": [
                4
            ],
            "icon": [
                4
            ],
            "isPinned": [
                1
            ],
            "label": [
                4
            ],
            "navigationTargetObjectMetadataId": [
                580
            ],
            "pageLayoutId": [
                580
            ],
            "payload": [
                356
            ],
            "position": [
                9
            ],
            "shortLabel": [
                4
            ],
            "workflowVersionId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateEmailGroupChannelInput": {
            "displayName": [
                4
            ],
            "handle": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreateEmailGroupChannelOutput": {
            "forwardingAddress": [
                4
            ],
            "messageChannel": [
                389
            ],
            "__typename": [
                4
            ]
        },
        "CreateEmailingDomainInput": {
            "domain": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreateFieldInput": {
            "defaultValue": [
                356
            ],
            "description": [
                4
            ],
            "formula": [
                356
            ],
            "icon": [
                4
            ],
            "isActive": [
                1
            ],
            "isAuditLogged": [
                1
            ],
            "isLabelSyncedWithName": [
                1
            ],
            "isNullable": [
                1
            ],
            "isRemoteCreation": [
                1
            ],
            "isSearchable": [
                1
            ],
            "isSystem": [
                1
            ],
            "isUIEditable": [
                1
            ],
            "isUIReadOnly": [
                1
            ],
            "isUnique": [
                1
            ],
            "label": [
                4
            ],
            "morphRelationsCreationPayload": [
                356
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                580
            ],
            "options": [
                356
            ],
            "relationCreationPayload": [
                356
            ],
            "settings": [
                356
            ],
            "type": [
                302
            ],
            "__typename": [
                4
            ]
        },
        "CreateFrontComponentInput": {
            "builtComponentChecksum": [
                4
            ],
            "builtComponentPath": [
                4
            ],
            "componentName": [
                4
            ],
            "description": [
                4
            ],
            "id": [
                580
            ],
            "name": [
                4
            ],
            "sourceComponentPath": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreateIndexFieldInput": {
            "fieldMetadataId": [
                580
            ],
            "subFieldName": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreateIndexInput": {
            "fields": [
                204
            ],
            "indexType": [
                349
            ],
            "objectMetadataId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateLogicFunctionFromSourceInput": {
            "cronTriggerSettings": [
                356
            ],
            "databaseEventTriggerSettings": [
                356
            ],
            "description": [
                4
            ],
            "httpRouteTriggerSettings": [
                356
            ],
            "id": [
                580
            ],
            "name": [
                4
            ],
            "serverRouteTriggerSettings": [
                356
            ],
            "source": [
                356
            ],
            "timeoutSeconds": [
                9
            ],
            "toolTriggerSettings": [
                356
            ],
            "universalIdentifier": [
                580
            ],
            "workflowActionTriggerSettings": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "CreateMcpServerInput": {
            "connectionProviderId": [
                580
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "label": [
                4
            ],
            "name": [
                4
            ],
            "signInScope": [
                187
            ],
            "url": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreateMessageSuppressionInput": {
            "emailAddress": [
                4
            ],
            "unsubscribeTopicId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateNavigationMenuItemInput": {
            "agentChatChannelId": [
                580
            ],
            "agentId": [
                580
            ],
            "builtInSectionKey": [
                4
            ],
            "color": [
                4
            ],
            "folderId": [
                580
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "link": [
                4
            ],
            "name": [
                4
            ],
            "nativePageKey": [
                4
            ],
            "pageLayoutId": [
                580
            ],
            "parentId": [
                580
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                580
            ],
            "targetRecordId": [
                580
            ],
            "type": [
                417
            ],
            "userWorkspaceId": [
                580
            ],
            "viewId": [
                580
            ],
            "visibleItemLimit": [
                2
            ],
            "workflowId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateObjectInput": {
            "color": [
                4
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "isLabelSyncedWithName": [
                1
            ],
            "isRemote": [
                1
            ],
            "labelPlural": [
                4
            ],
            "labelSingular": [
                4
            ],
            "namePlural": [
                4
            ],
            "nameSingular": [
                4
            ],
            "primaryKeyColumnType": [
                4
            ],
            "primaryKeyFieldMetadataSettings": [
                356
            ],
            "shortcut": [
                4
            ],
            "skipNameField": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "CreateOneFieldMetadataInput": {
            "field": [
                202
            ],
            "__typename": [
                4
            ]
        },
        "CreateOneIndexInput": {
            "index": [
                205
            ],
            "__typename": [
                4
            ]
        },
        "CreateOneObjectInput": {
            "object": [
                210
            ],
            "__typename": [
                4
            ]
        },
        "CreatePageLayoutInput": {
            "name": [
                4
            ],
            "objectMetadataId": [
                580
            ],
            "type": [
                443
            ],
            "__typename": [
                4
            ]
        },
        "CreatePageLayoutTabInput": {
            "layoutMode": [
                442
            ],
            "pageLayoutId": [
                580
            ],
            "position": [
                9
            ],
            "title": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreatePageLayoutWidgetInput": {
            "conditionalAvailability": [
                356
            ],
            "configuration": [
                356
            ],
            "objectMetadataId": [
                580
            ],
            "pageLayoutTabId": [
                580
            ],
            "position": [
                356
            ],
            "title": [
                4
            ],
            "type": [
                723
            ],
            "__typename": [
                4
            ]
        },
        "CreateRecordExportInput": {
            "fieldMetadataIds": [
                580
            ],
            "filter": [
                356
            ],
            "objectMetadataId": [
                580
            ],
            "orderBy": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "CreateRelatedRecordPathInput": {
            "firstFieldMetadataId": [
                580
            ],
            "isInherent": [
                1
            ],
            "objectMetadataId": [
                580
            ],
            "secondFieldMetadataId": [
                580
            ],
            "thirdFieldMetadataId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateRoleInput": {
            "canAccessAllAgentChatChannels": [
                1
            ],
            "canAccessAllTools": [
                1
            ],
            "canBeAssignedToAgents": [
                1
            ],
            "canBeAssignedToApiKeys": [
                1
            ],
            "canBeAssignedToUsers": [
                1
            ],
            "canDestroyAllObjectRecords": [
                1
            ],
            "canReadAllObjectRecords": [
                1
            ],
            "canSoftDeleteAllObjectRecords": [
                1
            ],
            "canUpdateAllObjectRecords": [
                1
            ],
            "canUpdateAllSettings": [
                1
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                4
            ],
            "label": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreateSkillInput": {
            "content": [
                4
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "label": [
                4
            ],
            "name": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreateUnsubscribeTopicInput": {
            "description": [
                4
            ],
            "name": [
                4
            ],
            "visibility": [
                584
            ],
            "__typename": [
                4
            ]
        },
        "CreateUsageLimitInput": {
            "burstValue": [
                121
            ],
            "limitKind": [
                4
            ],
            "limitValue": [
                121
            ],
            "operationType": [
                673
            ],
            "periodCount": [
                2
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                680
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                682
            ],
            "__typename": [
                4
            ]
        },
        "CreateValidationRuleInput": {
            "description": [
                4
            ],
            "errorFieldMetadataId": [
                580
            ],
            "expression": [
                4
            ],
            "icon": [
                4
            ],
            "isActive": [
                1
            ],
            "message": [
                4
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFieldGroupInput": {
            "id": [
                580
            ],
            "isVisible": [
                1
            ],
            "name": [
                4
            ],
            "position": [
                9
            ],
            "viewId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFieldInput": {
            "aggregateOperation": [
                34
            ],
            "fieldMetadataId": [
                580
            ],
            "id": [
                580
            ],
            "isCanonical": [
                1
            ],
            "isVisible": [
                1
            ],
            "label": [
                4
            ],
            "position": [
                9
            ],
            "relationScope": [
                706
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "size": [
                9
            ],
            "viewFieldGroupId": [
                580
            ],
            "viewId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFilterGroupInput": {
            "id": [
                580
            ],
            "logicalOperator": [
                711
            ],
            "parentViewFilterGroupId": [
                580
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "viewId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFilterInput": {
            "fieldMetadataId": [
                580
            ],
            "id": [
                580
            ],
            "operand": [
                712
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "subFieldName": [
                4
            ],
            "value": [
                356
            ],
            "viewFilterGroupId": [
                580
            ],
            "viewId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewGroupInput": {
            "fieldValue": [
                4
            ],
            "id": [
                580
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "viewId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewInput": {
            "anyFieldFilterValue": [
                4
            ],
            "calendarEndFieldMetadataId": [
                580
            ],
            "calendarFieldMetadataId": [
                580
            ],
            "calendarLayout": [
                697
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isCompact": [
                1
            ],
            "isPrivate": [
                1
            ],
            "kanbanAggregateOperation": [
                34
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                580
            ],
            "kanbanColumnWidth": [
                2
            ],
            "key": [
                714
            ],
            "listPinnedFieldMetadataId": [
                580
            ],
            "mainGroupByFieldMetadataId": [
                580
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                580
            ],
            "openRecordIn": [
                715
            ],
            "position": [
                9
            ],
            "presetFilter": [
                716
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                719
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewSortInput": {
            "direction": [
                718
            ],
            "fieldMetadataId": [
                580
            ],
            "id": [
                580
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "subFieldName": [
                4
            ],
            "viewId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "CreateWebhookInput": {
            "description": [
                4
            ],
            "id": [
                580
            ],
            "operations": [
                4
            ],
            "roleId": [
                580
            ],
            "secret": [
                4
            ],
            "targetUrl": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreditUsedItem": {
            "creditsUsed": [
                9
            ],
            "icon": [
                4
            ],
            "label": [
                4
            ],
            "operation": [
                673
            ],
            "resource": [
                680
            ],
            "__typename": [
                4
            ]
        },
        "CursorPaging": {
            "after": [
                185
            ],
            "before": [
                185
            ],
            "first": [
                2
            ],
            "last": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "DatabaseEventAction": {},
        "DateTime": {},
        "DeleteApprovedAccessDomainInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneFieldInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneIndexInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneObjectInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DeleteSso": {
            "identityProviderId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DeleteSsoInput": {
            "identityProviderId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DeleteTwoFactorAuthenticationMethod": {
            "success": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewFieldGroupInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewFieldInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewFilterInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewGroupInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewSortInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DeletedWorkspaceMember": {
            "avatarUrl": [
                4
            ],
            "id": [
                580
            ],
            "name": [
                319
            ],
            "userEmail": [
                4
            ],
            "userWorkspaceId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFieldGroupInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFieldInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFilterInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewGroupInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewSortInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "DevelopmentApplication": {
            "id": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "DomainRecord": {
            "key": [
                4
            ],
            "status": [
                4
            ],
            "type": [
                4
            ],
            "validationType": [
                4
            ],
            "value": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "DomainValidRecords": {
            "domain": [
                4
            ],
            "id": [
                580
            ],
            "isCustomDomainEnabled": [
                1
            ],
            "records": [
                255
            ],
            "__typename": [
                4
            ]
        },
        "DuplicatedDashboard": {
            "createdAt": [
                4
            ],
            "id": [
                580
            ],
            "pageLayoutId": [
                580
            ],
            "position": [
                9
            ],
            "title": [
                4
            ],
            "updatedAt": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "DuplicatedMessageList": {
            "createdAt": [
                4
            ],
            "description": [
                4
            ],
            "id": [
                580
            ],
            "memberCount": [
                9
            ],
            "name": [
                4
            ],
            "position": [
                9
            ],
            "updatedAt": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "EditSso": {
            "id": [
                580
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                513
            ],
            "type": [
                336
            ],
            "__typename": [
                4
            ]
        },
        "EditSsoInput": {
            "id": [
                580
            ],
            "status": [
                513
            ],
            "__typename": [
                4
            ]
        },
        "EmailAccountConnectionParameters": {
            "CALDAV": [
                186
            ],
            "IMAP": [
                186
            ],
            "SMTP": [
                186
            ],
            "name": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "EmailConnectionSecurity": {},
        "EmailPasswordResetLink": {
            "success": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "EmailThreadConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "EmailingDomain": {
            "createdAt": [
                235
            ],
            "domain": [
                4
            ],
            "id": [
                580
            ],
            "status": [
                266
            ],
            "tenantStatus": [
                267
            ],
            "unsubscribeHostnameStatus": [
                582
            ],
            "updatedAt": [
                235
            ],
            "verificationRecords": [
                692
            ],
            "verifiedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "EmailingDomainStatus": {},
        "EmailingDomainTenantStatus": {},
        "EmailsConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "EmitAppEventInput": {
            "event": [
                4
            ],
            "eventUniversalIdentifier": [
                4
            ],
            "id": [
                4
            ],
            "properties": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "EmitAppEventOutput": {
            "id": [
                4
            ],
            "occurredAt": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "EngineComponentKey": {},
        "EnqueueJobInput": {
            "delayMs": [
                2
            ],
            "jobId": [
                4
            ],
            "logicFunctionUniversalIdentifier": [
                4
            ],
            "payload": [
                356
            ],
            "retryLimit": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "EnqueueJobItemInput": {
            "jobId": [
                4
            ],
            "payload": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "EnqueueJobResult": {
            "enqueued": [
                1
            ],
            "jobId": [
                4
            ],
            "logicFunctionUniversalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "EnqueueJobsInput": {
            "delayMs": [
                2
            ],
            "jobs": [
                273
            ],
            "limiter": [
                276
            ],
            "logicFunctionUniversalIdentifier": [
                4
            ],
            "payloads": [
                356
            ],
            "retryLimit": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "EnqueueJobsLimiterInput": {
            "durationMs": [
                2
            ],
            "max": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "EnqueueJobsResult": {
            "availableBytes": [
                9
            ],
            "enqueued": [
                1
            ],
            "enqueuedJobsCount": [
                2
            ],
            "jobIds": [
                4
            ],
            "jobs": [
                278
            ],
            "logicFunctionUniversalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "EnqueuedJob": {
            "jobId": [
                4
            ],
            "scheduledAt": [
                9
            ],
            "sizeBytes": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "EnterpriseLicenseInfoDTO": {
            "expiresAt": [
                235
            ],
            "isValid": [
                1
            ],
            "licensee": [
                4
            ],
            "subscriptionId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "EnterpriseSubscriptionStatusDTO": {
            "cancelAt": [
                235
            ],
            "currentPeriodEnd": [
                235
            ],
            "expiresAt": [
                235
            ],
            "isCancellationScheduled": [
                1
            ],
            "licensee": [
                4
            ],
            "status": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "EventLogDateRangeInput": {
            "end": [
                235
            ],
            "start": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "EventLogFieldFilterInput": {
            "field": [
                4
            ],
            "operand": [
                283
            ],
            "values": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "EventLogFilterOperand": {},
        "EventLogFiltersInput": {
            "dateRange": [
                281
            ],
            "eventType": [
                4
            ],
            "fieldFilters": [
                282
            ],
            "objectMetadataId": [
                4
            ],
            "recordId": [
                4
            ],
            "userWorkspaceId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "EventLogPageInfo": {
            "endCursor": [
                4
            ],
            "hasNextPage": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "EventLogQueryInput": {
            "after": [
                4
            ],
            "filters": [
                284
            ],
            "first": [
                2
            ],
            "table": [
                289
            ],
            "__typename": [
                4
            ]
        },
        "EventLogQueryResult": {
            "pageInfo": [
                285
            ],
            "records": [
                288
            ],
            "totalCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "EventLogRecord": {
            "event": [
                4
            ],
            "isCustom": [
                1
            ],
            "objectMetadataId": [
                4
            ],
            "properties": [
                356
            ],
            "recordId": [
                4
            ],
            "timestamp": [
                235
            ],
            "userId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "EventLogTable": {},
        "EventMetadata": {
            "applicationId": [
                580
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "label": [
                4
            ],
            "name": [
                4
            ],
            "schema": [
                356
            ],
            "universalIdentifier": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "EventSubscription": {
            "eventStreamId": [
                4
            ],
            "metadataEvents": [
                404
            ],
            "objectRecordEventsWithQueryIds": [
                432
            ],
            "queueJobEvents": [
                359
            ],
            "__typename": [
                4
            ]
        },
        "ExecuteOneLogicFunctionInput": {
            "id": [
                580
            ],
            "payload": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "ExportQueryResultsInput": {
            "query": [
                4
            ],
            "variables": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "FeatureFlag": {
            "key": [
                295
            ],
            "value": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "FeatureFlagKey": {},
        "Field": {
            "applicationId": [
                580
            ],
            "createdAt": [
                235
            ],
            "defaultValue": [
                356
            ],
            "description": [
                4
            ],
            "disabledFieldPermissionActions": [
                4
            ],
            "formula": [
                356
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "isAuditLogged": [
                1
            ],
            "isLabelSyncedWithName": [
                1
            ],
            "isNullable": [
                1
            ],
            "isSearchable": [
                1
            ],
            "isSystem": [
                1
            ],
            "isSystemSideEffect": [
                1
            ],
            "isUIEditable": [
                1
            ],
            "isUIReadOnly": [
                1
            ],
            "isUnique": [
                1
            ],
            "label": [
                4
            ],
            "morphId": [
                580
            ],
            "morphRelations": [
                486
            ],
            "name": [
                4
            ],
            "object": [
                419
            ],
            "objectMetadataId": [
                580
            ],
            "options": [
                356
            ],
            "relation": [
                486
            ],
            "settings": [
                356
            ],
            "type": [
                302
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "FieldConfiguration": {
            "configurationType": [
                722
            ],
            "fieldDisplayMode": [
                299
            ],
            "fieldMetadataId": [
                4
            ],
            "isUIEditable": [
                1
            ],
            "nestedRelationFieldMetadataId": [
                4
            ],
            "viewId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "FieldConnection": {
            "edges": [
                300
            ],
            "pageInfo": [
                439
            ],
            "__typename": [
                4
            ]
        },
        "FieldDisplayMode": {},
        "FieldEdge": {
            "cursor": [
                185
            ],
            "node": [
                296
            ],
            "__typename": [
                4
            ]
        },
        "FieldFilter": {
            "and": [
                301
            ],
            "id": [
                581
            ],
            "isActive": [
                145
            ],
            "isSystem": [
                145
            ],
            "isUIEditable": [
                145
            ],
            "isUIReadOnly": [
                145
            ],
            "objectMetadataId": [
                581
            ],
            "or": [
                301
            ],
            "__typename": [
                4
            ]
        },
        "FieldMetadataType": {},
        "FieldPermission": {
            "canReadFieldValue": [
                1
            ],
            "canUpdateFieldValue": [
                1
            ],
            "fieldMetadataId": [
                580
            ],
            "id": [
                580
            ],
            "objectMetadataId": [
                580
            ],
            "roleId": [
                580
            ],
            "rowLevelPermissionPredicateGroupId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "FieldPermissionInput": {
            "canReadFieldValue": [
                1
            ],
            "canUpdateFieldValue": [
                1
            ],
            "fieldMetadataId": [
                580
            ],
            "objectMetadataId": [
                580
            ],
            "rowLevelPermissionPredicateGroupId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "FieldRichTextConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "FieldsConfiguration": {
            "configurationType": [
                722
            ],
            "newFieldDefaultVisibility": [
                1
            ],
            "shouldAllowUserToSeeHiddenFields": [
                1
            ],
            "viewId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "File": {
            "createdAt": [
                235
            ],
            "id": [
                580
            ],
            "path": [
                4
            ],
            "size": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "FileAttachmentInput": {
            "filename": [
                4
            ],
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "FileFolder": {},
        "FileUploadTarget": {
            "contentType": [
                4
            ],
            "expiresAt": [
                235
            ],
            "fileId": [
                580
            ],
            "uploadUrl": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "FileWithSignedUrl": {
            "createdAt": [
                235
            ],
            "id": [
                580
            ],
            "path": [
                4
            ],
            "size": [
                9
            ],
            "url": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "FilesConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "FindAvailableSSOIDP": {
            "id": [
                580
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                513
            ],
            "type": [
                336
            ],
            "workspace": [
                744
            ],
            "__typename": [
                4
            ]
        },
        "FindMessageSuppressionsInput": {
            "limit": [
                2
            ],
            "offset": [
                2
            ],
            "reason": [
                402
            ],
            "searchTerm": [
                4
            ],
            "unsubscribeTopicId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "FormFieldConfiguration": {
            "configurationType": [
                722
            ],
            "fieldMetadataId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "FrontComponent": {
            "applicationFunctionsBaseUrl": [
                4
            ],
            "applicationGrantedCapabilities": [
                4
            ],
            "applicationGrantedIframeMediaPermissions": [
                338
            ],
            "applicationId": [
                580
            ],
            "applicationName": [
                4
            ],
            "applicationTokenPair": [
                99
            ],
            "applicationVariables": [
                356
            ],
            "builtComponentChecksum": [
                4
            ],
            "builtComponentPath": [
                4
            ],
            "componentName": [
                4
            ],
            "createdAt": [
                235
            ],
            "description": [
                4
            ],
            "frontComponentSharedDependenciesChecksum": [
                4
            ],
            "id": [
                580
            ],
            "isHeadless": [
                1
            ],
            "name": [
                4
            ],
            "sourceComponentPath": [
                4
            ],
            "universalIdentifier": [
                580
            ],
            "updatedAt": [
                235
            ],
            "usesSdkClient": [
                1
            ],
            "widgetAvailability": [
                318
            ],
            "__typename": [
                4
            ]
        },
        "FrontComponentConfiguration": {
            "configurationType": [
                722
            ],
            "frontComponentId": [
                580
            ],
            "headerCommandMenuItemUniversalIdentifiers": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "FrontComponentWidgetAvailability": {
            "objectMetadataId": [
                580
            ],
            "pageLayoutType": [
                443
            ],
            "__typename": [
                4
            ]
        },
        "FullName": {
            "firstName": [
                4
            ],
            "lastName": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "GenerateInput": {
            "input": [
                507
            ],
            "instructions": [
                4
            ],
            "modelId": [
                4
            ],
            "responseFormat": [
                356
            ],
            "runId": [
                580
            ],
            "scope": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "GenerateResult": {
            "error": [
                4
            ],
            "object": [
                356
            ],
            "runId": [
                580
            ],
            "success": [
                1
            ],
            "text": [
                4
            ],
            "usage": [
                43
            ],
            "__typename": [
                4
            ]
        },
        "GetApiKeyInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "GetAuthorizationUrlForSSO": {
            "authorizationURL": [
                4
            ],
            "id": [
                580
            ],
            "type": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "GetAuthorizationUrlForSSOInput": {
            "identityProviderId": [
                580
            ],
            "workspaceInviteHash": [
                4
            ],
            "workspacePersonalInviteToken": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "GettingStartedProgress": {
            "completedStepActionKeys": [
                326
            ],
            "isHidden": [
                1
            ],
            "selectedStepActionKey": [
                326
            ],
            "snoozedUntil": [
                4
            ],
            "steps": [
                327
            ],
            "__typename": [
                4
            ]
        },
        "GettingStartedStepActionKey": {},
        "GettingStartedStepDefinition": {
            "actionKey": [
                326
            ],
            "description": [
                4
            ],
            "doneChatThreadId": [
                4
            ],
            "doneDescription": [
                4
            ],
            "doneTitle": [
                4
            ],
            "doneWorkflowId": [
                4
            ],
            "icon": [
                4
            ],
            "iconColor": [
                4
            ],
            "kind": [
                328
            ],
            "prompt": [
                4
            ],
            "promptLabel": [
                4
            ],
            "title": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "GettingStartedStepKind": {},
        "GettingStartedWorkflow": {
            "versionId": [
                4
            ],
            "workflowId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "GettingStartedWorkflowPreview": {
            "actions": [
                331
            ],
            "stepActionKey": [
                326
            ],
            "trigger": [
                332
            ],
            "__typename": [
                4
            ]
        },
        "GettingStartedWorkflowPreviewAction": {
            "title": [
                4
            ],
            "type": [
                724
            ],
            "__typename": [
                4
            ]
        },
        "GettingStartedWorkflowPreviewTrigger": {
            "databaseEventAction": [
                4
            ],
            "title": [
                4
            ],
            "type": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "GrantApplicationCapabilitiesInput": {
            "applicationId": [
                580
            ],
            "capabilities": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "GraphOrderBy": {},
        "GridPosition": {
            "column": [
                9
            ],
            "columnSpan": [
                9
            ],
            "row": [
                9
            ],
            "rowSpan": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "IdentityProviderType": {},
        "IframeConfiguration": {
            "configurationType": [
                722
            ],
            "url": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "IframeMediaPermission": {
            "camera": [
                1
            ],
            "microphone": [
                1
            ],
            "origin": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "IframeMediaPermissionInput": {
            "camera": [
                1
            ],
            "microphone": [
                1
            ],
            "origin": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ImapSmtpCaldavConnectionSuccess": {
            "connectedAccountId": [
                4
            ],
            "success": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "ImapSmtpCaldavPublicConnectionParameters": {
            "CALDAV": [
                342
            ],
            "IMAP": [
                342
            ],
            "SMTP": [
                342
            ],
            "name": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ImapSmtpCaldavPublicConnectionParams": {
            "connectionSecurity": [
                262
            ],
            "host": [
                4
            ],
            "port": [
                9
            ],
            "username": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "Impersonate": {
            "loginToken": [
                106
            ],
            "workspace": [
                748
            ],
            "__typename": [
                4
            ]
        },
        "InboxThreadRecordInput": {
            "objectNameSingular": [
                4
            ],
            "recordId": [
                580
            ],
            "threadId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "Index": {
            "applicationId": [
                580
            ],
            "createdAt": [
                235
            ],
            "id": [
                580
            ],
            "indexFieldMetadataList": [
                347
            ],
            "indexType": [
                349
            ],
            "indexWhereClause": [
                4
            ],
            "isCustom": [
                1
            ],
            "isSystemSideEffect": [
                1
            ],
            "isUnique": [
                1
            ],
            "name": [
                4
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "IndexEdge": {
            "cursor": [
                185
            ],
            "node": [
                345
            ],
            "__typename": [
                4
            ]
        },
        "IndexField": {
            "createdAt": [
                235
            ],
            "fieldMetadataId": [
                580
            ],
            "id": [
                580
            ],
            "order": [
                9
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "IndexFilter": {
            "and": [
                348
            ],
            "id": [
                581
            ],
            "isCustom": [
                145
            ],
            "or": [
                348
            ],
            "__typename": [
                4
            ]
        },
        "IndexType": {},
        "IngestAppMessagesInput": {
            "messageChannelId": [
                580
            ],
            "messages": [
                58
            ],
            "__typename": [
                4
            ]
        },
        "IngestAppMessagesOutput": {
            "messages": [
                352
            ],
            "__typename": [
                4
            ]
        },
        "IngestedAppMessage": {
            "externalId": [
                4
            ],
            "hasAttachments": [
                1
            ],
            "messageId": [
                580
            ],
            "messageThreadId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "InitiateTwoFactorAuthenticationProvisioning": {
            "uri": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "InvalidatePassword": {
            "success": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "InviteSuggestion": {
            "displayName": [
                4
            ],
            "email": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "JSON": {},
        "JSONObject": {},
        "JobState": {},
        "JobStatus": {
            "attemptsMade": [
                2
            ],
            "enqueuedAt": [
                9
            ],
            "failedReason": [
                4
            ],
            "finishedAt": [
                9
            ],
            "jobId": [
                4
            ],
            "progress": [
                2
            ],
            "scheduledAt": [
                9
            ],
            "startedAt": [
                9
            ],
            "state": [
                358
            ],
            "__typename": [
                4
            ]
        },
        "LineChartConfiguration": {
            "aggregateFieldMetadataId": [
                580
            ],
            "aggregateOperation": [
                34
            ],
            "axisNameDisplay": [
                114
            ],
            "color": [
                4
            ],
            "configurationType": [
                722
            ],
            "description": [
                4
            ],
            "displayDataLabel": [
                1
            ],
            "displayLegend": [
                1
            ],
            "filter": [
                356
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "isCumulative": [
                1
            ],
            "isStacked": [
                1
            ],
            "numberFormat": [
                163
            ],
            "omitNullValues": [
                1
            ],
            "primaryAxisDateGranularity": [
                433
            ],
            "primaryAxisGroupByFieldMetadataId": [
                580
            ],
            "primaryAxisGroupBySubFieldName": [
                4
            ],
            "primaryAxisManualSortOrder": [
                4
            ],
            "primaryAxisOrderBy": [
                334
            ],
            "rangeMax": [
                9
            ],
            "rangeMin": [
                9
            ],
            "secondaryAxisGroupByDateGranularity": [
                433
            ],
            "secondaryAxisGroupByFieldMetadataId": [
                580
            ],
            "secondaryAxisGroupBySubFieldName": [
                4
            ],
            "secondaryAxisManualSortOrder": [
                4
            ],
            "secondaryAxisOrderBy": [
                334
            ],
            "splitMultiValueFields": [
                1
            ],
            "timezone": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "LineChartData": {
            "formattedToRawLookup": [
                356
            ],
            "hasTooManyGroups": [
                1
            ],
            "series": [
                364
            ],
            "showDataLabels": [
                1
            ],
            "showLegend": [
                1
            ],
            "xAxisLabel": [
                4
            ],
            "yAxisLabel": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "LineChartDataInput": {
            "configuration": [
                356
            ],
            "objectMetadataId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "LineChartDataPoint": {
            "x": [
                4
            ],
            "y": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "LineChartSeries": {
            "data": [
                363
            ],
            "key": [
                4
            ],
            "label": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ListAppConnectionsInput": {
            "providerName": [
                4
            ],
            "scope": [
                182
            ],
            "userWorkspaceId": [
                4
            ],
            "visibility": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ListAppMessageChannelsInput": {
            "connectedAccountId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ListAppMessageFoldersInput": {
            "messageChannelId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "Location": {
            "lat": [
                9
            ],
            "lng": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunction": {
            "applicationId": [
                580
            ],
            "canRunOnDemand": [
                1
            ],
            "createdAt": [
                235
            ],
            "cronTriggerSettings": [
                356
            ],
            "databaseEventTriggerSettings": [
                356
            ],
            "description": [
                4
            ],
            "executionMode": [
                370
            ],
            "handlerName": [
                4
            ],
            "httpRouteTriggerSettings": [
                356
            ],
            "id": [
                580
            ],
            "name": [
                4
            ],
            "runtime": [
                4
            ],
            "sourceHandlerPath": [
                4
            ],
            "timeoutSeconds": [
                9
            ],
            "toolTriggerSettings": [
                356
            ],
            "universalIdentifier": [
                580
            ],
            "updatedAt": [
                235
            ],
            "workflowActionTriggerSettings": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionExecutionMode": {},
        "LogicFunctionExecutionResult": {
            "data": [
                356
            ],
            "duration": [
                9
            ],
            "error": [
                356
            ],
            "logs": [
                4
            ],
            "status": [
                372
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionExecutionStatus": {},
        "LogicFunctionIdInput": {
            "id": [
                21
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionLogs": {
            "logs": [
                4
            ],
            "name": [
                4
            ],
            "universalIdentifier": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionLogsInput": {
            "applicationId": [
                580
            ],
            "applicationUniversalIdentifier": [
                580
            ],
            "id": [
                580
            ],
            "name": [
                4
            ],
            "universalIdentifier": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "LoginToken": {
            "loginToken": [
                106
            ],
            "__typename": [
                4
            ]
        },
        "MarkAppChannelThreadAsReadInput": {
            "messageChannelId": [
                580
            ],
            "messageThreadId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "MarketplaceApp": {
            "author": [
                4
            ],
            "category": [
                4
            ],
            "connectUrl": [
                4
            ],
            "description": [
                4
            ],
            "hasMcpServers": [
                1
            ],
            "id": [
                4
            ],
            "isListed": [
                1
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "sourcePackage": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "MarketplaceAppDetail": {
            "aboutDescription": [
                4
            ],
            "author": [
                4
            ],
            "billingPrices": [
                62
            ],
            "billsCredits": [
                1
            ],
            "category": [
                4
            ],
            "connectUrl": [
                4
            ],
            "content": [
                72
            ],
            "defaultRoleUniversalIdentifier": [
                4
            ],
            "description": [
                4
            ],
            "emailSupport": [
                4
            ],
            "galleryImages": [
                4
            ],
            "id": [
                4
            ],
            "installCount": [
                2
            ],
            "isListed": [
                1
            ],
            "issueReportUrl": [
                4
            ],
            "latestAvailableVersion": [
                4
            ],
            "logoUrl": [
                4
            ],
            "manifest": [
                356
            ],
            "name": [
                4
            ],
            "objects": [
                380
            ],
            "pricingDescription": [
                4
            ],
            "requestedCapabilities": [
                4
            ],
            "requestedIframeMediaPermissions": [
                338
            ],
            "roles": [
                381
            ],
            "screenshots": [
                4
            ],
            "sourcePackage": [
                4
            ],
            "sourceType": [
                95
            ],
            "termsUrl": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "websiteUrl": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "MarketplaceAppObject": {
            "labelPlural": [
                4
            ],
            "labelSingular": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "MarketplaceAppRole": {
            "canAccessAllTools": [
                1
            ],
            "canDestroyAllObjectRecords": [
                1
            ],
            "canReadAllObjectRecords": [
                1
            ],
            "canSoftDeleteAllObjectRecords": [
                1
            ],
            "canUpdateAllObjectRecords": [
                1
            ],
            "canUpdateAllSettings": [
                1
            ],
            "description": [
                4
            ],
            "fieldPermissions": [
                382
            ],
            "icon": [
                4
            ],
            "label": [
                4
            ],
            "objectPermissions": [
                383
            ],
            "permissionFlagUniversalIdentifiers": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "MarketplaceAppRoleFieldPermission": {
            "canReadFieldValue": [
                1
            ],
            "canUpdateFieldValue": [
                1
            ],
            "fieldUniversalIdentifier": [
                4
            ],
            "objectUniversalIdentifier": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "MarketplaceAppRoleObjectPermission": {
            "canDestroyObjectRecords": [
                1
            ],
            "canReadObjectRecords": [
                1
            ],
            "canSoftDeleteObjectRecords": [
                1
            ],
            "canUpdateObjectRecords": [
                1
            ],
            "objectUniversalIdentifier": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "McpServer": {
            "applicationId": [
                580
            ],
            "connectionProviderId": [
                580
            ],
            "createdAt": [
                235
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "label": [
                4
            ],
            "name": [
                4
            ],
            "signInScope": [
                187
            ],
            "tools": [
                385
            ],
            "toolsSyncError": [
                4
            ],
            "toolsSyncedAt": [
                235
            ],
            "updatedAt": [
                235
            ],
            "url": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "McpServerTool": {
            "annotations": [
                356
            ],
            "description": [
                4
            ],
            "inputSchema": [
                356
            ],
            "name": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "MessageCampaignBodyConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "MessageCampaignDetailsConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "MessageCampaignSendBlockerDTO": {
            "code": [
                4
            ],
            "message": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "MessageChannel": {
            "canStartConversation": [
                1
            ],
            "connectedAccount": [
                181
            ],
            "connectedAccountId": [
                580
            ],
            "contactAutoCreationPolicy": [
                390
            ],
            "createdAt": [
                235
            ],
            "displayName": [
                4
            ],
            "excludeGroupEmails": [
                1
            ],
            "excludeNonProfessionalEmails": [
                1
            ],
            "handle": [
                4
            ],
            "id": [
                580
            ],
            "importProgress": [
                2
            ],
            "isContactAutoCreationEnabled": [
                1
            ],
            "isSyncEnabled": [
                1
            ],
            "messageFolderImportPolicy": [
                397
            ],
            "messagingProviderUniversalIdentifier": [
                580
            ],
            "participantHandleFieldUniversalIdentifier": [
                580
            ],
            "pendingGroupEmailsAction": [
                391
            ],
            "syncStage": [
                392
            ],
            "syncStageStartedAt": [
                235
            ],
            "syncStatus": [
                393
            ],
            "syncedAt": [
                235
            ],
            "throttleFailureCount": [
                9
            ],
            "throttleRetryAfter": [
                235
            ],
            "type": [
                394
            ],
            "updatedAt": [
                235
            ],
            "visibility": [
                395
            ],
            "__typename": [
                4
            ]
        },
        "MessageChannelContactAutoCreationPolicy": {},
        "MessageChannelPendingGroupEmailsAction": {},
        "MessageChannelSyncStage": {},
        "MessageChannelSyncStatus": {},
        "MessageChannelType": {},
        "MessageChannelVisibility": {},
        "MessageFolder": {
            "createdAt": [
                235
            ],
            "externalId": [
                4
            ],
            "id": [
                580
            ],
            "isSentFolder": [
                1
            ],
            "isSynced": [
                1
            ],
            "messageChannelId": [
                580
            ],
            "name": [
                4
            ],
            "parentFolderId": [
                4
            ],
            "pendingSyncAction": [
                398
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "MessageFolderImportPolicy": {},
        "MessageFolderPendingSyncAction": {},
        "MessageParticipantRole": {},
        "MessageSuppression": {
            "createdAt": [
                235
            ],
            "emailAddress": [
                4
            ],
            "id": [
                580
            ],
            "reason": [
                402
            ],
            "source": [
                403
            ],
            "unsubscribeTopicId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "MessageSuppressionList": {
            "records": [
                400
            ],
            "totalCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "MessageSuppressionReason": {},
        "MessageSuppressionSource": {},
        "MetadataEvent": {
            "metadataName": [
                4
            ],
            "properties": [
                431
            ],
            "recordId": [
                4
            ],
            "type": [
                405
            ],
            "updatedCollectionHash": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "MetadataEventAction": {},
        "MetadataTranslation": {
            "canonicalValue": [
                4
            ],
            "locale": [
                4
            ],
            "metadataName": [
                4
            ],
            "objectMetadataId": [
                580
            ],
            "property": [
                4
            ],
            "provenance": [
                408
            ],
            "recordId": [
                580
            ],
            "sourceValue": [
                4
            ],
            "value": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "MetadataTranslationOverrideInput": {
            "locale": [
                4
            ],
            "property": [
                4
            ],
            "value": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "MetadataTranslationProvenance": {},
        "MetadataTranslationsInput": {
            "fieldMetadataId": [
                580
            ],
            "locale": [
                4
            ],
            "objectMetadataId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "MinimalMetadata": {
            "collectionHashes": [
                175
            ],
            "objectMetadataItems": [
                411
            ],
            "views": [
                412
            ],
            "__typename": [
                4
            ]
        },
        "MinimalObjectMetadata": {
            "color": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "isRemote": [
                1
            ],
            "isSystem": [
                1
            ],
            "labelPlural": [
                4
            ],
            "labelSingular": [
                4
            ],
            "namePlural": [
                4
            ],
            "nameSingular": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "MinimalView": {
            "id": [
                580
            ],
            "key": [
                714
            ],
            "objectMetadataId": [
                580
            ],
            "type": [
                719
            ],
            "__typename": [
                4
            ]
        },
        "ModelFamily": {},
        "Mutation": {
            "activateSkill": [
                541,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "activateWorkspace": [
                728,
                {
                    "data": [
                        3,
                        "ActivateWorkspaceInput!"
                    ]
                }
            ],
            "addAgentChatMessageReaction": [
                27,
                {
                    "emoji": [
                        4,
                        "String!"
                    ],
                    "messageId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "addAgentChatThreadParticipants": [
                580,
                {
                    "input": [
                        5,
                        "AddAgentChatThreadParticipantsInput!"
                    ]
                }
            ],
            "addQueryToEventStream": [
                1,
                {
                    "input": [
                        6,
                        "AddQuerySubscriptionInput!"
                    ]
                }
            ],
            "approveApplicationIframeMediaPermissions": [
                60,
                {
                    "applicationId": [
                        580,
                        "UUID!"
                    ],
                    "approvedIframeMediaPermissions": [
                        339,
                        "[IframeMediaPermissionInput!]!"
                    ]
                }
            ],
            "archiveInboxThread": [
                1,
                {
                    "input": [
                        103,
                        "ArchiveInboxThreadInput!"
                    ]
                }
            ],
            "assignAgentChatThread": [
                1,
                {
                    "assigneeWorkspaceMemberId": [
                        580
                    ],
                    "threadId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToAgent": [
                1,
                {
                    "agentId": [
                        580,
                        "UUID!"
                    ],
                    "roleId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToApiKey": [
                1,
                {
                    "apiKeyId": [
                        580,
                        "UUID!"
                    ],
                    "roleId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "attachRecordToInboxThread": [
                1,
                {
                    "input": [
                        344,
                        "InboxThreadRecordInput!"
                    ]
                }
            ],
            "authorizeApp": [
                109,
                {
                    "clientId": [
                        4,
                        "String!"
                    ],
                    "codeChallenge": [
                        4
                    ],
                    "issuer": [
                        4
                    ],
                    "redirectUrl": [
                        4,
                        "String!"
                    ],
                    "resource": [
                        4
                    ],
                    "scope": [
                        4
                    ],
                    "state": [
                        4
                    ]
                }
            ],
            "cancelMessageCampaign": [
                159,
                {
                    "input": [
                        158,
                        "CancelMessageCampaignInput!"
                    ]
                }
            ],
            "cancelSwitchBillingInterval": [
                144
            ],
            "cancelSwitchBillingPlan": [
                144
            ],
            "cancelSwitchResourceCreditPrice": [
                144
            ],
            "checkCustomDomainValidRecords": [
                256
            ],
            "checkPublicDomainValidRecords": [
                256,
                {
                    "domain": [
                        4,
                        "String!"
                    ]
                }
            ],
            "checkoutSession": [
                137,
                {
                    "plan": [
                        131,
                        "BillingPlanKey!"
                    ],
                    "recurringInterval": [
                        549,
                        "SubscriptionInterval!"
                    ],
                    "requirePaymentMethod": [
                        1,
                        "Boolean!"
                    ],
                    "successUrlPath": [
                        4
                    ]
                }
            ],
            "claimApplicationRegistrationOwnership": [
                94,
                {
                    "applicationRegistrationId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeAppTarballUpload": [
                94,
                {
                    "fileId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "completeApplicationFileUploads": [
                179,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "fileIds": [
                        580,
                        "[UUID!]!"
                    ]
                }
            ],
            "completeFileUpload": [
                311,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeNewWorkspaceLogoUpload": [
                311,
                {
                    "fileId": [
                        4,
                        "String!"
                    ],
                    "workspaceId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeWorkspaceLogoUpload": [
                311,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeWorkspaceMemberProfilePictureUpload": [
                311,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "connectApplicationWithApiKey": [
                580,
                {
                    "input": [
                        180,
                        "ConnectApplicationWithApiKeyInput!"
                    ]
                }
            ],
            "createAgentChatChannel": [
                8,
                {
                    "input": [
                        188,
                        "CreateAgentChatChannelInput!"
                    ]
                }
            ],
            "createApiKey": [
                50,
                {
                    "input": [
                        190,
                        "CreateApiKeyInput!"
                    ]
                }
            ],
            "createAppMessageChannel": [
                389,
                {
                    "input": [
                        191,
                        "CreateAppMessageChannelInput!"
                    ]
                }
            ],
            "createApplicationFileUploads": [
                192,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "files": [
                        81,
                        "[ApplicationFileUploadRequestInput!]!"
                    ]
                }
            ],
            "createApplicationRegistration": [
                193,
                {
                    "input": [
                        194,
                        "CreateApplicationRegistrationInput!"
                    ]
                }
            ],
            "createApprovedAccessDomain": [
                102,
                {
                    "input": [
                        195,
                        "CreateApprovedAccessDomainInput!"
                    ]
                }
            ],
            "createBillingPaymentMethodSetupIntent": [
                129
            ],
            "createCalendarEvent": [
                197,
                {
                    "input": [
                        196,
                        "CreateCalendarEventInput!"
                    ]
                }
            ],
            "createChatThread": [
                20,
                {
                    "channelId": [
                        580
                    ]
                }
            ],
            "createCommandMenuItem": [
                176,
                {
                    "input": [
                        198,
                        "CreateCommandMenuItemInput!"
                    ]
                }
            ],
            "createDevelopmentApplication": [
                254,
                {
                    "name": [
                        4,
                        "String!"
                    ],
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "createEmailGroupChannel": [
                200,
                {
                    "input": [
                        199,
                        "CreateEmailGroupChannelInput!"
                    ]
                }
            ],
            "createEmailingDomain": [
                265,
                {
                    "input": [
                        201,
                        "CreateEmailingDomainInput!"
                    ]
                }
            ],
            "createFileUpload": [
                310,
                {
                    "fieldMetadataId": [
                        4
                    ],
                    "fieldMetadataUniversalIdentifier": [
                        4
                    ],
                    "fileFolder": [
                        309,
                        "FileFolder!"
                    ],
                    "filename": [
                        4,
                        "String!"
                    ],
                    "size": [
                        9,
                        "Float!"
                    ]
                }
            ],
            "createFrontComponent": [
                316,
                {
                    "input": [
                        203,
                        "CreateFrontComponentInput!"
                    ]
                }
            ],
            "createManyNavigationMenuItems": [
                416,
                {
                    "inputs": [
                        209,
                        "[CreateNavigationMenuItemInput!]!"
                    ]
                }
            ],
            "createManyViewFieldGroups": [
                700,
                {
                    "inputs": [
                        224,
                        "[CreateViewFieldGroupInput!]!"
                    ]
                }
            ],
            "createManyViewFields": [
                699,
                {
                    "inputs": [
                        225,
                        "[CreateViewFieldInput!]!"
                    ]
                }
            ],
            "createManyViewGroups": [
                713,
                {
                    "inputs": [
                        228,
                        "[CreateViewGroupInput!]!"
                    ]
                }
            ],
            "createMcpServer": [
                384,
                {
                    "input": [
                        207,
                        "CreateMcpServerInput!"
                    ]
                }
            ],
            "createMessageSuppression": [
                400,
                {
                    "input": [
                        208,
                        "CreateMessageSuppressionInput!"
                    ]
                }
            ],
            "createNavigationMenuItem": [
                416,
                {
                    "input": [
                        209,
                        "CreateNavigationMenuItemInput!"
                    ]
                }
            ],
            "createNewWorkspaceLogoUpload": [
                310,
                {
                    "filename": [
                        4,
                        "String!"
                    ],
                    "size": [
                        9,
                        "Float!"
                    ],
                    "workspaceId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "createOIDCIdentityProvider": [
                538,
                {
                    "input": [
                        536,
                        "SetupOIDCSsoInput!"
                    ]
                }
            ],
            "createObjectEvent": [
                47,
                {
                    "event": [
                        4,
                        "String!"
                    ],
                    "objectMetadataId": [
                        580,
                        "UUID!"
                    ],
                    "properties": [
                        356
                    ],
                    "recordId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "createOneAgent": [
                7,
                {
                    "input": [
                        189,
                        "CreateAgentInput!"
                    ]
                }
            ],
            "createOneField": [
                296,
                {
                    "input": [
                        211,
                        "CreateOneFieldMetadataInput!"
                    ]
                }
            ],
            "createOneIndex": [
                345,
                {
                    "input": [
                        212,
                        "CreateOneIndexInput!"
                    ]
                }
            ],
            "createOneLogicFunction": [
                369,
                {
                    "input": [
                        206,
                        "CreateLogicFunctionFromSourceInput!"
                    ]
                }
            ],
            "createOneObject": [
                419,
                {
                    "input": [
                        213,
                        "CreateOneObjectInput!"
                    ]
                }
            ],
            "createOneRole": [
                493,
                {
                    "createRoleInput": [
                        219,
                        "CreateRoleInput!"
                    ]
                }
            ],
            "createPageLayout": [
                440,
                {
                    "input": [
                        214,
                        "CreatePageLayoutInput!"
                    ]
                }
            ],
            "createPageLayoutTab": [
                441,
                {
                    "input": [
                        215,
                        "CreatePageLayoutTabInput!"
                    ]
                }
            ],
            "createPageLayoutWidget": [
                444,
                {
                    "input": [
                        216,
                        "CreatePageLayoutWidgetInput!"
                    ]
                }
            ],
            "createPublicDomain": [
                464,
                {
                    "applicationId": [
                        4,
                        "String!"
                    ],
                    "domain": [
                        4,
                        "String!"
                    ]
                }
            ],
            "createRelatedRecordPath": [
                485,
                {
                    "input": [
                        218,
                        "CreateRelatedRecordPathInput!"
                    ]
                }
            ],
            "createSAMLIdentityProvider": [
                538,
                {
                    "input": [
                        537,
                        "SetupSAMLSsoInput!"
                    ]
                }
            ],
            "createSkill": [
                541,
                {
                    "input": [
                        220,
                        "CreateSkillInput!"
                    ]
                }
            ],
            "createSubscriptionPaymentIntent": [
                129,
                {
                    "idempotencyKey": [
                        4,
                        "String!"
                    ],
                    "plan": [
                        131,
                        "BillingPlanKey!"
                    ],
                    "recurringInterval": [
                        549,
                        "SubscriptionInterval!"
                    ],
                    "requirePaymentMethod": [
                        1,
                        "Boolean!"
                    ],
                    "successUrlPath": [
                        4
                    ]
                }
            ],
            "createUnsubscribeTopic": [
                583,
                {
                    "input": [
                        221,
                        "CreateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "createUsageLimit": [
                671,
                {
                    "input": [
                        222,
                        "CreateUsageLimitInput!"
                    ]
                }
            ],
            "createValidationRule": [
                691,
                {
                    "input": [
                        223,
                        "CreateValidationRuleInput!"
                    ]
                }
            ],
            "createView": [
                696,
                {
                    "input": [
                        229,
                        "CreateViewInput!"
                    ]
                }
            ],
            "createViewField": [
                699,
                {
                    "input": [
                        225,
                        "CreateViewFieldInput!"
                    ]
                }
            ],
            "createViewFieldGroup": [
                700,
                {
                    "input": [
                        224,
                        "CreateViewFieldGroupInput!"
                    ]
                }
            ],
            "createViewFilter": [
                709,
                {
                    "input": [
                        227,
                        "CreateViewFilterInput!"
                    ]
                }
            ],
            "createViewFilterGroup": [
                710,
                {
                    "input": [
                        226,
                        "CreateViewFilterGroupInput!"
                    ]
                }
            ],
            "createViewGroup": [
                713,
                {
                    "input": [
                        228,
                        "CreateViewGroupInput!"
                    ]
                }
            ],
            "createViewSort": [
                717,
                {
                    "input": [
                        230,
                        "CreateViewSortInput!"
                    ]
                }
            ],
            "createWebhook": [
                720,
                {
                    "input": [
                        231,
                        "CreateWebhookInput!"
                    ]
                }
            ],
            "deactivateSkill": [
                541,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteAgentChatChannel": [
                1,
                {
                    "channelId": [
                        580,
                        "UUID!"
                    ],
                    "destinationChannelId": [
                        580
                    ]
                }
            ],
            "deleteAppKeyValue": [
                1,
                {
                    "key": [
                        4,
                        "String!"
                    ],
                    "scope": [
                        55
                    ]
                }
            ],
            "deleteAppMessageChannel": [
                389,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteApplicationRegistration": [
                1,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "deleteApprovedAccessDomain": [
                1,
                {
                    "input": [
                        236,
                        "DeleteApprovedAccessDomainInput!"
                    ]
                }
            ],
            "deleteCommandMenuItem": [
                176,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteConnectedAccount": [
                181,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteCurrentWorkspace": [
                728
            ],
            "deleteEmailGroupChannel": [
                389,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteEmailingDomain": [
                1,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "deleteFrontComponent": [
                316,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteManyNavigationMenuItems": [
                416,
                {
                    "ids": [
                        580,
                        "[UUID!]!"
                    ]
                }
            ],
            "deleteMcpServer": [
                384,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteMessageSuppression": [
                1,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteNavigationMenuItem": [
                416,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteOneAgent": [
                7,
                {
                    "input": [
                        24,
                        "AgentIdInput!"
                    ]
                }
            ],
            "deleteOneField": [
                296,
                {
                    "input": [
                        237,
                        "DeleteOneFieldInput!"
                    ]
                }
            ],
            "deleteOneIndex": [
                345,
                {
                    "input": [
                        238,
                        "DeleteOneIndexInput!"
                    ]
                }
            ],
            "deleteOneLogicFunction": [
                369,
                {
                    "input": [
                        373,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "deleteOneObject": [
                419,
                {
                    "input": [
                        239,
                        "DeleteOneObjectInput!"
                    ]
                }
            ],
            "deleteOneRole": [
                4,
                {
                    "roleId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deletePublicDomain": [
                1,
                {
                    "domain": [
                        4,
                        "String!"
                    ]
                }
            ],
            "deleteQueuedChatMessage": [
                1,
                {
                    "messageId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteRelatedRecordPath": [
                485,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteSSOIdentityProvider": [
                240,
                {
                    "input": [
                        241,
                        "DeleteSsoInput!"
                    ]
                }
            ],
            "deleteSkill": [
                541,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteTwoFactorAuthenticationMethod": [
                242,
                {
                    "twoFactorAuthenticationMethodId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteUnsubscribeTopic": [
                1,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "deleteUsageLimit": [
                1,
                {
                    "usageLimitId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteUser": [
                684
            ],
            "deleteUserFromWorkspace": [
                688,
                {
                    "workspaceMemberIdToDelete": [
                        4,
                        "String!"
                    ]
                }
            ],
            "deleteValidationRule": [
                691,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteView": [
                1,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "deleteViewField": [
                699,
                {
                    "input": [
                        244,
                        "DeleteViewFieldInput!"
                    ]
                }
            ],
            "deleteViewFieldGroup": [
                700,
                {
                    "input": [
                        243,
                        "DeleteViewFieldGroupInput!"
                    ]
                }
            ],
            "deleteViewFilter": [
                709,
                {
                    "input": [
                        245,
                        "DeleteViewFilterInput!"
                    ]
                }
            ],
            "deleteViewFilterGroup": [
                1,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "deleteViewGroup": [
                713,
                {
                    "input": [
                        246,
                        "DeleteViewGroupInput!"
                    ]
                }
            ],
            "deleteViewSort": [
                1,
                {
                    "input": [
                        247,
                        "DeleteViewSortInput!"
                    ]
                }
            ],
            "deleteWebhook": [
                720,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "deleteWorkspaceInvitation": [
                4,
                {
                    "appTokenId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "destroyPageLayout": [
                1,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "destroyPageLayoutTab": [
                1,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "destroyPageLayoutWidget": [
                1,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "destroyView": [
                1,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "destroyViewField": [
                699,
                {
                    "input": [
                        250,
                        "DestroyViewFieldInput!"
                    ]
                }
            ],
            "destroyViewFieldGroup": [
                700,
                {
                    "input": [
                        249,
                        "DestroyViewFieldGroupInput!"
                    ]
                }
            ],
            "destroyViewFilter": [
                709,
                {
                    "input": [
                        251,
                        "DestroyViewFilterInput!"
                    ]
                }
            ],
            "destroyViewFilterGroup": [
                1,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "destroyViewGroup": [
                713,
                {
                    "input": [
                        252,
                        "DestroyViewGroupInput!"
                    ]
                }
            ],
            "destroyViewSort": [
                1,
                {
                    "input": [
                        253,
                        "DestroyViewSortInput!"
                    ]
                }
            ],
            "detachRecordFromInboxThread": [
                1,
                {
                    "input": [
                        344,
                        "InboxThreadRecordInput!"
                    ]
                }
            ],
            "disconnectConnectedAccount": [
                181,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "duplicateDashboard": [
                257,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "duplicateMessageList": [
                258,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "editSSOIdentityProvider": [
                259,
                {
                    "input": [
                        260,
                        "EditSsoInput!"
                    ]
                }
            ],
            "emailPasswordResetLink": [
                263,
                {
                    "captchaToken": [
                        4
                    ],
                    "email": [
                        4,
                        "String!"
                    ],
                    "workspaceId": [
                        580
                    ]
                }
            ],
            "emitAppEvent": [
                270,
                {
                    "input": [
                        269,
                        "EmitAppEventInput!"
                    ]
                }
            ],
            "endSubscriptionTrialPeriod": [
                124
            ],
            "enqueueJob": [
                274,
                {
                    "input": [
                        272,
                        "EnqueueJobInput!"
                    ]
                }
            ],
            "enqueueJobs": [
                277,
                {
                    "input": [
                        275,
                        "EnqueueJobsInput!"
                    ]
                }
            ],
            "enrichWorkspaceCompany": [
                732
            ],
            "executeOneLogicFunction": [
                371,
                {
                    "input": [
                        292,
                        "ExecuteOneLogicFunctionInput!"
                    ]
                }
            ],
            "generate": [
                321,
                {
                    "input": [
                        320,
                        "GenerateInput!"
                    ]
                }
            ],
            "generateApiKeyToken": [
                52,
                {
                    "apiKeyId": [
                        580,
                        "UUID!"
                    ],
                    "expiresAt": [
                        4,
                        "String!"
                    ]
                }
            ],
            "generateFrontComponentApplicationTokenPair": [
                99,
                {
                    "applicationId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "generatePlaygroundToken": [
                106
            ],
            "generateTransientToken": [
                561
            ],
            "generateTwoFactorAuthenticationBackupCodes": [
                575,
                {
                    "otp": [
                        4
                    ]
                }
            ],
            "generateTwoFactorAuthenticationRecoveryCode": [
                577,
                {
                    "otp": [
                        4
                    ],
                    "userId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "getAuthTokensFromLoginToken": [
                108,
                {
                    "loginToken": [
                        4,
                        "String!"
                    ],
                    "origin": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getAuthTokensFromOTP": [
                108,
                {
                    "captchaToken": [
                        4
                    ],
                    "loginToken": [
                        4,
                        "String!"
                    ],
                    "origin": [
                        4,
                        "String!"
                    ],
                    "otp": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getAuthTokensFromSSOExchangeToken": [
                108,
                {
                    "ssoExchangeToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getAuthTokensFromTwoFactorAuthenticationRecoveryCode": [
                578,
                {
                    "captchaToken": [
                        4
                    ],
                    "loginToken": [
                        4,
                        "String!"
                    ],
                    "origin": [
                        4,
                        "String!"
                    ],
                    "recoveryCode": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getAuthorizationUrlForSSO": [
                323,
                {
                    "input": [
                        324,
                        "GetAuthorizationUrlForSSOInput!"
                    ]
                }
            ],
            "getLoginTokenFromCredentials": [
                376,
                {
                    "captchaToken": [
                        4
                    ],
                    "email": [
                        4,
                        "String!"
                    ],
                    "locale": [
                        4
                    ],
                    "origin": [
                        4,
                        "String!"
                    ],
                    "password": [
                        4,
                        "String!"
                    ],
                    "verifyEmailRedirectPath": [
                        4
                    ]
                }
            ],
            "goBackToPreviousOnboardingStep": [
                436
            ],
            "grantApplicationCapabilities": [
                67,
                {
                    "input": [
                        333,
                        "GrantApplicationCapabilitiesInput!"
                    ]
                }
            ],
            "impersonate": [
                343,
                {
                    "userId": [
                        580,
                        "UUID!"
                    ],
                    "workspaceId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "ingestAppMessages": [
                351,
                {
                    "input": [
                        350,
                        "IngestAppMessagesInput!"
                    ]
                }
            ],
            "initiateOTPProvisioning": [
                353,
                {
                    "loginToken": [
                        4,
                        "String!"
                    ],
                    "origin": [
                        4,
                        "String!"
                    ]
                }
            ],
            "initiateOTPProvisioningForAuthenticatedUser": [
                353
            ],
            "installApplication": [
                60,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ],
                    "version": [
                        4
                    ]
                }
            ],
            "installMarketplaceApp": [
                1,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ],
                    "version": [
                        4
                    ]
                }
            ],
            "markAgentChatThreadAsDoneInChannel": [
                1,
                {
                    "threadId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "markAppChannelThreadAsRead": [
                1,
                {
                    "input": [
                        377,
                        "MarkAppChannelThreadAsReadInput!"
                    ]
                }
            ],
            "moveAgentChatThreadToChannel": [
                1,
                {
                    "channelId": [
                        580
                    ],
                    "threadId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "openDirectMessage": [
                580,
                {
                    "workspaceMemberId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "prepareGettingStartedWorkflow": [
                329,
                {
                    "stepActionKey": [
                        326,
                        "GettingStartedStepActionKey!"
                    ]
                }
            ],
            "refreshEnterpriseValidityToken": [
                1
            ],
            "releaseEnterpriseServerBinding": [
                279
            ],
            "removeAgentChatMessageReaction": [
                27,
                {
                    "emoji": [
                        4,
                        "String!"
                    ],
                    "messageId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "removeQueryFromEventStream": [
                1,
                {
                    "input": [
                        488,
                        "RemoveQueryFromEventStreamInput!"
                    ]
                }
            ],
            "removeRecordShare": [
                480,
                {
                    "principal": [
                        477,
                        "RecordSharePrincipalInput!"
                    ],
                    "target": [
                        484,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "removeRoleFromAgent": [
                1,
                {
                    "agentId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "renewApplicationToken": [
                99,
                {
                    "applicationRefreshToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "renewToken": [
                108,
                {
                    "appToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "reopenAgentChatThreadInChannel": [
                1,
                {
                    "threadId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "reportAppConnectionAuthFailure": [
                1,
                {
                    "input": [
                        489,
                        "ReportAppConnectionAuthFailureInput!"
                    ]
                }
            ],
            "resendEmailVerificationToken": [
                490,
                {
                    "affiliatePartnerName": [
                        4
                    ],
                    "email": [
                        4,
                        "String!"
                    ],
                    "origin": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resendWorkspaceInvitation": [
                528,
                {
                    "appTokenId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetAiChatAssistantProfile": [
                36
            ],
            "resetCommandMenuItem": [
                176,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "resetPageLayoutTabToDefault": [
                441,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetPageLayoutToDefault": [
                440,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetPageLayoutWidgetToDefault": [
                444,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetTimelineActivityType": [
                556,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "retryChatMessage": [
                520,
                {
                    "modelId": [
                        4
                    ],
                    "threadId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "revokeAllOtherUserSessions": [
                2
            ],
            "revokeApiKey": [
                50,
                {
                    "input": [
                        491,
                        "RevokeApiKeyInput!"
                    ]
                }
            ],
            "revokeApplicationAuthorization": [
                1,
                {
                    "applicationAuthorizationId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "revokeTwoFactorAuthenticationRecoveryCode": [
                1,
                {
                    "userId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "revokeUserSession": [
                1,
                {
                    "userSessionId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "revokeWorkspaceApplicationAuthorization": [
                1,
                {
                    "applicationAuthorizationId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "rotateApplicationRegistrationClientSecret": [
                495,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "runAgent": [
                509,
                {
                    "input": [
                        505,
                        "RunAgentInput!"
                    ]
                }
            ],
            "runApplicationHealthCheck": [
                84,
                {
                    "applicationId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "runMyApplicationHealthCheck": [
                84,
                {
                    "applicationId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "saveImapSmtpCaldavAccount": [
                340,
                {
                    "connectionParameters": [
                        261,
                        "EmailAccountConnectionParameters!"
                    ],
                    "handle": [
                        4,
                        "String!"
                    ],
                    "id": [
                        580
                    ]
                }
            ],
            "sendAppChannelMessage": [
                519,
                {
                    "input": [
                        518,
                        "SendAppChannelMessageInput!"
                    ]
                }
            ],
            "sendChatMessage": [
                520,
                {
                    "browsingContext": [
                        356
                    ],
                    "channelId": [
                        580
                    ],
                    "fileAttachments": [
                        308,
                        "[FileAttachmentInput!]"
                    ],
                    "isAssistantMentioned": [
                        1
                    ],
                    "isAssistantParticipant": [
                        1
                    ],
                    "mentionedWorkspaceMemberIds": [
                        580,
                        "[UUID!]"
                    ],
                    "messageId": [
                        580,
                        "UUID!"
                    ],
                    "modelId": [
                        4
                    ],
                    "recipientWorkspaceMemberIds": [
                        580,
                        "[UUID!]"
                    ],
                    "shouldAssistantReply": [
                        1
                    ],
                    "text": [
                        4,
                        "String!"
                    ],
                    "threadId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "sendEmail": [
                523,
                {
                    "input": [
                        522,
                        "SendEmailInput!"
                    ]
                }
            ],
            "sendInboxMessage": [
                527,
                {
                    "input": [
                        526,
                        "SendInboxMessageInput!"
                    ]
                }
            ],
            "sendInvitations": [
                528,
                {
                    "emails": [
                        4,
                        "[String!]!"
                    ],
                    "roleId": [
                        580
                    ]
                }
            ],
            "sendMessageCampaign": [
                530,
                {
                    "input": [
                        529,
                        "SendMessageCampaignInput!"
                    ]
                }
            ],
            "sendMessageCampaignTest": [
                525,
                {
                    "input": [
                        531,
                        "SendMessageCampaignTestInput!"
                    ]
                }
            ],
            "setAppKeyValue": [
                54,
                {
                    "input": [
                        533,
                        "SetAppKeyValueInput!"
                    ]
                }
            ],
            "setApplicationPrimaryPublicDomain": [
                464,
                {
                    "applicationId": [
                        4,
                        "String!"
                    ],
                    "publicDomainId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "setBillingPartnerCode": [
                128,
                {
                    "partnerCode": [
                        4,
                        "String!"
                    ]
                }
            ],
            "setEnterpriseKey": [
                279,
                {
                    "enterpriseKey": [
                        4,
                        "String!"
                    ]
                }
            ],
            "setRecordPrivate": [
                480,
                {
                    "isPrivate": [
                        1,
                        "Boolean!"
                    ],
                    "target": [
                        484,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "setRecordShare": [
                480,
                {
                    "accessLevel": [
                        476,
                        "RecordShareAccessLevel!"
                    ],
                    "principal": [
                        477,
                        "RecordSharePrincipalInput!"
                    ],
                    "target": [
                        484,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "setResourceCreditSubscriptionPrice": [
                144,
                {
                    "priceId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "signIn": [
                113,
                {
                    "captchaToken": [
                        4
                    ],
                    "email": [
                        4,
                        "String!"
                    ],
                    "locale": [
                        4
                    ],
                    "password": [
                        4,
                        "String!"
                    ],
                    "verifyEmailRedirectPath": [
                        4
                    ]
                }
            ],
            "signOut": [
                1,
                {
                    "refreshToken": [
                        4
                    ]
                }
            ],
            "signUp": [
                113,
                {
                    "affiliatePartnerName": [
                        4
                    ],
                    "captchaToken": [
                        4
                    ],
                    "email": [
                        4,
                        "String!"
                    ],
                    "locale": [
                        4
                    ],
                    "password": [
                        4,
                        "String!"
                    ],
                    "verifyEmailRedirectPath": [
                        4
                    ]
                }
            ],
            "signUpInNewWorkspace": [
                539,
                {
                    "input": [
                        540
                    ]
                }
            ],
            "signUpInWorkspace": [
                539,
                {
                    "captchaToken": [
                        4
                    ],
                    "email": [
                        4,
                        "String!"
                    ],
                    "locale": [
                        4
                    ],
                    "password": [
                        4,
                        "String!"
                    ],
                    "verifyEmailRedirectPath": [
                        4
                    ],
                    "workspaceId": [
                        580
                    ],
                    "workspaceInviteHash": [
                        4
                    ],
                    "workspacePersonalInviteToken": [
                        4
                    ]
                }
            ],
            "skipSyncEmailOnboardingStep": [
                437,
                {
                    "isAutoSkipped": [
                        1,
                        "Boolean!"
                    ]
                }
            ],
            "snoozeAgentChatThreadInChannel": [
                1,
                {
                    "snoozedUntil": [
                        235,
                        "DateTime!"
                    ],
                    "threadId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "startAppChannelConversation": [
                519,
                {
                    "input": [
                        543,
                        "StartAppChannelConversationInput!"
                    ]
                }
            ],
            "startChannelSync": [
                162,
                {
                    "connectedAccountId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "startWorkspaceSetupChat": [
                544,
                {
                    "companyContext": [
                        356
                    ],
                    "personContext": [
                        356
                    ]
                }
            ],
            "stopAgentChatStream": [
                1,
                {
                    "threadId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "stopGenerate": [
                1,
                {
                    "input": [
                        545,
                        "StopGenerateInput!"
                    ]
                }
            ],
            "stopImpersonation": [
                546
            ],
            "switchBillingPlan": [
                144,
                {
                    "plan": [
                        131
                    ]
                }
            ],
            "switchSubscriptionInterval": [
                144
            ],
            "syncAppMessageFolders": [
                396,
                {
                    "input": [
                        553,
                        "SyncAppMessageFoldersInput!"
                    ]
                }
            ],
            "syncApplication": [
                743,
                {
                    "dryRun": [
                        1
                    ],
                    "inferDeletionFromMissingEntities": [
                        1
                    ],
                    "manifest": [
                        356,
                        "JSON!"
                    ]
                }
            ],
            "syncMarketplaceCatalog": [
                1
            ],
            "syncMcpServerTools": [
                384,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "trackAnalytics": [
                47,
                {
                    "event": [
                        4
                    ],
                    "name": [
                        4
                    ],
                    "properties": [
                        356
                    ],
                    "type": [
                        48,
                        "AnalyticsType!"
                    ]
                }
            ],
            "transferApplicationRegistrationOwnership": [
                94,
                {
                    "applicationRegistrationId": [
                        4,
                        "String!"
                    ],
                    "targetWorkspaceSubdomain": [
                        4,
                        "String!"
                    ]
                }
            ],
            "triggerAddPeopleToMessageListJob": [
                563,
                {
                    "input": [
                        562,
                        "TriggerAddPeopleToMessageListJobInput!"
                    ]
                }
            ],
            "triggerInstallApplication": [
                567,
                {
                    "input": [
                        564,
                        "TriggerInstallApplicationInput!"
                    ]
                }
            ],
            "triggerInstallApplicationJob": [
                566,
                {
                    "input": [
                        565,
                        "TriggerInstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUninstallApplication": [
                571,
                {
                    "input": [
                        568,
                        "TriggerUninstallApplicationInput!"
                    ]
                }
            ],
            "triggerUninstallApplicationJob": [
                570,
                {
                    "input": [
                        569,
                        "TriggerUninstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUpgradeApplication": [
                573,
                {
                    "input": [
                        572,
                        "TriggerUpgradeApplicationInput!"
                    ]
                }
            ],
            "uninstallApplication": [
                1,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "updateAgentChatChannel": [
                8,
                {
                    "channelId": [
                        580,
                        "UUID!"
                    ],
                    "input": [
                        585,
                        "UpdateAgentChatChannelInput!"
                    ]
                }
            ],
            "updateAgentChatThreadInboxState": [
                22,
                {
                    "action": [
                        18,
                        "AgentChatInboxAction!"
                    ],
                    "snoozedUntil": [
                        235
                    ],
                    "threadIds": [
                        580,
                        "[UUID!]!"
                    ]
                }
            ],
            "updateApiKey": [
                50,
                {
                    "input": [
                        587,
                        "UpdateApiKeyInput!"
                    ]
                }
            ],
            "updateAppMessageChannel": [
                389,
                {
                    "input": [
                        588,
                        "UpdateAppMessageChannelInput!"
                    ]
                }
            ],
            "updateApplication": [
                60,
                {
                    "id": [
                        580,
                        "UUID!"
                    ],
                    "input": [
                        589,
                        "UpdateApplicationInput!"
                    ]
                }
            ],
            "updateApplicationRegistration": [
                94,
                {
                    "input": [
                        590,
                        "UpdateApplicationRegistrationInput!"
                    ]
                }
            ],
            "updateApplicationRegistrationVariable": [
                98,
                {
                    "input": [
                        592,
                        "UpdateApplicationRegistrationVariableInput!"
                    ]
                }
            ],
            "updateCalendarChannel": [
                146,
                {
                    "input": [
                        594,
                        "UpdateCalendarChannelInput!"
                    ]
                }
            ],
            "updateCommandMenuItem": [
                176,
                {
                    "input": [
                        596,
                        "UpdateCommandMenuItemInput!"
                    ]
                }
            ],
            "updateEmailGroupChannel": [
                389,
                {
                    "input": [
                        597,
                        "UpdateEmailGroupChannelInput!"
                    ]
                }
            ],
            "updateFrontComponent": [
                316,
                {
                    "input": [
                        599,
                        "UpdateFrontComponentInput!"
                    ]
                }
            ],
            "updateGettingStarted": [
                325,
                {
                    "input": [
                        601,
                        "UpdateGettingStartedInput!"
                    ]
                }
            ],
            "updateInboxNotificationSettings": [
                688,
                {
                    "input": [
                        602,
                        "UpdateInboxNotificationSettingsInput!"
                    ]
                }
            ],
            "updateLabPublicFeatureFlag": [
                294,
                {
                    "input": [
                        603,
                        "UpdateLabPublicFeatureFlagInput!"
                    ]
                }
            ],
            "updateManyNavigationMenuItems": [
                416,
                {
                    "inputs": [
                        616,
                        "[UpdateOneNavigationMenuItemInput!]!"
                    ]
                }
            ],
            "updateManyObjects": [
                419,
                {
                    "inputs": [
                        617,
                        "[UpdateOneObjectInput!]!"
                    ]
                }
            ],
            "updateManyViewGroups": [
                713,
                {
                    "inputs": [
                        641,
                        "[UpdateViewGroupInput!]!"
                    ]
                }
            ],
            "updateMcpServer": [
                384,
                {
                    "input": [
                        606,
                        "UpdateMcpServerInput!"
                    ]
                }
            ],
            "updateMessageChannel": [
                389,
                {
                    "input": [
                        608,
                        "UpdateMessageChannelInput!"
                    ]
                }
            ],
            "updateMessageFolder": [
                396,
                {
                    "input": [
                        610,
                        "UpdateMessageFolderInput!"
                    ]
                }
            ],
            "updateMessageFolders": [
                396,
                {
                    "input": [
                        612,
                        "UpdateMessageFoldersInput!"
                    ]
                }
            ],
            "updateMyUserApplicationVariable": [
                1,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "key": [
                        4,
                        "String!"
                    ],
                    "value": [
                        4,
                        "String!"
                    ]
                }
            ],
            "updateNavigationMenuItem": [
                416,
                {
                    "input": [
                        616,
                        "UpdateOneNavigationMenuItemInput!"
                    ]
                }
            ],
            "updateOneAgent": [
                7,
                {
                    "input": [
                        586,
                        "UpdateAgentInput!"
                    ]
                }
            ],
            "updateOneApplicationVariable": [
                1,
                {
                    "applicationId": [
                        580
                    ],
                    "key": [
                        4,
                        "String!"
                    ],
                    "value": [
                        4,
                        "String!"
                    ]
                }
            ],
            "updateOneField": [
                296,
                {
                    "input": [
                        615,
                        "UpdateOneFieldMetadataInput!"
                    ]
                }
            ],
            "updateOneLogicFunction": [
                1,
                {
                    "input": [
                        604,
                        "UpdateLogicFunctionFromSourceInput!"
                    ]
                }
            ],
            "updateOneObject": [
                419,
                {
                    "input": [
                        617,
                        "UpdateOneObjectInput!"
                    ]
                }
            ],
            "updateOneRole": [
                493,
                {
                    "updateRoleInput": [
                        625,
                        "UpdateRoleInput!"
                    ]
                }
            ],
            "updatePageLayout": [
                440,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        618,
                        "UpdatePageLayoutInput!"
                    ]
                }
            ],
            "updatePageLayoutTab": [
                441,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        619,
                        "UpdatePageLayoutTabInput!"
                    ]
                }
            ],
            "updatePageLayoutWidget": [
                444,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        621,
                        "UpdatePageLayoutWidgetInput!"
                    ]
                }
            ],
            "updatePageLayoutWithTabsAndWidgets": [
                440,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        623,
                        "UpdatePageLayoutWithTabsInput!"
                    ]
                }
            ],
            "updatePasswordViaResetToken": [
                354,
                {
                    "newPassword": [
                        4,
                        "String!"
                    ],
                    "passwordResetToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "updateRelatedRecordPath": [
                485,
                {
                    "input": [
                        624,
                        "UpdateRelatedRecordPathInput!"
                    ]
                }
            ],
            "updateSkill": [
                541,
                {
                    "input": [
                        627,
                        "UpdateSkillInput!"
                    ]
                }
            ],
            "updateTabPresence": [
                1,
                {
                    "input": [
                        628,
                        "UpdateTabPresenceInput!"
                    ]
                }
            ],
            "updateTimelineActivityType": [
                556,
                {
                    "input": [
                        629,
                        "UpdateTimelineActivityTypeInput!"
                    ]
                }
            ],
            "updateUnsubscribeTopic": [
                583,
                {
                    "input": [
                        630,
                        "UpdateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "updateUsageLimit": [
                671,
                {
                    "input": [
                        631,
                        "UpdateUsageLimitInput!"
                    ]
                }
            ],
            "updateUserCreditsFallback": [
                123,
                {
                    "userCreditsFallback": [
                        686,
                        "UserCreditsFallback!"
                    ]
                }
            ],
            "updateUserEmail": [
                1,
                {
                    "newEmail": [
                        4,
                        "String!"
                    ],
                    "verifyEmailRedirectPath": [
                        4
                    ]
                }
            ],
            "updateValidationRule": [
                691,
                {
                    "input": [
                        632,
                        "UpdateValidationRuleInput!"
                    ]
                }
            ],
            "updateView": [
                696,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        643,
                        "UpdateViewInput!"
                    ]
                }
            ],
            "updateViewField": [
                699,
                {
                    "input": [
                        636,
                        "UpdateViewFieldInput!"
                    ]
                }
            ],
            "updateViewFieldGroup": [
                700,
                {
                    "input": [
                        634,
                        "UpdateViewFieldGroupInput!"
                    ]
                }
            ],
            "updateViewFilter": [
                709,
                {
                    "input": [
                        639,
                        "UpdateViewFilterInput!"
                    ]
                }
            ],
            "updateViewFilterGroup": [
                710,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        638,
                        "UpdateViewFilterGroupInput!"
                    ]
                }
            ],
            "updateViewGroup": [
                713,
                {
                    "input": [
                        641,
                        "UpdateViewGroupInput!"
                    ]
                }
            ],
            "updateViewSort": [
                717,
                {
                    "input": [
                        644,
                        "UpdateViewSortInput!"
                    ]
                }
            ],
            "updateWebhook": [
                720,
                {
                    "input": [
                        646,
                        "UpdateWebhookInput!"
                    ]
                }
            ],
            "updateWorkspace": [
                728,
                {
                    "data": [
                        650,
                        "UpdateWorkspaceInput!"
                    ]
                }
            ],
            "updateWorkspaceAllowedEmbeddingOrigins": [
                728,
                {
                    "data": [
                        648,
                        "UpdateWorkspaceAllowedEmbeddingOriginsInput!"
                    ]
                }
            ],
            "updateWorkspaceIframeMediaPermissions": [
                728,
                {
                    "data": [
                        649,
                        "UpdateWorkspaceIframeMediaPermissionsInput!"
                    ]
                }
            ],
            "updateWorkspaceMemberRole": [
                738,
                {
                    "roleId": [
                        580,
                        "UUID!"
                    ],
                    "workspaceMemberId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "updateWorkspaceMemberSettings": [
                1,
                {
                    "input": [
                        651,
                        "UpdateWorkspaceMemberSettingsInput!"
                    ]
                }
            ],
            "uploadAppTarball": [
                94,
                {
                    "file": [
                        652,
                        "Upload!"
                    ],
                    "universalIdentifier": [
                        4
                    ]
                }
            ],
            "uploadApplicationFile": [
                307,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "file": [
                        652,
                        "Upload!"
                    ],
                    "fileFolder": [
                        309,
                        "FileFolder!"
                    ],
                    "filePath": [
                        4,
                        "String!"
                    ]
                }
            ],
            "uploadFilesFieldFileByUniversalIdentifier": [
                311,
                {
                    "fieldMetadataUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "file": [
                        652,
                        "Upload!"
                    ]
                }
            ],
            "uploadNewWorkspaceLogo": [
                311,
                {
                    "file": [
                        652,
                        "Upload!"
                    ],
                    "workspaceId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "uploadWorkspaceLogo": [
                311,
                {
                    "file": [
                        652,
                        "Upload!"
                    ]
                }
            ],
            "uploadWorkspaceMemberProfilePicture": [
                311,
                {
                    "file": [
                        652,
                        "Upload!"
                    ]
                }
            ],
            "upsertFieldPermissions": [
                303,
                {
                    "upsertFieldPermissionsInput": [
                        653,
                        "UpsertFieldPermissionsInput!"
                    ]
                }
            ],
            "upsertFieldsWidget": [
                696,
                {
                    "input": [
                        656,
                        "UpsertFieldsWidgetInput!"
                    ]
                }
            ],
            "upsertObjectPermissions": [
                427,
                {
                    "upsertObjectPermissionsInput": [
                        657,
                        "UpsertObjectPermissionsInput!"
                    ]
                }
            ],
            "upsertPermissionFlags": [
                494,
                {
                    "upsertPermissionFlagsInput": [
                        658,
                        "UpsertPermissionFlagsInput!"
                    ]
                }
            ],
            "upsertRowLevelPermissionRules": [
                660,
                {
                    "input": [
                        659,
                        "UpsertRowLevelPermissionRulesInput!"
                    ]
                }
            ],
            "upsertViewWidget": [
                696,
                {
                    "input": [
                        661,
                        "UpsertViewWidgetInput!"
                    ]
                }
            ],
            "upsertWebPushSubscription": [
                1,
                {
                    "input": [
                        667,
                        "UpsertWebPushSubscriptionInput!"
                    ]
                }
            ],
            "validateApprovedAccessDomain": [
                102,
                {
                    "input": [
                        689,
                        "ValidateApprovedAccessDomainInput!"
                    ]
                }
            ],
            "verifyEmailAndGetLoginToken": [
                693,
                {
                    "captchaToken": [
                        4
                    ],
                    "email": [
                        4,
                        "String!"
                    ],
                    "emailVerificationToken": [
                        4,
                        "String!"
                    ],
                    "origin": [
                        4,
                        "String!"
                    ]
                }
            ],
            "verifyEmailAndGetWorkspaceAgnosticToken": [
                113,
                {
                    "captchaToken": [
                        4
                    ],
                    "email": [
                        4,
                        "String!"
                    ],
                    "emailVerificationToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "verifyEmailingDomain": [
                265,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "verifyTwoFactorAuthenticationMethodForAuthenticatedUser": [
                694,
                {
                    "otp": [
                        4,
                        "String!"
                    ]
                }
            ],
            "__typename": [
                4
            ]
        },
        "NativeModelCapabilities": {
            "twitterSearch": [
                1
            ],
            "webSearch": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "NavigationMenuItem": {
            "agentChatChannelId": [
                580
            ],
            "agentId": [
                580
            ],
            "applicationId": [
                580
            ],
            "builtInSectionKey": [
                4
            ],
            "color": [
                4
            ],
            "createdAt": [
                235
            ],
            "folderId": [
                580
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "link": [
                4
            ],
            "name": [
                4
            ],
            "nativePageKey": [
                4
            ],
            "pageLayoutId": [
                580
            ],
            "parentId": [
                580
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                580
            ],
            "targetRecordId": [
                580
            ],
            "targetRecordIdentifier": [
                473
            ],
            "type": [
                417
            ],
            "universalIdentifier": [
                580
            ],
            "updatedAt": [
                235
            ],
            "userWorkspaceId": [
                580
            ],
            "viewId": [
                580
            ],
            "visibleItemLimit": [
                2
            ],
            "workflowId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "NavigationMenuItemType": {},
        "NotesConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "Object": {
            "applicationId": [
                580
            ],
            "color": [
                4
            ],
            "createdAt": [
                235
            ],
            "description": [
                4
            ],
            "disabledObjectPermissionActions": [
                4
            ],
            "duplicateCriteria": [
                4
            ],
            "fields": [
                422,
                {
                    "filter": [
                        301,
                        "FieldFilter!"
                    ],
                    "paging": [
                        233,
                        "CursorPaging!"
                    ]
                }
            ],
            "fieldsList": [
                296
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "imageIdentifierFieldMetadataId": [
                580
            ],
            "indexMetadataList": [
                345
            ],
            "indexMetadatas": [
                424,
                {
                    "filter": [
                        348,
                        "IndexFilter!"
                    ],
                    "paging": [
                        233,
                        "CursorPaging!"
                    ]
                }
            ],
            "isActive": [
                1
            ],
            "isAuditLogged": [
                1
            ],
            "isLabelSyncedWithName": [
                1
            ],
            "isRemote": [
                1
            ],
            "isSearchable": [
                1
            ],
            "isSystem": [
                1
            ],
            "isUICreatable": [
                1
            ],
            "isUIEditable": [
                1
            ],
            "isUIReadOnly": [
                1
            ],
            "labelIdentifierFieldMetadataId": [
                580
            ],
            "labelPlural": [
                4
            ],
            "labelSingular": [
                4
            ],
            "namePlural": [
                4
            ],
            "nameSingular": [
                4
            ],
            "openRecordIn": [
                426
            ],
            "searchFieldMetadataList": [
                515
            ],
            "shortcut": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "ObjectConnection": {
            "edges": [
                421
            ],
            "pageInfo": [
                439
            ],
            "__typename": [
                4
            ]
        },
        "ObjectEdge": {
            "cursor": [
                185
            ],
            "node": [
                419
            ],
            "__typename": [
                4
            ]
        },
        "ObjectFieldsConnection": {
            "edges": [
                300
            ],
            "pageInfo": [
                439
            ],
            "__typename": [
                4
            ]
        },
        "ObjectFilter": {
            "and": [
                423
            ],
            "id": [
                581
            ],
            "isActive": [
                145
            ],
            "isRemote": [
                145
            ],
            "isSearchable": [
                145
            ],
            "isSystem": [
                145
            ],
            "isUICreatable": [
                145
            ],
            "isUIEditable": [
                145
            ],
            "isUIReadOnly": [
                145
            ],
            "or": [
                423
            ],
            "universalIdentifier": [
                581
            ],
            "__typename": [
                4
            ]
        },
        "ObjectIndexMetadatasConnection": {
            "edges": [
                346
            ],
            "pageInfo": [
                439
            ],
            "__typename": [
                4
            ]
        },
        "ObjectMetadataCommandMenuItemPayload": {
            "objectMetadataItemId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ObjectOpenRecordIn": {},
        "ObjectPermission": {
            "canDestroyObjectRecords": [
                1
            ],
            "canReadObjectRecords": [
                1
            ],
            "canSoftDeleteObjectRecords": [
                1
            ],
            "canUpdateObjectRecords": [
                1
            ],
            "objectMetadataId": [
                580
            ],
            "restrictedFields": [
                356
            ],
            "rowLevelPermissionPredicateGroups": [
                497
            ],
            "rowLevelPermissionPredicates": [
                496
            ],
            "uneditableFields": [
                580
            ],
            "unreadableFields": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ObjectPermissionInput": {
            "canDestroyObjectRecords": [
                1
            ],
            "canReadObjectRecords": [
                1
            ],
            "canSoftDeleteObjectRecords": [
                1
            ],
            "canUpdateObjectRecords": [
                1
            ],
            "objectMetadataId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ObjectRecordCount": {
            "objectNamePlural": [
                4
            ],
            "totalCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "ObjectRecordEvent": {
            "action": [
                234
            ],
            "objectNameSingular": [
                4
            ],
            "properties": [
                431
            ],
            "recordId": [
                4
            ],
            "userId": [
                4
            ],
            "workspaceMemberId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ObjectRecordEventProperties": {
            "after": [
                356
            ],
            "before": [
                356
            ],
            "diff": [
                356
            ],
            "updatedFields": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ObjectRecordEventWithQueryIds": {
            "objectRecordEvent": [
                430
            ],
            "queryIds": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ObjectRecordGroupByDateGranularity": {},
        "ObjectRecordsPermissions": {
            "canCreateAllRecords": [
                1
            ],
            "canDestroyAllRecords": [
                1
            ],
            "canReadAllRecords": [
                1
            ],
            "canReadSomeRecords": [
                1
            ],
            "canSoftDeleteAllRecords": [
                1
            ],
            "canUpdateAllRecords": [
                1
            ],
            "objectMetadataId": [
                580
            ],
            "restrictedFields": [
                356
            ],
            "rowLevelRecordsPermissions": [
                504
            ],
            "uneditableFields": [
                580
            ],
            "unreadableFields": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "OnboardingStatus": {},
        "OnboardingStepNavigation": {
            "onboardingStatus": [
                435
            ],
            "previousOnboardingStatus": [
                435
            ],
            "__typename": [
                4
            ]
        },
        "OnboardingStepSuccess": {
            "success": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "OpenRecordIn": {},
        "PageInfo": {
            "endCursor": [
                185
            ],
            "hasNextPage": [
                1
            ],
            "hasPreviousPage": [
                1
            ],
            "startCursor": [
                185
            ],
            "__typename": [
                4
            ]
        },
        "PageLayout": {
            "applicationId": [
                580
            ],
            "createdAt": [
                235
            ],
            "defaultTabToFocusOnMobileAndSidePanelId": [
                580
            ],
            "deletedAt": [
                235
            ],
            "id": [
                580
            ],
            "isFirstTabPinned": [
                1
            ],
            "isSystemSideEffect": [
                1
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                580
            ],
            "tabs": [
                441
            ],
            "type": [
                443
            ],
            "universalIdentifier": [
                580
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutTab": {
            "applicationId": [
                580
            ],
            "createdAt": [
                235
            ],
            "deletedAt": [
                235
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "isOverridden": [
                1
            ],
            "isSystemSideEffect": [
                1
            ],
            "layoutMode": [
                442
            ],
            "pageLayoutId": [
                580
            ],
            "position": [
                9
            ],
            "title": [
                4
            ],
            "universalIdentifier": [
                580
            ],
            "updatedAt": [
                235
            ],
            "widgets": [
                444
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutTabLayoutMode": {},
        "PageLayoutType": {},
        "PageLayoutWidget": {
            "applicationGrantedIframeMediaPermissions": [
                338
            ],
            "applicationId": [
                580
            ],
            "applicationName": [
                4
            ],
            "conditionalAvailability": [
                356
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalDisplay": [
                356
            ],
            "configuration": [
                721
            ],
            "createdAt": [
                235
            ],
            "deletedAt": [
                235
            ],
            "gridPosition": [
                335
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "isOverridden": [
                1
            ],
            "isSystemSideEffect": [
                1
            ],
            "objectMetadataId": [
                580
            ],
            "pageLayoutTabId": [
                580
            ],
            "position": [
                447
            ],
            "title": [
                4
            ],
            "type": [
                723
            ],
            "universalIdentifier": [
                580
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutWidgetCanvasPosition": {
            "layoutMode": [
                442
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutWidgetGridPosition": {
            "column": [
                2
            ],
            "columnSpan": [
                2
            ],
            "layoutMode": [
                442
            ],
            "row": [
                2
            ],
            "rowSpan": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutWidgetPosition": {
            "on_PageLayoutWidgetCanvasPosition": [
                445
            ],
            "on_PageLayoutWidgetGridPosition": [
                446
            ],
            "on_PageLayoutWidgetVerticalListPosition": [
                449
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutWidgetVerticalListHeightBehavior": {},
        "PageLayoutWidgetVerticalListPosition": {
            "heightBehavior": [
                448
            ],
            "index": [
                2
            ],
            "layoutMode": [
                442
            ],
            "__typename": [
                4
            ]
        },
        "PathCommandMenuItemPayload": {
            "path": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "PermissionFlag": {
            "applicationId": [
                580
            ],
            "createdAt": [
                235
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "key": [
                4
            ],
            "label": [
                4
            ],
            "permissionType": [
                4
            ],
            "universalIdentifier": [
                580
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "PermissionFlagType": {},
        "PieChartConfiguration": {
            "aggregateFieldMetadataId": [
                580
            ],
            "aggregateOperation": [
                34
            ],
            "color": [
                4
            ],
            "configurationType": [
                722
            ],
            "dateGranularity": [
                433
            ],
            "description": [
                4
            ],
            "displayDataLabel": [
                1
            ],
            "displayLegend": [
                1
            ],
            "filter": [
                356
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "groupByFieldMetadataId": [
                580
            ],
            "groupBySubFieldName": [
                4
            ],
            "hideEmptyCategory": [
                1
            ],
            "manualSortOrder": [
                4
            ],
            "numberFormat": [
                163
            ],
            "orderBy": [
                334
            ],
            "showCenterMetric": [
                1
            ],
            "splitMultiValueFields": [
                1
            ],
            "timezone": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "PieChartData": {
            "data": [
                456
            ],
            "formattedToRawLookup": [
                356
            ],
            "hasTooManyGroups": [
                1
            ],
            "showCenterMetric": [
                1
            ],
            "showDataLabels": [
                1
            ],
            "showLegend": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "PieChartDataInput": {
            "configuration": [
                356
            ],
            "objectMetadataId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "PieChartDataItem": {
            "key": [
                4
            ],
            "value": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "PlaceDetailsResult": {
            "city": [
                4
            ],
            "country": [
                4
            ],
            "location": [
                368
            ],
            "postcode": [
                4
            ],
            "state": [
                4
            ],
            "street": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "PreviewMessageCampaignAudienceInput": {
            "listId": [
                4
            ],
            "unsubscribeTopicId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "PreviewMessageCampaignSendInput": {
            "campaignId": [
                4
            ],
            "scheduledAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "PreviewMessageCampaignSendOutputDTO": {
            "audience": [
                157
            ],
            "blockers": [
                388
            ],
            "__typename": [
                4
            ]
        },
        "PublicApplicationRegistration": {
            "id": [
                580
            ],
            "isClaimingVerifiedClientName": [
                1
            ],
            "isVerified": [
                1
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "oAuthScopes": [
                4
            ],
            "websiteUrl": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "PublicCalendarChannel": {
            "connectedAccount": [
                181
            ],
            "connectedAccountId": [
                580
            ],
            "handle": [
                4
            ],
            "id": [
                580
            ],
            "visibility": [
                150
            ],
            "__typename": [
                4
            ]
        },
        "PublicConnectionParametersOutput": {
            "connectionSecurity": [
                262
            ],
            "host": [
                4
            ],
            "port": [
                9
            ],
            "username": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "PublicDomain": {
            "applicationId": [
                580
            ],
            "createdAt": [
                235
            ],
            "domain": [
                4
            ],
            "id": [
                580
            ],
            "isValidated": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "PublicFeatureFlag": {
            "key": [
                295
            ],
            "metadata": [
                466
            ],
            "__typename": [
                4
            ]
        },
        "PublicFeatureFlagMetadata": {
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "imagePath": [
                4
            ],
            "label": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "PublicImapSmtpCaldavConnectionParameters": {
            "CALDAV": [
                463
            ],
            "IMAP": [
                463
            ],
            "SMTP": [
                463
            ],
            "__typename": [
                4
            ]
        },
        "PublicWorkspaceData": {
            "authBypassProviders": [
                104
            ],
            "authProviders": [
                105
            ],
            "displayName": [
                4
            ],
            "id": [
                580
            ],
            "logo": [
                4
            ],
            "workspaceUrls": [
                747
            ],
            "__typename": [
                4
            ]
        },
        "PublicWorkspaceDataSummary": {
            "displayName": [
                4
            ],
            "id": [
                580
            ],
            "logo": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "Query": {
            "accessGroupPropagationProgress": [
                0
            ],
            "agentChatChannelRoles": [
                11
            ],
            "agentChatChannelSummaries": [
                12
            ],
            "agentChatChannelThreadIds": [
                14,
                {
                    "after": [
                        4
                    ],
                    "assignment": [
                        10
                    ],
                    "channelId": [
                        580,
                        "UUID!"
                    ],
                    "filter": [
                        13
                    ],
                    "first": [
                        2
                    ],
                    "status": [
                        15
                    ]
                }
            ],
            "agentChatChannels": [
                8
            ],
            "agentChatDirectMessageUnreadCounts": [
                16
            ],
            "agentChatOpenThreadsSummary": [
                19
            ],
            "agentRunInsights": [
                30,
                {
                    "agentId": [
                        580,
                        "UUID!"
                    ],
                    "timeZone": [
                        4,
                        "String!"
                    ]
                }
            ],
            "agentRunSummaries": [
                31
            ],
            "agentRuns": [
                29,
                {
                    "agentId": [
                        580,
                        "UUID!"
                    ],
                    "limit": [
                        2,
                        "Int!"
                    ]
                }
            ],
            "aiChatUsage": [
                38
            ],
            "aiChatUserCreditsUsage": [
                39
            ],
            "apiKey": [
                50,
                {
                    "input": [
                        322,
                        "GetApiKeyInput!"
                    ]
                }
            ],
            "apiKeys": [
                50
            ],
            "appConnection": [
                53,
                {
                    "id": [
                        21,
                        "ID!"
                    ]
                }
            ],
            "appConnections": [
                53,
                {
                    "filter": [
                        365
                    ]
                }
            ],
            "appKeyValue": [
                54,
                {
                    "key": [
                        4,
                        "String!"
                    ],
                    "scope": [
                        55
                    ]
                }
            ],
            "appMessageChannels": [
                389,
                {
                    "filter": [
                        366
                    ]
                }
            ],
            "appMessageFolders": [
                396,
                {
                    "filter": [
                        367
                    ]
                }
            ],
            "applicationConnectedAccounts": [
                68,
                {
                    "applicationId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "applicationConnectionProviders": [
                70,
                {
                    "applicationId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "applicationCoreGraphqlSchema": [
                4,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "applicationRegistrationTarballUrl": [
                4,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "applicationSdkClientChecksums": [
                514,
                {
                    "applicationId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "barChartData": [
                116,
                {
                    "input": [
                        117,
                        "BarChartDataInput!"
                    ]
                }
            ],
            "billingPartnerCode": [
                128
            ],
            "billingPlans": [
                130
            ],
            "billingPortalSession": [
                137,
                {
                    "forPaymentMethodUpdate": [
                        1
                    ],
                    "returnUrlPath": [
                        4
                    ]
                }
            ],
            "calendarChannels": [
                462
            ],
            "callRecordingIdForCalendarEvent": [
                580,
                {
                    "calendarEventId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "chatMessages": [
                25,
                {
                    "agentUniversalIdentifier": [
                        580
                    ],
                    "threadId": [
                        580
                    ],
                    "threadKey": [
                        4
                    ]
                }
            ],
            "chatStreamCatchupChunks": [
                165,
                {
                    "agentUniversalIdentifier": [
                        580
                    ],
                    "threadId": [
                        580
                    ],
                    "threadKey": [
                        4
                    ]
                }
            ],
            "chatThread": [
                20,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "checkUserExists": [
                168,
                {
                    "captchaToken": [
                        4
                    ],
                    "email": [
                        4,
                        "String!"
                    ]
                }
            ],
            "checkWorkspaceInviteHashIsValid": [
                737,
                {
                    "inviteHash": [
                        4,
                        "String!"
                    ]
                }
            ],
            "checkWorkspaceSubdomainAvailability": [
                547,
                {
                    "subdomain": [
                        4,
                        "String!"
                    ]
                }
            ],
            "commandMenuItem": [
                176,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "commandMenuItems": [
                176
            ],
            "connectionChecks": [
                184,
                {
                    "connectionProviderId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "currentUser": [
                684
            ],
            "currentUserApplicationAuthorizations": [
                61
            ],
            "currentUserSessions": [
                687
            ],
            "currentWorkspace": [
                728
            ],
            "enterpriseCheckoutSession": [
                4,
                {
                    "billingInterval": [
                        4
                    ]
                }
            ],
            "enterprisePortalSession": [
                4,
                {
                    "returnUrlPath": [
                        4
                    ]
                }
            ],
            "enterpriseSubscriptionStatus": [
                280
            ],
            "eventLogs": [
                287,
                {
                    "input": [
                        286,
                        "EventLogQueryInput!"
                    ]
                }
            ],
            "exportApplication": [
                74,
                {
                    "shouldIncludeDependencies": [
                        1
                    ],
                    "shouldIncludeLogicFunctionSources": [
                        1
                    ],
                    "shouldIncludePublicAssets": [
                        1
                    ],
                    "shouldIncludeSourceDependencies": [
                        1
                    ],
                    "shouldIncludeSourceFiles": [
                        1
                    ],
                    "universalIdentifier": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "field": [
                296,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "fields": [
                298,
                {
                    "filter": [
                        301,
                        "FieldFilter!"
                    ],
                    "paging": [
                        233,
                        "CursorPaging!"
                    ]
                }
            ],
            "findApplicationPendingDeferredOperationCount": [
                2,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findApplicationRegistrationByClientId": [
                461,
                {
                    "clientId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findApplicationRegistrationByUniversalIdentifier": [
                94,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findApplicationRegistrationMonitoring": [
                86,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "periodEnd": [
                        235
                    ],
                    "periodStart": [
                        235
                    ]
                }
            ],
            "findApplicationRegistrationStats": [
                96,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "periodEnd": [
                        235
                    ],
                    "periodStart": [
                        235
                    ]
                }
            ],
            "findApplicationRegistrationVariables": [
                98,
                {
                    "applicationRegistrationId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findClaimableApplicationRegistration": [
                169,
                {
                    "sourcePackage": [
                        4
                    ],
                    "universalIdentifier": [
                        4
                    ]
                }
            ],
            "findInstallApplicationJobStatus": [
                359,
                {
                    "jobId": [
                        4
                    ],
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findManyAgents": [
                7
            ],
            "findManyApplicationRegistrations": [
                94
            ],
            "findManyApplications": [
                60
            ],
            "findManyEventMetadata": [
                290
            ],
            "findManyLogicFunctions": [
                369
            ],
            "findManyMarketplaceApps": [
                378,
                {
                    "universalIdentifiers": [
                        4,
                        "[String!]"
                    ]
                }
            ],
            "findManyPublicDomains": [
                464
            ],
            "findMarketplaceAppDetail": [
                379,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findOneAgent": [
                7,
                {
                    "input": [
                        24,
                        "AgentIdInput!"
                    ]
                }
            ],
            "findOneApplication": [
                60,
                {
                    "id": [
                        580
                    ],
                    "universalIdentifier": [
                        580
                    ]
                }
            ],
            "findOneApplicationRegistration": [
                94,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findOneLogicFunction": [
                369,
                {
                    "input": [
                        373,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "findUninstallApplicationJobStatus": [
                359,
                {
                    "jobId": [
                        4
                    ],
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findUpgradeApplicationJobStatus": [
                359,
                {
                    "jobId": [
                        4
                    ],
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findWorkspaceAiStats": [
                730
            ],
            "findWorkspaceFromInviteHash": [
                735,
                {
                    "inviteHash": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findWorkspaceInvitations": [
                736
            ],
            "frontComponent": [
                316,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "frontComponents": [
                316
            ],
            "getAddressDetails": [
                457,
                {
                    "placeId": [
                        4,
                        "String!"
                    ],
                    "token": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getAiSystemPromptPreview": [
                44
            ],
            "getApiKeyRoles": [
                493
            ],
            "getApprovedAccessDomains": [
                102
            ],
            "getAutoCompleteAddress": [
                110,
                {
                    "address": [
                        4,
                        "String!"
                    ],
                    "country": [
                        4
                    ],
                    "isFieldCity": [
                        1
                    ],
                    "token": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getAvailablePackages": [
                356,
                {
                    "input": [
                        373,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "getConnectedImapSmtpCaldavAccount": [
                183,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "getEmailingDomains": [
                265
            ],
            "getInviteSuggestions": [
                355
            ],
            "getJobs": [
                359,
                {
                    "jobIds": [
                        4,
                        "[String!]!"
                    ]
                }
            ],
            "getLogicFunctionSourceCode": [
                4,
                {
                    "input": [
                        373,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "getPageLayout": [
                440,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutTab": [
                441,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutTabs": [
                441,
                {
                    "pageLayoutId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutWidget": [
                444,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutWidgets": [
                444,
                {
                    "pageLayoutTabId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayouts": [
                440,
                {
                    "objectMetadataId": [
                        4
                    ],
                    "pageLayoutType": [
                        443
                    ]
                }
            ],
            "getPermissionFlags": [
                451
            ],
            "getPublicWorkspaceDataByDomain": [
                468,
                {
                    "origin": [
                        4
                    ]
                }
            ],
            "getPublicWorkspaceDataById": [
                469,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "getResourceCreditUsage": [
                136
            ],
            "getRole": [
                493,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "getRoles": [
                493
            ],
            "getSSOIdentityProviders": [
                313
            ],
            "getToolIndex": [
                560
            ],
            "getToolInputSchema": [
                356,
                {
                    "toolName": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getUsageAnalytics": [
                668,
                {
                    "input": [
                        669
                    ]
                }
            ],
            "getView": [
                696,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewField": [
                699,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroup": [
                700,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroups": [
                700,
                {
                    "viewId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFields": [
                699,
                {
                    "viewId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilter": [
                709,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroup": [
                710,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroups": [
                710,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewFilters": [
                709,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewGroup": [
                713,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewGroups": [
                713,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewSort": [
                717,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewSorts": [
                717,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViews": [
                696,
                {
                    "objectMetadataId": [
                        4
                    ],
                    "viewTypes": [
                        719,
                        "[ViewType!]"
                    ]
                }
            ],
            "getWorkspaceCreationDefaults": [
                733
            ],
            "gettingStartedProgress": [
                325
            ],
            "gettingStartedWorkflowPreviews": [
                330
            ],
            "githubClaimAuthorizationUrl": [
                4,
                {
                    "applicationRegistrationId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "isApplicationStopped": [
                1,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "lineChartData": [
                361,
                {
                    "input": [
                        362,
                        "LineChartDataInput!"
                    ]
                }
            ],
            "listPlans": [
                130
            ],
            "mcpServer": [
                384,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "mcpServers": [
                384
            ],
            "messageSuppressions": [
                401,
                {
                    "input": [
                        314,
                        "FindMessageSuppressionsInput!"
                    ]
                }
            ],
            "metadataTranslations": [
                406,
                {
                    "input": [
                        409,
                        "MetadataTranslationsInput!"
                    ]
                }
            ],
            "minimalMetadata": [
                410
            ],
            "mostlyEmptyFieldMetadataIds": [
                580,
                {
                    "objectMetadataId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "myApplicationPreferences": [
                93
            ],
            "myCalendarChannels": [
                146,
                {
                    "connectedAccountId": [
                        580
                    ]
                }
            ],
            "myConnectedAccounts": [
                181
            ],
            "myMessageChannels": [
                389,
                {
                    "connectedAccountId": [
                        580
                    ]
                }
            ],
            "myMessageFolders": [
                396,
                {
                    "messageChannelId": [
                        580
                    ]
                }
            ],
            "myUserApplicationVariables": [
                739
            ],
            "navigationMenuItem": [
                416,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "navigationMenuItems": [
                416
            ],
            "object": [
                419,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "objectRecordCounts": [
                429
            ],
            "objects": [
                420,
                {
                    "filter": [
                        423,
                        "ObjectFilter!"
                    ],
                    "paging": [
                        233,
                        "CursorPaging!"
                    ]
                }
            ],
            "onlineWorkspaceMemberIds": [
                580
            ],
            "pieChartData": [
                454,
                {
                    "input": [
                        455,
                        "PieChartDataInput!"
                    ]
                }
            ],
            "previewMessageCampaignAudience": [
                157,
                {
                    "input": [
                        458,
                        "PreviewMessageCampaignAudienceInput!"
                    ]
                }
            ],
            "previewMessageCampaignSend": [
                460,
                {
                    "input": [
                        459,
                        "PreviewMessageCampaignSendInput!"
                    ]
                }
            ],
            "publicMarketplaceAppDetail": [
                379,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "publicMarketplaceApps": [
                378
            ],
            "recordPermissions": [
                475,
                {
                    "targets": [
                        484,
                        "[RecordTargetInput!]!"
                    ]
                }
            ],
            "recordSharing": [
                480,
                {
                    "target": [
                        484,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "relatedRecordPaths": [
                485
            ],
            "skill": [
                541,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "skills": [
                541
            ],
            "timelineActivityTypes": [
                556
            ],
            "twoFactorAuthenticationBackupCodeStatus": [
                574
            ],
            "twoFactorAuthenticationRecoveryStatus": [
                579,
                {
                    "userId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "unsubscribeTopics": [
                583
            ],
            "usageLimits": [
                671
            ],
            "usageQuotaDefinitions": [
                675
            ],
            "usageQuotaScopeConsumption": [
                677,
                {
                    "input": [
                        678,
                        "UsageQuotaScopeInput!"
                    ]
                }
            ],
            "usageQuotasWithConsumption": [
                679
            ],
            "validatePasswordResetToken": [
                690,
                {
                    "passwordResetToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "validationRules": [
                691,
                {
                    "objectMetadataId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "validationRulesReadingField": [
                691,
                {
                    "fieldMetadataId": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "webhook": [
                720,
                {
                    "id": [
                        580,
                        "UUID!"
                    ]
                }
            ],
            "webhooks": [
                720
            ],
            "workspaceApplicationAuthorizations": [
                61,
                {
                    "applicationId": [
                        580
                    ]
                }
            ],
            "workspaceApplicationConnectedMemberCounts": [
                69
            ],
            "__typename": [
                4
            ]
        },
        "RatioAggregateConfig": {
            "fieldMetadataId": [
                580
            ],
            "optionValue": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "RecordExport": {
            "downloadPath": [
                4
            ],
            "errorMessage": [
                4
            ],
            "filename": [
                4
            ],
            "id": [
                580
            ],
            "progress": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "RecordIdentifier": {
            "id": [
                580
            ],
            "imageIdentifier": [
                4
            ],
            "labelIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "RecordPermissionsDTO": {
            "canDelete": [
                1
            ],
            "canRead": [
                1
            ],
            "canSoftDelete": [
                1
            ],
            "canUpdate": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "RecordPermissionsResult": {
            "objectMetadataId": [
                580
            ],
            "permissions": [
                474
            ],
            "recordId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "RecordShareAccessLevel": {},
        "RecordSharePrincipalInput": {
            "roleId": [
                580
            ],
            "workspaceMemberId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "RecordSharePrincipalType": {},
        "RecordShareRowCause": {},
        "RecordSharingDTO": {
            "canManageSharing": [
                1
            ],
            "hasManagedGeneralAccess": [
                1
            ],
            "isPrivate": [
                1
            ],
            "isShareable": [
                1
            ],
            "permissions": [
                474
            ],
            "roles": [
                482
            ],
            "shares": [
                481
            ],
            "__typename": [
                4
            ]
        },
        "RecordSharingGrantDTO": {
            "accessLevel": [
                476
            ],
            "id": [
                21
            ],
            "principalId": [
                580
            ],
            "principalRoleId": [
                580
            ],
            "principalType": [
                478
            ],
            "rowCause": [
                479
            ],
            "__typename": [
                4
            ]
        },
        "RecordSharingRoleDTO": {
            "canRead": [
                1
            ],
            "canUpdate": [
                1
            ],
            "id": [
                580
            ],
            "label": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "RecordTableConfiguration": {
            "configurationType": [
                722
            ],
            "isUIEditable": [
                1
            ],
            "recordLimit": [
                2
            ],
            "viewId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "RecordTargetInput": {
            "objectMetadataId": [
                580
            ],
            "recordId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "RelatedRecordPath": {
            "firstFieldMetadataId": [
                580
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "isInherent": [
                1
            ],
            "objectMetadataId": [
                580
            ],
            "secondFieldMetadataId": [
                580
            ],
            "thirdFieldMetadataId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "Relation": {
            "sourceFieldMetadata": [
                296
            ],
            "sourceObjectMetadata": [
                419
            ],
            "targetFieldMetadata": [
                296
            ],
            "targetObjectMetadata": [
                419
            ],
            "type": [
                487
            ],
            "__typename": [
                4
            ]
        },
        "RelationType": {},
        "RemoveQueryFromEventStreamInput": {
            "eventStreamId": [
                4
            ],
            "queryId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ReportAppConnectionAuthFailureInput": {
            "id": [
                21
            ],
            "reason": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ResendEmailVerificationToken": {
            "success": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "RevokeApiKeyInput": {
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "RichTextBody": {
            "blocknote": [
                4
            ],
            "markdown": [
                4
            ],
            "tiptap": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "Role": {
            "agents": [
                7
            ],
            "apiKeys": [
                51
            ],
            "applicationId": [
                580
            ],
            "areRecordPermissionsEditable": [
                1
            ],
            "canAccessAllAgentChatChannels": [
                1
            ],
            "canAccessAllTools": [
                1
            ],
            "canBeAssignedToAgents": [
                1
            ],
            "canBeAssignedToApiKeys": [
                1
            ],
            "canBeAssignedToUsers": [
                1
            ],
            "canDestroyAllObjectRecords": [
                1
            ],
            "canReadAllObjectRecords": [
                1
            ],
            "canSoftDeleteAllObjectRecords": [
                1
            ],
            "canUpdateAllObjectRecords": [
                1
            ],
            "canUpdateAllSettings": [
                1
            ],
            "description": [
                4
            ],
            "fieldPermissions": [
                303
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isEditable": [
                1
            ],
            "label": [
                4
            ],
            "objectPermissions": [
                427
            ],
            "permissionFlags": [
                494
            ],
            "rowLevelPermissionFieldPermissions": [
                303
            ],
            "rowLevelPermissionPredicateGroups": [
                497
            ],
            "rowLevelPermissionPredicates": [
                496
            ],
            "rowLevelPermissionRules": [
                500
            ],
            "universalIdentifier": [
                580
            ],
            "workspaceMembers": [
                738
            ],
            "__typename": [
                4
            ]
        },
        "RolePermissionFlag": {
            "flag": [
                4
            ],
            "id": [
                580
            ],
            "roleId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "RotateClientSecret": {
            "clientSecret": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionPredicate": {
            "fieldMetadataId": [
                4
            ],
            "id": [
                4
            ],
            "objectMetadataId": [
                4
            ],
            "operand": [
                499
            ],
            "positionInRowLevelPermissionPredicateGroup": [
                9
            ],
            "relationFieldMetadataId": [
                4
            ],
            "roleId": [
                4
            ],
            "rowLevelPermissionPredicateGroupId": [
                4
            ],
            "rowLevelPermissionRuleId": [
                4
            ],
            "subFieldName": [
                4
            ],
            "value": [
                356
            ],
            "workspaceMemberFieldMetadataId": [
                4
            ],
            "workspaceMemberRelationFieldMetadataId": [
                4
            ],
            "workspaceMemberRelationFilterFieldMetadataId": [
                4
            ],
            "workspaceMemberRelationFilterValues": [
                4
            ],
            "workspaceMemberSubFieldName": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionPredicateGroup": {
            "canDestroyRecords": [
                1
            ],
            "canReadRecords": [
                1
            ],
            "canSoftDeleteRecords": [
                1
            ],
            "canUpdateRecords": [
                1
            ],
            "id": [
                4
            ],
            "logicalOperator": [
                498
            ],
            "objectMetadataId": [
                4
            ],
            "parentRowLevelPermissionPredicateGroupId": [
                4
            ],
            "positionInRowLevelPermissionPredicateGroup": [
                9
            ],
            "roleId": [
                4
            ],
            "rowLevelPermissionRuleId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionPredicateGroupLogicalOperator": {},
        "RowLevelPermissionPredicateOperand": {},
        "RowLevelPermissionRule": {
            "canCreateRecords": [
                1
            ],
            "canDestroyRecords": [
                1
            ],
            "canReadRecords": [
                1
            ],
            "canSoftDeleteRecords": [
                1
            ],
            "canUpdateRecords": [
                1
            ],
            "id": [
                580
            ],
            "objectMetadataId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionRuleInput": {
            "canCreateRecords": [
                1
            ],
            "canDestroyRecords": [
                1
            ],
            "canReadRecords": [
                1
            ],
            "canSoftDeleteRecords": [
                1
            ],
            "canUpdateRecords": [
                1
            ],
            "id": [
                580
            ],
            "predicateGroups": [
                502
            ],
            "predicates": [
                503
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionRulePredicateGroupInput": {
            "id": [
                580
            ],
            "logicalOperator": [
                498
            ],
            "position": [
                9
            ],
            "predicateGroups": [
                502
            ],
            "predicates": [
                503
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionRulePredicateInput": {
            "fieldMetadataId": [
                580
            ],
            "id": [
                580
            ],
            "operand": [
                499
            ],
            "position": [
                9
            ],
            "relationFieldMetadataId": [
                580
            ],
            "subFieldName": [
                4
            ],
            "value": [
                356
            ],
            "workspaceMemberFieldMetadataId": [
                4
            ],
            "workspaceMemberRelationFieldMetadataId": [
                580
            ],
            "workspaceMemberRelationFilterFieldMetadataId": [
                580
            ],
            "workspaceMemberRelationFilterValues": [
                4
            ],
            "workspaceMemberSubFieldName": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelRecordsPermissions": {
            "canCreateRecords": [
                1
            ],
            "canDestroyRecords": [
                1
            ],
            "canReadRecords": [
                1
            ],
            "canSoftDeleteRecords": [
                1
            ],
            "canUpdateRecords": [
                1
            ],
            "predicateGroups": [
                497
            ],
            "predicates": [
                496
            ],
            "ruleId": [
                580
            ],
            "uneditableFields": [
                580
            ],
            "unreadableFields": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "RunAgentInput": {
            "additionalInstructions": [
                4
            ],
            "agentUniversalIdentifier": [
                4
            ],
            "input": [
                507
            ],
            "messages": [
                507
            ],
            "prompt": [
                4
            ],
            "responseFormat": [
                356
            ],
            "runAsWorkspaceMemberId": [
                580
            ],
            "thread": [
                510
            ],
            "waitForCompletion": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "RunAgentMessageAttachmentInput": {
            "fileId": [
                580
            ],
            "filename": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "RunAgentMessageInput": {
            "attachments": [
                506
            ],
            "content": [
                4
            ],
            "role": [
                508
            ],
            "__typename": [
                4
            ]
        },
        "RunAgentMessageRole": {},
        "RunAgentResult": {
            "error": [
                4
            ],
            "result": [
                356
            ],
            "runId": [
                580
            ],
            "status": [
                4
            ],
            "success": [
                1
            ],
            "threadId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "RunAgentThreadInput": {
            "key": [
                4
            ],
            "title": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "SSOConnection": {
            "id": [
                580
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                513
            ],
            "type": [
                336
            ],
            "__typename": [
                4
            ]
        },
        "SSOIdentityProvider": {
            "id": [
                580
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                513
            ],
            "type": [
                336
            ],
            "__typename": [
                4
            ]
        },
        "SSOIdentityProviderStatus": {},
        "SdkClientChecksums": {
            "core": [
                4
            ],
            "metadata": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "SearchField": {
            "createdAt": [
                235
            ],
            "fieldMetadataId": [
                580
            ],
            "id": [
                580
            ],
            "position": [
                9
            ],
            "tsVectorFieldMetadataId": [
                580
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "SendAppChannelMessageAttachmentInput": {
            "id": [
                580
            ],
            "name": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "SendAppChannelMessageEmailInput": {
            "bcc": [
                4
            ],
            "body": [
                4
            ],
            "cc": [
                4
            ],
            "inReplyTo": [
                4
            ],
            "subject": [
                4
            ],
            "to": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "SendAppChannelMessageInput": {
            "attachments": [
                516
            ],
            "email": [
                517
            ],
            "idempotencyKey": [
                580
            ],
            "messageChannelId": [
                580
            ],
            "messageThreadId": [
                580
            ],
            "text": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "SendAppChannelMessageOutput": {
            "messageId": [
                580
            ],
            "messageThreadId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "SendChatMessageResult": {
            "mentionedParticipantWorkspaceMemberIds": [
                580
            ],
            "messageId": [
                4
            ],
            "queued": [
                1
            ],
            "recipientParticipantWorkspaceMemberIds": [
                580
            ],
            "streamId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "SendEmailAttachmentInput": {
            "id": [
                4
            ],
            "name": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "SendEmailInput": {
            "bcc": [
                4
            ],
            "body": [
                4
            ],
            "cc": [
                4
            ],
            "connectedAccountId": [
                4
            ],
            "draftMessageId": [
                4
            ],
            "files": [
                521
            ],
            "fromHandle": [
                4
            ],
            "inReplyTo": [
                4
            ],
            "subject": [
                4
            ],
            "targetRecord": [
                524
            ],
            "to": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "SendEmailOutput": {
            "error": [
                4
            ],
            "messageThreadId": [
                4
            ],
            "success": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "SendEmailTargetRecordInput": {
            "objectNameSingular": [
                4
            ],
            "recordId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "SendEmailViaDomainOutput": {
            "messageId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "SendInboxMessageInput": {
            "idempotencyKey": [
                4
            ],
            "text": [
                4
            ],
            "threadKey": [
                4
            ],
            "title": [
                4
            ],
            "toolCall": [
                356
            ],
            "toolCalls": [
                356
            ],
            "workspaceMemberIds": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "SendInboxMessageResult": {
            "threadId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "SendInvitations": {
            "errors": [
                4
            ],
            "result": [
                736
            ],
            "success": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "SendMessageCampaignInput": {
            "campaignId": [
                4
            ],
            "scheduledAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "SendMessageCampaignOutputDTO": {
            "audience": [
                157
            ],
            "campaignId": [
                4
            ],
            "queuedCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "SendMessageCampaignTestInput": {
            "body": [
                4
            ],
            "fromAddress": [
                4
            ],
            "subject": [
                4
            ],
            "toAddress": [
                4
            ],
            "unsubscribeTopicId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "Sentry": {
            "dsn": [
                4
            ],
            "environment": [
                4
            ],
            "release": [
                4
            ],
            "tracesSampleRate": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "SetAppKeyValueInput": {
            "key": [
                4
            ],
            "scope": [
                55
            ],
            "value": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "SettingsMenuItem": {
            "applicationId": [
                580
            ],
            "createdAt": [
                235
            ],
            "frontComponentId": [
                580
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "position": [
                9
            ],
            "scope": [
                535
            ],
            "slug": [
                4
            ],
            "title": [
                4
            ],
            "universalIdentifier": [
                580
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "SettingsMenuItemScope": {},
        "SetupOIDCSsoInput": {
            "clientID": [
                4
            ],
            "clientSecret": [
                4
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "SetupSAMLSsoInput": {
            "certificate": [
                4
            ],
            "fingerprint": [
                4
            ],
            "id": [
                580
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "ssoURL": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "SetupSso": {
            "id": [
                580
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                513
            ],
            "type": [
                336
            ],
            "__typename": [
                4
            ]
        },
        "SignUp": {
            "loginToken": [
                106
            ],
            "workspace": [
                748
            ],
            "__typename": [
                4
            ]
        },
        "SignUpInNewWorkspaceInput": {
            "affiliatePartnerName": [
                4
            ],
            "captchaToken": [
                4
            ],
            "displayName": [
                4
            ],
            "subdomain": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "Skill": {
            "applicationId": [
                580
            ],
            "content": [
                4
            ],
            "createdAt": [
                235
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "isCustom": [
                1
            ],
            "isSystem": [
                1
            ],
            "label": [
                4
            ],
            "name": [
                4
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "StandaloneRichTextConfiguration": {
            "body": [
                492
            ],
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "StartAppChannelConversationInput": {
            "idempotencyKey": [
                580
            ],
            "messageChannelId": [
                580
            ],
            "personId": [
                580
            ],
            "text": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "StartWorkspaceSetupChatResult": {
            "outcome": [
                746
            ],
            "thread": [
                20
            ],
            "__typename": [
                4
            ]
        },
        "StopGenerateInput": {
            "runId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "StopImpersonation": {
            "canRestoreImpersonatorSession": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "SubdomainAvailabilityDTO": {
            "available": [
                1
            ],
            "isValid": [
                1
            ],
            "suggestedSubdomain": [
                4
            ],
            "suggestedSubdomains": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "Subscription": {
            "eventLogsLive": [
                288,
                {
                    "fieldFilters": [
                        282,
                        "[EventLogFieldFilterInput!]"
                    ],
                    "table": [
                        289,
                        "EventLogTable!"
                    ]
                }
            ],
            "exportQueryResults": [
                472,
                {
                    "input": [
                        293,
                        "ExportQueryResultsInput!"
                    ]
                }
            ],
            "exportRecords": [
                472,
                {
                    "input": [
                        217,
                        "CreateRecordExportInput!"
                    ]
                }
            ],
            "logicFunctionLogs": [
                374,
                {
                    "input": [
                        375,
                        "LogicFunctionLogsInput!"
                    ]
                }
            ],
            "onAgentChatEvent": [
                17,
                {
                    "agentUniversalIdentifier": [
                        580
                    ],
                    "runId": [
                        580
                    ],
                    "threadId": [
                        580
                    ],
                    "threadKey": [
                        4
                    ]
                }
            ],
            "onEventSubscription": [
                291,
                {
                    "eventStreamId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "__typename": [
                4
            ]
        },
        "SubscriptionInterval": {},
        "SubscriptionStatus": {},
        "Support": {
            "supportDriver": [
                552
            ],
            "supportFrontChatId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "SupportDriver": {},
        "SyncAppMessageFoldersInput": {
            "folders": [
                57
            ],
            "messageChannelId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "TabPresenceStatus": {},
        "TasksConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "TimelineActivityType": {
            "action": [
                4
            ],
            "applicationId": [
                580
            ],
            "createdAt": [
                235
            ],
            "emit": [
                557
            ],
            "frontComponentUniversalIdentifier": [
                580
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "label": [
                4
            ],
            "name": [
                4
            ],
            "objectUniversalIdentifier": [
                580
            ],
            "replacesTimelineActivityTypeUniversalIdentifier": [
                580
            ],
            "universalIdentifier": [
                580
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "TimelineActivityTypeEmit": {
            "objectUniversalIdentifier": [
                580
            ],
            "on": [
                4
            ],
            "through": [
                558
            ],
            "__typename": [
                4
            ]
        },
        "TimelineActivityTypeEmitThrough": {
            "happensAtFieldUniversalIdentifier": [
                580
            ],
            "relationFieldUniversalIdentifier": [
                580
            ],
            "triggerFieldUniversalIdentifiers": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "TimelineConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "ToolIndexEntry": {
            "category": [
                4
            ],
            "description": [
                4
            ],
            "frontComponentId": [
                4
            ],
            "icon": [
                4
            ],
            "inputSchema": [
                356
            ],
            "label": [
                4
            ],
            "name": [
                4
            ],
            "objectName": [
                4
            ],
            "widgetName": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TransientToken": {
            "transientToken": [
                106
            ],
            "__typename": [
                4
            ]
        },
        "TriggerAddPeopleToMessageListJobInput": {
            "messageListId": [
                580
            ],
            "personFilter": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "TriggerAddPeopleToMessageListJobResult": {
            "jobId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TriggerInstallApplicationInput": {
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TriggerInstallApplicationJobInput": {
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TriggerInstallApplicationJobResult": {
            "jobId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TriggerInstallApplicationResult": {
            "jobId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TriggerUninstallApplicationInput": {
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TriggerUninstallApplicationJobInput": {
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TriggerUninstallApplicationJobResult": {
            "jobId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TriggerUninstallApplicationResult": {
            "jobId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TriggerUpgradeApplicationInput": {
            "targetVersion": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TriggerUpgradeApplicationResult": {
            "jobId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TwoFactorAuthenticationBackupCodeStatus": {
            "remainingBackupCodeCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "TwoFactorAuthenticationBackupCodes": {
            "backupCodes": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TwoFactorAuthenticationMethodSummary": {
            "status": [
                4
            ],
            "strategy": [
                4
            ],
            "twoFactorAuthenticationMethodId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "TwoFactorAuthenticationRecoveryCode": {
            "expiresAt": [
                235
            ],
            "recoveryCode": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "TwoFactorAuthenticationRecoveryCodeRedemption": {
            "isTwoFactorAuthenticationReset": [
                1
            ],
            "provisioningUri": [
                4
            ],
            "tokens": [
                107
            ],
            "__typename": [
                4
            ]
        },
        "TwoFactorAuthenticationRecoveryStatus": {
            "hasVerifiedTwoFactorAuthenticationMethod": [
                1
            ],
            "isAwaitingRecoveryEnrollment": [
                1
            ],
            "pendingRecoveryCodeExpiresAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "UUID": {},
        "UUIDFilterComparison": {
            "eq": [
                580
            ],
            "gt": [
                580
            ],
            "gte": [
                580
            ],
            "iLike": [
                580
            ],
            "in": [
                580
            ],
            "is": [
                1
            ],
            "isNot": [
                1
            ],
            "like": [
                580
            ],
            "lt": [
                580
            ],
            "lte": [
                580
            ],
            "neq": [
                580
            ],
            "notILike": [
                580
            ],
            "notIn": [
                580
            ],
            "notLike": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UnsubscribeHostnameStatus": {},
        "UnsubscribeTopic": {
            "createdAt": [
                235
            ],
            "description": [
                4
            ],
            "id": [
                580
            ],
            "name": [
                4
            ],
            "updatedAt": [
                235
            ],
            "visibility": [
                584
            ],
            "__typename": [
                4
            ]
        },
        "UnsubscribeTopicVisibility": {},
        "UpdateAgentChatChannelInput": {
            "color": [
                4
            ],
            "icon": [
                4
            ],
            "name": [
                4
            ],
            "position": [
                9
            ],
            "roleIds": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpdateAgentInput": {
            "avatarColor": [
                4
            ],
            "avatarShape": [
                4
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "isPrivate": [
                1
            ],
            "label": [
                4
            ],
            "modelConfiguration": [
                356
            ],
            "modelId": [
                4
            ],
            "name": [
                4
            ],
            "prompt": [
                4
            ],
            "responseFormat": [
                356
            ],
            "roleId": [
                580
            ],
            "triggers": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "UpdateApiKeyInput": {
            "expiresAt": [
                4
            ],
            "id": [
                580
            ],
            "name": [
                4
            ],
            "revokedAt": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateAppMessageChannelInput": {
            "displayName": [
                4
            ],
            "id": [
                580
            ],
            "isSyncEnabled": [
                1
            ],
            "messagingProviderUniversalIdentifier": [
                580
            ],
            "visibility": [
                395
            ],
            "__typename": [
                4
            ]
        },
        "UpdateApplicationInput": {
            "autoUpgrade": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "UpdateApplicationRegistrationInput": {
            "id": [
                4
            ],
            "update": [
                591
            ],
            "__typename": [
                4
            ]
        },
        "UpdateApplicationRegistrationPayload": {
            "name": [
                4
            ],
            "oAuthRedirectUris": [
                4
            ],
            "oAuthScopes": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateApplicationRegistrationVariableInput": {
            "id": [
                4
            ],
            "update": [
                593
            ],
            "__typename": [
                4
            ]
        },
        "UpdateApplicationRegistrationVariablePayload": {
            "description": [
                4
            ],
            "resetValue": [
                1
            ],
            "value": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateCalendarChannelInput": {
            "id": [
                580
            ],
            "update": [
                595
            ],
            "__typename": [
                4
            ]
        },
        "UpdateCalendarChannelInputUpdates": {
            "contactAutoCreationPolicy": [
                147
            ],
            "excludePrivateEvents": [
                1
            ],
            "isContactAutoCreationEnabled": [
                1
            ],
            "isSyncEnabled": [
                1
            ],
            "visibility": [
                150
            ],
            "__typename": [
                4
            ]
        },
        "UpdateCommandMenuItemInput": {
            "availabilityCoreObjectName": [
                4
            ],
            "availabilityObjectMetadataId": [
                580
            ],
            "availabilityType": [
                177
            ],
            "engineComponentKey": [
                271
            ],
            "hotKeys": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isPinned": [
                1
            ],
            "label": [
                4
            ],
            "pageLayoutId": [
                580
            ],
            "position": [
                9
            ],
            "shortLabel": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateEmailGroupChannelInput": {
            "displayName": [
                4
            ],
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpdateFieldInput": {
            "defaultValue": [
                356
            ],
            "description": [
                4
            ],
            "formula": [
                356
            ],
            "icon": [
                4
            ],
            "isActive": [
                1
            ],
            "isAuditLogged": [
                1
            ],
            "isLabelSyncedWithName": [
                1
            ],
            "isNullable": [
                1
            ],
            "isSearchable": [
                1
            ],
            "isSystem": [
                1
            ],
            "isUIEditable": [
                1
            ],
            "isUIReadOnly": [
                1
            ],
            "isUnique": [
                1
            ],
            "label": [
                4
            ],
            "morphRelationsUpdatePayload": [
                356
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                580
            ],
            "options": [
                356
            ],
            "settings": [
                356
            ],
            "translations": [
                407
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateFrontComponentInput": {
            "id": [
                580
            ],
            "update": [
                600
            ],
            "__typename": [
                4
            ]
        },
        "UpdateFrontComponentInputUpdates": {
            "description": [
                4
            ],
            "name": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateGettingStartedInput": {
            "completedStepActionKey": [
                326
            ],
            "completedStepChatThreadId": [
                4
            ],
            "isHidden": [
                1
            ],
            "selectedStepActionKey": [
                326
            ],
            "snoozedUntil": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateInboxNotificationSettingsInput": {
            "inboxNotificationLevel": [
                4
            ],
            "isInboxNotificationPreviewEnabled": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "UpdateLabPublicFeatureFlagInput": {
            "publicFeatureFlag": [
                4
            ],
            "value": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "UpdateLogicFunctionFromSourceInput": {
            "id": [
                580
            ],
            "update": [
                605
            ],
            "__typename": [
                4
            ]
        },
        "UpdateLogicFunctionFromSourceInputUpdates": {
            "cronTriggerSettings": [
                356
            ],
            "databaseEventTriggerSettings": [
                356
            ],
            "description": [
                4
            ],
            "handlerName": [
                4
            ],
            "httpRouteTriggerSettings": [
                356
            ],
            "name": [
                4
            ],
            "sourceHandlerCode": [
                4
            ],
            "sourceHandlerPath": [
                4
            ],
            "timeoutSeconds": [
                9
            ],
            "toolTriggerSettings": [
                356
            ],
            "workflowActionTriggerSettings": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMcpServerInput": {
            "id": [
                580
            ],
            "update": [
                607
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMcpServerInputUpdates": {
            "connectionProviderId": [
                580
            ],
            "isActive": [
                1
            ],
            "label": [
                4
            ],
            "name": [
                4
            ],
            "signInScope": [
                187
            ],
            "url": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMessageChannelInput": {
            "id": [
                580
            ],
            "update": [
                609
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMessageChannelInputUpdates": {
            "contactAutoCreationPolicy": [
                390
            ],
            "excludeGroupEmails": [
                1
            ],
            "excludeNonProfessionalEmails": [
                1
            ],
            "isContactAutoCreationEnabled": [
                1
            ],
            "isSyncEnabled": [
                1
            ],
            "messageFolderImportPolicy": [
                397
            ],
            "visibility": [
                395
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMessageFolderInput": {
            "id": [
                580
            ],
            "update": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMessageFolderInputUpdates": {
            "isSynced": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMessageFoldersInput": {
            "ids": [
                580
            ],
            "update": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "UpdateNavigationMenuItemInput": {
            "color": [
                4
            ],
            "folderId": [
                580
            ],
            "icon": [
                4
            ],
            "isActive": [
                1
            ],
            "link": [
                4
            ],
            "name": [
                4
            ],
            "pageLayoutId": [
                580
            ],
            "parentId": [
                580
            ],
            "position": [
                9
            ],
            "visibleItemLimit": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "UpdateObjectPayload": {
            "color": [
                4
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "imageIdentifierFieldMetadataId": [
                580
            ],
            "isActive": [
                1
            ],
            "isLabelSyncedWithName": [
                1
            ],
            "isSearchable": [
                1
            ],
            "labelIdentifierFieldMetadataId": [
                580
            ],
            "labelPlural": [
                4
            ],
            "labelSingular": [
                4
            ],
            "namePlural": [
                4
            ],
            "nameSingular": [
                4
            ],
            "openRecordIn": [
                426
            ],
            "shortcut": [
                4
            ],
            "translations": [
                407
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneFieldMetadataInput": {
            "id": [
                580
            ],
            "update": [
                598
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneNavigationMenuItemInput": {
            "id": [
                580
            ],
            "update": [
                613
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneObjectInput": {
            "id": [
                580
            ],
            "update": [
                614
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutInput": {
            "name": [
                4
            ],
            "objectMetadataId": [
                580
            ],
            "type": [
                443
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutTabInput": {
            "icon": [
                4
            ],
            "layoutMode": [
                442
            ],
            "position": [
                9
            ],
            "title": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutTabWithWidgetsInput": {
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "layoutMode": [
                442
            ],
            "position": [
                9
            ],
            "title": [
                4
            ],
            "widgets": [
                622
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWidgetInput": {
            "conditionalAvailability": [
                356
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalDisplay": [
                356
            ],
            "configuration": [
                356
            ],
            "isActive": [
                1
            ],
            "objectMetadataId": [
                580
            ],
            "pageLayoutTabId": [
                580
            ],
            "position": [
                356
            ],
            "title": [
                4
            ],
            "type": [
                723
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWidgetWithIdInput": {
            "conditionalAvailability": [
                356
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalDisplay": [
                356
            ],
            "configuration": [
                356
            ],
            "id": [
                580
            ],
            "objectMetadataId": [
                580
            ],
            "pageLayoutTabId": [
                580
            ],
            "position": [
                356
            ],
            "title": [
                4
            ],
            "type": [
                723
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWithTabsInput": {
            "isFirstTabPinned": [
                1
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                580
            ],
            "tabs": [
                620
            ],
            "type": [
                443
            ],
            "__typename": [
                4
            ]
        },
        "UpdateRelatedRecordPathInput": {
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "isInherent": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "UpdateRoleInput": {
            "id": [
                580
            ],
            "update": [
                626
            ],
            "__typename": [
                4
            ]
        },
        "UpdateRolePayload": {
            "canAccessAllAgentChatChannels": [
                1
            ],
            "canAccessAllTools": [
                1
            ],
            "canBeAssignedToAgents": [
                1
            ],
            "canBeAssignedToApiKeys": [
                1
            ],
            "canBeAssignedToUsers": [
                1
            ],
            "canDestroyAllObjectRecords": [
                1
            ],
            "canReadAllObjectRecords": [
                1
            ],
            "canSoftDeleteAllObjectRecords": [
                1
            ],
            "canUpdateAllObjectRecords": [
                1
            ],
            "canUpdateAllSettings": [
                1
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "label": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateSkillInput": {
            "content": [
                4
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "label": [
                4
            ],
            "name": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateTabPresenceInput": {
            "status": [
                554
            ],
            "tabId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateTimelineActivityTypeInput": {
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "label": [
                4
            ],
            "translations": [
                407
            ],
            "__typename": [
                4
            ]
        },
        "UpdateUnsubscribeTopicInput": {
            "description": [
                4
            ],
            "id": [
                4
            ],
            "name": [
                4
            ],
            "visibility": [
                584
            ],
            "__typename": [
                4
            ]
        },
        "UpdateUsageLimitInput": {
            "id": [
                580
            ],
            "payload": [
                222
            ],
            "__typename": [
                4
            ]
        },
        "UpdateValidationRuleInput": {
            "id": [
                580
            ],
            "update": [
                633
            ],
            "__typename": [
                4
            ]
        },
        "UpdateValidationRuleInputUpdates": {
            "description": [
                4
            ],
            "errorFieldMetadataId": [
                580
            ],
            "expression": [
                4
            ],
            "icon": [
                4
            ],
            "isActive": [
                1
            ],
            "message": [
                4
            ],
            "name": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFieldGroupInput": {
            "id": [
                580
            ],
            "update": [
                635
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFieldGroupInputUpdates": {
            "isVisible": [
                1
            ],
            "name": [
                4
            ],
            "position": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFieldInput": {
            "id": [
                580
            ],
            "update": [
                637
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFieldInputUpdates": {
            "aggregateOperation": [
                34
            ],
            "isVisible": [
                1
            ],
            "label": [
                4
            ],
            "position": [
                9
            ],
            "relationScope": [
                706
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "size": [
                9
            ],
            "viewFieldGroupId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterGroupInput": {
            "id": [
                580
            ],
            "logicalOperator": [
                711
            ],
            "parentViewFilterGroupId": [
                580
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "viewId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterInput": {
            "id": [
                580
            ],
            "update": [
                640
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterInputUpdates": {
            "fieldMetadataId": [
                580
            ],
            "operand": [
                712
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "subFieldName": [
                4
            ],
            "value": [
                356
            ],
            "viewFilterGroupId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewGroupInput": {
            "id": [
                580
            ],
            "update": [
                642
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewGroupInputUpdates": {
            "fieldMetadataId": [
                580
            ],
            "fieldValue": [
                4
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewInput": {
            "anyFieldFilterValue": [
                4
            ],
            "calendarEndFieldMetadataId": [
                580
            ],
            "calendarFieldMetadataId": [
                580
            ],
            "calendarLayout": [
                697
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isCompact": [
                1
            ],
            "isPrivate": [
                1
            ],
            "kanbanAggregateOperation": [
                34
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                580
            ],
            "kanbanColumnWidth": [
                2
            ],
            "listPinnedFieldMetadataId": [
                580
            ],
            "mainGroupByFieldMetadataId": [
                580
            ],
            "name": [
                4
            ],
            "openRecordIn": [
                715
            ],
            "position": [
                9
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "translations": [
                407
            ],
            "type": [
                719
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewSortInput": {
            "id": [
                580
            ],
            "update": [
                645
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewSortInputUpdates": {
            "direction": [
                718
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "subFieldName": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateWebhookInput": {
            "id": [
                580
            ],
            "update": [
                647
            ],
            "__typename": [
                4
            ]
        },
        "UpdateWebhookInputUpdates": {
            "description": [
                4
            ],
            "operations": [
                4
            ],
            "roleId": [
                580
            ],
            "secret": [
                4
            ],
            "targetUrl": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateWorkspaceAllowedEmbeddingOriginsInput": {
            "operation": [
                4
            ],
            "origin": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateWorkspaceIframeMediaPermissionsInput": {
            "camera": [
                1
            ],
            "microphone": [
                1
            ],
            "origin": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateWorkspaceInput": {
            "aiAdditionalInstructions": [
                4
            ],
            "aiAgentModelTier": [
                42
            ],
            "aiChatAssistantProfile": [
                37
            ],
            "aiChatDirectMessageAssistantMode": [
                35
            ],
            "aiChatInboxAssistantMode": [
                35
            ],
            "aiChatModelTier": [
                42
            ],
            "aiDataPolicy": [
                41
            ],
            "aiEvaluationModelId": [
                4
            ],
            "aiModelIdByTier": [
                356
            ],
            "allowImpersonation": [
                1
            ],
            "customDomain": [
                4
            ],
            "defaultRoleId": [
                580
            ],
            "displayName": [
                4
            ],
            "editableProfileFields": [
                4
            ],
            "eventLogRetentionDays": [
                9
            ],
            "inviteHash": [
                4
            ],
            "isAutoModelSelectionEnabled": [
                1
            ],
            "isCampaignClickTrackingEnabled": [
                1
            ],
            "isCampaignOpenTrackingEnabled": [
                1
            ],
            "isGoogleAuthBypassEnabled": [
                1
            ],
            "isGoogleAuthEnabled": [
                1
            ],
            "isInternalImportEnabled": [
                1
            ],
            "isInternalMessagesImportEnabled": [
                1
            ],
            "isMicrosoftAuthBypassEnabled": [
                1
            ],
            "isMicrosoftAuthEnabled": [
                1
            ],
            "isPasswordAuthBypassEnabled": [
                1
            ],
            "isPasswordAuthEnabled": [
                1
            ],
            "isPublicInviteLinkEnabled": [
                1
            ],
            "isTwoFactorAuthenticationEnforced": [
                1
            ],
            "logo": [
                4
            ],
            "subdomain": [
                4
            ],
            "trashRetentionDays": [
                9
            ],
            "workspaceDiscoverability": [
                734
            ],
            "__typename": [
                4
            ]
        },
        "UpdateWorkspaceMemberSettingsInput": {
            "update": [
                356
            ],
            "workspaceMemberId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "Upload": {},
        "UpsertFieldPermissionsInput": {
            "fieldPermissions": [
                304
            ],
            "roleId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetFieldInput": {
            "fieldMetadataId": [
                580
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "viewFieldId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetGroupInput": {
            "fields": [
                654
            ],
            "id": [
                580
            ],
            "isVisible": [
                1
            ],
            "name": [
                4
            ],
            "position": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetInput": {
            "fields": [
                654
            ],
            "groups": [
                655
            ],
            "widgetId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpsertObjectPermissionsInput": {
            "objectPermissions": [
                428
            ],
            "roleId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpsertPermissionFlagsInput": {
            "permissionFlagKeys": [
                4
            ],
            "roleId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRowLevelPermissionRulesInput": {
            "objectMetadataId": [
                580
            ],
            "roleId": [
                580
            ],
            "rules": [
                501
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRowLevelPermissionRulesResult": {
            "predicateGroups": [
                497
            ],
            "predicates": [
                496
            ],
            "rules": [
                500
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetInput": {
            "view": [
                665
            ],
            "viewFields": [
                662
            ],
            "viewFilterGroups": [
                663
            ],
            "viewFilters": [
                664
            ],
            "viewSorts": [
                666
            ],
            "widgetId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewFieldInput": {
            "aggregateOperation": [
                34
            ],
            "fieldMetadataId": [
                580
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "size": [
                9
            ],
            "viewFieldId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewFilterGroupInput": {
            "id": [
                580
            ],
            "logicalOperator": [
                711
            ],
            "parentViewFilterGroupId": [
                580
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewFilterInput": {
            "fieldMetadataId": [
                580
            ],
            "id": [
                580
            ],
            "operand": [
                712
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "subFieldName": [
                4
            ],
            "value": [
                356
            ],
            "viewFilterGroupId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewSettingsInput": {
            "calendarEndFieldMetadataId": [
                580
            ],
            "calendarFieldMetadataId": [
                580
            ],
            "calendarLayout": [
                697
            ],
            "kanbanAggregateOperation": [
                34
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                580
            ],
            "kanbanColumnWidth": [
                2
            ],
            "mainGroupByFieldMetadataId": [
                580
            ],
            "openRecordIn": [
                715
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                719
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewSortInput": {
            "direction": [
                718
            ],
            "fieldMetadataId": [
                580
            ],
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UpsertWebPushSubscriptionInput": {
            "browserAuthSecret": [
                4
            ],
            "browserPublicKey": [
                4
            ],
            "endpoint": [
                4
            ],
            "vapidPublicKey": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UsageAnalytics": {
            "periodEnd": [
                235
            ],
            "periodStart": [
                235
            ],
            "timeSeries": [
                681
            ],
            "usageByApplication": [
                670
            ],
            "usageByModel": [
                670
            ],
            "usageByOperationType": [
                670
            ],
            "usageByUser": [
                670
            ],
            "userDailyUsage": [
                683
            ],
            "__typename": [
                4
            ]
        },
        "UsageAnalyticsInput": {
            "operationTypes": [
                673
            ],
            "periodEnd": [
                235
            ],
            "periodStart": [
                235
            ],
            "userWorkspaceId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UsageBreakdownItem": {
            "creditsUsed": [
                9
            ],
            "key": [
                4
            ],
            "label": [
                4
            ],
            "userCreditsUsed": [
                9
            ],
            "workspaceCreditsUsed": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "UsageLimit": {
            "burstValue": [
                121
            ],
            "createdAt": [
                235
            ],
            "id": [
                580
            ],
            "limitKind": [
                4
            ],
            "limitValue": [
                121
            ],
            "operationType": [
                673
            ],
            "periodCount": [
                2
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                680
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                682
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "UsageLimitOperationDefinition": {
            "allowedUnits": [
                682
            ],
            "operationType": [
                673
            ],
            "__typename": [
                4
            ]
        },
        "UsageOperationType": {},
        "UsageQuotaDefinition": {
            "allowedOperations": [
                672
            ],
            "allowedSpenderTypes": [
                4
            ],
            "limitKind": [
                4
            ],
            "operatorOnlyScopes": [
                676
            ],
            "resourceType": [
                680
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaDefinitions": {
            "definitions": [
                674
            ],
            "hasAllowancePeriod": [
                1
            ],
            "isIntraWorkspaceLimitEntitled": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaOperatorOnlyScope": {
            "operationType": [
                673
            ],
            "periodUnit": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                682
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaScopeConsumption": {
            "consumedValue": [
                121
            ],
            "periodEnd": [
                235
            ],
            "periodStart": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaScopeInput": {
            "operationType": [
                673
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                680
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                682
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaWithConsumption": {
            "consumedValue": [
                121
            ],
            "id": [
                580
            ],
            "isEnforced": [
                1
            ],
            "limitValue": [
                121
            ],
            "operationType": [
                673
            ],
            "periodEnd": [
                235
            ],
            "periodStart": [
                235
            ],
            "periodUnit": [
                4
            ],
            "remainingValue": [
                121
            ],
            "resourceType": [
                680
            ],
            "spenderId": [
                4
            ],
            "spenderLabel": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                682
            ],
            "__typename": [
                4
            ]
        },
        "UsageResourceType": {},
        "UsageTimeSeries": {
            "creditsUsed": [
                9
            ],
            "date": [
                4
            ],
            "workspaceCreditsUsed": [
                9
            ],
            "__typename": [
                4
            ]
        },
        "UsageUnit": {},
        "UsageUserDaily": {
            "dailyUsage": [
                681
            ],
            "userWorkspaceId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "User": {
            "availableWorkspaces": [
                112
            ],
            "canAccessFullAdminPanel": [
                1
            ],
            "canImpersonate": [
                1
            ],
            "createdAt": [
                235
            ],
            "currentUserWorkspace": [
                688
            ],
            "currentWorkspace": [
                728
            ],
            "deletedAt": [
                235
            ],
            "deletedWorkspaceMembers": [
                248
            ],
            "disabled": [
                1
            ],
            "email": [
                4
            ],
            "firstName": [
                4
            ],
            "hasPassword": [
                1
            ],
            "id": [
                580
            ],
            "isEmailVerified": [
                1
            ],
            "isWorkspaceCreator": [
                1
            ],
            "lastName": [
                4
            ],
            "locale": [
                4
            ],
            "onboardingStatus": [
                435
            ],
            "previousOnboardingStatus": [
                435
            ],
            "supportUserHash": [
                4
            ],
            "updatedAt": [
                235
            ],
            "userVars": [
                357
            ],
            "userWorkspaces": [
                688
            ],
            "workspaceMember": [
                738
            ],
            "workspaceMembers": [
                738
            ],
            "workspaces": [
                688
            ],
            "__typename": [
                4
            ]
        },
        "UserApplicationVariableValue": {
            "description": [
                4
            ],
            "isDeprecated": [
                1
            ],
            "isRequired": [
                1
            ],
            "isSecret": [
                1
            ],
            "key": [
                4
            ],
            "label": [
                4
            ],
            "options": [
                356
            ],
            "type": [
                4
            ],
            "value": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UserCreditsFallback": {},
        "UserSession": {
            "authProvider": [
                4
            ],
            "city": [
                4
            ],
            "country": [
                4
            ],
            "createdAt": [
                235
            ],
            "expiresAt": [
                235
            ],
            "id": [
                580
            ],
            "ipAddress": [
                4
            ],
            "isCurrent": [
                1
            ],
            "isImpersonating": [
                1
            ],
            "lastActiveAt": [
                235
            ],
            "region": [
                4
            ],
            "userAgent": [
                4
            ],
            "workspaceId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "UserWorkspace": {
            "createdAt": [
                235
            ],
            "deletedAt": [
                235
            ],
            "id": [
                580
            ],
            "inboxNotificationLevel": [
                4
            ],
            "isImpersonating": [
                1
            ],
            "isInboxNotificationPreviewEnabled": [
                1
            ],
            "locale": [
                4
            ],
            "objectRecordsPermissions": [
                434
            ],
            "permissionFlags": [
                452
            ],
            "twoFactorAuthenticationMethodSummary": [
                576
            ],
            "updatedAt": [
                235
            ],
            "user": [
                684
            ],
            "userId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ValidateApprovedAccessDomainInput": {
            "approvedAccessDomainId": [
                580
            ],
            "validationToken": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ValidatePasswordResetToken": {
            "email": [
                4
            ],
            "hasPassword": [
                1
            ],
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ValidationRule": {
            "description": [
                4
            ],
            "errorFieldMetadataId": [
                580
            ],
            "expression": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "message": [
                4
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "VerificationRecord": {
            "key": [
                4
            ],
            "priority": [
                9
            ],
            "status": [
                4
            ],
            "type": [
                4
            ],
            "value": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "VerifyEmailAndGetLoginToken": {
            "loginToken": [
                106
            ],
            "workspaceUrls": [
                747
            ],
            "__typename": [
                4
            ]
        },
        "VerifyTwoFactorAuthenticationMethod": {
            "backupCodes": [
                4
            ],
            "success": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "VersionDistributionEntry": {
            "count": [
                2
            ],
            "version": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "View": {
            "anyFieldFilterValue": [
                4
            ],
            "applicationId": [
                580
            ],
            "calendarEndFieldMetadataId": [
                580
            ],
            "calendarFieldMetadataId": [
                580
            ],
            "calendarLayout": [
                697
            ],
            "createdAt": [
                235
            ],
            "createdByUserWorkspaceId": [
                580
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "isCompact": [
                1
            ],
            "isCustom": [
                1
            ],
            "isPrivate": [
                1
            ],
            "isSystemSideEffect": [
                1
            ],
            "kanbanAggregateOperation": [
                34
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                580
            ],
            "kanbanColumnWidth": [
                2
            ],
            "key": [
                714
            ],
            "listPinnedFieldMetadataId": [
                580
            ],
            "mainGroupByFieldMetadataId": [
                580
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                580
            ],
            "openRecordIn": [
                715
            ],
            "position": [
                9
            ],
            "presetFilter": [
                716
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                719
            ],
            "universalIdentifier": [
                580
            ],
            "updatedAt": [
                235
            ],
            "viewFieldGroups": [
                700
            ],
            "viewFields": [
                699
            ],
            "viewFilterGroups": [
                710
            ],
            "viewFilters": [
                709
            ],
            "viewGroups": [
                713
            ],
            "viewSorts": [
                717
            ],
            "workspaceId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ViewCalendarLayout": {},
        "ViewConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "ViewField": {
            "aggregateOperation": [
                34
            ],
            "applicationId": [
                580
            ],
            "createdAt": [
                235
            ],
            "fieldMetadataId": [
                580
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "isCanonical": [
                1
            ],
            "isOverridden": [
                1
            ],
            "isSystemSideEffect": [
                1
            ],
            "isVisible": [
                1
            ],
            "label": [
                4
            ],
            "position": [
                9
            ],
            "relationScope": [
                701
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "size": [
                9
            ],
            "universalIdentifier": [
                580
            ],
            "updatedAt": [
                235
            ],
            "viewFieldGroupId": [
                580
            ],
            "viewId": [
                580
            ],
            "workspaceId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldGroup": {
            "createdAt": [
                235
            ],
            "id": [
                580
            ],
            "isActive": [
                1
            ],
            "isOverridden": [
                1
            ],
            "isVisible": [
                1
            ],
            "name": [
                4
            ],
            "position": [
                9
            ],
            "updatedAt": [
                235
            ],
            "viewFields": [
                699
            ],
            "viewId": [
                580
            ],
            "workspaceId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScope": {
            "aggregateOperation": [
                34
            ],
            "filterGroups": [
                703
            ],
            "filters": [
                702
            ],
            "limit": [
                2
            ],
            "sorts": [
                707
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilter": {
            "fieldMetadataId": [
                580
            ],
            "filterGroupId": [
                580
            ],
            "id": [
                580
            ],
            "operand": [
                712
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "subFieldName": [
                4
            ],
            "value": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterGroup": {
            "id": [
                580
            ],
            "logicalOperator": [
                711
            ],
            "parentFilterGroupId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterGroupInput": {
            "id": [
                580
            ],
            "logicalOperator": [
                711
            ],
            "parentFilterGroupId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterInput": {
            "fieldMetadataId": [
                580
            ],
            "filterGroupId": [
                580
            ],
            "id": [
                580
            ],
            "operand": [
                712
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "subFieldName": [
                4
            ],
            "value": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeInput": {
            "aggregateOperation": [
                34
            ],
            "filterGroups": [
                704
            ],
            "filters": [
                705
            ],
            "limit": [
                2
            ],
            "sorts": [
                708
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeSort": {
            "direction": [
                718
            ],
            "fieldMetadataId": [
                580
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "subFieldName": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeSortInput": {
            "direction": [
                718
            ],
            "fieldMetadataId": [
                580
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "subFieldName": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ViewFilter": {
            "createdAt": [
                235
            ],
            "fieldMetadataId": [
                580
            ],
            "id": [
                580
            ],
            "operand": [
                712
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                235
            ],
            "value": [
                356
            ],
            "viewFilterGroupId": [
                580
            ],
            "viewId": [
                580
            ],
            "workspaceId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ViewFilterGroup": {
            "createdAt": [
                235
            ],
            "id": [
                580
            ],
            "logicalOperator": [
                711
            ],
            "parentViewFilterGroupId": [
                580
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "updatedAt": [
                235
            ],
            "viewId": [
                580
            ],
            "workspaceId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ViewFilterGroupLogicalOperator": {},
        "ViewFilterOperand": {},
        "ViewGroup": {
            "createdAt": [
                235
            ],
            "fieldValue": [
                4
            ],
            "id": [
                580
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "updatedAt": [
                235
            ],
            "viewId": [
                580
            ],
            "workspaceId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ViewKey": {},
        "ViewOpenRecordIn": {},
        "ViewPresetFilter": {},
        "ViewSort": {
            "createdAt": [
                235
            ],
            "direction": [
                718
            ],
            "fieldMetadataId": [
                580
            ],
            "id": [
                580
            ],
            "relationTargetFieldMetadataId": [
                580
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                235
            ],
            "viewId": [
                580
            ],
            "workspaceId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "ViewSortDirection": {},
        "ViewType": {},
        "Webhook": {
            "applicationId": [
                580
            ],
            "createdAt": [
                235
            ],
            "deletedAt": [
                235
            ],
            "description": [
                4
            ],
            "id": [
                580
            ],
            "operations": [
                4
            ],
            "role": [
                493
            ],
            "secret": [
                4
            ],
            "targetUrl": [
                4
            ],
            "updatedAt": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "WidgetConfiguration": {
            "on_AggregateChartConfiguration": [
                33
            ],
            "on_BarChartConfiguration": [
                115
            ],
            "on_CalendarConfiguration": [
                151
            ],
            "on_CallRecordingSummaryConfiguration": [
                155
            ],
            "on_CallRecordingTranscriptConfiguration": [
                156
            ],
            "on_ChatConfiguration": [
                164
            ],
            "on_ChatThreadsConfiguration": [
                167
            ],
            "on_EmailThreadConfiguration": [
                264
            ],
            "on_EmailsConfiguration": [
                268
            ],
            "on_FieldConfiguration": [
                297
            ],
            "on_FieldRichTextConfiguration": [
                305
            ],
            "on_FieldsConfiguration": [
                306
            ],
            "on_FilesConfiguration": [
                312
            ],
            "on_FormFieldConfiguration": [
                315
            ],
            "on_FrontComponentConfiguration": [
                317
            ],
            "on_IframeConfiguration": [
                337
            ],
            "on_LineChartConfiguration": [
                360
            ],
            "on_MessageCampaignBodyConfiguration": [
                386
            ],
            "on_MessageCampaignDetailsConfiguration": [
                387
            ],
            "on_NotesConfiguration": [
                418
            ],
            "on_PieChartConfiguration": [
                453
            ],
            "on_RecordTableConfiguration": [
                483
            ],
            "on_StandaloneRichTextConfiguration": [
                542
            ],
            "on_TasksConfiguration": [
                555
            ],
            "on_TimelineConfiguration": [
                559
            ],
            "on_ViewConfiguration": [
                698
            ],
            "on_WorkflowConfiguration": [
                725
            ],
            "on_WorkflowRunConfiguration": [
                726
            ],
            "on_WorkflowVersionConfiguration": [
                727
            ],
            "__typename": [
                4
            ]
        },
        "WidgetConfigurationType": {},
        "WidgetType": {},
        "WorkflowActionType": {},
        "WorkflowConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "WorkflowRunConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "WorkflowVersionConfiguration": {
            "configurationType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "Workspace": {
            "activationStatus": [
                729
            ],
            "aiAdditionalInstructions": [
                4
            ],
            "aiAgentModelTier": [
                42
            ],
            "aiChatAssistantProfile": [
                36
            ],
            "aiChatDirectMessageAssistantMode": [
                35
            ],
            "aiChatInboxAssistantMode": [
                35
            ],
            "aiChatModelTier": [
                42
            ],
            "aiDataPolicy": [
                40
            ],
            "aiEvaluationModelId": [
                4
            ],
            "aiModelIdByTier": [
                356
            ],
            "allowImpersonation": [
                1
            ],
            "allowedEmbeddingOrigins": [
                4
            ],
            "billingCustomer": [
                123
            ],
            "billingEntitlements": [
                125
            ],
            "billingSubscriptions": [
                138
            ],
            "createdAt": [
                235
            ],
            "currentBillingSubscription": [
                138
            ],
            "customDomain": [
                4
            ],
            "databaseSchema": [
                4
            ],
            "defaultRole": [
                493
            ],
            "deletedAt": [
                235
            ],
            "displayName": [
                4
            ],
            "editableProfileFields": [
                4
            ],
            "eventLogRetentionDays": [
                9
            ],
            "featureFlags": [
                294
            ],
            "hasValidEnterpriseValidityToken": [
                1
            ],
            "hasValidSignedEnterpriseKey": [
                1
            ],
            "id": [
                580
            ],
            "iframeMediaPermissions": [
                338
            ],
            "installedApplications": [
                60
            ],
            "inviteHash": [
                4
            ],
            "isAutoModelSelectionEnabled": [
                1
            ],
            "isCampaignClickTrackingEnabled": [
                1
            ],
            "isCampaignOpenTrackingEnabled": [
                1
            ],
            "isCustomDomainEnabled": [
                1
            ],
            "isGoogleAuthBypassEnabled": [
                1
            ],
            "isGoogleAuthEnabled": [
                1
            ],
            "isInternalImportEnabled": [
                1
            ],
            "isInternalMessagesImportEnabled": [
                1
            ],
            "isMicrosoftAuthBypassEnabled": [
                1
            ],
            "isMicrosoftAuthEnabled": [
                1
            ],
            "isPasswordAuthBypassEnabled": [
                1
            ],
            "isPasswordAuthEnabled": [
                1
            ],
            "isPublicInviteLinkEnabled": [
                1
            ],
            "isTrialAvailable": [
                1
            ],
            "isTwoFactorAuthenticationEnforced": [
                1
            ],
            "logo": [
                4
            ],
            "logoFileId": [
                580
            ],
            "metadataVersion": [
                9
            ],
            "subdomain": [
                4
            ],
            "trashRetentionDays": [
                9
            ],
            "updatedAt": [
                235
            ],
            "viewFields": [
                699
            ],
            "viewFilterGroups": [
                710
            ],
            "viewFilters": [
                709
            ],
            "viewGroups": [
                713
            ],
            "viewSorts": [
                717
            ],
            "views": [
                696
            ],
            "workspaceCustomApplication": [
                60
            ],
            "workspaceCustomApplicationId": [
                4
            ],
            "workspaceDiscoverability": [
                734
            ],
            "workspaceMembersCount": [
                9
            ],
            "workspaceUrls": [
                747
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceActivationStatus": {},
        "WorkspaceAiStats": {
            "conversationsCount": [
                2
            ],
            "skillsCount": [
                2
            ],
            "toolsCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceCompanyEnrichmentOutcome": {},
        "WorkspaceCompanyEnrichmentResult": {
            "enrichment": [
                356
            ],
            "outcome": [
                731
            ],
            "personEnrichment": [
                356
            ],
            "personOutcome": [
                745
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceCreationDefaultsDTO": {
            "displayName": [
                4
            ],
            "subdomain": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceDiscoverability": {},
        "WorkspaceFromInviteHash": {
            "allowImpersonation": [
                1
            ],
            "displayName": [
                4
            ],
            "id": [
                580
            ],
            "logo": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceInvitation": {
            "email": [
                4
            ],
            "expiresAt": [
                235
            ],
            "id": [
                580
            ],
            "roleId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceInviteHashValid": {
            "isValid": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceMember": {
            "avatarUrl": [
                4
            ],
            "calendarStartDay": [
                2
            ],
            "colorScheme": [
                4
            ],
            "dateFormat": [
                740
            ],
            "id": [
                580
            ],
            "locale": [
                4
            ],
            "name": [
                319
            ],
            "numberFormat": [
                741
            ],
            "openRecordIn": [
                438
            ],
            "roles": [
                493
            ],
            "timeFormat": [
                742
            ],
            "timeZone": [
                4
            ],
            "uiScale": [
                4
            ],
            "userEmail": [
                4
            ],
            "userId": [
                580
            ],
            "userWorkspaceId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceMemberApplicationVariables": {
            "userWorkspaceId": [
                580
            ],
            "variables": [
                685
            ],
            "workspaceMemberId": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceMemberDateFormatEnum": {},
        "WorkspaceMemberNumberFormatEnum": {},
        "WorkspaceMemberTimeFormatEnum": {},
        "WorkspaceMigration": {
            "actions": [
                356
            ],
            "applicationUniversalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceNameAndId": {
            "displayName": [
                4
            ],
            "id": [
                580
            ],
            "__typename": [
                4
            ]
        },
        "WorkspacePersonEnrichmentOutcome": {},
        "WorkspaceSetupChatOutcome": {},
        "WorkspaceUrls": {
            "customUrl": [
                4
            ],
            "subdomainUrl": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceUrlsAndId": {
            "id": [
                580
            ],
            "workspaceUrls": [
                747
            ],
            "__typename": [
                4
            ]
        }
    }
}