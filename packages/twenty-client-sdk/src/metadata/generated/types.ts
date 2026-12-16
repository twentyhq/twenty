export default {
    "scalars": [
        1,
        5,
        7,
        8,
        11,
        12,
        14,
        16,
        18,
        29,
        31,
        32,
        39,
        43,
        45,
        52,
        60,
        61,
        62,
        63,
        74,
        83,
        98,
        104,
        117,
        121,
        122,
        124,
        128,
        132,
        137,
        140,
        145,
        153,
        154,
        155,
        156,
        158,
        160,
        167,
        170,
        184,
        190,
        193,
        195,
        242,
        243,
        270,
        274,
        275,
        279,
        291,
        297,
        303,
        307,
        310,
        317,
        334,
        336,
        342,
        344,
        354,
        360,
        367,
        374,
        375,
        376,
        388,
        390,
        408,
        409,
        410,
        411,
        412,
        413,
        415,
        416,
        417,
        420,
        421,
        423,
        428,
        433,
        437,
        446,
        453,
        455,
        458,
        466,
        468,
        469,
        474,
        476,
        479,
        503,
        505,
        506,
        514,
        526,
        527,
        536,
        542,
        564,
        567,
        572,
        583,
        584,
        586,
        588,
        614,
        616,
        618,
        688,
        709,
        716,
        718,
        722,
        733,
        747,
        748,
        750,
        751,
        752,
        754,
        755,
        758,
        759,
        760,
        765,
        767,
        770,
        776,
        777,
        778,
        781,
        782
    ],
    "types": {
        "ActivateWorkspaceInput": {
            "displayName": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "String": {},
        "AddAgentChatThreadParticipantsInput": {
            "threadId": [
                614
            ],
            "workspaceMemberIds": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "AddQuerySubscriptionInput": {
            "eventStreamId": [
                1
            ],
            "operationSignature": [
                374
            ],
            "queryId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "Agent": {
            "applicationId": [
                614
            ],
            "avatarColor": [
                1
            ],
            "avatarFace": [
                1
            ],
            "avatarShape": [
                1
            ],
            "createdAt": [
                243
            ],
            "description": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isCustom": [
                5
            ],
            "isPrivate": [
                5
            ],
            "isSystem": [
                5
            ],
            "label": [
                1
            ],
            "modelConfiguration": [
                374
            ],
            "modelId": [
                1
            ],
            "name": [
                1
            ],
            "prompt": [
                1
            ],
            "responseFormat": [
                374
            ],
            "roleId": [
                614
            ],
            "triggers": [
                374
            ],
            "universalIdentifier": [
                614
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "Boolean": {},
        "AgentChatChannel": {
            "applicationId": [
                614
            ],
            "color": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isAccessible": [
                5
            ],
            "isCustom": [
                5
            ],
            "name": [
                1
            ],
            "position": [
                7
            ],
            "roleIds": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "Float": {},
        "AgentChatChannelAssignmentFilter": {},
        "AgentChatChannelRole": {
            "canAccessAllAgentChatChannels": [
                5
            ],
            "canAccessAllInboxChannels": [
                5
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "label": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AgentChatChannelSummary": {
            "assignedCount": [
                11
            ],
            "assignedToMeCount": [
                11
            ],
            "channelId": [
                614
            ],
            "doneCount": [
                11
            ],
            "mentionedCount": [
                11
            ],
            "needsInputCount": [
                11
            ],
            "openCount": [
                11
            ],
            "snoozedCount": [
                11
            ],
            "unassignedCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "Int": {},
        "AgentChatChannelThreadFilter": {},
        "AgentChatChannelThreadIds": {
            "endCursor": [
                1
            ],
            "hasNextPage": [
                5
            ],
            "threadIds": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "AgentChatChannelThreadStatus": {},
        "AgentChatEvent": {
            "event": [
                374
            ],
            "threadId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AgentChatInboxAction": {},
        "AgentChatThread": {
            "contextWindowTokens": [
                11
            ],
            "conversationSize": [
                11
            ],
            "createdAt": [
                243
            ],
            "deletedAt": [
                243
            ],
            "id": [
                18
            ],
            "isAssistantParticipant": [
                5
            ],
            "title": [
                1
            ],
            "totalCacheReadTokens": [
                11
            ],
            "totalInputCredits": [
                7
            ],
            "totalInputTokens": [
                11
            ],
            "totalOutputCredits": [
                7
            ],
            "totalOutputTokens": [
                11
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "ID": {},
        "AgentChatThreadParticipant": {
            "archivedAt": [
                243
            ],
            "id": [
                614
            ],
            "isSubscribed": [
                5
            ],
            "lastMentionedAt": [
                243
            ],
            "lastReadAt": [
                243
            ],
            "mentionsResolvedAt": [
                243
            ],
            "snoozedUntil": [
                243
            ],
            "threadId": [
                614
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "AgentDailyRunCount": {
            "completedRunCount": [
                11
            ],
            "credits": [
                7
            ],
            "day": [
                1
            ],
            "failedRunCount": [
                11
            ],
            "otherRunCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "AgentIdInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "AgentMessage": {
            "agentId": [
                614
            ],
            "createdAt": [
                243
            ],
            "id": [
                614
            ],
            "isBuiltInAssistant": [
                5
            ],
            "parts": [
                23
            ],
            "processedAt": [
                243
            ],
            "reactions": [
                24
            ],
            "role": [
                1
            ],
            "senderApplicationId": [
                614
            ],
            "senderWorkspaceMemberId": [
                614
            ],
            "status": [
                1
            ],
            "threadId": [
                614
            ],
            "turnId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "AgentMessagePart": {
            "createdAt": [
                243
            ],
            "errorMessage": [
                1
            ],
            "fileFilename": [
                1
            ],
            "fileId": [
                614
            ],
            "fileMediaType": [
                1
            ],
            "fileUrl": [
                1
            ],
            "id": [
                614
            ],
            "messageId": [
                614
            ],
            "orderIndex": [
                11
            ],
            "providerExecuted": [
                5
            ],
            "providerMetadata": [
                374
            ],
            "reasoningContent": [
                1
            ],
            "sourceDocumentFilename": [
                1
            ],
            "sourceDocumentMediaType": [
                1
            ],
            "sourceDocumentSourceId": [
                1
            ],
            "sourceDocumentTitle": [
                1
            ],
            "sourceUrlSourceId": [
                1
            ],
            "sourceUrlTitle": [
                1
            ],
            "sourceUrlUrl": [
                1
            ],
            "state": [
                1
            ],
            "textContent": [
                1
            ],
            "toolCallId": [
                1
            ],
            "toolInput": [
                374
            ],
            "toolName": [
                1
            ],
            "toolOutput": [
                374
            ],
            "type": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AgentMessageReactionSummary": {
            "agentIds": [
                614
            ],
            "emoji": [
                1
            ],
            "hasAssistantReacted": [
                5
            ],
            "workspaceMemberIds": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "AgentRecentRun": {
            "createdAt": [
                243
            ],
            "id": [
                614
            ],
            "status": [
                29
            ],
            "__typename": [
                1
            ]
        },
        "AgentRun": {
            "canReadThread": [
                5
            ],
            "createdAt": [
                243
            ],
            "creatorName": [
                1
            ],
            "creatorSource": [
                1
            ],
            "credits": [
                7
            ],
            "endedAt": [
                243
            ],
            "errorMessage": [
                1
            ],
            "id": [
                614
            ],
            "input": [
                1
            ],
            "inputTokens": [
                11
            ],
            "modelId": [
                1
            ],
            "outputTokens": [
                11
            ],
            "reply": [
                1
            ],
            "startedAt": [
                243
            ],
            "status": [
                29
            ],
            "threadId": [
                614
            ],
            "threadTitle": [
                1
            ],
            "toolNames": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AgentRunInsights": {
            "agentId": [
                614
            ],
            "averageDurationInMs": [
                7
            ],
            "credits": [
                7
            ],
            "dailyRunCounts": [
                20
            ],
            "runCount": [
                11
            ],
            "tokenCount": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "AgentRunSummary": {
            "agentId": [
                614
            ],
            "recentRuns": [
                25
            ],
            "runCountLast14Days": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "AgentTurnStatus": {},
        "AggregateChartConfiguration": {
            "aggregateFieldMetadataId": [
                614
            ],
            "aggregateOperation": [
                31
            ],
            "configurationType": [
                758
            ],
            "description": [
                1
            ],
            "displayDataLabel": [
                5
            ],
            "filter": [
                374
            ],
            "firstDayOfTheWeek": [
                11
            ],
            "label": [
                1
            ],
            "numberFormat": [
                170
            ],
            "prefix": [
                1
            ],
            "ratioAggregateConfig": [
                498
            ],
            "suffix": [
                1
            ],
            "timezone": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AggregateOperations": {},
        "AiChatAssistantMode": {},
        "AiChatAssistantProfile": {
            "avatarColor": [
                1
            ],
            "avatarFace": [
                1
            ],
            "avatarShape": [
                1
            ],
            "displayName": [
                1
            ],
            "isAvatarAnimated": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "AiChatAssistantProfileInput": {
            "avatarColor": [
                1
            ],
            "avatarFace": [
                1
            ],
            "avatarShape": [
                1
            ],
            "displayName": [
                1
            ],
            "isAvatarAnimated": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "AiChatUsage": {
            "consumedValue": [
                124
            ],
            "kind": [
                1
            ],
            "limitValue": [
                124
            ],
            "periodEnd": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "AiChatUserCreditsUsage": {
            "consumedValue": [
                124
            ],
            "limitValue": [
                124
            ],
            "periodEnd": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "AiDataPolicy": {
            "isProductImprovementDataSharingEnabled": [
                5
            ],
            "isZeroDataRetentionRequired": [
                5
            ],
            "requiredDataResidencyRegion": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AiDataPolicyInput": {
            "isProductImprovementDataSharingEnabled": [
                5
            ],
            "isZeroDataRetentionRequired": [
                5
            ],
            "requiredDataResidencyRegion": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AiModelTier": {},
        "AiRunUsage": {
            "inputTokens": [
                11
            ],
            "outputTokens": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "AiSystemPromptPreview": {
            "estimatedTokenCount": [
                11
            ],
            "sections": [
                42
            ],
            "__typename": [
                1
            ]
        },
        "AiSystemPromptSection": {
            "content": [
                1
            ],
            "estimatedTokenCount": [
                11
            ],
            "title": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AllMetadataName": {},
        "Analytics": {
            "success": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "AnalyticsType": {},
        "ApiConfig": {
            "mutationMaximumAffectedRecords": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "ApiKey": {
            "createdAt": [
                243
            ],
            "expiresAt": [
                243
            ],
            "id": [
                614
            ],
            "name": [
                1
            ],
            "revokedAt": [
                243
            ],
            "role": [
                520
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "ApiKeyForRole": {
            "expiresAt": [
                243
            ],
            "id": [
                614
            ],
            "name": [
                1
            ],
            "revokedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "ApiKeyToken": {
            "token": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AppConnection": {
            "accessToken": [
                1
            ],
            "authFailedAt": [
                1
            ],
            "authFailedReason": [
                1
            ],
            "externalAccountId": [
                1
            ],
            "handle": [
                1
            ],
            "id": [
                18
            ],
            "logoUrl": [
                1
            ],
            "name": [
                1
            ],
            "providerName": [
                1
            ],
            "providerType": [
                1
            ],
            "scope": [
                190
            ],
            "scopes": [
                1
            ],
            "userWorkspaceId": [
                1
            ],
            "visibility": [
                1
            ],
            "workspaceMemberId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AppKeyValue": {
            "key": [
                1
            ],
            "scope": [
                52
            ],
            "value": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "AppKeyValueScope": {},
        "AppMessageAttachmentInput": {
            "fileId": [
                614
            ],
            "label": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AppMessageFolderInput": {
            "externalId": [
                1
            ],
            "isSynced": [
                5
            ],
            "name": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AppMessageInput": {
            "attachments": [
                53
            ],
            "externalId": [
                1
            ],
            "folderExternalIds": [
                1
            ],
            "participants": [
                56
            ],
            "receivedAt": [
                243
            ],
            "subject": [
                1
            ],
            "text": [
                1
            ],
            "threadExternalId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AppMessageParticipantInput": {
            "displayName": [
                1
            ],
            "handle": [
                1
            ],
            "personId": [
                614
            ],
            "role": [
                417
            ],
            "workspaceMemberId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "Application": {
            "agents": [
                4
            ],
            "applicationRegistration": [
                100
            ],
            "applicationRegistrationId": [
                614
            ],
            "applicationVariables": [
                103
            ],
            "autoUpgrade": [
                5
            ],
            "availablePackages": [
                374
            ],
            "canBeUninstalled": [
                5
            ],
            "commandMenuItems": [
                183
            ],
            "content": [
                69
            ],
            "createdAt": [
                243
            ],
            "defaultLogicFunctionRole": [
                520
            ],
            "defaultRoleId": [
                1
            ],
            "description": [
                1
            ],
            "frontComponents": [
                324
            ],
            "functionsBaseUrl": [
                1
            ],
            "grantRoleId": [
                614
            ],
            "grantedIframeMediaPermissions": [
                346
            ],
            "healthCheckLogicFunctionId": [
                614
            ],
            "id": [
                614
            ],
            "isUninstallBlockedByOtherWorkspaceInstallations": [
                5
            ],
            "logicFunctions": [
                387
            ],
            "logoFileId": [
                614
            ],
            "logoUrl": [
                1
            ],
            "name": [
                1
            ],
            "objects": [
                439
            ],
            "packageJsonChecksum": [
                1
            ],
            "packageJsonFileId": [
                614
            ],
            "pendingPermissions": [
                94
            ],
            "primaryPublicDomainId": [
                614
            ],
            "requestedIframeMediaPermissions": [
                346
            ],
            "requestedRoleId": [
                614
            ],
            "runHealthCheckOnUserPreferences": [
                5
            ],
            "settingsCustomTabFrontComponentId": [
                614
            ],
            "settingsMenuItems": [
                566
            ],
            "universalIdentifier": [
                1
            ],
            "version": [
                1
            ],
            "yarnLockChecksum": [
                1
            ],
            "yarnLockFileId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationAuthorization": {
            "applicationId": [
                614
            ],
            "applicationLogoUrl": [
                1
            ],
            "applicationName": [
                1
            ],
            "applicationUniversalIdentifier": [
                1
            ],
            "createdAt": [
                243
            ],
            "id": [
                614
            ],
            "lastAuthorizedAt": [
                243
            ],
            "lastUsedAt": [
                243
            ],
            "marketplaceAppUniversalIdentifier": [
                1
            ],
            "scopes": [
                1
            ],
            "userId": [
                614
            ],
            "workspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationBillingPrice": {
            "amountCents": [
                11
            ],
            "billingPeriod": [
                61
            ],
            "currency": [
                60
            ],
            "label": [
                1
            ],
            "per": [
                63
            ],
            "type": [
                62
            ],
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationBillingPriceCurrency": {},
        "ApplicationBillingPricePeriod": {},
        "ApplicationBillingPriceType": {},
        "ApplicationBillingPriceUnit": {},
        "ApplicationCapabilityGrant": {
            "grantedCapabilities": [
                1
            ],
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationConnectedAccountDTO": {
            "applicationId": [
                614
            ],
            "archivedAt": [
                243
            ],
            "authFailedAt": [
                243
            ],
            "authFailedReason": [
                1
            ],
            "connectionParameters": [
                494
            ],
            "connectionProviderId": [
                614
            ],
            "createdAt": [
                243
            ],
            "handle": [
                1
            ],
            "handleAliases": [
                1
            ],
            "id": [
                614
            ],
            "isOwnedByCurrentUser": [
                5
            ],
            "lastCredentialsRefreshedAt": [
                243
            ],
            "lastSignedInAt": [
                243
            ],
            "name": [
                1
            ],
            "provider": [
                1
            ],
            "scope": [
                190
            ],
            "scopes": [
                1
            ],
            "updatedAt": [
                243
            ],
            "userWorkspaceId": [
                614
            ],
            "visibility": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationConnectedMemberCount": {
            "applicationId": [
                614
            ],
            "connectedMemberCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationConnectionProvider": {
            "applicationId": [
                1
            ],
            "displayName": [
                1
            ],
            "hasConnectionCheck": [
                5
            ],
            "id": [
                614
            ],
            "logoUrl": [
                1
            ],
            "name": [
                1
            ],
            "oauth": [
                68
            ],
            "scope": [
                195
            ],
            "type": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationConnectionProviderOAuthConfig": {
            "isClientCredentialsConfigured": [
                5
            ],
            "scopes": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationContent": {
            "agents": [
                70
            ],
            "commandMenuItems": [
                70
            ],
            "connectionProviders": [
                70
            ],
            "fields": [
                70
            ],
            "frontComponents": [
                70
            ],
            "indexes": [
                70
            ],
            "logicFunctions": [
                70
            ],
            "mcpServers": [
                70
            ],
            "navigationMenuItems": [
                70
            ],
            "objects": [
                70
            ],
            "pageLayoutTabs": [
                70
            ],
            "pageLayouts": [
                70
            ],
            "permissionFlags": [
                70
            ],
            "publicAssets": [
                70
            ],
            "roles": [
                70
            ],
            "skills": [
                70
            ],
            "translations": [
                70
            ],
            "viewFields": [
                70
            ],
            "views": [
                70
            ],
            "workflows": [
                70
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationContentItem": {
            "color": [
                1
            ],
            "count": [
                11
            ],
            "description": [
                1
            ],
            "fieldUniversalIdentifier": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                1
            ],
            "label": [
                1
            ],
            "objectUniversalIdentifier": [
                1
            ],
            "parentLabel": [
                1
            ],
            "parentUniversalIdentifier": [
                1
            ],
            "position": [
                7
            ],
            "tag": [
                1
            ],
            "timeoutSeconds": [
                11
            ],
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationExport": {
            "application": [
                72
            ],
            "coverage": [
                73
            ],
            "files": [
                75
            ],
            "manifest": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationExportApplication": {
            "displayName": [
                1
            ],
            "sourceType": [
                98
            ],
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationExportCoverageEntry": {
            "metadataName": [
                1
            ],
            "reason": [
                1
            ],
            "status": [
                74
            ],
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationExportCoverageStatus": {},
        "ApplicationExportFile": {
            "content": [
                1
            ],
            "encoding": [
                1
            ],
            "folder": [
                1
            ],
            "path": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationFile": {
            "fileFolder": [
                317
            ],
            "path": [
                1
            ],
            "sha256": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationFileCompletionError": {
            "fileId": [
                614
            ],
            "message": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationFileUploadError": {
            "fileFolder": [
                317
            ],
            "filePath": [
                1
            ],
            "message": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationFileUploadRequestInput": {
            "fileFolder": [
                317
            ],
            "filePath": [
                1
            ],
            "size": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationFileUploadTarget": {
            "contentType": [
                1
            ],
            "expiresAt": [
                243
            ],
            "fileFolder": [
                317
            ],
            "fileId": [
                614
            ],
            "filePath": [
                1
            ],
            "uploadUrl": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationHealthCheckAction": {
            "label": [
                1
            ],
            "location": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationHealthCheckResult": {
            "action": [
                81
            ],
            "description": [
                1
            ],
            "status": [
                83
            ],
            "title": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationHealthStatus": {},
        "ApplicationMonitoring": {
            "activity": [
                85
            ],
            "bucketSizeInSeconds": [
                11
            ],
            "creditUsage": [
                86
            ],
            "creditsUsed": [
                7
            ],
            "failedRunCount": [
                11
            ],
            "functions": [
                87
            ],
            "issues": [
                88
            ],
            "lifecycle": [
                89
            ],
            "lifecycleFailureCount": [
                11
            ],
            "lookbackInHours": [
                11
            ],
            "periodEnd": [
                243
            ],
            "periodStart": [
                243
            ],
            "rateLimitEventCount": [
                11
            ],
            "runCount": [
                11
            ],
            "subscriptions": [
                91
            ],
            "versions": [
                92
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationMonitoringActivityBucket": {
            "bucketStart": [
                243
            ],
            "errorCount": [
                11
            ],
            "rateLimitedJobCount": [
                11
            ],
            "rateLimitedRequestCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationMonitoringCreditBucket": {
            "bucketStart": [
                243
            ],
            "creditsUsed": [
                7
            ],
            "operationLabel": [
                1
            ],
            "operationType": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationMonitoringFunction": {
            "failedRunCount": [
                11
            ],
            "logicFunctionName": [
                1
            ],
            "p95DurationMs": [
                7
            ],
            "runCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationMonitoringIssue": {
            "affectedInstallCount": [
                11
            ],
            "errorCode": [
                1
            ],
            "eventCount": [
                11
            ],
            "lastSeenAt": [
                243
            ],
            "level": [
                1
            ],
            "logicFunctionName": [
                1
            ],
            "source": [
                1
            ],
            "versions": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationMonitoringLifecycleBucket": {
            "bucketStart": [
                243
            ],
            "failedCount": [
                11
            ],
            "installCount": [
                11
            ],
            "uninstallCount": [
                11
            ],
            "upgradeCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationMonitoringSubscriptionPrice": {
            "activeSubscriptionCount": [
                11
            ],
            "amountCents": [
                11
            ],
            "billedQuantity": [
                11
            ],
            "label": [
                1
            ],
            "monthlyRecurringRevenueCents": [
                11
            ],
            "per": [
                63
            ],
            "priceUniversalIdentifier": [
                1
            ],
            "trialingSubscriptionCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationMonitoringSubscriptions": {
            "activeSubscriptionCount": [
                11
            ],
            "monthlyRecurringRevenueCents": [
                11
            ],
            "prices": [
                90
            ],
            "trialingSubscriptionCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationMonitoringVersion": {
            "activeInstallCount": [
                11
            ],
            "failedRunCount": [
                11
            ],
            "runCount": [
                11
            ],
            "version": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationPendingObjectRecordsPermissions": {
            "canCreateAllRecords": [
                5
            ],
            "canDestroyAllRecords": [
                5
            ],
            "canReadAllRecords": [
                5
            ],
            "canSoftDeleteAllRecords": [
                5
            ],
            "canUpdateAllRecords": [
                5
            ],
            "objectMetadataId": [
                614
            ],
            "objectUniversalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationPendingPermissions": {
            "canAccessAllAgentChatChannels": [
                5
            ],
            "canAccessAllInboxChannels": [
                5
            ],
            "canAccessAllTools": [
                5
            ],
            "canUpdateAllSettings": [
                5
            ],
            "permissionFlagUniversalIdentifiers": [
                1
            ],
            "recordsPermissions": [
                95
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationPendingRecordsPermissions": {
            "canCreateAllRecords": [
                5
            ],
            "canDestroyAllRecords": [
                5
            ],
            "canReadAllRecords": [
                5
            ],
            "canSoftDeleteAllRecords": [
                5
            ],
            "canUpdateAllRecords": [
                5
            ],
            "objects": [
                93
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationPreferences": {
            "applicationId": [
                614
            ],
            "connectionProviders": [
                67
            ],
            "settingsMenuItems": [
                566
            ],
            "variables": [
                721
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationRegistration": {
            "createdAt": [
                243
            ],
            "galleryImagesUrls": [
                1
            ],
            "id": [
                614
            ],
            "isConfigured": [
                5
            ],
            "isListed": [
                5
            ],
            "isPreInstalled": [
                5
            ],
            "latestAvailableVersion": [
                1
            ],
            "logoUrl": [
                1
            ],
            "name": [
                1
            ],
            "oAuthClientId": [
                1
            ],
            "oAuthRedirectUris": [
                1
            ],
            "oAuthScopes": [
                1
            ],
            "ownerWorkspaceId": [
                614
            ],
            "sourcePackage": [
                1
            ],
            "sourceType": [
                98
            ],
            "universalIdentifier": [
                1
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationRegistrationSourceType": {},
        "ApplicationRegistrationStats": {
            "activeInstalls": [
                11
            ],
            "autoUpdateEnabled": [
                11
            ],
            "creditsUsedBreakdown": [
                240
            ],
            "mostInstalledVersion": [
                1
            ],
            "suspendedInstalls": [
                11
            ],
            "totalCreditsUsed": [
                7
            ],
            "versionDistribution": [
                731
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationRegistrationSummary": {
            "id": [
                614
            ],
            "latestAvailableVersion": [
                1
            ],
            "logoUrl": [
                1
            ],
            "sourceType": [
                98
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationRegistrationVariable": {
            "createdAt": [
                243
            ],
            "description": [
                1
            ],
            "id": [
                614
            ],
            "isDeprecated": [
                5
            ],
            "isFilled": [
                5
            ],
            "isRequired": [
                5
            ],
            "isSecret": [
                5
            ],
            "key": [
                1
            ],
            "options": [
                374
            ],
            "type": [
                1
            ],
            "updatedAt": [
                243
            ],
            "value": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationTokenPair": {
            "applicationAccessToken": [
                109
            ],
            "applicationRefreshToken": [
                109
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationVariable": {
            "description": [
                1
            ],
            "id": [
                614
            ],
            "isDeprecated": [
                5
            ],
            "isRequired": [
                5
            ],
            "isSecret": [
                5
            ],
            "key": [
                1
            ],
            "label": [
                1
            ],
            "options": [
                374
            ],
            "scope": [
                104
            ],
            "type": [
                1
            ],
            "value": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ApplicationVariableScope": {},
        "ApprovedAccessDomain": {
            "createdAt": [
                243
            ],
            "domain": [
                1
            ],
            "id": [
                614
            ],
            "isValidated": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "ArchiveInboxThreadInput": {
            "threadId": [
                614
            ],
            "workspaceMemberIds": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "AuthBypassProviders": {
            "google": [
                5
            ],
            "microsoft": [
                5
            ],
            "password": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "AuthProviders": {
            "google": [
                5
            ],
            "magicLink": [
                5
            ],
            "microsoft": [
                5
            ],
            "password": [
                5
            ],
            "sso": [
                541
            ],
            "__typename": [
                1
            ]
        },
        "AuthToken": {
            "expiresAt": [
                243
            ],
            "token": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AuthTokenPair": {
            "accessOrWorkspaceAgnosticToken": [
                109
            ],
            "refreshToken": [
                109
            ],
            "__typename": [
                1
            ]
        },
        "AuthTokens": {
            "tokens": [
                110
            ],
            "__typename": [
                1
            ]
        },
        "AuthorizeApp": {
            "redirectUrl": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AutocompleteResult": {
            "placeId": [
                1
            ],
            "text": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "AvailableWorkspace": {
            "displayName": [
                1
            ],
            "id": [
                614
            ],
            "inviteHash": [
                1
            ],
            "loginToken": [
                1
            ],
            "logo": [
                1
            ],
            "personalInviteToken": [
                1
            ],
            "sso": [
                540
            ],
            "workspaceUrls": [
                783
            ],
            "__typename": [
                1
            ]
        },
        "AvailableWorkspaces": {
            "availableWorkspacesForSignIn": [
                114
            ],
            "availableWorkspacesForSignUp": [
                114
            ],
            "__typename": [
                1
            ]
        },
        "AvailableWorkspacesAndAccessTokens": {
            "availableWorkspaces": [
                115
            ],
            "tokens": [
                110
            ],
            "__typename": [
                1
            ]
        },
        "AxisNameDisplay": {},
        "BarChartConfiguration": {
            "aggregateFieldMetadataId": [
                614
            ],
            "aggregateOperation": [
                31
            ],
            "axisNameDisplay": [
                117
            ],
            "color": [
                1
            ],
            "configurationType": [
                758
            ],
            "description": [
                1
            ],
            "displayDataLabel": [
                5
            ],
            "displayLegend": [
                5
            ],
            "filter": [
                374
            ],
            "firstDayOfTheWeek": [
                11
            ],
            "groupMode": [
                121
            ],
            "isCumulative": [
                5
            ],
            "layout": [
                122
            ],
            "numberFormat": [
                170
            ],
            "omitNullValues": [
                5
            ],
            "primaryAxisDateGranularity": [
                453
            ],
            "primaryAxisGroupByFieldMetadataId": [
                614
            ],
            "primaryAxisGroupBySubFieldName": [
                1
            ],
            "primaryAxisManualSortOrder": [
                1
            ],
            "primaryAxisOrderBy": [
                342
            ],
            "rangeMax": [
                7
            ],
            "rangeMin": [
                7
            ],
            "secondaryAxisGroupByDateGranularity": [
                453
            ],
            "secondaryAxisGroupByFieldMetadataId": [
                614
            ],
            "secondaryAxisGroupBySubFieldName": [
                1
            ],
            "secondaryAxisManualSortOrder": [
                1
            ],
            "secondaryAxisOrderBy": [
                342
            ],
            "splitMultiValueFields": [
                5
            ],
            "timezone": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "BarChartData": {
            "data": [
                374
            ],
            "formattedToRawLookup": [
                374
            ],
            "groupMode": [
                121
            ],
            "hasTooManyGroups": [
                5
            ],
            "indexBy": [
                1
            ],
            "keys": [
                1
            ],
            "layout": [
                122
            ],
            "series": [
                123
            ],
            "showDataLabels": [
                5
            ],
            "showLegend": [
                5
            ],
            "xAxisLabel": [
                1
            ],
            "yAxisLabel": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "BarChartDataInput": {
            "configuration": [
                374
            ],
            "objectMetadataId": [
                614
            ],
            "pageFilterValues": [
                459
            ],
            "widgetId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "BarChartGroupMode": {},
        "BarChartLayout": {},
        "BarChartSeries": {
            "key": [
                1
            ],
            "label": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "BigInt": {},
        "Billing": {
            "billingUrl": [
                1
            ],
            "isBillingEnabled": [
                5
            ],
            "stripePublishableKey": [
                1
            ],
            "trialPeriods": [
                149
            ],
            "__typename": [
                1
            ]
        },
        "BillingApplicationConnectedAccountOwner": {
            "billingSubscriptionItemId": [
                614
            ],
            "connectedAccountCount": [
                11
            ],
            "userWorkspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "BillingCreditOneTimeTopUp": {
            "hostedInvoiceUrl": [
                1
            ],
            "status": [
                128
            ],
            "__typename": [
                1
            ]
        },
        "BillingCreditOneTimeTopUpStatus": {},
        "BillingCustomer": {
            "hasPaymentMethod": [
                5
            ],
            "id": [
                614
            ],
            "stripeCustomerEmail": [
                1
            ],
            "userCreditsFallback": [
                722
            ],
            "__typename": [
                1
            ]
        },
        "BillingEndTrialPeriod": {
            "billingPortalUrl": [
                1
            ],
            "billingSubscriptions": [
                144
            ],
            "currentBillingSubscription": [
                144
            ],
            "hasPaymentMethod": [
                5
            ],
            "status": [
                584
            ],
            "__typename": [
                1
            ]
        },
        "BillingEntitlement": {
            "key": [
                132
            ],
            "value": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "BillingEntitlementKey": {},
        "BillingLicensedProduct": {
            "description": [
                1
            ],
            "images": [
                1
            ],
            "metadata": [
                141
            ],
            "name": [
                1
            ],
            "prices": [
                138
            ],
            "__typename": [
                1
            ]
        },
        "BillingPartnerCode": {
            "isEditable": [
                5
            ],
            "partnerCode": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "BillingPaymentIntent": {
            "clientSecret": [
                1
            ],
            "paymentIntentType": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "BillingPlan": {
            "baseProducts": [
                133
            ],
            "downgradePlanKeys": [
                137
            ],
            "isCheckoutDefault": [
                5
            ],
            "isSellable": [
                5
            ],
            "planKey": [
                137
            ],
            "resourceCreditProducts": [
                133
            ],
            "upgradePlanKeys": [
                137
            ],
            "__typename": [
                1
            ]
        },
        "BillingPlanKey": {},
        "BillingPriceLicensed": {
            "creditAmount": [
                7
            ],
            "isSellable": [
                5
            ],
            "recurringInterval": [
                583
            ],
            "stripePriceId": [
                1
            ],
            "unitAmount": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "BillingProduct": {
            "description": [
                1
            ],
            "images": [
                1
            ],
            "metadata": [
                141
            ],
            "name": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "BillingProductKey": {},
        "BillingProductMetadata": {
            "isLegacy": [
                1
            ],
            "planKey": [
                137
            ],
            "productKey": [
                140
            ],
            "__typename": [
                1
            ]
        },
        "BillingResourceCreditUsage": {
            "periodEnd": [
                243
            ],
            "periodStart": [
                243
            ],
            "productKey": [
                140
            ],
            "unitPriceCents": [
                7
            ],
            "userCreditsUsed": [
                7
            ],
            "workspaceCreditsExtraGranted": [
                7
            ],
            "workspaceCreditsGranted": [
                7
            ],
            "workspaceCreditsGrantedForSeats": [
                7
            ],
            "workspaceCreditsSeats": [
                11
            ],
            "workspaceCreditsTotalGranted": [
                7
            ],
            "workspaceCreditsUsed": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "BillingSession": {
            "url": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "BillingSubscription": {
            "billingSubscriptionItems": [
                146
            ],
            "cancelAt": [
                243
            ],
            "collectionMethod": [
                145
            ],
            "currentPeriodEnd": [
                243
            ],
            "hasUserCredits": [
                5
            ],
            "id": [
                614
            ],
            "interval": [
                583
            ],
            "metadata": [
                374
            ],
            "phases": [
                147
            ],
            "status": [
                584
            ],
            "__typename": [
                1
            ]
        },
        "BillingSubscriptionCollectionMethod": {},
        "BillingSubscriptionItem": {
            "applicationLogoUrl": [
                1
            ],
            "applicationName": [
                1
            ],
            "applicationPricePer": [
                63
            ],
            "billingProduct": [
                139
            ],
            "creditAmount": [
                7
            ],
            "hasReachedCurrentPeriodCap": [
                5
            ],
            "id": [
                614
            ],
            "quantity": [
                7
            ],
            "stripePriceId": [
                1
            ],
            "unitAmount": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "BillingSubscriptionSchedulePhase": {
            "end_date": [
                7
            ],
            "items": [
                148
            ],
            "start_date": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "BillingSubscriptionSchedulePhaseItem": {
            "price": [
                1
            ],
            "quantity": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "BillingTrialPeriod": {
            "duration": [
                7
            ],
            "isCreditCardRequired": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "BillingUpdate": {
            "billingSubscriptions": [
                144
            ],
            "currentBillingSubscription": [
                144
            ],
            "__typename": [
                1
            ]
        },
        "BooleanFieldComparison": {
            "is": [
                5
            ],
            "isNot": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "CalendarChannel": {
            "connectedAccount": [
                189
            ],
            "connectedAccountId": [
                614
            ],
            "contactAutoCreationPolicy": [
                153
            ],
            "createdAt": [
                243
            ],
            "excludePrivateEvents": [
                5
            ],
            "handle": [
                1
            ],
            "id": [
                614
            ],
            "isContactAutoCreationEnabled": [
                5
            ],
            "isSyncEnabled": [
                5
            ],
            "syncStage": [
                154
            ],
            "syncStageStartedAt": [
                243
            ],
            "syncStatus": [
                155
            ],
            "syncedAt": [
                243
            ],
            "throttleFailureCount": [
                7
            ],
            "updatedAt": [
                243
            ],
            "visibility": [
                156
            ],
            "__typename": [
                1
            ]
        },
        "CalendarChannelContactAutoCreationPolicy": {},
        "CalendarChannelSyncStage": {},
        "CalendarChannelSyncStatus": {},
        "CalendarChannelVisibility": {},
        "CalendarConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "CalendarEventRecurrenceFrequency": {},
        "CalendarEventRecurrenceInput": {
            "daysOfWeek": [
                160
            ],
            "endDate": [
                1
            ],
            "endOccurrenceCount": [
                11
            ],
            "frequency": [
                158
            ],
            "interval": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "CalendarEventRecurrenceWeekday": {},
        "CallRecordingSummaryConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "CallRecordingTranscriptConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "CampaignAudiencePreviewDTO": {
            "duplicateEmails": [
                11
            ],
            "globallyUnsubscribed": [
                11
            ],
            "hardSuppressed": [
                11
            ],
            "sendable": [
                11
            ],
            "topicUnsubscribed": [
                11
            ],
            "totalMembers": [
                11
            ],
            "trackingRefused": [
                11
            ],
            "withoutEmail": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "CancelMessageCampaignInput": {
            "campaignId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CancelMessageCampaignOutputDTO": {
            "campaignId": [
                1
            ],
            "canceledMessageCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "Captcha": {
            "provider": [
                167
            ],
            "siteKey": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CaptchaDriverType": {},
        "ChannelSyncSuccess": {
            "success": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "ChannelVisibilityBypassingRoles": {
            "isAdminRoleIncluded": [
                5
            ],
            "otherRoleCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "ChartNumberFormat": {},
        "ChatConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "ChatStreamCatchupChunks": {
            "chunks": [
                374
            ],
            "error": [
                173
            ],
            "maxSeq": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "ChatStreamError": {
            "code": [
                1
            ],
            "message": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ChatThreadsConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "CheckUserExist": {
            "availableWorkspacesCount": [
                7
            ],
            "exists": [
                5
            ],
            "isEmailVerified": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "ClaimableApplicationRegistration": {
            "author": [
                1
            ],
            "description": [
                1
            ],
            "id": [
                1
            ],
            "isOwned": [
                5
            ],
            "logoUrl": [
                1
            ],
            "name": [
                1
            ],
            "sourcePackage": [
                1
            ],
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ClientAiEvaluationModelConfig": {
            "dataResidency": [
                1
            ],
            "description": [
                1
            ],
            "inputCostPerMillionTokens": [
                7
            ],
            "isAvailable": [
                5
            ],
            "isDeprecated": [
                5
            ],
            "label": [
                1
            ],
            "maxCriteriaPerQuestion": [
                7
            ],
            "maxScoreLevels": [
                7
            ],
            "medianLatencyMs": [
                7
            ],
            "modelId": [
                1
            ],
            "outputCostPerMillionTokens": [
                7
            ],
            "providerLabel": [
                1
            ],
            "supportedQuestionTypes": [
                1
            ],
            "zeroDataRetention": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "ClientAiModelConfig": {
            "contextWindowTokens": [
                7
            ],
            "costPerTask": [
                7
            ],
            "dataResidency": [
                1
            ],
            "effort": [
                1
            ],
            "efforts": [
                1
            ],
            "inputCostPerMillionTokens": [
                7
            ],
            "intelligenceIndex": [
                7
            ],
            "isBenchmarkInherited": [
                5
            ],
            "isDeprecated": [
                5
            ],
            "label": [
                1
            ],
            "maxOutputTokens": [
                7
            ],
            "modelFamily": [
                433
            ],
            "modelFamilyLabel": [
                1
            ],
            "modelId": [
                1
            ],
            "nativeCapabilities": [
                435
            ],
            "outputCostPerMillionTokens": [
                7
            ],
            "outputTokensPerSecond": [
                7
            ],
            "providerLabel": [
                1
            ],
            "providerName": [
                1
            ],
            "sdkPackage": [
                1
            ],
            "zeroDataRetention": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "ClientAiModelTierConfig": {
            "isZeroDataRetentionRequired": [
                5
            ],
            "modelId": [
                1
            ],
            "requiredDataResidencyRegion": [
                1
            ],
            "tier": [
                39
            ],
            "__typename": [
                1
            ]
        },
        "ClientConfig": {
            "aiEvaluationModels": [
                177
            ],
            "aiModelTiers": [
                179
            ],
            "aiModels": [
                178
            ],
            "allowRequestsToTwentyIcons": [
                5
            ],
            "analyticsEnabled": [
                5
            ],
            "api": [
                46
            ],
            "appVersion": [
                1
            ],
            "authProviders": [
                108
            ],
            "billing": [
                125
            ],
            "calendarBookingPageId": [
                1
            ],
            "canManageFeatureFlags": [
                5
            ],
            "captcha": [
                166
            ],
            "defaultSubdomain": [
                1
            ],
            "enterpriseInstanceType": [
                1
            ],
            "frontDomain": [
                1
            ],
            "isAttachmentPreviewEnabled": [
                5
            ],
            "isClickHouseConfigured": [
                5
            ],
            "isCloudflareIntegrationEnabled": [
                5
            ],
            "isCompanyEnrichmentEnabled": [
                5
            ],
            "isConfigVariablesInDbEnabled": [
                5
            ],
            "isCookieSessionEnabled": [
                5
            ],
            "isEmailVerificationRequired": [
                5
            ],
            "isEmailingDomainInDemoMode": [
                5
            ],
            "isGoogleCalendarEnabled": [
                5
            ],
            "isGoogleMessagingEnabled": [
                5
            ],
            "isImapSmtpCaldavEnabled": [
                5
            ],
            "isMicrosoftCalendarEnabled": [
                5
            ],
            "isMicrosoftMessagingEnabled": [
                5
            ],
            "isMultiWorkspaceEnabled": [
                5
            ],
            "isOnboardingAiChatEnabled": [
                5
            ],
            "isWorkspaceSchemaDDLLocked": [
                5
            ],
            "maintenance": [
                181
            ],
            "publicFeatureFlags": [
                492
            ],
            "publicFunctionDomain": [
                1
            ],
            "sentry": [
                561
            ],
            "serverUrl": [
                1
            ],
            "signInPrefilled": [
                5
            ],
            "support": [
                585
            ],
            "webPushVapidPublicKey": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ClientConfigMaintenanceMode": {
            "endAt": [
                243
            ],
            "link": [
                1
            ],
            "startAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "CollectionHash": {
            "collectionName": [
                43
            ],
            "hash": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CommandMenuItem": {
            "applicationId": [
                614
            ],
            "availabilityCoreObjectName": [
                1
            ],
            "availabilityNativePageKey": [
                1
            ],
            "availabilityObjectMetadataId": [
                614
            ],
            "availabilityType": [
                184
            ],
            "conditionalAvailability": [
                374
            ],
            "conditionalAvailabilityExpression": [
                1
            ],
            "conditionalPinned": [
                374
            ],
            "conditionalPinnedExpression": [
                1
            ],
            "coreWorkflowVersionId": [
                614
            ],
            "createdAt": [
                243
            ],
            "engineComponentKey": [
                279
            ],
            "frontComponent": [
                324
            ],
            "frontComponentId": [
                614
            ],
            "hotKeys": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isPinned": [
                5
            ],
            "label": [
                1
            ],
            "navigationTargetObjectMetadataId": [
                614
            ],
            "pageLayoutId": [
                614
            ],
            "payload": [
                185
            ],
            "position": [
                7
            ],
            "shortLabel": [
                1
            ],
            "universalIdentifier": [
                614
            ],
            "updatedAt": [
                243
            ],
            "workflowVersionId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CommandMenuItemAvailabilityType": {},
        "CommandMenuItemPayload": {
            "on_ObjectMetadataCommandMenuItemPayload": [
                445
            ],
            "on_PathCommandMenuItemPayload": [
                477
            ],
            "__typename": [
                1
            ]
        },
        "CompiledEmailDocumentHtml": {
            "html": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CompleteApplicationFileUploadsResult": {
            "errors": [
                77
            ],
            "files": [
                315
            ],
            "__typename": [
                1
            ]
        },
        "ConnectApplicationWithApiKeyInput": {
            "apiKey": [
                1
            ],
            "applicationId": [
                614
            ],
            "providerName": [
                1
            ],
            "reconnectingConnectedAccountId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ConnectedAccountPublicDTO": {
            "applicationId": [
                614
            ],
            "archivedAt": [
                243
            ],
            "authFailedAt": [
                243
            ],
            "authFailedReason": [
                1
            ],
            "connectionParameters": [
                494
            ],
            "connectionProviderId": [
                614
            ],
            "createdAt": [
                243
            ],
            "handle": [
                1
            ],
            "handleAliases": [
                1
            ],
            "id": [
                614
            ],
            "lastCredentialsRefreshedAt": [
                243
            ],
            "lastSignedInAt": [
                243
            ],
            "name": [
                1
            ],
            "provider": [
                1
            ],
            "scope": [
                190
            ],
            "scopes": [
                1
            ],
            "updatedAt": [
                243
            ],
            "userWorkspaceId": [
                614
            ],
            "visibility": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ConnectedAccountScope": {},
        "ConnectedImapSmtpCaldavAccount": {
            "connectionParameters": [
                349
            ],
            "handle": [
                1
            ],
            "id": [
                614
            ],
            "provider": [
                1
            ],
            "userWorkspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ConnectionCheckResult": {
            "connectedAccountId": [
                614
            ],
            "result": [
                82
            ],
            "__typename": [
                1
            ]
        },
        "ConnectionCursor": {},
        "ConnectionParametersInput": {
            "connectionSecurity": [
                270
            ],
            "host": [
                1
            ],
            "password": [
                1
            ],
            "port": [
                7
            ],
            "username": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ConnectionProviderScope": {},
        "CreateAgentChatChannelInput": {
            "color": [
                1
            ],
            "icon": [
                1
            ],
            "name": [
                1
            ],
            "roleIds": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateAgentInput": {
            "avatarColor": [
                1
            ],
            "avatarFace": [
                1
            ],
            "avatarShape": [
                1
            ],
            "description": [
                1
            ],
            "icon": [
                1
            ],
            "isPrivate": [
                5
            ],
            "label": [
                1
            ],
            "modelConfiguration": [
                374
            ],
            "modelId": [
                1
            ],
            "name": [
                1
            ],
            "prompt": [
                1
            ],
            "responseFormat": [
                374
            ],
            "roleId": [
                614
            ],
            "triggers": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "CreateApiKeyInput": {
            "expiresAt": [
                1
            ],
            "name": [
                1
            ],
            "revokedAt": [
                1
            ],
            "roleId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateAppMessageChannelInput": {
            "connectedAccountId": [
                614
            ],
            "displayName": [
                1
            ],
            "handle": [
                1
            ],
            "messagingProviderUniversalIdentifier": [
                614
            ],
            "participantHandleFieldUniversalIdentifier": [
                614
            ],
            "visibility": [
                413
            ],
            "__typename": [
                1
            ]
        },
        "CreateApplicationFileUploadsResult": {
            "errors": [
                78
            ],
            "targets": [
                80
            ],
            "__typename": [
                1
            ]
        },
        "CreateApplicationRegistration": {
            "applicationRegistration": [
                97
            ],
            "clientSecret": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CreateApplicationRegistrationInput": {
            "name": [
                1
            ],
            "oAuthRedirectUris": [
                1
            ],
            "oAuthScopes": [
                1
            ],
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CreateApprovedAccessDomainInput": {
            "domain": [
                1
            ],
            "email": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CreateCalendarEventInput": {
            "addConferencing": [
                5
            ],
            "attendees": [
                1
            ],
            "connectedAccountId": [
                1
            ],
            "description": [
                1
            ],
            "endsAt": [
                1
            ],
            "isFullDay": [
                5
            ],
            "location": [
                1
            ],
            "recurrence": [
                159
            ],
            "sendInvitations": [
                5
            ],
            "startsAt": [
                1
            ],
            "timeZone": [
                1
            ],
            "title": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CreateCalendarEventOutput": {
            "calendarEventId": [
                1
            ],
            "conferenceLink": [
                1
            ],
            "error": [
                1
            ],
            "iCalUid": [
                1
            ],
            "success": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "CreateCommandMenuItemInput": {
            "availabilityCoreObjectName": [
                1
            ],
            "availabilityNativePageKey": [
                1
            ],
            "availabilityObjectMetadataId": [
                614
            ],
            "availabilityType": [
                184
            ],
            "conditionalAvailabilityExpression": [
                1
            ],
            "conditionalPinnedExpression": [
                1
            ],
            "coreWorkflowVersionId": [
                614
            ],
            "engineComponentKey": [
                279
            ],
            "frontComponentId": [
                614
            ],
            "hotKeys": [
                1
            ],
            "icon": [
                1
            ],
            "isPinned": [
                5
            ],
            "label": [
                1
            ],
            "navigationTargetObjectMetadataId": [
                614
            ],
            "pageLayoutId": [
                614
            ],
            "payload": [
                374
            ],
            "position": [
                7
            ],
            "shortLabel": [
                1
            ],
            "workflowVersionId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateEmailGroupChannelInput": {
            "displayName": [
                1
            ],
            "handle": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CreateEmailGroupChannelOutput": {
            "forwardingAddress": [
                1
            ],
            "messageChannel": [
                407
            ],
            "__typename": [
                1
            ]
        },
        "CreateEmailingDomainInput": {
            "domain": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CreateFieldInput": {
            "defaultValue": [
                374
            ],
            "description": [
                1
            ],
            "formula": [
                374
            ],
            "icon": [
                1
            ],
            "isActive": [
                5
            ],
            "isAuditLogged": [
                5
            ],
            "isLabelSyncedWithName": [
                5
            ],
            "isNullable": [
                5
            ],
            "isRemoteCreation": [
                5
            ],
            "isSearchable": [
                5
            ],
            "isSystem": [
                5
            ],
            "isUIEditable": [
                5
            ],
            "isUIReadOnly": [
                5
            ],
            "isUnique": [
                5
            ],
            "label": [
                1
            ],
            "morphRelationsCreationPayload": [
                374
            ],
            "name": [
                1
            ],
            "objectMetadataId": [
                614
            ],
            "options": [
                374
            ],
            "relationCreationPayload": [
                374
            ],
            "settings": [
                374
            ],
            "type": [
                310
            ],
            "__typename": [
                1
            ]
        },
        "CreateFrontComponentInput": {
            "builtComponentChecksum": [
                1
            ],
            "builtComponentPath": [
                1
            ],
            "componentName": [
                1
            ],
            "description": [
                1
            ],
            "id": [
                614
            ],
            "name": [
                1
            ],
            "sourceComponentPath": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CreateIndexFieldInput": {
            "fieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CreateIndexInput": {
            "fields": [
                212
            ],
            "indexType": [
                367
            ],
            "objectMetadataId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateLogicFunctionFromSourceInput": {
            "cronTriggerSettings": [
                374
            ],
            "databaseEventTriggerSettings": [
                374
            ],
            "description": [
                1
            ],
            "httpRouteTriggerSettings": [
                374
            ],
            "id": [
                614
            ],
            "name": [
                1
            ],
            "serverRouteTriggerSettings": [
                374
            ],
            "source": [
                374
            ],
            "timeoutSeconds": [
                7
            ],
            "toolTriggerSettings": [
                374
            ],
            "universalIdentifier": [
                614
            ],
            "workflowActionTriggerSettings": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "CreateMcpServerInput": {
            "connectionProviderId": [
                614
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "label": [
                1
            ],
            "name": [
                1
            ],
            "signInScope": [
                195
            ],
            "url": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CreateMessageSuppressionInput": {
            "emailAddress": [
                1
            ],
            "unsubscribeTopicId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateNavigationMenuItemInput": {
            "agentChatChannelId": [
                614
            ],
            "agentId": [
                614
            ],
            "builtInSectionKey": [
                1
            ],
            "color": [
                1
            ],
            "conditionalAvailability": [
                374
            ],
            "folderId": [
                614
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "inboxChannelId": [
                614
            ],
            "link": [
                1
            ],
            "name": [
                1
            ],
            "nativePageKey": [
                1
            ],
            "pageLayoutId": [
                614
            ],
            "parentId": [
                614
            ],
            "position": [
                7
            ],
            "targetObjectMetadataId": [
                614
            ],
            "targetRecordId": [
                614
            ],
            "type": [
                437
            ],
            "userWorkspaceId": [
                614
            ],
            "viewId": [
                614
            ],
            "visibleItemLimit": [
                11
            ],
            "workflowId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateObjectInput": {
            "color": [
                1
            ],
            "description": [
                1
            ],
            "icon": [
                1
            ],
            "isLabelSyncedWithName": [
                5
            ],
            "isRemote": [
                5
            ],
            "labelPlural": [
                1
            ],
            "labelSingular": [
                1
            ],
            "namePlural": [
                1
            ],
            "nameSingular": [
                1
            ],
            "primaryKeyColumnType": [
                1
            ],
            "primaryKeyFieldMetadataSettings": [
                374
            ],
            "shortcut": [
                1
            ],
            "skipNameField": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "CreateOneFieldMetadataInput": {
            "field": [
                210
            ],
            "__typename": [
                1
            ]
        },
        "CreateOneIndexInput": {
            "index": [
                213
            ],
            "__typename": [
                1
            ]
        },
        "CreateOneObjectInput": {
            "object": [
                218
            ],
            "__typename": [
                1
            ]
        },
        "CreatePageLayoutInput": {
            "name": [
                1
            ],
            "objectMetadataId": [
                614
            ],
            "type": [
                469
            ],
            "__typename": [
                1
            ]
        },
        "CreatePageLayoutTabInput": {
            "conditionalAvailability": [
                374
            ],
            "layoutMode": [
                468
            ],
            "pageLayoutId": [
                614
            ],
            "position": [
                7
            ],
            "title": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CreatePageLayoutWidgetInput": {
            "conditionalAvailability": [
                374
            ],
            "configuration": [
                374
            ],
            "objectMetadataId": [
                614
            ],
            "pageLayoutTabId": [
                614
            ],
            "position": [
                374
            ],
            "title": [
                1
            ],
            "type": [
                759
            ],
            "__typename": [
                1
            ]
        },
        "CreateRecordExportInput": {
            "fieldMetadataIds": [
                614
            ],
            "filter": [
                374
            ],
            "objectMetadataId": [
                614
            ],
            "orderBy": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "CreateRelatedRecordPathInput": {
            "firstFieldMetadataId": [
                614
            ],
            "isInherent": [
                5
            ],
            "objectMetadataId": [
                614
            ],
            "secondFieldMetadataId": [
                614
            ],
            "thirdFieldMetadataId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateRoleInput": {
            "canAccessAllAgentChatChannels": [
                5
            ],
            "canAccessAllInboxChannels": [
                5
            ],
            "canAccessAllTools": [
                5
            ],
            "canBeAssignedToAgents": [
                5
            ],
            "canBeAssignedToApiKeys": [
                5
            ],
            "canBeAssignedToUsers": [
                5
            ],
            "canDestroyAllObjectRecords": [
                5
            ],
            "canReadAllObjectRecords": [
                5
            ],
            "canSoftDeleteAllObjectRecords": [
                5
            ],
            "canUpdateAllObjectRecords": [
                5
            ],
            "canUpdateAllSettings": [
                5
            ],
            "description": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                1
            ],
            "label": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CreateSkillInput": {
            "content": [
                1
            ],
            "description": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "label": [
                1
            ],
            "name": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CreateUnsubscribeTopicInput": {
            "description": [
                1
            ],
            "name": [
                1
            ],
            "visibility": [
                618
            ],
            "__typename": [
                1
            ]
        },
        "CreateUsageLimitInput": {
            "burstValue": [
                124
            ],
            "limitKind": [
                1
            ],
            "limitValue": [
                124
            ],
            "operationType": [
                709
            ],
            "periodCount": [
                11
            ],
            "periodUnit": [
                1
            ],
            "resourceType": [
                716
            ],
            "spenderId": [
                1
            ],
            "spenderType": [
                1
            ],
            "unit": [
                718
            ],
            "__typename": [
                1
            ]
        },
        "CreateValidationRuleInput": {
            "description": [
                1
            ],
            "errorFieldMetadataId": [
                614
            ],
            "expression": [
                1
            ],
            "icon": [
                1
            ],
            "isActive": [
                5
            ],
            "message": [
                1
            ],
            "name": [
                1
            ],
            "objectMetadataId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateViewFieldGroupInput": {
            "id": [
                614
            ],
            "isCollapsedByDefault": [
                5
            ],
            "isVisible": [
                5
            ],
            "name": [
                1
            ],
            "position": [
                7
            ],
            "viewId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateViewFieldInput": {
            "aggregateOperation": [
                31
            ],
            "conditionalAvailability": [
                374
            ],
            "fieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "isCanonical": [
                5
            ],
            "isVisible": [
                5
            ],
            "label": [
                1
            ],
            "position": [
                7
            ],
            "relationScope": [
                742
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "size": [
                7
            ],
            "viewFieldGroupId": [
                614
            ],
            "viewId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateViewFilterGroupInput": {
            "id": [
                614
            ],
            "logicalOperator": [
                747
            ],
            "parentViewFilterGroupId": [
                614
            ],
            "positionInViewFilterGroup": [
                7
            ],
            "viewId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateViewFilterInput": {
            "fieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "operand": [
                748
            ],
            "positionInViewFilterGroup": [
                7
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "value": [
                374
            ],
            "viewFilterGroupId": [
                614
            ],
            "viewId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateViewGroupInput": {
            "fieldValue": [
                1
            ],
            "id": [
                614
            ],
            "isVisible": [
                5
            ],
            "position": [
                7
            ],
            "viewId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateViewInput": {
            "anyFieldFilterValue": [
                1
            ],
            "calendarEndFieldMetadataId": [
                614
            ],
            "calendarFieldMetadataId": [
                614
            ],
            "calendarLayout": [
                733
            ],
            "groupLoadLimit": [
                11
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isCompact": [
                5
            ],
            "isPrivate": [
                5
            ],
            "kanbanAggregateOperation": [
                31
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                614
            ],
            "kanbanColumnWidth": [
                11
            ],
            "key": [
                750
            ],
            "listPinnedFieldMetadataId": [
                614
            ],
            "mainGroupByFieldMetadataId": [
                614
            ],
            "name": [
                1
            ],
            "objectMetadataId": [
                614
            ],
            "openRecordIn": [
                751
            ],
            "position": [
                7
            ],
            "presetFilter": [
                752
            ],
            "shouldDisplayGroupsAsTabs": [
                5
            ],
            "shouldHideEmptyGroups": [
                5
            ],
            "type": [
                755
            ],
            "__typename": [
                1
            ]
        },
        "CreateViewSortInput": {
            "direction": [
                754
            ],
            "fieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "viewId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "CreateWebhookInput": {
            "description": [
                1
            ],
            "id": [
                614
            ],
            "operations": [
                1
            ],
            "roleId": [
                614
            ],
            "secret": [
                1
            ],
            "targetUrl": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "CreditUsedItem": {
            "creditsUsed": [
                7
            ],
            "icon": [
                1
            ],
            "label": [
                1
            ],
            "operation": [
                709
            ],
            "resource": [
                716
            ],
            "__typename": [
                1
            ]
        },
        "CursorPaging": {
            "after": [
                193
            ],
            "before": [
                193
            ],
            "first": [
                11
            ],
            "last": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "DatabaseEventAction": {},
        "DateTime": {},
        "DeleteApprovedAccessDomainInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DeleteOneFieldInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DeleteOneIndexInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DeleteOneObjectInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DeleteSso": {
            "identityProviderId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DeleteSsoInput": {
            "identityProviderId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DeleteTwoFactorAuthenticationMethod": {
            "success": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "DeleteViewFieldGroupInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DeleteViewFieldInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DeleteViewFilterInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DeleteViewGroupInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DeleteViewSortInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DeletedWorkspaceMember": {
            "avatarUrl": [
                1
            ],
            "id": [
                614
            ],
            "name": [
                327
            ],
            "userEmail": [
                1
            ],
            "userWorkspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DestroyViewFieldGroupInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DestroyViewFieldInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DestroyViewFilterInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DestroyViewGroupInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DestroyViewSortInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "DevelopmentApplication": {
            "id": [
                1
            ],
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "DomainRecord": {
            "key": [
                1
            ],
            "status": [
                1
            ],
            "type": [
                1
            ],
            "validationType": [
                1
            ],
            "value": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "DomainValidRecords": {
            "domain": [
                1
            ],
            "id": [
                614
            ],
            "isCustomDomainEnabled": [
                5
            ],
            "records": [
                263
            ],
            "__typename": [
                1
            ]
        },
        "DuplicatedDashboard": {
            "createdAt": [
                1
            ],
            "id": [
                614
            ],
            "pageLayoutId": [
                614
            ],
            "position": [
                7
            ],
            "title": [
                1
            ],
            "updatedAt": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "DuplicatedMessageList": {
            "createdAt": [
                1
            ],
            "description": [
                1
            ],
            "id": [
                614
            ],
            "memberCount": [
                7
            ],
            "name": [
                1
            ],
            "position": [
                7
            ],
            "updatedAt": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "EditSso": {
            "id": [
                614
            ],
            "issuer": [
                1
            ],
            "name": [
                1
            ],
            "status": [
                542
            ],
            "type": [
                344
            ],
            "__typename": [
                1
            ]
        },
        "EditSsoInput": {
            "id": [
                614
            ],
            "status": [
                542
            ],
            "__typename": [
                1
            ]
        },
        "EmailAccountConnectionParameters": {
            "CALDAV": [
                194
            ],
            "IMAP": [
                194
            ],
            "SMTP": [
                194
            ],
            "name": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "EmailConnectionSecurity": {},
        "EmailPasswordResetLink": {
            "success": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "EmailThreadConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "EmailingDomain": {
            "createdAt": [
                243
            ],
            "domain": [
                1
            ],
            "id": [
                614
            ],
            "status": [
                274
            ],
            "tenantStatus": [
                275
            ],
            "unsubscribeHostnameStatus": [
                616
            ],
            "updatedAt": [
                243
            ],
            "verificationRecords": [
                728
            ],
            "verifiedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "EmailingDomainStatus": {},
        "EmailingDomainTenantStatus": {},
        "EmailsConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "EmitAppEventInput": {
            "event": [
                1
            ],
            "eventUniversalIdentifier": [
                1
            ],
            "id": [
                1
            ],
            "properties": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "EmitAppEventOutput": {
            "id": [
                1
            ],
            "occurredAt": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "EngineComponentKey": {},
        "EnqueueJobInput": {
            "delayMs": [
                11
            ],
            "jobId": [
                1
            ],
            "logicFunctionUniversalIdentifier": [
                1
            ],
            "payload": [
                374
            ],
            "retryLimit": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "EnqueueJobItemInput": {
            "jobId": [
                1
            ],
            "payload": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "EnqueueJobResult": {
            "enqueued": [
                5
            ],
            "jobId": [
                1
            ],
            "logicFunctionUniversalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "EnqueueJobsInput": {
            "delayMs": [
                11
            ],
            "jobs": [
                281
            ],
            "limiter": [
                284
            ],
            "logicFunctionUniversalIdentifier": [
                1
            ],
            "payloads": [
                374
            ],
            "retryLimit": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "EnqueueJobsLimiterInput": {
            "durationMs": [
                11
            ],
            "max": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "EnqueueJobsResult": {
            "availableBytes": [
                7
            ],
            "enqueued": [
                5
            ],
            "enqueuedJobsCount": [
                11
            ],
            "jobIds": [
                1
            ],
            "jobs": [
                286
            ],
            "logicFunctionUniversalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "EnqueuedJob": {
            "jobId": [
                1
            ],
            "scheduledAt": [
                7
            ],
            "sizeBytes": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "EnterpriseLicenseInfoDTO": {
            "expiresAt": [
                243
            ],
            "isValid": [
                5
            ],
            "licensee": [
                1
            ],
            "subscriptionId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "EnterpriseSubscriptionStatusDTO": {
            "cancelAt": [
                243
            ],
            "currentPeriodEnd": [
                243
            ],
            "expiresAt": [
                243
            ],
            "isCancellationScheduled": [
                5
            ],
            "licensee": [
                1
            ],
            "status": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "EventLogDateRangeInput": {
            "end": [
                243
            ],
            "start": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "EventLogFieldFilterInput": {
            "field": [
                1
            ],
            "operand": [
                291
            ],
            "values": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "EventLogFilterOperand": {},
        "EventLogFiltersInput": {
            "dateRange": [
                289
            ],
            "eventType": [
                1
            ],
            "fieldFilters": [
                290
            ],
            "objectMetadataId": [
                1
            ],
            "recordId": [
                1
            ],
            "userWorkspaceId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "EventLogPageInfo": {
            "endCursor": [
                1
            ],
            "hasNextPage": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "EventLogQueryInput": {
            "after": [
                1
            ],
            "filters": [
                292
            ],
            "first": [
                11
            ],
            "table": [
                297
            ],
            "__typename": [
                1
            ]
        },
        "EventLogQueryResult": {
            "pageInfo": [
                293
            ],
            "records": [
                296
            ],
            "totalCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "EventLogRecord": {
            "event": [
                1
            ],
            "isCustom": [
                5
            ],
            "objectMetadataId": [
                1
            ],
            "properties": [
                374
            ],
            "recordId": [
                1
            ],
            "timestamp": [
                243
            ],
            "userId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "EventLogTable": {},
        "EventMetadata": {
            "applicationId": [
                614
            ],
            "description": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "label": [
                1
            ],
            "name": [
                1
            ],
            "schema": [
                374
            ],
            "universalIdentifier": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "EventSubscription": {
            "eventStreamId": [
                1
            ],
            "metadataEvents": [
                422
            ],
            "objectRecordEventsWithQueryIds": [
                452
            ],
            "queueJobEvents": [
                377
            ],
            "__typename": [
                1
            ]
        },
        "ExecuteOneLogicFunctionInput": {
            "id": [
                614
            ],
            "payload": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "ExportQueryResultsInput": {
            "query": [
                1
            ],
            "variables": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "FeatureFlag": {
            "key": [
                303
            ],
            "value": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "FeatureFlagKey": {},
        "Field": {
            "applicationId": [
                614
            ],
            "createdAt": [
                243
            ],
            "defaultValue": [
                374
            ],
            "description": [
                1
            ],
            "disabledFieldPermissionActions": [
                1
            ],
            "formula": [
                374
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isAuditLogged": [
                5
            ],
            "isLabelSyncedWithName": [
                5
            ],
            "isNullable": [
                5
            ],
            "isSearchable": [
                5
            ],
            "isSystem": [
                5
            ],
            "isSystemSideEffect": [
                5
            ],
            "isUIEditable": [
                5
            ],
            "isUIReadOnly": [
                5
            ],
            "isUnique": [
                5
            ],
            "label": [
                1
            ],
            "morphId": [
                614
            ],
            "morphRelations": [
                513
            ],
            "name": [
                1
            ],
            "object": [
                439
            ],
            "objectMetadataId": [
                614
            ],
            "options": [
                374
            ],
            "relation": [
                513
            ],
            "settings": [
                374
            ],
            "type": [
                310
            ],
            "universalIdentifier": [
                1
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "FieldConfiguration": {
            "configurationType": [
                758
            ],
            "fieldDisplayMode": [
                307
            ],
            "fieldMetadataId": [
                1
            ],
            "isUIEditable": [
                5
            ],
            "nestedRelationFieldMetadataId": [
                1
            ],
            "viewId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "FieldConnection": {
            "edges": [
                308
            ],
            "pageInfo": [
                460
            ],
            "__typename": [
                1
            ]
        },
        "FieldDisplayMode": {},
        "FieldEdge": {
            "cursor": [
                193
            ],
            "node": [
                304
            ],
            "__typename": [
                1
            ]
        },
        "FieldFilter": {
            "and": [
                309
            ],
            "id": [
                615
            ],
            "isActive": [
                151
            ],
            "isSystem": [
                151
            ],
            "isUIEditable": [
                151
            ],
            "isUIReadOnly": [
                151
            ],
            "objectMetadataId": [
                615
            ],
            "or": [
                309
            ],
            "__typename": [
                1
            ]
        },
        "FieldMetadataType": {},
        "FieldPermission": {
            "canReadFieldValue": [
                5
            ],
            "canUpdateFieldValue": [
                5
            ],
            "fieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "objectMetadataId": [
                614
            ],
            "roleId": [
                614
            ],
            "rowLevelPermissionPredicateGroupId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "FieldPermissionInput": {
            "canReadFieldValue": [
                5
            ],
            "canUpdateFieldValue": [
                5
            ],
            "fieldMetadataId": [
                614
            ],
            "objectMetadataId": [
                614
            ],
            "rowLevelPermissionPredicateGroupId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "FieldRichTextConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "FieldsConfiguration": {
            "configurationType": [
                758
            ],
            "newFieldDefaultVisibility": [
                5
            ],
            "shouldAllowUserToSeeHiddenFields": [
                5
            ],
            "viewId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "File": {
            "createdAt": [
                243
            ],
            "id": [
                614
            ],
            "path": [
                1
            ],
            "size": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "FileAttachmentInput": {
            "filename": [
                1
            ],
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "FileFolder": {},
        "FileUploadTarget": {
            "contentType": [
                1
            ],
            "expiresAt": [
                243
            ],
            "fileId": [
                614
            ],
            "uploadUrl": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "FileWithSignedUrl": {
            "createdAt": [
                243
            ],
            "id": [
                614
            ],
            "path": [
                1
            ],
            "size": [
                7
            ],
            "url": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "FilesConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "FindAvailableSSOIDP": {
            "id": [
                614
            ],
            "issuer": [
                1
            ],
            "name": [
                1
            ],
            "status": [
                542
            ],
            "type": [
                344
            ],
            "workspace": [
                780
            ],
            "__typename": [
                1
            ]
        },
        "FindMessageSuppressionsInput": {
            "limit": [
                11
            ],
            "offset": [
                11
            ],
            "reason": [
                420
            ],
            "searchTerm": [
                1
            ],
            "unsubscribeTopicId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "FormFieldConfiguration": {
            "configurationType": [
                758
            ],
            "fieldMetadataId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "FrontComponent": {
            "applicationFunctionsBaseUrl": [
                1
            ],
            "applicationGrantedCapabilities": [
                1
            ],
            "applicationGrantedIframeMediaPermissions": [
                346
            ],
            "applicationId": [
                614
            ],
            "applicationName": [
                1
            ],
            "applicationTokenPair": [
                102
            ],
            "applicationVariables": [
                374
            ],
            "builtComponentChecksum": [
                1
            ],
            "builtComponentPath": [
                1
            ],
            "componentName": [
                1
            ],
            "createdAt": [
                243
            ],
            "description": [
                1
            ],
            "frontComponentSharedDependenciesChecksum": [
                1
            ],
            "id": [
                614
            ],
            "isHeadless": [
                5
            ],
            "name": [
                1
            ],
            "sourceComponentPath": [
                1
            ],
            "universalIdentifier": [
                614
            ],
            "updatedAt": [
                243
            ],
            "usesSdkClient": [
                5
            ],
            "widgetAvailability": [
                326
            ],
            "__typename": [
                1
            ]
        },
        "FrontComponentConfiguration": {
            "configurationType": [
                758
            ],
            "frontComponentId": [
                614
            ],
            "headerCommandMenuItemUniversalIdentifiers": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "FrontComponentWidgetAvailability": {
            "objectMetadataId": [
                614
            ],
            "pageLayoutType": [
                469
            ],
            "__typename": [
                1
            ]
        },
        "FullName": {
            "firstName": [
                1
            ],
            "lastName": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "GenerateInput": {
            "input": [
                535
            ],
            "instructions": [
                1
            ],
            "modelId": [
                1
            ],
            "responseFormat": [
                374
            ],
            "runId": [
                614
            ],
            "scope": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "GenerateResult": {
            "error": [
                1
            ],
            "object": [
                374
            ],
            "runId": [
                614
            ],
            "success": [
                5
            ],
            "text": [
                1
            ],
            "usage": [
                40
            ],
            "__typename": [
                1
            ]
        },
        "GetApiKeyInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "GetAuthorizationUrlForSSO": {
            "authorizationURL": [
                1
            ],
            "id": [
                614
            ],
            "type": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "GetAuthorizationUrlForSSOInput": {
            "identityProviderId": [
                614
            ],
            "workspaceInviteHash": [
                1
            ],
            "workspacePersonalInviteToken": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "GettingStartedProgress": {
            "completedStepActionKeys": [
                334
            ],
            "isHidden": [
                5
            ],
            "selectedStepActionKey": [
                334
            ],
            "snoozedUntil": [
                1
            ],
            "steps": [
                335
            ],
            "__typename": [
                1
            ]
        },
        "GettingStartedStepActionKey": {},
        "GettingStartedStepDefinition": {
            "actionKey": [
                334
            ],
            "description": [
                1
            ],
            "doneChatThreadId": [
                1
            ],
            "doneDescription": [
                1
            ],
            "doneTitle": [
                1
            ],
            "doneWorkflowId": [
                1
            ],
            "icon": [
                1
            ],
            "iconColor": [
                1
            ],
            "kind": [
                336
            ],
            "prompt": [
                1
            ],
            "promptLabel": [
                1
            ],
            "title": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "GettingStartedStepKind": {},
        "GettingStartedWorkflow": {
            "versionId": [
                1
            ],
            "workflowId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "GettingStartedWorkflowPreview": {
            "actions": [
                339
            ],
            "stepActionKey": [
                334
            ],
            "trigger": [
                340
            ],
            "__typename": [
                1
            ]
        },
        "GettingStartedWorkflowPreviewAction": {
            "title": [
                1
            ],
            "type": [
                760
            ],
            "__typename": [
                1
            ]
        },
        "GettingStartedWorkflowPreviewTrigger": {
            "databaseEventAction": [
                1
            ],
            "title": [
                1
            ],
            "type": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "GrantApplicationCapabilitiesInput": {
            "applicationId": [
                614
            ],
            "capabilities": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "GraphOrderBy": {},
        "GridPosition": {
            "column": [
                7
            ],
            "columnSpan": [
                7
            ],
            "row": [
                7
            ],
            "rowSpan": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "IdentityProviderType": {},
        "IframeConfiguration": {
            "configurationType": [
                758
            ],
            "url": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "IframeMediaPermission": {
            "camera": [
                5
            ],
            "microphone": [
                5
            ],
            "origin": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "IframeMediaPermissionInput": {
            "camera": [
                5
            ],
            "microphone": [
                5
            ],
            "origin": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ImapSmtpCaldavConnectionSuccess": {
            "connectedAccountId": [
                1
            ],
            "success": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "ImapSmtpCaldavPublicConnectionParameters": {
            "CALDAV": [
                350
            ],
            "IMAP": [
                350
            ],
            "SMTP": [
                350
            ],
            "name": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ImapSmtpCaldavPublicConnectionParams": {
            "connectionSecurity": [
                270
            ],
            "host": [
                1
            ],
            "port": [
                7
            ],
            "username": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "Impersonate": {
            "loginToken": [
                109
            ],
            "workspace": [
                784
            ],
            "__typename": [
                1
            ]
        },
        "InboxAttention": {
            "channels": [
                356
            ],
            "directMessages": [
                357
            ],
            "total": [
                353
            ],
            "triage": [
                353
            ],
            "triageCounts": [
                362
            ],
            "__typename": [
                1
            ]
        },
        "InboxAttentionCount": {
            "count": [
                11
            ],
            "level": [
                354
            ],
            "__typename": [
                1
            ]
        },
        "InboxAttentionLevel": {},
        "InboxAttentionPreferences": {
            "member": [
                358
            ],
            "__typename": [
                1
            ]
        },
        "InboxChannelAttention": {
            "channelId": [
                614
            ],
            "count": [
                11
            ],
            "level": [
                354
            ],
            "__typename": [
                1
            ]
        },
        "InboxDirectMessageAttention": {
            "level": [
                354
            ],
            "threadId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "InboxPreference": {
            "badge": [
                354
            ],
            "key": [
                360
            ],
            "push": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "InboxPreferenceInput": {
            "badge": [
                354
            ],
            "key": [
                360
            ],
            "push": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "InboxPreferenceKey": {},
        "InboxThreadRecordInput": {
            "objectNameSingular": [
                1
            ],
            "recordId": [
                614
            ],
            "threadId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "InboxTriageCounts": {
            "assignedCount": [
                11
            ],
            "assignedToMeCount": [
                11
            ],
            "mentionedCount": [
                11
            ],
            "needsInputCount": [
                11
            ],
            "openCount": [
                11
            ],
            "unassignedCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "Index": {
            "applicationId": [
                614
            ],
            "createdAt": [
                243
            ],
            "id": [
                614
            ],
            "indexFieldMetadataList": [
                365
            ],
            "indexType": [
                367
            ],
            "indexWhereClause": [
                1
            ],
            "isCustom": [
                5
            ],
            "isSystemSideEffect": [
                5
            ],
            "isUnique": [
                5
            ],
            "name": [
                1
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "IndexEdge": {
            "cursor": [
                193
            ],
            "node": [
                363
            ],
            "__typename": [
                1
            ]
        },
        "IndexField": {
            "createdAt": [
                243
            ],
            "fieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "order": [
                7
            ],
            "subFieldName": [
                1
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "IndexFilter": {
            "and": [
                366
            ],
            "id": [
                615
            ],
            "isCustom": [
                151
            ],
            "or": [
                366
            ],
            "__typename": [
                1
            ]
        },
        "IndexType": {},
        "IngestAppMessagesInput": {
            "messageChannelId": [
                614
            ],
            "messages": [
                55
            ],
            "__typename": [
                1
            ]
        },
        "IngestAppMessagesOutput": {
            "messages": [
                370
            ],
            "__typename": [
                1
            ]
        },
        "IngestedAppMessage": {
            "externalId": [
                1
            ],
            "hasAttachments": [
                5
            ],
            "messageId": [
                614
            ],
            "messageThreadId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "InitiateTwoFactorAuthenticationProvisioning": {
            "uri": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "InvalidatePassword": {
            "success": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "InviteSuggestion": {
            "displayName": [
                1
            ],
            "email": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "JSON": {},
        "JSONObject": {},
        "JobState": {},
        "JobStatus": {
            "attemptsMade": [
                11
            ],
            "enqueuedAt": [
                7
            ],
            "failedReason": [
                1
            ],
            "finishedAt": [
                7
            ],
            "jobId": [
                1
            ],
            "progress": [
                11
            ],
            "scheduledAt": [
                7
            ],
            "startedAt": [
                7
            ],
            "state": [
                376
            ],
            "__typename": [
                1
            ]
        },
        "LineChartConfiguration": {
            "aggregateFieldMetadataId": [
                614
            ],
            "aggregateOperation": [
                31
            ],
            "axisNameDisplay": [
                117
            ],
            "color": [
                1
            ],
            "configurationType": [
                758
            ],
            "description": [
                1
            ],
            "displayDataLabel": [
                5
            ],
            "displayLegend": [
                5
            ],
            "filter": [
                374
            ],
            "firstDayOfTheWeek": [
                11
            ],
            "isCumulative": [
                5
            ],
            "isStacked": [
                5
            ],
            "numberFormat": [
                170
            ],
            "omitNullValues": [
                5
            ],
            "primaryAxisDateGranularity": [
                453
            ],
            "primaryAxisGroupByFieldMetadataId": [
                614
            ],
            "primaryAxisGroupBySubFieldName": [
                1
            ],
            "primaryAxisManualSortOrder": [
                1
            ],
            "primaryAxisOrderBy": [
                342
            ],
            "rangeMax": [
                7
            ],
            "rangeMin": [
                7
            ],
            "secondaryAxisGroupByDateGranularity": [
                453
            ],
            "secondaryAxisGroupByFieldMetadataId": [
                614
            ],
            "secondaryAxisGroupBySubFieldName": [
                1
            ],
            "secondaryAxisManualSortOrder": [
                1
            ],
            "secondaryAxisOrderBy": [
                342
            ],
            "splitMultiValueFields": [
                5
            ],
            "timezone": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "LineChartData": {
            "formattedToRawLookup": [
                374
            ],
            "hasTooManyGroups": [
                5
            ],
            "series": [
                382
            ],
            "showDataLabels": [
                5
            ],
            "showLegend": [
                5
            ],
            "xAxisLabel": [
                1
            ],
            "yAxisLabel": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "LineChartDataInput": {
            "configuration": [
                374
            ],
            "objectMetadataId": [
                614
            ],
            "pageFilterValues": [
                459
            ],
            "widgetId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "LineChartDataPoint": {
            "x": [
                1
            ],
            "y": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "LineChartSeries": {
            "data": [
                381
            ],
            "key": [
                1
            ],
            "label": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ListAppConnectionsInput": {
            "providerName": [
                1
            ],
            "scope": [
                190
            ],
            "userWorkspaceId": [
                1
            ],
            "visibility": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ListAppMessageChannelsInput": {
            "connectedAccountId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ListAppMessageFoldersInput": {
            "messageChannelId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "Location": {
            "lat": [
                7
            ],
            "lng": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "LogicFunction": {
            "applicationId": [
                614
            ],
            "canRunOnDemand": [
                5
            ],
            "createdAt": [
                243
            ],
            "cronTriggerSettings": [
                374
            ],
            "databaseEventTriggerSettings": [
                374
            ],
            "description": [
                1
            ],
            "executionMode": [
                388
            ],
            "handlerName": [
                1
            ],
            "httpRouteTriggerSettings": [
                374
            ],
            "id": [
                614
            ],
            "name": [
                1
            ],
            "runtime": [
                1
            ],
            "serverRouteTriggerSettings": [
                374
            ],
            "sourceHandlerPath": [
                1
            ],
            "timeoutSeconds": [
                7
            ],
            "toolTriggerSettings": [
                374
            ],
            "universalIdentifier": [
                614
            ],
            "updatedAt": [
                243
            ],
            "workflowActionTriggerSettings": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "LogicFunctionExecutionMode": {},
        "LogicFunctionExecutionResult": {
            "data": [
                374
            ],
            "duration": [
                7
            ],
            "error": [
                374
            ],
            "logs": [
                1
            ],
            "status": [
                390
            ],
            "__typename": [
                1
            ]
        },
        "LogicFunctionExecutionStatus": {},
        "LogicFunctionIdInput": {
            "id": [
                18
            ],
            "__typename": [
                1
            ]
        },
        "LogicFunctionLogs": {
            "logs": [
                1
            ],
            "name": [
                1
            ],
            "universalIdentifier": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "LogicFunctionLogsInput": {
            "applicationId": [
                614
            ],
            "applicationUniversalIdentifier": [
                614
            ],
            "id": [
                614
            ],
            "name": [
                1
            ],
            "universalIdentifier": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "LoginToken": {
            "loginToken": [
                109
            ],
            "__typename": [
                1
            ]
        },
        "MarkAppChannelThreadAsReadInput": {
            "messageChannelId": [
                614
            ],
            "messageThreadId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "MarketplaceApp": {
            "author": [
                1
            ],
            "category": [
                1
            ],
            "connectUrl": [
                1
            ],
            "description": [
                1
            ],
            "hasMcpServers": [
                5
            ],
            "id": [
                1
            ],
            "isListed": [
                5
            ],
            "logoUrl": [
                1
            ],
            "name": [
                1
            ],
            "sourcePackage": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "MarketplaceAppDetail": {
            "aboutDescription": [
                1
            ],
            "author": [
                1
            ],
            "billingPrices": [
                59
            ],
            "billsCredits": [
                5
            ],
            "category": [
                1
            ],
            "connectUrl": [
                1
            ],
            "content": [
                69
            ],
            "defaultRoleUniversalIdentifier": [
                1
            ],
            "description": [
                1
            ],
            "emailSupport": [
                1
            ],
            "galleryImages": [
                1
            ],
            "id": [
                1
            ],
            "installCount": [
                11
            ],
            "isListed": [
                5
            ],
            "issueReportUrl": [
                1
            ],
            "latestAvailableVersion": [
                1
            ],
            "logoUrl": [
                1
            ],
            "manifest": [
                374
            ],
            "name": [
                1
            ],
            "objects": [
                398
            ],
            "pricingDescription": [
                1
            ],
            "requestedCapabilities": [
                1
            ],
            "requestedIframeMediaPermissions": [
                346
            ],
            "roles": [
                399
            ],
            "screenshots": [
                1
            ],
            "sourcePackage": [
                1
            ],
            "sourceType": [
                98
            ],
            "termsUrl": [
                1
            ],
            "universalIdentifier": [
                1
            ],
            "websiteUrl": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "MarketplaceAppObject": {
            "labelPlural": [
                1
            ],
            "labelSingular": [
                1
            ],
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "MarketplaceAppRole": {
            "canAccessAllInboxChannels": [
                5
            ],
            "canAccessAllTools": [
                5
            ],
            "canDestroyAllObjectRecords": [
                5
            ],
            "canReadAllObjectRecords": [
                5
            ],
            "canSoftDeleteAllObjectRecords": [
                5
            ],
            "canUpdateAllObjectRecords": [
                5
            ],
            "canUpdateAllSettings": [
                5
            ],
            "description": [
                1
            ],
            "fieldPermissions": [
                400
            ],
            "icon": [
                1
            ],
            "label": [
                1
            ],
            "objectPermissions": [
                401
            ],
            "permissionFlagUniversalIdentifiers": [
                1
            ],
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "MarketplaceAppRoleFieldPermission": {
            "canReadFieldValue": [
                5
            ],
            "canUpdateFieldValue": [
                5
            ],
            "fieldUniversalIdentifier": [
                1
            ],
            "objectUniversalIdentifier": [
                1
            ],
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "MarketplaceAppRoleObjectPermission": {
            "canDestroyObjectRecords": [
                5
            ],
            "canReadObjectRecords": [
                5
            ],
            "canSoftDeleteObjectRecords": [
                5
            ],
            "canUpdateObjectRecords": [
                5
            ],
            "objectUniversalIdentifier": [
                1
            ],
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "McpServer": {
            "applicationId": [
                614
            ],
            "connectionProviderId": [
                614
            ],
            "createdAt": [
                243
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "label": [
                1
            ],
            "name": [
                1
            ],
            "signInScope": [
                195
            ],
            "tools": [
                403
            ],
            "toolsSyncError": [
                1
            ],
            "toolsSyncedAt": [
                243
            ],
            "updatedAt": [
                243
            ],
            "url": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "McpServerTool": {
            "annotations": [
                374
            ],
            "description": [
                1
            ],
            "inputSchema": [
                374
            ],
            "name": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "MessageCampaignBodyConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "MessageCampaignDetailsConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "MessageCampaignSendBlockerDTO": {
            "code": [
                1
            ],
            "message": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "MessageChannel": {
            "canStartConversation": [
                5
            ],
            "connectedAccount": [
                189
            ],
            "connectedAccountId": [
                614
            ],
            "contactAutoCreationPolicy": [
                408
            ],
            "createdAt": [
                243
            ],
            "displayName": [
                1
            ],
            "excludeGroupEmails": [
                5
            ],
            "excludeNonProfessionalEmails": [
                5
            ],
            "handle": [
                1
            ],
            "id": [
                614
            ],
            "importProgress": [
                11
            ],
            "isContactAutoCreationEnabled": [
                5
            ],
            "isSyncEnabled": [
                5
            ],
            "messageFolderImportPolicy": [
                415
            ],
            "messagingProviderUniversalIdentifier": [
                614
            ],
            "participantHandleFieldUniversalIdentifier": [
                614
            ],
            "pendingGroupEmailsAction": [
                409
            ],
            "syncStage": [
                410
            ],
            "syncStageStartedAt": [
                243
            ],
            "syncStatus": [
                411
            ],
            "syncedAt": [
                243
            ],
            "throttleFailureCount": [
                7
            ],
            "throttleRetryAfter": [
                243
            ],
            "type": [
                412
            ],
            "updatedAt": [
                243
            ],
            "visibility": [
                413
            ],
            "__typename": [
                1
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
                243
            ],
            "externalId": [
                1
            ],
            "id": [
                614
            ],
            "isSentFolder": [
                5
            ],
            "isSynced": [
                5
            ],
            "messageChannelId": [
                614
            ],
            "name": [
                1
            ],
            "parentFolderId": [
                1
            ],
            "pendingSyncAction": [
                416
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "MessageFolderImportPolicy": {},
        "MessageFolderPendingSyncAction": {},
        "MessageParticipantRole": {},
        "MessageSuppression": {
            "createdAt": [
                243
            ],
            "emailAddress": [
                1
            ],
            "id": [
                614
            ],
            "reason": [
                420
            ],
            "source": [
                421
            ],
            "unsubscribeTopicId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "MessageSuppressionList": {
            "records": [
                418
            ],
            "totalCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "MessageSuppressionReason": {},
        "MessageSuppressionSource": {},
        "MetadataEvent": {
            "metadataName": [
                1
            ],
            "properties": [
                451
            ],
            "recordId": [
                1
            ],
            "type": [
                423
            ],
            "updatedCollectionHash": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "MetadataEventAction": {},
        "MetadataShareDTO": {
            "createdAt": [
                243
            ],
            "id": [
                614
            ],
            "sharedWithRoleId": [
                614
            ],
            "sharedWithUserWorkspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "MetadataSharingDTO": {
            "shares": [
                424
            ],
            "__typename": [
                1
            ]
        },
        "MetadataTranslation": {
            "canonicalValue": [
                1
            ],
            "locale": [
                1
            ],
            "metadataName": [
                1
            ],
            "objectMetadataId": [
                614
            ],
            "property": [
                1
            ],
            "provenance": [
                428
            ],
            "recordId": [
                614
            ],
            "sourceValue": [
                1
            ],
            "value": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "MetadataTranslationOverrideInput": {
            "locale": [
                1
            ],
            "property": [
                1
            ],
            "value": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "MetadataTranslationProvenance": {},
        "MetadataTranslationsInput": {
            "fieldMetadataId": [
                614
            ],
            "locale": [
                1
            ],
            "objectMetadataId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "MinimalMetadata": {
            "collectionHashes": [
                182
            ],
            "objectMetadataItems": [
                431
            ],
            "views": [
                432
            ],
            "__typename": [
                1
            ]
        },
        "MinimalObjectMetadata": {
            "color": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isRemote": [
                5
            ],
            "isSystem": [
                5
            ],
            "labelPlural": [
                1
            ],
            "labelSingular": [
                1
            ],
            "namePlural": [
                1
            ],
            "nameSingular": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "MinimalView": {
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isPrivate": [
                5
            ],
            "key": [
                750
            ],
            "name": [
                1
            ],
            "objectMetadataId": [
                614
            ],
            "position": [
                7
            ],
            "type": [
                755
            ],
            "universalIdentifier": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ModelFamily": {},
        "Mutation": {
            "activateSkill": [
                575,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "activateWorkspace": [
                764,
                {
                    "data": [
                        0,
                        "ActivateWorkspaceInput!"
                    ]
                }
            ],
            "addAgentChatMessageReaction": [
                24,
                {
                    "emoji": [
                        1,
                        "String!"
                    ],
                    "messageId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "addAgentChatThreadParticipants": [
                614,
                {
                    "input": [
                        2,
                        "AddAgentChatThreadParticipantsInput!"
                    ]
                }
            ],
            "addQueryToEventStream": [
                5,
                {
                    "input": [
                        3,
                        "AddQuerySubscriptionInput!"
                    ]
                }
            ],
            "approveApplicationIframeMediaPermissions": [
                57,
                {
                    "applicationId": [
                        614,
                        "UUID!"
                    ],
                    "approvedIframeMediaPermissions": [
                        347,
                        "[IframeMediaPermissionInput!]!"
                    ]
                }
            ],
            "approveApplicationPendingPermissions": [
                57,
                {
                    "applicationId": [
                        614,
                        "UUID!"
                    ],
                    "applicationVersion": [
                        1,
                        "String!"
                    ]
                }
            ],
            "archiveInboxThread": [
                5,
                {
                    "input": [
                        106,
                        "ArchiveInboxThreadInput!"
                    ]
                }
            ],
            "assignAgentChatThread": [
                5,
                {
                    "assigneeWorkspaceMemberId": [
                        614
                    ],
                    "threadId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToAgent": [
                5,
                {
                    "agentId": [
                        614,
                        "UUID!"
                    ],
                    "roleId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToApiKey": [
                5,
                {
                    "apiKeyId": [
                        614,
                        "UUID!"
                    ],
                    "roleId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "attachRecordToInboxThread": [
                5,
                {
                    "input": [
                        361,
                        "InboxThreadRecordInput!"
                    ]
                }
            ],
            "authorizeApp": [
                112,
                {
                    "clientId": [
                        1,
                        "String!"
                    ],
                    "codeChallenge": [
                        1
                    ],
                    "issuer": [
                        1
                    ],
                    "redirectUrl": [
                        1,
                        "String!"
                    ],
                    "resource": [
                        1
                    ],
                    "scope": [
                        1
                    ],
                    "state": [
                        1
                    ]
                }
            ],
            "cancelMessageCampaign": [
                165,
                {
                    "input": [
                        164,
                        "CancelMessageCampaignInput!"
                    ]
                }
            ],
            "cancelSwitchBillingInterval": [
                150
            ],
            "cancelSwitchBillingPlan": [
                150
            ],
            "cancelSwitchResourceCreditPrice": [
                150
            ],
            "checkCustomDomainValidRecords": [
                264
            ],
            "checkPublicDomainValidRecords": [
                264,
                {
                    "domain": [
                        1,
                        "String!"
                    ]
                }
            ],
            "checkoutSession": [
                143,
                {
                    "plan": [
                        137,
                        "BillingPlanKey!"
                    ],
                    "recurringInterval": [
                        583,
                        "SubscriptionInterval!"
                    ],
                    "requirePaymentMethod": [
                        5,
                        "Boolean!"
                    ],
                    "successUrlPath": [
                        1
                    ]
                }
            ],
            "claimApplicationRegistrationOwnership": [
                97,
                {
                    "applicationRegistrationId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "completeAppTarballUpload": [
                97,
                {
                    "fileId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "completeApplicationFileUploads": [
                187,
                {
                    "applicationUniversalIdentifier": [
                        1,
                        "String!"
                    ],
                    "fileIds": [
                        614,
                        "[UUID!]!"
                    ]
                }
            ],
            "completeFileUpload": [
                319,
                {
                    "fileId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "completeNewWorkspaceLogoUpload": [
                319,
                {
                    "fileId": [
                        1,
                        "String!"
                    ],
                    "workspaceId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "completeWorkspaceLogoUpload": [
                319,
                {
                    "fileId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "completeWorkspaceMemberProfilePictureUpload": [
                319,
                {
                    "fileId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "connectApplicationWithApiKey": [
                614,
                {
                    "input": [
                        188,
                        "ConnectApplicationWithApiKeyInput!"
                    ]
                }
            ],
            "createAgentChatChannel": [
                6,
                {
                    "input": [
                        196,
                        "CreateAgentChatChannelInput!"
                    ]
                }
            ],
            "createApiKey": [
                47,
                {
                    "input": [
                        198,
                        "CreateApiKeyInput!"
                    ]
                }
            ],
            "createAppMessageChannel": [
                407,
                {
                    "input": [
                        199,
                        "CreateAppMessageChannelInput!"
                    ]
                }
            ],
            "createApplicationFileUploads": [
                200,
                {
                    "applicationUniversalIdentifier": [
                        1,
                        "String!"
                    ],
                    "files": [
                        79,
                        "[ApplicationFileUploadRequestInput!]!"
                    ]
                }
            ],
            "createApplicationRegistration": [
                201,
                {
                    "input": [
                        202,
                        "CreateApplicationRegistrationInput!"
                    ]
                }
            ],
            "createApprovedAccessDomain": [
                105,
                {
                    "input": [
                        203,
                        "CreateApprovedAccessDomainInput!"
                    ]
                }
            ],
            "createBillingPaymentMethodSetupIntent": [
                135
            ],
            "createCalendarEvent": [
                205,
                {
                    "input": [
                        204,
                        "CreateCalendarEventInput!"
                    ]
                }
            ],
            "createChatThread": [
                17,
                {
                    "channelId": [
                        614
                    ]
                }
            ],
            "createCommandMenuItem": [
                183,
                {
                    "input": [
                        206,
                        "CreateCommandMenuItemInput!"
                    ]
                }
            ],
            "createDevelopmentApplication": [
                262,
                {
                    "name": [
                        1,
                        "String!"
                    ],
                    "universalIdentifier": [
                        1,
                        "String!"
                    ]
                }
            ],
            "createEmailGroupChannel": [
                208,
                {
                    "input": [
                        207,
                        "CreateEmailGroupChannelInput!"
                    ]
                }
            ],
            "createEmailingDomain": [
                273,
                {
                    "input": [
                        209,
                        "CreateEmailingDomainInput!"
                    ]
                }
            ],
            "createFileUpload": [
                318,
                {
                    "fieldMetadataId": [
                        1
                    ],
                    "fieldMetadataUniversalIdentifier": [
                        1
                    ],
                    "fileFolder": [
                        317,
                        "FileFolder!"
                    ],
                    "filename": [
                        1,
                        "String!"
                    ],
                    "size": [
                        7,
                        "Float!"
                    ]
                }
            ],
            "createFrontComponent": [
                324,
                {
                    "input": [
                        211,
                        "CreateFrontComponentInput!"
                    ]
                }
            ],
            "createManyNavigationMenuItems": [
                436,
                {
                    "inputs": [
                        217,
                        "[CreateNavigationMenuItemInput!]!"
                    ]
                }
            ],
            "createManyViewFieldGroups": [
                736,
                {
                    "inputs": [
                        232,
                        "[CreateViewFieldGroupInput!]!"
                    ]
                }
            ],
            "createManyViewFields": [
                735,
                {
                    "inputs": [
                        233,
                        "[CreateViewFieldInput!]!"
                    ]
                }
            ],
            "createManyViewGroups": [
                749,
                {
                    "inputs": [
                        236,
                        "[CreateViewGroupInput!]!"
                    ]
                }
            ],
            "createMcpServer": [
                402,
                {
                    "input": [
                        215,
                        "CreateMcpServerInput!"
                    ]
                }
            ],
            "createMessageSuppression": [
                418,
                {
                    "input": [
                        216,
                        "CreateMessageSuppressionInput!"
                    ]
                }
            ],
            "createNavigationMenuItem": [
                436,
                {
                    "input": [
                        217,
                        "CreateNavigationMenuItemInput!"
                    ]
                }
            ],
            "createNewWorkspaceLogoUpload": [
                318,
                {
                    "filename": [
                        1,
                        "String!"
                    ],
                    "size": [
                        7,
                        "Float!"
                    ],
                    "workspaceId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "createOIDCIdentityProvider": [
                570,
                {
                    "input": [
                        568,
                        "SetupOIDCSsoInput!"
                    ]
                }
            ],
            "createObjectEvent": [
                44,
                {
                    "event": [
                        1,
                        "String!"
                    ],
                    "objectMetadataId": [
                        614,
                        "UUID!"
                    ],
                    "properties": [
                        374
                    ],
                    "recordId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "createOneAgent": [
                4,
                {
                    "input": [
                        197,
                        "CreateAgentInput!"
                    ]
                }
            ],
            "createOneField": [
                304,
                {
                    "input": [
                        219,
                        "CreateOneFieldMetadataInput!"
                    ]
                }
            ],
            "createOneIndex": [
                363,
                {
                    "input": [
                        220,
                        "CreateOneIndexInput!"
                    ]
                }
            ],
            "createOneLogicFunction": [
                387,
                {
                    "input": [
                        214,
                        "CreateLogicFunctionFromSourceInput!"
                    ]
                }
            ],
            "createOneObject": [
                439,
                {
                    "input": [
                        221,
                        "CreateOneObjectInput!"
                    ]
                }
            ],
            "createOneRole": [
                520,
                {
                    "createRoleInput": [
                        227,
                        "CreateRoleInput!"
                    ]
                }
            ],
            "createPageLayout": [
                461,
                {
                    "input": [
                        222,
                        "CreatePageLayoutInput!"
                    ]
                }
            ],
            "createPageLayoutTab": [
                467,
                {
                    "input": [
                        223,
                        "CreatePageLayoutTabInput!"
                    ]
                }
            ],
            "createPageLayoutWidget": [
                470,
                {
                    "input": [
                        224,
                        "CreatePageLayoutWidgetInput!"
                    ]
                }
            ],
            "createPublicDomain": [
                491,
                {
                    "applicationId": [
                        1,
                        "String!"
                    ],
                    "domain": [
                        1,
                        "String!"
                    ]
                }
            ],
            "createRelatedRecordPath": [
                512,
                {
                    "input": [
                        226,
                        "CreateRelatedRecordPathInput!"
                    ]
                }
            ],
            "createSAMLIdentityProvider": [
                570,
                {
                    "input": [
                        569,
                        "SetupSAMLSsoInput!"
                    ]
                }
            ],
            "createSkill": [
                575,
                {
                    "input": [
                        228,
                        "CreateSkillInput!"
                    ]
                }
            ],
            "createSubscriptionPaymentIntent": [
                135,
                {
                    "idempotencyKey": [
                        1,
                        "String!"
                    ],
                    "plan": [
                        137,
                        "BillingPlanKey!"
                    ],
                    "recurringInterval": [
                        583,
                        "SubscriptionInterval!"
                    ],
                    "requirePaymentMethod": [
                        5,
                        "Boolean!"
                    ],
                    "successUrlPath": [
                        1
                    ]
                }
            ],
            "createUnsubscribeTopic": [
                617,
                {
                    "input": [
                        229,
                        "CreateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "createUsageLimit": [
                707,
                {
                    "input": [
                        230,
                        "CreateUsageLimitInput!"
                    ]
                }
            ],
            "createValidationRule": [
                727,
                {
                    "input": [
                        231,
                        "CreateValidationRuleInput!"
                    ]
                }
            ],
            "createView": [
                732,
                {
                    "input": [
                        237,
                        "CreateViewInput!"
                    ]
                }
            ],
            "createViewField": [
                735,
                {
                    "input": [
                        233,
                        "CreateViewFieldInput!"
                    ]
                }
            ],
            "createViewFieldGroup": [
                736,
                {
                    "input": [
                        232,
                        "CreateViewFieldGroupInput!"
                    ]
                }
            ],
            "createViewFilter": [
                745,
                {
                    "input": [
                        235,
                        "CreateViewFilterInput!"
                    ]
                }
            ],
            "createViewFilterGroup": [
                746,
                {
                    "input": [
                        234,
                        "CreateViewFilterGroupInput!"
                    ]
                }
            ],
            "createViewGroup": [
                749,
                {
                    "input": [
                        236,
                        "CreateViewGroupInput!"
                    ]
                }
            ],
            "createViewSort": [
                753,
                {
                    "input": [
                        238,
                        "CreateViewSortInput!"
                    ]
                }
            ],
            "createWebhook": [
                756,
                {
                    "input": [
                        239,
                        "CreateWebhookInput!"
                    ]
                }
            ],
            "deactivateSkill": [
                575,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteAgentChatChannel": [
                5,
                {
                    "channelId": [
                        614,
                        "UUID!"
                    ],
                    "destinationChannelId": [
                        614
                    ]
                }
            ],
            "deleteAppKeyValue": [
                5,
                {
                    "key": [
                        1,
                        "String!"
                    ],
                    "scope": [
                        52
                    ]
                }
            ],
            "deleteAppMessageChannel": [
                407,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteApplicationRegistration": [
                5,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "deleteApprovedAccessDomain": [
                5,
                {
                    "input": [
                        244,
                        "DeleteApprovedAccessDomainInput!"
                    ]
                }
            ],
            "deleteCommandMenuItem": [
                183,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteConnectedAccount": [
                189,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteCurrentWorkspace": [
                764
            ],
            "deleteEmailGroupChannel": [
                407,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteEmailingDomain": [
                5,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "deleteFrontComponent": [
                324,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteManyNavigationMenuItems": [
                436,
                {
                    "ids": [
                        614,
                        "[UUID!]!"
                    ]
                }
            ],
            "deleteMcpServer": [
                402,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteMessageSuppression": [
                5,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteNavigationMenuItem": [
                436,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteOneAgent": [
                4,
                {
                    "input": [
                        21,
                        "AgentIdInput!"
                    ]
                }
            ],
            "deleteOneField": [
                304,
                {
                    "input": [
                        245,
                        "DeleteOneFieldInput!"
                    ]
                }
            ],
            "deleteOneIndex": [
                363,
                {
                    "input": [
                        246,
                        "DeleteOneIndexInput!"
                    ]
                }
            ],
            "deleteOneLogicFunction": [
                387,
                {
                    "input": [
                        391,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "deleteOneObject": [
                439,
                {
                    "input": [
                        247,
                        "DeleteOneObjectInput!"
                    ]
                }
            ],
            "deleteOneRole": [
                1,
                {
                    "roleId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deletePublicDomain": [
                5,
                {
                    "domain": [
                        1,
                        "String!"
                    ]
                }
            ],
            "deleteQueuedChatMessage": [
                5,
                {
                    "messageId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteRelatedRecordPath": [
                512,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteSSOIdentityProvider": [
                248,
                {
                    "input": [
                        249,
                        "DeleteSsoInput!"
                    ]
                }
            ],
            "deleteSkill": [
                575,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteTwoFactorAuthenticationMethod": [
                250,
                {
                    "twoFactorAuthenticationMethodId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteUnsubscribeTopic": [
                5,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "deleteUsageLimit": [
                5,
                {
                    "usageLimitId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteUser": [
                720
            ],
            "deleteUserFromWorkspace": [
                724,
                {
                    "workspaceMemberIdToDelete": [
                        1,
                        "String!"
                    ]
                }
            ],
            "deleteValidationRule": [
                727,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteView": [
                5,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "deleteViewField": [
                735,
                {
                    "input": [
                        252,
                        "DeleteViewFieldInput!"
                    ]
                }
            ],
            "deleteViewFieldGroup": [
                736,
                {
                    "input": [
                        251,
                        "DeleteViewFieldGroupInput!"
                    ]
                }
            ],
            "deleteViewFilter": [
                745,
                {
                    "input": [
                        253,
                        "DeleteViewFilterInput!"
                    ]
                }
            ],
            "deleteViewFilterGroup": [
                5,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "deleteViewGroup": [
                749,
                {
                    "input": [
                        254,
                        "DeleteViewGroupInput!"
                    ]
                }
            ],
            "deleteViewSort": [
                5,
                {
                    "input": [
                        255,
                        "DeleteViewSortInput!"
                    ]
                }
            ],
            "deleteWebhook": [
                756,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "deleteWorkspaceInvitation": [
                1,
                {
                    "appTokenId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "destroyPageLayout": [
                5,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "destroyPageLayoutTab": [
                5,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "destroyPageLayoutWidget": [
                5,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "destroyView": [
                5,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "destroyViewField": [
                735,
                {
                    "input": [
                        258,
                        "DestroyViewFieldInput!"
                    ]
                }
            ],
            "destroyViewFieldGroup": [
                736,
                {
                    "input": [
                        257,
                        "DestroyViewFieldGroupInput!"
                    ]
                }
            ],
            "destroyViewFilter": [
                745,
                {
                    "input": [
                        259,
                        "DestroyViewFilterInput!"
                    ]
                }
            ],
            "destroyViewFilterGroup": [
                5,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "destroyViewGroup": [
                749,
                {
                    "input": [
                        260,
                        "DestroyViewGroupInput!"
                    ]
                }
            ],
            "destroyViewSort": [
                5,
                {
                    "input": [
                        261,
                        "DestroyViewSortInput!"
                    ]
                }
            ],
            "detachRecordFromInboxThread": [
                5,
                {
                    "input": [
                        361,
                        "InboxThreadRecordInput!"
                    ]
                }
            ],
            "disconnectConnectedAccount": [
                189,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "duplicateDashboard": [
                265,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "duplicateMessageList": [
                266,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "editSSOIdentityProvider": [
                267,
                {
                    "input": [
                        268,
                        "EditSsoInput!"
                    ]
                }
            ],
            "emailPasswordResetLink": [
                271,
                {
                    "captchaToken": [
                        1
                    ],
                    "email": [
                        1,
                        "String!"
                    ],
                    "workspaceId": [
                        614
                    ]
                }
            ],
            "emitAppEvent": [
                278,
                {
                    "input": [
                        277,
                        "EmitAppEventInput!"
                    ]
                }
            ],
            "endSubscriptionTrialPeriod": [
                130
            ],
            "enqueueJob": [
                282,
                {
                    "input": [
                        280,
                        "EnqueueJobInput!"
                    ]
                }
            ],
            "enqueueJobs": [
                285,
                {
                    "input": [
                        283,
                        "EnqueueJobsInput!"
                    ]
                }
            ],
            "enrichWorkspaceCompany": [
                768
            ],
            "executeOneLogicFunction": [
                389,
                {
                    "input": [
                        300,
                        "ExecuteOneLogicFunctionInput!"
                    ]
                }
            ],
            "generate": [
                329,
                {
                    "input": [
                        328,
                        "GenerateInput!"
                    ]
                }
            ],
            "generateApiKeyToken": [
                49,
                {
                    "apiKeyId": [
                        614,
                        "UUID!"
                    ],
                    "expiresAt": [
                        1,
                        "String!"
                    ]
                }
            ],
            "generateFrontComponentApplicationTokenPair": [
                102,
                {
                    "applicationId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "generatePlaygroundToken": [
                109
            ],
            "generateTransientToken": [
                595
            ],
            "generateTwoFactorAuthenticationBackupCodes": [
                609,
                {
                    "otp": [
                        1
                    ]
                }
            ],
            "generateTwoFactorAuthenticationRecoveryCode": [
                611,
                {
                    "otp": [
                        1
                    ],
                    "userId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "getAuthTokensFromLoginToken": [
                111,
                {
                    "loginToken": [
                        1,
                        "String!"
                    ],
                    "origin": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getAuthTokensFromOTP": [
                111,
                {
                    "captchaToken": [
                        1
                    ],
                    "loginToken": [
                        1,
                        "String!"
                    ],
                    "origin": [
                        1,
                        "String!"
                    ],
                    "otp": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getAuthTokensFromSSOExchangeToken": [
                111,
                {
                    "ssoExchangeToken": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getAuthTokensFromTwoFactorAuthenticationRecoveryCode": [
                612,
                {
                    "captchaToken": [
                        1
                    ],
                    "loginToken": [
                        1,
                        "String!"
                    ],
                    "origin": [
                        1,
                        "String!"
                    ],
                    "recoveryCode": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getAuthorizationUrlForSSO": [
                331,
                {
                    "input": [
                        332,
                        "GetAuthorizationUrlForSSOInput!"
                    ]
                }
            ],
            "getLoginTokenFromCredentials": [
                394,
                {
                    "captchaToken": [
                        1
                    ],
                    "email": [
                        1,
                        "String!"
                    ],
                    "locale": [
                        1
                    ],
                    "origin": [
                        1,
                        "String!"
                    ],
                    "password": [
                        1,
                        "String!"
                    ],
                    "verifyEmailRedirectPath": [
                        1
                    ]
                }
            ],
            "goBackToPreviousOnboardingStep": [
                456
            ],
            "grantApplicationCapabilities": [
                64,
                {
                    "input": [
                        341,
                        "GrantApplicationCapabilitiesInput!"
                    ]
                }
            ],
            "impersonate": [
                351,
                {
                    "userId": [
                        614,
                        "UUID!"
                    ],
                    "workspaceId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "ingestAppMessages": [
                369,
                {
                    "input": [
                        368,
                        "IngestAppMessagesInput!"
                    ]
                }
            ],
            "initiateOTPProvisioning": [
                371,
                {
                    "loginToken": [
                        1,
                        "String!"
                    ],
                    "origin": [
                        1,
                        "String!"
                    ]
                }
            ],
            "initiateOTPProvisioningForAuthenticatedUser": [
                371
            ],
            "installApplication": [
                57,
                {
                    "universalIdentifier": [
                        1,
                        "String!"
                    ],
                    "version": [
                        1
                    ]
                }
            ],
            "installMarketplaceApp": [
                5,
                {
                    "universalIdentifier": [
                        1,
                        "String!"
                    ],
                    "version": [
                        1
                    ]
                }
            ],
            "markAgentChatThreadAsDoneInChannel": [
                5,
                {
                    "threadId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "markAppChannelThreadAsRead": [
                5,
                {
                    "input": [
                        395,
                        "MarkAppChannelThreadAsReadInput!"
                    ]
                }
            ],
            "moveAgentChatThreadToChannel": [
                5,
                {
                    "channelId": [
                        614
                    ],
                    "threadId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "openDirectMessage": [
                614,
                {
                    "workspaceMemberId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "prepareGettingStartedWorkflow": [
                337,
                {
                    "stepActionKey": [
                        334,
                        "GettingStartedStepActionKey!"
                    ]
                }
            ],
            "purchaseCreditOneTimeTopUp": [
                127,
                {
                    "creditAmount": [
                        11,
                        "Int!"
                    ],
                    "idempotencyKey": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "refreshEnterpriseValidityToken": [
                5
            ],
            "releaseEnterpriseServerBinding": [
                287
            ],
            "removeAgentChatMessageReaction": [
                24,
                {
                    "emoji": [
                        1,
                        "String!"
                    ],
                    "messageId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "removeMetadataShare": [
                425,
                {
                    "metadata": [
                        571,
                        "ShareableMetadataInput!"
                    ],
                    "sharedWithRoleId": [
                        614
                    ],
                    "sharedWithUserWorkspaceId": [
                        614
                    ]
                }
            ],
            "removeQueryFromEventStream": [
                5,
                {
                    "input": [
                        515,
                        "RemoveQueryFromEventStreamInput!"
                    ]
                }
            ],
            "removeRecordShare": [
                507,
                {
                    "principal": [
                        504,
                        "RecordSharePrincipalInput!"
                    ],
                    "target": [
                        511,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "removeRoleFromAgent": [
                5,
                {
                    "agentId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "renewApplicationToken": [
                102,
                {
                    "applicationRefreshToken": [
                        1,
                        "String!"
                    ]
                }
            ],
            "renewToken": [
                111,
                {
                    "appToken": [
                        1,
                        "String!"
                    ]
                }
            ],
            "reopenAgentChatThreadInChannel": [
                5,
                {
                    "threadId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "reportAppConnectionAuthFailure": [
                5,
                {
                    "input": [
                        516,
                        "ReportAppConnectionAuthFailureInput!"
                    ]
                }
            ],
            "resendEmailVerificationToken": [
                517,
                {
                    "affiliatePartnerName": [
                        1
                    ],
                    "email": [
                        1,
                        "String!"
                    ],
                    "origin": [
                        1,
                        "String!"
                    ]
                }
            ],
            "resendWorkspaceInvitation": [
                557,
                {
                    "appTokenId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "resetAiChatAssistantProfile": [
                33
            ],
            "resetCommandMenuItem": [
                183,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "resetNavigationMenuHomeToDefault": [
                436
            ],
            "resetPageLayoutTabToDefault": [
                467,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "resetPageLayoutToDefault": [
                461,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "resetPageLayoutWidgetToDefault": [
                470,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "resetTimelineActivityType": [
                590,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "retryChatMessage": [
                549,
                {
                    "modelId": [
                        1
                    ],
                    "threadId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "revokeAllOtherUserSessions": [
                11
            ],
            "revokeApiKey": [
                47,
                {
                    "input": [
                        518,
                        "RevokeApiKeyInput!"
                    ]
                }
            ],
            "revokeApplicationAuthorization": [
                5,
                {
                    "applicationAuthorizationId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "revokeTwoFactorAuthenticationRecoveryCode": [
                5,
                {
                    "userId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "revokeUserSession": [
                5,
                {
                    "userSessionId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "revokeWorkspaceApplicationAuthorization": [
                5,
                {
                    "applicationAuthorizationId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "rotateApplicationRegistrationClientSecret": [
                523,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "runAgent": [
                537,
                {
                    "input": [
                        533,
                        "RunAgentInput!"
                    ]
                }
            ],
            "runApplicationHealthCheck": [
                82,
                {
                    "applicationId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "runMyApplicationHealthCheck": [
                82,
                {
                    "applicationId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "runSettingsFormAi": [
                565,
                {
                    "input": [
                        539,
                        "RunSettingsFormAiInput!"
                    ]
                }
            ],
            "saveImapSmtpCaldavAccount": [
                348,
                {
                    "connectionParameters": [
                        269,
                        "EmailAccountConnectionParameters!"
                    ],
                    "handle": [
                        1,
                        "String!"
                    ],
                    "id": [
                        614
                    ]
                }
            ],
            "sendAppChannelMessage": [
                548,
                {
                    "input": [
                        547,
                        "SendAppChannelMessageInput!"
                    ]
                }
            ],
            "sendChatMessage": [
                549,
                {
                    "browsingContext": [
                        374
                    ],
                    "channelId": [
                        614
                    ],
                    "fileAttachments": [
                        316,
                        "[FileAttachmentInput!]"
                    ],
                    "isAssistantMentioned": [
                        5
                    ],
                    "isAssistantParticipant": [
                        5
                    ],
                    "mentionedWorkspaceMemberIds": [
                        614,
                        "[UUID!]"
                    ],
                    "messageId": [
                        614,
                        "UUID!"
                    ],
                    "modelId": [
                        1
                    ],
                    "quotedMessageId": [
                        614
                    ],
                    "recipientWorkspaceMemberIds": [
                        614,
                        "[UUID!]"
                    ],
                    "shouldAssistantReply": [
                        5
                    ],
                    "text": [
                        1,
                        "String!"
                    ],
                    "threadId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "sendEmail": [
                552,
                {
                    "input": [
                        551,
                        "SendEmailInput!"
                    ]
                }
            ],
            "sendInboxMessage": [
                556,
                {
                    "input": [
                        555,
                        "SendInboxMessageInput!"
                    ]
                }
            ],
            "sendInvitations": [
                557,
                {
                    "emails": [
                        1,
                        "[String!]!"
                    ],
                    "roleId": [
                        614
                    ]
                }
            ],
            "sendMessageCampaign": [
                559,
                {
                    "input": [
                        558,
                        "SendMessageCampaignInput!"
                    ]
                }
            ],
            "sendMessageCampaignTest": [
                554,
                {
                    "input": [
                        560,
                        "SendMessageCampaignTestInput!"
                    ]
                }
            ],
            "setAppKeyValue": [
                51,
                {
                    "input": [
                        562,
                        "SetAppKeyValueInput!"
                    ]
                }
            ],
            "setApplicationPrimaryPublicDomain": [
                491,
                {
                    "applicationId": [
                        1,
                        "String!"
                    ],
                    "publicDomainId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "setBillingPartnerCode": [
                134,
                {
                    "partnerCode": [
                        1,
                        "String!"
                    ]
                }
            ],
            "setEnterpriseKey": [
                287,
                {
                    "enterpriseKey": [
                        1,
                        "String!"
                    ]
                }
            ],
            "setInboxAttentionPreferences": [
                724,
                {
                    "input": [
                        563,
                        "SetInboxAttentionPreferencesInput!"
                    ]
                }
            ],
            "setMetadataShare": [
                425,
                {
                    "metadata": [
                        571,
                        "ShareableMetadataInput!"
                    ],
                    "sharedWithRoleId": [
                        614
                    ],
                    "sharedWithUserWorkspaceId": [
                        614
                    ]
                }
            ],
            "setRecordPrivate": [
                507,
                {
                    "isPrivate": [
                        5,
                        "Boolean!"
                    ],
                    "target": [
                        511,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "setRecordShare": [
                507,
                {
                    "accessLevel": [
                        503,
                        "RecordShareAccessLevel!"
                    ],
                    "principal": [
                        504,
                        "RecordSharePrincipalInput!"
                    ],
                    "target": [
                        511,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "setResourceCreditSubscriptionPrice": [
                150,
                {
                    "priceId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "signIn": [
                116,
                {
                    "captchaToken": [
                        1
                    ],
                    "email": [
                        1,
                        "String!"
                    ],
                    "locale": [
                        1
                    ],
                    "password": [
                        1,
                        "String!"
                    ],
                    "verifyEmailRedirectPath": [
                        1
                    ]
                }
            ],
            "signOut": [
                5,
                {
                    "refreshToken": [
                        1
                    ]
                }
            ],
            "signUp": [
                116,
                {
                    "affiliatePartnerName": [
                        1
                    ],
                    "captchaToken": [
                        1
                    ],
                    "email": [
                        1,
                        "String!"
                    ],
                    "locale": [
                        1
                    ],
                    "password": [
                        1,
                        "String!"
                    ],
                    "verifyEmailRedirectPath": [
                        1
                    ]
                }
            ],
            "signUpInNewWorkspace": [
                573,
                {
                    "input": [
                        574
                    ]
                }
            ],
            "signUpInWorkspace": [
                573,
                {
                    "captchaToken": [
                        1
                    ],
                    "email": [
                        1,
                        "String!"
                    ],
                    "locale": [
                        1
                    ],
                    "password": [
                        1,
                        "String!"
                    ],
                    "verifyEmailRedirectPath": [
                        1
                    ],
                    "workspaceId": [
                        614
                    ],
                    "workspaceInviteHash": [
                        1
                    ],
                    "workspacePersonalInviteToken": [
                        1
                    ]
                }
            ],
            "skipSyncEmailOnboardingStep": [
                457,
                {
                    "isAutoSkipped": [
                        5,
                        "Boolean!"
                    ]
                }
            ],
            "snoozeAgentChatThreadInChannel": [
                5,
                {
                    "snoozedUntil": [
                        243,
                        "DateTime!"
                    ],
                    "threadId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "startAppChannelConversation": [
                548,
                {
                    "input": [
                        577,
                        "StartAppChannelConversationInput!"
                    ]
                }
            ],
            "startChannelSync": [
                168,
                {
                    "connectedAccountId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "startWorkspaceSetupChat": [
                578,
                {
                    "companyContext": [
                        374
                    ],
                    "personContext": [
                        374
                    ]
                }
            ],
            "stopAgentChatStream": [
                5,
                {
                    "threadId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "stopGenerate": [
                5,
                {
                    "input": [
                        579,
                        "StopGenerateInput!"
                    ]
                }
            ],
            "stopImpersonation": [
                580
            ],
            "switchBillingPlan": [
                150,
                {
                    "plan": [
                        137
                    ]
                }
            ],
            "switchSubscriptionInterval": [
                150
            ],
            "syncAppMessageFolders": [
                414,
                {
                    "input": [
                        587,
                        "SyncAppMessageFoldersInput!"
                    ]
                }
            ],
            "syncApplication": [
                779,
                {
                    "dryRun": [
                        5
                    ],
                    "inferDeletionFromMissingEntities": [
                        5
                    ],
                    "manifest": [
                        374,
                        "JSON!"
                    ]
                }
            ],
            "syncMarketplaceCatalog": [
                5
            ],
            "syncMcpServerTools": [
                402,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "trackAnalytics": [
                44,
                {
                    "event": [
                        1
                    ],
                    "name": [
                        1
                    ],
                    "properties": [
                        374
                    ],
                    "type": [
                        45,
                        "AnalyticsType!"
                    ]
                }
            ],
            "transferApplicationRegistrationOwnership": [
                97,
                {
                    "applicationRegistrationId": [
                        1,
                        "String!"
                    ],
                    "targetWorkspaceSubdomain": [
                        1,
                        "String!"
                    ]
                }
            ],
            "triggerAddPeopleToMessageListJob": [
                597,
                {
                    "input": [
                        596,
                        "TriggerAddPeopleToMessageListJobInput!"
                    ]
                }
            ],
            "triggerInstallApplication": [
                601,
                {
                    "input": [
                        598,
                        "TriggerInstallApplicationInput!"
                    ]
                }
            ],
            "triggerInstallApplicationJob": [
                600,
                {
                    "input": [
                        599,
                        "TriggerInstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUninstallApplication": [
                605,
                {
                    "input": [
                        602,
                        "TriggerUninstallApplicationInput!"
                    ]
                }
            ],
            "triggerUninstallApplicationJob": [
                604,
                {
                    "input": [
                        603,
                        "TriggerUninstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUpgradeApplication": [
                607,
                {
                    "input": [
                        606,
                        "TriggerUpgradeApplicationInput!"
                    ]
                }
            ],
            "uninstallApplication": [
                5,
                {
                    "universalIdentifier": [
                        1,
                        "String!"
                    ]
                }
            ],
            "updateAgentChatChannel": [
                6,
                {
                    "channelId": [
                        614,
                        "UUID!"
                    ],
                    "input": [
                        619,
                        "UpdateAgentChatChannelInput!"
                    ]
                }
            ],
            "updateAgentChatThreadChannelInboxState": [
                5,
                {
                    "action": [
                        16,
                        "AgentChatInboxAction!"
                    ],
                    "snoozedUntil": [
                        243
                    ],
                    "threadIds": [
                        614,
                        "[UUID!]!"
                    ]
                }
            ],
            "updateAgentChatThreadInboxState": [
                19,
                {
                    "action": [
                        16,
                        "AgentChatInboxAction!"
                    ],
                    "snoozedUntil": [
                        243
                    ],
                    "threadIds": [
                        614,
                        "[UUID!]!"
                    ]
                }
            ],
            "updateApiKey": [
                47,
                {
                    "input": [
                        621,
                        "UpdateApiKeyInput!"
                    ]
                }
            ],
            "updateAppMessageChannel": [
                407,
                {
                    "input": [
                        622,
                        "UpdateAppMessageChannelInput!"
                    ]
                }
            ],
            "updateApplication": [
                57,
                {
                    "id": [
                        614,
                        "UUID!"
                    ],
                    "input": [
                        623,
                        "UpdateApplicationInput!"
                    ]
                }
            ],
            "updateApplicationRegistration": [
                97,
                {
                    "input": [
                        624,
                        "UpdateApplicationRegistrationInput!"
                    ]
                }
            ],
            "updateApplicationRegistrationVariable": [
                101,
                {
                    "input": [
                        626,
                        "UpdateApplicationRegistrationVariableInput!"
                    ]
                }
            ],
            "updateCalendarChannel": [
                152,
                {
                    "input": [
                        628,
                        "UpdateCalendarChannelInput!"
                    ]
                }
            ],
            "updateCommandMenuItem": [
                183,
                {
                    "input": [
                        630,
                        "UpdateCommandMenuItemInput!"
                    ]
                }
            ],
            "updateEmailGroupChannel": [
                407,
                {
                    "input": [
                        631,
                        "UpdateEmailGroupChannelInput!"
                    ]
                }
            ],
            "updateFrontComponent": [
                324,
                {
                    "input": [
                        633,
                        "UpdateFrontComponentInput!"
                    ]
                }
            ],
            "updateGettingStarted": [
                333,
                {
                    "input": [
                        635,
                        "UpdateGettingStartedInput!"
                    ]
                }
            ],
            "updateInboxNotificationSettings": [
                724,
                {
                    "input": [
                        636,
                        "UpdateInboxNotificationSettingsInput!"
                    ]
                }
            ],
            "updateLabPublicFeatureFlag": [
                302,
                {
                    "input": [
                        637,
                        "UpdateLabPublicFeatureFlagInput!"
                    ]
                }
            ],
            "updateManyNavigationMenuItems": [
                436,
                {
                    "inputs": [
                        650,
                        "[UpdateOneNavigationMenuItemInput!]!"
                    ]
                }
            ],
            "updateManyObjects": [
                439,
                {
                    "inputs": [
                        651,
                        "[UpdateOneObjectInput!]!"
                    ]
                }
            ],
            "updateManyViewGroups": [
                749,
                {
                    "inputs": [
                        677,
                        "[UpdateViewGroupInput!]!"
                    ]
                }
            ],
            "updateMcpServer": [
                402,
                {
                    "input": [
                        640,
                        "UpdateMcpServerInput!"
                    ]
                }
            ],
            "updateMessageChannel": [
                407,
                {
                    "input": [
                        642,
                        "UpdateMessageChannelInput!"
                    ]
                }
            ],
            "updateMessageFolder": [
                414,
                {
                    "input": [
                        644,
                        "UpdateMessageFolderInput!"
                    ]
                }
            ],
            "updateMessageFolders": [
                414,
                {
                    "input": [
                        646,
                        "UpdateMessageFoldersInput!"
                    ]
                }
            ],
            "updateMyUserApplicationVariable": [
                5,
                {
                    "applicationUniversalIdentifier": [
                        1,
                        "String!"
                    ],
                    "key": [
                        1,
                        "String!"
                    ],
                    "value": [
                        1,
                        "String!"
                    ]
                }
            ],
            "updateNavigationMenuItem": [
                436,
                {
                    "input": [
                        650,
                        "UpdateOneNavigationMenuItemInput!"
                    ]
                }
            ],
            "updateOneAgent": [
                4,
                {
                    "input": [
                        620,
                        "UpdateAgentInput!"
                    ]
                }
            ],
            "updateOneApplicationVariable": [
                5,
                {
                    "applicationId": [
                        614
                    ],
                    "key": [
                        1,
                        "String!"
                    ],
                    "value": [
                        1,
                        "String!"
                    ]
                }
            ],
            "updateOneField": [
                304,
                {
                    "input": [
                        649,
                        "UpdateOneFieldMetadataInput!"
                    ]
                }
            ],
            "updateOneLogicFunction": [
                5,
                {
                    "input": [
                        638,
                        "UpdateLogicFunctionFromSourceInput!"
                    ]
                }
            ],
            "updateOneObject": [
                439,
                {
                    "input": [
                        651,
                        "UpdateOneObjectInput!"
                    ]
                }
            ],
            "updateOneRole": [
                520,
                {
                    "updateRoleInput": [
                        661,
                        "UpdateRoleInput!"
                    ]
                }
            ],
            "updatePageLayout": [
                461,
                {
                    "id": [
                        1,
                        "String!"
                    ],
                    "input": [
                        654,
                        "UpdatePageLayoutInput!"
                    ]
                }
            ],
            "updatePageLayoutTab": [
                467,
                {
                    "id": [
                        1,
                        "String!"
                    ],
                    "input": [
                        655,
                        "UpdatePageLayoutTabInput!"
                    ]
                }
            ],
            "updatePageLayoutWidget": [
                470,
                {
                    "id": [
                        1,
                        "String!"
                    ],
                    "input": [
                        657,
                        "UpdatePageLayoutWidgetInput!"
                    ]
                }
            ],
            "updatePageLayoutWithTabsAndWidgets": [
                461,
                {
                    "id": [
                        1,
                        "String!"
                    ],
                    "input": [
                        659,
                        "UpdatePageLayoutWithTabsInput!"
                    ]
                }
            ],
            "updatePasswordViaResetToken": [
                372,
                {
                    "newPassword": [
                        1,
                        "String!"
                    ],
                    "passwordResetToken": [
                        1,
                        "String!"
                    ]
                }
            ],
            "updateRelatedRecordPath": [
                512,
                {
                    "input": [
                        660,
                        "UpdateRelatedRecordPathInput!"
                    ]
                }
            ],
            "updateSkill": [
                575,
                {
                    "input": [
                        663,
                        "UpdateSkillInput!"
                    ]
                }
            ],
            "updateTabPresence": [
                5,
                {
                    "input": [
                        664,
                        "UpdateTabPresenceInput!"
                    ]
                }
            ],
            "updateTimelineActivityType": [
                590,
                {
                    "input": [
                        665,
                        "UpdateTimelineActivityTypeInput!"
                    ]
                }
            ],
            "updateUnsubscribeTopic": [
                617,
                {
                    "input": [
                        666,
                        "UpdateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "updateUsageLimit": [
                707,
                {
                    "input": [
                        667,
                        "UpdateUsageLimitInput!"
                    ]
                }
            ],
            "updateUserCreditsFallback": [
                129,
                {
                    "userCreditsFallback": [
                        722,
                        "UserCreditsFallback!"
                    ]
                }
            ],
            "updateUserEmail": [
                5,
                {
                    "newEmail": [
                        1,
                        "String!"
                    ],
                    "otp": [
                        1
                    ],
                    "verifyEmailRedirectPath": [
                        1
                    ]
                }
            ],
            "updateValidationRule": [
                727,
                {
                    "input": [
                        668,
                        "UpdateValidationRuleInput!"
                    ]
                }
            ],
            "updateView": [
                732,
                {
                    "id": [
                        1,
                        "String!"
                    ],
                    "input": [
                        679,
                        "UpdateViewInput!"
                    ]
                }
            ],
            "updateViewField": [
                735,
                {
                    "input": [
                        672,
                        "UpdateViewFieldInput!"
                    ]
                }
            ],
            "updateViewFieldGroup": [
                736,
                {
                    "input": [
                        670,
                        "UpdateViewFieldGroupInput!"
                    ]
                }
            ],
            "updateViewFilter": [
                745,
                {
                    "input": [
                        675,
                        "UpdateViewFilterInput!"
                    ]
                }
            ],
            "updateViewFilterGroup": [
                746,
                {
                    "id": [
                        1,
                        "String!"
                    ],
                    "input": [
                        674,
                        "UpdateViewFilterGroupInput!"
                    ]
                }
            ],
            "updateViewGroup": [
                749,
                {
                    "input": [
                        677,
                        "UpdateViewGroupInput!"
                    ]
                }
            ],
            "updateViewSort": [
                753,
                {
                    "input": [
                        680,
                        "UpdateViewSortInput!"
                    ]
                }
            ],
            "updateWebhook": [
                756,
                {
                    "input": [
                        682,
                        "UpdateWebhookInput!"
                    ]
                }
            ],
            "updateWorkspace": [
                764,
                {
                    "data": [
                        686,
                        "UpdateWorkspaceInput!"
                    ]
                }
            ],
            "updateWorkspaceAllowedEmbeddingOrigins": [
                764,
                {
                    "data": [
                        684,
                        "UpdateWorkspaceAllowedEmbeddingOriginsInput!"
                    ]
                }
            ],
            "updateWorkspaceIframeMediaPermissions": [
                764,
                {
                    "data": [
                        685,
                        "UpdateWorkspaceIframeMediaPermissionsInput!"
                    ]
                }
            ],
            "updateWorkspaceMemberRole": [
                774,
                {
                    "roleId": [
                        614,
                        "UUID!"
                    ],
                    "workspaceMemberId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "updateWorkspaceMemberSettings": [
                5,
                {
                    "input": [
                        687,
                        "UpdateWorkspaceMemberSettingsInput!"
                    ]
                }
            ],
            "uploadAppTarball": [
                97,
                {
                    "file": [
                        688,
                        "Upload!"
                    ],
                    "universalIdentifier": [
                        1
                    ]
                }
            ],
            "uploadApplicationFile": [
                315,
                {
                    "applicationUniversalIdentifier": [
                        1,
                        "String!"
                    ],
                    "file": [
                        688,
                        "Upload!"
                    ],
                    "fileFolder": [
                        317,
                        "FileFolder!"
                    ],
                    "filePath": [
                        1,
                        "String!"
                    ]
                }
            ],
            "uploadFilesFieldFileByUniversalIdentifier": [
                319,
                {
                    "fieldMetadataUniversalIdentifier": [
                        1,
                        "String!"
                    ],
                    "file": [
                        688,
                        "Upload!"
                    ]
                }
            ],
            "uploadNewWorkspaceLogo": [
                319,
                {
                    "file": [
                        688,
                        "Upload!"
                    ],
                    "workspaceId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "uploadWorkspaceLogo": [
                319,
                {
                    "file": [
                        688,
                        "Upload!"
                    ]
                }
            ],
            "uploadWorkspaceMemberProfilePicture": [
                319,
                {
                    "file": [
                        688,
                        "Upload!"
                    ]
                }
            ],
            "upsertFieldPermissions": [
                311,
                {
                    "upsertFieldPermissionsInput": [
                        689,
                        "UpsertFieldPermissionsInput!"
                    ]
                }
            ],
            "upsertFieldsWidget": [
                732,
                {
                    "input": [
                        692,
                        "UpsertFieldsWidgetInput!"
                    ]
                }
            ],
            "upsertObjectPermissions": [
                447,
                {
                    "upsertObjectPermissionsInput": [
                        693,
                        "UpsertObjectPermissionsInput!"
                    ]
                }
            ],
            "upsertPermissionFlags": [
                521,
                {
                    "upsertPermissionFlagsInput": [
                        694,
                        "UpsertPermissionFlagsInput!"
                    ]
                }
            ],
            "upsertRowLevelPermissionRules": [
                696,
                {
                    "input": [
                        695,
                        "UpsertRowLevelPermissionRulesInput!"
                    ]
                }
            ],
            "upsertViewWidget": [
                732,
                {
                    "input": [
                        697,
                        "UpsertViewWidgetInput!"
                    ]
                }
            ],
            "upsertWebPushSubscription": [
                5,
                {
                    "input": [
                        703,
                        "UpsertWebPushSubscriptionInput!"
                    ]
                }
            ],
            "validateApprovedAccessDomain": [
                105,
                {
                    "input": [
                        725,
                        "ValidateApprovedAccessDomainInput!"
                    ]
                }
            ],
            "verifyEmailAndGetLoginToken": [
                729,
                {
                    "captchaToken": [
                        1
                    ],
                    "email": [
                        1,
                        "String!"
                    ],
                    "emailVerificationToken": [
                        1,
                        "String!"
                    ],
                    "origin": [
                        1,
                        "String!"
                    ]
                }
            ],
            "verifyEmailAndGetWorkspaceAgnosticToken": [
                116,
                {
                    "captchaToken": [
                        1
                    ],
                    "email": [
                        1,
                        "String!"
                    ],
                    "emailVerificationToken": [
                        1,
                        "String!"
                    ]
                }
            ],
            "verifyEmailingDomain": [
                273,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "verifyTwoFactorAuthenticationMethodForAuthenticatedUser": [
                730,
                {
                    "otp": [
                        1,
                        "String!"
                    ]
                }
            ],
            "__typename": [
                1
            ]
        },
        "NativeModelCapabilities": {
            "twitterSearch": [
                5
            ],
            "webSearch": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "NavigationMenuItem": {
            "agentChatChannelId": [
                614
            ],
            "agentId": [
                614
            ],
            "applicationId": [
                614
            ],
            "builtInSectionKey": [
                1
            ],
            "color": [
                1
            ],
            "conditionalAvailability": [
                374
            ],
            "createdAt": [
                243
            ],
            "folderId": [
                614
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "inboxChannelId": [
                614
            ],
            "isActive": [
                5
            ],
            "link": [
                1
            ],
            "name": [
                1
            ],
            "nativePageKey": [
                1
            ],
            "pageLayoutId": [
                614
            ],
            "parentId": [
                614
            ],
            "position": [
                7
            ],
            "targetObjectMetadataId": [
                614
            ],
            "targetRecordId": [
                614
            ],
            "targetRecordIdentifier": [
                500
            ],
            "type": [
                437
            ],
            "universalIdentifier": [
                614
            ],
            "updatedAt": [
                243
            ],
            "userWorkspaceId": [
                614
            ],
            "viewId": [
                614
            ],
            "visibleItemLimit": [
                11
            ],
            "workflowId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "NavigationMenuItemType": {},
        "NotesConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "Object": {
            "applicationId": [
                614
            ],
            "color": [
                1
            ],
            "createdAt": [
                243
            ],
            "description": [
                1
            ],
            "disabledObjectPermissionActions": [
                1
            ],
            "duplicateCriteria": [
                1
            ],
            "fields": [
                442,
                {
                    "filter": [
                        309,
                        "FieldFilter!"
                    ],
                    "paging": [
                        241,
                        "CursorPaging!"
                    ]
                }
            ],
            "fieldsList": [
                304
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "imageIdentifierFieldMetadataId": [
                614
            ],
            "indexMetadataList": [
                363
            ],
            "indexMetadatas": [
                444,
                {
                    "filter": [
                        366,
                        "IndexFilter!"
                    ],
                    "paging": [
                        241,
                        "CursorPaging!"
                    ]
                }
            ],
            "isActive": [
                5
            ],
            "isAuditLogged": [
                5
            ],
            "isLabelSyncedWithName": [
                5
            ],
            "isRemote": [
                5
            ],
            "isSearchable": [
                5
            ],
            "isSystem": [
                5
            ],
            "isUICreatable": [
                5
            ],
            "isUIEditable": [
                5
            ],
            "isUIReadOnly": [
                5
            ],
            "labelIdentifierFieldMetadataId": [
                614
            ],
            "labelPlural": [
                1
            ],
            "labelSingular": [
                1
            ],
            "namePlural": [
                1
            ],
            "nameSingular": [
                1
            ],
            "openRecordIn": [
                446
            ],
            "searchFieldMetadataList": [
                544
            ],
            "shortcut": [
                1
            ],
            "universalIdentifier": [
                1
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "ObjectConnection": {
            "edges": [
                441
            ],
            "pageInfo": [
                460
            ],
            "__typename": [
                1
            ]
        },
        "ObjectEdge": {
            "cursor": [
                193
            ],
            "node": [
                439
            ],
            "__typename": [
                1
            ]
        },
        "ObjectFieldsConnection": {
            "edges": [
                308
            ],
            "pageInfo": [
                460
            ],
            "__typename": [
                1
            ]
        },
        "ObjectFilter": {
            "and": [
                443
            ],
            "id": [
                615
            ],
            "isActive": [
                151
            ],
            "isRemote": [
                151
            ],
            "isSearchable": [
                151
            ],
            "isSystem": [
                151
            ],
            "isUICreatable": [
                151
            ],
            "isUIEditable": [
                151
            ],
            "isUIReadOnly": [
                151
            ],
            "or": [
                443
            ],
            "universalIdentifier": [
                615
            ],
            "__typename": [
                1
            ]
        },
        "ObjectIndexMetadatasConnection": {
            "edges": [
                364
            ],
            "pageInfo": [
                460
            ],
            "__typename": [
                1
            ]
        },
        "ObjectMetadataCommandMenuItemPayload": {
            "objectMetadataItemId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ObjectOpenRecordIn": {},
        "ObjectPermission": {
            "canDestroyObjectRecords": [
                5
            ],
            "canReadObjectRecords": [
                5
            ],
            "canSoftDeleteObjectRecords": [
                5
            ],
            "canUpdateObjectRecords": [
                5
            ],
            "objectMetadataId": [
                614
            ],
            "restrictedFields": [
                374
            ],
            "rowLevelPermissionPredicateGroups": [
                525
            ],
            "rowLevelPermissionPredicates": [
                524
            ],
            "uneditableFields": [
                614
            ],
            "unreadableFields": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ObjectPermissionInput": {
            "canDestroyObjectRecords": [
                5
            ],
            "canReadObjectRecords": [
                5
            ],
            "canSoftDeleteObjectRecords": [
                5
            ],
            "canUpdateObjectRecords": [
                5
            ],
            "objectMetadataId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ObjectRecordCount": {
            "objectNamePlural": [
                1
            ],
            "totalCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "ObjectRecordEvent": {
            "action": [
                242
            ],
            "objectNameSingular": [
                1
            ],
            "properties": [
                451
            ],
            "recordId": [
                1
            ],
            "userId": [
                1
            ],
            "workspaceMemberId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ObjectRecordEventProperties": {
            "after": [
                374
            ],
            "before": [
                374
            ],
            "diff": [
                374
            ],
            "updatedFields": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ObjectRecordEventWithQueryIds": {
            "objectRecordEvent": [
                450
            ],
            "queryIds": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ObjectRecordGroupByDateGranularity": {},
        "ObjectRecordsPermissions": {
            "canCreateAllRecords": [
                5
            ],
            "canDestroyAllRecords": [
                5
            ],
            "canReadAllRecords": [
                5
            ],
            "canReadSomeRecords": [
                5
            ],
            "canSoftDeleteAllRecords": [
                5
            ],
            "canUpdateAllRecords": [
                5
            ],
            "objectMetadataId": [
                614
            ],
            "restrictedFields": [
                374
            ],
            "rowLevelRecordsPermissions": [
                532
            ],
            "uneditableFields": [
                614
            ],
            "unreadableFields": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "OnboardingStatus": {},
        "OnboardingStepNavigation": {
            "onboardingStatus": [
                455
            ],
            "previousOnboardingStatus": [
                455
            ],
            "__typename": [
                1
            ]
        },
        "OnboardingStepSuccess": {
            "success": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "OpenRecordIn": {},
        "PageFilterValueInput": {
            "operand": [
                748
            ],
            "pageLayoutFilterId": [
                614
            ],
            "value": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "PageInfo": {
            "endCursor": [
                193
            ],
            "hasNextPage": [
                5
            ],
            "hasPreviousPage": [
                5
            ],
            "startCursor": [
                193
            ],
            "__typename": [
                1
            ]
        },
        "PageLayout": {
            "applicationId": [
                614
            ],
            "createdAt": [
                243
            ],
            "defaultTabToFocusOnMobileAndSidePanelId": [
                614
            ],
            "deletedAt": [
                243
            ],
            "filters": [
                462
            ],
            "id": [
                614
            ],
            "isFirstTabPinned": [
                5
            ],
            "isSystemSideEffect": [
                5
            ],
            "name": [
                1
            ],
            "objectMetadataId": [
                614
            ],
            "tabs": [
                467
            ],
            "type": [
                469
            ],
            "universalIdentifier": [
                614
            ],
            "updatedAt": [
                243
            ],
            "width": [
                476
            ],
            "__typename": [
                1
            ]
        },
        "PageLayoutFilter": {
            "bindings": [
                463
            ],
            "defaultValue": [
                464
            ],
            "fieldMetadataId": [
                614
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "label": [
                1
            ],
            "position": [
                7
            ],
            "targetObjectMetadataId": [
                614
            ],
            "type": [
                466
            ],
            "__typename": [
                1
            ]
        },
        "PageLayoutFilterBinding": {
            "fieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "pageLayoutWidgetId": [
                614
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "PageLayoutFilterDefaultValue": {
            "operand": [
                748
            ],
            "value": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "PageLayoutFilterDefaultValueInput": {
            "operand": [
                748
            ],
            "value": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "PageLayoutFilterType": {},
        "PageLayoutTab": {
            "applicationId": [
                614
            ],
            "conditionalAvailability": [
                374
            ],
            "createdAt": [
                243
            ],
            "deletedAt": [
                243
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isOverridden": [
                5
            ],
            "isSystemSideEffect": [
                5
            ],
            "layoutMode": [
                468
            ],
            "pageLayoutId": [
                614
            ],
            "position": [
                7
            ],
            "title": [
                1
            ],
            "universalIdentifier": [
                614
            ],
            "updatedAt": [
                243
            ],
            "widgets": [
                470
            ],
            "__typename": [
                1
            ]
        },
        "PageLayoutTabLayoutMode": {},
        "PageLayoutType": {},
        "PageLayoutWidget": {
            "applicationGrantedIframeMediaPermissions": [
                346
            ],
            "applicationId": [
                614
            ],
            "applicationName": [
                1
            ],
            "conditionalAvailability": [
                374
            ],
            "conditionalAvailabilityExpression": [
                1
            ],
            "conditionalDisplay": [
                374
            ],
            "configuration": [
                757
            ],
            "createdAt": [
                243
            ],
            "deletedAt": [
                243
            ],
            "gridPosition": [
                343
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isOverridden": [
                5
            ],
            "isSystemSideEffect": [
                5
            ],
            "objectMetadataId": [
                614
            ],
            "pageLayoutTabId": [
                614
            ],
            "position": [
                473
            ],
            "title": [
                1
            ],
            "type": [
                759
            ],
            "universalIdentifier": [
                614
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "PageLayoutWidgetCanvasPosition": {
            "layoutMode": [
                468
            ],
            "__typename": [
                1
            ]
        },
        "PageLayoutWidgetGridPosition": {
            "column": [
                11
            ],
            "columnSpan": [
                11
            ],
            "layoutMode": [
                468
            ],
            "row": [
                11
            ],
            "rowSpan": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "PageLayoutWidgetPosition": {
            "on_PageLayoutWidgetCanvasPosition": [
                471
            ],
            "on_PageLayoutWidgetGridPosition": [
                472
            ],
            "on_PageLayoutWidgetVerticalListPosition": [
                475
            ],
            "__typename": [
                1
            ]
        },
        "PageLayoutWidgetVerticalListHeightBehavior": {},
        "PageLayoutWidgetVerticalListPosition": {
            "heightBehavior": [
                474
            ],
            "index": [
                11
            ],
            "layoutMode": [
                468
            ],
            "__typename": [
                1
            ]
        },
        "PageLayoutWidth": {},
        "PathCommandMenuItemPayload": {
            "path": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "PermissionFlag": {
            "applicationId": [
                614
            ],
            "createdAt": [
                243
            ],
            "description": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "key": [
                1
            ],
            "label": [
                1
            ],
            "permissionType": [
                1
            ],
            "universalIdentifier": [
                614
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "PermissionFlagType": {},
        "PieChartConfiguration": {
            "aggregateFieldMetadataId": [
                614
            ],
            "aggregateOperation": [
                31
            ],
            "color": [
                1
            ],
            "configurationType": [
                758
            ],
            "dateGranularity": [
                453
            ],
            "description": [
                1
            ],
            "displayCategoryLabel": [
                5
            ],
            "displayDataLabel": [
                5
            ],
            "displayLegend": [
                5
            ],
            "filter": [
                374
            ],
            "firstDayOfTheWeek": [
                11
            ],
            "groupByFieldMetadataId": [
                614
            ],
            "groupBySubFieldName": [
                1
            ],
            "hideEmptyCategory": [
                5
            ],
            "manualSortOrder": [
                1
            ],
            "numberFormat": [
                170
            ],
            "orderBy": [
                342
            ],
            "showCenterMetric": [
                5
            ],
            "splitMultiValueFields": [
                5
            ],
            "timezone": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "PieChartData": {
            "centerMetricRawValue": [
                1
            ],
            "data": [
                483
            ],
            "formattedToRawLookup": [
                374
            ],
            "hasTooManyGroups": [
                5
            ],
            "showCenterMetric": [
                5
            ],
            "showDataLabels": [
                5
            ],
            "showLegend": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "PieChartDataInput": {
            "configuration": [
                374
            ],
            "objectMetadataId": [
                614
            ],
            "pageFilterValues": [
                459
            ],
            "widgetId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "PieChartDataItem": {
            "key": [
                1
            ],
            "value": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "PlaceDetailsResult": {
            "city": [
                1
            ],
            "country": [
                1
            ],
            "location": [
                386
            ],
            "postcode": [
                1
            ],
            "state": [
                1
            ],
            "street": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "PreviewMessageCampaignAudienceInput": {
            "listId": [
                1
            ],
            "unsubscribeTopicId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "PreviewMessageCampaignSendInput": {
            "campaignId": [
                1
            ],
            "scheduledAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "PreviewMessageCampaignSendOutputDTO": {
            "audience": [
                163
            ],
            "blockers": [
                406
            ],
            "__typename": [
                1
            ]
        },
        "PublicApplicationRegistration": {
            "id": [
                614
            ],
            "isClaimingVerifiedClientName": [
                5
            ],
            "isVerified": [
                5
            ],
            "logoUrl": [
                1
            ],
            "name": [
                1
            ],
            "oAuthScopes": [
                1
            ],
            "websiteUrl": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "PublicCalendarChannel": {
            "connectedAccount": [
                189
            ],
            "connectedAccountId": [
                614
            ],
            "handle": [
                1
            ],
            "id": [
                614
            ],
            "visibility": [
                156
            ],
            "__typename": [
                1
            ]
        },
        "PublicConnectionParametersOutput": {
            "connectionSecurity": [
                270
            ],
            "host": [
                1
            ],
            "port": [
                7
            ],
            "username": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "PublicDomain": {
            "applicationId": [
                614
            ],
            "createdAt": [
                243
            ],
            "domain": [
                1
            ],
            "id": [
                614
            ],
            "isValidated": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "PublicFeatureFlag": {
            "key": [
                303
            ],
            "metadata": [
                493
            ],
            "__typename": [
                1
            ]
        },
        "PublicFeatureFlagMetadata": {
            "description": [
                1
            ],
            "icon": [
                1
            ],
            "imagePath": [
                1
            ],
            "label": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "PublicImapSmtpCaldavConnectionParameters": {
            "CALDAV": [
                490
            ],
            "IMAP": [
                490
            ],
            "SMTP": [
                490
            ],
            "__typename": [
                1
            ]
        },
        "PublicWorkspaceData": {
            "accentColor": [
                1
            ],
            "authBypassProviders": [
                107
            ],
            "authProviders": [
                108
            ],
            "displayName": [
                1
            ],
            "id": [
                614
            ],
            "logo": [
                1
            ],
            "uiScale": [
                1
            ],
            "workspaceUrls": [
                783
            ],
            "__typename": [
                1
            ]
        },
        "PublicWorkspaceDataSummary": {
            "displayName": [
                1
            ],
            "id": [
                614
            ],
            "logo": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "Query": {
            "agentChatChannelRoles": [
                9
            ],
            "agentChatChannelSummaries": [
                10
            ],
            "agentChatChannelThreadIds": [
                13,
                {
                    "after": [
                        1
                    ],
                    "assignment": [
                        8
                    ],
                    "channelId": [
                        614,
                        "UUID!"
                    ],
                    "filter": [
                        12
                    ],
                    "first": [
                        11
                    ],
                    "status": [
                        14
                    ]
                }
            ],
            "agentChatChannels": [
                6
            ],
            "agentRunInsights": [
                27,
                {
                    "agentId": [
                        614,
                        "UUID!"
                    ],
                    "timeZone": [
                        1,
                        "String!"
                    ]
                }
            ],
            "agentRunSummaries": [
                28
            ],
            "agentRuns": [
                26,
                {
                    "agentId": [
                        614,
                        "UUID!"
                    ],
                    "limit": [
                        11,
                        "Int!"
                    ]
                }
            ],
            "aiChatUsage": [
                35
            ],
            "aiChatUserCreditsUsage": [
                36
            ],
            "apiKey": [
                47,
                {
                    "input": [
                        330,
                        "GetApiKeyInput!"
                    ]
                }
            ],
            "apiKeys": [
                47
            ],
            "appConnection": [
                50,
                {
                    "id": [
                        18,
                        "ID!"
                    ]
                }
            ],
            "appConnections": [
                50,
                {
                    "filter": [
                        383
                    ]
                }
            ],
            "appKeyValue": [
                51,
                {
                    "key": [
                        1,
                        "String!"
                    ],
                    "scope": [
                        52
                    ]
                }
            ],
            "appMessageChannels": [
                407,
                {
                    "filter": [
                        384
                    ]
                }
            ],
            "appMessageFolders": [
                414,
                {
                    "filter": [
                        385
                    ]
                }
            ],
            "applicationConnectedAccounts": [
                65,
                {
                    "applicationId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "applicationConnectionProviders": [
                67,
                {
                    "applicationId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "applicationCoreGraphqlSchema": [
                1,
                {
                    "applicationUniversalIdentifier": [
                        1,
                        "String!"
                    ]
                }
            ],
            "applicationRegistrationTarballUrl": [
                1,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "applicationSdkClientChecksums": [
                543,
                {
                    "applicationId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "barChartData": [
                119,
                {
                    "input": [
                        120,
                        "BarChartDataInput!"
                    ]
                }
            ],
            "billingApplicationConnectedAccountOwners": [
                126
            ],
            "billingPartnerCode": [
                134
            ],
            "billingPlans": [
                136
            ],
            "billingPortalSession": [
                143,
                {
                    "forPaymentMethodUpdate": [
                        5
                    ],
                    "returnUrlPath": [
                        1
                    ]
                }
            ],
            "calendarChannels": [
                489
            ],
            "callRecordingIdForCalendarEvent": [
                614,
                {
                    "calendarEventId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "callRecordingIdForCall": [
                614,
                {
                    "callId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "chatMessages": [
                22,
                {
                    "agentUniversalIdentifier": [
                        614
                    ],
                    "threadId": [
                        614
                    ],
                    "threadKey": [
                        1
                    ]
                }
            ],
            "chatStreamCatchupChunks": [
                172,
                {
                    "agentUniversalIdentifier": [
                        614
                    ],
                    "threadId": [
                        614
                    ],
                    "threadKey": [
                        1
                    ]
                }
            ],
            "chatThread": [
                17,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "checkUserExists": [
                175,
                {
                    "captchaToken": [
                        1
                    ],
                    "email": [
                        1,
                        "String!"
                    ]
                }
            ],
            "checkWorkspaceInviteHashIsValid": [
                773,
                {
                    "inviteHash": [
                        1,
                        "String!"
                    ]
                }
            ],
            "checkWorkspaceSubdomainAvailability": [
                581,
                {
                    "subdomain": [
                        1,
                        "String!"
                    ]
                }
            ],
            "commandMenuItem": [
                183,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "commandMenuItems": [
                183
            ],
            "compileEmailDocumentHtml": [
                186,
                {
                    "body": [
                        1,
                        "String!"
                    ],
                    "shouldPrettify": [
                        5
                    ]
                }
            ],
            "connectionChecks": [
                192,
                {
                    "connectionProviderId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "currentUser": [
                720
            ],
            "currentUserApplicationAuthorizations": [
                58
            ],
            "currentUserSessions": [
                723
            ],
            "currentWorkspace": [
                764
            ],
            "enterpriseCheckoutSession": [
                1,
                {
                    "billingInterval": [
                        1
                    ]
                }
            ],
            "enterprisePortalSession": [
                1,
                {
                    "returnUrlPath": [
                        1
                    ]
                }
            ],
            "enterpriseSubscriptionStatus": [
                288
            ],
            "eventLogs": [
                295,
                {
                    "input": [
                        294,
                        "EventLogQueryInput!"
                    ]
                }
            ],
            "exportApplication": [
                71,
                {
                    "shouldIncludeDependencies": [
                        5
                    ],
                    "shouldIncludeLogicFunctionSources": [
                        5
                    ],
                    "shouldIncludePublicAssets": [
                        5
                    ],
                    "shouldIncludeSourceDependencies": [
                        5
                    ],
                    "shouldIncludeSourceFiles": [
                        5
                    ],
                    "universalIdentifier": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "field": [
                304,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "fields": [
                306,
                {
                    "filter": [
                        309,
                        "FieldFilter!"
                    ],
                    "paging": [
                        241,
                        "CursorPaging!"
                    ]
                }
            ],
            "findApplicationFiles": [
                76,
                {
                    "applicationUniversalIdentifier": [
                        1,
                        "String!"
                    ]
                }
            ],
            "findApplicationPendingDeferredOperationCount": [
                11,
                {
                    "universalIdentifier": [
                        1,
                        "String!"
                    ]
                }
            ],
            "findApplicationRegistrationByClientId": [
                488,
                {
                    "clientId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "findApplicationRegistrationByUniversalIdentifier": [
                97,
                {
                    "universalIdentifier": [
                        1,
                        "String!"
                    ]
                }
            ],
            "findApplicationRegistrationMonitoring": [
                84,
                {
                    "id": [
                        1,
                        "String!"
                    ],
                    "periodEnd": [
                        243
                    ],
                    "periodStart": [
                        243
                    ]
                }
            ],
            "findApplicationRegistrationStats": [
                99,
                {
                    "id": [
                        1,
                        "String!"
                    ],
                    "periodEnd": [
                        243
                    ],
                    "periodStart": [
                        243
                    ]
                }
            ],
            "findApplicationRegistrationVariables": [
                101,
                {
                    "applicationRegistrationId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "findClaimableApplicationRegistration": [
                176,
                {
                    "sourcePackage": [
                        1
                    ],
                    "universalIdentifier": [
                        1
                    ]
                }
            ],
            "findInstallApplicationJobStatus": [
                377,
                {
                    "jobId": [
                        1
                    ],
                    "universalIdentifier": [
                        1,
                        "String!"
                    ]
                }
            ],
            "findManyAgents": [
                4
            ],
            "findManyApplicationRegistrations": [
                97
            ],
            "findManyApplications": [
                57
            ],
            "findManyEventMetadata": [
                298
            ],
            "findManyLogicFunctions": [
                387
            ],
            "findManyMarketplaceApps": [
                396,
                {
                    "universalIdentifiers": [
                        1,
                        "[String!]"
                    ]
                }
            ],
            "findManyPublicDomains": [
                491
            ],
            "findMarketplaceAppDetail": [
                397,
                {
                    "universalIdentifier": [
                        1,
                        "String!"
                    ]
                }
            ],
            "findOneAgent": [
                4,
                {
                    "input": [
                        21,
                        "AgentIdInput!"
                    ]
                }
            ],
            "findOneApplication": [
                57,
                {
                    "id": [
                        614
                    ],
                    "universalIdentifier": [
                        614
                    ]
                }
            ],
            "findOneApplicationRegistration": [
                97,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "findOneLogicFunction": [
                387,
                {
                    "input": [
                        391,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "findUninstallApplicationJobStatus": [
                377,
                {
                    "jobId": [
                        1
                    ],
                    "universalIdentifier": [
                        1,
                        "String!"
                    ]
                }
            ],
            "findUpgradeApplicationJobStatus": [
                377,
                {
                    "jobId": [
                        1
                    ],
                    "universalIdentifier": [
                        1,
                        "String!"
                    ]
                }
            ],
            "findWorkspaceAiStats": [
                766
            ],
            "findWorkspaceFromInviteHash": [
                771,
                {
                    "inviteHash": [
                        1,
                        "String!"
                    ]
                }
            ],
            "findWorkspaceInvitations": [
                772
            ],
            "frontComponent": [
                324,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "frontComponents": [
                324
            ],
            "getAddressDetails": [
                484,
                {
                    "placeId": [
                        1,
                        "String!"
                    ],
                    "token": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getAiSystemPromptPreview": [
                41
            ],
            "getApiKeyRoles": [
                520
            ],
            "getApprovedAccessDomains": [
                105
            ],
            "getAutoCompleteAddress": [
                113,
                {
                    "address": [
                        1,
                        "String!"
                    ],
                    "country": [
                        1
                    ],
                    "isFieldCity": [
                        5
                    ],
                    "token": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getAvailablePackages": [
                374,
                {
                    "input": [
                        391,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "getConnectedImapSmtpCaldavAccount": [
                191,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "getEmailingDomains": [
                273
            ],
            "getInviteSuggestions": [
                373
            ],
            "getJobs": [
                377,
                {
                    "jobIds": [
                        1,
                        "[String!]!"
                    ]
                }
            ],
            "getLogicFunctionSourceCode": [
                1,
                {
                    "input": [
                        391,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "getPageLayout": [
                461,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutTab": [
                467,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutTabs": [
                467,
                {
                    "pageLayoutId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutWidget": [
                470,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutWidgets": [
                470,
                {
                    "pageLayoutTabId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getPageLayouts": [
                461,
                {
                    "objectMetadataId": [
                        1
                    ],
                    "pageLayoutType": [
                        469
                    ]
                }
            ],
            "getPermissionFlags": [
                478
            ],
            "getPublicWorkspaceDataByDomain": [
                495,
                {
                    "origin": [
                        1
                    ]
                }
            ],
            "getPublicWorkspaceDataById": [
                496,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "getResourceCreditUsage": [
                142
            ],
            "getRole": [
                520,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "getRoles": [
                520
            ],
            "getSSOIdentityProviders": [
                321
            ],
            "getToolIndex": [
                594
            ],
            "getToolInputSchema": [
                374,
                {
                    "toolName": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getUsageAnalytics": [
                704,
                {
                    "input": [
                        705
                    ]
                }
            ],
            "getView": [
                732,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getViewField": [
                735,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroup": [
                736,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroups": [
                736,
                {
                    "viewId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getViewFields": [
                735,
                {
                    "viewId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getViewFilter": [
                745,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroup": [
                746,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroups": [
                746,
                {
                    "viewId": [
                        1
                    ]
                }
            ],
            "getViewFilters": [
                745,
                {
                    "viewId": [
                        1
                    ]
                }
            ],
            "getViewGroup": [
                749,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getViewGroups": [
                749,
                {
                    "viewId": [
                        1
                    ]
                }
            ],
            "getViewSort": [
                753,
                {
                    "id": [
                        1,
                        "String!"
                    ]
                }
            ],
            "getViewSorts": [
                753,
                {
                    "viewId": [
                        1
                    ]
                }
            ],
            "getViews": [
                732,
                {
                    "objectMetadataId": [
                        1
                    ],
                    "viewTypes": [
                        755,
                        "[ViewType!]"
                    ]
                }
            ],
            "getWorkspaceCreationDefaults": [
                769
            ],
            "gettingStartedProgress": [
                333
            ],
            "gettingStartedWorkflowPreviews": [
                338
            ],
            "githubClaimAuthorizationUrl": [
                1,
                {
                    "applicationRegistrationId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "inboxAttention": [
                352
            ],
            "isApplicationStopped": [
                5,
                {
                    "applicationUniversalIdentifier": [
                        1,
                        "String!"
                    ]
                }
            ],
            "lineChartData": [
                379,
                {
                    "input": [
                        380,
                        "LineChartDataInput!"
                    ]
                }
            ],
            "listPlans": [
                136
            ],
            "mcpServer": [
                402,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "mcpServers": [
                402
            ],
            "messageSuppressions": [
                419,
                {
                    "input": [
                        322,
                        "FindMessageSuppressionsInput!"
                    ]
                }
            ],
            "metadataSharing": [
                425,
                {
                    "metadata": [
                        571,
                        "ShareableMetadataInput!"
                    ]
                }
            ],
            "metadataTranslations": [
                426,
                {
                    "input": [
                        429,
                        "MetadataTranslationsInput!"
                    ]
                }
            ],
            "minimalMetadata": [
                430
            ],
            "mostlyEmptyFieldMetadataIds": [
                614,
                {
                    "objectMetadataId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "myApplicationPreferences": [
                96
            ],
            "myCalendarChannels": [
                152,
                {
                    "connectedAccountId": [
                        614
                    ]
                }
            ],
            "myConnectedAccounts": [
                189
            ],
            "myMessageChannels": [
                407,
                {
                    "connectedAccountId": [
                        614
                    ]
                }
            ],
            "myMessageFolders": [
                414,
                {
                    "messageChannelId": [
                        614
                    ]
                }
            ],
            "myUserApplicationVariables": [
                775
            ],
            "navigationMenuItem": [
                436,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "navigationMenuItems": [
                436
            ],
            "object": [
                439,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "objectRecordCounts": [
                449
            ],
            "objects": [
                440,
                {
                    "filter": [
                        443,
                        "ObjectFilter!"
                    ],
                    "paging": [
                        241,
                        "CursorPaging!"
                    ]
                }
            ],
            "onlineWorkspaceMemberIds": [
                614
            ],
            "pieChartData": [
                481,
                {
                    "input": [
                        482,
                        "PieChartDataInput!"
                    ]
                }
            ],
            "previewMessageCampaignAudience": [
                163,
                {
                    "input": [
                        485,
                        "PreviewMessageCampaignAudienceInput!"
                    ]
                }
            ],
            "previewMessageCampaignSend": [
                487,
                {
                    "input": [
                        486,
                        "PreviewMessageCampaignSendInput!"
                    ]
                }
            ],
            "publicMarketplaceAppDetail": [
                397,
                {
                    "universalIdentifier": [
                        1,
                        "String!"
                    ]
                }
            ],
            "publicMarketplaceApps": [
                396
            ],
            "recordPermissions": [
                502,
                {
                    "targets": [
                        511,
                        "[RecordTargetInput!]!"
                    ]
                }
            ],
            "recordSharing": [
                507,
                {
                    "target": [
                        511,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "relatedRecordPaths": [
                512
            ],
            "rolesBypassingChannelVisibility": [
                522
            ],
            "skill": [
                575,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "skills": [
                575
            ],
            "timelineActivityTypes": [
                590
            ],
            "twoFactorAuthenticationBackupCodeStatus": [
                608
            ],
            "twoFactorAuthenticationRecoveryStatus": [
                613,
                {
                    "userId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "unsubscribeTopics": [
                617
            ],
            "usageLimits": [
                707
            ],
            "usageQuotaDefinitions": [
                711
            ],
            "usageQuotaScopeConsumption": [
                713,
                {
                    "input": [
                        714,
                        "UsageQuotaScopeInput!"
                    ]
                }
            ],
            "usageQuotasWithConsumption": [
                715
            ],
            "validatePasswordResetToken": [
                726,
                {
                    "passwordResetToken": [
                        1,
                        "String!"
                    ]
                }
            ],
            "validationRules": [
                727,
                {
                    "objectMetadataId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "validationRulesReadingField": [
                727,
                {
                    "fieldMetadataId": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "webhook": [
                756,
                {
                    "id": [
                        614,
                        "UUID!"
                    ]
                }
            ],
            "webhooks": [
                756
            ],
            "workspaceApplicationAuthorizations": [
                58,
                {
                    "applicationId": [
                        614
                    ]
                }
            ],
            "workspaceApplicationConnectedMemberCounts": [
                66
            ],
            "__typename": [
                1
            ]
        },
        "RatioAggregateConfig": {
            "fieldMetadataId": [
                614
            ],
            "optionValue": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "RecordExport": {
            "downloadPath": [
                1
            ],
            "errorMessage": [
                1
            ],
            "filename": [
                1
            ],
            "id": [
                614
            ],
            "progress": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "RecordIdentifier": {
            "id": [
                614
            ],
            "imageIdentifier": [
                1
            ],
            "labelIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "RecordPermissionsDTO": {
            "canDelete": [
                5
            ],
            "canRead": [
                5
            ],
            "canSoftDelete": [
                5
            ],
            "canUpdate": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "RecordPermissionsResult": {
            "objectMetadataId": [
                614
            ],
            "permissions": [
                501
            ],
            "recordId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "RecordShareAccessLevel": {},
        "RecordSharePrincipalInput": {
            "roleId": [
                614
            ],
            "workspaceMemberId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "RecordSharePrincipalType": {},
        "RecordShareRowCause": {},
        "RecordSharingDTO": {
            "canManageSharing": [
                5
            ],
            "hasManagedGeneralAccess": [
                5
            ],
            "isPrivate": [
                5
            ],
            "isShareable": [
                5
            ],
            "permissions": [
                501
            ],
            "roles": [
                509
            ],
            "shares": [
                508
            ],
            "__typename": [
                1
            ]
        },
        "RecordSharingGrantDTO": {
            "accessLevel": [
                503
            ],
            "id": [
                18
            ],
            "principalId": [
                614
            ],
            "principalRoleId": [
                614
            ],
            "principalType": [
                505
            ],
            "rowCause": [
                506
            ],
            "__typename": [
                1
            ]
        },
        "RecordSharingRoleDTO": {
            "canRead": [
                5
            ],
            "canUpdate": [
                5
            ],
            "id": [
                614
            ],
            "label": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "RecordTableConfiguration": {
            "configurationType": [
                758
            ],
            "isUIEditable": [
                5
            ],
            "recordLimit": [
                11
            ],
            "viewId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "RecordTargetInput": {
            "objectMetadataId": [
                614
            ],
            "recordId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "RelatedRecordPath": {
            "firstFieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isInherent": [
                5
            ],
            "objectMetadataId": [
                614
            ],
            "secondFieldMetadataId": [
                614
            ],
            "thirdFieldMetadataId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "Relation": {
            "sourceFieldMetadata": [
                304
            ],
            "sourceObjectMetadata": [
                439
            ],
            "targetFieldMetadata": [
                304
            ],
            "targetObjectMetadata": [
                439
            ],
            "type": [
                514
            ],
            "__typename": [
                1
            ]
        },
        "RelationType": {},
        "RemoveQueryFromEventStreamInput": {
            "eventStreamId": [
                1
            ],
            "queryId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ReportAppConnectionAuthFailureInput": {
            "id": [
                18
            ],
            "reason": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ResendEmailVerificationToken": {
            "success": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "RevokeApiKeyInput": {
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "RichTextBody": {
            "blocknote": [
                1
            ],
            "markdown": [
                1
            ],
            "tiptap": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "Role": {
            "agents": [
                4
            ],
            "apiKeys": [
                48
            ],
            "applicationId": [
                614
            ],
            "areRecordPermissionsEditable": [
                5
            ],
            "canAccessAllAgentChatChannels": [
                5
            ],
            "canAccessAllInboxChannels": [
                5
            ],
            "canAccessAllTools": [
                5
            ],
            "canBeAssignedToAgents": [
                5
            ],
            "canBeAssignedToApiKeys": [
                5
            ],
            "canBeAssignedToUsers": [
                5
            ],
            "canDestroyAllObjectRecords": [
                5
            ],
            "canReadAllObjectRecords": [
                5
            ],
            "canSoftDeleteAllObjectRecords": [
                5
            ],
            "canUpdateAllObjectRecords": [
                5
            ],
            "canUpdateAllSettings": [
                5
            ],
            "description": [
                1
            ],
            "fieldPermissions": [
                311
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isEditable": [
                5
            ],
            "label": [
                1
            ],
            "objectPermissions": [
                447
            ],
            "permissionFlags": [
                521
            ],
            "rowLevelPermissionFieldPermissions": [
                311
            ],
            "rowLevelPermissionPredicateGroups": [
                525
            ],
            "rowLevelPermissionPredicates": [
                524
            ],
            "rowLevelPermissionRules": [
                528
            ],
            "universalIdentifier": [
                614
            ],
            "workspaceMembers": [
                774
            ],
            "__typename": [
                1
            ]
        },
        "RolePermissionFlag": {
            "flag": [
                1
            ],
            "id": [
                614
            ],
            "roleId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "RolesBypassingChannelVisibility": {
            "calendarEvents": [
                169
            ],
            "messages": [
                169
            ],
            "__typename": [
                1
            ]
        },
        "RotateClientSecret": {
            "clientSecret": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "RowLevelPermissionPredicate": {
            "fieldMetadataId": [
                1
            ],
            "id": [
                1
            ],
            "objectMetadataId": [
                1
            ],
            "operand": [
                527
            ],
            "positionInRowLevelPermissionPredicateGroup": [
                7
            ],
            "relationFieldMetadataId": [
                1
            ],
            "roleId": [
                1
            ],
            "rowLevelPermissionPredicateGroupId": [
                1
            ],
            "rowLevelPermissionRuleId": [
                1
            ],
            "subFieldName": [
                1
            ],
            "value": [
                374
            ],
            "workspaceMemberFieldMetadataId": [
                1
            ],
            "workspaceMemberRelationFieldMetadataId": [
                1
            ],
            "workspaceMemberRelationFilterFieldMetadataId": [
                1
            ],
            "workspaceMemberRelationFilterValues": [
                1
            ],
            "workspaceMemberSubFieldName": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "RowLevelPermissionPredicateGroup": {
            "canDestroyRecords": [
                5
            ],
            "canReadRecords": [
                5
            ],
            "canSoftDeleteRecords": [
                5
            ],
            "canUpdateRecords": [
                5
            ],
            "id": [
                1
            ],
            "logicalOperator": [
                526
            ],
            "objectMetadataId": [
                1
            ],
            "parentRowLevelPermissionPredicateGroupId": [
                1
            ],
            "positionInRowLevelPermissionPredicateGroup": [
                7
            ],
            "roleId": [
                1
            ],
            "rowLevelPermissionRuleId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "RowLevelPermissionPredicateGroupLogicalOperator": {},
        "RowLevelPermissionPredicateOperand": {},
        "RowLevelPermissionRule": {
            "canCreateRecords": [
                5
            ],
            "canDestroyRecords": [
                5
            ],
            "canReadRecords": [
                5
            ],
            "canSoftDeleteRecords": [
                5
            ],
            "canUpdateRecords": [
                5
            ],
            "id": [
                614
            ],
            "objectMetadataId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "RowLevelPermissionRuleInput": {
            "canCreateRecords": [
                5
            ],
            "canDestroyRecords": [
                5
            ],
            "canReadRecords": [
                5
            ],
            "canSoftDeleteRecords": [
                5
            ],
            "canUpdateRecords": [
                5
            ],
            "id": [
                614
            ],
            "predicateGroups": [
                530
            ],
            "predicates": [
                531
            ],
            "__typename": [
                1
            ]
        },
        "RowLevelPermissionRulePredicateGroupInput": {
            "id": [
                614
            ],
            "logicalOperator": [
                526
            ],
            "position": [
                7
            ],
            "predicateGroups": [
                530
            ],
            "predicates": [
                531
            ],
            "__typename": [
                1
            ]
        },
        "RowLevelPermissionRulePredicateInput": {
            "fieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "operand": [
                527
            ],
            "position": [
                7
            ],
            "relationFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "value": [
                374
            ],
            "workspaceMemberFieldMetadataId": [
                1
            ],
            "workspaceMemberRelationFieldMetadataId": [
                614
            ],
            "workspaceMemberRelationFilterFieldMetadataId": [
                614
            ],
            "workspaceMemberRelationFilterValues": [
                1
            ],
            "workspaceMemberSubFieldName": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "RowLevelRecordsPermissions": {
            "canCreateRecords": [
                5
            ],
            "canDestroyRecords": [
                5
            ],
            "canReadRecords": [
                5
            ],
            "canSoftDeleteRecords": [
                5
            ],
            "canUpdateRecords": [
                5
            ],
            "predicateGroups": [
                525
            ],
            "predicates": [
                524
            ],
            "ruleId": [
                614
            ],
            "uneditableFields": [
                614
            ],
            "unreadableFields": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "RunAgentInput": {
            "additionalInstructions": [
                1
            ],
            "agentUniversalIdentifier": [
                1
            ],
            "input": [
                535
            ],
            "messages": [
                535
            ],
            "prompt": [
                1
            ],
            "responseFormat": [
                374
            ],
            "runAsWorkspaceMemberId": [
                614
            ],
            "thread": [
                538
            ],
            "waitForCompletion": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "RunAgentMessageAttachmentInput": {
            "fileId": [
                614
            ],
            "filename": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "RunAgentMessageInput": {
            "attachments": [
                534
            ],
            "content": [
                1
            ],
            "role": [
                536
            ],
            "__typename": [
                1
            ]
        },
        "RunAgentMessageRole": {},
        "RunAgentResult": {
            "error": [
                1
            ],
            "result": [
                374
            ],
            "runId": [
                614
            ],
            "status": [
                1
            ],
            "success": [
                5
            ],
            "threadId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "RunAgentThreadInput": {
            "key": [
                1
            ],
            "title": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "RunSettingsFormAiInput": {
            "form": [
                374
            ],
            "formType": [
                564
            ],
            "messages": [
                535
            ],
            "modelId": [
                1
            ],
            "runId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "SSOConnection": {
            "id": [
                614
            ],
            "issuer": [
                1
            ],
            "name": [
                1
            ],
            "status": [
                542
            ],
            "type": [
                344
            ],
            "__typename": [
                1
            ]
        },
        "SSOIdentityProvider": {
            "id": [
                614
            ],
            "issuer": [
                1
            ],
            "name": [
                1
            ],
            "status": [
                542
            ],
            "type": [
                344
            ],
            "__typename": [
                1
            ]
        },
        "SSOIdentityProviderStatus": {},
        "SdkClientChecksums": {
            "core": [
                1
            ],
            "metadata": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "SearchField": {
            "createdAt": [
                243
            ],
            "fieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "position": [
                7
            ],
            "tsVectorFieldMetadataId": [
                614
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "SendAppChannelMessageAttachmentInput": {
            "id": [
                614
            ],
            "name": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "SendAppChannelMessageEmailInput": {
            "bcc": [
                1
            ],
            "body": [
                1
            ],
            "cc": [
                1
            ],
            "inReplyTo": [
                1
            ],
            "subject": [
                1
            ],
            "to": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "SendAppChannelMessageInput": {
            "attachments": [
                545
            ],
            "email": [
                546
            ],
            "idempotencyKey": [
                614
            ],
            "messageChannelId": [
                614
            ],
            "messageThreadId": [
                614
            ],
            "text": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "SendAppChannelMessageOutput": {
            "messageId": [
                614
            ],
            "messageThreadId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "SendChatMessageResult": {
            "mentionedParticipantWorkspaceMemberIds": [
                614
            ],
            "messageId": [
                1
            ],
            "queued": [
                5
            ],
            "recipientParticipantWorkspaceMemberIds": [
                614
            ],
            "streamId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "SendEmailAttachmentInput": {
            "id": [
                1
            ],
            "name": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "SendEmailInput": {
            "bcc": [
                1
            ],
            "body": [
                1
            ],
            "cc": [
                1
            ],
            "connectedAccountId": [
                1
            ],
            "draftMessageId": [
                1
            ],
            "files": [
                550
            ],
            "fromHandle": [
                1
            ],
            "inReplyTo": [
                1
            ],
            "subject": [
                1
            ],
            "targetRecord": [
                553
            ],
            "to": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "SendEmailOutput": {
            "error": [
                1
            ],
            "messageThreadId": [
                1
            ],
            "success": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "SendEmailTargetRecordInput": {
            "objectNameSingular": [
                1
            ],
            "recordId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "SendEmailViaDomainOutput": {
            "messageId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "SendInboxMessageInput": {
            "assigneeWorkspaceMemberId": [
                614
            ],
            "idempotencyKey": [
                1
            ],
            "inboxChannelUniversalIdentifier": [
                614
            ],
            "text": [
                1
            ],
            "threadKey": [
                1
            ],
            "title": [
                1
            ],
            "toolCall": [
                374
            ],
            "toolCalls": [
                374
            ],
            "workspaceMemberIds": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "SendInboxMessageResult": {
            "threadId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "SendInvitations": {
            "errors": [
                1
            ],
            "result": [
                772
            ],
            "success": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "SendMessageCampaignInput": {
            "campaignId": [
                1
            ],
            "scheduledAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "SendMessageCampaignOutputDTO": {
            "audience": [
                163
            ],
            "campaignId": [
                1
            ],
            "queuedCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "SendMessageCampaignTestInput": {
            "body": [
                1
            ],
            "fromAddress": [
                1
            ],
            "subject": [
                1
            ],
            "toAddress": [
                1
            ],
            "unsubscribeTopicId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "Sentry": {
            "dsn": [
                1
            ],
            "environment": [
                1
            ],
            "release": [
                1
            ],
            "tracesSampleRate": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "SetAppKeyValueInput": {
            "key": [
                1
            ],
            "scope": [
                52
            ],
            "value": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "SetInboxAttentionPreferencesInput": {
            "preferences": [
                359
            ],
            "__typename": [
                1
            ]
        },
        "SettingsFormAiFormType": {},
        "SettingsFormAiResult": {
            "error": [
                1
            ],
            "formUpdate": [
                374
            ],
            "object": [
                374
            ],
            "runId": [
                614
            ],
            "success": [
                5
            ],
            "text": [
                1
            ],
            "usage": [
                40
            ],
            "__typename": [
                1
            ]
        },
        "SettingsMenuItem": {
            "applicationId": [
                614
            ],
            "createdAt": [
                243
            ],
            "frontComponentId": [
                614
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "position": [
                7
            ],
            "scope": [
                567
            ],
            "slug": [
                1
            ],
            "title": [
                1
            ],
            "universalIdentifier": [
                614
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "SettingsMenuItemScope": {},
        "SetupOIDCSsoInput": {
            "clientID": [
                1
            ],
            "clientSecret": [
                1
            ],
            "issuer": [
                1
            ],
            "name": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "SetupSAMLSsoInput": {
            "certificate": [
                1
            ],
            "fingerprint": [
                1
            ],
            "id": [
                614
            ],
            "issuer": [
                1
            ],
            "name": [
                1
            ],
            "ssoURL": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "SetupSso": {
            "id": [
                614
            ],
            "issuer": [
                1
            ],
            "name": [
                1
            ],
            "status": [
                542
            ],
            "type": [
                344
            ],
            "__typename": [
                1
            ]
        },
        "ShareableMetadataInput": {
            "metadataId": [
                614
            ],
            "metadataName": [
                572
            ],
            "__typename": [
                1
            ]
        },
        "ShareableMetadataName": {},
        "SignUp": {
            "isEmailVerified": [
                5
            ],
            "loginToken": [
                109
            ],
            "workspace": [
                784
            ],
            "__typename": [
                1
            ]
        },
        "SignUpInNewWorkspaceInput": {
            "affiliatePartnerName": [
                1
            ],
            "captchaToken": [
                1
            ],
            "displayName": [
                1
            ],
            "subdomain": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "Skill": {
            "applicationId": [
                614
            ],
            "content": [
                1
            ],
            "createdAt": [
                243
            ],
            "description": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isCustom": [
                5
            ],
            "isSystem": [
                5
            ],
            "label": [
                1
            ],
            "name": [
                1
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "StandaloneRichTextConfiguration": {
            "body": [
                519
            ],
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "StartAppChannelConversationInput": {
            "idempotencyKey": [
                614
            ],
            "messageChannelId": [
                614
            ],
            "personId": [
                614
            ],
            "text": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "StartWorkspaceSetupChatResult": {
            "outcome": [
                782
            ],
            "thread": [
                17
            ],
            "__typename": [
                1
            ]
        },
        "StopGenerateInput": {
            "runId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "StopImpersonation": {
            "canRestoreImpersonatorSession": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "SubdomainAvailabilityDTO": {
            "available": [
                5
            ],
            "isValid": [
                5
            ],
            "suggestedSubdomain": [
                1
            ],
            "suggestedSubdomains": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "Subscription": {
            "eventLogsLive": [
                296,
                {
                    "fieldFilters": [
                        290,
                        "[EventLogFieldFilterInput!]"
                    ],
                    "table": [
                        297,
                        "EventLogTable!"
                    ]
                }
            ],
            "exportQueryResults": [
                499,
                {
                    "input": [
                        301,
                        "ExportQueryResultsInput!"
                    ]
                }
            ],
            "exportRecords": [
                499,
                {
                    "input": [
                        225,
                        "CreateRecordExportInput!"
                    ]
                }
            ],
            "logicFunctionLogs": [
                392,
                {
                    "input": [
                        393,
                        "LogicFunctionLogsInput!"
                    ]
                }
            ],
            "onAgentChatEvent": [
                15,
                {
                    "agentUniversalIdentifier": [
                        614
                    ],
                    "runId": [
                        614
                    ],
                    "threadId": [
                        614
                    ],
                    "threadKey": [
                        1
                    ]
                }
            ],
            "onEventSubscription": [
                299,
                {
                    "eventStreamId": [
                        1,
                        "String!"
                    ]
                }
            ],
            "__typename": [
                1
            ]
        },
        "SubscriptionInterval": {},
        "SubscriptionStatus": {},
        "Support": {
            "supportDriver": [
                586
            ],
            "supportFrontChatId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "SupportDriver": {},
        "SyncAppMessageFoldersInput": {
            "folders": [
                54
            ],
            "messageChannelId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "TabPresenceStatus": {},
        "TasksConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "TimelineActivityType": {
            "action": [
                1
            ],
            "applicationId": [
                614
            ],
            "createdAt": [
                243
            ],
            "emit": [
                591
            ],
            "frontComponentUniversalIdentifier": [
                614
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "label": [
                1
            ],
            "name": [
                1
            ],
            "objectUniversalIdentifier": [
                614
            ],
            "replacesTimelineActivityTypeUniversalIdentifier": [
                614
            ],
            "universalIdentifier": [
                614
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "TimelineActivityTypeEmit": {
            "objectUniversalIdentifier": [
                614
            ],
            "on": [
                1
            ],
            "through": [
                592
            ],
            "__typename": [
                1
            ]
        },
        "TimelineActivityTypeEmitThrough": {
            "happensAtFieldUniversalIdentifier": [
                614
            ],
            "relationFieldUniversalIdentifier": [
                614
            ],
            "triggerFieldUniversalIdentifiers": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "TimelineConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "ToolIndexEntry": {
            "category": [
                1
            ],
            "description": [
                1
            ],
            "frontComponentId": [
                1
            ],
            "icon": [
                1
            ],
            "inputSchema": [
                374
            ],
            "label": [
                1
            ],
            "name": [
                1
            ],
            "objectName": [
                1
            ],
            "operation": [
                1
            ],
            "widgetName": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TransientToken": {
            "transientToken": [
                109
            ],
            "__typename": [
                1
            ]
        },
        "TriggerAddPeopleToMessageListJobInput": {
            "messageListId": [
                614
            ],
            "personFilter": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "TriggerAddPeopleToMessageListJobResult": {
            "jobId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TriggerInstallApplicationInput": {
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TriggerInstallApplicationJobInput": {
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TriggerInstallApplicationJobResult": {
            "jobId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TriggerInstallApplicationResult": {
            "jobId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TriggerUninstallApplicationInput": {
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TriggerUninstallApplicationJobInput": {
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TriggerUninstallApplicationJobResult": {
            "jobId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TriggerUninstallApplicationResult": {
            "jobId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TriggerUpgradeApplicationInput": {
            "targetVersion": [
                1
            ],
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TriggerUpgradeApplicationResult": {
            "jobId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TwoFactorAuthenticationBackupCodeStatus": {
            "remainingBackupCodeCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "TwoFactorAuthenticationBackupCodes": {
            "backupCodes": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TwoFactorAuthenticationMethodSummary": {
            "status": [
                1
            ],
            "strategy": [
                1
            ],
            "twoFactorAuthenticationMethodId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "TwoFactorAuthenticationRecoveryCode": {
            "expiresAt": [
                243
            ],
            "recoveryCode": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "TwoFactorAuthenticationRecoveryCodeRedemption": {
            "isTwoFactorAuthenticationReset": [
                5
            ],
            "provisioningUri": [
                1
            ],
            "tokens": [
                110
            ],
            "__typename": [
                1
            ]
        },
        "TwoFactorAuthenticationRecoveryStatus": {
            "hasVerifiedTwoFactorAuthenticationMethod": [
                5
            ],
            "isAwaitingRecoveryEnrollment": [
                5
            ],
            "pendingRecoveryCodeExpiresAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "UUID": {},
        "UUIDFilterComparison": {
            "eq": [
                614
            ],
            "gt": [
                614
            ],
            "gte": [
                614
            ],
            "iLike": [
                614
            ],
            "in": [
                614
            ],
            "is": [
                5
            ],
            "isNot": [
                5
            ],
            "like": [
                614
            ],
            "lt": [
                614
            ],
            "lte": [
                614
            ],
            "neq": [
                614
            ],
            "notILike": [
                614
            ],
            "notIn": [
                614
            ],
            "notLike": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UnsubscribeHostnameStatus": {},
        "UnsubscribeTopic": {
            "createdAt": [
                243
            ],
            "description": [
                1
            ],
            "id": [
                614
            ],
            "name": [
                1
            ],
            "updatedAt": [
                243
            ],
            "visibility": [
                618
            ],
            "__typename": [
                1
            ]
        },
        "UnsubscribeTopicVisibility": {},
        "UpdateAgentChatChannelInput": {
            "color": [
                1
            ],
            "icon": [
                1
            ],
            "name": [
                1
            ],
            "position": [
                7
            ],
            "roleIds": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpdateAgentInput": {
            "avatarColor": [
                1
            ],
            "avatarFace": [
                1
            ],
            "avatarShape": [
                1
            ],
            "description": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isPrivate": [
                5
            ],
            "label": [
                1
            ],
            "modelConfiguration": [
                374
            ],
            "modelId": [
                1
            ],
            "name": [
                1
            ],
            "prompt": [
                1
            ],
            "responseFormat": [
                374
            ],
            "roleId": [
                614
            ],
            "triggers": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "UpdateApiKeyInput": {
            "expiresAt": [
                1
            ],
            "id": [
                614
            ],
            "name": [
                1
            ],
            "revokedAt": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateAppMessageChannelInput": {
            "displayName": [
                1
            ],
            "id": [
                614
            ],
            "isSyncEnabled": [
                5
            ],
            "messagingProviderUniversalIdentifier": [
                614
            ],
            "visibility": [
                413
            ],
            "__typename": [
                1
            ]
        },
        "UpdateApplicationInput": {
            "autoUpgrade": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "UpdateApplicationRegistrationInput": {
            "id": [
                1
            ],
            "update": [
                625
            ],
            "__typename": [
                1
            ]
        },
        "UpdateApplicationRegistrationPayload": {
            "name": [
                1
            ],
            "oAuthRedirectUris": [
                1
            ],
            "oAuthScopes": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateApplicationRegistrationVariableInput": {
            "id": [
                1
            ],
            "update": [
                627
            ],
            "__typename": [
                1
            ]
        },
        "UpdateApplicationRegistrationVariablePayload": {
            "description": [
                1
            ],
            "resetValue": [
                5
            ],
            "value": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateCalendarChannelInput": {
            "id": [
                614
            ],
            "update": [
                629
            ],
            "__typename": [
                1
            ]
        },
        "UpdateCalendarChannelInputUpdates": {
            "contactAutoCreationPolicy": [
                153
            ],
            "excludePrivateEvents": [
                5
            ],
            "isContactAutoCreationEnabled": [
                5
            ],
            "isSyncEnabled": [
                5
            ],
            "visibility": [
                156
            ],
            "__typename": [
                1
            ]
        },
        "UpdateCommandMenuItemInput": {
            "availabilityCoreObjectName": [
                1
            ],
            "availabilityNativePageKey": [
                1
            ],
            "availabilityObjectMetadataId": [
                614
            ],
            "availabilityType": [
                184
            ],
            "engineComponentKey": [
                279
            ],
            "hotKeys": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isPinned": [
                5
            ],
            "label": [
                1
            ],
            "pageLayoutId": [
                614
            ],
            "position": [
                7
            ],
            "shortLabel": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateEmailGroupChannelInput": {
            "displayName": [
                1
            ],
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpdateFieldInput": {
            "defaultValue": [
                374
            ],
            "description": [
                1
            ],
            "formula": [
                374
            ],
            "icon": [
                1
            ],
            "isActive": [
                5
            ],
            "isAuditLogged": [
                5
            ],
            "isLabelSyncedWithName": [
                5
            ],
            "isNullable": [
                5
            ],
            "isSearchable": [
                5
            ],
            "isSystem": [
                5
            ],
            "isUIEditable": [
                5
            ],
            "isUIReadOnly": [
                5
            ],
            "isUnique": [
                5
            ],
            "label": [
                1
            ],
            "morphRelationsUpdatePayload": [
                374
            ],
            "name": [
                1
            ],
            "objectMetadataId": [
                614
            ],
            "options": [
                374
            ],
            "settings": [
                374
            ],
            "translations": [
                427
            ],
            "universalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateFrontComponentInput": {
            "id": [
                614
            ],
            "update": [
                634
            ],
            "__typename": [
                1
            ]
        },
        "UpdateFrontComponentInputUpdates": {
            "description": [
                1
            ],
            "name": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateGettingStartedInput": {
            "completedStepActionKey": [
                334
            ],
            "completedStepChatThreadId": [
                1
            ],
            "isHidden": [
                5
            ],
            "selectedStepActionKey": [
                334
            ],
            "snoozedUntil": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateInboxNotificationSettingsInput": {
            "isInboxNotificationPreviewEnabled": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "UpdateLabPublicFeatureFlagInput": {
            "publicFeatureFlag": [
                1
            ],
            "value": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "UpdateLogicFunctionFromSourceInput": {
            "id": [
                614
            ],
            "update": [
                639
            ],
            "__typename": [
                1
            ]
        },
        "UpdateLogicFunctionFromSourceInputUpdates": {
            "cronTriggerSettings": [
                374
            ],
            "databaseEventTriggerSettings": [
                374
            ],
            "description": [
                1
            ],
            "handlerName": [
                1
            ],
            "httpRouteTriggerSettings": [
                374
            ],
            "name": [
                1
            ],
            "sourceHandlerCode": [
                1
            ],
            "sourceHandlerPath": [
                1
            ],
            "timeoutSeconds": [
                7
            ],
            "toolTriggerSettings": [
                374
            ],
            "workflowActionTriggerSettings": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "UpdateMcpServerInput": {
            "id": [
                614
            ],
            "update": [
                641
            ],
            "__typename": [
                1
            ]
        },
        "UpdateMcpServerInputUpdates": {
            "connectionProviderId": [
                614
            ],
            "isActive": [
                5
            ],
            "label": [
                1
            ],
            "name": [
                1
            ],
            "signInScope": [
                195
            ],
            "url": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateMessageChannelInput": {
            "id": [
                614
            ],
            "update": [
                643
            ],
            "__typename": [
                1
            ]
        },
        "UpdateMessageChannelInputUpdates": {
            "contactAutoCreationPolicy": [
                408
            ],
            "excludeGroupEmails": [
                5
            ],
            "excludeNonProfessionalEmails": [
                5
            ],
            "isContactAutoCreationEnabled": [
                5
            ],
            "isSyncEnabled": [
                5
            ],
            "messageFolderImportPolicy": [
                415
            ],
            "visibility": [
                413
            ],
            "__typename": [
                1
            ]
        },
        "UpdateMessageFolderInput": {
            "id": [
                614
            ],
            "update": [
                645
            ],
            "__typename": [
                1
            ]
        },
        "UpdateMessageFolderInputUpdates": {
            "isSynced": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "UpdateMessageFoldersInput": {
            "ids": [
                614
            ],
            "update": [
                645
            ],
            "__typename": [
                1
            ]
        },
        "UpdateNavigationMenuItemInput": {
            "color": [
                1
            ],
            "conditionalAvailability": [
                374
            ],
            "folderId": [
                614
            ],
            "icon": [
                1
            ],
            "isActive": [
                5
            ],
            "link": [
                1
            ],
            "name": [
                1
            ],
            "pageLayoutId": [
                614
            ],
            "parentId": [
                614
            ],
            "position": [
                7
            ],
            "visibleItemLimit": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "UpdateObjectPayload": {
            "color": [
                1
            ],
            "description": [
                1
            ],
            "icon": [
                1
            ],
            "imageIdentifierFieldMetadataId": [
                614
            ],
            "isActive": [
                5
            ],
            "isLabelSyncedWithName": [
                5
            ],
            "isSearchable": [
                5
            ],
            "labelIdentifierFieldMetadataId": [
                614
            ],
            "labelPlural": [
                1
            ],
            "labelSingular": [
                1
            ],
            "namePlural": [
                1
            ],
            "nameSingular": [
                1
            ],
            "openRecordIn": [
                446
            ],
            "shortcut": [
                1
            ],
            "translations": [
                427
            ],
            "__typename": [
                1
            ]
        },
        "UpdateOneFieldMetadataInput": {
            "id": [
                614
            ],
            "update": [
                632
            ],
            "__typename": [
                1
            ]
        },
        "UpdateOneNavigationMenuItemInput": {
            "id": [
                614
            ],
            "update": [
                647
            ],
            "__typename": [
                1
            ]
        },
        "UpdateOneObjectInput": {
            "id": [
                614
            ],
            "update": [
                648
            ],
            "__typename": [
                1
            ]
        },
        "UpdatePageLayoutFilterBindingInput": {
            "fieldMetadataId": [
                614
            ],
            "pageLayoutWidgetId": [
                614
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdatePageLayoutFilterInput": {
            "bindings": [
                652
            ],
            "defaultValue": [
                465
            ],
            "fieldMetadataId": [
                614
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "label": [
                1
            ],
            "position": [
                7
            ],
            "targetObjectMetadataId": [
                614
            ],
            "type": [
                466
            ],
            "__typename": [
                1
            ]
        },
        "UpdatePageLayoutInput": {
            "name": [
                1
            ],
            "objectMetadataId": [
                614
            ],
            "type": [
                469
            ],
            "__typename": [
                1
            ]
        },
        "UpdatePageLayoutTabInput": {
            "conditionalAvailability": [
                374
            ],
            "icon": [
                1
            ],
            "layoutMode": [
                468
            ],
            "position": [
                7
            ],
            "title": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdatePageLayoutTabWithWidgetsInput": {
            "conditionalAvailability": [
                374
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "layoutMode": [
                468
            ],
            "position": [
                7
            ],
            "title": [
                1
            ],
            "widgets": [
                658
            ],
            "__typename": [
                1
            ]
        },
        "UpdatePageLayoutWidgetInput": {
            "conditionalAvailability": [
                374
            ],
            "configuration": [
                374
            ],
            "isActive": [
                5
            ],
            "objectMetadataId": [
                614
            ],
            "pageLayoutTabId": [
                614
            ],
            "position": [
                374
            ],
            "title": [
                1
            ],
            "type": [
                759
            ],
            "__typename": [
                1
            ]
        },
        "UpdatePageLayoutWidgetWithIdInput": {
            "conditionalAvailability": [
                374
            ],
            "configuration": [
                374
            ],
            "id": [
                614
            ],
            "objectMetadataId": [
                614
            ],
            "pageLayoutTabId": [
                614
            ],
            "position": [
                374
            ],
            "title": [
                1
            ],
            "type": [
                759
            ],
            "__typename": [
                1
            ]
        },
        "UpdatePageLayoutWithTabsInput": {
            "filters": [
                653
            ],
            "isFirstTabPinned": [
                5
            ],
            "name": [
                1
            ],
            "objectMetadataId": [
                614
            ],
            "tabs": [
                656
            ],
            "type": [
                469
            ],
            "__typename": [
                1
            ]
        },
        "UpdateRelatedRecordPathInput": {
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isInherent": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "UpdateRoleInput": {
            "id": [
                614
            ],
            "update": [
                662
            ],
            "__typename": [
                1
            ]
        },
        "UpdateRolePayload": {
            "canAccessAllAgentChatChannels": [
                5
            ],
            "canAccessAllInboxChannels": [
                5
            ],
            "canAccessAllTools": [
                5
            ],
            "canBeAssignedToAgents": [
                5
            ],
            "canBeAssignedToApiKeys": [
                5
            ],
            "canBeAssignedToUsers": [
                5
            ],
            "canDestroyAllObjectRecords": [
                5
            ],
            "canReadAllObjectRecords": [
                5
            ],
            "canSoftDeleteAllObjectRecords": [
                5
            ],
            "canUpdateAllObjectRecords": [
                5
            ],
            "canUpdateAllSettings": [
                5
            ],
            "description": [
                1
            ],
            "icon": [
                1
            ],
            "label": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateSkillInput": {
            "content": [
                1
            ],
            "description": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "label": [
                1
            ],
            "name": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateTabPresenceInput": {
            "status": [
                588
            ],
            "tabId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateTimelineActivityTypeInput": {
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "label": [
                1
            ],
            "translations": [
                427
            ],
            "__typename": [
                1
            ]
        },
        "UpdateUnsubscribeTopicInput": {
            "description": [
                1
            ],
            "id": [
                1
            ],
            "name": [
                1
            ],
            "visibility": [
                618
            ],
            "__typename": [
                1
            ]
        },
        "UpdateUsageLimitInput": {
            "id": [
                614
            ],
            "payload": [
                230
            ],
            "__typename": [
                1
            ]
        },
        "UpdateValidationRuleInput": {
            "id": [
                614
            ],
            "update": [
                669
            ],
            "__typename": [
                1
            ]
        },
        "UpdateValidationRuleInputUpdates": {
            "description": [
                1
            ],
            "errorFieldMetadataId": [
                614
            ],
            "expression": [
                1
            ],
            "icon": [
                1
            ],
            "isActive": [
                5
            ],
            "message": [
                1
            ],
            "name": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateViewFieldGroupInput": {
            "id": [
                614
            ],
            "update": [
                671
            ],
            "__typename": [
                1
            ]
        },
        "UpdateViewFieldGroupInputUpdates": {
            "isCollapsedByDefault": [
                5
            ],
            "isVisible": [
                5
            ],
            "name": [
                1
            ],
            "position": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "UpdateViewFieldInput": {
            "id": [
                614
            ],
            "update": [
                673
            ],
            "__typename": [
                1
            ]
        },
        "UpdateViewFieldInputUpdates": {
            "aggregateOperation": [
                31
            ],
            "conditionalAvailability": [
                374
            ],
            "isVisible": [
                5
            ],
            "label": [
                1
            ],
            "position": [
                7
            ],
            "relationScope": [
                742
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "size": [
                7
            ],
            "viewFieldGroupId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpdateViewFilterGroupInput": {
            "id": [
                614
            ],
            "logicalOperator": [
                747
            ],
            "parentViewFilterGroupId": [
                614
            ],
            "positionInViewFilterGroup": [
                7
            ],
            "viewId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpdateViewFilterInput": {
            "id": [
                614
            ],
            "update": [
                676
            ],
            "__typename": [
                1
            ]
        },
        "UpdateViewFilterInputUpdates": {
            "fieldMetadataId": [
                614
            ],
            "operand": [
                748
            ],
            "positionInViewFilterGroup": [
                7
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "value": [
                374
            ],
            "viewFilterGroupId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpdateViewGroupInput": {
            "id": [
                614
            ],
            "update": [
                678
            ],
            "__typename": [
                1
            ]
        },
        "UpdateViewGroupInputUpdates": {
            "fieldMetadataId": [
                614
            ],
            "fieldValue": [
                1
            ],
            "isVisible": [
                5
            ],
            "position": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "UpdateViewInput": {
            "anyFieldFilterValue": [
                1
            ],
            "calendarEndFieldMetadataId": [
                614
            ],
            "calendarFieldMetadataId": [
                614
            ],
            "calendarLayout": [
                733
            ],
            "groupLoadLimit": [
                11
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isCompact": [
                5
            ],
            "isPrivate": [
                5
            ],
            "kanbanAggregateOperation": [
                31
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                614
            ],
            "kanbanColumnWidth": [
                11
            ],
            "listPinnedFieldMetadataId": [
                614
            ],
            "mainGroupByFieldMetadataId": [
                614
            ],
            "name": [
                1
            ],
            "openRecordIn": [
                751
            ],
            "position": [
                7
            ],
            "shouldDisplayGroupsAsTabs": [
                5
            ],
            "shouldHideEmptyGroups": [
                5
            ],
            "translations": [
                427
            ],
            "type": [
                755
            ],
            "__typename": [
                1
            ]
        },
        "UpdateViewSortInput": {
            "id": [
                614
            ],
            "update": [
                681
            ],
            "__typename": [
                1
            ]
        },
        "UpdateViewSortInputUpdates": {
            "direction": [
                754
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateWebhookInput": {
            "id": [
                614
            ],
            "update": [
                683
            ],
            "__typename": [
                1
            ]
        },
        "UpdateWebhookInputUpdates": {
            "description": [
                1
            ],
            "operations": [
                1
            ],
            "roleId": [
                614
            ],
            "secret": [
                1
            ],
            "targetUrl": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateWorkspaceAllowedEmbeddingOriginsInput": {
            "operation": [
                1
            ],
            "origin": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateWorkspaceIframeMediaPermissionsInput": {
            "camera": [
                5
            ],
            "microphone": [
                5
            ],
            "origin": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UpdateWorkspaceInput": {
            "accentColor": [
                1
            ],
            "aiAdditionalInstructions": [
                1
            ],
            "aiAgentModelTier": [
                39
            ],
            "aiChatAssistantProfile": [
                34
            ],
            "aiChatDirectMessageAssistantMode": [
                32
            ],
            "aiChatInboxAssistantMode": [
                32
            ],
            "aiChatModelTier": [
                39
            ],
            "aiDataPolicy": [
                38
            ],
            "aiEvaluationModelId": [
                1
            ],
            "aiModelIdByTier": [
                374
            ],
            "allowImpersonation": [
                5
            ],
            "customDomain": [
                1
            ],
            "defaultRoleId": [
                614
            ],
            "displayName": [
                1
            ],
            "editableProfileFields": [
                1
            ],
            "eventLogRetentionDays": [
                7
            ],
            "inviteHash": [
                1
            ],
            "isAutoModelSelectionEnabled": [
                5
            ],
            "isCampaignClickTrackingEnabled": [
                5
            ],
            "isCampaignOpenTrackingEnabled": [
                5
            ],
            "isGoogleAuthBypassEnabled": [
                5
            ],
            "isGoogleAuthEnabled": [
                5
            ],
            "isInternalImportEnabled": [
                5
            ],
            "isInternalMessagesImportEnabled": [
                5
            ],
            "isMicrosoftAuthBypassEnabled": [
                5
            ],
            "isMicrosoftAuthEnabled": [
                5
            ],
            "isPasswordAuthBypassEnabled": [
                5
            ],
            "isPasswordAuthEnabled": [
                5
            ],
            "isPublicInviteLinkEnabled": [
                5
            ],
            "isTwoFactorAuthenticationEnforced": [
                5
            ],
            "logo": [
                1
            ],
            "subdomain": [
                1
            ],
            "trashRetentionDays": [
                7
            ],
            "uiScale": [
                1
            ],
            "workspaceDiscoverability": [
                770
            ],
            "__typename": [
                1
            ]
        },
        "UpdateWorkspaceMemberSettingsInput": {
            "update": [
                374
            ],
            "workspaceMemberId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "Upload": {},
        "UpsertFieldPermissionsInput": {
            "fieldPermissions": [
                312
            ],
            "roleId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpsertFieldsWidgetFieldInput": {
            "conditionalAvailability": [
                374
            ],
            "fieldMetadataId": [
                614
            ],
            "isVisible": [
                5
            ],
            "position": [
                7
            ],
            "viewFieldId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpsertFieldsWidgetGroupInput": {
            "fields": [
                690
            ],
            "id": [
                614
            ],
            "isCollapsedByDefault": [
                5
            ],
            "isVisible": [
                5
            ],
            "name": [
                1
            ],
            "position": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "UpsertFieldsWidgetInput": {
            "fields": [
                690
            ],
            "groups": [
                691
            ],
            "widgetId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpsertObjectPermissionsInput": {
            "objectPermissions": [
                448
            ],
            "roleId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpsertPermissionFlagsInput": {
            "permissionFlagKeys": [
                1
            ],
            "roleId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpsertRowLevelPermissionRulesInput": {
            "objectMetadataId": [
                614
            ],
            "roleId": [
                614
            ],
            "rules": [
                529
            ],
            "__typename": [
                1
            ]
        },
        "UpsertRowLevelPermissionRulesResult": {
            "predicateGroups": [
                525
            ],
            "predicates": [
                524
            ],
            "rules": [
                528
            ],
            "__typename": [
                1
            ]
        },
        "UpsertViewWidgetInput": {
            "view": [
                701
            ],
            "viewFields": [
                698
            ],
            "viewFilterGroups": [
                699
            ],
            "viewFilters": [
                700
            ],
            "viewSorts": [
                702
            ],
            "widgetId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpsertViewWidgetViewFieldInput": {
            "aggregateOperation": [
                31
            ],
            "fieldMetadataId": [
                614
            ],
            "isVisible": [
                5
            ],
            "position": [
                7
            ],
            "size": [
                7
            ],
            "viewFieldId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpsertViewWidgetViewFilterGroupInput": {
            "id": [
                614
            ],
            "logicalOperator": [
                747
            ],
            "parentViewFilterGroupId": [
                614
            ],
            "positionInViewFilterGroup": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "UpsertViewWidgetViewFilterInput": {
            "fieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "operand": [
                748
            ],
            "positionInViewFilterGroup": [
                7
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "value": [
                374
            ],
            "viewFilterGroupId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpsertViewWidgetViewSettingsInput": {
            "calendarEndFieldMetadataId": [
                614
            ],
            "calendarFieldMetadataId": [
                614
            ],
            "calendarLayout": [
                733
            ],
            "kanbanAggregateOperation": [
                31
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                614
            ],
            "kanbanColumnWidth": [
                11
            ],
            "mainGroupByFieldMetadataId": [
                614
            ],
            "openRecordIn": [
                751
            ],
            "shouldHideEmptyGroups": [
                5
            ],
            "type": [
                755
            ],
            "__typename": [
                1
            ]
        },
        "UpsertViewWidgetViewSortInput": {
            "direction": [
                754
            ],
            "fieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UpsertWebPushSubscriptionInput": {
            "browserAuthSecret": [
                1
            ],
            "browserPublicKey": [
                1
            ],
            "endpoint": [
                1
            ],
            "vapidPublicKey": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UsageAnalytics": {
            "periodEnd": [
                243
            ],
            "periodStart": [
                243
            ],
            "timeSeries": [
                717
            ],
            "usageByApplication": [
                706
            ],
            "usageByModel": [
                706
            ],
            "usageByOperationType": [
                706
            ],
            "usageByUser": [
                706
            ],
            "userDailyUsage": [
                719
            ],
            "__typename": [
                1
            ]
        },
        "UsageAnalyticsInput": {
            "operationTypes": [
                709
            ],
            "periodEnd": [
                243
            ],
            "periodStart": [
                243
            ],
            "userWorkspaceId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UsageBreakdownItem": {
            "creditsUsed": [
                7
            ],
            "key": [
                1
            ],
            "label": [
                1
            ],
            "userCreditsUsed": [
                7
            ],
            "workspaceCreditsUsed": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "UsageLimit": {
            "burstValue": [
                124
            ],
            "createdAt": [
                243
            ],
            "id": [
                614
            ],
            "limitKind": [
                1
            ],
            "limitValue": [
                124
            ],
            "operationType": [
                709
            ],
            "periodCount": [
                11
            ],
            "periodUnit": [
                1
            ],
            "resourceType": [
                716
            ],
            "spenderId": [
                1
            ],
            "spenderType": [
                1
            ],
            "unit": [
                718
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "UsageLimitOperationDefinition": {
            "allowedUnits": [
                718
            ],
            "operationType": [
                709
            ],
            "__typename": [
                1
            ]
        },
        "UsageOperationType": {},
        "UsageQuotaDefinition": {
            "allowedOperations": [
                708
            ],
            "allowedSpenderTypes": [
                1
            ],
            "limitKind": [
                1
            ],
            "operatorOnlyScopes": [
                712
            ],
            "resourceType": [
                716
            ],
            "__typename": [
                1
            ]
        },
        "UsageQuotaDefinitions": {
            "definitions": [
                710
            ],
            "hasAllowancePeriod": [
                5
            ],
            "isIntraWorkspaceLimitEntitled": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "UsageQuotaOperatorOnlyScope": {
            "operationType": [
                709
            ],
            "periodUnit": [
                1
            ],
            "spenderType": [
                1
            ],
            "unit": [
                718
            ],
            "__typename": [
                1
            ]
        },
        "UsageQuotaScopeConsumption": {
            "consumedValue": [
                124
            ],
            "periodEnd": [
                243
            ],
            "periodStart": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "UsageQuotaScopeInput": {
            "operationType": [
                709
            ],
            "periodUnit": [
                1
            ],
            "resourceType": [
                716
            ],
            "spenderId": [
                1
            ],
            "spenderType": [
                1
            ],
            "unit": [
                718
            ],
            "__typename": [
                1
            ]
        },
        "UsageQuotaWithConsumption": {
            "consumedValue": [
                124
            ],
            "id": [
                614
            ],
            "isEnforced": [
                5
            ],
            "limitValue": [
                124
            ],
            "operationType": [
                709
            ],
            "periodEnd": [
                243
            ],
            "periodStart": [
                243
            ],
            "periodUnit": [
                1
            ],
            "remainingValue": [
                124
            ],
            "resourceType": [
                716
            ],
            "spenderId": [
                1
            ],
            "spenderLabel": [
                1
            ],
            "spenderType": [
                1
            ],
            "unit": [
                718
            ],
            "__typename": [
                1
            ]
        },
        "UsageResourceType": {},
        "UsageTimeSeries": {
            "creditsUsed": [
                7
            ],
            "date": [
                1
            ],
            "workspaceCreditsUsed": [
                7
            ],
            "__typename": [
                1
            ]
        },
        "UsageUnit": {},
        "UsageUserDaily": {
            "dailyUsage": [
                717
            ],
            "userWorkspaceId": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "User": {
            "availableWorkspaces": [
                115
            ],
            "canAccessFullAdminPanel": [
                5
            ],
            "canDeleteUser": [
                5
            ],
            "canImpersonate": [
                5
            ],
            "createdAt": [
                243
            ],
            "currentUserWorkspace": [
                724
            ],
            "currentWorkspace": [
                764
            ],
            "deletedAt": [
                243
            ],
            "deletedWorkspaceMembers": [
                256
            ],
            "disabled": [
                5
            ],
            "email": [
                1
            ],
            "firstName": [
                1
            ],
            "hasPassword": [
                5
            ],
            "id": [
                614
            ],
            "isEmailVerified": [
                5
            ],
            "isWorkspaceCreator": [
                5
            ],
            "lastName": [
                1
            ],
            "locale": [
                1
            ],
            "onboardingStatus": [
                455
            ],
            "previousOnboardingStatus": [
                455
            ],
            "supportUserHash": [
                1
            ],
            "updatedAt": [
                243
            ],
            "userVars": [
                375
            ],
            "userWorkspaces": [
                724
            ],
            "workspaceMember": [
                774
            ],
            "workspaceMembers": [
                774
            ],
            "workspaces": [
                724
            ],
            "__typename": [
                1
            ]
        },
        "UserApplicationVariableValue": {
            "description": [
                1
            ],
            "isDeprecated": [
                5
            ],
            "isRequired": [
                5
            ],
            "isSecret": [
                5
            ],
            "key": [
                1
            ],
            "label": [
                1
            ],
            "options": [
                374
            ],
            "type": [
                1
            ],
            "value": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "UserCreditsFallback": {},
        "UserSession": {
            "authProvider": [
                1
            ],
            "city": [
                1
            ],
            "country": [
                1
            ],
            "createdAt": [
                243
            ],
            "expiresAt": [
                243
            ],
            "id": [
                614
            ],
            "ipAddress": [
                1
            ],
            "isCurrent": [
                5
            ],
            "isImpersonating": [
                5
            ],
            "lastActiveAt": [
                243
            ],
            "region": [
                1
            ],
            "userAgent": [
                1
            ],
            "workspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "UserWorkspace": {
            "createdAt": [
                243
            ],
            "deletedAt": [
                243
            ],
            "id": [
                614
            ],
            "inboxAttentionPreferences": [
                355
            ],
            "inboxNotificationLevel": [
                1
            ],
            "isImpersonating": [
                5
            ],
            "isInboxNotificationPreviewEnabled": [
                5
            ],
            "locale": [
                1
            ],
            "objectRecordsPermissions": [
                454
            ],
            "permissionFlags": [
                479
            ],
            "twoFactorAuthenticationMethodSummary": [
                610
            ],
            "updatedAt": [
                243
            ],
            "user": [
                720
            ],
            "userId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ValidateApprovedAccessDomainInput": {
            "approvedAccessDomainId": [
                614
            ],
            "validationToken": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ValidatePasswordResetToken": {
            "email": [
                1
            ],
            "hasPassword": [
                5
            ],
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ValidationRule": {
            "description": [
                1
            ],
            "errorFieldMetadataId": [
                614
            ],
            "expression": [
                1
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "message": [
                1
            ],
            "name": [
                1
            ],
            "objectMetadataId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "VerificationRecord": {
            "key": [
                1
            ],
            "priority": [
                7
            ],
            "status": [
                1
            ],
            "type": [
                1
            ],
            "value": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "VerifyEmailAndGetLoginToken": {
            "loginToken": [
                109
            ],
            "workspaceUrls": [
                783
            ],
            "__typename": [
                1
            ]
        },
        "VerifyTwoFactorAuthenticationMethod": {
            "backupCodes": [
                1
            ],
            "success": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "VersionDistributionEntry": {
            "count": [
                11
            ],
            "version": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "View": {
            "anyFieldFilterValue": [
                1
            ],
            "applicationId": [
                614
            ],
            "calendarEndFieldMetadataId": [
                614
            ],
            "calendarFieldMetadataId": [
                614
            ],
            "calendarLayout": [
                733
            ],
            "createdAt": [
                243
            ],
            "createdByUserWorkspaceId": [
                614
            ],
            "groupLoadLimit": [
                11
            ],
            "icon": [
                1
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isCompact": [
                5
            ],
            "isCustom": [
                5
            ],
            "isPrivate": [
                5
            ],
            "isSystemSideEffect": [
                5
            ],
            "kanbanAggregateOperation": [
                31
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                614
            ],
            "kanbanColumnWidth": [
                11
            ],
            "key": [
                750
            ],
            "listPinnedFieldMetadataId": [
                614
            ],
            "mainGroupByFieldMetadataId": [
                614
            ],
            "name": [
                1
            ],
            "objectMetadataId": [
                614
            ],
            "openRecordIn": [
                751
            ],
            "position": [
                7
            ],
            "presetFilter": [
                752
            ],
            "shouldDisplayGroupsAsTabs": [
                5
            ],
            "shouldHideEmptyGroups": [
                5
            ],
            "type": [
                755
            ],
            "universalIdentifier": [
                614
            ],
            "updatedAt": [
                243
            ],
            "viewFieldGroups": [
                736
            ],
            "viewFields": [
                735
            ],
            "viewFilterGroups": [
                746
            ],
            "viewFilters": [
                745
            ],
            "viewGroups": [
                749
            ],
            "viewSorts": [
                753
            ],
            "workspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ViewCalendarLayout": {},
        "ViewConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "ViewField": {
            "aggregateOperation": [
                31
            ],
            "applicationId": [
                614
            ],
            "conditionalAvailability": [
                374
            ],
            "createdAt": [
                243
            ],
            "fieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isCanonical": [
                5
            ],
            "isOverridden": [
                5
            ],
            "isSystemSideEffect": [
                5
            ],
            "isVisible": [
                5
            ],
            "label": [
                1
            ],
            "position": [
                7
            ],
            "relationScope": [
                737
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "size": [
                7
            ],
            "universalIdentifier": [
                614
            ],
            "updatedAt": [
                243
            ],
            "viewFieldGroupId": [
                614
            ],
            "viewId": [
                614
            ],
            "workspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ViewFieldGroup": {
            "createdAt": [
                243
            ],
            "id": [
                614
            ],
            "isActive": [
                5
            ],
            "isCollapsedByDefault": [
                5
            ],
            "isOverridden": [
                5
            ],
            "isVisible": [
                5
            ],
            "name": [
                1
            ],
            "position": [
                7
            ],
            "updatedAt": [
                243
            ],
            "viewFields": [
                735
            ],
            "viewId": [
                614
            ],
            "workspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ViewFieldRelationScope": {
            "aggregateOperation": [
                31
            ],
            "filterGroups": [
                739
            ],
            "filters": [
                738
            ],
            "limit": [
                11
            ],
            "sorts": [
                743
            ],
            "__typename": [
                1
            ]
        },
        "ViewFieldRelationScopeFilter": {
            "fieldMetadataId": [
                614
            ],
            "filterGroupId": [
                614
            ],
            "id": [
                614
            ],
            "operand": [
                748
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "value": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "ViewFieldRelationScopeFilterGroup": {
            "id": [
                614
            ],
            "logicalOperator": [
                747
            ],
            "parentFilterGroupId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ViewFieldRelationScopeFilterGroupInput": {
            "id": [
                614
            ],
            "logicalOperator": [
                747
            ],
            "parentFilterGroupId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ViewFieldRelationScopeFilterInput": {
            "fieldMetadataId": [
                614
            ],
            "filterGroupId": [
                614
            ],
            "id": [
                614
            ],
            "operand": [
                748
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "value": [
                374
            ],
            "__typename": [
                1
            ]
        },
        "ViewFieldRelationScopeInput": {
            "aggregateOperation": [
                31
            ],
            "filterGroups": [
                740
            ],
            "filters": [
                741
            ],
            "limit": [
                11
            ],
            "sorts": [
                744
            ],
            "__typename": [
                1
            ]
        },
        "ViewFieldRelationScopeSort": {
            "direction": [
                754
            ],
            "fieldMetadataId": [
                614
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ViewFieldRelationScopeSortInput": {
            "direction": [
                754
            ],
            "fieldMetadataId": [
                614
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "ViewFilter": {
            "createdAt": [
                243
            ],
            "fieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "operand": [
                748
            ],
            "positionInViewFilterGroup": [
                7
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "updatedAt": [
                243
            ],
            "value": [
                374
            ],
            "viewFilterGroupId": [
                614
            ],
            "viewId": [
                614
            ],
            "workspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ViewFilterGroup": {
            "createdAt": [
                243
            ],
            "id": [
                614
            ],
            "logicalOperator": [
                747
            ],
            "parentViewFilterGroupId": [
                614
            ],
            "positionInViewFilterGroup": [
                7
            ],
            "updatedAt": [
                243
            ],
            "viewId": [
                614
            ],
            "workspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ViewFilterGroupLogicalOperator": {},
        "ViewFilterOperand": {},
        "ViewGroup": {
            "createdAt": [
                243
            ],
            "fieldValue": [
                1
            ],
            "id": [
                614
            ],
            "isVisible": [
                5
            ],
            "position": [
                7
            ],
            "updatedAt": [
                243
            ],
            "viewId": [
                614
            ],
            "workspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ViewKey": {},
        "ViewOpenRecordIn": {},
        "ViewPresetFilter": {},
        "ViewSort": {
            "createdAt": [
                243
            ],
            "direction": [
                754
            ],
            "fieldMetadataId": [
                614
            ],
            "id": [
                614
            ],
            "relationTargetFieldMetadataId": [
                614
            ],
            "subFieldName": [
                1
            ],
            "updatedAt": [
                243
            ],
            "viewId": [
                614
            ],
            "workspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "ViewSortDirection": {},
        "ViewType": {},
        "Webhook": {
            "applicationId": [
                614
            ],
            "createdAt": [
                243
            ],
            "deletedAt": [
                243
            ],
            "description": [
                1
            ],
            "id": [
                614
            ],
            "operations": [
                1
            ],
            "role": [
                520
            ],
            "secret": [
                1
            ],
            "targetUrl": [
                1
            ],
            "updatedAt": [
                243
            ],
            "__typename": [
                1
            ]
        },
        "WidgetConfiguration": {
            "on_AggregateChartConfiguration": [
                30
            ],
            "on_BarChartConfiguration": [
                118
            ],
            "on_CalendarConfiguration": [
                157
            ],
            "on_CallRecordingSummaryConfiguration": [
                161
            ],
            "on_CallRecordingTranscriptConfiguration": [
                162
            ],
            "on_ChatConfiguration": [
                171
            ],
            "on_ChatThreadsConfiguration": [
                174
            ],
            "on_EmailThreadConfiguration": [
                272
            ],
            "on_EmailsConfiguration": [
                276
            ],
            "on_FieldConfiguration": [
                305
            ],
            "on_FieldRichTextConfiguration": [
                313
            ],
            "on_FieldsConfiguration": [
                314
            ],
            "on_FilesConfiguration": [
                320
            ],
            "on_FormFieldConfiguration": [
                323
            ],
            "on_FrontComponentConfiguration": [
                325
            ],
            "on_IframeConfiguration": [
                345
            ],
            "on_LineChartConfiguration": [
                378
            ],
            "on_MessageCampaignBodyConfiguration": [
                404
            ],
            "on_MessageCampaignDetailsConfiguration": [
                405
            ],
            "on_NotesConfiguration": [
                438
            ],
            "on_PieChartConfiguration": [
                480
            ],
            "on_RecordTableConfiguration": [
                510
            ],
            "on_StandaloneRichTextConfiguration": [
                576
            ],
            "on_TasksConfiguration": [
                589
            ],
            "on_TimelineConfiguration": [
                593
            ],
            "on_ViewConfiguration": [
                734
            ],
            "on_WorkflowConfiguration": [
                761
            ],
            "on_WorkflowRunConfiguration": [
                762
            ],
            "on_WorkflowVersionConfiguration": [
                763
            ],
            "__typename": [
                1
            ]
        },
        "WidgetConfigurationType": {},
        "WidgetType": {},
        "WorkflowActionType": {},
        "WorkflowConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "WorkflowRunConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "WorkflowVersionConfiguration": {
            "configurationType": [
                758
            ],
            "__typename": [
                1
            ]
        },
        "Workspace": {
            "accentColor": [
                1
            ],
            "activationStatus": [
                765
            ],
            "aiAdditionalInstructions": [
                1
            ],
            "aiAgentModelTier": [
                39
            ],
            "aiChatAssistantProfile": [
                33
            ],
            "aiChatDirectMessageAssistantMode": [
                32
            ],
            "aiChatInboxAssistantMode": [
                32
            ],
            "aiChatModelTier": [
                39
            ],
            "aiDataPolicy": [
                37
            ],
            "aiEvaluationModelId": [
                1
            ],
            "aiModelIdByTier": [
                374
            ],
            "allowImpersonation": [
                5
            ],
            "allowedEmbeddingOrigins": [
                1
            ],
            "billingCustomer": [
                129
            ],
            "billingEntitlements": [
                131
            ],
            "billingSubscriptions": [
                144
            ],
            "createdAt": [
                243
            ],
            "currentBillingSubscription": [
                144
            ],
            "customDomain": [
                1
            ],
            "databaseSchema": [
                1
            ],
            "defaultRole": [
                520
            ],
            "deletedAt": [
                243
            ],
            "displayName": [
                1
            ],
            "editableProfileFields": [
                1
            ],
            "eventLogRetentionDays": [
                7
            ],
            "featureFlags": [
                302
            ],
            "hasValidEnterpriseValidityToken": [
                5
            ],
            "hasValidSignedEnterpriseKey": [
                5
            ],
            "id": [
                614
            ],
            "iframeMediaPermissions": [
                346
            ],
            "installedApplications": [
                57
            ],
            "inviteHash": [
                1
            ],
            "isAutoModelSelectionEnabled": [
                5
            ],
            "isCampaignClickTrackingEnabled": [
                5
            ],
            "isCampaignOpenTrackingEnabled": [
                5
            ],
            "isCustomDomainEnabled": [
                5
            ],
            "isGoogleAuthBypassEnabled": [
                5
            ],
            "isGoogleAuthEnabled": [
                5
            ],
            "isInternalImportEnabled": [
                5
            ],
            "isInternalMessagesImportEnabled": [
                5
            ],
            "isMicrosoftAuthBypassEnabled": [
                5
            ],
            "isMicrosoftAuthEnabled": [
                5
            ],
            "isPasswordAuthBypassEnabled": [
                5
            ],
            "isPasswordAuthEnabled": [
                5
            ],
            "isPublicInviteLinkEnabled": [
                5
            ],
            "isTrialAvailable": [
                5
            ],
            "isTwoFactorAuthenticationEnforced": [
                5
            ],
            "logo": [
                1
            ],
            "logoFileId": [
                614
            ],
            "metadataVersion": [
                7
            ],
            "subdomain": [
                1
            ],
            "trashRetentionDays": [
                7
            ],
            "uiScale": [
                1
            ],
            "updatedAt": [
                243
            ],
            "viewFields": [
                735
            ],
            "viewFilterGroups": [
                746
            ],
            "viewFilters": [
                745
            ],
            "viewGroups": [
                749
            ],
            "viewSorts": [
                753
            ],
            "views": [
                732
            ],
            "workspaceCustomApplication": [
                57
            ],
            "workspaceCustomApplicationId": [
                1
            ],
            "workspaceDiscoverability": [
                770
            ],
            "workspaceMembersCount": [
                7
            ],
            "workspaceUrls": [
                783
            ],
            "__typename": [
                1
            ]
        },
        "WorkspaceActivationStatus": {},
        "WorkspaceAiStats": {
            "conversationsCount": [
                11
            ],
            "skillsCount": [
                11
            ],
            "toolsCount": [
                11
            ],
            "__typename": [
                1
            ]
        },
        "WorkspaceCompanyEnrichmentOutcome": {},
        "WorkspaceCompanyEnrichmentResult": {
            "enrichment": [
                374
            ],
            "outcome": [
                767
            ],
            "personEnrichment": [
                374
            ],
            "personOutcome": [
                781
            ],
            "__typename": [
                1
            ]
        },
        "WorkspaceCreationDefaultsDTO": {
            "displayName": [
                1
            ],
            "subdomain": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "WorkspaceDiscoverability": {},
        "WorkspaceFromInviteHash": {
            "allowImpersonation": [
                5
            ],
            "displayName": [
                1
            ],
            "id": [
                614
            ],
            "logo": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "WorkspaceInvitation": {
            "email": [
                1
            ],
            "expiresAt": [
                243
            ],
            "id": [
                614
            ],
            "roleId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "WorkspaceInviteHashValid": {
            "isValid": [
                5
            ],
            "__typename": [
                1
            ]
        },
        "WorkspaceMember": {
            "avatarUrl": [
                1
            ],
            "calendarStartDay": [
                11
            ],
            "colorScheme": [
                1
            ],
            "dateFormat": [
                776
            ],
            "id": [
                614
            ],
            "locale": [
                1
            ],
            "name": [
                327
            ],
            "numberFormat": [
                777
            ],
            "openRecordIn": [
                458
            ],
            "roles": [
                520
            ],
            "timeFormat": [
                778
            ],
            "timeZone": [
                1
            ],
            "uiScale": [
                1
            ],
            "userEmail": [
                1
            ],
            "userId": [
                614
            ],
            "userWorkspaceId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "WorkspaceMemberApplicationVariables": {
            "userWorkspaceId": [
                614
            ],
            "variables": [
                721
            ],
            "workspaceMemberId": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "WorkspaceMemberDateFormatEnum": {},
        "WorkspaceMemberNumberFormatEnum": {},
        "WorkspaceMemberTimeFormatEnum": {},
        "WorkspaceMigration": {
            "actions": [
                374
            ],
            "applicationUniversalIdentifier": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "WorkspaceNameAndId": {
            "displayName": [
                1
            ],
            "id": [
                614
            ],
            "__typename": [
                1
            ]
        },
        "WorkspacePersonEnrichmentOutcome": {},
        "WorkspaceSetupChatOutcome": {},
        "WorkspaceUrls": {
            "customUrl": [
                1
            ],
            "subdomainUrl": [
                1
            ],
            "__typename": [
                1
            ]
        },
        "WorkspaceUrlsAndId": {
            "id": [
                614
            ],
            "workspaceUrls": [
                783
            ],
            "__typename": [
                1
            ]
        }
    }
}