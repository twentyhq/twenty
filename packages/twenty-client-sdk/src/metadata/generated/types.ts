export default {
    "scalars": [
        1,
        2,
        4,
        10,
        11,
        14,
        16,
        18,
        20,
        31,
        33,
        34,
        41,
        45,
        47,
        54,
        62,
        63,
        64,
        65,
        76,
        85,
        100,
        106,
        119,
        123,
        124,
        126,
        130,
        134,
        139,
        142,
        147,
        155,
        156,
        157,
        158,
        160,
        162,
        169,
        172,
        186,
        192,
        195,
        197,
        245,
        246,
        273,
        277,
        278,
        282,
        294,
        300,
        306,
        310,
        313,
        320,
        337,
        339,
        345,
        347,
        355,
        358,
        361,
        363,
        365,
        377,
        384,
        391,
        392,
        393,
        405,
        407,
        425,
        426,
        427,
        428,
        429,
        430,
        432,
        433,
        434,
        437,
        438,
        440,
        445,
        450,
        454,
        463,
        470,
        472,
        475,
        483,
        485,
        486,
        491,
        493,
        496,
        520,
        522,
        523,
        531,
        543,
        544,
        553,
        559,
        581,
        584,
        589,
        600,
        601,
        603,
        605,
        631,
        633,
        635,
        706,
        727,
        734,
        736,
        740,
        751,
        765,
        766,
        768,
        769,
        770,
        772,
        773,
        776,
        777,
        778,
        783,
        785,
        788,
        794,
        795,
        796,
        799,
        800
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
                631
            ],
            "workspaceMemberIds": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "AddInboxConversationParticipantsInput": {
            "threadId": [
                631
            ],
            "workspaceMemberIds": [
                631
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
                391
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
                631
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
                246
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                631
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
                391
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
                391
            ],
            "roleId": [
                631
            ],
            "triggers": [
                391
            ],
            "universalIdentifier": [
                631
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatChannel": {
            "applicationId": [
                631
            ],
            "color": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                631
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
                10
            ],
            "roleIds": [
                631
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
                631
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
                631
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatChannelThreadStatus": {},
        "AgentChatEvent": {
            "event": [
                391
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
                246
            ],
            "deletedAt": [
                246
            ],
            "id": [
                20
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
                10
            ],
            "totalInputTokens": [
                2
            ],
            "totalOutputCredits": [
                10
            ],
            "totalOutputTokens": [
                2
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "ID": {},
        "AgentChatThreadParticipant": {
            "archivedAt": [
                246
            ],
            "id": [
                631
            ],
            "isSubscribed": [
                1
            ],
            "lastMentionedAt": [
                246
            ],
            "lastReadAt": [
                246
            ],
            "mentionsResolvedAt": [
                246
            ],
            "snoozedUntil": [
                246
            ],
            "threadId": [
                631
            ],
            "updatedAt": [
                246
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
                10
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "AgentMessage": {
            "agentId": [
                631
            ],
            "createdAt": [
                246
            ],
            "id": [
                631
            ],
            "isBuiltInAssistant": [
                1
            ],
            "parts": [
                25
            ],
            "processedAt": [
                246
            ],
            "reactions": [
                26
            ],
            "role": [
                4
            ],
            "senderApplicationId": [
                631
            ],
            "senderWorkspaceMemberId": [
                631
            ],
            "status": [
                4
            ],
            "threadId": [
                631
            ],
            "turnId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "AgentMessagePart": {
            "createdAt": [
                246
            ],
            "errorMessage": [
                4
            ],
            "fileFilename": [
                4
            ],
            "fileId": [
                631
            ],
            "fileMediaType": [
                4
            ],
            "fileUrl": [
                4
            ],
            "id": [
                631
            ],
            "messageId": [
                631
            ],
            "orderIndex": [
                2
            ],
            "providerExecuted": [
                1
            ],
            "providerMetadata": [
                391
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
                391
            ],
            "toolName": [
                4
            ],
            "toolOutput": [
                391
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
                631
            ],
            "emoji": [
                4
            ],
            "hasAssistantReacted": [
                1
            ],
            "workspaceMemberIds": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "AgentRecentRun": {
            "createdAt": [
                246
            ],
            "id": [
                631
            ],
            "status": [
                31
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
                246
            ],
            "creatorName": [
                4
            ],
            "creatorSource": [
                4
            ],
            "credits": [
                10
            ],
            "endedAt": [
                246
            ],
            "errorMessage": [
                4
            ],
            "id": [
                631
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
                246
            ],
            "status": [
                31
            ],
            "threadId": [
                631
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
                631
            ],
            "averageDurationInMs": [
                10
            ],
            "credits": [
                10
            ],
            "dailyRunCounts": [
                22
            ],
            "runCount": [
                2
            ],
            "tokenCount": [
                10
            ],
            "__typename": [
                4
            ]
        },
        "AgentRunSummary": {
            "agentId": [
                631
            ],
            "recentRuns": [
                27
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
                631
            ],
            "aggregateOperation": [
                33
            ],
            "configurationType": [
                776
            ],
            "description": [
                4
            ],
            "displayDataLabel": [
                1
            ],
            "filter": [
                391
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "label": [
                4
            ],
            "numberFormat": [
                172
            ],
            "prefix": [
                4
            ],
            "ratioAggregateConfig": [
                515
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
                126
            ],
            "kind": [
                4
            ],
            "limitValue": [
                126
            ],
            "periodEnd": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "AiChatUserCreditsUsage": {
            "consumedValue": [
                126
            ],
            "limitValue": [
                126
            ],
            "periodEnd": [
                246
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
                44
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
                10
            ],
            "__typename": [
                4
            ]
        },
        "ApiKey": {
            "createdAt": [
                246
            ],
            "expiresAt": [
                246
            ],
            "id": [
                631
            ],
            "name": [
                4
            ],
            "revokedAt": [
                246
            ],
            "role": [
                537
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "ApiKeyForRole": {
            "expiresAt": [
                246
            ],
            "id": [
                631
            ],
            "name": [
                4
            ],
            "revokedAt": [
                246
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
                20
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
                192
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
                54
            ],
            "value": [
                391
            ],
            "__typename": [
                4
            ]
        },
        "AppKeyValueScope": {},
        "AppMessageAttachmentInput": {
            "fileId": [
                631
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
                55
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
                58
            ],
            "receivedAt": [
                246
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
                631
            ],
            "role": [
                434
            ],
            "workspaceMemberId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "Application": {
            "agents": [
                8
            ],
            "applicationRegistration": [
                102
            ],
            "applicationRegistrationId": [
                631
            ],
            "applicationVariables": [
                105
            ],
            "autoUpgrade": [
                1
            ],
            "availablePackages": [
                391
            ],
            "canBeUninstalled": [
                1
            ],
            "commandMenuItems": [
                185
            ],
            "content": [
                71
            ],
            "createdAt": [
                246
            ],
            "defaultLogicFunctionRole": [
                537
            ],
            "defaultRoleId": [
                4
            ],
            "description": [
                4
            ],
            "frontComponents": [
                327
            ],
            "functionsBaseUrl": [
                4
            ],
            "grantRoleId": [
                631
            ],
            "grantedIframeMediaPermissions": [
                349
            ],
            "healthCheckLogicFunctionId": [
                631
            ],
            "id": [
                631
            ],
            "isUninstallBlockedByOtherWorkspaceInstallations": [
                1
            ],
            "logicFunctions": [
                404
            ],
            "logoFileId": [
                631
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "objects": [
                456
            ],
            "packageJsonChecksum": [
                4
            ],
            "packageJsonFileId": [
                631
            ],
            "pendingPermissions": [
                96
            ],
            "primaryPublicDomainId": [
                631
            ],
            "requestedIframeMediaPermissions": [
                349
            ],
            "requestedRoleId": [
                631
            ],
            "runHealthCheckOnUserPreferences": [
                1
            ],
            "settingsCustomTabFrontComponentId": [
                631
            ],
            "settingsMenuItems": [
                583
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationAuthorization": {
            "applicationId": [
                631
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
                246
            ],
            "id": [
                631
            ],
            "lastAuthorizedAt": [
                246
            ],
            "lastUsedAt": [
                246
            ],
            "marketplaceAppUniversalIdentifier": [
                4
            ],
            "scopes": [
                4
            ],
            "userId": [
                631
            ],
            "workspaceId": [
                631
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
                63
            ],
            "currency": [
                62
            ],
            "label": [
                4
            ],
            "per": [
                65
            ],
            "type": [
                64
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationConnectedAccountDTO": {
            "applicationId": [
                631
            ],
            "archivedAt": [
                246
            ],
            "authFailedAt": [
                246
            ],
            "authFailedReason": [
                4
            ],
            "connectionParameters": [
                511
            ],
            "connectionProviderId": [
                631
            ],
            "createdAt": [
                246
            ],
            "handle": [
                4
            ],
            "handleAliases": [
                4
            ],
            "id": [
                631
            ],
            "isOwnedByCurrentUser": [
                1
            ],
            "lastCredentialsRefreshedAt": [
                246
            ],
            "lastSignedInAt": [
                246
            ],
            "name": [
                4
            ],
            "provider": [
                4
            ],
            "scope": [
                192
            ],
            "scopes": [
                4
            ],
            "updatedAt": [
                246
            ],
            "userWorkspaceId": [
                631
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
                631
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
                631
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "oauth": [
                70
            ],
            "scope": [
                197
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
                72
            ],
            "commandMenuItems": [
                72
            ],
            "connectionProviders": [
                72
            ],
            "fields": [
                72
            ],
            "frontComponents": [
                72
            ],
            "indexes": [
                72
            ],
            "logicFunctions": [
                72
            ],
            "mcpServers": [
                72
            ],
            "navigationMenuItems": [
                72
            ],
            "objects": [
                72
            ],
            "pageLayoutTabs": [
                72
            ],
            "pageLayouts": [
                72
            ],
            "permissionFlags": [
                72
            ],
            "publicAssets": [
                72
            ],
            "roles": [
                72
            ],
            "skills": [
                72
            ],
            "translations": [
                72
            ],
            "viewFields": [
                72
            ],
            "views": [
                72
            ],
            "workflows": [
                72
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
                10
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
                74
            ],
            "coverage": [
                75
            ],
            "files": [
                77
            ],
            "manifest": [
                391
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
                100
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
                76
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
                320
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
                631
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
                320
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
                320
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
                246
            ],
            "fileFolder": [
                320
            ],
            "fileId": [
                631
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
                10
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
                246
            ],
            "periodStart": [
                246
            ],
            "rateLimitEventCount": [
                2
            ],
            "runCount": [
                2
            ],
            "subscriptions": [
                93
            ],
            "versions": [
                94
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationMonitoringActivityBucket": {
            "bucketStart": [
                246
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
                246
            ],
            "creditsUsed": [
                10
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
                10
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
                246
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
                246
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
                65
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
                92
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
                631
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
                97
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
                95
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationPreferences": {
            "applicationId": [
                631
            ],
            "connectionProviders": [
                69
            ],
            "settingsMenuItems": [
                583
            ],
            "variables": [
                739
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistration": {
            "createdAt": [
                246
            ],
            "galleryImagesUrls": [
                4
            ],
            "id": [
                631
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
                631
            ],
            "sourcePackage": [
                4
            ],
            "sourceType": [
                100
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                246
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
                243
            ],
            "mostInstalledVersion": [
                4
            ],
            "suspendedInstalls": [
                2
            ],
            "totalCreditsUsed": [
                10
            ],
            "versionDistribution": [
                749
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistrationSummary": {
            "id": [
                631
            ],
            "latestAvailableVersion": [
                4
            ],
            "logoUrl": [
                4
            ],
            "sourceType": [
                100
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistrationVariable": {
            "createdAt": [
                246
            ],
            "description": [
                4
            ],
            "id": [
                631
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
                391
            ],
            "type": [
                4
            ],
            "updatedAt": [
                246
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
                111
            ],
            "applicationRefreshToken": [
                111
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
                631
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
                391
            ],
            "scope": [
                106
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
                246
            ],
            "domain": [
                4
            ],
            "id": [
                631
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
                631
            ],
            "workspaceMemberIds": [
                631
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
                558
            ],
            "__typename": [
                4
            ]
        },
        "AuthToken": {
            "expiresAt": [
                246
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
                111
            ],
            "refreshToken": [
                111
            ],
            "__typename": [
                4
            ]
        },
        "AuthTokens": {
            "tokens": [
                112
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
                631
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
                557
            ],
            "workspaceUrls": [
                801
            ],
            "__typename": [
                4
            ]
        },
        "AvailableWorkspaces": {
            "availableWorkspacesForSignIn": [
                116
            ],
            "availableWorkspacesForSignUp": [
                116
            ],
            "__typename": [
                4
            ]
        },
        "AvailableWorkspacesAndAccessTokens": {
            "availableWorkspaces": [
                117
            ],
            "tokens": [
                112
            ],
            "__typename": [
                4
            ]
        },
        "AxisNameDisplay": {},
        "BarChartConfiguration": {
            "aggregateFieldMetadataId": [
                631
            ],
            "aggregateOperation": [
                33
            ],
            "axisNameDisplay": [
                119
            ],
            "color": [
                4
            ],
            "configurationType": [
                776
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
                391
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "groupMode": [
                123
            ],
            "isCumulative": [
                1
            ],
            "layout": [
                124
            ],
            "numberFormat": [
                172
            ],
            "omitNullValues": [
                1
            ],
            "primaryAxisDateGranularity": [
                470
            ],
            "primaryAxisGroupByFieldMetadataId": [
                631
            ],
            "primaryAxisGroupBySubFieldName": [
                4
            ],
            "primaryAxisManualSortOrder": [
                4
            ],
            "primaryAxisOrderBy": [
                345
            ],
            "rangeMax": [
                10
            ],
            "rangeMin": [
                10
            ],
            "secondaryAxisGroupByDateGranularity": [
                470
            ],
            "secondaryAxisGroupByFieldMetadataId": [
                631
            ],
            "secondaryAxisGroupBySubFieldName": [
                4
            ],
            "secondaryAxisManualSortOrder": [
                4
            ],
            "secondaryAxisOrderBy": [
                345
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
                391
            ],
            "formattedToRawLookup": [
                391
            ],
            "groupMode": [
                123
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
                124
            ],
            "series": [
                125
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
                391
            ],
            "objectMetadataId": [
                631
            ],
            "pageFilterValues": [
                476
            ],
            "widgetId": [
                631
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
                151
            ],
            "__typename": [
                4
            ]
        },
        "BillingApplicationConnectedAccountOwner": {
            "billingSubscriptionItemId": [
                631
            ],
            "connectedAccountCount": [
                2
            ],
            "userWorkspaceId": [
                631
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
                130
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
                631
            ],
            "stripeCustomerEmail": [
                4
            ],
            "userCreditsFallback": [
                740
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
                146
            ],
            "currentBillingSubscription": [
                146
            ],
            "hasPaymentMethod": [
                1
            ],
            "status": [
                601
            ],
            "__typename": [
                4
            ]
        },
        "BillingEntitlement": {
            "key": [
                134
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
                143
            ],
            "name": [
                4
            ],
            "prices": [
                140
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
                135
            ],
            "downgradePlanKeys": [
                139
            ],
            "isCheckoutDefault": [
                1
            ],
            "isSellable": [
                1
            ],
            "planKey": [
                139
            ],
            "resourceCreditProducts": [
                135
            ],
            "upgradePlanKeys": [
                139
            ],
            "__typename": [
                4
            ]
        },
        "BillingPlanKey": {},
        "BillingPriceLicensed": {
            "creditAmount": [
                10
            ],
            "isSellable": [
                1
            ],
            "recurringInterval": [
                600
            ],
            "stripePriceId": [
                4
            ],
            "unitAmount": [
                10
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
                143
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
                139
            ],
            "productKey": [
                142
            ],
            "__typename": [
                4
            ]
        },
        "BillingResourceCreditUsage": {
            "periodEnd": [
                246
            ],
            "periodStart": [
                246
            ],
            "productKey": [
                142
            ],
            "unitPriceCents": [
                10
            ],
            "userCreditsUsed": [
                10
            ],
            "workspaceCreditsExtraGranted": [
                10
            ],
            "workspaceCreditsGranted": [
                10
            ],
            "workspaceCreditsGrantedForSeats": [
                10
            ],
            "workspaceCreditsSeats": [
                2
            ],
            "workspaceCreditsTotalGranted": [
                10
            ],
            "workspaceCreditsUsed": [
                10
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
                148
            ],
            "cancelAt": [
                246
            ],
            "cancelAtPeriodEnd": [
                1
            ],
            "collectionMethod": [
                147
            ],
            "currency": [
                4
            ],
            "currentPeriodEnd": [
                246
            ],
            "hasUserCredits": [
                1
            ],
            "id": [
                631
            ],
            "interval": [
                600
            ],
            "metadata": [
                391
            ],
            "phases": [
                149
            ],
            "status": [
                601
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
                65
            ],
            "billingProduct": [
                141
            ],
            "creditAmount": [
                10
            ],
            "hasReachedCurrentPeriodCap": [
                1
            ],
            "id": [
                631
            ],
            "quantity": [
                10
            ],
            "stripePriceId": [
                4
            ],
            "unitAmount": [
                10
            ],
            "__typename": [
                4
            ]
        },
        "BillingSubscriptionSchedulePhase": {
            "end_date": [
                10
            ],
            "items": [
                150
            ],
            "start_date": [
                10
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
                10
            ],
            "__typename": [
                4
            ]
        },
        "BillingTrialPeriod": {
            "duration": [
                10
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
                146
            ],
            "currentBillingSubscription": [
                146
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
                191
            ],
            "connectedAccountId": [
                631
            ],
            "contactAutoCreationPolicy": [
                155
            ],
            "createdAt": [
                246
            ],
            "excludePrivateEvents": [
                1
            ],
            "handle": [
                4
            ],
            "id": [
                631
            ],
            "isContactAutoCreationEnabled": [
                1
            ],
            "isSyncEnabled": [
                1
            ],
            "syncStage": [
                156
            ],
            "syncStageStartedAt": [
                246
            ],
            "syncStatus": [
                157
            ],
            "syncedAt": [
                246
            ],
            "throttleFailureCount": [
                10
            ],
            "updatedAt": [
                246
            ],
            "visibility": [
                158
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
                776
            ],
            "__typename": [
                4
            ]
        },
        "CalendarEventRecurrenceFrequency": {},
        "CalendarEventRecurrenceInput": {
            "daysOfWeek": [
                162
            ],
            "endDate": [
                4
            ],
            "endOccurrenceCount": [
                2
            ],
            "frequency": [
                160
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
                776
            ],
            "__typename": [
                4
            ]
        },
        "CallRecordingTranscriptConfiguration": {
            "configurationType": [
                776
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
                169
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
                776
            ],
            "__typename": [
                4
            ]
        },
        "ChatStreamCatchupChunks": {
            "chunks": [
                391
            ],
            "error": [
                175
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
                776
            ],
            "__typename": [
                4
            ]
        },
        "CheckUserExist": {
            "availableWorkspacesCount": [
                10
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
                10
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
                10
            ],
            "maxScoreLevels": [
                10
            ],
            "medianLatencyMs": [
                10
            ],
            "modelId": [
                4
            ],
            "outputCostPerMillionTokens": [
                10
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
                10
            ],
            "costPerTask": [
                10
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
                10
            ],
            "intelligenceIndex": [
                10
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
                10
            ],
            "modelFamily": [
                450
            ],
            "modelFamilyLabel": [
                4
            ],
            "modelId": [
                4
            ],
            "nativeCapabilities": [
                452
            ],
            "outputCostPerMillionTokens": [
                10
            ],
            "outputTokensPerSecond": [
                10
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
                41
            ],
            "__typename": [
                4
            ]
        },
        "ClientConfig": {
            "aiEvaluationModels": [
                179
            ],
            "aiModelTiers": [
                181
            ],
            "aiModels": [
                180
            ],
            "allowRequestsToTwentyIcons": [
                1
            ],
            "analyticsEnabled": [
                1
            ],
            "api": [
                48
            ],
            "appVersion": [
                4
            ],
            "authProviders": [
                110
            ],
            "billing": [
                127
            ],
            "calendarBookingPageId": [
                4
            ],
            "canManageFeatureFlags": [
                1
            ],
            "captcha": [
                168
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
                183
            ],
            "publicFeatureFlags": [
                509
            ],
            "publicFunctionDomain": [
                4
            ],
            "sentry": [
                578
            ],
            "serverUrl": [
                4
            ],
            "signInPrefilled": [
                1
            ],
            "support": [
                602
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
                246
            ],
            "link": [
                4
            ],
            "startAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "CollectionHash": {
            "collectionName": [
                45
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
                631
            ],
            "availabilityCoreObjectName": [
                4
            ],
            "availabilityNativePageKey": [
                4
            ],
            "availabilityObjectMetadataId": [
                631
            ],
            "availabilityType": [
                186
            ],
            "conditionalAvailability": [
                391
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalPinned": [
                391
            ],
            "conditionalPinnedExpression": [
                4
            ],
            "coreWorkflowVersionId": [
                631
            ],
            "createdAt": [
                246
            ],
            "engineComponentKey": [
                282
            ],
            "frontComponent": [
                327
            ],
            "frontComponentId": [
                631
            ],
            "hotKeys": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                631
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
                631
            ],
            "pageLayoutId": [
                631
            ],
            "payload": [
                187
            ],
            "position": [
                10
            ],
            "shortLabel": [
                4
            ],
            "universalIdentifier": [
                631
            ],
            "updatedAt": [
                246
            ],
            "workflowVersionId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "CommandMenuItemAvailabilityType": {},
        "CommandMenuItemPayload": {
            "on_ObjectMetadataCommandMenuItemPayload": [
                462
            ],
            "on_PathCommandMenuItemPayload": [
                494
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
                79
            ],
            "files": [
                318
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
                631
            ],
            "providerName": [
                4
            ],
            "reconnectingConnectedAccountId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "ConnectedAccountPublicDTO": {
            "applicationId": [
                631
            ],
            "archivedAt": [
                246
            ],
            "authFailedAt": [
                246
            ],
            "authFailedReason": [
                4
            ],
            "connectionParameters": [
                511
            ],
            "connectionProviderId": [
                631
            ],
            "createdAt": [
                246
            ],
            "handle": [
                4
            ],
            "handleAliases": [
                4
            ],
            "id": [
                631
            ],
            "lastCredentialsRefreshedAt": [
                246
            ],
            "lastSignedInAt": [
                246
            ],
            "name": [
                4
            ],
            "provider": [
                4
            ],
            "scope": [
                192
            ],
            "scopes": [
                4
            ],
            "updatedAt": [
                246
            ],
            "userWorkspaceId": [
                631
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
                352
            ],
            "handle": [
                4
            ],
            "id": [
                631
            ],
            "provider": [
                4
            ],
            "userWorkspaceId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "ConnectionCheckResult": {
            "connectedAccountId": [
                631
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
                273
            ],
            "host": [
                4
            ],
            "password": [
                4
            ],
            "port": [
                10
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
                631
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
                391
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
                391
            ],
            "roleId": [
                631
            ],
            "triggers": [
                391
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "CreateAppMessageChannelInput": {
            "connectedAccountId": [
                631
            ],
            "displayName": [
                4
            ],
            "handle": [
                4
            ],
            "messagingProviderUniversalIdentifier": [
                631
            ],
            "participantHandleFieldUniversalIdentifier": [
                631
            ],
            "visibility": [
                430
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
                99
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
                161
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
                631
            ],
            "availabilityType": [
                186
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalPinnedExpression": [
                4
            ],
            "coreWorkflowVersionId": [
                631
            ],
            "engineComponentKey": [
                282
            ],
            "frontComponentId": [
                631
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
                631
            ],
            "pageLayoutId": [
                631
            ],
            "payload": [
                391
            ],
            "position": [
                10
            ],
            "shortLabel": [
                4
            ],
            "workflowVersionId": [
                631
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
                424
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
                391
            ],
            "description": [
                4
            ],
            "formula": [
                391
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
                391
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                631
            ],
            "options": [
                391
            ],
            "relationCreationPayload": [
                391
            ],
            "settings": [
                391
            ],
            "type": [
                313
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
                631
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
        "CreateInboxChannelInput": {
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "CreateIndexFieldInput": {
            "fieldMetadataId": [
                631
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
                215
            ],
            "indexType": [
                384
            ],
            "objectMetadataId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "CreateLogicFunctionFromSourceInput": {
            "cronTriggerSettings": [
                391
            ],
            "databaseEventTriggerSettings": [
                391
            ],
            "description": [
                4
            ],
            "httpRouteTriggerSettings": [
                391
            ],
            "id": [
                631
            ],
            "name": [
                4
            ],
            "serverRouteTriggerSettings": [
                391
            ],
            "source": [
                391
            ],
            "timeoutSeconds": [
                10
            ],
            "toolTriggerSettings": [
                391
            ],
            "universalIdentifier": [
                631
            ],
            "workflowActionTriggerSettings": [
                391
            ],
            "__typename": [
                4
            ]
        },
        "CreateMcpServerInput": {
            "connectionProviderId": [
                631
            ],
            "id": [
                631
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
                197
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "CreateNavigationMenuItemInput": {
            "agentChatChannelId": [
                631
            ],
            "agentId": [
                631
            ],
            "builtInSectionKey": [
                4
            ],
            "color": [
                4
            ],
            "conditionalAvailability": [
                391
            ],
            "folderId": [
                631
            ],
            "icon": [
                4
            ],
            "id": [
                631
            ],
            "inboxChannelId": [
                631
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
                631
            ],
            "parentId": [
                631
            ],
            "position": [
                10
            ],
            "targetObjectMetadataId": [
                631
            ],
            "targetRecordId": [
                631
            ],
            "type": [
                454
            ],
            "userWorkspaceId": [
                631
            ],
            "viewId": [
                631
            ],
            "visibleItemLimit": [
                2
            ],
            "workflowId": [
                631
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
                391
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
                212
            ],
            "__typename": [
                4
            ]
        },
        "CreateOneIndexInput": {
            "index": [
                216
            ],
            "__typename": [
                4
            ]
        },
        "CreateOneObjectInput": {
            "object": [
                221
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
                631
            ],
            "type": [
                486
            ],
            "__typename": [
                4
            ]
        },
        "CreatePageLayoutTabInput": {
            "conditionalAvailability": [
                391
            ],
            "layoutMode": [
                485
            ],
            "pageLayoutId": [
                631
            ],
            "position": [
                10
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
                391
            ],
            "configuration": [
                391
            ],
            "objectMetadataId": [
                631
            ],
            "pageLayoutTabId": [
                631
            ],
            "position": [
                391
            ],
            "title": [
                4
            ],
            "type": [
                777
            ],
            "__typename": [
                4
            ]
        },
        "CreateRecordExportInput": {
            "fieldMetadataIds": [
                631
            ],
            "filter": [
                391
            ],
            "objectMetadataId": [
                631
            ],
            "orderBy": [
                391
            ],
            "__typename": [
                4
            ]
        },
        "CreateRelatedRecordPathInput": {
            "firstFieldMetadataId": [
                631
            ],
            "isInherent": [
                1
            ],
            "objectMetadataId": [
                631
            ],
            "secondFieldMetadataId": [
                631
            ],
            "thirdFieldMetadataId": [
                631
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
                631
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
                635
            ],
            "__typename": [
                4
            ]
        },
        "CreateUsageLimitInput": {
            "burstValue": [
                126
            ],
            "limitKind": [
                4
            ],
            "limitValue": [
                126
            ],
            "operationType": [
                727
            ],
            "periodCount": [
                2
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                734
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                736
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
                631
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFieldGroupInput": {
            "id": [
                631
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
                10
            ],
            "viewId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFieldInput": {
            "aggregateOperation": [
                33
            ],
            "conditionalAvailability": [
                391
            ],
            "fieldMetadataId": [
                631
            ],
            "id": [
                631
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
                10
            ],
            "relationScope": [
                760
            ],
            "relationTargetFieldMetadataId": [
                631
            ],
            "size": [
                10
            ],
            "viewFieldGroupId": [
                631
            ],
            "viewId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFilterGroupInput": {
            "id": [
                631
            ],
            "logicalOperator": [
                765
            ],
            "parentViewFilterGroupId": [
                631
            ],
            "positionInViewFilterGroup": [
                10
            ],
            "viewId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFilterInput": {
            "fieldMetadataId": [
                631
            ],
            "id": [
                631
            ],
            "operand": [
                766
            ],
            "positionInViewFilterGroup": [
                10
            ],
            "relationTargetFieldMetadataId": [
                631
            ],
            "subFieldName": [
                4
            ],
            "value": [
                391
            ],
            "viewFilterGroupId": [
                631
            ],
            "viewId": [
                631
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
                631
            ],
            "isVisible": [
                1
            ],
            "position": [
                10
            ],
            "viewId": [
                631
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
                631
            ],
            "calendarFieldMetadataId": [
                631
            ],
            "calendarLayout": [
                751
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                631
            ],
            "isCompact": [
                1
            ],
            "isPrivate": [
                1
            ],
            "kanbanAggregateOperation": [
                33
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                631
            ],
            "kanbanColumnWidth": [
                2
            ],
            "key": [
                768
            ],
            "listPinnedFieldMetadataId": [
                631
            ],
            "mainGroupByFieldMetadataId": [
                631
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                631
            ],
            "openRecordIn": [
                769
            ],
            "position": [
                10
            ],
            "presetFilter": [
                770
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                773
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewSortInput": {
            "direction": [
                772
            ],
            "fieldMetadataId": [
                631
            ],
            "id": [
                631
            ],
            "relationTargetFieldMetadataId": [
                631
            ],
            "subFieldName": [
                4
            ],
            "viewId": [
                631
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
                631
            ],
            "operations": [
                4
            ],
            "roleId": [
                631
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
                10
            ],
            "icon": [
                4
            ],
            "label": [
                4
            ],
            "operation": [
                727
            ],
            "resource": [
                734
            ],
            "__typename": [
                4
            ]
        },
        "CursorPaging": {
            "after": [
                195
            ],
            "before": [
                195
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneFieldInput": {
            "id": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneIndexInput": {
            "id": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneObjectInput": {
            "id": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "DeleteSso": {
            "identityProviderId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "DeleteSsoInput": {
            "identityProviderId": [
                631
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewFieldInput": {
            "id": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewFilterInput": {
            "id": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewGroupInput": {
            "id": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewSortInput": {
            "id": [
                631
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
                631
            ],
            "name": [
                330
            ],
            "userEmail": [
                4
            ],
            "userWorkspaceId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFieldGroupInput": {
            "id": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFieldInput": {
            "id": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFilterInput": {
            "id": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewGroupInput": {
            "id": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewSortInput": {
            "id": [
                631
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
                631
            ],
            "isCustomDomainEnabled": [
                1
            ],
            "records": [
                266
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
                631
            ],
            "pageLayoutId": [
                631
            ],
            "position": [
                10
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
                631
            ],
            "memberCount": [
                10
            ],
            "name": [
                4
            ],
            "position": [
                10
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
                631
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                559
            ],
            "type": [
                347
            ],
            "__typename": [
                4
            ]
        },
        "EditSsoInput": {
            "id": [
                631
            ],
            "status": [
                559
            ],
            "__typename": [
                4
            ]
        },
        "EmailAccountConnectionParameters": {
            "CALDAV": [
                196
            ],
            "IMAP": [
                196
            ],
            "SMTP": [
                196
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
                776
            ],
            "__typename": [
                4
            ]
        },
        "EmailingDomain": {
            "createdAt": [
                246
            ],
            "domain": [
                4
            ],
            "id": [
                631
            ],
            "status": [
                277
            ],
            "tenantStatus": [
                278
            ],
            "unsubscribeHostnameStatus": [
                633
            ],
            "updatedAt": [
                246
            ],
            "verificationRecords": [
                746
            ],
            "verifiedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "EmailingDomainStatus": {},
        "EmailingDomainTenantStatus": {},
        "EmailsConfiguration": {
            "configurationType": [
                776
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
                391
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
                391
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
                391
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
                284
            ],
            "limiter": [
                287
            ],
            "logicFunctionUniversalIdentifier": [
                4
            ],
            "payloads": [
                391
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
                10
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
                289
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
                10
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
                246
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
                246
            ],
            "currentPeriodEnd": [
                246
            ],
            "expiresAt": [
                246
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
                246
            ],
            "start": [
                246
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
                294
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
                292
            ],
            "eventType": [
                4
            ],
            "fieldFilters": [
                293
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
                295
            ],
            "first": [
                2
            ],
            "table": [
                300
            ],
            "__typename": [
                4
            ]
        },
        "EventLogQueryResult": {
            "pageInfo": [
                296
            ],
            "records": [
                299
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
                391
            ],
            "recordId": [
                4
            ],
            "timestamp": [
                246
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
                631
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                631
            ],
            "label": [
                4
            ],
            "name": [
                4
            ],
            "schema": [
                391
            ],
            "universalIdentifier": [
                631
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
                439
            ],
            "objectRecordEventsWithQueryIds": [
                469
            ],
            "queueJobEvents": [
                394
            ],
            "__typename": [
                4
            ]
        },
        "ExecuteOneLogicFunctionInput": {
            "id": [
                631
            ],
            "payload": [
                391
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
                391
            ],
            "__typename": [
                4
            ]
        },
        "FeatureFlag": {
            "key": [
                306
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
                631
            ],
            "createdAt": [
                246
            ],
            "defaultValue": [
                391
            ],
            "description": [
                4
            ],
            "disabledFieldPermissionActions": [
                4
            ],
            "formula": [
                391
            ],
            "icon": [
                4
            ],
            "id": [
                631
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
                631
            ],
            "morphRelations": [
                530
            ],
            "name": [
                4
            ],
            "object": [
                456
            ],
            "objectMetadataId": [
                631
            ],
            "options": [
                391
            ],
            "relation": [
                530
            ],
            "settings": [
                391
            ],
            "type": [
                313
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "FieldConfiguration": {
            "configurationType": [
                776
            ],
            "fieldDisplayMode": [
                310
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
                311
            ],
            "pageInfo": [
                477
            ],
            "__typename": [
                4
            ]
        },
        "FieldDisplayMode": {},
        "FieldEdge": {
            "cursor": [
                195
            ],
            "node": [
                307
            ],
            "__typename": [
                4
            ]
        },
        "FieldFilter": {
            "and": [
                312
            ],
            "id": [
                632
            ],
            "isActive": [
                153
            ],
            "isSystem": [
                153
            ],
            "isUIEditable": [
                153
            ],
            "isUIReadOnly": [
                153
            ],
            "objectMetadataId": [
                632
            ],
            "or": [
                312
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
                631
            ],
            "id": [
                631
            ],
            "objectMetadataId": [
                631
            ],
            "roleId": [
                631
            ],
            "rowLevelPermissionPredicateGroupId": [
                631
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
                631
            ],
            "objectMetadataId": [
                631
            ],
            "rowLevelPermissionPredicateGroupId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "FieldRichTextConfiguration": {
            "configurationType": [
                776
            ],
            "__typename": [
                4
            ]
        },
        "FieldsConfiguration": {
            "configurationType": [
                776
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
                246
            ],
            "id": [
                631
            ],
            "path": [
                4
            ],
            "size": [
                10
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
                631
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
                246
            ],
            "fileId": [
                631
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
                246
            ],
            "id": [
                631
            ],
            "path": [
                4
            ],
            "size": [
                10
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
                776
            ],
            "__typename": [
                4
            ]
        },
        "FindAvailableSSOIDP": {
            "id": [
                631
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                559
            ],
            "type": [
                347
            ],
            "workspace": [
                798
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
                437
            ],
            "searchTerm": [
                4
            ],
            "unsubscribeTopicId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "FormFieldConfiguration": {
            "configurationType": [
                776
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
                349
            ],
            "applicationId": [
                631
            ],
            "applicationName": [
                4
            ],
            "applicationTokenPair": [
                104
            ],
            "applicationVariables": [
                391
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
                246
            ],
            "description": [
                4
            ],
            "frontComponentSharedDependenciesChecksum": [
                4
            ],
            "id": [
                631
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
                631
            ],
            "updatedAt": [
                246
            ],
            "usesSdkClient": [
                1
            ],
            "widgetAvailability": [
                329
            ],
            "__typename": [
                4
            ]
        },
        "FrontComponentConfiguration": {
            "configurationType": [
                776
            ],
            "frontComponentId": [
                631
            ],
            "headerCommandMenuItemUniversalIdentifiers": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "FrontComponentWidgetAvailability": {
            "objectMetadataId": [
                631
            ],
            "pageLayoutType": [
                486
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
                552
            ],
            "instructions": [
                4
            ],
            "modelId": [
                4
            ],
            "responseFormat": [
                391
            ],
            "runId": [
                631
            ],
            "scope": [
                391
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
                391
            ],
            "runId": [
                631
            ],
            "success": [
                1
            ],
            "text": [
                4
            ],
            "usage": [
                42
            ],
            "__typename": [
                4
            ]
        },
        "GetApiKeyInput": {
            "id": [
                631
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
                631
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
                631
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
                337
            ],
            "isHidden": [
                1
            ],
            "selectedStepActionKey": [
                337
            ],
            "snoozedUntil": [
                4
            ],
            "steps": [
                338
            ],
            "__typename": [
                4
            ]
        },
        "GettingStartedStepActionKey": {},
        "GettingStartedStepDefinition": {
            "actionKey": [
                337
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
                339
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
                342
            ],
            "stepActionKey": [
                337
            ],
            "trigger": [
                343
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
                778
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
                631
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
                10
            ],
            "columnSpan": [
                10
            ],
            "row": [
                10
            ],
            "rowSpan": [
                10
            ],
            "__typename": [
                4
            ]
        },
        "IdentityProviderType": {},
        "IframeConfiguration": {
            "configurationType": [
                776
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
                353
            ],
            "IMAP": [
                353
            ],
            "SMTP": [
                353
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
                273
            ],
            "host": [
                4
            ],
            "port": [
                10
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
                111
            ],
            "workspace": [
                802
            ],
            "__typename": [
                4
            ]
        },
        "InboxAction": {},
        "InboxAttention": {
            "channels": [
                362
            ],
            "directMessages": [
                372
            ],
            "total": [
                357
            ],
            "triage": [
                357
            ],
            "triageCounts": [
                379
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
                358
            ],
            "__typename": [
                4
            ]
        },
        "InboxAttentionLevel": {},
        "InboxAttentionPreferences": {
            "member": [
                375
            ],
            "__typename": [
                4
            ]
        },
        "InboxChannel": {
            "applicationId": [
                631
            ],
            "color": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                631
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
                10
            ],
            "roleIds": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "InboxChannelAssignmentFilter": {},
        "InboxChannelAttention": {
            "channelId": [
                631
            ],
            "count": [
                2
            ],
            "level": [
                358
            ],
            "__typename": [
                4
            ]
        },
        "InboxChannelConversationFilter": {},
        "InboxChannelConversationIds": {
            "endCursor": [
                4
            ],
            "hasNextPage": [
                1
            ],
            "threadIds": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "InboxChannelConversationStatus": {},
        "InboxChannelRole": {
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
                631
            ],
            "label": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "InboxChannelSummary": {
            "assignedCount": [
                2
            ],
            "assignedToMeCount": [
                2
            ],
            "channelId": [
                631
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
        "InboxConversation": {
            "contextWindowTokens": [
                2
            ],
            "conversationSize": [
                2
            ],
            "createdAt": [
                246
            ],
            "deletedAt": [
                246
            ],
            "id": [
                20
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
                10
            ],
            "totalInputTokens": [
                2
            ],
            "totalOutputCredits": [
                10
            ],
            "totalOutputTokens": [
                2
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "InboxConversationMessage": {
            "agentId": [
                631
            ],
            "createdAt": [
                246
            ],
            "id": [
                631
            ],
            "isBuiltInAssistant": [
                1
            ],
            "parts": [
                370
            ],
            "processedAt": [
                246
            ],
            "reactions": [
                374
            ],
            "role": [
                4
            ],
            "senderApplicationId": [
                631
            ],
            "senderWorkspaceMemberId": [
                631
            ],
            "status": [
                4
            ],
            "threadId": [
                631
            ],
            "turnId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "InboxConversationMessagePart": {
            "createdAt": [
                246
            ],
            "errorMessage": [
                4
            ],
            "fileFilename": [
                4
            ],
            "fileId": [
                631
            ],
            "fileMediaType": [
                4
            ],
            "fileUrl": [
                4
            ],
            "id": [
                631
            ],
            "messageId": [
                631
            ],
            "orderIndex": [
                2
            ],
            "providerExecuted": [
                1
            ],
            "providerMetadata": [
                391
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
                391
            ],
            "toolName": [
                4
            ],
            "toolOutput": [
                391
            ],
            "type": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "InboxConversationParticipant": {
            "archivedAt": [
                246
            ],
            "id": [
                631
            ],
            "isSubscribed": [
                1
            ],
            "lastMentionedAt": [
                246
            ],
            "lastReadAt": [
                246
            ],
            "mentionsResolvedAt": [
                246
            ],
            "snoozedUntil": [
                246
            ],
            "threadId": [
                631
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "InboxDirectMessageAttention": {
            "level": [
                358
            ],
            "threadId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "InboxEvent": {
            "event": [
                391
            ],
            "threadId": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "InboxMessageReactionSummary": {
            "agentIds": [
                631
            ],
            "emoji": [
                4
            ],
            "hasAssistantReacted": [
                1
            ],
            "workspaceMemberIds": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "InboxPreference": {
            "badge": [
                358
            ],
            "key": [
                377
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
                358
            ],
            "key": [
                377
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
                631
            ],
            "threadId": [
                631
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
                631
            ],
            "createdAt": [
                246
            ],
            "id": [
                631
            ],
            "indexFieldMetadataList": [
                382
            ],
            "indexType": [
                384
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
                246
            ],
            "__typename": [
                4
            ]
        },
        "IndexEdge": {
            "cursor": [
                195
            ],
            "node": [
                380
            ],
            "__typename": [
                4
            ]
        },
        "IndexField": {
            "createdAt": [
                246
            ],
            "fieldMetadataId": [
                631
            ],
            "id": [
                631
            ],
            "order": [
                10
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "IndexFilter": {
            "and": [
                383
            ],
            "id": [
                632
            ],
            "isCustom": [
                153
            ],
            "or": [
                383
            ],
            "__typename": [
                4
            ]
        },
        "IndexType": {},
        "IngestAppMessagesInput": {
            "messageChannelId": [
                631
            ],
            "messages": [
                57
            ],
            "__typename": [
                4
            ]
        },
        "IngestAppMessagesOutput": {
            "messages": [
                387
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
                631
            ],
            "messageThreadId": [
                631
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
                10
            ],
            "failedReason": [
                4
            ],
            "finishedAt": [
                10
            ],
            "jobId": [
                4
            ],
            "progress": [
                2
            ],
            "scheduledAt": [
                10
            ],
            "startedAt": [
                10
            ],
            "state": [
                393
            ],
            "__typename": [
                4
            ]
        },
        "LineChartConfiguration": {
            "aggregateFieldMetadataId": [
                631
            ],
            "aggregateOperation": [
                33
            ],
            "axisNameDisplay": [
                119
            ],
            "color": [
                4
            ],
            "configurationType": [
                776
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
                391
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
                172
            ],
            "omitNullValues": [
                1
            ],
            "primaryAxisDateGranularity": [
                470
            ],
            "primaryAxisGroupByFieldMetadataId": [
                631
            ],
            "primaryAxisGroupBySubFieldName": [
                4
            ],
            "primaryAxisManualSortOrder": [
                4
            ],
            "primaryAxisOrderBy": [
                345
            ],
            "rangeMax": [
                10
            ],
            "rangeMin": [
                10
            ],
            "secondaryAxisGroupByDateGranularity": [
                470
            ],
            "secondaryAxisGroupByFieldMetadataId": [
                631
            ],
            "secondaryAxisGroupBySubFieldName": [
                4
            ],
            "secondaryAxisManualSortOrder": [
                4
            ],
            "secondaryAxisOrderBy": [
                345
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
                391
            ],
            "hasTooManyGroups": [
                1
            ],
            "series": [
                399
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
                391
            ],
            "objectMetadataId": [
                631
            ],
            "pageFilterValues": [
                476
            ],
            "widgetId": [
                631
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
                10
            ],
            "__typename": [
                4
            ]
        },
        "LineChartSeries": {
            "data": [
                398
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
                192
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "ListAppMessageFoldersInput": {
            "messageChannelId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "Location": {
            "lat": [
                10
            ],
            "lng": [
                10
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunction": {
            "applicationId": [
                631
            ],
            "canRunOnDemand": [
                1
            ],
            "createdAt": [
                246
            ],
            "cronTriggerSettings": [
                391
            ],
            "databaseEventTriggerSettings": [
                391
            ],
            "description": [
                4
            ],
            "executionMode": [
                405
            ],
            "handlerName": [
                4
            ],
            "httpRouteTriggerSettings": [
                391
            ],
            "id": [
                631
            ],
            "name": [
                4
            ],
            "runtime": [
                4
            ],
            "serverRouteTriggerSettings": [
                391
            ],
            "sourceHandlerPath": [
                4
            ],
            "timeoutSeconds": [
                10
            ],
            "toolTriggerSettings": [
                391
            ],
            "universalIdentifier": [
                631
            ],
            "updatedAt": [
                246
            ],
            "workflowActionTriggerSettings": [
                391
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionExecutionMode": {},
        "LogicFunctionExecutionResult": {
            "data": [
                391
            ],
            "duration": [
                10
            ],
            "error": [
                391
            ],
            "logs": [
                4
            ],
            "status": [
                407
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionExecutionStatus": {},
        "LogicFunctionIdInput": {
            "id": [
                20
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionLogsInput": {
            "applicationId": [
                631
            ],
            "applicationUniversalIdentifier": [
                631
            ],
            "id": [
                631
            ],
            "name": [
                4
            ],
            "universalIdentifier": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "LoginToken": {
            "loginToken": [
                111
            ],
            "__typename": [
                4
            ]
        },
        "MarkAppChannelThreadAsReadInput": {
            "messageChannelId": [
                631
            ],
            "messageThreadId": [
                631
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
                61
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
                71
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
                391
            ],
            "name": [
                4
            ],
            "objects": [
                415
            ],
            "pricingDescription": [
                4
            ],
            "requestedCapabilities": [
                4
            ],
            "requestedIframeMediaPermissions": [
                349
            ],
            "roles": [
                416
            ],
            "screenshots": [
                4
            ],
            "sourcePackage": [
                4
            ],
            "sourceType": [
                100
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
                417
            ],
            "icon": [
                4
            ],
            "label": [
                4
            ],
            "objectPermissions": [
                418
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
                631
            ],
            "connectionProviderId": [
                631
            ],
            "createdAt": [
                246
            ],
            "id": [
                631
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
                197
            ],
            "tools": [
                420
            ],
            "toolsSyncError": [
                4
            ],
            "toolsSyncedAt": [
                246
            ],
            "updatedAt": [
                246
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
                391
            ],
            "description": [
                4
            ],
            "inputSchema": [
                391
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
                776
            ],
            "__typename": [
                4
            ]
        },
        "MessageCampaignDetailsConfiguration": {
            "configurationType": [
                776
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
                191
            ],
            "connectedAccountId": [
                631
            ],
            "contactAutoCreationPolicy": [
                425
            ],
            "createdAt": [
                246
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
                631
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
                432
            ],
            "messagingProviderUniversalIdentifier": [
                631
            ],
            "participantHandleFieldUniversalIdentifier": [
                631
            ],
            "pendingGroupEmailsAction": [
                426
            ],
            "syncStage": [
                427
            ],
            "syncStageStartedAt": [
                246
            ],
            "syncStatus": [
                428
            ],
            "syncedAt": [
                246
            ],
            "throttleFailureCount": [
                10
            ],
            "throttleRetryAfter": [
                246
            ],
            "type": [
                429
            ],
            "updatedAt": [
                246
            ],
            "visibility": [
                430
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
                246
            ],
            "externalId": [
                4
            ],
            "id": [
                631
            ],
            "isSentFolder": [
                1
            ],
            "isSynced": [
                1
            ],
            "messageChannelId": [
                631
            ],
            "name": [
                4
            ],
            "parentFolderId": [
                4
            ],
            "pendingSyncAction": [
                433
            ],
            "updatedAt": [
                246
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
                246
            ],
            "emailAddress": [
                4
            ],
            "id": [
                631
            ],
            "reason": [
                437
            ],
            "source": [
                438
            ],
            "unsubscribeTopicId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "MessageSuppressionList": {
            "records": [
                435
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
                468
            ],
            "recordId": [
                4
            ],
            "type": [
                440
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
                246
            ],
            "id": [
                631
            ],
            "sharedWithRoleId": [
                631
            ],
            "sharedWithUserWorkspaceId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "MetadataSharingDTO": {
            "shares": [
                441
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
                631
            ],
            "property": [
                4
            ],
            "provenance": [
                445
            ],
            "recordId": [
                631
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
                631
            ],
            "locale": [
                4
            ],
            "objectMetadataId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "MinimalMetadata": {
            "collectionHashes": [
                184
            ],
            "objectMetadataItems": [
                448
            ],
            "views": [
                449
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
                631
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
                631
            ],
            "isActive": [
                1
            ],
            "isPrivate": [
                1
            ],
            "key": [
                768
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                631
            ],
            "position": [
                10
            ],
            "type": [
                773
            ],
            "universalIdentifier": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "ModelFamily": {},
        "Mutation": {
            "activateSkill": [
                592,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "activateWorkspace": [
                782,
                {
                    "data": [
                        3,
                        "ActivateWorkspaceInput!"
                    ]
                }
            ],
            "addAgentChatMessageReaction": [
                26,
                {
                    "emoji": [
                        4,
                        "String!"
                    ],
                    "messageId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "addAgentChatThreadParticipants": [
                631,
                {
                    "input": [
                        5,
                        "AddAgentChatThreadParticipantsInput!"
                    ]
                }
            ],
            "addInboxConversationParticipants": [
                631,
                {
                    "input": [
                        6,
                        "AddInboxConversationParticipantsInput!"
                    ]
                }
            ],
            "addInboxMessageReaction": [
                374,
                {
                    "emoji": [
                        4,
                        "String!"
                    ],
                    "messageId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "addQueryToEventStream": [
                1,
                {
                    "input": [
                        7,
                        "AddQuerySubscriptionInput!"
                    ]
                }
            ],
            "approveApplicationIframeMediaPermissions": [
                59,
                {
                    "applicationId": [
                        631,
                        "UUID!"
                    ],
                    "approvedIframeMediaPermissions": [
                        350,
                        "[IframeMediaPermissionInput!]!"
                    ]
                }
            ],
            "approveApplicationPendingPermissions": [
                59,
                {
                    "applicationId": [
                        631,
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
                        108,
                        "ArchiveInboxThreadInput!"
                    ]
                }
            ],
            "assignAgentChatThread": [
                1,
                {
                    "assigneeWorkspaceMemberId": [
                        631
                    ],
                    "threadId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "assignInboxConversation": [
                1,
                {
                    "assigneeWorkspaceMemberId": [
                        631
                    ],
                    "threadId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToAgent": [
                1,
                {
                    "agentId": [
                        631,
                        "UUID!"
                    ],
                    "roleId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToApiKey": [
                1,
                {
                    "apiKeyId": [
                        631,
                        "UUID!"
                    ],
                    "roleId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "attachRecordToInboxThread": [
                1,
                {
                    "input": [
                        378,
                        "InboxThreadRecordInput!"
                    ]
                }
            ],
            "authorizeApp": [
                114,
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
                167,
                {
                    "input": [
                        166,
                        "CancelMessageCampaignInput!"
                    ]
                }
            ],
            "cancelSwitchBillingInterval": [
                152
            ],
            "cancelSwitchBillingPlan": [
                152
            ],
            "cancelSwitchResourceCreditPrice": [
                152
            ],
            "checkCustomDomainValidRecords": [
                267
            ],
            "checkPublicDomainValidRecords": [
                267,
                {
                    "domain": [
                        4,
                        "String!"
                    ]
                }
            ],
            "checkoutSession": [
                145,
                {
                    "plan": [
                        139,
                        "BillingPlanKey!"
                    ],
                    "recurringInterval": [
                        600,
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
                99,
                {
                    "applicationRegistrationId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeAppTarballUpload": [
                99,
                {
                    "fileId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "completeApplicationFileUploads": [
                189,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "fileIds": [
                        631,
                        "[UUID!]!"
                    ]
                }
            ],
            "completeFileUpload": [
                322,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeNewWorkspaceLogoUpload": [
                322,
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
                322,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeWorkspaceMemberProfilePictureUpload": [
                322,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "connectApplicationWithApiKey": [
                631,
                {
                    "input": [
                        190,
                        "ConnectApplicationWithApiKeyInput!"
                    ]
                }
            ],
            "createAgentChatChannel": [
                9,
                {
                    "input": [
                        198,
                        "CreateAgentChatChannelInput!"
                    ]
                }
            ],
            "createApiKey": [
                49,
                {
                    "input": [
                        200,
                        "CreateApiKeyInput!"
                    ]
                }
            ],
            "createAppMessageChannel": [
                424,
                {
                    "input": [
                        201,
                        "CreateAppMessageChannelInput!"
                    ]
                }
            ],
            "createApplicationFileUploads": [
                202,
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
                203,
                {
                    "input": [
                        204,
                        "CreateApplicationRegistrationInput!"
                    ]
                }
            ],
            "createApprovedAccessDomain": [
                107,
                {
                    "input": [
                        205,
                        "CreateApprovedAccessDomainInput!"
                    ]
                }
            ],
            "createBillingPaymentMethodSetupIntent": [
                137
            ],
            "createCalendarEvent": [
                207,
                {
                    "input": [
                        206,
                        "CreateCalendarEventInput!"
                    ]
                }
            ],
            "createChatThread": [
                19,
                {
                    "channelId": [
                        631
                    ]
                }
            ],
            "createCommandMenuItem": [
                185,
                {
                    "input": [
                        208,
                        "CreateCommandMenuItemInput!"
                    ]
                }
            ],
            "createDevelopmentApplication": [
                265,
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
                210,
                {
                    "input": [
                        209,
                        "CreateEmailGroupChannelInput!"
                    ]
                }
            ],
            "createEmailingDomain": [
                276,
                {
                    "input": [
                        211,
                        "CreateEmailingDomainInput!"
                    ]
                }
            ],
            "createFileUpload": [
                321,
                {
                    "fieldMetadataId": [
                        4
                    ],
                    "fieldMetadataUniversalIdentifier": [
                        4
                    ],
                    "fileFolder": [
                        320,
                        "FileFolder!"
                    ],
                    "filename": [
                        4,
                        "String!"
                    ],
                    "size": [
                        10,
                        "Float!"
                    ]
                }
            ],
            "createFrontComponent": [
                327,
                {
                    "input": [
                        213,
                        "CreateFrontComponentInput!"
                    ]
                }
            ],
            "createInboxChannel": [
                360,
                {
                    "input": [
                        214,
                        "CreateInboxChannelInput!"
                    ]
                }
            ],
            "createInboxConversation": [
                368,
                {
                    "channelId": [
                        631
                    ]
                }
            ],
            "createManyNavigationMenuItems": [
                453,
                {
                    "inputs": [
                        220,
                        "[CreateNavigationMenuItemInput!]!"
                    ]
                }
            ],
            "createManyViewFieldGroups": [
                754,
                {
                    "inputs": [
                        235,
                        "[CreateViewFieldGroupInput!]!"
                    ]
                }
            ],
            "createManyViewFields": [
                753,
                {
                    "inputs": [
                        236,
                        "[CreateViewFieldInput!]!"
                    ]
                }
            ],
            "createManyViewGroups": [
                767,
                {
                    "inputs": [
                        239,
                        "[CreateViewGroupInput!]!"
                    ]
                }
            ],
            "createMcpServer": [
                419,
                {
                    "input": [
                        218,
                        "CreateMcpServerInput!"
                    ]
                }
            ],
            "createMessageSuppression": [
                435,
                {
                    "input": [
                        219,
                        "CreateMessageSuppressionInput!"
                    ]
                }
            ],
            "createNavigationMenuItem": [
                453,
                {
                    "input": [
                        220,
                        "CreateNavigationMenuItemInput!"
                    ]
                }
            ],
            "createNewWorkspaceLogoUpload": [
                321,
                {
                    "filename": [
                        4,
                        "String!"
                    ],
                    "size": [
                        10,
                        "Float!"
                    ],
                    "workspaceId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "createOIDCIdentityProvider": [
                587,
                {
                    "input": [
                        585,
                        "SetupOIDCSsoInput!"
                    ]
                }
            ],
            "createObjectEvent": [
                46,
                {
                    "event": [
                        4,
                        "String!"
                    ],
                    "objectMetadataId": [
                        631,
                        "UUID!"
                    ],
                    "properties": [
                        391
                    ],
                    "recordId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "createOneAgent": [
                8,
                {
                    "input": [
                        199,
                        "CreateAgentInput!"
                    ]
                }
            ],
            "createOneField": [
                307,
                {
                    "input": [
                        222,
                        "CreateOneFieldMetadataInput!"
                    ]
                }
            ],
            "createOneIndex": [
                380,
                {
                    "input": [
                        223,
                        "CreateOneIndexInput!"
                    ]
                }
            ],
            "createOneLogicFunction": [
                404,
                {
                    "input": [
                        217,
                        "CreateLogicFunctionFromSourceInput!"
                    ]
                }
            ],
            "createOneObject": [
                456,
                {
                    "input": [
                        224,
                        "CreateOneObjectInput!"
                    ]
                }
            ],
            "createOneRole": [
                537,
                {
                    "createRoleInput": [
                        230,
                        "CreateRoleInput!"
                    ]
                }
            ],
            "createPageLayout": [
                478,
                {
                    "input": [
                        225,
                        "CreatePageLayoutInput!"
                    ]
                }
            ],
            "createPageLayoutTab": [
                484,
                {
                    "input": [
                        226,
                        "CreatePageLayoutTabInput!"
                    ]
                }
            ],
            "createPageLayoutWidget": [
                487,
                {
                    "input": [
                        227,
                        "CreatePageLayoutWidgetInput!"
                    ]
                }
            ],
            "createPublicDomain": [
                508,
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
                529,
                {
                    "input": [
                        229,
                        "CreateRelatedRecordPathInput!"
                    ]
                }
            ],
            "createSAMLIdentityProvider": [
                587,
                {
                    "input": [
                        586,
                        "SetupSAMLSsoInput!"
                    ]
                }
            ],
            "createSkill": [
                592,
                {
                    "input": [
                        231,
                        "CreateSkillInput!"
                    ]
                }
            ],
            "createSubscriptionPaymentIntent": [
                137,
                {
                    "idempotencyKey": [
                        4,
                        "String!"
                    ],
                    "plan": [
                        139,
                        "BillingPlanKey!"
                    ],
                    "recurringInterval": [
                        600,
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
                634,
                {
                    "input": [
                        232,
                        "CreateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "createUsageLimit": [
                725,
                {
                    "input": [
                        233,
                        "CreateUsageLimitInput!"
                    ]
                }
            ],
            "createValidationRule": [
                745,
                {
                    "input": [
                        234,
                        "CreateValidationRuleInput!"
                    ]
                }
            ],
            "createView": [
                750,
                {
                    "input": [
                        240,
                        "CreateViewInput!"
                    ]
                }
            ],
            "createViewField": [
                753,
                {
                    "input": [
                        236,
                        "CreateViewFieldInput!"
                    ]
                }
            ],
            "createViewFieldGroup": [
                754,
                {
                    "input": [
                        235,
                        "CreateViewFieldGroupInput!"
                    ]
                }
            ],
            "createViewFilter": [
                763,
                {
                    "input": [
                        238,
                        "CreateViewFilterInput!"
                    ]
                }
            ],
            "createViewFilterGroup": [
                764,
                {
                    "input": [
                        237,
                        "CreateViewFilterGroupInput!"
                    ]
                }
            ],
            "createViewGroup": [
                767,
                {
                    "input": [
                        239,
                        "CreateViewGroupInput!"
                    ]
                }
            ],
            "createViewSort": [
                771,
                {
                    "input": [
                        241,
                        "CreateViewSortInput!"
                    ]
                }
            ],
            "createWebhook": [
                774,
                {
                    "input": [
                        242,
                        "CreateWebhookInput!"
                    ]
                }
            ],
            "deactivateSkill": [
                592,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "deleteAgentChatChannel": [
                1,
                {
                    "channelId": [
                        631,
                        "UUID!"
                    ],
                    "destinationChannelId": [
                        631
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
                        54
                    ]
                }
            ],
            "deleteAppMessageChannel": [
                424,
                {
                    "id": [
                        631,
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
                        247,
                        "DeleteApprovedAccessDomainInput!"
                    ]
                }
            ],
            "deleteCommandMenuItem": [
                185,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "deleteConnectedAccount": [
                191,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "deleteCurrentWorkspace": [
                782
            ],
            "deleteEmailGroupChannel": [
                424,
                {
                    "id": [
                        631,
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
                327,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "deleteInboxChannel": [
                1,
                {
                    "channelId": [
                        631,
                        "UUID!"
                    ],
                    "destinationChannelId": [
                        631
                    ]
                }
            ],
            "deleteManyNavigationMenuItems": [
                453,
                {
                    "ids": [
                        631,
                        "[UUID!]!"
                    ]
                }
            ],
            "deleteMcpServer": [
                419,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "deleteMessageSuppression": [
                1,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "deleteNavigationMenuItem": [
                453,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "deleteOneAgent": [
                8,
                {
                    "input": [
                        23,
                        "AgentIdInput!"
                    ]
                }
            ],
            "deleteOneField": [
                307,
                {
                    "input": [
                        248,
                        "DeleteOneFieldInput!"
                    ]
                }
            ],
            "deleteOneIndex": [
                380,
                {
                    "input": [
                        249,
                        "DeleteOneIndexInput!"
                    ]
                }
            ],
            "deleteOneLogicFunction": [
                404,
                {
                    "input": [
                        408,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "deleteOneObject": [
                456,
                {
                    "input": [
                        250,
                        "DeleteOneObjectInput!"
                    ]
                }
            ],
            "deleteOneRole": [
                4,
                {
                    "roleId": [
                        631,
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
                        631,
                        "UUID!"
                    ]
                }
            ],
            "deleteRelatedRecordPath": [
                529,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "deleteSSOIdentityProvider": [
                251,
                {
                    "input": [
                        252,
                        "DeleteSsoInput!"
                    ]
                }
            ],
            "deleteSkill": [
                592,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "deleteTwoFactorAuthenticationMethod": [
                253,
                {
                    "twoFactorAuthenticationMethodId": [
                        631,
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
                        631,
                        "UUID!"
                    ]
                }
            ],
            "deleteUser": [
                738
            ],
            "deleteUserFromWorkspace": [
                742,
                {
                    "workspaceMemberIdToDelete": [
                        4,
                        "String!"
                    ]
                }
            ],
            "deleteValidationRule": [
                745,
                {
                    "id": [
                        631,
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
                753,
                {
                    "input": [
                        255,
                        "DeleteViewFieldInput!"
                    ]
                }
            ],
            "deleteViewFieldGroup": [
                754,
                {
                    "input": [
                        254,
                        "DeleteViewFieldGroupInput!"
                    ]
                }
            ],
            "deleteViewFilter": [
                763,
                {
                    "input": [
                        256,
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
                767,
                {
                    "input": [
                        257,
                        "DeleteViewGroupInput!"
                    ]
                }
            ],
            "deleteViewSort": [
                1,
                {
                    "input": [
                        258,
                        "DeleteViewSortInput!"
                    ]
                }
            ],
            "deleteWebhook": [
                774,
                {
                    "id": [
                        631,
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
                753,
                {
                    "input": [
                        261,
                        "DestroyViewFieldInput!"
                    ]
                }
            ],
            "destroyViewFieldGroup": [
                754,
                {
                    "input": [
                        260,
                        "DestroyViewFieldGroupInput!"
                    ]
                }
            ],
            "destroyViewFilter": [
                763,
                {
                    "input": [
                        262,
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
                767,
                {
                    "input": [
                        263,
                        "DestroyViewGroupInput!"
                    ]
                }
            ],
            "destroyViewSort": [
                1,
                {
                    "input": [
                        264,
                        "DestroyViewSortInput!"
                    ]
                }
            ],
            "detachRecordFromInboxThread": [
                1,
                {
                    "input": [
                        378,
                        "InboxThreadRecordInput!"
                    ]
                }
            ],
            "disconnectConnectedAccount": [
                191,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "duplicateDashboard": [
                268,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "duplicateMessageList": [
                269,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "editSSOIdentityProvider": [
                270,
                {
                    "input": [
                        271,
                        "EditSsoInput!"
                    ]
                }
            ],
            "emailPasswordResetLink": [
                274,
                {
                    "captchaToken": [
                        4
                    ],
                    "email": [
                        4,
                        "String!"
                    ],
                    "workspaceId": [
                        631
                    ]
                }
            ],
            "emitAppEvent": [
                281,
                {
                    "input": [
                        280,
                        "EmitAppEventInput!"
                    ]
                }
            ],
            "endSubscriptionTrialPeriod": [
                132
            ],
            "enqueueJob": [
                285,
                {
                    "input": [
                        283,
                        "EnqueueJobInput!"
                    ]
                }
            ],
            "enqueueJobs": [
                288,
                {
                    "input": [
                        286,
                        "EnqueueJobsInput!"
                    ]
                }
            ],
            "enrichWorkspaceCompany": [
                786
            ],
            "executeOneLogicFunction": [
                406,
                {
                    "input": [
                        303,
                        "ExecuteOneLogicFunctionInput!"
                    ]
                }
            ],
            "generate": [
                332,
                {
                    "input": [
                        331,
                        "GenerateInput!"
                    ]
                }
            ],
            "generateApiKeyToken": [
                51,
                {
                    "apiKeyId": [
                        631,
                        "UUID!"
                    ],
                    "expiresAt": [
                        4,
                        "String!"
                    ]
                }
            ],
            "generateFrontComponentApplicationTokenPair": [
                104,
                {
                    "applicationId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "generatePlaygroundToken": [
                111
            ],
            "generateTransientToken": [
                612
            ],
            "generateTwoFactorAuthenticationBackupCodes": [
                626,
                {
                    "otp": [
                        4
                    ]
                }
            ],
            "generateTwoFactorAuthenticationRecoveryCode": [
                628,
                {
                    "otp": [
                        4
                    ],
                    "userId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "getAuthTokensFromLoginToken": [
                113,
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
                113,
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
                113,
                {
                    "ssoExchangeToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getAuthTokensFromTwoFactorAuthenticationRecoveryCode": [
                629,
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
                334,
                {
                    "input": [
                        335,
                        "GetAuthorizationUrlForSSOInput!"
                    ]
                }
            ],
            "getLoginTokenFromCredentials": [
                411,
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
                473
            ],
            "grantApplicationCapabilities": [
                66,
                {
                    "input": [
                        344,
                        "GrantApplicationCapabilitiesInput!"
                    ]
                }
            ],
            "impersonate": [
                354,
                {
                    "userId": [
                        631,
                        "UUID!"
                    ],
                    "workspaceId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "ingestAppMessages": [
                386,
                {
                    "input": [
                        385,
                        "IngestAppMessagesInput!"
                    ]
                }
            ],
            "initiateOTPProvisioning": [
                388,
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
                388
            ],
            "installApplication": [
                59,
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
                        631,
                        "UUID!"
                    ]
                }
            ],
            "markAppChannelThreadAsRead": [
                1,
                {
                    "input": [
                        412,
                        "MarkAppChannelThreadAsReadInput!"
                    ]
                }
            ],
            "moveAgentChatThreadToChannel": [
                1,
                {
                    "channelId": [
                        631
                    ],
                    "threadId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "moveInboxConversationToChannel": [
                1,
                {
                    "channelId": [
                        631
                    ],
                    "threadId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "openDirectMessage": [
                631,
                {
                    "workspaceMemberId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "prepareGettingStartedWorkflow": [
                340,
                {
                    "stepActionKey": [
                        337,
                        "GettingStartedStepActionKey!"
                    ]
                }
            ],
            "purchaseCreditOneTimeTopUp": [
                129,
                {
                    "creditAmount": [
                        2,
                        "Int!"
                    ],
                    "idempotencyKey": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "refreshEnterpriseValidityToken": [
                1
            ],
            "releaseEnterpriseServerBinding": [
                290
            ],
            "removeAgentChatMessageReaction": [
                26,
                {
                    "emoji": [
                        4,
                        "String!"
                    ],
                    "messageId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "removeInboxMessageReaction": [
                374,
                {
                    "emoji": [
                        4,
                        "String!"
                    ],
                    "messageId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "removeMetadataShare": [
                442,
                {
                    "metadata": [
                        588,
                        "ShareableMetadataInput!"
                    ],
                    "sharedWithRoleId": [
                        631
                    ],
                    "sharedWithUserWorkspaceId": [
                        631
                    ]
                }
            ],
            "removeQueryFromEventStream": [
                1,
                {
                    "input": [
                        532,
                        "RemoveQueryFromEventStreamInput!"
                    ]
                }
            ],
            "removeRecordShare": [
                524,
                {
                    "principal": [
                        521,
                        "RecordSharePrincipalInput!"
                    ],
                    "target": [
                        528,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "removeRoleFromAgent": [
                1,
                {
                    "agentId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "renewApplicationToken": [
                104,
                {
                    "applicationRefreshToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "renewToken": [
                113,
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
                        631,
                        "UUID!"
                    ]
                }
            ],
            "reportAppConnectionAuthFailure": [
                1,
                {
                    "input": [
                        533,
                        "ReportAppConnectionAuthFailureInput!"
                    ]
                }
            ],
            "resendEmailVerificationToken": [
                534,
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
                574,
                {
                    "appTokenId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetAiChatAssistantProfile": [
                35
            ],
            "resetCommandMenuItem": [
                185,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "resetNavigationMenuHomeToDefault": [
                453
            ],
            "resetPageLayoutTabToDefault": [
                484,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetPageLayoutToDefault": [
                478,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetPageLayoutWidgetToDefault": [
                487,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetTimelineActivityType": [
                607,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "retryChatMessage": [
                566,
                {
                    "modelId": [
                        4
                    ],
                    "threadId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "revokeAllOtherUserSessions": [
                2
            ],
            "revokeApiKey": [
                49,
                {
                    "input": [
                        535,
                        "RevokeApiKeyInput!"
                    ]
                }
            ],
            "revokeApplicationAuthorization": [
                1,
                {
                    "applicationAuthorizationId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "revokeTwoFactorAuthenticationRecoveryCode": [
                1,
                {
                    "userId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "revokeUserSession": [
                1,
                {
                    "userSessionId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "revokeWorkspaceApplicationAuthorization": [
                1,
                {
                    "applicationAuthorizationId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "rotateApplicationRegistrationClientSecret": [
                540,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "runAgent": [
                554,
                {
                    "input": [
                        550,
                        "RunAgentInput!"
                    ]
                }
            ],
            "runApplicationHealthCheck": [
                84,
                {
                    "applicationId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "runMyApplicationHealthCheck": [
                84,
                {
                    "applicationId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "runSettingsFormAi": [
                582,
                {
                    "input": [
                        556,
                        "RunSettingsFormAiInput!"
                    ]
                }
            ],
            "saveImapSmtpCaldavAccount": [
                351,
                {
                    "connectionParameters": [
                        272,
                        "EmailAccountConnectionParameters!"
                    ],
                    "handle": [
                        4,
                        "String!"
                    ],
                    "id": [
                        631
                    ]
                }
            ],
            "sendAppChannelMessage": [
                565,
                {
                    "input": [
                        564,
                        "SendAppChannelMessageInput!"
                    ]
                }
            ],
            "sendChatMessage": [
                566,
                {
                    "browsingContext": [
                        391
                    ],
                    "channelId": [
                        631
                    ],
                    "fileAttachments": [
                        319,
                        "[FileAttachmentInput!]"
                    ],
                    "isAssistantMentioned": [
                        1
                    ],
                    "isAssistantParticipant": [
                        1
                    ],
                    "mentionedWorkspaceMemberIds": [
                        631,
                        "[UUID!]"
                    ],
                    "messageId": [
                        631,
                        "UUID!"
                    ],
                    "modelId": [
                        4
                    ],
                    "quotedMessageId": [
                        631
                    ],
                    "recipientWorkspaceMemberIds": [
                        631,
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
                        631,
                        "UUID!"
                    ]
                }
            ],
            "sendEmail": [
                569,
                {
                    "input": [
                        568,
                        "SendEmailInput!"
                    ]
                }
            ],
            "sendInboxMessage": [
                573,
                {
                    "input": [
                        572,
                        "SendInboxMessageInput!"
                    ]
                }
            ],
            "sendInvitations": [
                574,
                {
                    "emails": [
                        4,
                        "[String!]!"
                    ],
                    "roleId": [
                        631
                    ]
                }
            ],
            "sendMessageCampaign": [
                576,
                {
                    "input": [
                        575,
                        "SendMessageCampaignInput!"
                    ]
                }
            ],
            "sendMessageCampaignTest": [
                571,
                {
                    "input": [
                        577,
                        "SendMessageCampaignTestInput!"
                    ]
                }
            ],
            "setAppKeyValue": [
                53,
                {
                    "input": [
                        579,
                        "SetAppKeyValueInput!"
                    ]
                }
            ],
            "setApplicationPrimaryPublicDomain": [
                508,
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
                136,
                {
                    "partnerCode": [
                        4,
                        "String!"
                    ]
                }
            ],
            "setEnterpriseKey": [
                290,
                {
                    "enterpriseKey": [
                        4,
                        "String!"
                    ]
                }
            ],
            "setInboxAttentionPreferences": [
                742,
                {
                    "input": [
                        580,
                        "SetInboxAttentionPreferencesInput!"
                    ]
                }
            ],
            "setMetadataShare": [
                442,
                {
                    "metadata": [
                        588,
                        "ShareableMetadataInput!"
                    ],
                    "sharedWithRoleId": [
                        631
                    ],
                    "sharedWithUserWorkspaceId": [
                        631
                    ]
                }
            ],
            "setRecordPrivate": [
                524,
                {
                    "isPrivate": [
                        1,
                        "Boolean!"
                    ],
                    "target": [
                        528,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "setRecordShare": [
                524,
                {
                    "accessLevel": [
                        520,
                        "RecordShareAccessLevel!"
                    ],
                    "principal": [
                        521,
                        "RecordSharePrincipalInput!"
                    ],
                    "target": [
                        528,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "setResourceCreditSubscriptionPrice": [
                152,
                {
                    "priceId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "signIn": [
                118,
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
                118,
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
                590,
                {
                    "input": [
                        591
                    ]
                }
            ],
            "signUpInWorkspace": [
                590,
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
                        631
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
                474,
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
                        246,
                        "DateTime!"
                    ],
                    "threadId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "startAppChannelConversation": [
                565,
                {
                    "input": [
                        594,
                        "StartAppChannelConversationInput!"
                    ]
                }
            ],
            "startChannelSync": [
                170,
                {
                    "connectedAccountId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "startWorkspaceSetupChat": [
                595,
                {
                    "companyContext": [
                        391
                    ],
                    "personContext": [
                        391
                    ]
                }
            ],
            "stopAgentChatStream": [
                1,
                {
                    "threadId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "stopGenerate": [
                1,
                {
                    "input": [
                        596,
                        "StopGenerateInput!"
                    ]
                }
            ],
            "stopImpersonation": [
                597
            ],
            "stopInboxStream": [
                1,
                {
                    "threadId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "switchBillingPlan": [
                152,
                {
                    "plan": [
                        139
                    ]
                }
            ],
            "switchSubscriptionInterval": [
                152
            ],
            "syncAppMessageFolders": [
                431,
                {
                    "input": [
                        604,
                        "SyncAppMessageFoldersInput!"
                    ]
                }
            ],
            "syncApplication": [
                797,
                {
                    "dryRun": [
                        1
                    ],
                    "inferDeletionFromMissingEntities": [
                        1
                    ],
                    "manifest": [
                        391,
                        "JSON!"
                    ]
                }
            ],
            "syncMarketplaceCatalog": [
                1
            ],
            "syncMcpServerTools": [
                419,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "trackAnalytics": [
                46,
                {
                    "event": [
                        4
                    ],
                    "name": [
                        4
                    ],
                    "properties": [
                        391
                    ],
                    "type": [
                        47,
                        "AnalyticsType!"
                    ]
                }
            ],
            "transferApplicationRegistrationOwnership": [
                99,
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
                614,
                {
                    "input": [
                        613,
                        "TriggerAddPeopleToMessageListJobInput!"
                    ]
                }
            ],
            "triggerInstallApplication": [
                618,
                {
                    "input": [
                        615,
                        "TriggerInstallApplicationInput!"
                    ]
                }
            ],
            "triggerInstallApplicationJob": [
                617,
                {
                    "input": [
                        616,
                        "TriggerInstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUninstallApplication": [
                622,
                {
                    "input": [
                        619,
                        "TriggerUninstallApplicationInput!"
                    ]
                }
            ],
            "triggerUninstallApplicationJob": [
                621,
                {
                    "input": [
                        620,
                        "TriggerUninstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUpgradeApplication": [
                624,
                {
                    "input": [
                        623,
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
                9,
                {
                    "channelId": [
                        631,
                        "UUID!"
                    ],
                    "input": [
                        636,
                        "UpdateAgentChatChannelInput!"
                    ]
                }
            ],
            "updateAgentChatThreadChannelInboxState": [
                1,
                {
                    "action": [
                        18,
                        "AgentChatInboxAction!"
                    ],
                    "snoozedUntil": [
                        246
                    ],
                    "threadIds": [
                        631,
                        "[UUID!]!"
                    ]
                }
            ],
            "updateAgentChatThreadInboxState": [
                21,
                {
                    "action": [
                        18,
                        "AgentChatInboxAction!"
                    ],
                    "snoozedUntil": [
                        246
                    ],
                    "threadIds": [
                        631,
                        "[UUID!]!"
                    ]
                }
            ],
            "updateApiKey": [
                49,
                {
                    "input": [
                        638,
                        "UpdateApiKeyInput!"
                    ]
                }
            ],
            "updateAppMessageChannel": [
                424,
                {
                    "input": [
                        639,
                        "UpdateAppMessageChannelInput!"
                    ]
                }
            ],
            "updateApplication": [
                59,
                {
                    "id": [
                        631,
                        "UUID!"
                    ],
                    "input": [
                        640,
                        "UpdateApplicationInput!"
                    ]
                }
            ],
            "updateApplicationRegistration": [
                99,
                {
                    "input": [
                        641,
                        "UpdateApplicationRegistrationInput!"
                    ]
                }
            ],
            "updateApplicationRegistrationVariable": [
                103,
                {
                    "input": [
                        643,
                        "UpdateApplicationRegistrationVariableInput!"
                    ]
                }
            ],
            "updateCalendarChannel": [
                154,
                {
                    "input": [
                        645,
                        "UpdateCalendarChannelInput!"
                    ]
                }
            ],
            "updateCommandMenuItem": [
                185,
                {
                    "input": [
                        647,
                        "UpdateCommandMenuItemInput!"
                    ]
                }
            ],
            "updateEmailGroupChannel": [
                424,
                {
                    "input": [
                        648,
                        "UpdateEmailGroupChannelInput!"
                    ]
                }
            ],
            "updateFrontComponent": [
                327,
                {
                    "input": [
                        650,
                        "UpdateFrontComponentInput!"
                    ]
                }
            ],
            "updateGettingStarted": [
                336,
                {
                    "input": [
                        652,
                        "UpdateGettingStartedInput!"
                    ]
                }
            ],
            "updateInboxChannel": [
                360,
                {
                    "channelId": [
                        631,
                        "UUID!"
                    ],
                    "input": [
                        653,
                        "UpdateInboxChannelInput!"
                    ]
                }
            ],
            "updateInboxConversationChannelState": [
                1,
                {
                    "action": [
                        355,
                        "InboxAction!"
                    ],
                    "snoozedUntil": [
                        246
                    ],
                    "threadIds": [
                        631,
                        "[UUID!]!"
                    ]
                }
            ],
            "updateInboxConversationState": [
                371,
                {
                    "action": [
                        355,
                        "InboxAction!"
                    ],
                    "snoozedUntil": [
                        246
                    ],
                    "threadIds": [
                        631,
                        "[UUID!]!"
                    ]
                }
            ],
            "updateInboxNotificationSettings": [
                742,
                {
                    "input": [
                        654,
                        "UpdateInboxNotificationSettingsInput!"
                    ]
                }
            ],
            "updateLabPublicFeatureFlag": [
                305,
                {
                    "input": [
                        655,
                        "UpdateLabPublicFeatureFlagInput!"
                    ]
                }
            ],
            "updateManyNavigationMenuItems": [
                453,
                {
                    "inputs": [
                        668,
                        "[UpdateOneNavigationMenuItemInput!]!"
                    ]
                }
            ],
            "updateManyObjects": [
                456,
                {
                    "inputs": [
                        669,
                        "[UpdateOneObjectInput!]!"
                    ]
                }
            ],
            "updateManyViewGroups": [
                767,
                {
                    "inputs": [
                        695,
                        "[UpdateViewGroupInput!]!"
                    ]
                }
            ],
            "updateMcpServer": [
                419,
                {
                    "input": [
                        658,
                        "UpdateMcpServerInput!"
                    ]
                }
            ],
            "updateMessageChannel": [
                424,
                {
                    "input": [
                        660,
                        "UpdateMessageChannelInput!"
                    ]
                }
            ],
            "updateMessageFolder": [
                431,
                {
                    "input": [
                        662,
                        "UpdateMessageFolderInput!"
                    ]
                }
            ],
            "updateMessageFolders": [
                431,
                {
                    "input": [
                        664,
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
                453,
                {
                    "input": [
                        668,
                        "UpdateOneNavigationMenuItemInput!"
                    ]
                }
            ],
            "updateOneAgent": [
                8,
                {
                    "input": [
                        637,
                        "UpdateAgentInput!"
                    ]
                }
            ],
            "updateOneApplicationVariable": [
                1,
                {
                    "applicationId": [
                        631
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
                307,
                {
                    "input": [
                        667,
                        "UpdateOneFieldMetadataInput!"
                    ]
                }
            ],
            "updateOneLogicFunction": [
                1,
                {
                    "input": [
                        656,
                        "UpdateLogicFunctionFromSourceInput!"
                    ]
                }
            ],
            "updateOneObject": [
                456,
                {
                    "input": [
                        669,
                        "UpdateOneObjectInput!"
                    ]
                }
            ],
            "updateOneRole": [
                537,
                {
                    "updateRoleInput": [
                        679,
                        "UpdateRoleInput!"
                    ]
                }
            ],
            "updatePageLayout": [
                478,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        672,
                        "UpdatePageLayoutInput!"
                    ]
                }
            ],
            "updatePageLayoutTab": [
                484,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        673,
                        "UpdatePageLayoutTabInput!"
                    ]
                }
            ],
            "updatePageLayoutWidget": [
                487,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        675,
                        "UpdatePageLayoutWidgetInput!"
                    ]
                }
            ],
            "updatePageLayoutWithTabsAndWidgets": [
                478,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        677,
                        "UpdatePageLayoutWithTabsInput!"
                    ]
                }
            ],
            "updatePasswordViaResetToken": [
                389,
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
                529,
                {
                    "input": [
                        678,
                        "UpdateRelatedRecordPathInput!"
                    ]
                }
            ],
            "updateSkill": [
                592,
                {
                    "input": [
                        681,
                        "UpdateSkillInput!"
                    ]
                }
            ],
            "updateTabPresence": [
                1,
                {
                    "input": [
                        682,
                        "UpdateTabPresenceInput!"
                    ]
                }
            ],
            "updateTimelineActivityType": [
                607,
                {
                    "input": [
                        683,
                        "UpdateTimelineActivityTypeInput!"
                    ]
                }
            ],
            "updateUnsubscribeTopic": [
                634,
                {
                    "input": [
                        684,
                        "UpdateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "updateUsageLimit": [
                725,
                {
                    "input": [
                        685,
                        "UpdateUsageLimitInput!"
                    ]
                }
            ],
            "updateUserCreditsFallback": [
                131,
                {
                    "userCreditsFallback": [
                        740,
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
                745,
                {
                    "input": [
                        686,
                        "UpdateValidationRuleInput!"
                    ]
                }
            ],
            "updateView": [
                750,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        697,
                        "UpdateViewInput!"
                    ]
                }
            ],
            "updateViewField": [
                753,
                {
                    "input": [
                        690,
                        "UpdateViewFieldInput!"
                    ]
                }
            ],
            "updateViewFieldGroup": [
                754,
                {
                    "input": [
                        688,
                        "UpdateViewFieldGroupInput!"
                    ]
                }
            ],
            "updateViewFilter": [
                763,
                {
                    "input": [
                        693,
                        "UpdateViewFilterInput!"
                    ]
                }
            ],
            "updateViewFilterGroup": [
                764,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        692,
                        "UpdateViewFilterGroupInput!"
                    ]
                }
            ],
            "updateViewGroup": [
                767,
                {
                    "input": [
                        695,
                        "UpdateViewGroupInput!"
                    ]
                }
            ],
            "updateViewSort": [
                771,
                {
                    "input": [
                        698,
                        "UpdateViewSortInput!"
                    ]
                }
            ],
            "updateWebhook": [
                774,
                {
                    "input": [
                        700,
                        "UpdateWebhookInput!"
                    ]
                }
            ],
            "updateWorkspace": [
                782,
                {
                    "data": [
                        704,
                        "UpdateWorkspaceInput!"
                    ]
                }
            ],
            "updateWorkspaceAllowedEmbeddingOrigins": [
                782,
                {
                    "data": [
                        702,
                        "UpdateWorkspaceAllowedEmbeddingOriginsInput!"
                    ]
                }
            ],
            "updateWorkspaceIframeMediaPermissions": [
                782,
                {
                    "data": [
                        703,
                        "UpdateWorkspaceIframeMediaPermissionsInput!"
                    ]
                }
            ],
            "updateWorkspaceMemberRole": [
                792,
                {
                    "roleId": [
                        631,
                        "UUID!"
                    ],
                    "workspaceMemberId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "updateWorkspaceMemberSettings": [
                1,
                {
                    "input": [
                        705,
                        "UpdateWorkspaceMemberSettingsInput!"
                    ]
                }
            ],
            "uploadAppTarball": [
                99,
                {
                    "file": [
                        706,
                        "Upload!"
                    ],
                    "universalIdentifier": [
                        4
                    ]
                }
            ],
            "uploadApplicationFile": [
                318,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "file": [
                        706,
                        "Upload!"
                    ],
                    "fileFolder": [
                        320,
                        "FileFolder!"
                    ],
                    "filePath": [
                        4,
                        "String!"
                    ]
                }
            ],
            "uploadFilesFieldFileByUniversalIdentifier": [
                322,
                {
                    "fieldMetadataUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "file": [
                        706,
                        "Upload!"
                    ]
                }
            ],
            "uploadNewWorkspaceLogo": [
                322,
                {
                    "file": [
                        706,
                        "Upload!"
                    ],
                    "workspaceId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "uploadWorkspaceLogo": [
                322,
                {
                    "file": [
                        706,
                        "Upload!"
                    ]
                }
            ],
            "uploadWorkspaceMemberProfilePicture": [
                322,
                {
                    "file": [
                        706,
                        "Upload!"
                    ]
                }
            ],
            "upsertFieldPermissions": [
                314,
                {
                    "upsertFieldPermissionsInput": [
                        707,
                        "UpsertFieldPermissionsInput!"
                    ]
                }
            ],
            "upsertFieldsWidget": [
                750,
                {
                    "input": [
                        710,
                        "UpsertFieldsWidgetInput!"
                    ]
                }
            ],
            "upsertObjectPermissions": [
                464,
                {
                    "upsertObjectPermissionsInput": [
                        711,
                        "UpsertObjectPermissionsInput!"
                    ]
                }
            ],
            "upsertPermissionFlags": [
                538,
                {
                    "upsertPermissionFlagsInput": [
                        712,
                        "UpsertPermissionFlagsInput!"
                    ]
                }
            ],
            "upsertRowLevelPermissionRules": [
                714,
                {
                    "input": [
                        713,
                        "UpsertRowLevelPermissionRulesInput!"
                    ]
                }
            ],
            "upsertViewWidget": [
                750,
                {
                    "input": [
                        715,
                        "UpsertViewWidgetInput!"
                    ]
                }
            ],
            "upsertWebPushSubscription": [
                1,
                {
                    "input": [
                        721,
                        "UpsertWebPushSubscriptionInput!"
                    ]
                }
            ],
            "validateApprovedAccessDomain": [
                107,
                {
                    "input": [
                        743,
                        "ValidateApprovedAccessDomainInput!"
                    ]
                }
            ],
            "verifyEmailAndGetLoginToken": [
                747,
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
                118,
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
                276,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "verifyTwoFactorAuthenticationMethodForAuthenticatedUser": [
                748,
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
                631
            ],
            "agentId": [
                631
            ],
            "applicationId": [
                631
            ],
            "builtInSectionKey": [
                4
            ],
            "color": [
                4
            ],
            "conditionalAvailability": [
                391
            ],
            "createdAt": [
                246
            ],
            "folderId": [
                631
            ],
            "icon": [
                4
            ],
            "id": [
                631
            ],
            "inboxChannelId": [
                631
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
                631
            ],
            "parentId": [
                631
            ],
            "position": [
                10
            ],
            "targetObjectMetadataId": [
                631
            ],
            "targetRecordId": [
                631
            ],
            "targetRecordIdentifier": [
                517
            ],
            "type": [
                454
            ],
            "universalIdentifier": [
                631
            ],
            "updatedAt": [
                246
            ],
            "userWorkspaceId": [
                631
            ],
            "viewId": [
                631
            ],
            "visibleItemLimit": [
                2
            ],
            "workflowId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "NavigationMenuItemType": {},
        "NotesConfiguration": {
            "configurationType": [
                776
            ],
            "__typename": [
                4
            ]
        },
        "Object": {
            "applicationId": [
                631
            ],
            "color": [
                4
            ],
            "createdAt": [
                246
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
                459,
                {
                    "filter": [
                        312,
                        "FieldFilter!"
                    ],
                    "paging": [
                        244,
                        "CursorPaging!"
                    ]
                }
            ],
            "fieldsList": [
                307
            ],
            "icon": [
                4
            ],
            "id": [
                631
            ],
            "imageIdentifierFieldMetadataId": [
                631
            ],
            "indexMetadataList": [
                380
            ],
            "indexMetadatas": [
                461,
                {
                    "filter": [
                        383,
                        "IndexFilter!"
                    ],
                    "paging": [
                        244,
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
                631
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
                463
            ],
            "searchFieldMetadataList": [
                561
            ],
            "shortcut": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "ObjectConnection": {
            "edges": [
                458
            ],
            "pageInfo": [
                477
            ],
            "__typename": [
                4
            ]
        },
        "ObjectEdge": {
            "cursor": [
                195
            ],
            "node": [
                456
            ],
            "__typename": [
                4
            ]
        },
        "ObjectFieldsConnection": {
            "edges": [
                311
            ],
            "pageInfo": [
                477
            ],
            "__typename": [
                4
            ]
        },
        "ObjectFilter": {
            "and": [
                460
            ],
            "id": [
                632
            ],
            "isActive": [
                153
            ],
            "isRemote": [
                153
            ],
            "isSearchable": [
                153
            ],
            "isSystem": [
                153
            ],
            "isUICreatable": [
                153
            ],
            "isUIEditable": [
                153
            ],
            "isUIReadOnly": [
                153
            ],
            "or": [
                460
            ],
            "universalIdentifier": [
                632
            ],
            "__typename": [
                4
            ]
        },
        "ObjectIndexMetadatasConnection": {
            "edges": [
                381
            ],
            "pageInfo": [
                477
            ],
            "__typename": [
                4
            ]
        },
        "ObjectMetadataCommandMenuItemPayload": {
            "objectMetadataItemId": [
                631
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
                631
            ],
            "restrictedFields": [
                391
            ],
            "rowLevelPermissionPredicateGroups": [
                542
            ],
            "rowLevelPermissionPredicates": [
                541
            ],
            "uneditableFields": [
                631
            ],
            "unreadableFields": [
                631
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
                631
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
                245
            ],
            "objectNameSingular": [
                4
            ],
            "properties": [
                468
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
                391
            ],
            "before": [
                391
            ],
            "diff": [
                391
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
                467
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
                631
            ],
            "restrictedFields": [
                391
            ],
            "rowLevelRecordsPermissions": [
                549
            ],
            "uneditableFields": [
                631
            ],
            "unreadableFields": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "OnboardingStatus": {},
        "OnboardingStepNavigation": {
            "onboardingStatus": [
                472
            ],
            "previousOnboardingStatus": [
                472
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
                766
            ],
            "pageLayoutFilterId": [
                631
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
                195
            ],
            "hasNextPage": [
                1
            ],
            "hasPreviousPage": [
                1
            ],
            "startCursor": [
                195
            ],
            "__typename": [
                4
            ]
        },
        "PageLayout": {
            "applicationId": [
                631
            ],
            "createdAt": [
                246
            ],
            "defaultTabToFocusOnMobileAndSidePanelId": [
                631
            ],
            "deletedAt": [
                246
            ],
            "filters": [
                479
            ],
            "id": [
                631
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
                631
            ],
            "tabs": [
                484
            ],
            "type": [
                486
            ],
            "universalIdentifier": [
                631
            ],
            "updatedAt": [
                246
            ],
            "width": [
                493
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutFilter": {
            "bindings": [
                480
            ],
            "defaultValue": [
                481
            ],
            "fieldMetadataId": [
                631
            ],
            "icon": [
                4
            ],
            "id": [
                631
            ],
            "label": [
                4
            ],
            "position": [
                10
            ],
            "targetObjectMetadataId": [
                631
            ],
            "type": [
                483
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutFilterBinding": {
            "fieldMetadataId": [
                631
            ],
            "id": [
                631
            ],
            "pageLayoutWidgetId": [
                631
            ],
            "relationTargetFieldMetadataId": [
                631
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
                766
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
                766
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
                631
            ],
            "conditionalAvailability": [
                391
            ],
            "createdAt": [
                246
            ],
            "deletedAt": [
                246
            ],
            "icon": [
                4
            ],
            "id": [
                631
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
                485
            ],
            "pageLayoutId": [
                631
            ],
            "position": [
                10
            ],
            "title": [
                4
            ],
            "universalIdentifier": [
                631
            ],
            "updatedAt": [
                246
            ],
            "widgets": [
                487
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutTabLayoutMode": {},
        "PageLayoutType": {},
        "PageLayoutWidget": {
            "applicationGrantedIframeMediaPermissions": [
                349
            ],
            "applicationId": [
                631
            ],
            "applicationName": [
                4
            ],
            "conditionalAvailability": [
                391
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalDisplay": [
                391
            ],
            "configuration": [
                775
            ],
            "createdAt": [
                246
            ],
            "deletedAt": [
                246
            ],
            "gridPosition": [
                346
            ],
            "id": [
                631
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
                631
            ],
            "pageLayoutTabId": [
                631
            ],
            "position": [
                490
            ],
            "title": [
                4
            ],
            "type": [
                777
            ],
            "universalIdentifier": [
                631
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutWidgetCanvasPosition": {
            "layoutMode": [
                485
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
                485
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
                488
            ],
            "on_PageLayoutWidgetGridPosition": [
                489
            ],
            "on_PageLayoutWidgetVerticalListPosition": [
                492
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutWidgetVerticalListHeightBehavior": {},
        "PageLayoutWidgetVerticalListPosition": {
            "heightBehavior": [
                491
            ],
            "index": [
                2
            ],
            "layoutMode": [
                485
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
                631
            ],
            "createdAt": [
                246
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                631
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
                631
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "PermissionFlagType": {},
        "PieChartConfiguration": {
            "aggregateFieldMetadataId": [
                631
            ],
            "aggregateOperation": [
                33
            ],
            "color": [
                4
            ],
            "configurationType": [
                776
            ],
            "dateGranularity": [
                470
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
                391
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "groupByFieldMetadataId": [
                631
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
                172
            ],
            "orderBy": [
                345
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
                500
            ],
            "formattedToRawLookup": [
                391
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
                391
            ],
            "objectMetadataId": [
                631
            ],
            "pageFilterValues": [
                476
            ],
            "widgetId": [
                631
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
                10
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
                403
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
                246
            ],
            "__typename": [
                4
            ]
        },
        "PreviewMessageCampaignSendOutputDTO": {
            "audience": [
                165
            ],
            "blockers": [
                423
            ],
            "__typename": [
                4
            ]
        },
        "PublicApplicationRegistration": {
            "id": [
                631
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
                191
            ],
            "connectedAccountId": [
                631
            ],
            "handle": [
                4
            ],
            "id": [
                631
            ],
            "visibility": [
                158
            ],
            "__typename": [
                4
            ]
        },
        "PublicConnectionParametersOutput": {
            "connectionSecurity": [
                273
            ],
            "host": [
                4
            ],
            "port": [
                10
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
                631
            ],
            "createdAt": [
                246
            ],
            "domain": [
                4
            ],
            "id": [
                631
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
                306
            ],
            "metadata": [
                510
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
                507
            ],
            "IMAP": [
                507
            ],
            "SMTP": [
                507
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
                109
            ],
            "authProviders": [
                110
            ],
            "displayName": [
                4
            ],
            "id": [
                631
            ],
            "logo": [
                4
            ],
            "uiScale": [
                4
            ],
            "workspaceUrls": [
                801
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
                631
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
                12
            ],
            "agentChatChannelSummaries": [
                13
            ],
            "agentChatChannelThreadIds": [
                15,
                {
                    "after": [
                        4
                    ],
                    "assignment": [
                        11
                    ],
                    "channelId": [
                        631,
                        "UUID!"
                    ],
                    "filter": [
                        14
                    ],
                    "first": [
                        2
                    ],
                    "status": [
                        16
                    ]
                }
            ],
            "agentChatChannels": [
                9
            ],
            "agentRunInsights": [
                29,
                {
                    "agentId": [
                        631,
                        "UUID!"
                    ],
                    "timeZone": [
                        4,
                        "String!"
                    ]
                }
            ],
            "agentRunSummaries": [
                30
            ],
            "agentRuns": [
                28,
                {
                    "agentId": [
                        631,
                        "UUID!"
                    ],
                    "limit": [
                        2,
                        "Int!"
                    ]
                }
            ],
            "aiChatUsage": [
                37
            ],
            "aiChatUserCreditsUsage": [
                38
            ],
            "apiKey": [
                49,
                {
                    "input": [
                        333,
                        "GetApiKeyInput!"
                    ]
                }
            ],
            "apiKeys": [
                49
            ],
            "appConnection": [
                52,
                {
                    "id": [
                        20,
                        "ID!"
                    ]
                }
            ],
            "appConnections": [
                52,
                {
                    "filter": [
                        400
                    ]
                }
            ],
            "appKeyValue": [
                53,
                {
                    "key": [
                        4,
                        "String!"
                    ],
                    "scope": [
                        54
                    ]
                }
            ],
            "appMessageChannels": [
                424,
                {
                    "filter": [
                        401
                    ]
                }
            ],
            "appMessageFolders": [
                431,
                {
                    "filter": [
                        402
                    ]
                }
            ],
            "applicationConnectedAccounts": [
                67,
                {
                    "applicationId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "applicationConnectionProviders": [
                69,
                {
                    "applicationId": [
                        631,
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
                560,
                {
                    "applicationId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "barChartData": [
                121,
                {
                    "input": [
                        122,
                        "BarChartDataInput!"
                    ]
                }
            ],
            "billingApplicationConnectedAccountOwners": [
                128
            ],
            "billingPartnerCode": [
                136
            ],
            "billingPlans": [
                138
            ],
            "billingPortalSession": [
                145,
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
                506
            ],
            "callRecordingIdForCalendarEvent": [
                631,
                {
                    "calendarEventId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "callRecordingIdForCall": [
                631,
                {
                    "callId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "chatMessages": [
                24,
                {
                    "agentUniversalIdentifier": [
                        631
                    ],
                    "threadId": [
                        631
                    ],
                    "threadKey": [
                        4
                    ]
                }
            ],
            "chatStreamCatchupChunks": [
                174,
                {
                    "agentUniversalIdentifier": [
                        631
                    ],
                    "threadId": [
                        631
                    ],
                    "threadKey": [
                        4
                    ]
                }
            ],
            "chatThread": [
                19,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "checkUserExists": [
                177,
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
                791,
                {
                    "inviteHash": [
                        4,
                        "String!"
                    ]
                }
            ],
            "checkWorkspaceSubdomainAvailability": [
                598,
                {
                    "subdomain": [
                        4,
                        "String!"
                    ]
                }
            ],
            "commandMenuItem": [
                185,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "commandMenuItems": [
                185
            ],
            "compileEmailDocumentHtml": [
                188,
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
                194,
                {
                    "connectionProviderId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "currentUser": [
                738
            ],
            "currentUserApplicationAuthorizations": [
                60
            ],
            "currentUserSessions": [
                741
            ],
            "currentWorkspace": [
                782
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
                291
            ],
            "eventLogs": [
                298,
                {
                    "input": [
                        297,
                        "EventLogQueryInput!"
                    ]
                }
            ],
            "exportApplication": [
                73,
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
                        631,
                        "UUID!"
                    ]
                }
            ],
            "field": [
                307,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "fields": [
                309,
                {
                    "filter": [
                        312,
                        "FieldFilter!"
                    ],
                    "paging": [
                        244,
                        "CursorPaging!"
                    ]
                }
            ],
            "findApplicationFiles": [
                78,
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
                505,
                {
                    "clientId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findApplicationRegistrationByUniversalIdentifier": [
                99,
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
                        246
                    ],
                    "periodStart": [
                        246
                    ]
                }
            ],
            "findApplicationRegistrationStats": [
                101,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "periodEnd": [
                        246
                    ],
                    "periodStart": [
                        246
                    ]
                }
            ],
            "findApplicationRegistrationVariables": [
                103,
                {
                    "applicationRegistrationId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findClaimableApplicationRegistration": [
                178,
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
                394,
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
                8
            ],
            "findManyApplicationRegistrations": [
                99
            ],
            "findManyApplications": [
                59
            ],
            "findManyEventMetadata": [
                301
            ],
            "findManyLogicFunctions": [
                404
            ],
            "findManyMarketplaceApps": [
                413,
                {
                    "universalIdentifiers": [
                        4,
                        "[String!]"
                    ]
                }
            ],
            "findManyPublicDomains": [
                508
            ],
            "findMarketplaceAppDetail": [
                414,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findOneAgent": [
                8,
                {
                    "input": [
                        23,
                        "AgentIdInput!"
                    ]
                }
            ],
            "findOneApplication": [
                59,
                {
                    "id": [
                        631
                    ],
                    "universalIdentifier": [
                        631
                    ]
                }
            ],
            "findOneApplicationRegistration": [
                99,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findOneLogicFunction": [
                404,
                {
                    "input": [
                        408,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "findUninstallApplicationJobStatus": [
                394,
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
                394,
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
                784
            ],
            "findWorkspaceFromInviteHash": [
                789,
                {
                    "inviteHash": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findWorkspaceInvitations": [
                790
            ],
            "frontComponent": [
                327,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "frontComponents": [
                327
            ],
            "getAddressDetails": [
                501,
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
                43
            ],
            "getApiKeyRoles": [
                537
            ],
            "getApprovedAccessDomains": [
                107
            ],
            "getAutoCompleteAddress": [
                115,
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
                391,
                {
                    "input": [
                        408,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "getConnectedImapSmtpCaldavAccount": [
                193,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "getEmailingDomains": [
                276
            ],
            "getInviteSuggestions": [
                390
            ],
            "getJobs": [
                394,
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
                        408,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "getPageLayout": [
                478,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutTab": [
                484,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutTabs": [
                484,
                {
                    "pageLayoutId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutWidget": [
                487,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutWidgets": [
                487,
                {
                    "pageLayoutTabId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayouts": [
                478,
                {
                    "objectMetadataId": [
                        4
                    ],
                    "pageLayoutType": [
                        486
                    ]
                }
            ],
            "getPermissionFlags": [
                495
            ],
            "getPublicWorkspaceDataByDomain": [
                512,
                {
                    "origin": [
                        4
                    ]
                }
            ],
            "getPublicWorkspaceDataById": [
                513,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "getResourceCreditUsage": [
                144
            ],
            "getRole": [
                537,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "getRoles": [
                537
            ],
            "getSSOIdentityProviders": [
                324
            ],
            "getToolIndex": [
                611
            ],
            "getToolInputSchema": [
                391,
                {
                    "toolName": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getUsageAnalytics": [
                722,
                {
                    "input": [
                        723
                    ]
                }
            ],
            "getView": [
                750,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewField": [
                753,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroup": [
                754,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroups": [
                754,
                {
                    "viewId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFields": [
                753,
                {
                    "viewId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilter": [
                763,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroup": [
                764,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroups": [
                764,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewFilters": [
                763,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewGroup": [
                767,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewGroups": [
                767,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewSort": [
                771,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewSorts": [
                771,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViews": [
                750,
                {
                    "objectMetadataId": [
                        4
                    ],
                    "viewTypes": [
                        773,
                        "[ViewType!]"
                    ]
                }
            ],
            "getWorkspaceCreationDefaults": [
                787
            ],
            "gettingStartedProgress": [
                336
            ],
            "gettingStartedWorkflowPreviews": [
                341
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
                356
            ],
            "inboxChannelConversationIds": [
                364,
                {
                    "after": [
                        4
                    ],
                    "assignment": [
                        361
                    ],
                    "channelId": [
                        631,
                        "UUID!"
                    ],
                    "filter": [
                        363
                    ],
                    "first": [
                        2
                    ],
                    "status": [
                        365
                    ]
                }
            ],
            "inboxChannelRoles": [
                366
            ],
            "inboxChannelSummaries": [
                367
            ],
            "inboxChannels": [
                360
            ],
            "inboxConversation": [
                368,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "inboxConversationMessages": [
                369,
                {
                    "agentUniversalIdentifier": [
                        631
                    ],
                    "threadId": [
                        631
                    ],
                    "threadKey": [
                        4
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
                396,
                {
                    "input": [
                        397,
                        "LineChartDataInput!"
                    ]
                }
            ],
            "listPlans": [
                138
            ],
            "mcpServer": [
                419,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "mcpServers": [
                419
            ],
            "messageSuppressions": [
                436,
                {
                    "input": [
                        325,
                        "FindMessageSuppressionsInput!"
                    ]
                }
            ],
            "metadataSharing": [
                442,
                {
                    "metadata": [
                        588,
                        "ShareableMetadataInput!"
                    ]
                }
            ],
            "metadataTranslations": [
                443,
                {
                    "input": [
                        446,
                        "MetadataTranslationsInput!"
                    ]
                }
            ],
            "minimalMetadata": [
                447
            ],
            "mostlyEmptyFieldMetadataIds": [
                631,
                {
                    "objectMetadataId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "myApplicationPreferences": [
                98
            ],
            "myCalendarChannels": [
                154,
                {
                    "connectedAccountId": [
                        631
                    ]
                }
            ],
            "myConnectedAccounts": [
                191
            ],
            "myMessageChannels": [
                424,
                {
                    "connectedAccountId": [
                        631
                    ]
                }
            ],
            "myMessageFolders": [
                431,
                {
                    "messageChannelId": [
                        631
                    ]
                }
            ],
            "myUserApplicationVariables": [
                793
            ],
            "navigationMenuItem": [
                453,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "navigationMenuItems": [
                453
            ],
            "object": [
                456,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "objectRecordCounts": [
                466
            ],
            "objects": [
                457,
                {
                    "filter": [
                        460,
                        "ObjectFilter!"
                    ],
                    "paging": [
                        244,
                        "CursorPaging!"
                    ]
                }
            ],
            "onlineWorkspaceMemberIds": [
                631
            ],
            "pieChartData": [
                498,
                {
                    "input": [
                        499,
                        "PieChartDataInput!"
                    ]
                }
            ],
            "previewMessageCampaignAudience": [
                165,
                {
                    "input": [
                        502,
                        "PreviewMessageCampaignAudienceInput!"
                    ]
                }
            ],
            "previewMessageCampaignSend": [
                504,
                {
                    "input": [
                        503,
                        "PreviewMessageCampaignSendInput!"
                    ]
                }
            ],
            "publicMarketplaceAppDetail": [
                414,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "publicMarketplaceApps": [
                413
            ],
            "recordPermissions": [
                519,
                {
                    "targets": [
                        528,
                        "[RecordTargetInput!]!"
                    ]
                }
            ],
            "recordSharing": [
                524,
                {
                    "target": [
                        528,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "relatedRecordPaths": [
                529
            ],
            "rolesBypassingChannelVisibility": [
                539
            ],
            "skill": [
                592,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "skills": [
                592
            ],
            "timelineActivityTypes": [
                607
            ],
            "twoFactorAuthenticationBackupCodeStatus": [
                625
            ],
            "twoFactorAuthenticationRecoveryStatus": [
                630,
                {
                    "userId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "unsubscribeTopics": [
                634
            ],
            "usageLimits": [
                725
            ],
            "usageQuotaDefinitions": [
                729
            ],
            "usageQuotaScopeConsumption": [
                731,
                {
                    "input": [
                        732,
                        "UsageQuotaScopeInput!"
                    ]
                }
            ],
            "usageQuotasWithConsumption": [
                733
            ],
            "validatePasswordResetToken": [
                744,
                {
                    "passwordResetToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "validationRules": [
                745,
                {
                    "objectMetadataId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "validationRulesReadingField": [
                745,
                {
                    "fieldMetadataId": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "webhook": [
                774,
                {
                    "id": [
                        631,
                        "UUID!"
                    ]
                }
            ],
            "webhooks": [
                774
            ],
            "workspaceApplicationAuthorizations": [
                60,
                {
                    "applicationId": [
                        631
                    ]
                }
            ],
            "workspaceApplicationConnectedMemberCounts": [
                68
            ],
            "__typename": [
                4
            ]
        },
        "RatioAggregateConfig": {
            "fieldMetadataId": [
                631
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
                631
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
                631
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
                631
            ],
            "permissions": [
                518
            ],
            "recordId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "RecordShareAccessLevel": {},
        "RecordSharePrincipalInput": {
            "roleId": [
                631
            ],
            "workspaceMemberId": [
                631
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
                518
            ],
            "roles": [
                526
            ],
            "shares": [
                525
            ],
            "__typename": [
                4
            ]
        },
        "RecordSharingGrantDTO": {
            "accessLevel": [
                520
            ],
            "id": [
                20
            ],
            "principalId": [
                631
            ],
            "principalRoleId": [
                631
            ],
            "principalType": [
                522
            ],
            "rowCause": [
                523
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
                631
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
                776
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
                631
            ],
            "recordId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "RelatedRecordPath": {
            "firstFieldMetadataId": [
                631
            ],
            "id": [
                631
            ],
            "isActive": [
                1
            ],
            "isInherent": [
                1
            ],
            "objectMetadataId": [
                631
            ],
            "secondFieldMetadataId": [
                631
            ],
            "thirdFieldMetadataId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "Relation": {
            "sourceFieldMetadata": [
                307
            ],
            "sourceObjectMetadata": [
                456
            ],
            "targetFieldMetadata": [
                307
            ],
            "targetObjectMetadata": [
                456
            ],
            "type": [
                531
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
                20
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
                631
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
                8
            ],
            "apiKeys": [
                50
            ],
            "applicationId": [
                631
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
                314
            ],
            "icon": [
                4
            ],
            "id": [
                631
            ],
            "isEditable": [
                1
            ],
            "label": [
                4
            ],
            "objectPermissions": [
                464
            ],
            "permissionFlags": [
                538
            ],
            "rowLevelPermissionFieldPermissions": [
                314
            ],
            "rowLevelPermissionPredicateGroups": [
                542
            ],
            "rowLevelPermissionPredicates": [
                541
            ],
            "rowLevelPermissionRules": [
                545
            ],
            "universalIdentifier": [
                631
            ],
            "workspaceMembers": [
                792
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
                631
            ],
            "roleId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "RolesBypassingChannelVisibility": {
            "calendarEvents": [
                171
            ],
            "messages": [
                171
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
                544
            ],
            "positionInRowLevelPermissionPredicateGroup": [
                10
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
                391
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
                543
            ],
            "objectMetadataId": [
                4
            ],
            "parentRowLevelPermissionPredicateGroupId": [
                4
            ],
            "positionInRowLevelPermissionPredicateGroup": [
                10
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
                631
            ],
            "objectMetadataId": [
                631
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
                631
            ],
            "predicateGroups": [
                547
            ],
            "predicates": [
                548
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionRulePredicateGroupInput": {
            "id": [
                631
            ],
            "logicalOperator": [
                543
            ],
            "position": [
                10
            ],
            "predicateGroups": [
                547
            ],
            "predicates": [
                548
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionRulePredicateInput": {
            "fieldMetadataId": [
                631
            ],
            "id": [
                631
            ],
            "operand": [
                544
            ],
            "position": [
                10
            ],
            "relationFieldMetadataId": [
                631
            ],
            "subFieldName": [
                4
            ],
            "value": [
                391
            ],
            "workspaceMemberFieldMetadataId": [
                4
            ],
            "workspaceMemberRelationFieldMetadataId": [
                631
            ],
            "workspaceMemberRelationFilterFieldMetadataId": [
                631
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
                542
            ],
            "predicates": [
                541
            ],
            "ruleId": [
                631
            ],
            "uneditableFields": [
                631
            ],
            "unreadableFields": [
                631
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
                552
            ],
            "messages": [
                552
            ],
            "prompt": [
                4
            ],
            "responseFormat": [
                391
            ],
            "runAsWorkspaceMemberId": [
                631
            ],
            "thread": [
                555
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
                631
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
                551
            ],
            "content": [
                4
            ],
            "role": [
                553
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
                391
            ],
            "runId": [
                631
            ],
            "status": [
                4
            ],
            "success": [
                1
            ],
            "threadId": [
                631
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
                391
            ],
            "formType": [
                581
            ],
            "messages": [
                552
            ],
            "modelId": [
                4
            ],
            "runId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "SSOConnection": {
            "id": [
                631
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                559
            ],
            "type": [
                347
            ],
            "__typename": [
                4
            ]
        },
        "SSOIdentityProvider": {
            "id": [
                631
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                559
            ],
            "type": [
                347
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
                246
            ],
            "fieldMetadataId": [
                631
            ],
            "id": [
                631
            ],
            "position": [
                10
            ],
            "tsVectorFieldMetadataId": [
                631
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "SendAppChannelMessageAttachmentInput": {
            "id": [
                631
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
                562
            ],
            "email": [
                563
            ],
            "idempotencyKey": [
                631
            ],
            "messageChannelId": [
                631
            ],
            "messageThreadId": [
                631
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
                631
            ],
            "messageThreadId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "SendChatMessageResult": {
            "mentionedParticipantWorkspaceMemberIds": [
                631
            ],
            "messageId": [
                4
            ],
            "queued": [
                1
            ],
            "recipientParticipantWorkspaceMemberIds": [
                631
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
                567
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
                570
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
                631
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
                631
            ],
            "idempotencyKey": [
                4
            ],
            "inboxChannelUniversalIdentifier": [
                631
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
                391
            ],
            "toolCalls": [
                391
            ],
            "workspaceMemberIds": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "SendInboxMessageResult": {
            "threadId": [
                631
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
                790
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
                246
            ],
            "__typename": [
                4
            ]
        },
        "SendMessageCampaignOutputDTO": {
            "audience": [
                165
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
                10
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
                54
            ],
            "value": [
                391
            ],
            "__typename": [
                4
            ]
        },
        "SetInboxAttentionPreferencesInput": {
            "preferences": [
                376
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
                391
            ],
            "object": [
                391
            ],
            "runId": [
                631
            ],
            "success": [
                1
            ],
            "text": [
                4
            ],
            "usage": [
                42
            ],
            "__typename": [
                4
            ]
        },
        "SettingsMenuItem": {
            "applicationId": [
                631
            ],
            "createdAt": [
                246
            ],
            "frontComponentId": [
                631
            ],
            "icon": [
                4
            ],
            "id": [
                631
            ],
            "position": [
                10
            ],
            "scope": [
                584
            ],
            "slug": [
                4
            ],
            "title": [
                4
            ],
            "universalIdentifier": [
                631
            ],
            "updatedAt": [
                246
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
                631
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
                631
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                559
            ],
            "type": [
                347
            ],
            "__typename": [
                4
            ]
        },
        "ShareableMetadataInput": {
            "metadataId": [
                631
            ],
            "metadataName": [
                589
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
                111
            ],
            "workspace": [
                802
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
                631
            ],
            "content": [
                4
            ],
            "createdAt": [
                246
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                631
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
                246
            ],
            "__typename": [
                4
            ]
        },
        "StandaloneRichTextConfiguration": {
            "body": [
                536
            ],
            "configurationType": [
                776
            ],
            "__typename": [
                4
            ]
        },
        "StartAppChannelConversationInput": {
            "idempotencyKey": [
                631
            ],
            "messageChannelId": [
                631
            ],
            "personId": [
                631
            ],
            "text": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "StartWorkspaceSetupChatResult": {
            "inboxConversation": [
                368
            ],
            "outcome": [
                800
            ],
            "thread": [
                19
            ],
            "__typename": [
                4
            ]
        },
        "StopGenerateInput": {
            "runId": [
                631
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
                299,
                {
                    "fieldFilters": [
                        293,
                        "[EventLogFieldFilterInput!]"
                    ],
                    "table": [
                        300,
                        "EventLogTable!"
                    ]
                }
            ],
            "exportQueryResults": [
                516,
                {
                    "input": [
                        304,
                        "ExportQueryResultsInput!"
                    ]
                }
            ],
            "exportRecords": [
                516,
                {
                    "input": [
                        228,
                        "CreateRecordExportInput!"
                    ]
                }
            ],
            "logicFunctionLogs": [
                409,
                {
                    "input": [
                        410,
                        "LogicFunctionLogsInput!"
                    ]
                }
            ],
            "onAgentChatEvent": [
                17,
                {
                    "agentUniversalIdentifier": [
                        631
                    ],
                    "runId": [
                        631
                    ],
                    "threadId": [
                        631
                    ],
                    "threadKey": [
                        4
                    ]
                }
            ],
            "onEventSubscription": [
                302,
                {
                    "eventStreamId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "onInboxEvent": [
                373,
                {
                    "agentUniversalIdentifier": [
                        631
                    ],
                    "threadId": [
                        631
                    ],
                    "threadKey": [
                        4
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
                603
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
                56
            ],
            "messageChannelId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "TabPresenceStatus": {},
        "TasksConfiguration": {
            "configurationType": [
                776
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
                631
            ],
            "createdAt": [
                246
            ],
            "emit": [
                608
            ],
            "frontComponentUniversalIdentifier": [
                631
            ],
            "icon": [
                4
            ],
            "id": [
                631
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
                631
            ],
            "replacesTimelineActivityTypeUniversalIdentifier": [
                631
            ],
            "universalIdentifier": [
                631
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "TimelineActivityTypeEmit": {
            "objectUniversalIdentifier": [
                631
            ],
            "on": [
                4
            ],
            "through": [
                609
            ],
            "__typename": [
                4
            ]
        },
        "TimelineActivityTypeEmitThrough": {
            "happensAtFieldUniversalIdentifier": [
                631
            ],
            "relationFieldUniversalIdentifier": [
                631
            ],
            "triggerFieldUniversalIdentifiers": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "TimelineConfiguration": {
            "configurationType": [
                776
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
                391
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
                111
            ],
            "__typename": [
                4
            ]
        },
        "TriggerAddPeopleToMessageListJobInput": {
            "messageListId": [
                631
            ],
            "personFilter": [
                391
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "TwoFactorAuthenticationRecoveryCode": {
            "expiresAt": [
                246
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
                112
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
                246
            ],
            "__typename": [
                4
            ]
        },
        "UUID": {},
        "UUIDFilterComparison": {
            "eq": [
                631
            ],
            "gt": [
                631
            ],
            "gte": [
                631
            ],
            "iLike": [
                631
            ],
            "in": [
                631
            ],
            "is": [
                1
            ],
            "isNot": [
                1
            ],
            "like": [
                631
            ],
            "lt": [
                631
            ],
            "lte": [
                631
            ],
            "neq": [
                631
            ],
            "notILike": [
                631
            ],
            "notIn": [
                631
            ],
            "notLike": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "UnsubscribeHostnameStatus": {},
        "UnsubscribeTopic": {
            "createdAt": [
                246
            ],
            "description": [
                4
            ],
            "id": [
                631
            ],
            "name": [
                4
            ],
            "updatedAt": [
                246
            ],
            "visibility": [
                635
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
                10
            ],
            "roleIds": [
                631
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
                631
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
                391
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
                391
            ],
            "roleId": [
                631
            ],
            "triggers": [
                391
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
                631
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
                631
            ],
            "isSyncEnabled": [
                1
            ],
            "messagingProviderUniversalIdentifier": [
                631
            ],
            "visibility": [
                430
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
                642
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
                644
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
                631
            ],
            "update": [
                646
            ],
            "__typename": [
                4
            ]
        },
        "UpdateCalendarChannelInputUpdates": {
            "contactAutoCreationPolicy": [
                155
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
                158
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
                631
            ],
            "availabilityType": [
                186
            ],
            "engineComponentKey": [
                282
            ],
            "hotKeys": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                631
            ],
            "isPinned": [
                1
            ],
            "label": [
                4
            ],
            "pageLayoutId": [
                631
            ],
            "position": [
                10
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "UpdateFieldInput": {
            "defaultValue": [
                391
            ],
            "description": [
                4
            ],
            "formula": [
                391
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
                391
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                631
            ],
            "options": [
                391
            ],
            "settings": [
                391
            ],
            "translations": [
                444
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
                631
            ],
            "update": [
                651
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
                337
            ],
            "completedStepChatThreadId": [
                4
            ],
            "isHidden": [
                1
            ],
            "selectedStepActionKey": [
                337
            ],
            "snoozedUntil": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateInboxChannelInput": {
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
                10
            ],
            "roleIds": [
                631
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
                631
            ],
            "update": [
                657
            ],
            "__typename": [
                4
            ]
        },
        "UpdateLogicFunctionFromSourceInputUpdates": {
            "cronTriggerSettings": [
                391
            ],
            "databaseEventTriggerSettings": [
                391
            ],
            "description": [
                4
            ],
            "handlerName": [
                4
            ],
            "httpRouteTriggerSettings": [
                391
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
                10
            ],
            "toolTriggerSettings": [
                391
            ],
            "workflowActionTriggerSettings": [
                391
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMcpServerInput": {
            "id": [
                631
            ],
            "update": [
                659
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMcpServerInputUpdates": {
            "connectionProviderId": [
                631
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
                197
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
                631
            ],
            "update": [
                661
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMessageChannelInputUpdates": {
            "contactAutoCreationPolicy": [
                425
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
                432
            ],
            "visibility": [
                430
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMessageFolderInput": {
            "id": [
                631
            ],
            "update": [
                663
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
                631
            ],
            "update": [
                663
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
                391
            ],
            "folderId": [
                631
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
                631
            ],
            "parentId": [
                631
            ],
            "position": [
                10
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
                631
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
                631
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
                463
            ],
            "shortcut": [
                4
            ],
            "translations": [
                444
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneFieldMetadataInput": {
            "id": [
                631
            ],
            "update": [
                649
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneNavigationMenuItemInput": {
            "id": [
                631
            ],
            "update": [
                665
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneObjectInput": {
            "id": [
                631
            ],
            "update": [
                666
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutFilterBindingInput": {
            "fieldMetadataId": [
                631
            ],
            "pageLayoutWidgetId": [
                631
            ],
            "relationTargetFieldMetadataId": [
                631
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
                670
            ],
            "defaultValue": [
                482
            ],
            "fieldMetadataId": [
                631
            ],
            "icon": [
                4
            ],
            "id": [
                631
            ],
            "label": [
                4
            ],
            "position": [
                10
            ],
            "targetObjectMetadataId": [
                631
            ],
            "type": [
                483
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
                631
            ],
            "type": [
                486
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutTabInput": {
            "conditionalAvailability": [
                391
            ],
            "icon": [
                4
            ],
            "layoutMode": [
                485
            ],
            "position": [
                10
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
                391
            ],
            "icon": [
                4
            ],
            "id": [
                631
            ],
            "layoutMode": [
                485
            ],
            "position": [
                10
            ],
            "title": [
                4
            ],
            "widgets": [
                676
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWidgetInput": {
            "conditionalAvailability": [
                391
            ],
            "configuration": [
                391
            ],
            "isActive": [
                1
            ],
            "objectMetadataId": [
                631
            ],
            "pageLayoutTabId": [
                631
            ],
            "position": [
                391
            ],
            "title": [
                4
            ],
            "type": [
                777
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWidgetWithIdInput": {
            "conditionalAvailability": [
                391
            ],
            "configuration": [
                391
            ],
            "id": [
                631
            ],
            "objectMetadataId": [
                631
            ],
            "pageLayoutTabId": [
                631
            ],
            "position": [
                391
            ],
            "title": [
                4
            ],
            "type": [
                777
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWithTabsInput": {
            "filters": [
                671
            ],
            "isFirstTabPinned": [
                1
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                631
            ],
            "tabs": [
                674
            ],
            "type": [
                486
            ],
            "__typename": [
                4
            ]
        },
        "UpdateRelatedRecordPathInput": {
            "id": [
                631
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
                631
            ],
            "update": [
                680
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
                631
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
                605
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
                631
            ],
            "isActive": [
                1
            ],
            "label": [
                4
            ],
            "translations": [
                444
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
                635
            ],
            "__typename": [
                4
            ]
        },
        "UpdateUsageLimitInput": {
            "id": [
                631
            ],
            "payload": [
                233
            ],
            "__typename": [
                4
            ]
        },
        "UpdateValidationRuleInput": {
            "id": [
                631
            ],
            "update": [
                687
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
                631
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
                631
            ],
            "update": [
                689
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
                10
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFieldInput": {
            "id": [
                631
            ],
            "update": [
                691
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFieldInputUpdates": {
            "aggregateOperation": [
                33
            ],
            "conditionalAvailability": [
                391
            ],
            "isVisible": [
                1
            ],
            "label": [
                4
            ],
            "position": [
                10
            ],
            "relationScope": [
                760
            ],
            "relationTargetFieldMetadataId": [
                631
            ],
            "size": [
                10
            ],
            "viewFieldGroupId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterGroupInput": {
            "id": [
                631
            ],
            "logicalOperator": [
                765
            ],
            "parentViewFilterGroupId": [
                631
            ],
            "positionInViewFilterGroup": [
                10
            ],
            "viewId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterInput": {
            "id": [
                631
            ],
            "update": [
                694
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterInputUpdates": {
            "fieldMetadataId": [
                631
            ],
            "operand": [
                766
            ],
            "positionInViewFilterGroup": [
                10
            ],
            "relationTargetFieldMetadataId": [
                631
            ],
            "subFieldName": [
                4
            ],
            "value": [
                391
            ],
            "viewFilterGroupId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewGroupInput": {
            "id": [
                631
            ],
            "update": [
                696
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewGroupInputUpdates": {
            "fieldMetadataId": [
                631
            ],
            "fieldValue": [
                4
            ],
            "isVisible": [
                1
            ],
            "position": [
                10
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
                631
            ],
            "calendarFieldMetadataId": [
                631
            ],
            "calendarLayout": [
                751
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                631
            ],
            "isCompact": [
                1
            ],
            "isPrivate": [
                1
            ],
            "kanbanAggregateOperation": [
                33
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                631
            ],
            "kanbanColumnWidth": [
                2
            ],
            "listPinnedFieldMetadataId": [
                631
            ],
            "mainGroupByFieldMetadataId": [
                631
            ],
            "name": [
                4
            ],
            "openRecordIn": [
                769
            ],
            "position": [
                10
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "translations": [
                444
            ],
            "type": [
                773
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewSortInput": {
            "id": [
                631
            ],
            "update": [
                699
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewSortInputUpdates": {
            "direction": [
                772
            ],
            "relationTargetFieldMetadataId": [
                631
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
                631
            ],
            "update": [
                701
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
                631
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
                41
            ],
            "aiChatAssistantProfile": [
                36
            ],
            "aiChatDirectMessageAssistantMode": [
                34
            ],
            "aiChatInboxAssistantMode": [
                34
            ],
            "aiChatModelTier": [
                41
            ],
            "aiDataPolicy": [
                40
            ],
            "aiEvaluationModelId": [
                4
            ],
            "aiModelIdByTier": [
                391
            ],
            "allowImpersonation": [
                1
            ],
            "customDomain": [
                4
            ],
            "defaultRoleId": [
                631
            ],
            "displayName": [
                4
            ],
            "editableProfileFields": [
                4
            ],
            "eventLogRetentionDays": [
                10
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
                10
            ],
            "uiScale": [
                4
            ],
            "workspaceDiscoverability": [
                788
            ],
            "__typename": [
                4
            ]
        },
        "UpdateWorkspaceMemberSettingsInput": {
            "update": [
                391
            ],
            "workspaceMemberId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "Upload": {},
        "UpsertFieldPermissionsInput": {
            "fieldPermissions": [
                315
            ],
            "roleId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetFieldInput": {
            "conditionalAvailability": [
                391
            ],
            "fieldMetadataId": [
                631
            ],
            "isVisible": [
                1
            ],
            "position": [
                10
            ],
            "viewFieldId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetGroupInput": {
            "fields": [
                708
            ],
            "id": [
                631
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
                10
            ],
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetInput": {
            "fields": [
                708
            ],
            "groups": [
                709
            ],
            "widgetId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "UpsertObjectPermissionsInput": {
            "objectPermissions": [
                465
            ],
            "roleId": [
                631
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
                631
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRowLevelPermissionRulesInput": {
            "objectMetadataId": [
                631
            ],
            "roleId": [
                631
            ],
            "rules": [
                546
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRowLevelPermissionRulesResult": {
            "predicateGroups": [
                542
            ],
            "predicates": [
                541
            ],
            "rules": [
                545
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetInput": {
            "view": [
                719
            ],
            "viewFields": [
                716
            ],
            "viewFilterGroups": [
                717
            ],
            "viewFilters": [
                718
            ],
            "viewSorts": [
                720
            ],
            "widgetId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewFieldInput": {
            "aggregateOperation": [
                33
            ],
            "fieldMetadataId": [
                631
            ],
            "isVisible": [
                1
            ],
            "position": [
                10
            ],
            "size": [
                10
            ],
            "viewFieldId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewFilterGroupInput": {
            "id": [
                631
            ],
            "logicalOperator": [
                765
            ],
            "parentViewFilterGroupId": [
                631
            ],
            "positionInViewFilterGroup": [
                10
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewFilterInput": {
            "fieldMetadataId": [
                631
            ],
            "id": [
                631
            ],
            "operand": [
                766
            ],
            "positionInViewFilterGroup": [
                10
            ],
            "relationTargetFieldMetadataId": [
                631
            ],
            "subFieldName": [
                4
            ],
            "value": [
                391
            ],
            "viewFilterGroupId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewSettingsInput": {
            "calendarEndFieldMetadataId": [
                631
            ],
            "calendarFieldMetadataId": [
                631
            ],
            "calendarLayout": [
                751
            ],
            "kanbanAggregateOperation": [
                33
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                631
            ],
            "kanbanColumnWidth": [
                2
            ],
            "mainGroupByFieldMetadataId": [
                631
            ],
            "openRecordIn": [
                769
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                773
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewSortInput": {
            "direction": [
                772
            ],
            "fieldMetadataId": [
                631
            ],
            "id": [
                631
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
                246
            ],
            "periodStart": [
                246
            ],
            "timeSeries": [
                735
            ],
            "usageByApplication": [
                724
            ],
            "usageByModel": [
                724
            ],
            "usageByOperationType": [
                724
            ],
            "usageByUser": [
                724
            ],
            "userDailyUsage": [
                737
            ],
            "__typename": [
                4
            ]
        },
        "UsageAnalyticsInput": {
            "operationTypes": [
                727
            ],
            "periodEnd": [
                246
            ],
            "periodStart": [
                246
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
                10
            ],
            "key": [
                4
            ],
            "label": [
                4
            ],
            "userCreditsUsed": [
                10
            ],
            "workspaceCreditsUsed": [
                10
            ],
            "__typename": [
                4
            ]
        },
        "UsageLimit": {
            "burstValue": [
                126
            ],
            "createdAt": [
                246
            ],
            "id": [
                631
            ],
            "limitKind": [
                4
            ],
            "limitValue": [
                126
            ],
            "operationType": [
                727
            ],
            "periodCount": [
                2
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                734
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                736
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "UsageLimitOperationDefinition": {
            "allowedUnits": [
                736
            ],
            "operationType": [
                727
            ],
            "__typename": [
                4
            ]
        },
        "UsageOperationType": {},
        "UsageQuotaDefinition": {
            "allowedOperations": [
                726
            ],
            "allowedSpenderTypes": [
                4
            ],
            "limitKind": [
                4
            ],
            "operatorOnlyScopes": [
                730
            ],
            "resourceType": [
                734
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaDefinitions": {
            "definitions": [
                728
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
                727
            ],
            "periodUnit": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                736
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaScopeConsumption": {
            "consumedValue": [
                126
            ],
            "periodEnd": [
                246
            ],
            "periodStart": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaScopeInput": {
            "operationType": [
                727
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                734
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                736
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaWithConsumption": {
            "consumedValue": [
                126
            ],
            "id": [
                631
            ],
            "isEnforced": [
                1
            ],
            "limitValue": [
                126
            ],
            "operationType": [
                727
            ],
            "periodEnd": [
                246
            ],
            "periodStart": [
                246
            ],
            "periodUnit": [
                4
            ],
            "remainingValue": [
                126
            ],
            "resourceType": [
                734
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
                736
            ],
            "__typename": [
                4
            ]
        },
        "UsageResourceType": {},
        "UsageTimeSeries": {
            "creditsUsed": [
                10
            ],
            "date": [
                4
            ],
            "workspaceCreditsUsed": [
                10
            ],
            "__typename": [
                4
            ]
        },
        "UsageUnit": {},
        "UsageUserDaily": {
            "dailyUsage": [
                735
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
                117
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
                246
            ],
            "currentUserWorkspace": [
                742
            ],
            "currentWorkspace": [
                782
            ],
            "deletedAt": [
                246
            ],
            "deletedWorkspaceMembers": [
                259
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
                631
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
                472
            ],
            "previousOnboardingStatus": [
                472
            ],
            "supportUserHash": [
                4
            ],
            "updatedAt": [
                246
            ],
            "userVars": [
                392
            ],
            "userWorkspaces": [
                742
            ],
            "workspaceMember": [
                792
            ],
            "workspaceMembers": [
                792
            ],
            "workspaces": [
                742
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
                391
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
                246
            ],
            "expiresAt": [
                246
            ],
            "id": [
                631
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
                246
            ],
            "region": [
                4
            ],
            "userAgent": [
                4
            ],
            "workspaceId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "UserWorkspace": {
            "createdAt": [
                246
            ],
            "deletedAt": [
                246
            ],
            "id": [
                631
            ],
            "inboxAttentionPreferences": [
                359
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
                471
            ],
            "permissionFlags": [
                496
            ],
            "twoFactorAuthenticationMethodSummary": [
                627
            ],
            "updatedAt": [
                246
            ],
            "user": [
                738
            ],
            "userId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "ValidateApprovedAccessDomainInput": {
            "approvedAccessDomainId": [
                631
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
                631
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
                631
            ],
            "expression": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                631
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
                631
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
                10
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
                111
            ],
            "workspaceUrls": [
                801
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
                631
            ],
            "calendarEndFieldMetadataId": [
                631
            ],
            "calendarFieldMetadataId": [
                631
            ],
            "calendarLayout": [
                751
            ],
            "createdAt": [
                246
            ],
            "createdByUserWorkspaceId": [
                631
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                631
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
                33
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                631
            ],
            "kanbanColumnWidth": [
                2
            ],
            "key": [
                768
            ],
            "listPinnedFieldMetadataId": [
                631
            ],
            "mainGroupByFieldMetadataId": [
                631
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                631
            ],
            "openRecordIn": [
                769
            ],
            "position": [
                10
            ],
            "presetFilter": [
                770
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                773
            ],
            "universalIdentifier": [
                631
            ],
            "updatedAt": [
                246
            ],
            "viewFieldGroups": [
                754
            ],
            "viewFields": [
                753
            ],
            "viewFilterGroups": [
                764
            ],
            "viewFilters": [
                763
            ],
            "viewGroups": [
                767
            ],
            "viewSorts": [
                771
            ],
            "workspaceId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "ViewCalendarLayout": {},
        "ViewConfiguration": {
            "configurationType": [
                776
            ],
            "__typename": [
                4
            ]
        },
        "ViewField": {
            "aggregateOperation": [
                33
            ],
            "applicationId": [
                631
            ],
            "conditionalAvailability": [
                391
            ],
            "createdAt": [
                246
            ],
            "fieldMetadataId": [
                631
            ],
            "id": [
                631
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
                10
            ],
            "relationScope": [
                755
            ],
            "relationTargetFieldMetadataId": [
                631
            ],
            "size": [
                10
            ],
            "universalIdentifier": [
                631
            ],
            "updatedAt": [
                246
            ],
            "viewFieldGroupId": [
                631
            ],
            "viewId": [
                631
            ],
            "workspaceId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldGroup": {
            "createdAt": [
                246
            ],
            "id": [
                631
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
                10
            ],
            "updatedAt": [
                246
            ],
            "viewFields": [
                753
            ],
            "viewId": [
                631
            ],
            "workspaceId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScope": {
            "aggregateOperation": [
                33
            ],
            "filterGroups": [
                757
            ],
            "filters": [
                756
            ],
            "limit": [
                2
            ],
            "sorts": [
                761
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilter": {
            "fieldMetadataId": [
                631
            ],
            "filterGroupId": [
                631
            ],
            "id": [
                631
            ],
            "operand": [
                766
            ],
            "relationTargetFieldMetadataId": [
                631
            ],
            "subFieldName": [
                4
            ],
            "value": [
                391
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterGroup": {
            "id": [
                631
            ],
            "logicalOperator": [
                765
            ],
            "parentFilterGroupId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterGroupInput": {
            "id": [
                631
            ],
            "logicalOperator": [
                765
            ],
            "parentFilterGroupId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterInput": {
            "fieldMetadataId": [
                631
            ],
            "filterGroupId": [
                631
            ],
            "id": [
                631
            ],
            "operand": [
                766
            ],
            "relationTargetFieldMetadataId": [
                631
            ],
            "subFieldName": [
                4
            ],
            "value": [
                391
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeInput": {
            "aggregateOperation": [
                33
            ],
            "filterGroups": [
                758
            ],
            "filters": [
                759
            ],
            "limit": [
                2
            ],
            "sorts": [
                762
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeSort": {
            "direction": [
                772
            ],
            "fieldMetadataId": [
                631
            ],
            "relationTargetFieldMetadataId": [
                631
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
                772
            ],
            "fieldMetadataId": [
                631
            ],
            "relationTargetFieldMetadataId": [
                631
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
                246
            ],
            "fieldMetadataId": [
                631
            ],
            "id": [
                631
            ],
            "operand": [
                766
            ],
            "positionInViewFilterGroup": [
                10
            ],
            "relationTargetFieldMetadataId": [
                631
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                246
            ],
            "value": [
                391
            ],
            "viewFilterGroupId": [
                631
            ],
            "viewId": [
                631
            ],
            "workspaceId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "ViewFilterGroup": {
            "createdAt": [
                246
            ],
            "id": [
                631
            ],
            "logicalOperator": [
                765
            ],
            "parentViewFilterGroupId": [
                631
            ],
            "positionInViewFilterGroup": [
                10
            ],
            "updatedAt": [
                246
            ],
            "viewId": [
                631
            ],
            "workspaceId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "ViewFilterGroupLogicalOperator": {},
        "ViewFilterOperand": {},
        "ViewGroup": {
            "createdAt": [
                246
            ],
            "fieldValue": [
                4
            ],
            "id": [
                631
            ],
            "isVisible": [
                1
            ],
            "position": [
                10
            ],
            "updatedAt": [
                246
            ],
            "viewId": [
                631
            ],
            "workspaceId": [
                631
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
                246
            ],
            "direction": [
                772
            ],
            "fieldMetadataId": [
                631
            ],
            "id": [
                631
            ],
            "relationTargetFieldMetadataId": [
                631
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                246
            ],
            "viewId": [
                631
            ],
            "workspaceId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "ViewSortDirection": {},
        "ViewType": {},
        "Webhook": {
            "applicationId": [
                631
            ],
            "createdAt": [
                246
            ],
            "deletedAt": [
                246
            ],
            "description": [
                4
            ],
            "id": [
                631
            ],
            "operations": [
                4
            ],
            "role": [
                537
            ],
            "secret": [
                4
            ],
            "targetUrl": [
                4
            ],
            "updatedAt": [
                246
            ],
            "__typename": [
                4
            ]
        },
        "WidgetConfiguration": {
            "on_AggregateChartConfiguration": [
                32
            ],
            "on_BarChartConfiguration": [
                120
            ],
            "on_CalendarConfiguration": [
                159
            ],
            "on_CallRecordingSummaryConfiguration": [
                163
            ],
            "on_CallRecordingTranscriptConfiguration": [
                164
            ],
            "on_ChatConfiguration": [
                173
            ],
            "on_ChatThreadsConfiguration": [
                176
            ],
            "on_EmailThreadConfiguration": [
                275
            ],
            "on_EmailsConfiguration": [
                279
            ],
            "on_FieldConfiguration": [
                308
            ],
            "on_FieldRichTextConfiguration": [
                316
            ],
            "on_FieldsConfiguration": [
                317
            ],
            "on_FilesConfiguration": [
                323
            ],
            "on_FormFieldConfiguration": [
                326
            ],
            "on_FrontComponentConfiguration": [
                328
            ],
            "on_IframeConfiguration": [
                348
            ],
            "on_LineChartConfiguration": [
                395
            ],
            "on_MessageCampaignBodyConfiguration": [
                421
            ],
            "on_MessageCampaignDetailsConfiguration": [
                422
            ],
            "on_NotesConfiguration": [
                455
            ],
            "on_PieChartConfiguration": [
                497
            ],
            "on_RecordTableConfiguration": [
                527
            ],
            "on_StandaloneRichTextConfiguration": [
                593
            ],
            "on_TasksConfiguration": [
                606
            ],
            "on_TimelineConfiguration": [
                610
            ],
            "on_ViewConfiguration": [
                752
            ],
            "on_WorkflowConfiguration": [
                779
            ],
            "on_WorkflowRunConfiguration": [
                780
            ],
            "on_WorkflowVersionConfiguration": [
                781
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
                776
            ],
            "__typename": [
                4
            ]
        },
        "WorkflowRunConfiguration": {
            "configurationType": [
                776
            ],
            "__typename": [
                4
            ]
        },
        "WorkflowVersionConfiguration": {
            "configurationType": [
                776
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
                783
            ],
            "aiAdditionalInstructions": [
                4
            ],
            "aiAgentModelTier": [
                41
            ],
            "aiChatAssistantProfile": [
                35
            ],
            "aiChatDirectMessageAssistantMode": [
                34
            ],
            "aiChatInboxAssistantMode": [
                34
            ],
            "aiChatModelTier": [
                41
            ],
            "aiDataPolicy": [
                39
            ],
            "aiEvaluationModelId": [
                4
            ],
            "aiModelIdByTier": [
                391
            ],
            "allowImpersonation": [
                1
            ],
            "allowedEmbeddingOrigins": [
                4
            ],
            "billingCustomer": [
                131
            ],
            "billingEntitlements": [
                133
            ],
            "billingSubscriptions": [
                146
            ],
            "createdAt": [
                246
            ],
            "currentBillingSubscription": [
                146
            ],
            "customDomain": [
                4
            ],
            "databaseSchema": [
                4
            ],
            "defaultRole": [
                537
            ],
            "deletedAt": [
                246
            ],
            "displayName": [
                4
            ],
            "editableProfileFields": [
                4
            ],
            "eventLogRetentionDays": [
                10
            ],
            "featureFlags": [
                305
            ],
            "hasValidEnterpriseValidityToken": [
                1
            ],
            "hasValidSignedEnterpriseKey": [
                1
            ],
            "id": [
                631
            ],
            "iframeMediaPermissions": [
                349
            ],
            "installedApplications": [
                59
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
                631
            ],
            "metadataVersion": [
                10
            ],
            "subdomain": [
                4
            ],
            "trashRetentionDays": [
                10
            ],
            "uiScale": [
                4
            ],
            "updatedAt": [
                246
            ],
            "viewFields": [
                753
            ],
            "viewFilterGroups": [
                764
            ],
            "viewFilters": [
                763
            ],
            "viewGroups": [
                767
            ],
            "viewSorts": [
                771
            ],
            "views": [
                750
            ],
            "workspaceCustomApplication": [
                59
            ],
            "workspaceCustomApplicationId": [
                4
            ],
            "workspaceDiscoverability": [
                788
            ],
            "workspaceMembersCount": [
                10
            ],
            "workspaceUrls": [
                801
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
                391
            ],
            "outcome": [
                785
            ],
            "personEnrichment": [
                391
            ],
            "personOutcome": [
                799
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
                631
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
                246
            ],
            "id": [
                631
            ],
            "roleId": [
                631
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
                794
            ],
            "id": [
                631
            ],
            "locale": [
                4
            ],
            "name": [
                330
            ],
            "numberFormat": [
                795
            ],
            "openRecordIn": [
                475
            ],
            "roles": [
                537
            ],
            "timeFormat": [
                796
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
                631
            ],
            "userWorkspaceId": [
                631
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceMemberApplicationVariables": {
            "userWorkspaceId": [
                631
            ],
            "variables": [
                739
            ],
            "workspaceMemberId": [
                631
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
                391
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
                631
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
                631
            ],
            "workspaceUrls": [
                801
            ],
            "__typename": [
                4
            ]
        }
    }
}