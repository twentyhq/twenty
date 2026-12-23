export default {
    "scalars": [
        1,
        2,
        4,
        9,
        10,
        13,
        15,
        17,
        19,
        30,
        32,
        33,
        40,
        44,
        46,
        53,
        62,
        64,
        66,
        67,
        68,
        79,
        88,
        103,
        109,
        122,
        126,
        127,
        129,
        133,
        137,
        142,
        145,
        150,
        158,
        159,
        160,
        161,
        163,
        165,
        172,
        175,
        189,
        195,
        198,
        200,
        247,
        248,
        275,
        279,
        280,
        284,
        296,
        302,
        308,
        312,
        315,
        322,
        339,
        341,
        347,
        349,
        359,
        365,
        372,
        379,
        380,
        381,
        393,
        395,
        413,
        414,
        415,
        416,
        417,
        418,
        420,
        421,
        422,
        425,
        426,
        428,
        433,
        438,
        442,
        451,
        458,
        460,
        463,
        471,
        473,
        474,
        479,
        481,
        484,
        508,
        510,
        511,
        519,
        531,
        532,
        541,
        547,
        569,
        572,
        577,
        588,
        589,
        591,
        593,
        619,
        621,
        623,
        694,
        715,
        722,
        724,
        728,
        739,
        753,
        754,
        756,
        757,
        758,
        760,
        761,
        764,
        765,
        766,
        771,
        773,
        776,
        782,
        783,
        784,
        787,
        788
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
                619
            ],
            "workspaceMemberIds": [
                619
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
                379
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
                619
            ],
            "avatarColor": [
                4
            ],
            "avatarFace": [
                4
            ],
            "avatarShape": [
                4
            ],
            "createdAt": [
                248
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                619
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
                379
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
                379
            ],
            "roleId": [
                619
            ],
            "triggers": [
                379
            ],
            "universalIdentifier": [
                619
            ],
            "updatedAt": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatChannel": {
            "applicationId": [
                619
            ],
            "color": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                619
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
                619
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
            "canAccessAllInboxChannels": [
                1
            ],
            "icon": [
                4
            ],
            "id": [
                619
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
                619
            ],
            "doneCount": [
                2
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatChannelThreadStatus": {},
        "AgentChatEvent": {
            "event": [
                379
            ],
            "threadId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatInboxAction": {},
        "AgentChatThread": {
            "contextWindowTokens": [
                2
            ],
            "conversationSize": [
                2
            ],
            "createdAt": [
                248
            ],
            "deletedAt": [
                248
            ],
            "id": [
                19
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
                248
            ],
            "__typename": [
                4
            ]
        },
        "ID": {},
        "AgentChatThreadParticipant": {
            "archivedAt": [
                248
            ],
            "id": [
                619
            ],
            "isSubscribed": [
                1
            ],
            "lastMentionedAt": [
                248
            ],
            "lastReadAt": [
                248
            ],
            "mentionsResolvedAt": [
                248
            ],
            "snoozedUntil": [
                248
            ],
            "threadId": [
                619
            ],
            "updatedAt": [
                248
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "AgentMessage": {
            "agentId": [
                619
            ],
            "createdAt": [
                248
            ],
            "id": [
                619
            ],
            "isBuiltInAssistant": [
                1
            ],
            "parts": [
                24
            ],
            "processedAt": [
                248
            ],
            "reactions": [
                25
            ],
            "role": [
                4
            ],
            "senderApplicationId": [
                619
            ],
            "senderWorkspaceMemberId": [
                619
            ],
            "status": [
                4
            ],
            "threadId": [
                619
            ],
            "turnId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "AgentMessagePart": {
            "createdAt": [
                248
            ],
            "errorMessage": [
                4
            ],
            "fileFilename": [
                4
            ],
            "fileId": [
                619
            ],
            "fileMediaType": [
                4
            ],
            "fileUrl": [
                4
            ],
            "id": [
                619
            ],
            "messageId": [
                619
            ],
            "orderIndex": [
                2
            ],
            "providerExecuted": [
                1
            ],
            "providerMetadata": [
                379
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
                379
            ],
            "toolName": [
                4
            ],
            "toolOutput": [
                379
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
                619
            ],
            "emoji": [
                4
            ],
            "hasAssistantReacted": [
                1
            ],
            "workspaceMemberIds": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "AgentRecentRun": {
            "createdAt": [
                248
            ],
            "id": [
                619
            ],
            "status": [
                30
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
                248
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
                248
            ],
            "errorMessage": [
                4
            ],
            "id": [
                619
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
                248
            ],
            "status": [
                30
            ],
            "threadId": [
                619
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
                619
            ],
            "averageDurationInMs": [
                9
            ],
            "credits": [
                9
            ],
            "dailyRunCounts": [
                21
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
                619
            ],
            "recentRuns": [
                26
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
                619
            ],
            "aggregateOperation": [
                32
            ],
            "configurationType": [
                764
            ],
            "description": [
                4
            ],
            "displayDataLabel": [
                1
            ],
            "filter": [
                379
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "label": [
                4
            ],
            "numberFormat": [
                175
            ],
            "prefix": [
                4
            ],
            "ratioAggregateConfig": [
                503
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
                129
            ],
            "kind": [
                4
            ],
            "limitValue": [
                129
            ],
            "periodEnd": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "AiChatUserCreditsUsage": {
            "consumedValue": [
                129
            ],
            "limitValue": [
                129
            ],
            "periodEnd": [
                248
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
                43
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
                248
            ],
            "expiresAt": [
                248
            ],
            "id": [
                619
            ],
            "name": [
                4
            ],
            "revokedAt": [
                248
            ],
            "role": [
                525
            ],
            "updatedAt": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "ApiKeyForRole": {
            "expiresAt": [
                248
            ],
            "id": [
                619
            ],
            "name": [
                4
            ],
            "revokedAt": [
                248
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
                19
            ],
            "logoUrl": [
                4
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
                195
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
                53
            ],
            "value": [
                379
            ],
            "__typename": [
                4
            ]
        },
        "AppKeyValueScope": {},
        "AppMessageAttachmentInput": {
            "fileId": [
                619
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
                54
            ],
            "externalId": [
                4
            ],
            "folderExternalIds": [
                4
            ],
            "isEdited": [
                1
            ],
            "participants": [
                57
            ],
            "receivedAt": [
                248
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
                619
            ],
            "role": [
                422
            ],
            "workspaceMemberId": [
                619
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
                105
            ],
            "applicationRegistrationId": [
                619
            ],
            "applicationVariables": [
                108
            ],
            "autoUpgrade": [
                1
            ],
            "availablePackages": [
                379
            ],
            "canBeUninstalled": [
                1
            ],
            "commandMenuItems": [
                188
            ],
            "content": [
                74
            ],
            "createdAt": [
                248
            ],
            "defaultLogicFunctionRole": [
                525
            ],
            "defaultRoleId": [
                4
            ],
            "description": [
                4
            ],
            "frontComponents": [
                329
            ],
            "functionsBaseUrl": [
                4
            ],
            "grantRoleId": [
                619
            ],
            "grantedIframeMediaPermissions": [
                351
            ],
            "healthCheckLogicFunctionId": [
                619
            ],
            "id": [
                619
            ],
            "isUninstallBlockedByOtherWorkspaceInstallations": [
                1
            ],
            "logicFunctions": [
                392
            ],
            "logoFileId": [
                619
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "objects": [
                444
            ],
            "packageJsonChecksum": [
                4
            ],
            "packageJsonFileId": [
                619
            ],
            "pendingPermissions": [
                99
            ],
            "primaryPublicDomainId": [
                619
            ],
            "requestedIframeMediaPermissions": [
                351
            ],
            "requestedRoleId": [
                619
            ],
            "runHealthCheckOnUserPreferences": [
                1
            ],
            "settingsCustomTabFrontComponentId": [
                619
            ],
            "settingsMenuItems": [
                571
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationAuthorization": {
            "applicationId": [
                619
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
                248
            ],
            "id": [
                619
            ],
            "lastAuthorizedAt": [
                248
            ],
            "lastUsedAt": [
                248
            ],
            "marketplaceAppUniversalIdentifier": [
                4
            ],
            "scopes": [
                4
            ],
            "userId": [
                619
            ],
            "workspaceId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationBillingOperationAmount": {
            "creditsPerUnitMicro": [
                2
            ],
            "label": [
                4
            ],
            "operation": [
                4
            ],
            "status": [
                62
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationBillingOperationAmountInput": {
            "creditsPerUnitMicro": [
                2
            ],
            "operation": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationBillingOperationAmountStatus": {},
        "ApplicationBillingPrice": {
            "amountCents": [
                2
            ],
            "billingPeriod": [
                66
            ],
            "currency": [
                64
            ],
            "label": [
                4
            ],
            "per": [
                68
            ],
            "type": [
                67
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationBillingPriceCurrency": {},
        "ApplicationBillingPriceInput": {
            "amountCents": [
                2
            ],
            "label": [
                4
            ],
            "per": [
                68
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationBillingPricePeriod": {},
        "ApplicationBillingPriceType": {},
        "ApplicationBillingPriceUnit": {},
        "ApplicationCapabilityGrant": {
            "grantedCapabilities": [
                4
            ],
            "id": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationConnectedAccountDTO": {
            "applicationId": [
                619
            ],
            "archivedAt": [
                248
            ],
            "authFailedAt": [
                248
            ],
            "authFailedReason": [
                4
            ],
            "connectionParameters": [
                499
            ],
            "connectionProviderId": [
                619
            ],
            "createdAt": [
                248
            ],
            "handle": [
                4
            ],
            "handleAliases": [
                4
            ],
            "id": [
                619
            ],
            "isOwnedByCurrentUser": [
                1
            ],
            "lastCredentialsRefreshedAt": [
                248
            ],
            "lastSignedInAt": [
                248
            ],
            "name": [
                4
            ],
            "provider": [
                4
            ],
            "scope": [
                195
            ],
            "scopes": [
                4
            ],
            "updatedAt": [
                248
            ],
            "userWorkspaceId": [
                619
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
                619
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
                619
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "oauth": [
                73
            ],
            "scope": [
                200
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
                75
            ],
            "commandMenuItems": [
                75
            ],
            "connectionProviders": [
                75
            ],
            "fields": [
                75
            ],
            "frontComponents": [
                75
            ],
            "indexes": [
                75
            ],
            "logicFunctions": [
                75
            ],
            "mcpServers": [
                75
            ],
            "navigationMenuItems": [
                75
            ],
            "objects": [
                75
            ],
            "pageLayoutTabs": [
                75
            ],
            "pageLayouts": [
                75
            ],
            "permissionFlags": [
                75
            ],
            "publicAssets": [
                75
            ],
            "roles": [
                75
            ],
            "skills": [
                75
            ],
            "translations": [
                75
            ],
            "viewFields": [
                75
            ],
            "views": [
                75
            ],
            "workflows": [
                75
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
                77
            ],
            "coverage": [
                78
            ],
            "files": [
                80
            ],
            "manifest": [
                379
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
                103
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
                79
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
        "ApplicationFile": {
            "fileFolder": [
                322
            ],
            "path": [
                4
            ],
            "sha256": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationFileCompletionError": {
            "fileId": [
                619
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
                322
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
                322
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
                248
            ],
            "fileFolder": [
                322
            ],
            "fileId": [
                619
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
                86
            ],
            "description": [
                4
            ],
            "status": [
                88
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
                90
            ],
            "bucketSizeInSeconds": [
                2
            ],
            "creditUsage": [
                91
            ],
            "creditsUsed": [
                9
            ],
            "failedRunCount": [
                2
            ],
            "functions": [
                92
            ],
            "issues": [
                93
            ],
            "lifecycle": [
                94
            ],
            "lifecycleFailureCount": [
                2
            ],
            "lookbackInHours": [
                2
            ],
            "periodEnd": [
                248
            ],
            "periodStart": [
                248
            ],
            "rateLimitEventCount": [
                2
            ],
            "runCount": [
                2
            ],
            "subscriptions": [
                96
            ],
            "versions": [
                97
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationMonitoringActivityBucket": {
            "bucketStart": [
                248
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
                248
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
                248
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
                248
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
        "ApplicationMonitoringSubscriptionPrice": {
            "activeSubscriptionCount": [
                2
            ],
            "amountCents": [
                2
            ],
            "billedQuantity": [
                2
            ],
            "label": [
                4
            ],
            "monthlyRecurringRevenueCents": [
                2
            ],
            "per": [
                68
            ],
            "priceUniversalIdentifier": [
                4
            ],
            "trialingSubscriptionCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationMonitoringSubscriptions": {
            "activeSubscriptionCount": [
                2
            ],
            "monthlyRecurringRevenueCents": [
                2
            ],
            "prices": [
                95
            ],
            "trialingSubscriptionCount": [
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
        "ApplicationPendingObjectRecordsPermissions": {
            "canCreateAllRecords": [
                1
            ],
            "canDestroyAllRecords": [
                1
            ],
            "canReadAllRecords": [
                1
            ],
            "canSoftDeleteAllRecords": [
                1
            ],
            "canUpdateAllRecords": [
                1
            ],
            "objectMetadataId": [
                619
            ],
            "objectUniversalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationPendingPermissions": {
            "canAccessAllAgentChatChannels": [
                1
            ],
            "canAccessAllInboxChannels": [
                1
            ],
            "canAccessAllTools": [
                1
            ],
            "canUpdateAllSettings": [
                1
            ],
            "permissionFlagUniversalIdentifiers": [
                4
            ],
            "recordsPermissions": [
                100
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationPendingRecordsPermissions": {
            "canCreateAllRecords": [
                1
            ],
            "canDestroyAllRecords": [
                1
            ],
            "canReadAllRecords": [
                1
            ],
            "canSoftDeleteAllRecords": [
                1
            ],
            "canUpdateAllRecords": [
                1
            ],
            "objects": [
                98
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationPreferences": {
            "applicationId": [
                619
            ],
            "connectionProviders": [
                72
            ],
            "settingsMenuItems": [
                571
            ],
            "variables": [
                727
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistration": {
            "billingOperationAmounts": [
                60
            ],
            "billingPrices": [
                63
            ],
            "createdAt": [
                248
            ],
            "galleryImagesUrls": [
                4
            ],
            "id": [
                619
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
                619
            ],
            "sourcePackage": [
                4
            ],
            "sourceType": [
                103
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                248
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
                245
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
                737
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistrationSummary": {
            "id": [
                619
            ],
            "latestAvailableVersion": [
                4
            ],
            "logoUrl": [
                4
            ],
            "sourceType": [
                103
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistrationVariable": {
            "createdAt": [
                248
            ],
            "description": [
                4
            ],
            "id": [
                619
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
                379
            ],
            "type": [
                4
            ],
            "updatedAt": [
                248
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
                114
            ],
            "applicationRefreshToken": [
                114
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
                619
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
                379
            ],
            "scope": [
                109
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
                248
            ],
            "domain": [
                4
            ],
            "id": [
                619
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
                619
            ],
            "workspaceMemberIds": [
                619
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
                546
            ],
            "__typename": [
                4
            ]
        },
        "AuthToken": {
            "expiresAt": [
                248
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
                114
            ],
            "refreshToken": [
                114
            ],
            "__typename": [
                4
            ]
        },
        "AuthTokens": {
            "tokens": [
                115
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
                619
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
                545
            ],
            "workspaceUrls": [
                789
            ],
            "__typename": [
                4
            ]
        },
        "AvailableWorkspaces": {
            "availableWorkspacesForSignIn": [
                119
            ],
            "availableWorkspacesForSignUp": [
                119
            ],
            "__typename": [
                4
            ]
        },
        "AvailableWorkspacesAndAccessTokens": {
            "availableWorkspaces": [
                120
            ],
            "tokens": [
                115
            ],
            "__typename": [
                4
            ]
        },
        "AxisNameDisplay": {},
        "BarChartConfiguration": {
            "aggregateFieldMetadataId": [
                619
            ],
            "aggregateOperation": [
                32
            ],
            "axisNameDisplay": [
                122
            ],
            "color": [
                4
            ],
            "configurationType": [
                764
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
                379
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "groupMode": [
                126
            ],
            "isCumulative": [
                1
            ],
            "layout": [
                127
            ],
            "numberFormat": [
                175
            ],
            "omitNullValues": [
                1
            ],
            "primaryAxisDateGranularity": [
                458
            ],
            "primaryAxisGroupByFieldMetadataId": [
                619
            ],
            "primaryAxisGroupBySubFieldName": [
                4
            ],
            "primaryAxisManualSortOrder": [
                4
            ],
            "primaryAxisOrderBy": [
                347
            ],
            "rangeMax": [
                9
            ],
            "rangeMin": [
                9
            ],
            "secondaryAxisGroupByDateGranularity": [
                458
            ],
            "secondaryAxisGroupByFieldMetadataId": [
                619
            ],
            "secondaryAxisGroupBySubFieldName": [
                4
            ],
            "secondaryAxisManualSortOrder": [
                4
            ],
            "secondaryAxisOrderBy": [
                347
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
                379
            ],
            "formattedToRawLookup": [
                379
            ],
            "groupMode": [
                126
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
                127
            ],
            "series": [
                128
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
                379
            ],
            "objectMetadataId": [
                619
            ],
            "pageFilterValues": [
                464
            ],
            "widgetId": [
                619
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
            "sellablePlanKeys": [
                142
            ],
            "stripePublishableKey": [
                4
            ],
            "trialPeriods": [
                154
            ],
            "__typename": [
                4
            ]
        },
        "BillingApplicationConnectedAccountOwner": {
            "billingSubscriptionItemId": [
                619
            ],
            "connectedAccountCount": [
                2
            ],
            "userWorkspaceId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "BillingCreditOneTimeTopUp": {
            "hostedInvoiceUrl": [
                4
            ],
            "status": [
                133
            ],
            "__typename": [
                4
            ]
        },
        "BillingCreditOneTimeTopUpStatus": {},
        "BillingCustomer": {
            "hasPaymentMethod": [
                1
            ],
            "id": [
                619
            ],
            "stripeCustomerEmail": [
                4
            ],
            "userCreditsFallback": [
                728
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
                149
            ],
            "currentBillingSubscription": [
                149
            ],
            "hasPaymentMethod": [
                1
            ],
            "status": [
                589
            ],
            "__typename": [
                4
            ]
        },
        "BillingEntitlement": {
            "key": [
                137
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
                146
            ],
            "name": [
                4
            ],
            "prices": [
                143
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
                138
            ],
            "downgradePlanKeys": [
                142
            ],
            "isCheckoutDefault": [
                1
            ],
            "isSellable": [
                1
            ],
            "planKey": [
                142
            ],
            "resourceCreditProducts": [
                138
            ],
            "upgradePlanKeys": [
                142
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
                588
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
                146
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
                142
            ],
            "productKey": [
                145
            ],
            "__typename": [
                4
            ]
        },
        "BillingResourceCreditUsage": {
            "periodEnd": [
                248
            ],
            "periodStart": [
                248
            ],
            "productKey": [
                145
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
                151
            ],
            "cancelAt": [
                248
            ],
            "cancelAtPeriodEnd": [
                1
            ],
            "collectionMethod": [
                150
            ],
            "currency": [
                4
            ],
            "currentPeriodEnd": [
                248
            ],
            "hasUserCredits": [
                1
            ],
            "id": [
                619
            ],
            "interval": [
                588
            ],
            "metadata": [
                379
            ],
            "phases": [
                152
            ],
            "status": [
                589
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
                68
            ],
            "billingProduct": [
                144
            ],
            "creditAmount": [
                9
            ],
            "hasReachedCurrentPeriodCap": [
                1
            ],
            "id": [
                619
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
                153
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
                149
            ],
            "currentBillingSubscription": [
                149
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
                194
            ],
            "connectedAccountId": [
                619
            ],
            "contactAutoCreationPolicy": [
                158
            ],
            "createdAt": [
                248
            ],
            "excludePrivateEvents": [
                1
            ],
            "handle": [
                4
            ],
            "id": [
                619
            ],
            "isContactAutoCreationEnabled": [
                1
            ],
            "isSyncEnabled": [
                1
            ],
            "syncStage": [
                159
            ],
            "syncStageStartedAt": [
                248
            ],
            "syncStatus": [
                160
            ],
            "syncedAt": [
                248
            ],
            "throttleFailureCount": [
                9
            ],
            "updatedAt": [
                248
            ],
            "visibility": [
                161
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
                764
            ],
            "__typename": [
                4
            ]
        },
        "CalendarEventRecurrenceFrequency": {},
        "CalendarEventRecurrenceInput": {
            "daysOfWeek": [
                165
            ],
            "endDate": [
                4
            ],
            "endOccurrenceCount": [
                2
            ],
            "frequency": [
                163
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
                764
            ],
            "__typename": [
                4
            ]
        },
        "CallRecordingTranscriptConfiguration": {
            "configurationType": [
                764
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
                172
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
        "ChannelVisibilityBypassingRoles": {
            "isAdminRoleIncluded": [
                1
            ],
            "otherRoleCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "ChartNumberFormat": {},
        "ChatConfiguration": {
            "configurationType": [
                764
            ],
            "__typename": [
                4
            ]
        },
        "ChatStreamCatchupChunks": {
            "chunks": [
                379
            ],
            "error": [
                178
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
                764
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
            "dataResidency": [
                4
            ],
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
            "zeroDataRetention": [
                1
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
                438
            ],
            "modelFamilyLabel": [
                4
            ],
            "modelId": [
                4
            ],
            "nativeCapabilities": [
                440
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
                40
            ],
            "__typename": [
                4
            ]
        },
        "ClientConfig": {
            "aiEvaluationModels": [
                182
            ],
            "aiModelTiers": [
                184
            ],
            "aiModels": [
                183
            ],
            "allowRequestsToTwentyIcons": [
                1
            ],
            "analyticsEnabled": [
                1
            ],
            "api": [
                47
            ],
            "appVersion": [
                4
            ],
            "authProviders": [
                113
            ],
            "billing": [
                130
            ],
            "calendarBookingPageId": [
                4
            ],
            "canManageFeatureFlags": [
                1
            ],
            "captcha": [
                171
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
                186
            ],
            "publicFeatureFlags": [
                497
            ],
            "publicFunctionDomain": [
                4
            ],
            "sentry": [
                566
            ],
            "serverUrl": [
                4
            ],
            "signInPrefilled": [
                1
            ],
            "support": [
                590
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
                248
            ],
            "link": [
                4
            ],
            "startAt": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "CollectionHash": {
            "collectionName": [
                44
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
                619
            ],
            "availabilityCoreObjectName": [
                4
            ],
            "availabilityNativePageKey": [
                4
            ],
            "availabilityObjectMetadataId": [
                619
            ],
            "availabilityType": [
                189
            ],
            "conditionalAvailability": [
                379
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalPinned": [
                379
            ],
            "conditionalPinnedExpression": [
                4
            ],
            "coreWorkflowVersionId": [
                619
            ],
            "createdAt": [
                248
            ],
            "engineComponentKey": [
                284
            ],
            "frontComponent": [
                329
            ],
            "frontComponentId": [
                619
            ],
            "hotKeys": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                619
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
                619
            ],
            "pageLayoutId": [
                619
            ],
            "payload": [
                190
            ],
            "position": [
                9
            ],
            "shortLabel": [
                4
            ],
            "universalIdentifier": [
                619
            ],
            "updatedAt": [
                248
            ],
            "workflowVersionId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "CommandMenuItemAvailabilityType": {},
        "CommandMenuItemPayload": {
            "on_ObjectMetadataCommandMenuItemPayload": [
                450
            ],
            "on_PathCommandMenuItemPayload": [
                482
            ],
            "__typename": [
                4
            ]
        },
        "CompiledEmailDocumentHtml": {
            "html": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CompleteApplicationFileUploadsResult": {
            "errors": [
                82
            ],
            "files": [
                320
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
                619
            ],
            "providerName": [
                4
            ],
            "reconnectingConnectedAccountId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ConnectedAccountPublicDTO": {
            "applicationId": [
                619
            ],
            "archivedAt": [
                248
            ],
            "authFailedAt": [
                248
            ],
            "authFailedReason": [
                4
            ],
            "connectionParameters": [
                499
            ],
            "connectionProviderId": [
                619
            ],
            "createdAt": [
                248
            ],
            "handle": [
                4
            ],
            "handleAliases": [
                4
            ],
            "id": [
                619
            ],
            "lastCredentialsRefreshedAt": [
                248
            ],
            "lastSignedInAt": [
                248
            ],
            "name": [
                4
            ],
            "provider": [
                4
            ],
            "scope": [
                195
            ],
            "scopes": [
                4
            ],
            "updatedAt": [
                248
            ],
            "userWorkspaceId": [
                619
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
                354
            ],
            "handle": [
                4
            ],
            "id": [
                619
            ],
            "provider": [
                4
            ],
            "userWorkspaceId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ConnectionCheckResult": {
            "connectedAccountId": [
                619
            ],
            "result": [
                87
            ],
            "__typename": [
                4
            ]
        },
        "ConnectionCursor": {},
        "ConnectionParametersInput": {
            "connectionSecurity": [
                275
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "CreateAgentInput": {
            "avatarColor": [
                4
            ],
            "avatarFace": [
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
                379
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
                379
            ],
            "roleId": [
                619
            ],
            "triggers": [
                379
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "CreateAppMessageChannelInput": {
            "connectedAccountId": [
                619
            ],
            "displayName": [
                4
            ],
            "handle": [
                4
            ],
            "messagingProviderUniversalIdentifier": [
                619
            ],
            "participantHandleFieldUniversalIdentifier": [
                619
            ],
            "visibility": [
                418
            ],
            "__typename": [
                4
            ]
        },
        "CreateApplicationFileUploadsResult": {
            "errors": [
                83
            ],
            "targets": [
                85
            ],
            "__typename": [
                4
            ]
        },
        "CreateApplicationRegistration": {
            "applicationRegistration": [
                102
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
                164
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
            "availabilityNativePageKey": [
                4
            ],
            "availabilityObjectMetadataId": [
                619
            ],
            "availabilityType": [
                189
            ],
            "conditionalAvailability": [
                379
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalPinnedExpression": [
                4
            ],
            "coreWorkflowVersionId": [
                619
            ],
            "engineComponentKey": [
                284
            ],
            "frontComponentId": [
                619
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
                619
            ],
            "pageLayoutId": [
                619
            ],
            "payload": [
                379
            ],
            "position": [
                9
            ],
            "shortLabel": [
                4
            ],
            "workflowVersionId": [
                619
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
                412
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
                379
            ],
            "description": [
                4
            ],
            "formula": [
                379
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
                379
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                619
            ],
            "options": [
                379
            ],
            "relationCreationPayload": [
                379
            ],
            "settings": [
                379
            ],
            "type": [
                315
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
                619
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
                619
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
                217
            ],
            "indexType": [
                372
            ],
            "objectMetadataId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "CreateLogicFunctionFromSourceInput": {
            "cronTriggerSettings": [
                379
            ],
            "databaseEventTriggerSettings": [
                379
            ],
            "description": [
                4
            ],
            "httpRouteTriggerSettings": [
                379
            ],
            "id": [
                619
            ],
            "name": [
                4
            ],
            "serverRouteTriggerSettings": [
                379
            ],
            "source": [
                379
            ],
            "timeoutSeconds": [
                9
            ],
            "toolTriggerSettings": [
                379
            ],
            "universalIdentifier": [
                619
            ],
            "workflowActionTriggerSettings": [
                379
            ],
            "__typename": [
                4
            ]
        },
        "CreateMcpServerInput": {
            "connectionProviderId": [
                619
            ],
            "id": [
                619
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
                200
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "CreateNavigationMenuItemInput": {
            "agentChatChannelId": [
                619
            ],
            "agentId": [
                619
            ],
            "builtInSectionKey": [
                4
            ],
            "color": [
                4
            ],
            "conditionalAvailability": [
                379
            ],
            "folderId": [
                619
            ],
            "icon": [
                4
            ],
            "id": [
                619
            ],
            "inboxChannelId": [
                619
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
                619
            ],
            "parentId": [
                619
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                619
            ],
            "targetRecordId": [
                619
            ],
            "type": [
                442
            ],
            "userWorkspaceId": [
                619
            ],
            "viewId": [
                619
            ],
            "visibleItemLimit": [
                2
            ],
            "workflowId": [
                619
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
                379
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
                215
            ],
            "__typename": [
                4
            ]
        },
        "CreateOneIndexInput": {
            "index": [
                218
            ],
            "__typename": [
                4
            ]
        },
        "CreateOneObjectInput": {
            "object": [
                223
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
                619
            ],
            "type": [
                474
            ],
            "__typename": [
                4
            ]
        },
        "CreatePageLayoutTabInput": {
            "conditionalAvailability": [
                379
            ],
            "layoutMode": [
                473
            ],
            "pageLayoutId": [
                619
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
                379
            ],
            "configuration": [
                379
            ],
            "objectMetadataId": [
                619
            ],
            "pageLayoutTabId": [
                619
            ],
            "position": [
                379
            ],
            "title": [
                4
            ],
            "type": [
                765
            ],
            "__typename": [
                4
            ]
        },
        "CreateRecordExportInput": {
            "fieldMetadataIds": [
                619
            ],
            "filter": [
                379
            ],
            "objectMetadataId": [
                619
            ],
            "orderBy": [
                379
            ],
            "__typename": [
                4
            ]
        },
        "CreateRelatedRecordPathInput": {
            "firstFieldMetadataId": [
                619
            ],
            "isInherent": [
                1
            ],
            "objectMetadataId": [
                619
            ],
            "secondFieldMetadataId": [
                619
            ],
            "thirdFieldMetadataId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "CreateRoleInput": {
            "canAccessAllAgentChatChannels": [
                1
            ],
            "canAccessAllInboxChannels": [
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
                619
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
                623
            ],
            "__typename": [
                4
            ]
        },
        "CreateUsageLimitInput": {
            "burstValue": [
                129
            ],
            "limitKind": [
                4
            ],
            "limitValue": [
                129
            ],
            "operationType": [
                715
            ],
            "periodCount": [
                2
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                722
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                724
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
                619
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFieldGroupInput": {
            "id": [
                619
            ],
            "isCollapsedByDefault": [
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
            "viewId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFieldInput": {
            "aggregateOperation": [
                32
            ],
            "conditionalAvailability": [
                379
            ],
            "fieldMetadataId": [
                619
            ],
            "id": [
                619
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
                748
            ],
            "relationTargetFieldMetadataId": [
                619
            ],
            "size": [
                9
            ],
            "viewFieldGroupId": [
                619
            ],
            "viewId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFilterGroupInput": {
            "id": [
                619
            ],
            "logicalOperator": [
                753
            ],
            "parentViewFilterGroupId": [
                619
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "viewId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFilterInput": {
            "fieldMetadataId": [
                619
            ],
            "id": [
                619
            ],
            "operand": [
                754
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                619
            ],
            "subFieldName": [
                4
            ],
            "value": [
                379
            ],
            "viewFilterGroupId": [
                619
            ],
            "viewId": [
                619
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
                619
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "viewId": [
                619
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
                619
            ],
            "calendarFieldMetadataId": [
                619
            ],
            "calendarLayout": [
                739
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                619
            ],
            "isCompact": [
                1
            ],
            "isPrivate": [
                1
            ],
            "kanbanAggregateOperation": [
                32
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                619
            ],
            "kanbanColumnWidth": [
                2
            ],
            "key": [
                756
            ],
            "listPinnedFieldMetadataId": [
                619
            ],
            "mainGroupByFieldMetadataId": [
                619
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                619
            ],
            "openRecordIn": [
                757
            ],
            "position": [
                9
            ],
            "presetFilter": [
                758
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                761
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewSortInput": {
            "direction": [
                760
            ],
            "fieldMetadataId": [
                619
            ],
            "id": [
                619
            ],
            "relationTargetFieldMetadataId": [
                619
            ],
            "subFieldName": [
                4
            ],
            "viewId": [
                619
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
                619
            ],
            "operations": [
                4
            ],
            "roleId": [
                619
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
                715
            ],
            "resource": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "CursorPaging": {
            "after": [
                198
            ],
            "before": [
                198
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneFieldInput": {
            "id": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneIndexInput": {
            "id": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneObjectInput": {
            "id": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "DeleteSso": {
            "identityProviderId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "DeleteSsoInput": {
            "identityProviderId": [
                619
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewFieldInput": {
            "id": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewFilterInput": {
            "id": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewGroupInput": {
            "id": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewSortInput": {
            "id": [
                619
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
                619
            ],
            "name": [
                332
            ],
            "userEmail": [
                4
            ],
            "userWorkspaceId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFieldGroupInput": {
            "id": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFieldInput": {
            "id": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFilterInput": {
            "id": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewGroupInput": {
            "id": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewSortInput": {
            "id": [
                619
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
                619
            ],
            "isCustomDomainEnabled": [
                1
            ],
            "records": [
                268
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
                619
            ],
            "pageLayoutId": [
                619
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
                619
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
                619
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                547
            ],
            "type": [
                349
            ],
            "__typename": [
                4
            ]
        },
        "EditSsoInput": {
            "id": [
                619
            ],
            "status": [
                547
            ],
            "__typename": [
                4
            ]
        },
        "EmailAccountConnectionParameters": {
            "CALDAV": [
                199
            ],
            "IMAP": [
                199
            ],
            "SMTP": [
                199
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
                764
            ],
            "__typename": [
                4
            ]
        },
        "EmailingDomain": {
            "createdAt": [
                248
            ],
            "domain": [
                4
            ],
            "id": [
                619
            ],
            "status": [
                279
            ],
            "tenantStatus": [
                280
            ],
            "unsubscribeHostnameStatus": [
                621
            ],
            "updatedAt": [
                248
            ],
            "verificationRecords": [
                734
            ],
            "verifiedAt": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "EmailingDomainStatus": {},
        "EmailingDomainTenantStatus": {},
        "EmailsConfiguration": {
            "configurationType": [
                764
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
                379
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
                379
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
                379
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
                286
            ],
            "limiter": [
                289
            ],
            "logicFunctionUniversalIdentifier": [
                4
            ],
            "payloads": [
                379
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
                291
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
                248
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
                248
            ],
            "currentPeriodEnd": [
                248
            ],
            "expiresAt": [
                248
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
                248
            ],
            "start": [
                248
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
                296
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
                294
            ],
            "eventType": [
                4
            ],
            "fieldFilters": [
                295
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
                297
            ],
            "first": [
                2
            ],
            "table": [
                302
            ],
            "__typename": [
                4
            ]
        },
        "EventLogQueryResult": {
            "pageInfo": [
                298
            ],
            "records": [
                301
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
                379
            ],
            "recordId": [
                4
            ],
            "timestamp": [
                248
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
                619
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                619
            ],
            "label": [
                4
            ],
            "name": [
                4
            ],
            "schema": [
                379
            ],
            "universalIdentifier": [
                619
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
                427
            ],
            "objectRecordEventsWithQueryIds": [
                457
            ],
            "queueJobEvents": [
                382
            ],
            "__typename": [
                4
            ]
        },
        "ExecuteOneLogicFunctionInput": {
            "id": [
                619
            ],
            "payload": [
                379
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
                379
            ],
            "__typename": [
                4
            ]
        },
        "FeatureFlag": {
            "key": [
                308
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
                619
            ],
            "createdAt": [
                248
            ],
            "defaultValue": [
                379
            ],
            "description": [
                4
            ],
            "disabledFieldPermissionActions": [
                4
            ],
            "formula": [
                379
            ],
            "icon": [
                4
            ],
            "id": [
                619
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
                619
            ],
            "morphRelations": [
                518
            ],
            "name": [
                4
            ],
            "object": [
                444
            ],
            "objectMetadataId": [
                619
            ],
            "options": [
                379
            ],
            "relation": [
                518
            ],
            "settings": [
                379
            ],
            "type": [
                315
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "FieldConfiguration": {
            "configurationType": [
                764
            ],
            "fieldDisplayMode": [
                312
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
                313
            ],
            "pageInfo": [
                465
            ],
            "__typename": [
                4
            ]
        },
        "FieldDisplayMode": {},
        "FieldEdge": {
            "cursor": [
                198
            ],
            "node": [
                309
            ],
            "__typename": [
                4
            ]
        },
        "FieldFilter": {
            "and": [
                314
            ],
            "id": [
                620
            ],
            "isActive": [
                156
            ],
            "isSystem": [
                156
            ],
            "isUIEditable": [
                156
            ],
            "isUIReadOnly": [
                156
            ],
            "objectMetadataId": [
                620
            ],
            "or": [
                314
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
                619
            ],
            "id": [
                619
            ],
            "objectMetadataId": [
                619
            ],
            "roleId": [
                619
            ],
            "rowLevelPermissionPredicateGroupId": [
                619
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
                619
            ],
            "objectMetadataId": [
                619
            ],
            "rowLevelPermissionPredicateGroupId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "FieldRichTextConfiguration": {
            "configurationType": [
                764
            ],
            "__typename": [
                4
            ]
        },
        "FieldsConfiguration": {
            "configurationType": [
                764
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
                248
            ],
            "id": [
                619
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
                619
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
                248
            ],
            "fileId": [
                619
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
                248
            ],
            "id": [
                619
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
                764
            ],
            "__typename": [
                4
            ]
        },
        "FindAvailableSSOIDP": {
            "id": [
                619
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                547
            ],
            "type": [
                349
            ],
            "workspace": [
                786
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
                425
            ],
            "searchTerm": [
                4
            ],
            "unsubscribeTopicId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "FormFieldConfiguration": {
            "configurationType": [
                764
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
                351
            ],
            "applicationId": [
                619
            ],
            "applicationName": [
                4
            ],
            "applicationTokenPair": [
                107
            ],
            "applicationVariables": [
                379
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
                248
            ],
            "description": [
                4
            ],
            "frontComponentSharedDependenciesChecksum": [
                4
            ],
            "id": [
                619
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
                619
            ],
            "updatedAt": [
                248
            ],
            "usesSdkClient": [
                1
            ],
            "widgetAvailability": [
                331
            ],
            "__typename": [
                4
            ]
        },
        "FrontComponentConfiguration": {
            "configurationType": [
                764
            ],
            "frontComponentId": [
                619
            ],
            "headerCommandMenuItemUniversalIdentifiers": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "FrontComponentWidgetAvailability": {
            "objectMetadataId": [
                619
            ],
            "pageLayoutType": [
                474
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
                540
            ],
            "instructions": [
                4
            ],
            "modelId": [
                4
            ],
            "responseFormat": [
                379
            ],
            "runId": [
                619
            ],
            "scope": [
                379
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
                379
            ],
            "runId": [
                619
            ],
            "success": [
                1
            ],
            "text": [
                4
            ],
            "usage": [
                41
            ],
            "__typename": [
                4
            ]
        },
        "GetApiKeyInput": {
            "id": [
                619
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
                619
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
                619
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
                339
            ],
            "isHidden": [
                1
            ],
            "selectedStepActionKey": [
                339
            ],
            "snoozedUntil": [
                4
            ],
            "steps": [
                340
            ],
            "__typename": [
                4
            ]
        },
        "GettingStartedStepActionKey": {},
        "GettingStartedStepDefinition": {
            "actionKey": [
                339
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
                341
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
                344
            ],
            "stepActionKey": [
                339
            ],
            "trigger": [
                345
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
                766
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
                619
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
                764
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
                355
            ],
            "IMAP": [
                355
            ],
            "SMTP": [
                355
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
                275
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
                114
            ],
            "workspace": [
                790
            ],
            "__typename": [
                4
            ]
        },
        "InboxAttention": {
            "channels": [
                361
            ],
            "directMessages": [
                362
            ],
            "total": [
                358
            ],
            "triage": [
                358
            ],
            "triageCounts": [
                367
            ],
            "__typename": [
                4
            ]
        },
        "InboxAttentionCount": {
            "count": [
                2
            ],
            "level": [
                359
            ],
            "__typename": [
                4
            ]
        },
        "InboxAttentionLevel": {},
        "InboxAttentionPreferences": {
            "member": [
                363
            ],
            "__typename": [
                4
            ]
        },
        "InboxChannelAttention": {
            "channelId": [
                619
            ],
            "count": [
                2
            ],
            "level": [
                359
            ],
            "__typename": [
                4
            ]
        },
        "InboxDirectMessageAttention": {
            "level": [
                359
            ],
            "threadId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "InboxPreference": {
            "badge": [
                359
            ],
            "key": [
                365
            ],
            "push": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "InboxPreferenceInput": {
            "badge": [
                359
            ],
            "key": [
                365
            ],
            "push": [
                1
            ],
            "__typename": [
                4
            ]
        },
        "InboxPreferenceKey": {},
        "InboxThreadRecordInput": {
            "objectNameSingular": [
                4
            ],
            "recordId": [
                619
            ],
            "threadId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "InboxTriageCounts": {
            "assignedCount": [
                2
            ],
            "assignedToMeCount": [
                2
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
            "unassignedCount": [
                2
            ],
            "__typename": [
                4
            ]
        },
        "Index": {
            "applicationId": [
                619
            ],
            "createdAt": [
                248
            ],
            "id": [
                619
            ],
            "indexFieldMetadataList": [
                370
            ],
            "indexType": [
                372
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
                248
            ],
            "__typename": [
                4
            ]
        },
        "IndexEdge": {
            "cursor": [
                198
            ],
            "node": [
                368
            ],
            "__typename": [
                4
            ]
        },
        "IndexField": {
            "createdAt": [
                248
            ],
            "fieldMetadataId": [
                619
            ],
            "id": [
                619
            ],
            "order": [
                9
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "IndexFilter": {
            "and": [
                371
            ],
            "id": [
                620
            ],
            "isCustom": [
                156
            ],
            "or": [
                371
            ],
            "__typename": [
                4
            ]
        },
        "IndexType": {},
        "IngestAppMessagesInput": {
            "messageChannelId": [
                619
            ],
            "messages": [
                56
            ],
            "__typename": [
                4
            ]
        },
        "IngestAppMessagesOutput": {
            "messages": [
                375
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
                619
            ],
            "messageThreadId": [
                619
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
                381
            ],
            "__typename": [
                4
            ]
        },
        "LineChartConfiguration": {
            "aggregateFieldMetadataId": [
                619
            ],
            "aggregateOperation": [
                32
            ],
            "axisNameDisplay": [
                122
            ],
            "color": [
                4
            ],
            "configurationType": [
                764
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
                379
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
                175
            ],
            "omitNullValues": [
                1
            ],
            "primaryAxisDateGranularity": [
                458
            ],
            "primaryAxisGroupByFieldMetadataId": [
                619
            ],
            "primaryAxisGroupBySubFieldName": [
                4
            ],
            "primaryAxisManualSortOrder": [
                4
            ],
            "primaryAxisOrderBy": [
                347
            ],
            "rangeMax": [
                9
            ],
            "rangeMin": [
                9
            ],
            "secondaryAxisGroupByDateGranularity": [
                458
            ],
            "secondaryAxisGroupByFieldMetadataId": [
                619
            ],
            "secondaryAxisGroupBySubFieldName": [
                4
            ],
            "secondaryAxisManualSortOrder": [
                4
            ],
            "secondaryAxisOrderBy": [
                347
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
                379
            ],
            "hasTooManyGroups": [
                1
            ],
            "series": [
                387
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
                379
            ],
            "objectMetadataId": [
                619
            ],
            "pageFilterValues": [
                464
            ],
            "widgetId": [
                619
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
                386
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
                195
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "ListAppMessageFoldersInput": {
            "messageChannelId": [
                619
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
                619
            ],
            "canRunOnDemand": [
                1
            ],
            "createdAt": [
                248
            ],
            "cronTriggerSettings": [
                379
            ],
            "databaseEventTriggerSettings": [
                379
            ],
            "description": [
                4
            ],
            "executionMode": [
                393
            ],
            "handlerName": [
                4
            ],
            "httpRouteTriggerSettings": [
                379
            ],
            "id": [
                619
            ],
            "name": [
                4
            ],
            "runtime": [
                4
            ],
            "serverRouteTriggerSettings": [
                379
            ],
            "sourceHandlerPath": [
                4
            ],
            "timeoutSeconds": [
                9
            ],
            "toolTriggerSettings": [
                379
            ],
            "universalIdentifier": [
                619
            ],
            "updatedAt": [
                248
            ],
            "workflowActionTriggerSettings": [
                379
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionExecutionMode": {},
        "LogicFunctionExecutionResult": {
            "data": [
                379
            ],
            "duration": [
                9
            ],
            "error": [
                379
            ],
            "logs": [
                4
            ],
            "status": [
                395
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionExecutionStatus": {},
        "LogicFunctionIdInput": {
            "id": [
                19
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionLogsInput": {
            "applicationId": [
                619
            ],
            "applicationUniversalIdentifier": [
                619
            ],
            "id": [
                619
            ],
            "name": [
                4
            ],
            "universalIdentifier": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "LoginToken": {
            "loginToken": [
                114
            ],
            "__typename": [
                4
            ]
        },
        "MarkAppChannelThreadAsReadInput": {
            "messageChannelId": [
                619
            ],
            "messageThreadId": [
                619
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
                63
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
                74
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
                379
            ],
            "name": [
                4
            ],
            "objects": [
                403
            ],
            "pricingDescription": [
                4
            ],
            "requestedCapabilities": [
                4
            ],
            "requestedIframeMediaPermissions": [
                351
            ],
            "roles": [
                404
            ],
            "screenshots": [
                4
            ],
            "sourcePackage": [
                4
            ],
            "sourceType": [
                103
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
            "canAccessAllInboxChannels": [
                1
            ],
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
                405
            ],
            "icon": [
                4
            ],
            "label": [
                4
            ],
            "objectPermissions": [
                406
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
                619
            ],
            "connectionProviderId": [
                619
            ],
            "createdAt": [
                248
            ],
            "id": [
                619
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
                200
            ],
            "tools": [
                408
            ],
            "toolsSyncError": [
                4
            ],
            "toolsSyncedAt": [
                248
            ],
            "updatedAt": [
                248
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
                379
            ],
            "description": [
                4
            ],
            "inputSchema": [
                379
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
                764
            ],
            "__typename": [
                4
            ]
        },
        "MessageCampaignDetailsConfiguration": {
            "configurationType": [
                764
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
                194
            ],
            "connectedAccountId": [
                619
            ],
            "contactAutoCreationPolicy": [
                413
            ],
            "createdAt": [
                248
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
                619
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
                420
            ],
            "messagingProviderUniversalIdentifier": [
                619
            ],
            "participantHandleFieldUniversalIdentifier": [
                619
            ],
            "pendingGroupEmailsAction": [
                414
            ],
            "syncStage": [
                415
            ],
            "syncStageStartedAt": [
                248
            ],
            "syncStatus": [
                416
            ],
            "syncedAt": [
                248
            ],
            "throttleFailureCount": [
                9
            ],
            "throttleRetryAfter": [
                248
            ],
            "type": [
                417
            ],
            "updatedAt": [
                248
            ],
            "visibility": [
                418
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
                248
            ],
            "externalId": [
                4
            ],
            "id": [
                619
            ],
            "isSentFolder": [
                1
            ],
            "isSynced": [
                1
            ],
            "messageChannelId": [
                619
            ],
            "name": [
                4
            ],
            "parentFolderId": [
                4
            ],
            "pendingSyncAction": [
                421
            ],
            "updatedAt": [
                248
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
                248
            ],
            "emailAddress": [
                4
            ],
            "id": [
                619
            ],
            "reason": [
                425
            ],
            "source": [
                426
            ],
            "unsubscribeTopicId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "MessageSuppressionList": {
            "records": [
                423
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
                456
            ],
            "recordId": [
                4
            ],
            "type": [
                428
            ],
            "updatedCollectionHash": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "MetadataEventAction": {},
        "MetadataShareDTO": {
            "createdAt": [
                248
            ],
            "id": [
                619
            ],
            "sharedWithRoleId": [
                619
            ],
            "sharedWithUserWorkspaceId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "MetadataSharingDTO": {
            "shares": [
                429
            ],
            "__typename": [
                4
            ]
        },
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
                619
            ],
            "property": [
                4
            ],
            "provenance": [
                433
            ],
            "recordId": [
                619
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
                619
            ],
            "locale": [
                4
            ],
            "objectMetadataId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "MinimalMetadata": {
            "collectionHashes": [
                187
            ],
            "objectMetadataItems": [
                436
            ],
            "views": [
                437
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
                619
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
            "icon": [
                4
            ],
            "id": [
                619
            ],
            "isActive": [
                1
            ],
            "isPrivate": [
                1
            ],
            "key": [
                756
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                619
            ],
            "position": [
                9
            ],
            "type": [
                761
            ],
            "universalIdentifier": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ModelFamily": {},
        "Mutation": {
            "activateSkill": [
                580,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "activateWorkspace": [
                770,
                {
                    "data": [
                        3,
                        "ActivateWorkspaceInput!"
                    ]
                }
            ],
            "addAgentChatMessageReaction": [
                25,
                {
                    "emoji": [
                        4,
                        "String!"
                    ],
                    "messageId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "addAgentChatThreadParticipants": [
                619,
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
                58,
                {
                    "applicationId": [
                        619,
                        "UUID!"
                    ],
                    "approvedIframeMediaPermissions": [
                        352,
                        "[IframeMediaPermissionInput!]!"
                    ]
                }
            ],
            "approveApplicationPendingPermissions": [
                58,
                {
                    "applicationId": [
                        619,
                        "UUID!"
                    ],
                    "applicationVersion": [
                        4,
                        "String!"
                    ]
                }
            ],
            "archiveInboxThread": [
                1,
                {
                    "input": [
                        111,
                        "ArchiveInboxThreadInput!"
                    ]
                }
            ],
            "assignAgentChatThread": [
                1,
                {
                    "assigneeWorkspaceMemberId": [
                        619
                    ],
                    "threadId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToAgent": [
                1,
                {
                    "agentId": [
                        619,
                        "UUID!"
                    ],
                    "roleId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToApiKey": [
                1,
                {
                    "apiKeyId": [
                        619,
                        "UUID!"
                    ],
                    "roleId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "attachRecordToInboxThread": [
                1,
                {
                    "input": [
                        366,
                        "InboxThreadRecordInput!"
                    ]
                }
            ],
            "authorizeApp": [
                117,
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
                170,
                {
                    "input": [
                        169,
                        "CancelMessageCampaignInput!"
                    ]
                }
            ],
            "cancelSwitchBillingInterval": [
                155
            ],
            "cancelSwitchBillingPlan": [
                155
            ],
            "cancelSwitchResourceCreditPrice": [
                155
            ],
            "checkCustomDomainValidRecords": [
                269
            ],
            "checkPublicDomainValidRecords": [
                269,
                {
                    "domain": [
                        4,
                        "String!"
                    ]
                }
            ],
            "checkoutSession": [
                148,
                {
                    "plan": [
                        142,
                        "BillingPlanKey!"
                    ],
                    "recurringInterval": [
                        588,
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
                102,
                {
                    "applicationRegistrationId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeAppTarballUpload": [
                102,
                {
                    "fileId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "completeApplicationFileUploads": [
                192,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "fileIds": [
                        619,
                        "[UUID!]!"
                    ]
                }
            ],
            "completeFileUpload": [
                324,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeNewWorkspaceLogoUpload": [
                324,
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
                324,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeWorkspaceMemberProfilePictureUpload": [
                324,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "connectApplicationWithApiKey": [
                619,
                {
                    "input": [
                        193,
                        "ConnectApplicationWithApiKeyInput!"
                    ]
                }
            ],
            "createAgentChatChannel": [
                8,
                {
                    "input": [
                        201,
                        "CreateAgentChatChannelInput!"
                    ]
                }
            ],
            "createApiKey": [
                48,
                {
                    "input": [
                        203,
                        "CreateApiKeyInput!"
                    ]
                }
            ],
            "createAppMessageChannel": [
                412,
                {
                    "input": [
                        204,
                        "CreateAppMessageChannelInput!"
                    ]
                }
            ],
            "createApplicationFileUploads": [
                205,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "files": [
                        84,
                        "[ApplicationFileUploadRequestInput!]!"
                    ]
                }
            ],
            "createApplicationRegistration": [
                206,
                {
                    "input": [
                        207,
                        "CreateApplicationRegistrationInput!"
                    ]
                }
            ],
            "createApprovedAccessDomain": [
                110,
                {
                    "input": [
                        208,
                        "CreateApprovedAccessDomainInput!"
                    ]
                }
            ],
            "createBillingPaymentMethodSetupIntent": [
                140
            ],
            "createCalendarEvent": [
                210,
                {
                    "input": [
                        209,
                        "CreateCalendarEventInput!"
                    ]
                }
            ],
            "createChatThread": [
                18,
                {
                    "channelId": [
                        619
                    ]
                }
            ],
            "createCommandMenuItem": [
                188,
                {
                    "input": [
                        211,
                        "CreateCommandMenuItemInput!"
                    ]
                }
            ],
            "createDevelopmentApplication": [
                267,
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
                213,
                {
                    "input": [
                        212,
                        "CreateEmailGroupChannelInput!"
                    ]
                }
            ],
            "createEmailingDomain": [
                278,
                {
                    "input": [
                        214,
                        "CreateEmailingDomainInput!"
                    ]
                }
            ],
            "createFileUpload": [
                323,
                {
                    "fieldMetadataId": [
                        4
                    ],
                    "fieldMetadataUniversalIdentifier": [
                        4
                    ],
                    "fileFolder": [
                        322,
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
                329,
                {
                    "input": [
                        216,
                        "CreateFrontComponentInput!"
                    ]
                }
            ],
            "createManyNavigationMenuItems": [
                441,
                {
                    "inputs": [
                        222,
                        "[CreateNavigationMenuItemInput!]!"
                    ]
                }
            ],
            "createManyViewFieldGroups": [
                742,
                {
                    "inputs": [
                        237,
                        "[CreateViewFieldGroupInput!]!"
                    ]
                }
            ],
            "createManyViewFields": [
                741,
                {
                    "inputs": [
                        238,
                        "[CreateViewFieldInput!]!"
                    ]
                }
            ],
            "createManyViewGroups": [
                755,
                {
                    "inputs": [
                        241,
                        "[CreateViewGroupInput!]!"
                    ]
                }
            ],
            "createMcpServer": [
                407,
                {
                    "input": [
                        220,
                        "CreateMcpServerInput!"
                    ]
                }
            ],
            "createMessageSuppression": [
                423,
                {
                    "input": [
                        221,
                        "CreateMessageSuppressionInput!"
                    ]
                }
            ],
            "createNavigationMenuItem": [
                441,
                {
                    "input": [
                        222,
                        "CreateNavigationMenuItemInput!"
                    ]
                }
            ],
            "createNewWorkspaceLogoUpload": [
                323,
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
                575,
                {
                    "input": [
                        573,
                        "SetupOIDCSsoInput!"
                    ]
                }
            ],
            "createObjectEvent": [
                45,
                {
                    "event": [
                        4,
                        "String!"
                    ],
                    "objectMetadataId": [
                        619,
                        "UUID!"
                    ],
                    "properties": [
                        379
                    ],
                    "recordId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "createOneAgent": [
                7,
                {
                    "input": [
                        202,
                        "CreateAgentInput!"
                    ]
                }
            ],
            "createOneField": [
                309,
                {
                    "input": [
                        224,
                        "CreateOneFieldMetadataInput!"
                    ]
                }
            ],
            "createOneIndex": [
                368,
                {
                    "input": [
                        225,
                        "CreateOneIndexInput!"
                    ]
                }
            ],
            "createOneLogicFunction": [
                392,
                {
                    "input": [
                        219,
                        "CreateLogicFunctionFromSourceInput!"
                    ]
                }
            ],
            "createOneObject": [
                444,
                {
                    "input": [
                        226,
                        "CreateOneObjectInput!"
                    ]
                }
            ],
            "createOneRole": [
                525,
                {
                    "createRoleInput": [
                        232,
                        "CreateRoleInput!"
                    ]
                }
            ],
            "createPageLayout": [
                466,
                {
                    "input": [
                        227,
                        "CreatePageLayoutInput!"
                    ]
                }
            ],
            "createPageLayoutTab": [
                472,
                {
                    "input": [
                        228,
                        "CreatePageLayoutTabInput!"
                    ]
                }
            ],
            "createPageLayoutWidget": [
                475,
                {
                    "input": [
                        229,
                        "CreatePageLayoutWidgetInput!"
                    ]
                }
            ],
            "createPublicDomain": [
                496,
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
                517,
                {
                    "input": [
                        231,
                        "CreateRelatedRecordPathInput!"
                    ]
                }
            ],
            "createSAMLIdentityProvider": [
                575,
                {
                    "input": [
                        574,
                        "SetupSAMLSsoInput!"
                    ]
                }
            ],
            "createSkill": [
                580,
                {
                    "input": [
                        233,
                        "CreateSkillInput!"
                    ]
                }
            ],
            "createSubscriptionPaymentIntent": [
                140,
                {
                    "idempotencyKey": [
                        4,
                        "String!"
                    ],
                    "plan": [
                        142,
                        "BillingPlanKey!"
                    ],
                    "recurringInterval": [
                        588,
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
                622,
                {
                    "input": [
                        234,
                        "CreateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "createUsageLimit": [
                713,
                {
                    "input": [
                        235,
                        "CreateUsageLimitInput!"
                    ]
                }
            ],
            "createValidationRule": [
                733,
                {
                    "input": [
                        236,
                        "CreateValidationRuleInput!"
                    ]
                }
            ],
            "createView": [
                738,
                {
                    "input": [
                        242,
                        "CreateViewInput!"
                    ]
                }
            ],
            "createViewField": [
                741,
                {
                    "input": [
                        238,
                        "CreateViewFieldInput!"
                    ]
                }
            ],
            "createViewFieldGroup": [
                742,
                {
                    "input": [
                        237,
                        "CreateViewFieldGroupInput!"
                    ]
                }
            ],
            "createViewFilter": [
                751,
                {
                    "input": [
                        240,
                        "CreateViewFilterInput!"
                    ]
                }
            ],
            "createViewFilterGroup": [
                752,
                {
                    "input": [
                        239,
                        "CreateViewFilterGroupInput!"
                    ]
                }
            ],
            "createViewGroup": [
                755,
                {
                    "input": [
                        241,
                        "CreateViewGroupInput!"
                    ]
                }
            ],
            "createViewSort": [
                759,
                {
                    "input": [
                        243,
                        "CreateViewSortInput!"
                    ]
                }
            ],
            "createWebhook": [
                762,
                {
                    "input": [
                        244,
                        "CreateWebhookInput!"
                    ]
                }
            ],
            "deactivateSkill": [
                580,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "deleteAgentChatChannel": [
                1,
                {
                    "channelId": [
                        619,
                        "UUID!"
                    ],
                    "destinationChannelId": [
                        619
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
                        53
                    ]
                }
            ],
            "deleteAppMessageChannel": [
                412,
                {
                    "id": [
                        619,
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
                        249,
                        "DeleteApprovedAccessDomainInput!"
                    ]
                }
            ],
            "deleteCommandMenuItem": [
                188,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "deleteConnectedAccount": [
                194,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "deleteCurrentWorkspace": [
                770
            ],
            "deleteEmailGroupChannel": [
                412,
                {
                    "id": [
                        619,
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
                329,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "deleteManyNavigationMenuItems": [
                441,
                {
                    "ids": [
                        619,
                        "[UUID!]!"
                    ]
                }
            ],
            "deleteMcpServer": [
                407,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "deleteMessageSuppression": [
                1,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "deleteNavigationMenuItem": [
                441,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "deleteOneAgent": [
                7,
                {
                    "input": [
                        22,
                        "AgentIdInput!"
                    ]
                }
            ],
            "deleteOneField": [
                309,
                {
                    "input": [
                        250,
                        "DeleteOneFieldInput!"
                    ]
                }
            ],
            "deleteOneIndex": [
                368,
                {
                    "input": [
                        251,
                        "DeleteOneIndexInput!"
                    ]
                }
            ],
            "deleteOneLogicFunction": [
                392,
                {
                    "input": [
                        396,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "deleteOneObject": [
                444,
                {
                    "input": [
                        252,
                        "DeleteOneObjectInput!"
                    ]
                }
            ],
            "deleteOneRole": [
                4,
                {
                    "roleId": [
                        619,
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
                        619,
                        "UUID!"
                    ]
                }
            ],
            "deleteRelatedRecordPath": [
                517,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "deleteSSOIdentityProvider": [
                253,
                {
                    "input": [
                        254,
                        "DeleteSsoInput!"
                    ]
                }
            ],
            "deleteSkill": [
                580,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "deleteTwoFactorAuthenticationMethod": [
                255,
                {
                    "twoFactorAuthenticationMethodId": [
                        619,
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
                        619,
                        "UUID!"
                    ]
                }
            ],
            "deleteUser": [
                726
            ],
            "deleteUserFromWorkspace": [
                730,
                {
                    "workspaceMemberIdToDelete": [
                        4,
                        "String!"
                    ]
                }
            ],
            "deleteValidationRule": [
                733,
                {
                    "id": [
                        619,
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
                741,
                {
                    "input": [
                        257,
                        "DeleteViewFieldInput!"
                    ]
                }
            ],
            "deleteViewFieldGroup": [
                742,
                {
                    "input": [
                        256,
                        "DeleteViewFieldGroupInput!"
                    ]
                }
            ],
            "deleteViewFilter": [
                751,
                {
                    "input": [
                        258,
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
                755,
                {
                    "input": [
                        259,
                        "DeleteViewGroupInput!"
                    ]
                }
            ],
            "deleteViewSort": [
                1,
                {
                    "input": [
                        260,
                        "DeleteViewSortInput!"
                    ]
                }
            ],
            "deleteWebhook": [
                762,
                {
                    "id": [
                        619,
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
                741,
                {
                    "input": [
                        263,
                        "DestroyViewFieldInput!"
                    ]
                }
            ],
            "destroyViewFieldGroup": [
                742,
                {
                    "input": [
                        262,
                        "DestroyViewFieldGroupInput!"
                    ]
                }
            ],
            "destroyViewFilter": [
                751,
                {
                    "input": [
                        264,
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
                755,
                {
                    "input": [
                        265,
                        "DestroyViewGroupInput!"
                    ]
                }
            ],
            "destroyViewSort": [
                1,
                {
                    "input": [
                        266,
                        "DestroyViewSortInput!"
                    ]
                }
            ],
            "detachRecordFromInboxThread": [
                1,
                {
                    "input": [
                        366,
                        "InboxThreadRecordInput!"
                    ]
                }
            ],
            "disconnectConnectedAccount": [
                194,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "duplicateDashboard": [
                270,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "duplicateMessageList": [
                271,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "editSSOIdentityProvider": [
                272,
                {
                    "input": [
                        273,
                        "EditSsoInput!"
                    ]
                }
            ],
            "emailPasswordResetLink": [
                276,
                {
                    "captchaToken": [
                        4
                    ],
                    "email": [
                        4,
                        "String!"
                    ],
                    "workspaceId": [
                        619
                    ]
                }
            ],
            "emitAppEvent": [
                283,
                {
                    "input": [
                        282,
                        "EmitAppEventInput!"
                    ]
                }
            ],
            "endSubscriptionTrialPeriod": [
                135
            ],
            "enqueueJob": [
                287,
                {
                    "input": [
                        285,
                        "EnqueueJobInput!"
                    ]
                }
            ],
            "enqueueJobs": [
                290,
                {
                    "input": [
                        288,
                        "EnqueueJobsInput!"
                    ]
                }
            ],
            "enrichWorkspaceCompany": [
                774
            ],
            "executeOneLogicFunction": [
                394,
                {
                    "input": [
                        305,
                        "ExecuteOneLogicFunctionInput!"
                    ]
                }
            ],
            "generate": [
                334,
                {
                    "input": [
                        333,
                        "GenerateInput!"
                    ]
                }
            ],
            "generateApiKeyToken": [
                50,
                {
                    "apiKeyId": [
                        619,
                        "UUID!"
                    ],
                    "expiresAt": [
                        4,
                        "String!"
                    ]
                }
            ],
            "generateFrontComponentApplicationTokenPair": [
                107,
                {
                    "applicationId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "generatePlaygroundToken": [
                114
            ],
            "generateTransientToken": [
                600
            ],
            "generateTwoFactorAuthenticationBackupCodes": [
                614,
                {
                    "otp": [
                        4
                    ]
                }
            ],
            "generateTwoFactorAuthenticationRecoveryCode": [
                616,
                {
                    "otp": [
                        4
                    ],
                    "userId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "getAuthTokensFromLoginToken": [
                116,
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
                116,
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
                116,
                {
                    "ssoExchangeToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getAuthTokensFromTwoFactorAuthenticationRecoveryCode": [
                617,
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
                336,
                {
                    "input": [
                        337,
                        "GetAuthorizationUrlForSSOInput!"
                    ]
                }
            ],
            "getLoginTokenFromCredentials": [
                399,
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
                461
            ],
            "grantApplicationCapabilities": [
                69,
                {
                    "input": [
                        346,
                        "GrantApplicationCapabilitiesInput!"
                    ]
                }
            ],
            "impersonate": [
                356,
                {
                    "userId": [
                        619,
                        "UUID!"
                    ],
                    "workspaceId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "ingestAppMessages": [
                374,
                {
                    "input": [
                        373,
                        "IngestAppMessagesInput!"
                    ]
                }
            ],
            "initiateOTPProvisioning": [
                376,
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
                376
            ],
            "installApplication": [
                58,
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
                        619,
                        "UUID!"
                    ]
                }
            ],
            "markAppChannelThreadAsRead": [
                1,
                {
                    "input": [
                        400,
                        "MarkAppChannelThreadAsReadInput!"
                    ]
                }
            ],
            "moveAgentChatThreadToChannel": [
                1,
                {
                    "channelId": [
                        619
                    ],
                    "threadId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "openDirectMessage": [
                619,
                {
                    "workspaceMemberId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "prepareGettingStartedWorkflow": [
                342,
                {
                    "stepActionKey": [
                        339,
                        "GettingStartedStepActionKey!"
                    ]
                }
            ],
            "purchaseCreditOneTimeTopUp": [
                132,
                {
                    "creditAmount": [
                        2,
                        "Int!"
                    ],
                    "idempotencyKey": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "refreshEnterpriseValidityToken": [
                1
            ],
            "releaseEnterpriseServerBinding": [
                292
            ],
            "removeAgentChatMessageReaction": [
                25,
                {
                    "emoji": [
                        4,
                        "String!"
                    ],
                    "messageId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "removeMetadataShare": [
                430,
                {
                    "metadata": [
                        576,
                        "ShareableMetadataInput!"
                    ],
                    "sharedWithRoleId": [
                        619
                    ],
                    "sharedWithUserWorkspaceId": [
                        619
                    ]
                }
            ],
            "removeQueryFromEventStream": [
                1,
                {
                    "input": [
                        520,
                        "RemoveQueryFromEventStreamInput!"
                    ]
                }
            ],
            "removeRecordShare": [
                512,
                {
                    "principal": [
                        509,
                        "RecordSharePrincipalInput!"
                    ],
                    "target": [
                        516,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "removeRoleFromAgent": [
                1,
                {
                    "agentId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "renewApplicationToken": [
                107,
                {
                    "applicationRefreshToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "renewToken": [
                116,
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
                        619,
                        "UUID!"
                    ]
                }
            ],
            "reportAppConnectionAuthFailure": [
                1,
                {
                    "input": [
                        521,
                        "ReportAppConnectionAuthFailureInput!"
                    ]
                }
            ],
            "resendEmailVerificationToken": [
                522,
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
                562,
                {
                    "appTokenId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetAiChatAssistantProfile": [
                34
            ],
            "resetCommandMenuItem": [
                188,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "resetNavigationMenuHomeToDefault": [
                441
            ],
            "resetPageLayoutTabToDefault": [
                472,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetPageLayoutToDefault": [
                466,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetPageLayoutWidgetToDefault": [
                475,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetTimelineActivityType": [
                595,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "retryChatMessage": [
                554,
                {
                    "modelId": [
                        4
                    ],
                    "threadId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "revokeAllOtherUserSessions": [
                2
            ],
            "revokeApiKey": [
                48,
                {
                    "input": [
                        523,
                        "RevokeApiKeyInput!"
                    ]
                }
            ],
            "revokeApplicationAuthorization": [
                1,
                {
                    "applicationAuthorizationId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "revokeTwoFactorAuthenticationRecoveryCode": [
                1,
                {
                    "userId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "revokeUserSession": [
                1,
                {
                    "userSessionId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "revokeWorkspaceApplicationAuthorization": [
                1,
                {
                    "applicationAuthorizationId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "rotateApplicationRegistrationClientSecret": [
                528,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "runAgent": [
                542,
                {
                    "input": [
                        538,
                        "RunAgentInput!"
                    ]
                }
            ],
            "runApplicationHealthCheck": [
                87,
                {
                    "applicationId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "runMyApplicationHealthCheck": [
                87,
                {
                    "applicationId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "runSettingsFormAi": [
                570,
                {
                    "input": [
                        544,
                        "RunSettingsFormAiInput!"
                    ]
                }
            ],
            "saveImapSmtpCaldavAccount": [
                353,
                {
                    "connectionParameters": [
                        274,
                        "EmailAccountConnectionParameters!"
                    ],
                    "handle": [
                        4,
                        "String!"
                    ],
                    "id": [
                        619
                    ]
                }
            ],
            "sendAppChannelMessage": [
                553,
                {
                    "input": [
                        552,
                        "SendAppChannelMessageInput!"
                    ]
                }
            ],
            "sendChatMessage": [
                554,
                {
                    "browsingContext": [
                        379
                    ],
                    "channelId": [
                        619
                    ],
                    "fileAttachments": [
                        321,
                        "[FileAttachmentInput!]"
                    ],
                    "isAssistantMentioned": [
                        1
                    ],
                    "isAssistantParticipant": [
                        1
                    ],
                    "mentionedWorkspaceMemberIds": [
                        619,
                        "[UUID!]"
                    ],
                    "messageId": [
                        619,
                        "UUID!"
                    ],
                    "modelId": [
                        4
                    ],
                    "quotedMessageId": [
                        619
                    ],
                    "recipientWorkspaceMemberIds": [
                        619,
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
                        619,
                        "UUID!"
                    ]
                }
            ],
            "sendEmail": [
                557,
                {
                    "input": [
                        556,
                        "SendEmailInput!"
                    ]
                }
            ],
            "sendInboxMessage": [
                561,
                {
                    "input": [
                        560,
                        "SendInboxMessageInput!"
                    ]
                }
            ],
            "sendInvitations": [
                562,
                {
                    "emails": [
                        4,
                        "[String!]!"
                    ],
                    "roleId": [
                        619
                    ]
                }
            ],
            "sendMessageCampaign": [
                564,
                {
                    "input": [
                        563,
                        "SendMessageCampaignInput!"
                    ]
                }
            ],
            "sendMessageCampaignTest": [
                559,
                {
                    "input": [
                        565,
                        "SendMessageCampaignTestInput!"
                    ]
                }
            ],
            "setAppKeyValue": [
                52,
                {
                    "input": [
                        567,
                        "SetAppKeyValueInput!"
                    ]
                }
            ],
            "setApplicationPrimaryPublicDomain": [
                496,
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
                139,
                {
                    "partnerCode": [
                        4,
                        "String!"
                    ]
                }
            ],
            "setEnterpriseKey": [
                292,
                {
                    "enterpriseKey": [
                        4,
                        "String!"
                    ]
                }
            ],
            "setInboxAttentionPreferences": [
                730,
                {
                    "input": [
                        568,
                        "SetInboxAttentionPreferencesInput!"
                    ]
                }
            ],
            "setMetadataShare": [
                430,
                {
                    "metadata": [
                        576,
                        "ShareableMetadataInput!"
                    ],
                    "sharedWithRoleId": [
                        619
                    ],
                    "sharedWithUserWorkspaceId": [
                        619
                    ]
                }
            ],
            "setRecordPrivate": [
                512,
                {
                    "isPrivate": [
                        1,
                        "Boolean!"
                    ],
                    "target": [
                        516,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "setRecordShare": [
                512,
                {
                    "accessLevel": [
                        508,
                        "RecordShareAccessLevel!"
                    ],
                    "principal": [
                        509,
                        "RecordSharePrincipalInput!"
                    ],
                    "target": [
                        516,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "setResourceCreditSubscriptionPrice": [
                155,
                {
                    "priceId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "signIn": [
                121,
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
                121,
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
                578,
                {
                    "input": [
                        579
                    ]
                }
            ],
            "signUpInWorkspace": [
                578,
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
                        619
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
                462,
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
                        248,
                        "DateTime!"
                    ],
                    "threadId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "startAppChannelConversation": [
                553,
                {
                    "input": [
                        582,
                        "StartAppChannelConversationInput!"
                    ]
                }
            ],
            "startChannelSync": [
                173,
                {
                    "connectedAccountId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "startWorkspaceSetupChat": [
                583,
                {
                    "companyContext": [
                        379
                    ],
                    "personContext": [
                        379
                    ]
                }
            ],
            "stopAgentChatStream": [
                1,
                {
                    "threadId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "stopGenerate": [
                1,
                {
                    "input": [
                        584,
                        "StopGenerateInput!"
                    ]
                }
            ],
            "stopImpersonation": [
                585
            ],
            "switchBillingPlan": [
                155,
                {
                    "plan": [
                        142
                    ]
                }
            ],
            "switchSubscriptionInterval": [
                155
            ],
            "syncAppMessageFolders": [
                419,
                {
                    "input": [
                        592,
                        "SyncAppMessageFoldersInput!"
                    ]
                }
            ],
            "syncApplication": [
                785,
                {
                    "dryRun": [
                        1
                    ],
                    "inferDeletionFromMissingEntities": [
                        1
                    ],
                    "manifest": [
                        379,
                        "JSON!"
                    ]
                }
            ],
            "syncMarketplaceCatalog": [
                1
            ],
            "syncMcpServerTools": [
                407,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "trackAnalytics": [
                45,
                {
                    "event": [
                        4
                    ],
                    "name": [
                        4
                    ],
                    "properties": [
                        379
                    ],
                    "type": [
                        46,
                        "AnalyticsType!"
                    ]
                }
            ],
            "transferApplicationRegistrationOwnership": [
                102,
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
                602,
                {
                    "input": [
                        601,
                        "TriggerAddPeopleToMessageListJobInput!"
                    ]
                }
            ],
            "triggerInstallApplication": [
                606,
                {
                    "input": [
                        603,
                        "TriggerInstallApplicationInput!"
                    ]
                }
            ],
            "triggerInstallApplicationJob": [
                605,
                {
                    "input": [
                        604,
                        "TriggerInstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUninstallApplication": [
                610,
                {
                    "input": [
                        607,
                        "TriggerUninstallApplicationInput!"
                    ]
                }
            ],
            "triggerUninstallApplicationJob": [
                609,
                {
                    "input": [
                        608,
                        "TriggerUninstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUpgradeApplication": [
                612,
                {
                    "input": [
                        611,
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
                        619,
                        "UUID!"
                    ],
                    "input": [
                        624,
                        "UpdateAgentChatChannelInput!"
                    ]
                }
            ],
            "updateAgentChatThreadChannelInboxState": [
                1,
                {
                    "action": [
                        17,
                        "AgentChatInboxAction!"
                    ],
                    "snoozedUntil": [
                        248
                    ],
                    "threadIds": [
                        619,
                        "[UUID!]!"
                    ]
                }
            ],
            "updateAgentChatThreadInboxState": [
                20,
                {
                    "action": [
                        17,
                        "AgentChatInboxAction!"
                    ],
                    "snoozedUntil": [
                        248
                    ],
                    "threadIds": [
                        619,
                        "[UUID!]!"
                    ]
                }
            ],
            "updateApiKey": [
                48,
                {
                    "input": [
                        626,
                        "UpdateApiKeyInput!"
                    ]
                }
            ],
            "updateAppMessageChannel": [
                412,
                {
                    "input": [
                        627,
                        "UpdateAppMessageChannelInput!"
                    ]
                }
            ],
            "updateApplication": [
                58,
                {
                    "id": [
                        619,
                        "UUID!"
                    ],
                    "input": [
                        628,
                        "UpdateApplicationInput!"
                    ]
                }
            ],
            "updateApplicationRegistration": [
                102,
                {
                    "input": [
                        630,
                        "UpdateApplicationRegistrationInput!"
                    ]
                }
            ],
            "updateApplicationRegistrationBilling": [
                102,
                {
                    "input": [
                        629,
                        "UpdateApplicationRegistrationBillingInput!"
                    ]
                }
            ],
            "updateApplicationRegistrationVariable": [
                106,
                {
                    "input": [
                        632,
                        "UpdateApplicationRegistrationVariableInput!"
                    ]
                }
            ],
            "updateCalendarChannel": [
                157,
                {
                    "input": [
                        634,
                        "UpdateCalendarChannelInput!"
                    ]
                }
            ],
            "updateCommandMenuItem": [
                188,
                {
                    "input": [
                        636,
                        "UpdateCommandMenuItemInput!"
                    ]
                }
            ],
            "updateEmailGroupChannel": [
                412,
                {
                    "input": [
                        637,
                        "UpdateEmailGroupChannelInput!"
                    ]
                }
            ],
            "updateFrontComponent": [
                329,
                {
                    "input": [
                        639,
                        "UpdateFrontComponentInput!"
                    ]
                }
            ],
            "updateGettingStarted": [
                338,
                {
                    "input": [
                        641,
                        "UpdateGettingStartedInput!"
                    ]
                }
            ],
            "updateInboxNotificationSettings": [
                730,
                {
                    "input": [
                        642,
                        "UpdateInboxNotificationSettingsInput!"
                    ]
                }
            ],
            "updateLabPublicFeatureFlag": [
                307,
                {
                    "input": [
                        643,
                        "UpdateLabPublicFeatureFlagInput!"
                    ]
                }
            ],
            "updateManyNavigationMenuItems": [
                441,
                {
                    "inputs": [
                        656,
                        "[UpdateOneNavigationMenuItemInput!]!"
                    ]
                }
            ],
            "updateManyObjects": [
                444,
                {
                    "inputs": [
                        657,
                        "[UpdateOneObjectInput!]!"
                    ]
                }
            ],
            "updateManyViewGroups": [
                755,
                {
                    "inputs": [
                        683,
                        "[UpdateViewGroupInput!]!"
                    ]
                }
            ],
            "updateMcpServer": [
                407,
                {
                    "input": [
                        646,
                        "UpdateMcpServerInput!"
                    ]
                }
            ],
            "updateMessageChannel": [
                412,
                {
                    "input": [
                        648,
                        "UpdateMessageChannelInput!"
                    ]
                }
            ],
            "updateMessageFolder": [
                419,
                {
                    "input": [
                        650,
                        "UpdateMessageFolderInput!"
                    ]
                }
            ],
            "updateMessageFolders": [
                419,
                {
                    "input": [
                        652,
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
                441,
                {
                    "input": [
                        656,
                        "UpdateOneNavigationMenuItemInput!"
                    ]
                }
            ],
            "updateOneAgent": [
                7,
                {
                    "input": [
                        625,
                        "UpdateAgentInput!"
                    ]
                }
            ],
            "updateOneApplicationVariable": [
                1,
                {
                    "applicationId": [
                        619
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
                309,
                {
                    "input": [
                        655,
                        "UpdateOneFieldMetadataInput!"
                    ]
                }
            ],
            "updateOneLogicFunction": [
                1,
                {
                    "input": [
                        644,
                        "UpdateLogicFunctionFromSourceInput!"
                    ]
                }
            ],
            "updateOneObject": [
                444,
                {
                    "input": [
                        657,
                        "UpdateOneObjectInput!"
                    ]
                }
            ],
            "updateOneRole": [
                525,
                {
                    "updateRoleInput": [
                        667,
                        "UpdateRoleInput!"
                    ]
                }
            ],
            "updatePageLayout": [
                466,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        660,
                        "UpdatePageLayoutInput!"
                    ]
                }
            ],
            "updatePageLayoutTab": [
                472,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        661,
                        "UpdatePageLayoutTabInput!"
                    ]
                }
            ],
            "updatePageLayoutWidget": [
                475,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        663,
                        "UpdatePageLayoutWidgetInput!"
                    ]
                }
            ],
            "updatePageLayoutWithTabsAndWidgets": [
                466,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        665,
                        "UpdatePageLayoutWithTabsInput!"
                    ]
                }
            ],
            "updatePasswordViaResetToken": [
                377,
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
                517,
                {
                    "input": [
                        666,
                        "UpdateRelatedRecordPathInput!"
                    ]
                }
            ],
            "updateSkill": [
                580,
                {
                    "input": [
                        669,
                        "UpdateSkillInput!"
                    ]
                }
            ],
            "updateTabPresence": [
                1,
                {
                    "input": [
                        670,
                        "UpdateTabPresenceInput!"
                    ]
                }
            ],
            "updateTimelineActivityType": [
                595,
                {
                    "input": [
                        671,
                        "UpdateTimelineActivityTypeInput!"
                    ]
                }
            ],
            "updateUnsubscribeTopic": [
                622,
                {
                    "input": [
                        672,
                        "UpdateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "updateUsageLimit": [
                713,
                {
                    "input": [
                        673,
                        "UpdateUsageLimitInput!"
                    ]
                }
            ],
            "updateUserCreditsFallback": [
                134,
                {
                    "userCreditsFallback": [
                        728,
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
                    "otp": [
                        4
                    ],
                    "verifyEmailRedirectPath": [
                        4
                    ]
                }
            ],
            "updateValidationRule": [
                733,
                {
                    "input": [
                        674,
                        "UpdateValidationRuleInput!"
                    ]
                }
            ],
            "updateView": [
                738,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        685,
                        "UpdateViewInput!"
                    ]
                }
            ],
            "updateViewField": [
                741,
                {
                    "input": [
                        678,
                        "UpdateViewFieldInput!"
                    ]
                }
            ],
            "updateViewFieldGroup": [
                742,
                {
                    "input": [
                        676,
                        "UpdateViewFieldGroupInput!"
                    ]
                }
            ],
            "updateViewFilter": [
                751,
                {
                    "input": [
                        681,
                        "UpdateViewFilterInput!"
                    ]
                }
            ],
            "updateViewFilterGroup": [
                752,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        680,
                        "UpdateViewFilterGroupInput!"
                    ]
                }
            ],
            "updateViewGroup": [
                755,
                {
                    "input": [
                        683,
                        "UpdateViewGroupInput!"
                    ]
                }
            ],
            "updateViewSort": [
                759,
                {
                    "input": [
                        686,
                        "UpdateViewSortInput!"
                    ]
                }
            ],
            "updateWebhook": [
                762,
                {
                    "input": [
                        688,
                        "UpdateWebhookInput!"
                    ]
                }
            ],
            "updateWorkspace": [
                770,
                {
                    "data": [
                        692,
                        "UpdateWorkspaceInput!"
                    ]
                }
            ],
            "updateWorkspaceAllowedEmbeddingOrigins": [
                770,
                {
                    "data": [
                        690,
                        "UpdateWorkspaceAllowedEmbeddingOriginsInput!"
                    ]
                }
            ],
            "updateWorkspaceIframeMediaPermissions": [
                770,
                {
                    "data": [
                        691,
                        "UpdateWorkspaceIframeMediaPermissionsInput!"
                    ]
                }
            ],
            "updateWorkspaceMemberRole": [
                780,
                {
                    "roleId": [
                        619,
                        "UUID!"
                    ],
                    "workspaceMemberId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "updateWorkspaceMemberSettings": [
                1,
                {
                    "input": [
                        693,
                        "UpdateWorkspaceMemberSettingsInput!"
                    ]
                }
            ],
            "uploadAppTarball": [
                102,
                {
                    "file": [
                        694,
                        "Upload!"
                    ],
                    "universalIdentifier": [
                        4
                    ]
                }
            ],
            "uploadApplicationFile": [
                320,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "file": [
                        694,
                        "Upload!"
                    ],
                    "fileFolder": [
                        322,
                        "FileFolder!"
                    ],
                    "filePath": [
                        4,
                        "String!"
                    ]
                }
            ],
            "uploadFilesFieldFileByUniversalIdentifier": [
                324,
                {
                    "fieldMetadataUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "file": [
                        694,
                        "Upload!"
                    ]
                }
            ],
            "uploadNewWorkspaceLogo": [
                324,
                {
                    "file": [
                        694,
                        "Upload!"
                    ],
                    "workspaceId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "uploadWorkspaceLogo": [
                324,
                {
                    "file": [
                        694,
                        "Upload!"
                    ]
                }
            ],
            "uploadWorkspaceMemberProfilePicture": [
                324,
                {
                    "file": [
                        694,
                        "Upload!"
                    ]
                }
            ],
            "upsertFieldPermissions": [
                316,
                {
                    "upsertFieldPermissionsInput": [
                        695,
                        "UpsertFieldPermissionsInput!"
                    ]
                }
            ],
            "upsertFieldsWidget": [
                738,
                {
                    "input": [
                        698,
                        "UpsertFieldsWidgetInput!"
                    ]
                }
            ],
            "upsertObjectPermissions": [
                452,
                {
                    "upsertObjectPermissionsInput": [
                        699,
                        "UpsertObjectPermissionsInput!"
                    ]
                }
            ],
            "upsertPermissionFlags": [
                526,
                {
                    "upsertPermissionFlagsInput": [
                        700,
                        "UpsertPermissionFlagsInput!"
                    ]
                }
            ],
            "upsertRowLevelPermissionRules": [
                702,
                {
                    "input": [
                        701,
                        "UpsertRowLevelPermissionRulesInput!"
                    ]
                }
            ],
            "upsertViewWidget": [
                738,
                {
                    "input": [
                        703,
                        "UpsertViewWidgetInput!"
                    ]
                }
            ],
            "upsertWebPushSubscription": [
                1,
                {
                    "input": [
                        709,
                        "UpsertWebPushSubscriptionInput!"
                    ]
                }
            ],
            "validateApprovedAccessDomain": [
                110,
                {
                    "input": [
                        731,
                        "ValidateApprovedAccessDomainInput!"
                    ]
                }
            ],
            "verifyEmailAndGetLoginToken": [
                735,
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
                121,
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
                278,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "verifyTwoFactorAuthenticationMethodForAuthenticatedUser": [
                736,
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
                619
            ],
            "agentId": [
                619
            ],
            "applicationId": [
                619
            ],
            "builtInSectionKey": [
                4
            ],
            "color": [
                4
            ],
            "conditionalAvailability": [
                379
            ],
            "createdAt": [
                248
            ],
            "folderId": [
                619
            ],
            "icon": [
                4
            ],
            "id": [
                619
            ],
            "inboxChannelId": [
                619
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
                619
            ],
            "parentId": [
                619
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                619
            ],
            "targetRecordId": [
                619
            ],
            "targetRecordIdentifier": [
                505
            ],
            "type": [
                442
            ],
            "universalIdentifier": [
                619
            ],
            "updatedAt": [
                248
            ],
            "userWorkspaceId": [
                619
            ],
            "viewId": [
                619
            ],
            "visibleItemLimit": [
                2
            ],
            "workflowId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "NavigationMenuItemType": {},
        "NotesConfiguration": {
            "configurationType": [
                764
            ],
            "__typename": [
                4
            ]
        },
        "Object": {
            "applicationId": [
                619
            ],
            "color": [
                4
            ],
            "createdAt": [
                248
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
                447,
                {
                    "filter": [
                        314,
                        "FieldFilter!"
                    ],
                    "paging": [
                        246,
                        "CursorPaging!"
                    ]
                }
            ],
            "fieldsList": [
                309
            ],
            "icon": [
                4
            ],
            "id": [
                619
            ],
            "imageIdentifierFieldMetadataId": [
                619
            ],
            "indexMetadataList": [
                368
            ],
            "indexMetadatas": [
                449,
                {
                    "filter": [
                        371,
                        "IndexFilter!"
                    ],
                    "paging": [
                        246,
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
                619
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
                451
            ],
            "searchFieldMetadataList": [
                549
            ],
            "shortcut": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "ObjectConnection": {
            "edges": [
                446
            ],
            "pageInfo": [
                465
            ],
            "__typename": [
                4
            ]
        },
        "ObjectEdge": {
            "cursor": [
                198
            ],
            "node": [
                444
            ],
            "__typename": [
                4
            ]
        },
        "ObjectFieldsConnection": {
            "edges": [
                313
            ],
            "pageInfo": [
                465
            ],
            "__typename": [
                4
            ]
        },
        "ObjectFilter": {
            "and": [
                448
            ],
            "id": [
                620
            ],
            "isActive": [
                156
            ],
            "isRemote": [
                156
            ],
            "isSearchable": [
                156
            ],
            "isSystem": [
                156
            ],
            "isUICreatable": [
                156
            ],
            "isUIEditable": [
                156
            ],
            "isUIReadOnly": [
                156
            ],
            "or": [
                448
            ],
            "universalIdentifier": [
                620
            ],
            "__typename": [
                4
            ]
        },
        "ObjectIndexMetadatasConnection": {
            "edges": [
                369
            ],
            "pageInfo": [
                465
            ],
            "__typename": [
                4
            ]
        },
        "ObjectMetadataCommandMenuItemPayload": {
            "objectMetadataItemId": [
                619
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
                619
            ],
            "restrictedFields": [
                379
            ],
            "rowLevelPermissionPredicateGroups": [
                530
            ],
            "rowLevelPermissionPredicates": [
                529
            ],
            "uneditableFields": [
                619
            ],
            "unreadableFields": [
                619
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
                619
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
                247
            ],
            "objectNameSingular": [
                4
            ],
            "properties": [
                456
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
                379
            ],
            "before": [
                379
            ],
            "diff": [
                379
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
                455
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
                619
            ],
            "restrictedFields": [
                379
            ],
            "rowLevelRecordsPermissions": [
                537
            ],
            "uneditableFields": [
                619
            ],
            "unreadableFields": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "OnboardingStatus": {},
        "OnboardingStepNavigation": {
            "onboardingStatus": [
                460
            ],
            "previousOnboardingStatus": [
                460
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
        "PageFilterValueInput": {
            "operand": [
                754
            ],
            "pageLayoutFilterId": [
                619
            ],
            "value": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "PageInfo": {
            "endCursor": [
                198
            ],
            "hasNextPage": [
                1
            ],
            "hasPreviousPage": [
                1
            ],
            "startCursor": [
                198
            ],
            "__typename": [
                4
            ]
        },
        "PageLayout": {
            "applicationId": [
                619
            ],
            "createdAt": [
                248
            ],
            "defaultTabToFocusOnMobileAndSidePanelId": [
                619
            ],
            "deletedAt": [
                248
            ],
            "filters": [
                467
            ],
            "id": [
                619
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
                619
            ],
            "tabs": [
                472
            ],
            "type": [
                474
            ],
            "universalIdentifier": [
                619
            ],
            "updatedAt": [
                248
            ],
            "width": [
                481
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutFilter": {
            "bindings": [
                468
            ],
            "defaultValue": [
                469
            ],
            "fieldMetadataId": [
                619
            ],
            "icon": [
                4
            ],
            "id": [
                619
            ],
            "label": [
                4
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                619
            ],
            "type": [
                471
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutFilterBinding": {
            "fieldMetadataId": [
                619
            ],
            "id": [
                619
            ],
            "pageLayoutWidgetId": [
                619
            ],
            "relationTargetFieldMetadataId": [
                619
            ],
            "subFieldName": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutFilterDefaultValue": {
            "operand": [
                754
            ],
            "value": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutFilterDefaultValueInput": {
            "operand": [
                754
            ],
            "value": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutFilterType": {},
        "PageLayoutTab": {
            "applicationId": [
                619
            ],
            "conditionalAvailability": [
                379
            ],
            "createdAt": [
                248
            ],
            "deletedAt": [
                248
            ],
            "icon": [
                4
            ],
            "id": [
                619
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
                473
            ],
            "pageLayoutId": [
                619
            ],
            "position": [
                9
            ],
            "title": [
                4
            ],
            "universalIdentifier": [
                619
            ],
            "updatedAt": [
                248
            ],
            "widgets": [
                475
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutTabLayoutMode": {},
        "PageLayoutType": {},
        "PageLayoutWidget": {
            "applicationGrantedIframeMediaPermissions": [
                351
            ],
            "applicationId": [
                619
            ],
            "applicationName": [
                4
            ],
            "conditionalAvailability": [
                379
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalDisplay": [
                379
            ],
            "configuration": [
                763
            ],
            "createdAt": [
                248
            ],
            "deletedAt": [
                248
            ],
            "gridPosition": [
                348
            ],
            "id": [
                619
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
                619
            ],
            "pageLayoutTabId": [
                619
            ],
            "position": [
                478
            ],
            "title": [
                4
            ],
            "type": [
                765
            ],
            "universalIdentifier": [
                619
            ],
            "updatedAt": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutWidgetCanvasPosition": {
            "layoutMode": [
                473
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
                473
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
                476
            ],
            "on_PageLayoutWidgetGridPosition": [
                477
            ],
            "on_PageLayoutWidgetVerticalListPosition": [
                480
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutWidgetVerticalListHeightBehavior": {},
        "PageLayoutWidgetVerticalListPosition": {
            "heightBehavior": [
                479
            ],
            "index": [
                2
            ],
            "layoutMode": [
                473
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutWidth": {},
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
                619
            ],
            "createdAt": [
                248
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                619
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
                619
            ],
            "updatedAt": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "PermissionFlagType": {},
        "PieChartConfiguration": {
            "aggregateFieldMetadataId": [
                619
            ],
            "aggregateOperation": [
                32
            ],
            "color": [
                4
            ],
            "configurationType": [
                764
            ],
            "dateGranularity": [
                458
            ],
            "description": [
                4
            ],
            "displayCategoryLabel": [
                1
            ],
            "displayDataLabel": [
                1
            ],
            "displayLegend": [
                1
            ],
            "filter": [
                379
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "groupByFieldMetadataId": [
                619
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
                175
            ],
            "orderBy": [
                347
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
            "centerMetricRawValue": [
                4
            ],
            "data": [
                488
            ],
            "formattedToRawLookup": [
                379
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
                379
            ],
            "objectMetadataId": [
                619
            ],
            "pageFilterValues": [
                464
            ],
            "widgetId": [
                619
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
                391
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
                248
            ],
            "__typename": [
                4
            ]
        },
        "PreviewMessageCampaignSendOutputDTO": {
            "audience": [
                168
            ],
            "blockers": [
                411
            ],
            "__typename": [
                4
            ]
        },
        "PublicApplicationRegistration": {
            "id": [
                619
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
                194
            ],
            "connectedAccountId": [
                619
            ],
            "handle": [
                4
            ],
            "id": [
                619
            ],
            "visibility": [
                161
            ],
            "__typename": [
                4
            ]
        },
        "PublicConnectionParametersOutput": {
            "connectionSecurity": [
                275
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
                619
            ],
            "createdAt": [
                248
            ],
            "domain": [
                4
            ],
            "id": [
                619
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
                308
            ],
            "metadata": [
                498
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
                495
            ],
            "IMAP": [
                495
            ],
            "SMTP": [
                495
            ],
            "__typename": [
                4
            ]
        },
        "PublicWorkspaceData": {
            "accentColor": [
                4
            ],
            "authBypassProviders": [
                112
            ],
            "authProviders": [
                113
            ],
            "displayName": [
                4
            ],
            "id": [
                619
            ],
            "logo": [
                4
            ],
            "uiScale": [
                4
            ],
            "workspaceUrls": [
                789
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
                619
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
                        619,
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
            "agentRunInsights": [
                28,
                {
                    "agentId": [
                        619,
                        "UUID!"
                    ],
                    "timeZone": [
                        4,
                        "String!"
                    ]
                }
            ],
            "agentRunSummaries": [
                29
            ],
            "agentRuns": [
                27,
                {
                    "agentId": [
                        619,
                        "UUID!"
                    ],
                    "limit": [
                        2,
                        "Int!"
                    ]
                }
            ],
            "aiChatUsage": [
                36
            ],
            "aiChatUserCreditsUsage": [
                37
            ],
            "apiKey": [
                48,
                {
                    "input": [
                        335,
                        "GetApiKeyInput!"
                    ]
                }
            ],
            "apiKeys": [
                48
            ],
            "appConnection": [
                51,
                {
                    "id": [
                        19,
                        "ID!"
                    ]
                }
            ],
            "appConnections": [
                51,
                {
                    "filter": [
                        388
                    ]
                }
            ],
            "appKeyValue": [
                52,
                {
                    "key": [
                        4,
                        "String!"
                    ],
                    "scope": [
                        53
                    ]
                }
            ],
            "appMessageChannels": [
                412,
                {
                    "filter": [
                        389
                    ]
                }
            ],
            "appMessageFolders": [
                419,
                {
                    "filter": [
                        390
                    ]
                }
            ],
            "applicationConnectedAccounts": [
                70,
                {
                    "applicationId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "applicationConnectionProviders": [
                72,
                {
                    "applicationId": [
                        619,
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
                548,
                {
                    "applicationId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "barChartData": [
                124,
                {
                    "input": [
                        125,
                        "BarChartDataInput!"
                    ]
                }
            ],
            "billingApplicationConnectedAccountOwners": [
                131
            ],
            "billingPartnerCode": [
                139
            ],
            "billingPlans": [
                141
            ],
            "billingPortalSession": [
                148,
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
                494
            ],
            "callRecordingIdForCalendarEvent": [
                619,
                {
                    "calendarEventId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "callRecordingIdForCall": [
                619,
                {
                    "callId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "chatMessages": [
                23,
                {
                    "agentUniversalIdentifier": [
                        619
                    ],
                    "threadId": [
                        619
                    ],
                    "threadKey": [
                        4
                    ]
                }
            ],
            "chatStreamCatchupChunks": [
                177,
                {
                    "agentUniversalIdentifier": [
                        619
                    ],
                    "threadId": [
                        619
                    ],
                    "threadKey": [
                        4
                    ]
                }
            ],
            "chatThread": [
                18,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "checkUserExists": [
                180,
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
                779,
                {
                    "inviteHash": [
                        4,
                        "String!"
                    ]
                }
            ],
            "checkWorkspaceSubdomainAvailability": [
                586,
                {
                    "subdomain": [
                        4,
                        "String!"
                    ]
                }
            ],
            "commandMenuItem": [
                188,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "commandMenuItems": [
                188
            ],
            "compileEmailDocumentHtml": [
                191,
                {
                    "body": [
                        4,
                        "String!"
                    ],
                    "shouldPrettify": [
                        1
                    ]
                }
            ],
            "connectionChecks": [
                197,
                {
                    "connectionProviderId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "currentUser": [
                726
            ],
            "currentUserApplicationAuthorizations": [
                59
            ],
            "currentUserSessions": [
                729
            ],
            "currentWorkspace": [
                770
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
                293
            ],
            "eventLogs": [
                300,
                {
                    "input": [
                        299,
                        "EventLogQueryInput!"
                    ]
                }
            ],
            "exportApplication": [
                76,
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
                        619,
                        "UUID!"
                    ]
                }
            ],
            "field": [
                309,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "fields": [
                311,
                {
                    "filter": [
                        314,
                        "FieldFilter!"
                    ],
                    "paging": [
                        246,
                        "CursorPaging!"
                    ]
                }
            ],
            "findApplicationFiles": [
                81,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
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
                493,
                {
                    "clientId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findApplicationRegistrationByUniversalIdentifier": [
                102,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findApplicationRegistrationMonitoring": [
                89,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "periodEnd": [
                        248
                    ],
                    "periodStart": [
                        248
                    ]
                }
            ],
            "findApplicationRegistrationStats": [
                104,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "periodEnd": [
                        248
                    ],
                    "periodStart": [
                        248
                    ]
                }
            ],
            "findApplicationRegistrationVariables": [
                106,
                {
                    "applicationRegistrationId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findClaimableApplicationRegistration": [
                181,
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
                382,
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
                102
            ],
            "findManyApplications": [
                58
            ],
            "findManyEventMetadata": [
                303
            ],
            "findManyLogicFunctions": [
                392
            ],
            "findManyMarketplaceApps": [
                401,
                {
                    "universalIdentifiers": [
                        4,
                        "[String!]"
                    ]
                }
            ],
            "findManyPublicDomains": [
                496
            ],
            "findMarketplaceAppDetail": [
                402,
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
                        22,
                        "AgentIdInput!"
                    ]
                }
            ],
            "findOneApplication": [
                58,
                {
                    "id": [
                        619
                    ],
                    "universalIdentifier": [
                        619
                    ]
                }
            ],
            "findOneApplicationRegistration": [
                102,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findOneLogicFunction": [
                392,
                {
                    "input": [
                        396,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "findUninstallApplicationJobStatus": [
                382,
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
                382,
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
                772
            ],
            "findWorkspaceFromInviteHash": [
                777,
                {
                    "inviteHash": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findWorkspaceInvitations": [
                778
            ],
            "frontComponent": [
                329,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "frontComponents": [
                329
            ],
            "getAddressDetails": [
                489,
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
                42
            ],
            "getApiKeyRoles": [
                525
            ],
            "getApprovedAccessDomains": [
                110
            ],
            "getAutoCompleteAddress": [
                118,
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
                379,
                {
                    "input": [
                        396,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "getConnectedImapSmtpCaldavAccount": [
                196,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "getEmailingDomains": [
                278
            ],
            "getInviteSuggestions": [
                378
            ],
            "getJobs": [
                382,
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
                        396,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "getPageLayout": [
                466,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutTab": [
                472,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutTabs": [
                472,
                {
                    "pageLayoutId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutWidget": [
                475,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutWidgets": [
                475,
                {
                    "pageLayoutTabId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayouts": [
                466,
                {
                    "objectMetadataId": [
                        4
                    ],
                    "pageLayoutType": [
                        474
                    ]
                }
            ],
            "getPermissionFlags": [
                483
            ],
            "getPublicWorkspaceDataByDomain": [
                500,
                {
                    "origin": [
                        4
                    ]
                }
            ],
            "getPublicWorkspaceDataById": [
                501,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "getResourceCreditUsage": [
                147
            ],
            "getRole": [
                525,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "getRoles": [
                525
            ],
            "getSSOIdentityProviders": [
                326
            ],
            "getToolIndex": [
                599
            ],
            "getToolInputSchema": [
                379,
                {
                    "toolName": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getUsageAnalytics": [
                710,
                {
                    "input": [
                        711
                    ]
                }
            ],
            "getView": [
                738,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewField": [
                741,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroup": [
                742,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroups": [
                742,
                {
                    "viewId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFields": [
                741,
                {
                    "viewId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilter": [
                751,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroup": [
                752,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroups": [
                752,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewFilters": [
                751,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewGroup": [
                755,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewGroups": [
                755,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewSort": [
                759,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewSorts": [
                759,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViews": [
                738,
                {
                    "objectMetadataId": [
                        4
                    ],
                    "viewTypes": [
                        761,
                        "[ViewType!]"
                    ]
                }
            ],
            "getWorkspaceCreationDefaults": [
                775
            ],
            "gettingStartedProgress": [
                338
            ],
            "gettingStartedWorkflowPreviews": [
                343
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
            "inboxAttention": [
                357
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
                384,
                {
                    "input": [
                        385,
                        "LineChartDataInput!"
                    ]
                }
            ],
            "listPlans": [
                141
            ],
            "mcpServer": [
                407,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "mcpServers": [
                407
            ],
            "messageSuppressions": [
                424,
                {
                    "input": [
                        327,
                        "FindMessageSuppressionsInput!"
                    ]
                }
            ],
            "metadataSharing": [
                430,
                {
                    "metadata": [
                        576,
                        "ShareableMetadataInput!"
                    ]
                }
            ],
            "metadataTranslations": [
                431,
                {
                    "input": [
                        434,
                        "MetadataTranslationsInput!"
                    ]
                }
            ],
            "minimalMetadata": [
                435
            ],
            "mostlyEmptyFieldMetadataIds": [
                619,
                {
                    "objectMetadataId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "myApplicationPreferences": [
                101
            ],
            "myCalendarChannels": [
                157,
                {
                    "connectedAccountId": [
                        619
                    ]
                }
            ],
            "myConnectedAccounts": [
                194
            ],
            "myMessageChannels": [
                412,
                {
                    "connectedAccountId": [
                        619
                    ]
                }
            ],
            "myMessageFolders": [
                419,
                {
                    "messageChannelId": [
                        619
                    ]
                }
            ],
            "myUserApplicationVariables": [
                781
            ],
            "navigationMenuItem": [
                441,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "navigationMenuItems": [
                441
            ],
            "object": [
                444,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "objectRecordCounts": [
                454
            ],
            "objects": [
                445,
                {
                    "filter": [
                        448,
                        "ObjectFilter!"
                    ],
                    "paging": [
                        246,
                        "CursorPaging!"
                    ]
                }
            ],
            "onlineWorkspaceMemberIds": [
                619
            ],
            "pieChartData": [
                486,
                {
                    "input": [
                        487,
                        "PieChartDataInput!"
                    ]
                }
            ],
            "previewMessageCampaignAudience": [
                168,
                {
                    "input": [
                        490,
                        "PreviewMessageCampaignAudienceInput!"
                    ]
                }
            ],
            "previewMessageCampaignSend": [
                492,
                {
                    "input": [
                        491,
                        "PreviewMessageCampaignSendInput!"
                    ]
                }
            ],
            "publicMarketplaceAppDetail": [
                402,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "publicMarketplaceApps": [
                401
            ],
            "recordPermissions": [
                507,
                {
                    "targets": [
                        516,
                        "[RecordTargetInput!]!"
                    ]
                }
            ],
            "recordSharing": [
                512,
                {
                    "target": [
                        516,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "relatedRecordPaths": [
                517
            ],
            "rolesBypassingChannelVisibility": [
                527
            ],
            "skill": [
                580,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "skills": [
                580
            ],
            "timelineActivityTypes": [
                595
            ],
            "twoFactorAuthenticationBackupCodeStatus": [
                613
            ],
            "twoFactorAuthenticationRecoveryStatus": [
                618,
                {
                    "userId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "unsubscribeTopics": [
                622
            ],
            "usageLimits": [
                713
            ],
            "usageQuotaDefinitions": [
                717
            ],
            "usageQuotaScopeConsumption": [
                719,
                {
                    "input": [
                        720,
                        "UsageQuotaScopeInput!"
                    ]
                }
            ],
            "usageQuotasWithConsumption": [
                721
            ],
            "validatePasswordResetToken": [
                732,
                {
                    "passwordResetToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "validationRules": [
                733,
                {
                    "objectMetadataId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "validationRulesReadingField": [
                733,
                {
                    "fieldMetadataId": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "webhook": [
                762,
                {
                    "id": [
                        619,
                        "UUID!"
                    ]
                }
            ],
            "webhooks": [
                762
            ],
            "workspaceApplicationAuthorizations": [
                59,
                {
                    "applicationId": [
                        619
                    ]
                }
            ],
            "workspaceApplicationConnectedMemberCounts": [
                71
            ],
            "__typename": [
                4
            ]
        },
        "RatioAggregateConfig": {
            "fieldMetadataId": [
                619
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
                619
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
                619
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
                619
            ],
            "permissions": [
                506
            ],
            "recordId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "RecordShareAccessLevel": {},
        "RecordSharePrincipalInput": {
            "roleId": [
                619
            ],
            "workspaceMemberId": [
                619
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
                506
            ],
            "roles": [
                514
            ],
            "shares": [
                513
            ],
            "__typename": [
                4
            ]
        },
        "RecordSharingGrantDTO": {
            "accessLevel": [
                508
            ],
            "id": [
                19
            ],
            "principalId": [
                619
            ],
            "principalRoleId": [
                619
            ],
            "principalType": [
                510
            ],
            "rowCause": [
                511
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
                619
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
                764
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
                619
            ],
            "recordId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "RelatedRecordPath": {
            "firstFieldMetadataId": [
                619
            ],
            "id": [
                619
            ],
            "isActive": [
                1
            ],
            "isInherent": [
                1
            ],
            "objectMetadataId": [
                619
            ],
            "secondFieldMetadataId": [
                619
            ],
            "thirdFieldMetadataId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "Relation": {
            "sourceFieldMetadata": [
                309
            ],
            "sourceObjectMetadata": [
                444
            ],
            "targetFieldMetadata": [
                309
            ],
            "targetObjectMetadata": [
                444
            ],
            "type": [
                519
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
                19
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
                619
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
                49
            ],
            "applicationId": [
                619
            ],
            "areRecordPermissionsEditable": [
                1
            ],
            "canAccessAllAgentChatChannels": [
                1
            ],
            "canAccessAllInboxChannels": [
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
                316
            ],
            "icon": [
                4
            ],
            "id": [
                619
            ],
            "isEditable": [
                1
            ],
            "label": [
                4
            ],
            "objectPermissions": [
                452
            ],
            "permissionFlags": [
                526
            ],
            "rowLevelPermissionFieldPermissions": [
                316
            ],
            "rowLevelPermissionPredicateGroups": [
                530
            ],
            "rowLevelPermissionPredicates": [
                529
            ],
            "rowLevelPermissionRules": [
                533
            ],
            "universalIdentifier": [
                619
            ],
            "workspaceMembers": [
                780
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
                619
            ],
            "roleId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "RolesBypassingChannelVisibility": {
            "calendarEvents": [
                174
            ],
            "messages": [
                174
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
                532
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
                379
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
                531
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
                619
            ],
            "objectMetadataId": [
                619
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
                619
            ],
            "predicateGroups": [
                535
            ],
            "predicates": [
                536
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionRulePredicateGroupInput": {
            "id": [
                619
            ],
            "logicalOperator": [
                531
            ],
            "position": [
                9
            ],
            "predicateGroups": [
                535
            ],
            "predicates": [
                536
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionRulePredicateInput": {
            "fieldMetadataId": [
                619
            ],
            "id": [
                619
            ],
            "operand": [
                532
            ],
            "position": [
                9
            ],
            "relationFieldMetadataId": [
                619
            ],
            "subFieldName": [
                4
            ],
            "value": [
                379
            ],
            "workspaceMemberFieldMetadataId": [
                4
            ],
            "workspaceMemberRelationFieldMetadataId": [
                619
            ],
            "workspaceMemberRelationFilterFieldMetadataId": [
                619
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
                530
            ],
            "predicates": [
                529
            ],
            "ruleId": [
                619
            ],
            "uneditableFields": [
                619
            ],
            "unreadableFields": [
                619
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
                540
            ],
            "messages": [
                540
            ],
            "prompt": [
                4
            ],
            "responseFormat": [
                379
            ],
            "runAsWorkspaceMemberId": [
                619
            ],
            "thread": [
                543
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
                619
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
                539
            ],
            "content": [
                4
            ],
            "role": [
                541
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
                379
            ],
            "runId": [
                619
            ],
            "status": [
                4
            ],
            "success": [
                1
            ],
            "threadId": [
                619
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
        "RunSettingsFormAiInput": {
            "form": [
                379
            ],
            "formType": [
                569
            ],
            "messages": [
                540
            ],
            "modelId": [
                4
            ],
            "runId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "SSOConnection": {
            "id": [
                619
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                547
            ],
            "type": [
                349
            ],
            "__typename": [
                4
            ]
        },
        "SSOIdentityProvider": {
            "id": [
                619
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                547
            ],
            "type": [
                349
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
                248
            ],
            "fieldMetadataId": [
                619
            ],
            "id": [
                619
            ],
            "position": [
                9
            ],
            "tsVectorFieldMetadataId": [
                619
            ],
            "updatedAt": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "SendAppChannelMessageAttachmentInput": {
            "id": [
                619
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
                550
            ],
            "email": [
                551
            ],
            "idempotencyKey": [
                619
            ],
            "messageChannelId": [
                619
            ],
            "messageThreadId": [
                619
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
                619
            ],
            "messageThreadId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "SendChatMessageResult": {
            "mentionedParticipantWorkspaceMemberIds": [
                619
            ],
            "messageId": [
                4
            ],
            "queued": [
                1
            ],
            "recipientParticipantWorkspaceMemberIds": [
                619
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
                555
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
                558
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
                619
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
            "assigneeWorkspaceMemberId": [
                619
            ],
            "idempotencyKey": [
                4
            ],
            "inboxChannelUniversalIdentifier": [
                619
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
                379
            ],
            "toolCalls": [
                379
            ],
            "workspaceMemberIds": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "SendInboxMessageResult": {
            "threadId": [
                619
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
                778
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
                248
            ],
            "__typename": [
                4
            ]
        },
        "SendMessageCampaignOutputDTO": {
            "audience": [
                168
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
                53
            ],
            "value": [
                379
            ],
            "__typename": [
                4
            ]
        },
        "SetInboxAttentionPreferencesInput": {
            "preferences": [
                364
            ],
            "__typename": [
                4
            ]
        },
        "SettingsFormAiFormType": {},
        "SettingsFormAiResult": {
            "error": [
                4
            ],
            "formUpdate": [
                379
            ],
            "object": [
                379
            ],
            "runId": [
                619
            ],
            "success": [
                1
            ],
            "text": [
                4
            ],
            "usage": [
                41
            ],
            "__typename": [
                4
            ]
        },
        "SettingsMenuItem": {
            "applicationId": [
                619
            ],
            "createdAt": [
                248
            ],
            "frontComponentId": [
                619
            ],
            "icon": [
                4
            ],
            "id": [
                619
            ],
            "position": [
                9
            ],
            "scope": [
                572
            ],
            "slug": [
                4
            ],
            "title": [
                4
            ],
            "universalIdentifier": [
                619
            ],
            "updatedAt": [
                248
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
                619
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
                619
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                547
            ],
            "type": [
                349
            ],
            "__typename": [
                4
            ]
        },
        "ShareableMetadataInput": {
            "metadataId": [
                619
            ],
            "metadataName": [
                577
            ],
            "__typename": [
                4
            ]
        },
        "ShareableMetadataName": {},
        "SignUp": {
            "isEmailVerified": [
                1
            ],
            "loginToken": [
                114
            ],
            "workspace": [
                790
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
                619
            ],
            "content": [
                4
            ],
            "createdAt": [
                248
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                619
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
                248
            ],
            "__typename": [
                4
            ]
        },
        "StandaloneRichTextConfiguration": {
            "body": [
                524
            ],
            "configurationType": [
                764
            ],
            "__typename": [
                4
            ]
        },
        "StartAppChannelConversationInput": {
            "idempotencyKey": [
                619
            ],
            "messageChannelId": [
                619
            ],
            "personId": [
                619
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
                788
            ],
            "thread": [
                18
            ],
            "__typename": [
                4
            ]
        },
        "StopGenerateInput": {
            "runId": [
                619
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
                301,
                {
                    "fieldFilters": [
                        295,
                        "[EventLogFieldFilterInput!]"
                    ],
                    "table": [
                        302,
                        "EventLogTable!"
                    ]
                }
            ],
            "exportQueryResults": [
                504,
                {
                    "input": [
                        306,
                        "ExportQueryResultsInput!"
                    ]
                }
            ],
            "exportRecords": [
                504,
                {
                    "input": [
                        230,
                        "CreateRecordExportInput!"
                    ]
                }
            ],
            "logicFunctionLogs": [
                397,
                {
                    "input": [
                        398,
                        "LogicFunctionLogsInput!"
                    ]
                }
            ],
            "onAgentChatEvent": [
                16,
                {
                    "agentUniversalIdentifier": [
                        619
                    ],
                    "runId": [
                        619
                    ],
                    "threadId": [
                        619
                    ],
                    "threadKey": [
                        4
                    ]
                }
            ],
            "onEventSubscription": [
                304,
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
                591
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
                55
            ],
            "messageChannelId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "TabPresenceStatus": {},
        "TasksConfiguration": {
            "configurationType": [
                764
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
                619
            ],
            "createdAt": [
                248
            ],
            "emit": [
                596
            ],
            "frontComponentUniversalIdentifier": [
                619
            ],
            "icon": [
                4
            ],
            "id": [
                619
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
                619
            ],
            "replacesTimelineActivityTypeUniversalIdentifier": [
                619
            ],
            "universalIdentifier": [
                619
            ],
            "updatedAt": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "TimelineActivityTypeEmit": {
            "objectUniversalIdentifier": [
                619
            ],
            "on": [
                4
            ],
            "through": [
                597
            ],
            "__typename": [
                4
            ]
        },
        "TimelineActivityTypeEmitThrough": {
            "happensAtFieldUniversalIdentifier": [
                619
            ],
            "relationFieldUniversalIdentifier": [
                619
            ],
            "triggerFieldUniversalIdentifiers": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "TimelineConfiguration": {
            "configurationType": [
                764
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
                379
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
            "operation": [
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
                114
            ],
            "__typename": [
                4
            ]
        },
        "TriggerAddPeopleToMessageListJobInput": {
            "messageListId": [
                619
            ],
            "personFilter": [
                379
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "TwoFactorAuthenticationRecoveryCode": {
            "expiresAt": [
                248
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
                115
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
                248
            ],
            "__typename": [
                4
            ]
        },
        "UUID": {},
        "UUIDFilterComparison": {
            "eq": [
                619
            ],
            "gt": [
                619
            ],
            "gte": [
                619
            ],
            "iLike": [
                619
            ],
            "in": [
                619
            ],
            "is": [
                1
            ],
            "isNot": [
                1
            ],
            "like": [
                619
            ],
            "lt": [
                619
            ],
            "lte": [
                619
            ],
            "neq": [
                619
            ],
            "notILike": [
                619
            ],
            "notIn": [
                619
            ],
            "notLike": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "UnsubscribeHostnameStatus": {},
        "UnsubscribeTopic": {
            "createdAt": [
                248
            ],
            "description": [
                4
            ],
            "id": [
                619
            ],
            "name": [
                4
            ],
            "updatedAt": [
                248
            ],
            "visibility": [
                623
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "UpdateAgentInput": {
            "avatarColor": [
                4
            ],
            "avatarFace": [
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
                619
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
                379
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
                379
            ],
            "roleId": [
                619
            ],
            "triggers": [
                379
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
                619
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
                619
            ],
            "isSyncEnabled": [
                1
            ],
            "messagingProviderUniversalIdentifier": [
                619
            ],
            "visibility": [
                418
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
        "UpdateApplicationRegistrationBillingInput": {
            "billingOperationAmounts": [
                61
            ],
            "billingPrices": [
                65
            ],
            "id": [
                4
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
                631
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
                633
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
                619
            ],
            "update": [
                635
            ],
            "__typename": [
                4
            ]
        },
        "UpdateCalendarChannelInputUpdates": {
            "contactAutoCreationPolicy": [
                158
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
                161
            ],
            "__typename": [
                4
            ]
        },
        "UpdateCommandMenuItemInput": {
            "availabilityCoreObjectName": [
                4
            ],
            "availabilityNativePageKey": [
                4
            ],
            "availabilityObjectMetadataId": [
                619
            ],
            "availabilityType": [
                189
            ],
            "engineComponentKey": [
                284
            ],
            "hotKeys": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                619
            ],
            "isPinned": [
                1
            ],
            "label": [
                4
            ],
            "pageLayoutId": [
                619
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "UpdateFieldInput": {
            "defaultValue": [
                379
            ],
            "description": [
                4
            ],
            "formula": [
                379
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
                379
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                619
            ],
            "options": [
                379
            ],
            "settings": [
                379
            ],
            "translations": [
                432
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
                619
            ],
            "update": [
                640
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
                339
            ],
            "completedStepChatThreadId": [
                4
            ],
            "isHidden": [
                1
            ],
            "selectedStepActionKey": [
                339
            ],
            "snoozedUntil": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateInboxNotificationSettingsInput": {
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
                619
            ],
            "update": [
                645
            ],
            "__typename": [
                4
            ]
        },
        "UpdateLogicFunctionFromSourceInputUpdates": {
            "cronTriggerSettings": [
                379
            ],
            "databaseEventTriggerSettings": [
                379
            ],
            "description": [
                4
            ],
            "handlerName": [
                4
            ],
            "httpRouteTriggerSettings": [
                379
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
                379
            ],
            "workflowActionTriggerSettings": [
                379
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMcpServerInput": {
            "id": [
                619
            ],
            "update": [
                647
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMcpServerInputUpdates": {
            "connectionProviderId": [
                619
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
                200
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
                619
            ],
            "update": [
                649
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMessageChannelInputUpdates": {
            "contactAutoCreationPolicy": [
                413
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
                420
            ],
            "visibility": [
                418
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMessageFolderInput": {
            "id": [
                619
            ],
            "update": [
                651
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
                619
            ],
            "update": [
                651
            ],
            "__typename": [
                4
            ]
        },
        "UpdateNavigationMenuItemInput": {
            "color": [
                4
            ],
            "conditionalAvailability": [
                379
            ],
            "folderId": [
                619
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
                619
            ],
            "parentId": [
                619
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
                619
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
                619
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
                451
            ],
            "shortcut": [
                4
            ],
            "translations": [
                432
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneFieldMetadataInput": {
            "id": [
                619
            ],
            "update": [
                638
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneNavigationMenuItemInput": {
            "id": [
                619
            ],
            "update": [
                653
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneObjectInput": {
            "id": [
                619
            ],
            "update": [
                654
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutFilterBindingInput": {
            "fieldMetadataId": [
                619
            ],
            "pageLayoutWidgetId": [
                619
            ],
            "relationTargetFieldMetadataId": [
                619
            ],
            "subFieldName": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutFilterInput": {
            "bindings": [
                658
            ],
            "defaultValue": [
                470
            ],
            "fieldMetadataId": [
                619
            ],
            "icon": [
                4
            ],
            "id": [
                619
            ],
            "label": [
                4
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                619
            ],
            "type": [
                471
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
                619
            ],
            "type": [
                474
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutTabInput": {
            "conditionalAvailability": [
                379
            ],
            "icon": [
                4
            ],
            "layoutMode": [
                473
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
            "conditionalAvailability": [
                379
            ],
            "icon": [
                4
            ],
            "id": [
                619
            ],
            "layoutMode": [
                473
            ],
            "position": [
                9
            ],
            "title": [
                4
            ],
            "widgets": [
                664
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWidgetInput": {
            "conditionalAvailability": [
                379
            ],
            "configuration": [
                379
            ],
            "isActive": [
                1
            ],
            "objectMetadataId": [
                619
            ],
            "pageLayoutTabId": [
                619
            ],
            "position": [
                379
            ],
            "title": [
                4
            ],
            "type": [
                765
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWidgetWithIdInput": {
            "conditionalAvailability": [
                379
            ],
            "configuration": [
                379
            ],
            "id": [
                619
            ],
            "objectMetadataId": [
                619
            ],
            "pageLayoutTabId": [
                619
            ],
            "position": [
                379
            ],
            "title": [
                4
            ],
            "type": [
                765
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWithTabsInput": {
            "filters": [
                659
            ],
            "isFirstTabPinned": [
                1
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                619
            ],
            "tabs": [
                662
            ],
            "type": [
                474
            ],
            "__typename": [
                4
            ]
        },
        "UpdateRelatedRecordPathInput": {
            "id": [
                619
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
                619
            ],
            "update": [
                668
            ],
            "__typename": [
                4
            ]
        },
        "UpdateRolePayload": {
            "canAccessAllAgentChatChannels": [
                1
            ],
            "canAccessAllInboxChannels": [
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
                619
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
                593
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
                619
            ],
            "isActive": [
                1
            ],
            "label": [
                4
            ],
            "translations": [
                432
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
                623
            ],
            "__typename": [
                4
            ]
        },
        "UpdateUsageLimitInput": {
            "id": [
                619
            ],
            "payload": [
                235
            ],
            "__typename": [
                4
            ]
        },
        "UpdateValidationRuleInput": {
            "id": [
                619
            ],
            "update": [
                675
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
                619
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
                619
            ],
            "update": [
                677
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFieldGroupInputUpdates": {
            "isCollapsedByDefault": [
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
            "__typename": [
                4
            ]
        },
        "UpdateViewFieldInput": {
            "id": [
                619
            ],
            "update": [
                679
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFieldInputUpdates": {
            "aggregateOperation": [
                32
            ],
            "conditionalAvailability": [
                379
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
                748
            ],
            "relationTargetFieldMetadataId": [
                619
            ],
            "size": [
                9
            ],
            "viewFieldGroupId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterGroupInput": {
            "id": [
                619
            ],
            "logicalOperator": [
                753
            ],
            "parentViewFilterGroupId": [
                619
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "viewId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterInput": {
            "id": [
                619
            ],
            "update": [
                682
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterInputUpdates": {
            "fieldMetadataId": [
                619
            ],
            "operand": [
                754
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                619
            ],
            "subFieldName": [
                4
            ],
            "value": [
                379
            ],
            "viewFilterGroupId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewGroupInput": {
            "id": [
                619
            ],
            "update": [
                684
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewGroupInputUpdates": {
            "fieldMetadataId": [
                619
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
                619
            ],
            "calendarFieldMetadataId": [
                619
            ],
            "calendarLayout": [
                739
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                619
            ],
            "isCompact": [
                1
            ],
            "isPrivate": [
                1
            ],
            "kanbanAggregateOperation": [
                32
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                619
            ],
            "kanbanColumnWidth": [
                2
            ],
            "listPinnedFieldMetadataId": [
                619
            ],
            "mainGroupByFieldMetadataId": [
                619
            ],
            "name": [
                4
            ],
            "openRecordIn": [
                757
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
                432
            ],
            "type": [
                761
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewSortInput": {
            "id": [
                619
            ],
            "update": [
                687
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewSortInputUpdates": {
            "direction": [
                760
            ],
            "relationTargetFieldMetadataId": [
                619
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
                619
            ],
            "update": [
                689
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
                619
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
            "accentColor": [
                4
            ],
            "aiAdditionalInstructions": [
                4
            ],
            "aiAgentModelTier": [
                40
            ],
            "aiChatAssistantProfile": [
                35
            ],
            "aiChatDirectMessageAssistantMode": [
                33
            ],
            "aiChatInboxAssistantMode": [
                33
            ],
            "aiChatModelTier": [
                40
            ],
            "aiDataPolicy": [
                39
            ],
            "aiEvaluationModelId": [
                4
            ],
            "aiModelIdByTier": [
                379
            ],
            "allowImpersonation": [
                1
            ],
            "customDomain": [
                4
            ],
            "defaultRoleId": [
                619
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
            "uiScale": [
                4
            ],
            "workspaceDiscoverability": [
                776
            ],
            "__typename": [
                4
            ]
        },
        "UpdateWorkspaceMemberSettingsInput": {
            "update": [
                379
            ],
            "workspaceMemberId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "Upload": {},
        "UpsertFieldPermissionsInput": {
            "fieldPermissions": [
                317
            ],
            "roleId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetFieldInput": {
            "conditionalAvailability": [
                379
            ],
            "fieldMetadataId": [
                619
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "viewFieldId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetGroupInput": {
            "fields": [
                696
            ],
            "id": [
                619
            ],
            "isCollapsedByDefault": [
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
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetInput": {
            "fields": [
                696
            ],
            "groups": [
                697
            ],
            "widgetId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "UpsertObjectPermissionsInput": {
            "objectPermissions": [
                453
            ],
            "roleId": [
                619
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRowLevelPermissionRulesInput": {
            "objectMetadataId": [
                619
            ],
            "roleId": [
                619
            ],
            "rules": [
                534
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRowLevelPermissionRulesResult": {
            "predicateGroups": [
                530
            ],
            "predicates": [
                529
            ],
            "rules": [
                533
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetInput": {
            "view": [
                707
            ],
            "viewFields": [
                704
            ],
            "viewFilterGroups": [
                705
            ],
            "viewFilters": [
                706
            ],
            "viewSorts": [
                708
            ],
            "widgetId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewFieldInput": {
            "aggregateOperation": [
                32
            ],
            "fieldMetadataId": [
                619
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
                619
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewFilterGroupInput": {
            "id": [
                619
            ],
            "logicalOperator": [
                753
            ],
            "parentViewFilterGroupId": [
                619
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
                619
            ],
            "id": [
                619
            ],
            "operand": [
                754
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                619
            ],
            "subFieldName": [
                4
            ],
            "value": [
                379
            ],
            "viewFilterGroupId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewSettingsInput": {
            "calendarEndFieldMetadataId": [
                619
            ],
            "calendarFieldMetadataId": [
                619
            ],
            "calendarLayout": [
                739
            ],
            "kanbanAggregateOperation": [
                32
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                619
            ],
            "kanbanColumnWidth": [
                2
            ],
            "mainGroupByFieldMetadataId": [
                619
            ],
            "openRecordIn": [
                757
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                761
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewSortInput": {
            "direction": [
                760
            ],
            "fieldMetadataId": [
                619
            ],
            "id": [
                619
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
                248
            ],
            "periodStart": [
                248
            ],
            "timeSeries": [
                723
            ],
            "usageByApplication": [
                712
            ],
            "usageByModel": [
                712
            ],
            "usageByOperationType": [
                712
            ],
            "usageByUser": [
                712
            ],
            "userDailyUsage": [
                725
            ],
            "__typename": [
                4
            ]
        },
        "UsageAnalyticsInput": {
            "operationTypes": [
                715
            ],
            "periodEnd": [
                248
            ],
            "periodStart": [
                248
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
                129
            ],
            "createdAt": [
                248
            ],
            "id": [
                619
            ],
            "limitKind": [
                4
            ],
            "limitValue": [
                129
            ],
            "operationType": [
                715
            ],
            "periodCount": [
                2
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                722
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                724
            ],
            "updatedAt": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "UsageLimitOperationDefinition": {
            "allowedUnits": [
                724
            ],
            "operationType": [
                715
            ],
            "__typename": [
                4
            ]
        },
        "UsageOperationType": {},
        "UsageQuotaDefinition": {
            "allowedOperations": [
                714
            ],
            "allowedSpenderTypes": [
                4
            ],
            "limitKind": [
                4
            ],
            "operatorOnlyScopes": [
                718
            ],
            "resourceType": [
                722
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaDefinitions": {
            "definitions": [
                716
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
                715
            ],
            "periodUnit": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                724
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaScopeConsumption": {
            "consumedValue": [
                129
            ],
            "periodEnd": [
                248
            ],
            "periodStart": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaScopeInput": {
            "operationType": [
                715
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                722
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                724
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaWithConsumption": {
            "consumedValue": [
                129
            ],
            "id": [
                619
            ],
            "isEnforced": [
                1
            ],
            "limitValue": [
                129
            ],
            "operationType": [
                715
            ],
            "periodEnd": [
                248
            ],
            "periodStart": [
                248
            ],
            "periodUnit": [
                4
            ],
            "remainingValue": [
                129
            ],
            "resourceType": [
                722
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
                724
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
                723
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
                120
            ],
            "canAccessFullAdminPanel": [
                1
            ],
            "canDeleteUser": [
                1
            ],
            "canImpersonate": [
                1
            ],
            "createdAt": [
                248
            ],
            "currentUserWorkspace": [
                730
            ],
            "currentWorkspace": [
                770
            ],
            "deletedAt": [
                248
            ],
            "deletedWorkspaceMembers": [
                261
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
                619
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
                460
            ],
            "previousOnboardingStatus": [
                460
            ],
            "supportUserHash": [
                4
            ],
            "updatedAt": [
                248
            ],
            "userVars": [
                380
            ],
            "userWorkspaces": [
                730
            ],
            "workspaceMember": [
                780
            ],
            "workspaceMembers": [
                780
            ],
            "workspaces": [
                730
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
                379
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
                248
            ],
            "expiresAt": [
                248
            ],
            "id": [
                619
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
                248
            ],
            "region": [
                4
            ],
            "userAgent": [
                4
            ],
            "workspaceId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "UserWorkspace": {
            "createdAt": [
                248
            ],
            "deletedAt": [
                248
            ],
            "id": [
                619
            ],
            "inboxAttentionPreferences": [
                360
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
                459
            ],
            "permissionFlags": [
                484
            ],
            "twoFactorAuthenticationMethodSummary": [
                615
            ],
            "updatedAt": [
                248
            ],
            "user": [
                726
            ],
            "userId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ValidateApprovedAccessDomainInput": {
            "approvedAccessDomainId": [
                619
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
                619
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
                619
            ],
            "expression": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                619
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
                619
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
                114
            ],
            "workspaceUrls": [
                789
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
                619
            ],
            "calendarEndFieldMetadataId": [
                619
            ],
            "calendarFieldMetadataId": [
                619
            ],
            "calendarLayout": [
                739
            ],
            "createdAt": [
                248
            ],
            "createdByUserWorkspaceId": [
                619
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                619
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
                32
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                619
            ],
            "kanbanColumnWidth": [
                2
            ],
            "key": [
                756
            ],
            "listPinnedFieldMetadataId": [
                619
            ],
            "mainGroupByFieldMetadataId": [
                619
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                619
            ],
            "openRecordIn": [
                757
            ],
            "position": [
                9
            ],
            "presetFilter": [
                758
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                761
            ],
            "universalIdentifier": [
                619
            ],
            "updatedAt": [
                248
            ],
            "viewFieldGroups": [
                742
            ],
            "viewFields": [
                741
            ],
            "viewFilterGroups": [
                752
            ],
            "viewFilters": [
                751
            ],
            "viewGroups": [
                755
            ],
            "viewSorts": [
                759
            ],
            "workspaceId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ViewCalendarLayout": {},
        "ViewConfiguration": {
            "configurationType": [
                764
            ],
            "__typename": [
                4
            ]
        },
        "ViewField": {
            "aggregateOperation": [
                32
            ],
            "applicationId": [
                619
            ],
            "conditionalAvailability": [
                379
            ],
            "createdAt": [
                248
            ],
            "fieldMetadataId": [
                619
            ],
            "id": [
                619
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
                743
            ],
            "relationTargetFieldMetadataId": [
                619
            ],
            "size": [
                9
            ],
            "universalIdentifier": [
                619
            ],
            "updatedAt": [
                248
            ],
            "viewFieldGroupId": [
                619
            ],
            "viewId": [
                619
            ],
            "workspaceId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldGroup": {
            "createdAt": [
                248
            ],
            "id": [
                619
            ],
            "isActive": [
                1
            ],
            "isCollapsedByDefault": [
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
                248
            ],
            "viewFields": [
                741
            ],
            "viewId": [
                619
            ],
            "workspaceId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScope": {
            "aggregateOperation": [
                32
            ],
            "filterGroups": [
                745
            ],
            "filters": [
                744
            ],
            "limit": [
                2
            ],
            "sorts": [
                749
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilter": {
            "fieldMetadataId": [
                619
            ],
            "filterGroupId": [
                619
            ],
            "id": [
                619
            ],
            "operand": [
                754
            ],
            "relationTargetFieldMetadataId": [
                619
            ],
            "subFieldName": [
                4
            ],
            "value": [
                379
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterGroup": {
            "id": [
                619
            ],
            "logicalOperator": [
                753
            ],
            "parentFilterGroupId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterGroupInput": {
            "id": [
                619
            ],
            "logicalOperator": [
                753
            ],
            "parentFilterGroupId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterInput": {
            "fieldMetadataId": [
                619
            ],
            "filterGroupId": [
                619
            ],
            "id": [
                619
            ],
            "operand": [
                754
            ],
            "relationTargetFieldMetadataId": [
                619
            ],
            "subFieldName": [
                4
            ],
            "value": [
                379
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeInput": {
            "aggregateOperation": [
                32
            ],
            "filterGroups": [
                746
            ],
            "filters": [
                747
            ],
            "limit": [
                2
            ],
            "sorts": [
                750
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeSort": {
            "direction": [
                760
            ],
            "fieldMetadataId": [
                619
            ],
            "relationTargetFieldMetadataId": [
                619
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
                760
            ],
            "fieldMetadataId": [
                619
            ],
            "relationTargetFieldMetadataId": [
                619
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
                248
            ],
            "fieldMetadataId": [
                619
            ],
            "id": [
                619
            ],
            "isActive": [
                1
            ],
            "operand": [
                754
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                619
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                248
            ],
            "value": [
                379
            ],
            "viewFilterGroupId": [
                619
            ],
            "viewId": [
                619
            ],
            "workspaceId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ViewFilterGroup": {
            "createdAt": [
                248
            ],
            "id": [
                619
            ],
            "isActive": [
                1
            ],
            "logicalOperator": [
                753
            ],
            "parentViewFilterGroupId": [
                619
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "updatedAt": [
                248
            ],
            "viewId": [
                619
            ],
            "workspaceId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ViewFilterGroupLogicalOperator": {},
        "ViewFilterOperand": {},
        "ViewGroup": {
            "createdAt": [
                248
            ],
            "fieldValue": [
                4
            ],
            "id": [
                619
            ],
            "isActive": [
                1
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "updatedAt": [
                248
            ],
            "viewId": [
                619
            ],
            "workspaceId": [
                619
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
                248
            ],
            "direction": [
                760
            ],
            "fieldMetadataId": [
                619
            ],
            "id": [
                619
            ],
            "isActive": [
                1
            ],
            "relationTargetFieldMetadataId": [
                619
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                248
            ],
            "viewId": [
                619
            ],
            "workspaceId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "ViewSortDirection": {},
        "ViewType": {},
        "Webhook": {
            "applicationId": [
                619
            ],
            "createdAt": [
                248
            ],
            "deletedAt": [
                248
            ],
            "description": [
                4
            ],
            "id": [
                619
            ],
            "operations": [
                4
            ],
            "role": [
                525
            ],
            "secret": [
                4
            ],
            "targetUrl": [
                4
            ],
            "updatedAt": [
                248
            ],
            "__typename": [
                4
            ]
        },
        "WidgetConfiguration": {
            "on_AggregateChartConfiguration": [
                31
            ],
            "on_BarChartConfiguration": [
                123
            ],
            "on_CalendarConfiguration": [
                162
            ],
            "on_CallRecordingSummaryConfiguration": [
                166
            ],
            "on_CallRecordingTranscriptConfiguration": [
                167
            ],
            "on_ChatConfiguration": [
                176
            ],
            "on_ChatThreadsConfiguration": [
                179
            ],
            "on_EmailThreadConfiguration": [
                277
            ],
            "on_EmailsConfiguration": [
                281
            ],
            "on_FieldConfiguration": [
                310
            ],
            "on_FieldRichTextConfiguration": [
                318
            ],
            "on_FieldsConfiguration": [
                319
            ],
            "on_FilesConfiguration": [
                325
            ],
            "on_FormFieldConfiguration": [
                328
            ],
            "on_FrontComponentConfiguration": [
                330
            ],
            "on_IframeConfiguration": [
                350
            ],
            "on_LineChartConfiguration": [
                383
            ],
            "on_MessageCampaignBodyConfiguration": [
                409
            ],
            "on_MessageCampaignDetailsConfiguration": [
                410
            ],
            "on_NotesConfiguration": [
                443
            ],
            "on_PieChartConfiguration": [
                485
            ],
            "on_RecordTableConfiguration": [
                515
            ],
            "on_StandaloneRichTextConfiguration": [
                581
            ],
            "on_TasksConfiguration": [
                594
            ],
            "on_TimelineConfiguration": [
                598
            ],
            "on_ViewConfiguration": [
                740
            ],
            "on_WorkflowConfiguration": [
                767
            ],
            "on_WorkflowRunConfiguration": [
                768
            ],
            "on_WorkflowVersionConfiguration": [
                769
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
                764
            ],
            "__typename": [
                4
            ]
        },
        "WorkflowRunConfiguration": {
            "configurationType": [
                764
            ],
            "__typename": [
                4
            ]
        },
        "WorkflowVersionConfiguration": {
            "configurationType": [
                764
            ],
            "__typename": [
                4
            ]
        },
        "Workspace": {
            "accentColor": [
                4
            ],
            "activationStatus": [
                771
            ],
            "aiAdditionalInstructions": [
                4
            ],
            "aiAgentModelTier": [
                40
            ],
            "aiChatAssistantProfile": [
                34
            ],
            "aiChatDirectMessageAssistantMode": [
                33
            ],
            "aiChatInboxAssistantMode": [
                33
            ],
            "aiChatModelTier": [
                40
            ],
            "aiDataPolicy": [
                38
            ],
            "aiEvaluationModelId": [
                4
            ],
            "aiModelIdByTier": [
                379
            ],
            "allowImpersonation": [
                1
            ],
            "allowedEmbeddingOrigins": [
                4
            ],
            "billingCustomer": [
                134
            ],
            "billingEntitlements": [
                136
            ],
            "billingSubscriptions": [
                149
            ],
            "createdAt": [
                248
            ],
            "currentBillingSubscription": [
                149
            ],
            "customDomain": [
                4
            ],
            "databaseSchema": [
                4
            ],
            "defaultRole": [
                525
            ],
            "deletedAt": [
                248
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
                307
            ],
            "hasValidEnterpriseValidityToken": [
                1
            ],
            "hasValidSignedEnterpriseKey": [
                1
            ],
            "id": [
                619
            ],
            "iframeMediaPermissions": [
                351
            ],
            "installedApplications": [
                58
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
                619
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
            "uiScale": [
                4
            ],
            "updatedAt": [
                248
            ],
            "viewFields": [
                741
            ],
            "viewFilterGroups": [
                752
            ],
            "viewFilters": [
                751
            ],
            "viewGroups": [
                755
            ],
            "viewSorts": [
                759
            ],
            "views": [
                738
            ],
            "workspaceCustomApplication": [
                58
            ],
            "workspaceCustomApplicationId": [
                4
            ],
            "workspaceDiscoverability": [
                776
            ],
            "workspaceMembersCount": [
                9
            ],
            "workspaceUrls": [
                789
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
                379
            ],
            "outcome": [
                773
            ],
            "personEnrichment": [
                379
            ],
            "personOutcome": [
                787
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
                619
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
                248
            ],
            "id": [
                619
            ],
            "roleId": [
                619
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
                782
            ],
            "id": [
                619
            ],
            "locale": [
                4
            ],
            "name": [
                332
            ],
            "numberFormat": [
                783
            ],
            "openRecordIn": [
                463
            ],
            "roles": [
                525
            ],
            "timeFormat": [
                784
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
                619
            ],
            "userWorkspaceId": [
                619
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceMemberApplicationVariables": {
            "userWorkspaceId": [
                619
            ],
            "variables": [
                727
            ],
            "workspaceMemberId": [
                619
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
                379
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
                619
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
                619
            ],
            "workspaceUrls": [
                789
            ],
            "__typename": [
                4
            ]
        }
    }
}