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
        533,
        534,
        543,
        549,
        571,
        574,
        579,
        590,
        591,
        593,
        595,
        621,
        623,
        625,
        696,
        718,
        725,
        727,
        731,
        742,
        756,
        757,
        759,
        760,
        761,
        763,
        764,
        767,
        768,
        769,
        774,
        776,
        779,
        785,
        786,
        787,
        790,
        791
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
                621
            ],
            "workspaceMemberIds": [
                621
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
                621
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
                621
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
                621
            ],
            "triggers": [
                379
            ],
            "universalIdentifier": [
                621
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
                621
            ],
            "color": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                621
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
                621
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
                621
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
                621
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
                621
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
                621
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
                621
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "AgentMessage": {
            "agentId": [
                621
            ],
            "createdAt": [
                248
            ],
            "id": [
                621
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
                621
            ],
            "senderWorkspaceMemberId": [
                621
            ],
            "status": [
                4
            ],
            "threadId": [
                621
            ],
            "turnId": [
                621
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
                621
            ],
            "fileMediaType": [
                4
            ],
            "fileUrl": [
                4
            ],
            "id": [
                621
            ],
            "messageId": [
                621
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
                621
            ],
            "emoji": [
                4
            ],
            "hasAssistantReacted": [
                1
            ],
            "workspaceMemberIds": [
                621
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
                621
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
                621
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
                621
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
                621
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
                621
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
                621
            ],
            "aggregateOperation": [
                32
            ],
            "configurationType": [
                767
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
                621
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
                621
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
                621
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
                621
            ],
            "role": [
                422
            ],
            "workspaceMemberId": [
                621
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
                621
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
                621
            ],
            "grantedIframeMediaPermissions": [
                351
            ],
            "healthCheckLogicFunctionId": [
                621
            ],
            "id": [
                621
            ],
            "isUninstallBlockedByOtherWorkspaceInstallations": [
                1
            ],
            "logicFunctions": [
                392
            ],
            "logoFileId": [
                621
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
                621
            ],
            "pendingPermissions": [
                99
            ],
            "primaryPublicDomainId": [
                621
            ],
            "requestedIframeMediaPermissions": [
                351
            ],
            "requestedRoleId": [
                621
            ],
            "runHealthCheckOnUserPreferences": [
                1
            ],
            "settingsCustomTabFrontComponentId": [
                621
            ],
            "settingsMenuItems": [
                573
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationAuthorization": {
            "applicationId": [
                621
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
                621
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
                621
            ],
            "workspaceId": [
                621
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationConnectedAccountDTO": {
            "applicationId": [
                621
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
                621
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
                621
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
                621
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
                621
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
                621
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
                621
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
                621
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
                621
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
            "canAccessAllApplications": [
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
                621
            ],
            "connectionProviders": [
                72
            ],
            "settingsMenuItems": [
                573
            ],
            "variables": [
                730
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
                621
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
                621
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
                740
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistrationSummary": {
            "id": [
                621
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
                621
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
                621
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
                621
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
                621
            ],
            "workspaceMemberIds": [
                621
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
                548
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
                621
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
                547
            ],
            "workspaceUrls": [
                792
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
                621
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
                767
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
                621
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
                621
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
                621
            ],
            "pageFilterValues": [
                464
            ],
            "widgetId": [
                621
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
                621
            ],
            "connectedAccountCount": [
                2
            ],
            "userWorkspaceId": [
                621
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
                621
            ],
            "stripeCustomerEmail": [
                4
            ],
            "userCreditsFallback": [
                731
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
                591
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
                590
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
                621
            ],
            "interval": [
                590
            ],
            "metadata": [
                379
            ],
            "phases": [
                152
            ],
            "status": [
                591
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
                621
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
                621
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
                621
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
                767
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
                767
            ],
            "__typename": [
                4
            ]
        },
        "CallRecordingTranscriptConfiguration": {
            "configurationType": [
                767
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
                767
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
                767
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
                568
            ],
            "serverUrl": [
                4
            ],
            "signInPrefilled": [
                1
            ],
            "support": [
                592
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
                621
            ],
            "availabilityCoreObjectName": [
                4
            ],
            "availabilityNativePageKey": [
                4
            ],
            "availabilityObjectMetadataId": [
                621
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
                621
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
                621
            ],
            "hotKeys": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                621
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
                621
            ],
            "pageLayoutId": [
                621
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
                621
            ],
            "updatedAt": [
                248
            ],
            "workflowVersionId": [
                621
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
                621
            ],
            "providerName": [
                4
            ],
            "reconnectingConnectedAccountId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "ConnectedAccountPublicDTO": {
            "applicationId": [
                621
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
                621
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
                621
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
                621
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
                621
            ],
            "provider": [
                4
            ],
            "userWorkspaceId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "ConnectionCheckResult": {
            "connectedAccountId": [
                621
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
                621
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
                621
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "CreateAppMessageChannelInput": {
            "connectedAccountId": [
                621
            ],
            "displayName": [
                4
            ],
            "handle": [
                4
            ],
            "messagingProviderUniversalIdentifier": [
                621
            ],
            "participantHandleFieldUniversalIdentifier": [
                621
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
                621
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
                621
            ],
            "engineComponentKey": [
                284
            ],
            "frontComponentId": [
                621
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
                621
            ],
            "pageLayoutId": [
                621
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
                621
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
                621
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
                621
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
                621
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
                621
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
                621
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
                621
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
                621
            ],
            "id": [
                621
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "CreateNavigationMenuItemInput": {
            "agentChatChannelId": [
                621
            ],
            "agentId": [
                621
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
                621
            ],
            "icon": [
                4
            ],
            "id": [
                621
            ],
            "inboxChannelId": [
                621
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
                621
            ],
            "parentId": [
                621
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                621
            ],
            "targetRecordId": [
                621
            ],
            "type": [
                442
            ],
            "userWorkspaceId": [
                621
            ],
            "viewId": [
                621
            ],
            "visibleItemLimit": [
                2
            ],
            "workflowId": [
                621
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
                621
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
                621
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
                621
            ],
            "pageLayoutTabId": [
                621
            ],
            "position": [
                379
            ],
            "title": [
                4
            ],
            "type": [
                768
            ],
            "__typename": [
                4
            ]
        },
        "CreateRecordExportInput": {
            "fieldMetadataIds": [
                621
            ],
            "filter": [
                379
            ],
            "objectMetadataId": [
                621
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
                621
            ],
            "isInherent": [
                1
            ],
            "objectMetadataId": [
                621
            ],
            "secondFieldMetadataId": [
                621
            ],
            "thirdFieldMetadataId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "CreateRoleInput": {
            "canAccessAllAgentChatChannels": [
                1
            ],
            "canAccessAllApplications": [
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
                621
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
                625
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
                718
            ],
            "periodCount": [
                2
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                725
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                727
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
                621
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFieldGroupInput": {
            "id": [
                621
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
                621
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
                621
            ],
            "id": [
                621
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
                751
            ],
            "relationTargetFieldMetadataId": [
                621
            ],
            "size": [
                9
            ],
            "viewFieldGroupId": [
                621
            ],
            "viewId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFilterGroupInput": {
            "id": [
                621
            ],
            "logicalOperator": [
                756
            ],
            "parentViewFilterGroupId": [
                621
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "viewId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFilterInput": {
            "fieldMetadataId": [
                621
            ],
            "id": [
                621
            ],
            "operand": [
                757
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                621
            ],
            "subFieldName": [
                4
            ],
            "value": [
                379
            ],
            "viewFilterGroupId": [
                621
            ],
            "viewId": [
                621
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
                621
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "viewId": [
                621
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
                621
            ],
            "calendarFieldMetadataId": [
                621
            ],
            "calendarLayout": [
                742
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                621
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
                621
            ],
            "kanbanColumnWidth": [
                2
            ],
            "key": [
                759
            ],
            "listPinnedFieldMetadataId": [
                621
            ],
            "mainGroupByFieldMetadataId": [
                621
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                621
            ],
            "openRecordIn": [
                760
            ],
            "position": [
                9
            ],
            "presetFilter": [
                761
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                764
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewSortInput": {
            "direction": [
                763
            ],
            "fieldMetadataId": [
                621
            ],
            "id": [
                621
            ],
            "relationTargetFieldMetadataId": [
                621
            ],
            "subFieldName": [
                4
            ],
            "viewId": [
                621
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
                621
            ],
            "operations": [
                4
            ],
            "roleId": [
                621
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
                718
            ],
            "resource": [
                725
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneFieldInput": {
            "id": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneIndexInput": {
            "id": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneObjectInput": {
            "id": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "DeleteSso": {
            "identityProviderId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "DeleteSsoInput": {
            "identityProviderId": [
                621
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewFieldInput": {
            "id": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewFilterInput": {
            "id": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewGroupInput": {
            "id": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewSortInput": {
            "id": [
                621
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
                621
            ],
            "name": [
                332
            ],
            "userEmail": [
                4
            ],
            "userWorkspaceId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFieldGroupInput": {
            "id": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFieldInput": {
            "id": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFilterInput": {
            "id": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewGroupInput": {
            "id": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewSortInput": {
            "id": [
                621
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
                621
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
                621
            ],
            "pageLayoutId": [
                621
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
                621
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
                621
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                549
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
                621
            ],
            "status": [
                549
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
                767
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
                621
            ],
            "status": [
                279
            ],
            "tenantStatus": [
                280
            ],
            "unsubscribeHostnameStatus": [
                623
            ],
            "updatedAt": [
                248
            ],
            "verificationRecords": [
                737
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
                767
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
                621
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                621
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
                621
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
                621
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
                621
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
                621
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
                621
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
                621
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
                767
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
                622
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
                622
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
                621
            ],
            "id": [
                621
            ],
            "objectMetadataId": [
                621
            ],
            "roleId": [
                621
            ],
            "rowLevelPermissionPredicateGroupId": [
                621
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
                621
            ],
            "objectMetadataId": [
                621
            ],
            "rowLevelPermissionPredicateGroupId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "FieldRichTextConfiguration": {
            "configurationType": [
                767
            ],
            "__typename": [
                4
            ]
        },
        "FieldsConfiguration": {
            "configurationType": [
                767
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
                621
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
                621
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
                621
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
                621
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
                767
            ],
            "__typename": [
                4
            ]
        },
        "FindAvailableSSOIDP": {
            "id": [
                621
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                549
            ],
            "type": [
                349
            ],
            "workspace": [
                789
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "FormFieldConfiguration": {
            "configurationType": [
                767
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
                621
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
                621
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
                621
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
                767
            ],
            "frontComponentId": [
                621
            ],
            "headerCommandMenuItemUniversalIdentifiers": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "FrontComponentWidgetAvailability": {
            "objectMetadataId": [
                621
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
                542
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
                621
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
                621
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
                621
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
                621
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
                621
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
                769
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
                621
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
                767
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
                793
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
                621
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
                621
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
                621
            ],
            "threadId": [
                621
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
                621
            ],
            "createdAt": [
                248
            ],
            "id": [
                621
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
                621
            ],
            "id": [
                621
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
                622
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
                621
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
                621
            ],
            "messageThreadId": [
                621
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
                621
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
                767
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
                621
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
                621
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
                621
            ],
            "pageFilterValues": [
                464
            ],
            "widgetId": [
                621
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "ListAppMessageFoldersInput": {
            "messageChannelId": [
                621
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
                621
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
                621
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
                621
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionLogsInput": {
            "applicationId": [
                621
            ],
            "applicationUniversalIdentifier": [
                621
            ],
            "id": [
                621
            ],
            "name": [
                4
            ],
            "universalIdentifier": [
                621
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
                621
            ],
            "messageThreadId": [
                621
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
                621
            ],
            "connectionProviderId": [
                621
            ],
            "createdAt": [
                248
            ],
            "id": [
                621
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
                767
            ],
            "__typename": [
                4
            ]
        },
        "MessageCampaignDetailsConfiguration": {
            "configurationType": [
                767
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
                621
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
                621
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
                621
            ],
            "participantHandleFieldUniversalIdentifier": [
                621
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
                621
            ],
            "isSentFolder": [
                1
            ],
            "isSynced": [
                1
            ],
            "messageChannelId": [
                621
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
                621
            ],
            "reason": [
                425
            ],
            "source": [
                426
            ],
            "unsubscribeTopicId": [
                621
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
                621
            ],
            "sharedWithRoleId": [
                621
            ],
            "sharedWithUserWorkspaceId": [
                621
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
                621
            ],
            "property": [
                4
            ],
            "provenance": [
                433
            ],
            "recordId": [
                621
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
                621
            ],
            "locale": [
                4
            ],
            "objectMetadataId": [
                621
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
                621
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
                621
            ],
            "isActive": [
                1
            ],
            "isPrivate": [
                1
            ],
            "key": [
                759
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                621
            ],
            "position": [
                9
            ],
            "type": [
                764
            ],
            "universalIdentifier": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "ModelFamily": {},
        "Mutation": {
            "activateSkill": [
                582,
                {
                    "id": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "activateWorkspace": [
                773,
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "addAgentChatThreadParticipants": [
                621,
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
                        621,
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
                        621,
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
                        621
                    ],
                    "threadId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToAgent": [
                1,
                {
                    "agentId": [
                        621,
                        "UUID!"
                    ],
                    "roleId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToApiKey": [
                1,
                {
                    "apiKeyId": [
                        621,
                        "UUID!"
                    ],
                    "roleId": [
                        621,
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
                        590,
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
                        621,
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
                        621,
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
                621,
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
                        621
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
                745,
                {
                    "inputs": [
                        237,
                        "[CreateViewFieldGroupInput!]!"
                    ]
                }
            ],
            "createManyViewFields": [
                744,
                {
                    "inputs": [
                        238,
                        "[CreateViewFieldInput!]!"
                    ]
                }
            ],
            "createManyViewGroups": [
                758,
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
                577,
                {
                    "input": [
                        575,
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
                        621,
                        "UUID!"
                    ],
                    "properties": [
                        379
                    ],
                    "recordId": [
                        621,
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
                577,
                {
                    "input": [
                        576,
                        "SetupSAMLSsoInput!"
                    ]
                }
            ],
            "createSkill": [
                582,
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
                        590,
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
                624,
                {
                    "input": [
                        234,
                        "CreateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "createUsageLimit": [
                716,
                {
                    "input": [
                        235,
                        "CreateUsageLimitInput!"
                    ]
                }
            ],
            "createValidationRule": [
                736,
                {
                    "input": [
                        236,
                        "CreateValidationRuleInput!"
                    ]
                }
            ],
            "createView": [
                741,
                {
                    "input": [
                        242,
                        "CreateViewInput!"
                    ]
                }
            ],
            "createViewField": [
                744,
                {
                    "input": [
                        238,
                        "CreateViewFieldInput!"
                    ]
                }
            ],
            "createViewFieldGroup": [
                745,
                {
                    "input": [
                        237,
                        "CreateViewFieldGroupInput!"
                    ]
                }
            ],
            "createViewFilter": [
                754,
                {
                    "input": [
                        240,
                        "CreateViewFilterInput!"
                    ]
                }
            ],
            "createViewFilterGroup": [
                755,
                {
                    "input": [
                        239,
                        "CreateViewFilterGroupInput!"
                    ]
                }
            ],
            "createViewGroup": [
                758,
                {
                    "input": [
                        241,
                        "CreateViewGroupInput!"
                    ]
                }
            ],
            "createViewSort": [
                762,
                {
                    "input": [
                        243,
                        "CreateViewSortInput!"
                    ]
                }
            ],
            "createWebhook": [
                765,
                {
                    "input": [
                        244,
                        "CreateWebhookInput!"
                    ]
                }
            ],
            "deactivateSkill": [
                582,
                {
                    "id": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "deleteAgentChatChannel": [
                1,
                {
                    "channelId": [
                        621,
                        "UUID!"
                    ],
                    "destinationChannelId": [
                        621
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
                        621,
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "deleteConnectedAccount": [
                194,
                {
                    "id": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "deleteCurrentWorkspace": [
                773
            ],
            "deleteEmailGroupChannel": [
                412,
                {
                    "id": [
                        621,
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "deleteManyNavigationMenuItems": [
                441,
                {
                    "ids": [
                        621,
                        "[UUID!]!"
                    ]
                }
            ],
            "deleteMcpServer": [
                407,
                {
                    "id": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "deleteMessageSuppression": [
                1,
                {
                    "id": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "deleteNavigationMenuItem": [
                441,
                {
                    "id": [
                        621,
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
                        621,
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "deleteRelatedRecordPath": [
                517,
                {
                    "id": [
                        621,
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
                582,
                {
                    "id": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "deleteTwoFactorAuthenticationMethod": [
                255,
                {
                    "twoFactorAuthenticationMethodId": [
                        621,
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "deleteUser": [
                729
            ],
            "deleteUserFromWorkspace": [
                733,
                {
                    "workspaceMemberIdToDelete": [
                        4,
                        "String!"
                    ]
                }
            ],
            "deleteValidationRule": [
                736,
                {
                    "id": [
                        621,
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
                744,
                {
                    "input": [
                        257,
                        "DeleteViewFieldInput!"
                    ]
                }
            ],
            "deleteViewFieldGroup": [
                745,
                {
                    "input": [
                        256,
                        "DeleteViewFieldGroupInput!"
                    ]
                }
            ],
            "deleteViewFilter": [
                754,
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
                758,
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
                765,
                {
                    "id": [
                        621,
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
                744,
                {
                    "input": [
                        263,
                        "DestroyViewFieldInput!"
                    ]
                }
            ],
            "destroyViewFieldGroup": [
                745,
                {
                    "input": [
                        262,
                        "DestroyViewFieldGroupInput!"
                    ]
                }
            ],
            "destroyViewFilter": [
                754,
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
                758,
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "duplicateDashboard": [
                270,
                {
                    "id": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "duplicateMessageList": [
                271,
                {
                    "id": [
                        621,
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
                        621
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
                777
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
                        621,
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "generatePlaygroundToken": [
                114
            ],
            "generateTransientToken": [
                602
            ],
            "generateTwoFactorAuthenticationBackupCodes": [
                616,
                {
                    "otp": [
                        4
                    ]
                }
            ],
            "generateTwoFactorAuthenticationRecoveryCode": [
                618,
                {
                    "otp": [
                        4
                    ],
                    "userId": [
                        621,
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
                619,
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
                        621,
                        "UUID!"
                    ],
                    "workspaceId": [
                        621,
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
                        621,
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
                        621
                    ],
                    "threadId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "openDirectMessage": [
                621,
                {
                    "workspaceMemberId": [
                        621,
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
                        621,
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "removeMetadataShare": [
                430,
                {
                    "metadata": [
                        578,
                        "ShareableMetadataInput!"
                    ],
                    "sharedWithRoleId": [
                        621
                    ],
                    "sharedWithUserWorkspaceId": [
                        621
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
                        621,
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
                        621,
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
                564,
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
                        621,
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
                597,
                {
                    "id": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "retryChatMessage": [
                556,
                {
                    "modelId": [
                        4
                    ],
                    "threadId": [
                        621,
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "revokeTwoFactorAuthenticationRecoveryCode": [
                1,
                {
                    "userId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "revokeUserSession": [
                1,
                {
                    "userSessionId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "revokeWorkspaceApplicationAuthorization": [
                1,
                {
                    "applicationAuthorizationId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "rotateApplicationRegistrationClientSecret": [
                530,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "runAgent": [
                544,
                {
                    "input": [
                        540,
                        "RunAgentInput!"
                    ]
                }
            ],
            "runApplicationHealthCheck": [
                87,
                {
                    "applicationId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "runMyApplicationHealthCheck": [
                87,
                {
                    "applicationId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "runSettingsFormAi": [
                572,
                {
                    "input": [
                        546,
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
                        621
                    ]
                }
            ],
            "sendAppChannelMessage": [
                555,
                {
                    "input": [
                        554,
                        "SendAppChannelMessageInput!"
                    ]
                }
            ],
            "sendChatMessage": [
                556,
                {
                    "browsingContext": [
                        379
                    ],
                    "channelId": [
                        621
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
                        621,
                        "[UUID!]"
                    ],
                    "messageId": [
                        621,
                        "UUID!"
                    ],
                    "modelId": [
                        4
                    ],
                    "quotedMessageId": [
                        621
                    ],
                    "recipientWorkspaceMemberIds": [
                        621,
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "sendEmail": [
                559,
                {
                    "input": [
                        558,
                        "SendEmailInput!"
                    ]
                }
            ],
            "sendInboxMessage": [
                563,
                {
                    "input": [
                        562,
                        "SendInboxMessageInput!"
                    ]
                }
            ],
            "sendInvitations": [
                564,
                {
                    "emails": [
                        4,
                        "[String!]!"
                    ],
                    "roleId": [
                        621
                    ]
                }
            ],
            "sendMessageCampaign": [
                566,
                {
                    "input": [
                        565,
                        "SendMessageCampaignInput!"
                    ]
                }
            ],
            "sendMessageCampaignTest": [
                561,
                {
                    "input": [
                        567,
                        "SendMessageCampaignTestInput!"
                    ]
                }
            ],
            "setAppKeyValue": [
                52,
                {
                    "input": [
                        569,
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
                733,
                {
                    "input": [
                        570,
                        "SetInboxAttentionPreferencesInput!"
                    ]
                }
            ],
            "setMetadataShare": [
                430,
                {
                    "metadata": [
                        578,
                        "ShareableMetadataInput!"
                    ],
                    "sharedWithRoleId": [
                        621
                    ],
                    "sharedWithUserWorkspaceId": [
                        621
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
                580,
                {
                    "input": [
                        581
                    ]
                }
            ],
            "signUpInWorkspace": [
                580,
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
                        621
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "startAppChannelConversation": [
                555,
                {
                    "input": [
                        584,
                        "StartAppChannelConversationInput!"
                    ]
                }
            ],
            "startChannelSync": [
                173,
                {
                    "connectedAccountId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "startWorkspaceSetupChat": [
                585,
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "stopGenerate": [
                1,
                {
                    "input": [
                        586,
                        "StopGenerateInput!"
                    ]
                }
            ],
            "stopImpersonation": [
                587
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
                        594,
                        "SyncAppMessageFoldersInput!"
                    ]
                }
            ],
            "syncApplication": [
                788,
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
                        621,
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
                604,
                {
                    "input": [
                        603,
                        "TriggerAddPeopleToMessageListJobInput!"
                    ]
                }
            ],
            "triggerInstallApplication": [
                608,
                {
                    "input": [
                        605,
                        "TriggerInstallApplicationInput!"
                    ]
                }
            ],
            "triggerInstallApplicationJob": [
                607,
                {
                    "input": [
                        606,
                        "TriggerInstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUninstallApplication": [
                612,
                {
                    "input": [
                        609,
                        "TriggerUninstallApplicationInput!"
                    ]
                }
            ],
            "triggerUninstallApplicationJob": [
                611,
                {
                    "input": [
                        610,
                        "TriggerUninstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUpgradeApplication": [
                614,
                {
                    "input": [
                        613,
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
                        621,
                        "UUID!"
                    ],
                    "input": [
                        626,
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
                        621,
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
                        621,
                        "[UUID!]!"
                    ]
                }
            ],
            "updateApiKey": [
                48,
                {
                    "input": [
                        628,
                        "UpdateApiKeyInput!"
                    ]
                }
            ],
            "updateAppMessageChannel": [
                412,
                {
                    "input": [
                        629,
                        "UpdateAppMessageChannelInput!"
                    ]
                }
            ],
            "updateApplication": [
                58,
                {
                    "id": [
                        621,
                        "UUID!"
                    ],
                    "input": [
                        630,
                        "UpdateApplicationInput!"
                    ]
                }
            ],
            "updateApplicationRegistration": [
                102,
                {
                    "input": [
                        632,
                        "UpdateApplicationRegistrationInput!"
                    ]
                }
            ],
            "updateApplicationRegistrationBilling": [
                102,
                {
                    "input": [
                        631,
                        "UpdateApplicationRegistrationBillingInput!"
                    ]
                }
            ],
            "updateApplicationRegistrationVariable": [
                106,
                {
                    "input": [
                        634,
                        "UpdateApplicationRegistrationVariableInput!"
                    ]
                }
            ],
            "updateCalendarChannel": [
                157,
                {
                    "input": [
                        636,
                        "UpdateCalendarChannelInput!"
                    ]
                }
            ],
            "updateCommandMenuItem": [
                188,
                {
                    "input": [
                        638,
                        "UpdateCommandMenuItemInput!"
                    ]
                }
            ],
            "updateEmailGroupChannel": [
                412,
                {
                    "input": [
                        639,
                        "UpdateEmailGroupChannelInput!"
                    ]
                }
            ],
            "updateFrontComponent": [
                329,
                {
                    "input": [
                        641,
                        "UpdateFrontComponentInput!"
                    ]
                }
            ],
            "updateGettingStarted": [
                338,
                {
                    "input": [
                        643,
                        "UpdateGettingStartedInput!"
                    ]
                }
            ],
            "updateInboxNotificationSettings": [
                733,
                {
                    "input": [
                        644,
                        "UpdateInboxNotificationSettingsInput!"
                    ]
                }
            ],
            "updateLabPublicFeatureFlag": [
                307,
                {
                    "input": [
                        645,
                        "UpdateLabPublicFeatureFlagInput!"
                    ]
                }
            ],
            "updateManyNavigationMenuItems": [
                441,
                {
                    "inputs": [
                        658,
                        "[UpdateOneNavigationMenuItemInput!]!"
                    ]
                }
            ],
            "updateManyObjects": [
                444,
                {
                    "inputs": [
                        659,
                        "[UpdateOneObjectInput!]!"
                    ]
                }
            ],
            "updateManyViewGroups": [
                758,
                {
                    "inputs": [
                        685,
                        "[UpdateViewGroupInput!]!"
                    ]
                }
            ],
            "updateMcpServer": [
                407,
                {
                    "input": [
                        648,
                        "UpdateMcpServerInput!"
                    ]
                }
            ],
            "updateMessageChannel": [
                412,
                {
                    "input": [
                        650,
                        "UpdateMessageChannelInput!"
                    ]
                }
            ],
            "updateMessageFolder": [
                419,
                {
                    "input": [
                        652,
                        "UpdateMessageFolderInput!"
                    ]
                }
            ],
            "updateMessageFolders": [
                419,
                {
                    "input": [
                        654,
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
                        658,
                        "UpdateOneNavigationMenuItemInput!"
                    ]
                }
            ],
            "updateOneAgent": [
                7,
                {
                    "input": [
                        627,
                        "UpdateAgentInput!"
                    ]
                }
            ],
            "updateOneApplicationVariable": [
                1,
                {
                    "applicationId": [
                        621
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
                        657,
                        "UpdateOneFieldMetadataInput!"
                    ]
                }
            ],
            "updateOneLogicFunction": [
                1,
                {
                    "input": [
                        646,
                        "UpdateLogicFunctionFromSourceInput!"
                    ]
                }
            ],
            "updateOneObject": [
                444,
                {
                    "input": [
                        659,
                        "UpdateOneObjectInput!"
                    ]
                }
            ],
            "updateOneRole": [
                525,
                {
                    "updateRoleInput": [
                        669,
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
                        662,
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
                        663,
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
                        665,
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
                        667,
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
                        668,
                        "UpdateRelatedRecordPathInput!"
                    ]
                }
            ],
            "updateSkill": [
                582,
                {
                    "input": [
                        671,
                        "UpdateSkillInput!"
                    ]
                }
            ],
            "updateTabPresence": [
                1,
                {
                    "input": [
                        672,
                        "UpdateTabPresenceInput!"
                    ]
                }
            ],
            "updateTimelineActivityType": [
                597,
                {
                    "input": [
                        673,
                        "UpdateTimelineActivityTypeInput!"
                    ]
                }
            ],
            "updateUnsubscribeTopic": [
                624,
                {
                    "input": [
                        674,
                        "UpdateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "updateUsageLimit": [
                716,
                {
                    "input": [
                        675,
                        "UpdateUsageLimitInput!"
                    ]
                }
            ],
            "updateUserCreditsFallback": [
                134,
                {
                    "userCreditsFallback": [
                        731,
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
                736,
                {
                    "input": [
                        676,
                        "UpdateValidationRuleInput!"
                    ]
                }
            ],
            "updateView": [
                741,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        687,
                        "UpdateViewInput!"
                    ]
                }
            ],
            "updateViewField": [
                744,
                {
                    "input": [
                        680,
                        "UpdateViewFieldInput!"
                    ]
                }
            ],
            "updateViewFieldGroup": [
                745,
                {
                    "input": [
                        678,
                        "UpdateViewFieldGroupInput!"
                    ]
                }
            ],
            "updateViewFilter": [
                754,
                {
                    "input": [
                        683,
                        "UpdateViewFilterInput!"
                    ]
                }
            ],
            "updateViewFilterGroup": [
                755,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        682,
                        "UpdateViewFilterGroupInput!"
                    ]
                }
            ],
            "updateViewGroup": [
                758,
                {
                    "input": [
                        685,
                        "UpdateViewGroupInput!"
                    ]
                }
            ],
            "updateViewSort": [
                762,
                {
                    "input": [
                        688,
                        "UpdateViewSortInput!"
                    ]
                }
            ],
            "updateWebhook": [
                765,
                {
                    "input": [
                        690,
                        "UpdateWebhookInput!"
                    ]
                }
            ],
            "updateWorkspace": [
                773,
                {
                    "data": [
                        694,
                        "UpdateWorkspaceInput!"
                    ]
                }
            ],
            "updateWorkspaceAllowedEmbeddingOrigins": [
                773,
                {
                    "data": [
                        692,
                        "UpdateWorkspaceAllowedEmbeddingOriginsInput!"
                    ]
                }
            ],
            "updateWorkspaceIframeMediaPermissions": [
                773,
                {
                    "data": [
                        693,
                        "UpdateWorkspaceIframeMediaPermissionsInput!"
                    ]
                }
            ],
            "updateWorkspaceMemberRole": [
                783,
                {
                    "roleId": [
                        621,
                        "UUID!"
                    ],
                    "workspaceMemberId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "updateWorkspaceMemberSettings": [
                1,
                {
                    "input": [
                        695,
                        "UpdateWorkspaceMemberSettingsInput!"
                    ]
                }
            ],
            "uploadAppTarball": [
                102,
                {
                    "file": [
                        696,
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
                        696,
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
                        696,
                        "Upload!"
                    ]
                }
            ],
            "uploadNewWorkspaceLogo": [
                324,
                {
                    "file": [
                        696,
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
                        696,
                        "Upload!"
                    ]
                }
            ],
            "uploadWorkspaceMemberProfilePicture": [
                324,
                {
                    "file": [
                        696,
                        "Upload!"
                    ]
                }
            ],
            "upsertFieldPermissions": [
                316,
                {
                    "upsertFieldPermissionsInput": [
                        697,
                        "UpsertFieldPermissionsInput!"
                    ]
                }
            ],
            "upsertFieldsWidget": [
                741,
                {
                    "input": [
                        700,
                        "UpsertFieldsWidgetInput!"
                    ]
                }
            ],
            "upsertObjectPermissions": [
                452,
                {
                    "upsertObjectPermissionsInput": [
                        701,
                        "UpsertObjectPermissionsInput!"
                    ]
                }
            ],
            "upsertPermissionFlags": [
                528,
                {
                    "upsertPermissionFlagsInput": [
                        702,
                        "UpsertPermissionFlagsInput!"
                    ]
                }
            ],
            "upsertRoleApplications": [
                526,
                {
                    "upsertRoleApplicationsInput": [
                        703,
                        "UpsertRoleApplicationsInput!"
                    ]
                }
            ],
            "upsertRowLevelPermissionRules": [
                705,
                {
                    "input": [
                        704,
                        "UpsertRowLevelPermissionRulesInput!"
                    ]
                }
            ],
            "upsertViewWidget": [
                741,
                {
                    "input": [
                        706,
                        "UpsertViewWidgetInput!"
                    ]
                }
            ],
            "upsertWebPushSubscription": [
                1,
                {
                    "input": [
                        712,
                        "UpsertWebPushSubscriptionInput!"
                    ]
                }
            ],
            "validateApprovedAccessDomain": [
                110,
                {
                    "input": [
                        734,
                        "ValidateApprovedAccessDomainInput!"
                    ]
                }
            ],
            "verifyEmailAndGetLoginToken": [
                738,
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
                739,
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
                621
            ],
            "agentId": [
                621
            ],
            "applicationId": [
                621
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
                621
            ],
            "icon": [
                4
            ],
            "id": [
                621
            ],
            "inboxChannelId": [
                621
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
                621
            ],
            "parentId": [
                621
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                621
            ],
            "targetRecordId": [
                621
            ],
            "targetRecordIdentifier": [
                505
            ],
            "type": [
                442
            ],
            "universalIdentifier": [
                621
            ],
            "updatedAt": [
                248
            ],
            "userWorkspaceId": [
                621
            ],
            "viewId": [
                621
            ],
            "visibleItemLimit": [
                2
            ],
            "workflowId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "NavigationMenuItemType": {},
        "NotesConfiguration": {
            "configurationType": [
                767
            ],
            "__typename": [
                4
            ]
        },
        "Object": {
            "applicationId": [
                621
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
                621
            ],
            "imageIdentifierFieldMetadataId": [
                621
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
                621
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
                551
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
                622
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
                622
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
                621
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
                621
            ],
            "restrictedFields": [
                379
            ],
            "rowLevelPermissionPredicateGroups": [
                532
            ],
            "rowLevelPermissionPredicates": [
                531
            ],
            "uneditableFields": [
                621
            ],
            "unreadableFields": [
                621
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
                621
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
                621
            ],
            "restrictedFields": [
                379
            ],
            "rowLevelRecordsPermissions": [
                539
            ],
            "uneditableFields": [
                621
            ],
            "unreadableFields": [
                621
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
                757
            ],
            "pageLayoutFilterId": [
                621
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
                621
            ],
            "createdAt": [
                248
            ],
            "defaultTabToFocusOnMobileAndSidePanelId": [
                621
            ],
            "deletedAt": [
                248
            ],
            "filters": [
                467
            ],
            "id": [
                621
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
                621
            ],
            "tabs": [
                472
            ],
            "type": [
                474
            ],
            "universalIdentifier": [
                621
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
                621
            ],
            "icon": [
                4
            ],
            "id": [
                621
            ],
            "label": [
                4
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                621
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
                621
            ],
            "id": [
                621
            ],
            "pageLayoutWidgetId": [
                621
            ],
            "relationTargetFieldMetadataId": [
                621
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
                757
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
                757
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
                621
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
                621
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
                621
            ],
            "position": [
                9
            ],
            "title": [
                4
            ],
            "universalIdentifier": [
                621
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
                621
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
                766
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
                621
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
                621
            ],
            "pageLayoutTabId": [
                621
            ],
            "position": [
                478
            ],
            "title": [
                4
            ],
            "type": [
                768
            ],
            "universalIdentifier": [
                621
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
                621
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
                621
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
                621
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
                621
            ],
            "aggregateOperation": [
                32
            ],
            "color": [
                4
            ],
            "configurationType": [
                767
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
                621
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
                621
            ],
            "pageFilterValues": [
                464
            ],
            "widgetId": [
                621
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
                621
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
                621
            ],
            "handle": [
                4
            ],
            "id": [
                621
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
                621
            ],
            "createdAt": [
                248
            ],
            "domain": [
                4
            ],
            "id": [
                621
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
                621
            ],
            "logo": [
                4
            ],
            "uiScale": [
                4
            ],
            "workspaceUrls": [
                792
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
                621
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
                        621,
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
                        621,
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
                        621,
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "applicationConnectionProviders": [
                72,
                {
                    "applicationId": [
                        621,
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
                550,
                {
                    "applicationId": [
                        621,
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
                621,
                {
                    "calendarEventId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "callRecordingIdForCall": [
                621,
                {
                    "callId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "chatMessages": [
                23,
                {
                    "agentUniversalIdentifier": [
                        621
                    ],
                    "threadId": [
                        621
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
                        621
                    ],
                    "threadId": [
                        621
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
                        621,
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
                782,
                {
                    "inviteHash": [
                        4,
                        "String!"
                    ]
                }
            ],
            "checkWorkspaceSubdomainAvailability": [
                588,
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
                        621,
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "currentUser": [
                729
            ],
            "currentUserApplicationAuthorizations": [
                59
            ],
            "currentUserSessions": [
                732
            ],
            "currentWorkspace": [
                773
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
                        621,
                        "UUID!"
                    ]
                }
            ],
            "field": [
                309,
                {
                    "id": [
                        621,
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
                        621
                    ],
                    "universalIdentifier": [
                        621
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
                775
            ],
            "findWorkspaceFromInviteHash": [
                780,
                {
                    "inviteHash": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findWorkspaceInvitations": [
                781
            ],
            "frontComponent": [
                329,
                {
                    "id": [
                        621,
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
                        621,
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
                        621,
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
                        621,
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
                601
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
                713,
                {
                    "input": [
                        714
                    ]
                }
            ],
            "getView": [
                741,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewField": [
                744,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroup": [
                745,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroups": [
                745,
                {
                    "viewId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFields": [
                744,
                {
                    "viewId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilter": [
                754,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroup": [
                755,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroups": [
                755,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewFilters": [
                754,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewGroup": [
                758,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewGroups": [
                758,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewSort": [
                762,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewSorts": [
                762,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViews": [
                741,
                {
                    "objectMetadataId": [
                        4
                    ],
                    "viewTypes": [
                        764,
                        "[ViewType!]"
                    ]
                }
            ],
            "getWorkspaceCreationDefaults": [
                778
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
                        621,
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
                        578,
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
                621,
                {
                    "objectMetadataId": [
                        621,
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
                        621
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
                        621
                    ]
                }
            ],
            "myMessageFolders": [
                419,
                {
                    "messageChannelId": [
                        621
                    ]
                }
            ],
            "myUserApplicationVariables": [
                784
            ],
            "navigationMenuItem": [
                441,
                {
                    "id": [
                        621,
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
                        621,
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
                621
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
                529
            ],
            "skill": [
                582,
                {
                    "id": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "skills": [
                582
            ],
            "timelineActivityTypes": [
                597
            ],
            "twoFactorAuthenticationBackupCodeStatus": [
                615
            ],
            "twoFactorAuthenticationRecoveryStatus": [
                620,
                {
                    "userId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "unsubscribeTopics": [
                624
            ],
            "usageLimits": [
                716
            ],
            "usageQuotaDefinitions": [
                720
            ],
            "usageQuotaScopeConsumption": [
                722,
                {
                    "input": [
                        723,
                        "UsageQuotaScopeInput!"
                    ]
                }
            ],
            "usageQuotasWithConsumption": [
                724
            ],
            "validatePasswordResetToken": [
                735,
                {
                    "passwordResetToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "validationRules": [
                736,
                {
                    "objectMetadataId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "validationRulesReadingField": [
                736,
                {
                    "fieldMetadataId": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "webhook": [
                765,
                {
                    "id": [
                        621,
                        "UUID!"
                    ]
                }
            ],
            "webhooks": [
                765
            ],
            "workspaceApplicationAuthorizations": [
                59,
                {
                    "applicationId": [
                        621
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
                621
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
                621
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
                621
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
                621
            ],
            "permissions": [
                506
            ],
            "recordId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "RecordShareAccessLevel": {},
        "RecordSharePrincipalInput": {
            "roleId": [
                621
            ],
            "workspaceMemberId": [
                621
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
                621
            ],
            "principalRoleId": [
                621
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
                621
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
                767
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
                621
            ],
            "recordId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "RelatedRecordPath": {
            "firstFieldMetadataId": [
                621
            ],
            "id": [
                621
            ],
            "isActive": [
                1
            ],
            "isInherent": [
                1
            ],
            "objectMetadataId": [
                621
            ],
            "secondFieldMetadataId": [
                621
            ],
            "thirdFieldMetadataId": [
                621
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
                621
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
                621
            ],
            "areRecordPermissionsEditable": [
                1
            ],
            "canAccessAllAgentChatChannels": [
                1
            ],
            "canAccessAllApplications": [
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
                621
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
                528
            ],
            "roleApplications": [
                526
            ],
            "rowLevelPermissionFieldPermissions": [
                316
            ],
            "rowLevelPermissionPredicateGroups": [
                532
            ],
            "rowLevelPermissionPredicates": [
                531
            ],
            "rowLevelPermissionRules": [
                535
            ],
            "universalIdentifier": [
                621
            ],
            "workspaceMembers": [
                783
            ],
            "__typename": [
                4
            ]
        },
        "RoleApplication": {
            "authorizedApplicationId": [
                621
            ],
            "canAccessAllPermissionFlags": [
                1
            ],
            "canAccessApplication": [
                1
            ],
            "id": [
                621
            ],
            "roleId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "RoleApplicationInput": {
            "authorizedApplicationId": [
                621
            ],
            "canAccessAllPermissionFlags": [
                1
            ],
            "canAccessApplication": [
                1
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
                621
            ],
            "roleId": [
                621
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
                534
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
                533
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
                621
            ],
            "objectMetadataId": [
                621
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
                621
            ],
            "predicateGroups": [
                537
            ],
            "predicates": [
                538
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionRulePredicateGroupInput": {
            "id": [
                621
            ],
            "logicalOperator": [
                533
            ],
            "position": [
                9
            ],
            "predicateGroups": [
                537
            ],
            "predicates": [
                538
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionRulePredicateInput": {
            "fieldMetadataId": [
                621
            ],
            "id": [
                621
            ],
            "operand": [
                534
            ],
            "position": [
                9
            ],
            "relationFieldMetadataId": [
                621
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
                621
            ],
            "workspaceMemberRelationFilterFieldMetadataId": [
                621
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
                532
            ],
            "predicates": [
                531
            ],
            "ruleId": [
                621
            ],
            "uneditableFields": [
                621
            ],
            "unreadableFields": [
                621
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
                542
            ],
            "messages": [
                542
            ],
            "prompt": [
                4
            ],
            "responseFormat": [
                379
            ],
            "runAsWorkspaceMemberId": [
                621
            ],
            "thread": [
                545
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
                621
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
                541
            ],
            "content": [
                4
            ],
            "role": [
                543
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
                621
            ],
            "status": [
                4
            ],
            "success": [
                1
            ],
            "threadId": [
                621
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
                571
            ],
            "messages": [
                542
            ],
            "modelId": [
                4
            ],
            "runId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "SSOConnection": {
            "id": [
                621
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                549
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
                621
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                549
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
                621
            ],
            "id": [
                621
            ],
            "position": [
                9
            ],
            "tsVectorFieldMetadataId": [
                621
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
                621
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
                552
            ],
            "email": [
                553
            ],
            "idempotencyKey": [
                621
            ],
            "messageChannelId": [
                621
            ],
            "messageThreadId": [
                621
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
                621
            ],
            "messageThreadId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "SendChatMessageResult": {
            "mentionedParticipantWorkspaceMemberIds": [
                621
            ],
            "messageId": [
                4
            ],
            "queued": [
                1
            ],
            "recipientParticipantWorkspaceMemberIds": [
                621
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
                557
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
                560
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
                621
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
                621
            ],
            "idempotencyKey": [
                4
            ],
            "inboxChannelUniversalIdentifier": [
                621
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "SendInboxMessageResult": {
            "threadId": [
                621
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
                781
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
                621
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
                621
            ],
            "createdAt": [
                248
            ],
            "frontComponentId": [
                621
            ],
            "icon": [
                4
            ],
            "id": [
                621
            ],
            "position": [
                9
            ],
            "scope": [
                574
            ],
            "slug": [
                4
            ],
            "title": [
                4
            ],
            "universalIdentifier": [
                621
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
                621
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
                621
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                549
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
                621
            ],
            "metadataName": [
                579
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
                793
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
                621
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
                621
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
                767
            ],
            "__typename": [
                4
            ]
        },
        "StartAppChannelConversationInput": {
            "idempotencyKey": [
                621
            ],
            "messageChannelId": [
                621
            ],
            "personId": [
                621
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
                791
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
                621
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
                        621
                    ],
                    "runId": [
                        621
                    ],
                    "threadId": [
                        621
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
                593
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "TabPresenceStatus": {},
        "TasksConfiguration": {
            "configurationType": [
                767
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
                621
            ],
            "createdAt": [
                248
            ],
            "emit": [
                598
            ],
            "frontComponentUniversalIdentifier": [
                621
            ],
            "icon": [
                4
            ],
            "id": [
                621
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
                621
            ],
            "replacesTimelineActivityTypeUniversalIdentifier": [
                621
            ],
            "universalIdentifier": [
                621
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
                621
            ],
            "on": [
                4
            ],
            "through": [
                599
            ],
            "__typename": [
                4
            ]
        },
        "TimelineActivityTypeEmitThrough": {
            "happensAtFieldUniversalIdentifier": [
                621
            ],
            "relationFieldUniversalIdentifier": [
                621
            ],
            "triggerFieldUniversalIdentifiers": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "TimelineConfiguration": {
            "configurationType": [
                767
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
                621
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
                621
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
                621
            ],
            "gt": [
                621
            ],
            "gte": [
                621
            ],
            "iLike": [
                621
            ],
            "in": [
                621
            ],
            "is": [
                1
            ],
            "isNot": [
                1
            ],
            "like": [
                621
            ],
            "lt": [
                621
            ],
            "lte": [
                621
            ],
            "neq": [
                621
            ],
            "notILike": [
                621
            ],
            "notIn": [
                621
            ],
            "notLike": [
                621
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
                621
            ],
            "name": [
                4
            ],
            "updatedAt": [
                248
            ],
            "visibility": [
                625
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
                621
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
                621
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
                621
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
                621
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
                621
            ],
            "isSyncEnabled": [
                1
            ],
            "messagingProviderUniversalIdentifier": [
                621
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
                633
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
                635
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
                621
            ],
            "update": [
                637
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
                621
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
                621
            ],
            "isPinned": [
                1
            ],
            "label": [
                4
            ],
            "pageLayoutId": [
                621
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
                621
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
                621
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
                621
            ],
            "update": [
                642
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
                621
            ],
            "update": [
                647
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
                621
            ],
            "update": [
                649
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMcpServerInputUpdates": {
            "connectionProviderId": [
                621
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
                621
            ],
            "update": [
                651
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
                621
            ],
            "update": [
                653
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
                621
            ],
            "update": [
                653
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
                621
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
                621
            ],
            "parentId": [
                621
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
                621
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
                621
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
                621
            ],
            "update": [
                640
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneNavigationMenuItemInput": {
            "id": [
                621
            ],
            "update": [
                655
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneObjectInput": {
            "id": [
                621
            ],
            "update": [
                656
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutFilterBindingInput": {
            "fieldMetadataId": [
                621
            ],
            "pageLayoutWidgetId": [
                621
            ],
            "relationTargetFieldMetadataId": [
                621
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
                660
            ],
            "defaultValue": [
                470
            ],
            "fieldMetadataId": [
                621
            ],
            "icon": [
                4
            ],
            "id": [
                621
            ],
            "label": [
                4
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                621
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
                621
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
                621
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
                666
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
                621
            ],
            "pageLayoutTabId": [
                621
            ],
            "position": [
                379
            ],
            "title": [
                4
            ],
            "type": [
                768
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
                621
            ],
            "objectMetadataId": [
                621
            ],
            "pageLayoutTabId": [
                621
            ],
            "position": [
                379
            ],
            "title": [
                4
            ],
            "type": [
                768
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWithTabsInput": {
            "filters": [
                661
            ],
            "isFirstTabPinned": [
                1
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                621
            ],
            "tabs": [
                664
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
                621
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
                621
            ],
            "update": [
                670
            ],
            "__typename": [
                4
            ]
        },
        "UpdateRolePayload": {
            "canAccessAllAgentChatChannels": [
                1
            ],
            "canAccessAllApplications": [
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
                621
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
                595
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
                621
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "UpdateUsageLimitInput": {
            "id": [
                621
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
                621
            ],
            "update": [
                677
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
                621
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
                621
            ],
            "update": [
                679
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
                621
            ],
            "update": [
                681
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
                751
            ],
            "relationTargetFieldMetadataId": [
                621
            ],
            "size": [
                9
            ],
            "viewFieldGroupId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterGroupInput": {
            "id": [
                621
            ],
            "logicalOperator": [
                756
            ],
            "parentViewFilterGroupId": [
                621
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "viewId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterInput": {
            "id": [
                621
            ],
            "update": [
                684
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterInputUpdates": {
            "fieldMetadataId": [
                621
            ],
            "operand": [
                757
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                621
            ],
            "subFieldName": [
                4
            ],
            "value": [
                379
            ],
            "viewFilterGroupId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewGroupInput": {
            "id": [
                621
            ],
            "update": [
                686
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewGroupInputUpdates": {
            "fieldMetadataId": [
                621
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
                621
            ],
            "calendarFieldMetadataId": [
                621
            ],
            "calendarLayout": [
                742
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                621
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
                621
            ],
            "kanbanColumnWidth": [
                2
            ],
            "listPinnedFieldMetadataId": [
                621
            ],
            "mainGroupByFieldMetadataId": [
                621
            ],
            "name": [
                4
            ],
            "openRecordIn": [
                760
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
                764
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewSortInput": {
            "id": [
                621
            ],
            "update": [
                689
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewSortInputUpdates": {
            "direction": [
                763
            ],
            "relationTargetFieldMetadataId": [
                621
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
                621
            ],
            "update": [
                691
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
                621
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
                621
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
                779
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
                621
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
                621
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
                621
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "viewFieldId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetGroupInput": {
            "fields": [
                698
            ],
            "id": [
                621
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
                698
            ],
            "groups": [
                699
            ],
            "widgetId": [
                621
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
                621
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRoleApplicationsInput": {
            "roleApplications": [
                527
            ],
            "roleId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRowLevelPermissionRulesInput": {
            "objectMetadataId": [
                621
            ],
            "roleId": [
                621
            ],
            "rules": [
                536
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRowLevelPermissionRulesResult": {
            "predicateGroups": [
                532
            ],
            "predicates": [
                531
            ],
            "rules": [
                535
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetInput": {
            "view": [
                710
            ],
            "viewFields": [
                707
            ],
            "viewFilterGroups": [
                708
            ],
            "viewFilters": [
                709
            ],
            "viewSorts": [
                711
            ],
            "widgetId": [
                621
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
                621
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
                621
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewFilterGroupInput": {
            "id": [
                621
            ],
            "logicalOperator": [
                756
            ],
            "parentViewFilterGroupId": [
                621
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
                621
            ],
            "id": [
                621
            ],
            "operand": [
                757
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                621
            ],
            "subFieldName": [
                4
            ],
            "value": [
                379
            ],
            "viewFilterGroupId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewSettingsInput": {
            "calendarEndFieldMetadataId": [
                621
            ],
            "calendarFieldMetadataId": [
                621
            ],
            "calendarLayout": [
                742
            ],
            "kanbanAggregateOperation": [
                32
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                621
            ],
            "kanbanColumnWidth": [
                2
            ],
            "mainGroupByFieldMetadataId": [
                621
            ],
            "openRecordIn": [
                760
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                764
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewSortInput": {
            "direction": [
                763
            ],
            "fieldMetadataId": [
                621
            ],
            "id": [
                621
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
                726
            ],
            "usageByApplication": [
                715
            ],
            "usageByModel": [
                715
            ],
            "usageByOperationType": [
                715
            ],
            "usageByUser": [
                715
            ],
            "userDailyUsage": [
                728
            ],
            "__typename": [
                4
            ]
        },
        "UsageAnalyticsInput": {
            "operationTypes": [
                718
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
                621
            ],
            "limitKind": [
                4
            ],
            "limitValue": [
                129
            ],
            "operationType": [
                718
            ],
            "periodCount": [
                2
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                725
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                727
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
                727
            ],
            "operationType": [
                718
            ],
            "__typename": [
                4
            ]
        },
        "UsageOperationType": {},
        "UsageQuotaDefinition": {
            "allowedOperations": [
                717
            ],
            "allowedSpenderTypes": [
                4
            ],
            "limitKind": [
                4
            ],
            "operatorOnlyScopes": [
                721
            ],
            "resourceType": [
                725
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaDefinitions": {
            "definitions": [
                719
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
                718
            ],
            "periodUnit": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                727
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
                718
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                725
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                727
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
                621
            ],
            "isEnforced": [
                1
            ],
            "limitValue": [
                129
            ],
            "operationType": [
                718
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
                725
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
                727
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
                726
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
                733
            ],
            "currentWorkspace": [
                773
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
                621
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
                733
            ],
            "workspaceMember": [
                783
            ],
            "workspaceMembers": [
                783
            ],
            "workspaces": [
                733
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
                621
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
                621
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
                621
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
                617
            ],
            "unauthorizedApplicationIds": [
                621
            ],
            "updatedAt": [
                248
            ],
            "user": [
                729
            ],
            "userId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "ValidateApprovedAccessDomainInput": {
            "approvedAccessDomainId": [
                621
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
                621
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
                621
            ],
            "expression": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                621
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
                621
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
                792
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
                621
            ],
            "calendarEndFieldMetadataId": [
                621
            ],
            "calendarFieldMetadataId": [
                621
            ],
            "calendarLayout": [
                742
            ],
            "createdAt": [
                248
            ],
            "createdByUserWorkspaceId": [
                621
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                621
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
                621
            ],
            "kanbanColumnWidth": [
                2
            ],
            "key": [
                759
            ],
            "listPinnedFieldMetadataId": [
                621
            ],
            "mainGroupByFieldMetadataId": [
                621
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                621
            ],
            "openRecordIn": [
                760
            ],
            "position": [
                9
            ],
            "presetFilter": [
                761
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                764
            ],
            "universalIdentifier": [
                621
            ],
            "updatedAt": [
                248
            ],
            "viewFieldGroups": [
                745
            ],
            "viewFields": [
                744
            ],
            "viewFilterGroups": [
                755
            ],
            "viewFilters": [
                754
            ],
            "viewGroups": [
                758
            ],
            "viewSorts": [
                762
            ],
            "workspaceId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "ViewCalendarLayout": {},
        "ViewConfiguration": {
            "configurationType": [
                767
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
                621
            ],
            "conditionalAvailability": [
                379
            ],
            "createdAt": [
                248
            ],
            "fieldMetadataId": [
                621
            ],
            "id": [
                621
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
                746
            ],
            "relationTargetFieldMetadataId": [
                621
            ],
            "size": [
                9
            ],
            "universalIdentifier": [
                621
            ],
            "updatedAt": [
                248
            ],
            "viewFieldGroupId": [
                621
            ],
            "viewId": [
                621
            ],
            "workspaceId": [
                621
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
                621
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
                744
            ],
            "viewId": [
                621
            ],
            "workspaceId": [
                621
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
                748
            ],
            "filters": [
                747
            ],
            "limit": [
                2
            ],
            "sorts": [
                752
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilter": {
            "fieldMetadataId": [
                621
            ],
            "filterGroupId": [
                621
            ],
            "id": [
                621
            ],
            "operand": [
                757
            ],
            "relationTargetFieldMetadataId": [
                621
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
                621
            ],
            "logicalOperator": [
                756
            ],
            "parentFilterGroupId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterGroupInput": {
            "id": [
                621
            ],
            "logicalOperator": [
                756
            ],
            "parentFilterGroupId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterInput": {
            "fieldMetadataId": [
                621
            ],
            "filterGroupId": [
                621
            ],
            "id": [
                621
            ],
            "operand": [
                757
            ],
            "relationTargetFieldMetadataId": [
                621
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
                749
            ],
            "filters": [
                750
            ],
            "limit": [
                2
            ],
            "sorts": [
                753
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeSort": {
            "direction": [
                763
            ],
            "fieldMetadataId": [
                621
            ],
            "relationTargetFieldMetadataId": [
                621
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
                763
            ],
            "fieldMetadataId": [
                621
            ],
            "relationTargetFieldMetadataId": [
                621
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
                621
            ],
            "id": [
                621
            ],
            "operand": [
                757
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                621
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
                621
            ],
            "viewId": [
                621
            ],
            "workspaceId": [
                621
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
                621
            ],
            "logicalOperator": [
                756
            ],
            "parentViewFilterGroupId": [
                621
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "updatedAt": [
                248
            ],
            "viewId": [
                621
            ],
            "workspaceId": [
                621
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
                621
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
                621
            ],
            "workspaceId": [
                621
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
                763
            ],
            "fieldMetadataId": [
                621
            ],
            "id": [
                621
            ],
            "relationTargetFieldMetadataId": [
                621
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                248
            ],
            "viewId": [
                621
            ],
            "workspaceId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "ViewSortDirection": {},
        "ViewType": {},
        "Webhook": {
            "applicationId": [
                621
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
                621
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
                583
            ],
            "on_TasksConfiguration": [
                596
            ],
            "on_TimelineConfiguration": [
                600
            ],
            "on_ViewConfiguration": [
                743
            ],
            "on_WorkflowConfiguration": [
                770
            ],
            "on_WorkflowRunConfiguration": [
                771
            ],
            "on_WorkflowVersionConfiguration": [
                772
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
                767
            ],
            "__typename": [
                4
            ]
        },
        "WorkflowRunConfiguration": {
            "configurationType": [
                767
            ],
            "__typename": [
                4
            ]
        },
        "WorkflowVersionConfiguration": {
            "configurationType": [
                767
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
                774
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
                621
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
                621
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
                744
            ],
            "viewFilterGroups": [
                755
            ],
            "viewFilters": [
                754
            ],
            "viewGroups": [
                758
            ],
            "viewSorts": [
                762
            ],
            "views": [
                741
            ],
            "workspaceCustomApplication": [
                58
            ],
            "workspaceCustomApplicationId": [
                4
            ],
            "workspaceDiscoverability": [
                779
            ],
            "workspaceMembersCount": [
                9
            ],
            "workspaceUrls": [
                792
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
                776
            ],
            "personEnrichment": [
                379
            ],
            "personOutcome": [
                790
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
                621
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
                621
            ],
            "roleId": [
                621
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
                785
            ],
            "id": [
                621
            ],
            "locale": [
                4
            ],
            "name": [
                332
            ],
            "numberFormat": [
                786
            ],
            "openRecordIn": [
                463
            ],
            "roles": [
                525
            ],
            "timeFormat": [
                787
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
                621
            ],
            "userWorkspaceId": [
                621
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceMemberApplicationVariables": {
            "userWorkspaceId": [
                621
            ],
            "variables": [
                730
            ],
            "workspaceMemberId": [
                621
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
                621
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
                621
            ],
            "workspaceUrls": [
                792
            ],
            "__typename": [
                4
            ]
        }
    }
}