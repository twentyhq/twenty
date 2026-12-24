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
        65,
        66,
        67,
        78,
        87,
        104,
        110,
        123,
        127,
        128,
        130,
        135,
        139,
        144,
        147,
        152,
        160,
        161,
        162,
        163,
        165,
        167,
        174,
        177,
        191,
        197,
        200,
        202,
        249,
        250,
        278,
        282,
        283,
        287,
        299,
        305,
        311,
        315,
        318,
        325,
        342,
        344,
        350,
        352,
        362,
        368,
        375,
        382,
        383,
        384,
        396,
        398,
        417,
        418,
        419,
        420,
        421,
        422,
        424,
        425,
        426,
        429,
        430,
        432,
        437,
        442,
        446,
        455,
        462,
        464,
        467,
        475,
        477,
        478,
        483,
        485,
        488,
        512,
        514,
        515,
        523,
        537,
        538,
        547,
        553,
        575,
        578,
        583,
        594,
        595,
        597,
        599,
        625,
        627,
        629,
        701,
        723,
        730,
        732,
        736,
        747,
        761,
        762,
        764,
        765,
        766,
        768,
        769,
        772,
        773,
        774,
        779,
        781,
        784,
        790,
        791,
        792,
        795,
        796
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
                625
            ],
            "workspaceMemberIds": [
                625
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
                382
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
                625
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
                250
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                625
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
                382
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
                382
            ],
            "roleId": [
                625
            ],
            "triggers": [
                382
            ],
            "universalIdentifier": [
                625
            ],
            "updatedAt": [
                250
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatChannel": {
            "applicationId": [
                625
            ],
            "color": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                625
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
                625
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
                625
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
                625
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatChannelThreadStatus": {},
        "AgentChatEvent": {
            "event": [
                382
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
                250
            ],
            "deletedAt": [
                250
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
                250
            ],
            "__typename": [
                4
            ]
        },
        "ID": {},
        "AgentChatThreadParticipant": {
            "archivedAt": [
                250
            ],
            "id": [
                625
            ],
            "isSubscribed": [
                1
            ],
            "lastMentionedAt": [
                250
            ],
            "lastReadAt": [
                250
            ],
            "mentionsResolvedAt": [
                250
            ],
            "snoozedUntil": [
                250
            ],
            "threadId": [
                625
            ],
            "updatedAt": [
                250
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "AgentMessage": {
            "agentId": [
                625
            ],
            "createdAt": [
                250
            ],
            "id": [
                625
            ],
            "isBuiltInAssistant": [
                1
            ],
            "parts": [
                24
            ],
            "processedAt": [
                250
            ],
            "reactions": [
                25
            ],
            "role": [
                4
            ],
            "senderApplicationId": [
                625
            ],
            "senderWorkspaceMemberId": [
                625
            ],
            "status": [
                4
            ],
            "threadId": [
                625
            ],
            "turnId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "AgentMessagePart": {
            "createdAt": [
                250
            ],
            "errorMessage": [
                4
            ],
            "fileFilename": [
                4
            ],
            "fileId": [
                625
            ],
            "fileMediaType": [
                4
            ],
            "fileUrl": [
                4
            ],
            "id": [
                625
            ],
            "messageId": [
                625
            ],
            "orderIndex": [
                2
            ],
            "providerExecuted": [
                1
            ],
            "providerMetadata": [
                382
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
                382
            ],
            "toolName": [
                4
            ],
            "toolOutput": [
                382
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
                625
            ],
            "emoji": [
                4
            ],
            "hasAssistantReacted": [
                1
            ],
            "workspaceMemberIds": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "AgentRecentRun": {
            "createdAt": [
                250
            ],
            "id": [
                625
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
                250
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
                250
            ],
            "errorMessage": [
                4
            ],
            "id": [
                625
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
                250
            ],
            "status": [
                30
            ],
            "threadId": [
                625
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
                625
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
                625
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
                625
            ],
            "aggregateOperation": [
                32
            ],
            "configurationType": [
                772
            ],
            "description": [
                4
            ],
            "displayDataLabel": [
                1
            ],
            "filter": [
                382
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "label": [
                4
            ],
            "numberFormat": [
                177
            ],
            "prefix": [
                4
            ],
            "ratioAggregateConfig": [
                507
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
                130
            ],
            "kind": [
                4
            ],
            "limitValue": [
                130
            ],
            "periodEnd": [
                250
            ],
            "__typename": [
                4
            ]
        },
        "AiChatUserCreditsUsage": {
            "consumedValue": [
                130
            ],
            "limitValue": [
                130
            ],
            "periodEnd": [
                250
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
                250
            ],
            "expiresAt": [
                250
            ],
            "id": [
                625
            ],
            "name": [
                4
            ],
            "revokedAt": [
                250
            ],
            "role": [
                529
            ],
            "updatedAt": [
                250
            ],
            "__typename": [
                4
            ]
        },
        "ApiKeyForRole": {
            "expiresAt": [
                250
            ],
            "id": [
                625
            ],
            "name": [
                4
            ],
            "revokedAt": [
                250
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
                197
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
                382
            ],
            "__typename": [
                4
            ]
        },
        "AppKeyValueScope": {},
        "AppMessageAttachmentInput": {
            "fileId": [
                625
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
                250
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
                625
            ],
            "role": [
                426
            ],
            "workspaceMemberId": [
                625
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
                106
            ],
            "applicationRegistrationId": [
                625
            ],
            "applicationVariables": [
                109
            ],
            "autoUpgrade": [
                1
            ],
            "availablePackages": [
                382
            ],
            "canBeUninstalled": [
                1
            ],
            "commandMenuItems": [
                190
            ],
            "content": [
                73
            ],
            "createdAt": [
                250
            ],
            "defaultLogicFunctionRole": [
                529
            ],
            "defaultRoleId": [
                4
            ],
            "description": [
                4
            ],
            "frontComponents": [
                332
            ],
            "functionsBaseUrl": [
                4
            ],
            "grantRoleId": [
                625
            ],
            "grantedIframeMediaPermissions": [
                354
            ],
            "healthCheckLogicFunctionId": [
                625
            ],
            "id": [
                625
            ],
            "isUninstallBlockedByOtherWorkspaceInstallations": [
                1
            ],
            "logicFunctions": [
                395
            ],
            "logoFileId": [
                625
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "objects": [
                448
            ],
            "packageJsonChecksum": [
                4
            ],
            "packageJsonFileId": [
                625
            ],
            "pendingPermissions": [
                99
            ],
            "primaryPublicDomainId": [
                625
            ],
            "requestedIframeMediaPermissions": [
                354
            ],
            "requestedRoleId": [
                625
            ],
            "runHealthCheckOnUserPreferences": [
                1
            ],
            "settingsCustomTabFrontComponentId": [
                625
            ],
            "settingsMenuItems": [
                577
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationAuthorization": {
            "applicationId": [
                625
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
                250
            ],
            "id": [
                625
            ],
            "lastAuthorizedAt": [
                250
            ],
            "lastUsedAt": [
                250
            ],
            "marketplaceAppUniversalIdentifier": [
                4
            ],
            "scopes": [
                4
            ],
            "userId": [
                625
            ],
            "workspaceId": [
                625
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
                65
            ],
            "currency": [
                64
            ],
            "freeQuantity": [
                2
            ],
            "label": [
                4
            ],
            "per": [
                67
            ],
            "type": [
                66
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationConnectedAccountDTO": {
            "applicationId": [
                625
            ],
            "archivedAt": [
                250
            ],
            "authFailedAt": [
                250
            ],
            "authFailedReason": [
                4
            ],
            "connectionParameters": [
                503
            ],
            "connectionProviderId": [
                625
            ],
            "createdAt": [
                250
            ],
            "handle": [
                4
            ],
            "handleAliases": [
                4
            ],
            "id": [
                625
            ],
            "isOwnedByCurrentUser": [
                1
            ],
            "lastCredentialsRefreshedAt": [
                250
            ],
            "lastSignedInAt": [
                250
            ],
            "name": [
                4
            ],
            "provider": [
                4
            ],
            "scope": [
                197
            ],
            "scopes": [
                4
            ],
            "updatedAt": [
                250
            ],
            "userWorkspaceId": [
                625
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
                625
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
                625
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "oauth": [
                72
            ],
            "scope": [
                202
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
                74
            ],
            "commandMenuItems": [
                74
            ],
            "connectionProviders": [
                74
            ],
            "fields": [
                74
            ],
            "frontComponents": [
                74
            ],
            "indexes": [
                74
            ],
            "logicFunctions": [
                74
            ],
            "mcpServers": [
                74
            ],
            "navigationMenuItems": [
                74
            ],
            "objects": [
                74
            ],
            "pageLayoutTabs": [
                74
            ],
            "pageLayouts": [
                74
            ],
            "permissionFlags": [
                74
            ],
            "publicAssets": [
                74
            ],
            "roles": [
                74
            ],
            "skills": [
                74
            ],
            "translations": [
                74
            ],
            "viewFields": [
                74
            ],
            "views": [
                74
            ],
            "workflows": [
                74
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
                76
            ],
            "coverage": [
                77
            ],
            "files": [
                79
            ],
            "manifest": [
                382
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
                104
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
                78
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
                325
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
                625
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
                325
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
                325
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
                250
            ],
            "fileFolder": [
                325
            ],
            "fileId": [
                625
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
                85
            ],
            "description": [
                4
            ],
            "status": [
                87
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
                89
            ],
            "bucketSizeInSeconds": [
                2
            ],
            "creditUsage": [
                90
            ],
            "creditsUsed": [
                9
            ],
            "failedRunCount": [
                2
            ],
            "functions": [
                91
            ],
            "issues": [
                92
            ],
            "lifecycle": [
                93
            ],
            "lifecycleFailureCount": [
                2
            ],
            "lookbackInHours": [
                2
            ],
            "periodEnd": [
                250
            ],
            "periodStart": [
                250
            ],
            "rateLimitEventCount": [
                2
            ],
            "runCount": [
                2
            ],
            "subscriptions": [
                95
            ],
            "versions": [
                96
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationMonitoringActivityBucket": {
            "bucketStart": [
                250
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
                250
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
                250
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
                250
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
                67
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
                94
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
        "ApplicationPendingApplicationPermission": {
            "applicationUniversalIdentifier": [
                4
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
                625
            ],
            "objectUniversalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationPendingPermissions": {
            "applicationPermissions": [
                97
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
        "ApplicationPlanPriceInclusion": {
            "includedPerWorkspace": [
                2
            ],
            "includedPerWorkspaceMember": [
                2
            ],
            "isFullyIncluded": [
                1
            ],
            "priceUniversalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationPreferences": {
            "applicationId": [
                625
            ],
            "connectionProviders": [
                71
            ],
            "settingsMenuItems": [
                577
            ],
            "variables": [
                735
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
                250
            ],
            "galleryImagesUrls": [
                4
            ],
            "id": [
                625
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
                625
            ],
            "sourcePackage": [
                4
            ],
            "sourceType": [
                104
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                250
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
                247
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
                745
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistrationSummary": {
            "id": [
                625
            ],
            "latestAvailableVersion": [
                4
            ],
            "logoUrl": [
                4
            ],
            "sourceType": [
                104
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistrationVariable": {
            "createdAt": [
                250
            ],
            "description": [
                4
            ],
            "id": [
                625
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
                382
            ],
            "type": [
                4
            ],
            "updatedAt": [
                250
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
                115
            ],
            "applicationRefreshToken": [
                115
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
                625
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
                382
            ],
            "scope": [
                110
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
                250
            ],
            "domain": [
                4
            ],
            "id": [
                625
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
                625
            ],
            "workspaceMemberIds": [
                625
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
                552
            ],
            "__typename": [
                4
            ]
        },
        "AuthToken": {
            "expiresAt": [
                250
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
                115
            ],
            "refreshToken": [
                115
            ],
            "__typename": [
                4
            ]
        },
        "AuthTokens": {
            "tokens": [
                116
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
                625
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
                551
            ],
            "workspaceUrls": [
                797
            ],
            "__typename": [
                4
            ]
        },
        "AvailableWorkspaces": {
            "availableWorkspacesForSignIn": [
                120
            ],
            "availableWorkspacesForSignUp": [
                120
            ],
            "__typename": [
                4
            ]
        },
        "AvailableWorkspacesAndAccessTokens": {
            "availableWorkspaces": [
                121
            ],
            "tokens": [
                116
            ],
            "__typename": [
                4
            ]
        },
        "AxisNameDisplay": {},
        "BarChartConfiguration": {
            "aggregateFieldMetadataId": [
                625
            ],
            "aggregateOperation": [
                32
            ],
            "axisNameDisplay": [
                123
            ],
            "color": [
                4
            ],
            "configurationType": [
                772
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
                382
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "groupMode": [
                127
            ],
            "isCumulative": [
                1
            ],
            "layout": [
                128
            ],
            "numberFormat": [
                177
            ],
            "omitNullValues": [
                1
            ],
            "primaryAxisDateGranularity": [
                462
            ],
            "primaryAxisGroupByFieldMetadataId": [
                625
            ],
            "primaryAxisGroupBySubFieldName": [
                4
            ],
            "primaryAxisManualSortOrder": [
                4
            ],
            "primaryAxisOrderBy": [
                350
            ],
            "rangeMax": [
                9
            ],
            "rangeMin": [
                9
            ],
            "secondaryAxisGroupByDateGranularity": [
                462
            ],
            "secondaryAxisGroupByFieldMetadataId": [
                625
            ],
            "secondaryAxisGroupBySubFieldName": [
                4
            ],
            "secondaryAxisManualSortOrder": [
                4
            ],
            "secondaryAxisOrderBy": [
                350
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
                382
            ],
            "formattedToRawLookup": [
                382
            ],
            "groupMode": [
                127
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
                128
            ],
            "series": [
                129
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
                382
            ],
            "objectMetadataId": [
                625
            ],
            "pageFilterValues": [
                468
            ],
            "widgetId": [
                625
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
                144
            ],
            "stripePublishableKey": [
                4
            ],
            "trialPeriods": [
                156
            ],
            "__typename": [
                4
            ]
        },
        "BillingApplicationConnectedAccountOwner": {
            "billingSubscriptionItemId": [
                625
            ],
            "connectedAccountCount": [
                2
            ],
            "userWorkspaceId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "BillingApplicationInclusion": {
            "applicationId": [
                625
            ],
            "applicationName": [
                4
            ],
            "billingSubscriptionItemId": [
                625
            ],
            "freeQuantity": [
                2
            ],
            "includedInPlanQuantity": [
                2
            ],
            "pricePer": [
                67
            ],
            "priceUniversalIdentifier": [
                4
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
                135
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
                625
            ],
            "stripeCustomerEmail": [
                4
            ],
            "userCreditsFallback": [
                736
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
                151
            ],
            "currentBillingSubscription": [
                151
            ],
            "hasPaymentMethod": [
                1
            ],
            "status": [
                595
            ],
            "__typename": [
                4
            ]
        },
        "BillingEntitlement": {
            "key": [
                139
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
                148
            ],
            "name": [
                4
            ],
            "prices": [
                145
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
                140
            ],
            "downgradePlanKeys": [
                144
            ],
            "isCheckoutDefault": [
                1
            ],
            "isSellable": [
                1
            ],
            "planKey": [
                144
            ],
            "resourceCreditProducts": [
                140
            ],
            "upgradePlanKeys": [
                144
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
                594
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
                148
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
                144
            ],
            "productKey": [
                147
            ],
            "__typename": [
                4
            ]
        },
        "BillingResourceCreditUsage": {
            "periodEnd": [
                250
            ],
            "periodStart": [
                250
            ],
            "productKey": [
                147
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
                153
            ],
            "cancelAt": [
                250
            ],
            "cancelAtPeriodEnd": [
                1
            ],
            "collectionMethod": [
                152
            ],
            "currency": [
                4
            ],
            "currentPeriodEnd": [
                250
            ],
            "hasUserCredits": [
                1
            ],
            "id": [
                625
            ],
            "interval": [
                594
            ],
            "metadata": [
                382
            ],
            "phases": [
                154
            ],
            "status": [
                595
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
                67
            ],
            "billingProduct": [
                146
            ],
            "creditAmount": [
                9
            ],
            "hasReachedCurrentPeriodCap": [
                1
            ],
            "id": [
                625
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
                155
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
                151
            ],
            "currentBillingSubscription": [
                151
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
                196
            ],
            "connectedAccountId": [
                625
            ],
            "contactAutoCreationPolicy": [
                160
            ],
            "createdAt": [
                250
            ],
            "excludePrivateEvents": [
                1
            ],
            "handle": [
                4
            ],
            "id": [
                625
            ],
            "isContactAutoCreationEnabled": [
                1
            ],
            "isSyncEnabled": [
                1
            ],
            "syncStage": [
                161
            ],
            "syncStageStartedAt": [
                250
            ],
            "syncStatus": [
                162
            ],
            "syncedAt": [
                250
            ],
            "throttleFailureCount": [
                9
            ],
            "updatedAt": [
                250
            ],
            "visibility": [
                163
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
                772
            ],
            "__typename": [
                4
            ]
        },
        "CalendarEventRecurrenceFrequency": {},
        "CalendarEventRecurrenceInput": {
            "daysOfWeek": [
                167
            ],
            "endDate": [
                4
            ],
            "endOccurrenceCount": [
                2
            ],
            "frequency": [
                165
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
                772
            ],
            "__typename": [
                4
            ]
        },
        "CallRecordingTranscriptConfiguration": {
            "configurationType": [
                772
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
                174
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
                772
            ],
            "__typename": [
                4
            ]
        },
        "ChatStreamCatchupChunks": {
            "chunks": [
                382
            ],
            "error": [
                180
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
                772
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
                442
            ],
            "modelFamilyLabel": [
                4
            ],
            "modelId": [
                4
            ],
            "nativeCapabilities": [
                444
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
                184
            ],
            "aiModelTiers": [
                186
            ],
            "aiModels": [
                185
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
                114
            ],
            "billing": [
                131
            ],
            "calendarBookingPageId": [
                4
            ],
            "canManageFeatureFlags": [
                1
            ],
            "captcha": [
                173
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
                188
            ],
            "publicFeatureFlags": [
                501
            ],
            "publicFunctionDomain": [
                4
            ],
            "sentry": [
                572
            ],
            "serverUrl": [
                4
            ],
            "signInPrefilled": [
                1
            ],
            "support": [
                596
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
                250
            ],
            "link": [
                4
            ],
            "startAt": [
                250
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
                625
            ],
            "availabilityCoreObjectName": [
                4
            ],
            "availabilityNativePageKey": [
                4
            ],
            "availabilityObjectMetadataId": [
                625
            ],
            "availabilityType": [
                191
            ],
            "conditionalAvailability": [
                382
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalPinned": [
                382
            ],
            "conditionalPinnedExpression": [
                4
            ],
            "coreWorkflowVersionId": [
                625
            ],
            "createdAt": [
                250
            ],
            "engineComponentKey": [
                287
            ],
            "frontComponent": [
                332
            ],
            "frontComponentId": [
                625
            ],
            "hotKeys": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                625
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
                625
            ],
            "pageLayoutId": [
                625
            ],
            "payload": [
                192
            ],
            "position": [
                9
            ],
            "shortLabel": [
                4
            ],
            "universalIdentifier": [
                625
            ],
            "updatedAt": [
                250
            ],
            "workflowVersionId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "CommandMenuItemAvailabilityType": {},
        "CommandMenuItemPayload": {
            "on_ObjectMetadataCommandMenuItemPayload": [
                454
            ],
            "on_PathCommandMenuItemPayload": [
                486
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
                81
            ],
            "files": [
                323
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
                625
            ],
            "providerName": [
                4
            ],
            "reconnectingConnectedAccountId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "ConnectedAccountPublicDTO": {
            "applicationId": [
                625
            ],
            "archivedAt": [
                250
            ],
            "authFailedAt": [
                250
            ],
            "authFailedReason": [
                4
            ],
            "connectionParameters": [
                503
            ],
            "connectionProviderId": [
                625
            ],
            "createdAt": [
                250
            ],
            "handle": [
                4
            ],
            "handleAliases": [
                4
            ],
            "id": [
                625
            ],
            "lastCredentialsRefreshedAt": [
                250
            ],
            "lastSignedInAt": [
                250
            ],
            "name": [
                4
            ],
            "provider": [
                4
            ],
            "scope": [
                197
            ],
            "scopes": [
                4
            ],
            "updatedAt": [
                250
            ],
            "userWorkspaceId": [
                625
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
                357
            ],
            "handle": [
                4
            ],
            "id": [
                625
            ],
            "provider": [
                4
            ],
            "userWorkspaceId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "ConnectionCheckResult": {
            "connectedAccountId": [
                625
            ],
            "result": [
                86
            ],
            "__typename": [
                4
            ]
        },
        "ConnectionCursor": {},
        "ConnectionParametersInput": {
            "connectionSecurity": [
                278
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
                625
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
                382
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
                382
            ],
            "roleId": [
                625
            ],
            "triggers": [
                382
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "CreateAppMessageChannelInput": {
            "connectedAccountId": [
                625
            ],
            "displayName": [
                4
            ],
            "handle": [
                4
            ],
            "messagingProviderUniversalIdentifier": [
                625
            ],
            "participantHandleFieldUniversalIdentifier": [
                625
            ],
            "visibility": [
                422
            ],
            "__typename": [
                4
            ]
        },
        "CreateApplicationFileUploadsResult": {
            "errors": [
                82
            ],
            "targets": [
                84
            ],
            "__typename": [
                4
            ]
        },
        "CreateApplicationRegistration": {
            "applicationRegistration": [
                103
            ],
            "clientSecret": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "CreateApplicationRegistrationBillingPriceInput": {
            "amountCents": [
                2
            ],
            "applicationRegistrationId": [
                4
            ],
            "freeQuantity": [
                2
            ],
            "label": [
                4
            ],
            "per": [
                67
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
                166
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
                625
            ],
            "availabilityType": [
                191
            ],
            "conditionalAvailability": [
                382
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalPinnedExpression": [
                4
            ],
            "coreWorkflowVersionId": [
                625
            ],
            "engineComponentKey": [
                287
            ],
            "frontComponentId": [
                625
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
                625
            ],
            "pageLayoutId": [
                625
            ],
            "payload": [
                382
            ],
            "position": [
                9
            ],
            "shortLabel": [
                4
            ],
            "workflowVersionId": [
                625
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
                416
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
                382
            ],
            "description": [
                4
            ],
            "formula": [
                382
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
                382
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                625
            ],
            "options": [
                382
            ],
            "relationCreationPayload": [
                382
            ],
            "settings": [
                382
            ],
            "type": [
                318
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
                625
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
                625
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
                220
            ],
            "indexType": [
                375
            ],
            "objectMetadataId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "CreateLogicFunctionFromSourceInput": {
            "cronTriggerSettings": [
                382
            ],
            "databaseEventTriggerSettings": [
                382
            ],
            "description": [
                4
            ],
            "httpRouteTriggerSettings": [
                382
            ],
            "id": [
                625
            ],
            "name": [
                4
            ],
            "serverRouteTriggerSettings": [
                382
            ],
            "source": [
                382
            ],
            "timeoutSeconds": [
                9
            ],
            "toolTriggerSettings": [
                382
            ],
            "universalIdentifier": [
                625
            ],
            "workflowActionTriggerSettings": [
                382
            ],
            "__typename": [
                4
            ]
        },
        "CreateMcpServerInput": {
            "connectionProviderId": [
                625
            ],
            "id": [
                625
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
                202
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "CreateNavigationMenuItemInput": {
            "agentChatChannelId": [
                625
            ],
            "agentId": [
                625
            ],
            "builtInSectionKey": [
                4
            ],
            "color": [
                4
            ],
            "conditionalAvailability": [
                382
            ],
            "folderId": [
                625
            ],
            "icon": [
                4
            ],
            "id": [
                625
            ],
            "inboxChannelId": [
                625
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
                625
            ],
            "parentId": [
                625
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                625
            ],
            "targetRecordId": [
                625
            ],
            "type": [
                446
            ],
            "userWorkspaceId": [
                625
            ],
            "viewId": [
                625
            ],
            "visibleItemLimit": [
                2
            ],
            "workflowId": [
                625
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
                382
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
                218
            ],
            "__typename": [
                4
            ]
        },
        "CreateOneIndexInput": {
            "index": [
                221
            ],
            "__typename": [
                4
            ]
        },
        "CreateOneObjectInput": {
            "object": [
                226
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
                625
            ],
            "type": [
                478
            ],
            "__typename": [
                4
            ]
        },
        "CreatePageLayoutTabInput": {
            "conditionalAvailability": [
                382
            ],
            "layoutMode": [
                477
            ],
            "pageLayoutId": [
                625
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
                382
            ],
            "configuration": [
                382
            ],
            "objectMetadataId": [
                625
            ],
            "pageLayoutTabId": [
                625
            ],
            "position": [
                382
            ],
            "title": [
                4
            ],
            "type": [
                773
            ],
            "__typename": [
                4
            ]
        },
        "CreateRelatedRecordPathInput": {
            "firstFieldMetadataId": [
                625
            ],
            "isInherent": [
                1
            ],
            "objectMetadataId": [
                625
            ],
            "secondFieldMetadataId": [
                625
            ],
            "thirdFieldMetadataId": [
                625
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
                625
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
                629
            ],
            "__typename": [
                4
            ]
        },
        "CreateUsageLimitInput": {
            "burstValue": [
                130
            ],
            "limitKind": [
                4
            ],
            "limitValue": [
                130
            ],
            "operationType": [
                723
            ],
            "periodCount": [
                2
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                730
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                732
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
                625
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFieldGroupInput": {
            "id": [
                625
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
                625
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
                382
            ],
            "fieldMetadataId": [
                625
            ],
            "id": [
                625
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
                756
            ],
            "relationTargetFieldMetadataId": [
                625
            ],
            "size": [
                9
            ],
            "viewFieldGroupId": [
                625
            ],
            "viewId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFilterGroupInput": {
            "id": [
                625
            ],
            "logicalOperator": [
                761
            ],
            "parentViewFilterGroupId": [
                625
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "viewId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFilterInput": {
            "fieldMetadataId": [
                625
            ],
            "id": [
                625
            ],
            "operand": [
                762
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                625
            ],
            "subFieldName": [
                4
            ],
            "value": [
                382
            ],
            "viewFilterGroupId": [
                625
            ],
            "viewId": [
                625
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
                625
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "viewId": [
                625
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
                625
            ],
            "calendarFieldMetadataId": [
                625
            ],
            "calendarLayout": [
                747
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                625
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
                625
            ],
            "kanbanColumnWidth": [
                2
            ],
            "key": [
                764
            ],
            "listPinnedFieldMetadataId": [
                625
            ],
            "mainGroupByFieldMetadataId": [
                625
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                625
            ],
            "openRecordIn": [
                765
            ],
            "position": [
                9
            ],
            "presetFilter": [
                766
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                769
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewSortInput": {
            "direction": [
                768
            ],
            "fieldMetadataId": [
                625
            ],
            "id": [
                625
            ],
            "relationTargetFieldMetadataId": [
                625
            ],
            "subFieldName": [
                4
            ],
            "viewId": [
                625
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
                625
            ],
            "operations": [
                4
            ],
            "roleId": [
                625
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
                723
            ],
            "resource": [
                730
            ],
            "__typename": [
                4
            ]
        },
        "CursorPaging": {
            "after": [
                200
            ],
            "before": [
                200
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
        "DeleteApplicationRegistrationBillingPriceInput": {
            "applicationRegistrationId": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "DeleteApprovedAccessDomainInput": {
            "id": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneFieldInput": {
            "id": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneIndexInput": {
            "id": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneObjectInput": {
            "id": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "DeleteSso": {
            "identityProviderId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "DeleteSsoInput": {
            "identityProviderId": [
                625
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewFieldInput": {
            "id": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewFilterInput": {
            "id": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewGroupInput": {
            "id": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewSortInput": {
            "id": [
                625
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
                625
            ],
            "name": [
                335
            ],
            "userEmail": [
                4
            ],
            "userWorkspaceId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFieldGroupInput": {
            "id": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFieldInput": {
            "id": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFilterInput": {
            "id": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewGroupInput": {
            "id": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewSortInput": {
            "id": [
                625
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
                625
            ],
            "isCustomDomainEnabled": [
                1
            ],
            "records": [
                271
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
                625
            ],
            "pageLayoutId": [
                625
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
                625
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
                625
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                553
            ],
            "type": [
                352
            ],
            "__typename": [
                4
            ]
        },
        "EditSsoInput": {
            "id": [
                625
            ],
            "status": [
                553
            ],
            "__typename": [
                4
            ]
        },
        "EmailAccountConnectionParameters": {
            "CALDAV": [
                201
            ],
            "IMAP": [
                201
            ],
            "SMTP": [
                201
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
                772
            ],
            "__typename": [
                4
            ]
        },
        "EmailingDomain": {
            "createdAt": [
                250
            ],
            "domain": [
                4
            ],
            "id": [
                625
            ],
            "status": [
                282
            ],
            "tenantStatus": [
                283
            ],
            "unsubscribeHostnameStatus": [
                627
            ],
            "updatedAt": [
                250
            ],
            "verificationRecords": [
                742
            ],
            "verifiedAt": [
                250
            ],
            "__typename": [
                4
            ]
        },
        "EmailingDomainStatus": {},
        "EmailingDomainTenantStatus": {},
        "EmailsConfiguration": {
            "configurationType": [
                772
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
                382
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
                382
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
                382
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
                289
            ],
            "limiter": [
                292
            ],
            "logicFunctionUniversalIdentifier": [
                4
            ],
            "payloads": [
                382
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
                294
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
                250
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
                250
            ],
            "currentPeriodEnd": [
                250
            ],
            "expiresAt": [
                250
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
                250
            ],
            "start": [
                250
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
                299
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
                297
            ],
            "eventType": [
                4
            ],
            "fieldFilters": [
                298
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
                300
            ],
            "first": [
                2
            ],
            "table": [
                305
            ],
            "__typename": [
                4
            ]
        },
        "EventLogQueryResult": {
            "pageInfo": [
                301
            ],
            "records": [
                304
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
                382
            ],
            "recordId": [
                4
            ],
            "timestamp": [
                250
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
                625
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                625
            ],
            "label": [
                4
            ],
            "name": [
                4
            ],
            "schema": [
                382
            ],
            "universalIdentifier": [
                625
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
                431
            ],
            "objectRecordEventsWithQueryIds": [
                461
            ],
            "queueJobEvents": [
                385
            ],
            "__typename": [
                4
            ]
        },
        "ExecuteOneLogicFunctionInput": {
            "id": [
                625
            ],
            "payload": [
                382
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
                382
            ],
            "__typename": [
                4
            ]
        },
        "FeatureFlag": {
            "key": [
                311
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
                625
            ],
            "createdAt": [
                250
            ],
            "defaultValue": [
                382
            ],
            "description": [
                4
            ],
            "disabledFieldPermissionActions": [
                4
            ],
            "formula": [
                382
            ],
            "icon": [
                4
            ],
            "id": [
                625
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
                625
            ],
            "morphRelations": [
                522
            ],
            "name": [
                4
            ],
            "object": [
                448
            ],
            "objectMetadataId": [
                625
            ],
            "options": [
                382
            ],
            "relation": [
                522
            ],
            "settings": [
                382
            ],
            "type": [
                318
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                250
            ],
            "__typename": [
                4
            ]
        },
        "FieldConfiguration": {
            "configurationType": [
                772
            ],
            "fieldDisplayMode": [
                315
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
                316
            ],
            "pageInfo": [
                469
            ],
            "__typename": [
                4
            ]
        },
        "FieldDisplayMode": {},
        "FieldEdge": {
            "cursor": [
                200
            ],
            "node": [
                312
            ],
            "__typename": [
                4
            ]
        },
        "FieldFilter": {
            "and": [
                317
            ],
            "id": [
                626
            ],
            "isActive": [
                158
            ],
            "isSystem": [
                158
            ],
            "isUIEditable": [
                158
            ],
            "isUIReadOnly": [
                158
            ],
            "objectMetadataId": [
                626
            ],
            "or": [
                317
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
                625
            ],
            "id": [
                625
            ],
            "objectMetadataId": [
                625
            ],
            "roleId": [
                625
            ],
            "rowLevelPermissionPredicateGroupId": [
                625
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
                625
            ],
            "objectMetadataId": [
                625
            ],
            "rowLevelPermissionPredicateGroupId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "FieldRichTextConfiguration": {
            "configurationType": [
                772
            ],
            "__typename": [
                4
            ]
        },
        "FieldsConfiguration": {
            "configurationType": [
                772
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
                250
            ],
            "id": [
                625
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
                625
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
                250
            ],
            "fileId": [
                625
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
                250
            ],
            "id": [
                625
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
                772
            ],
            "__typename": [
                4
            ]
        },
        "FindAvailableSSOIDP": {
            "id": [
                625
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                553
            ],
            "type": [
                352
            ],
            "workspace": [
                794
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
                429
            ],
            "searchTerm": [
                4
            ],
            "unsubscribeTopicId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "FormFieldConfiguration": {
            "configurationType": [
                772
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
                354
            ],
            "applicationId": [
                625
            ],
            "applicationName": [
                4
            ],
            "applicationTokenPair": [
                108
            ],
            "applicationVariables": [
                382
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
                250
            ],
            "description": [
                4
            ],
            "frontComponentSharedDependenciesChecksum": [
                4
            ],
            "id": [
                625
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
                625
            ],
            "updatedAt": [
                250
            ],
            "usesSdkClient": [
                1
            ],
            "widgetAvailability": [
                334
            ],
            "__typename": [
                4
            ]
        },
        "FrontComponentConfiguration": {
            "configurationType": [
                772
            ],
            "frontComponentId": [
                625
            ],
            "headerCommandMenuItemUniversalIdentifiers": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "FrontComponentWidgetAvailability": {
            "objectMetadataId": [
                625
            ],
            "pageLayoutType": [
                478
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
                546
            ],
            "instructions": [
                4
            ],
            "modelId": [
                4
            ],
            "responseFormat": [
                382
            ],
            "runId": [
                625
            ],
            "scope": [
                382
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
                382
            ],
            "runId": [
                625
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
                625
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
                625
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
                625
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
                342
            ],
            "isHidden": [
                1
            ],
            "selectedStepActionKey": [
                342
            ],
            "snoozedUntil": [
                4
            ],
            "steps": [
                343
            ],
            "__typename": [
                4
            ]
        },
        "GettingStartedStepActionKey": {},
        "GettingStartedStepDefinition": {
            "actionKey": [
                342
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
                344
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
                347
            ],
            "stepActionKey": [
                342
            ],
            "trigger": [
                348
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
                774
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
                625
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
                772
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
                358
            ],
            "IMAP": [
                358
            ],
            "SMTP": [
                358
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
                278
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
                115
            ],
            "workspace": [
                798
            ],
            "__typename": [
                4
            ]
        },
        "InboxAttention": {
            "channels": [
                364
            ],
            "directMessages": [
                365
            ],
            "total": [
                361
            ],
            "triage": [
                361
            ],
            "triageCounts": [
                370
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
                362
            ],
            "__typename": [
                4
            ]
        },
        "InboxAttentionLevel": {},
        "InboxAttentionPreferences": {
            "member": [
                366
            ],
            "__typename": [
                4
            ]
        },
        "InboxChannelAttention": {
            "channelId": [
                625
            ],
            "count": [
                2
            ],
            "level": [
                362
            ],
            "__typename": [
                4
            ]
        },
        "InboxDirectMessageAttention": {
            "level": [
                362
            ],
            "threadId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "InboxPreference": {
            "badge": [
                362
            ],
            "key": [
                368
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
                362
            ],
            "key": [
                368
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
                625
            ],
            "threadId": [
                625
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
                625
            ],
            "createdAt": [
                250
            ],
            "id": [
                625
            ],
            "indexFieldMetadataList": [
                373
            ],
            "indexType": [
                375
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
                250
            ],
            "__typename": [
                4
            ]
        },
        "IndexEdge": {
            "cursor": [
                200
            ],
            "node": [
                371
            ],
            "__typename": [
                4
            ]
        },
        "IndexField": {
            "createdAt": [
                250
            ],
            "fieldMetadataId": [
                625
            ],
            "id": [
                625
            ],
            "order": [
                9
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                250
            ],
            "__typename": [
                4
            ]
        },
        "IndexFilter": {
            "and": [
                374
            ],
            "id": [
                626
            ],
            "isCustom": [
                158
            ],
            "or": [
                374
            ],
            "__typename": [
                4
            ]
        },
        "IndexType": {},
        "IngestAppMessagesInput": {
            "messageChannelId": [
                625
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
                378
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
                625
            ],
            "messageThreadId": [
                625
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
                384
            ],
            "__typename": [
                4
            ]
        },
        "LineChartConfiguration": {
            "aggregateFieldMetadataId": [
                625
            ],
            "aggregateOperation": [
                32
            ],
            "axisNameDisplay": [
                123
            ],
            "color": [
                4
            ],
            "configurationType": [
                772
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
                382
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
                177
            ],
            "omitNullValues": [
                1
            ],
            "primaryAxisDateGranularity": [
                462
            ],
            "primaryAxisGroupByFieldMetadataId": [
                625
            ],
            "primaryAxisGroupBySubFieldName": [
                4
            ],
            "primaryAxisManualSortOrder": [
                4
            ],
            "primaryAxisOrderBy": [
                350
            ],
            "rangeMax": [
                9
            ],
            "rangeMin": [
                9
            ],
            "secondaryAxisGroupByDateGranularity": [
                462
            ],
            "secondaryAxisGroupByFieldMetadataId": [
                625
            ],
            "secondaryAxisGroupBySubFieldName": [
                4
            ],
            "secondaryAxisManualSortOrder": [
                4
            ],
            "secondaryAxisOrderBy": [
                350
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
                382
            ],
            "hasTooManyGroups": [
                1
            ],
            "series": [
                390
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
                382
            ],
            "objectMetadataId": [
                625
            ],
            "pageFilterValues": [
                468
            ],
            "widgetId": [
                625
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
                389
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
                197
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "ListAppMessageFoldersInput": {
            "messageChannelId": [
                625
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
                625
            ],
            "canRunOnDemand": [
                1
            ],
            "createdAt": [
                250
            ],
            "cronTriggerSettings": [
                382
            ],
            "databaseEventTriggerSettings": [
                382
            ],
            "description": [
                4
            ],
            "executionMode": [
                396
            ],
            "handlerName": [
                4
            ],
            "httpRouteTriggerSettings": [
                382
            ],
            "id": [
                625
            ],
            "name": [
                4
            ],
            "runtime": [
                4
            ],
            "serverRouteTriggerSettings": [
                382
            ],
            "sourceHandlerPath": [
                4
            ],
            "timeoutSeconds": [
                9
            ],
            "toolTriggerSettings": [
                382
            ],
            "universalIdentifier": [
                625
            ],
            "updatedAt": [
                250
            ],
            "workflowActionTriggerSettings": [
                382
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionExecutionMode": {},
        "LogicFunctionExecutionResult": {
            "data": [
                382
            ],
            "duration": [
                9
            ],
            "error": [
                382
            ],
            "logs": [
                4
            ],
            "status": [
                398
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionLogsInput": {
            "applicationId": [
                625
            ],
            "applicationUniversalIdentifier": [
                625
            ],
            "id": [
                625
            ],
            "name": [
                4
            ],
            "universalIdentifier": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "LoginToken": {
            "loginToken": [
                115
            ],
            "__typename": [
                4
            ]
        },
        "MarkAppChannelThreadAsReadInput": {
            "messageChannelId": [
                625
            ],
            "messageThreadId": [
                625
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
                73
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
                382
            ],
            "name": [
                4
            ],
            "objects": [
                406
            ],
            "planPriceInclusions": [
                101
            ],
            "pricingDescription": [
                4
            ],
            "requestedCapabilities": [
                4
            ],
            "requestedIframeMediaPermissions": [
                354
            ],
            "roles": [
                407
            ],
            "screenshots": [
                4
            ],
            "sourcePackage": [
                4
            ],
            "sourceType": [
                104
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
            "applicationPermissions": [
                408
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
                409
            ],
            "icon": [
                4
            ],
            "label": [
                4
            ],
            "objectPermissions": [
                410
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
        "MarketplaceAppRoleApplicationPermission": {
            "applicationUniversalIdentifier": [
                4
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
                625
            ],
            "connectionProviderId": [
                625
            ],
            "createdAt": [
                250
            ],
            "id": [
                625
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
                202
            ],
            "tools": [
                412
            ],
            "toolsSyncError": [
                4
            ],
            "toolsSyncedAt": [
                250
            ],
            "updatedAt": [
                250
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
                382
            ],
            "description": [
                4
            ],
            "inputSchema": [
                382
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
                772
            ],
            "__typename": [
                4
            ]
        },
        "MessageCampaignDetailsConfiguration": {
            "configurationType": [
                772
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
                196
            ],
            "connectedAccountId": [
                625
            ],
            "contactAutoCreationPolicy": [
                417
            ],
            "createdAt": [
                250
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
                625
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
                424
            ],
            "messagingProviderUniversalIdentifier": [
                625
            ],
            "participantHandleFieldUniversalIdentifier": [
                625
            ],
            "pendingGroupEmailsAction": [
                418
            ],
            "syncStage": [
                419
            ],
            "syncStageStartedAt": [
                250
            ],
            "syncStatus": [
                420
            ],
            "syncedAt": [
                250
            ],
            "throttleFailureCount": [
                9
            ],
            "throttleRetryAfter": [
                250
            ],
            "type": [
                421
            ],
            "updatedAt": [
                250
            ],
            "visibility": [
                422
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
                250
            ],
            "externalId": [
                4
            ],
            "id": [
                625
            ],
            "isSentFolder": [
                1
            ],
            "isSynced": [
                1
            ],
            "messageChannelId": [
                625
            ],
            "name": [
                4
            ],
            "parentFolderId": [
                4
            ],
            "pendingSyncAction": [
                425
            ],
            "updatedAt": [
                250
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
                250
            ],
            "emailAddress": [
                4
            ],
            "id": [
                625
            ],
            "reason": [
                429
            ],
            "source": [
                430
            ],
            "unsubscribeTopicId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "MessageSuppressionList": {
            "records": [
                427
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
                460
            ],
            "recordId": [
                4
            ],
            "type": [
                432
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
                250
            ],
            "id": [
                625
            ],
            "sharedWithRoleId": [
                625
            ],
            "sharedWithUserWorkspaceId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "MetadataSharingDTO": {
            "shares": [
                433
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
                625
            ],
            "property": [
                4
            ],
            "provenance": [
                437
            ],
            "recordId": [
                625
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
                625
            ],
            "locale": [
                4
            ],
            "objectMetadataId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "MinimalMetadata": {
            "collectionHashes": [
                189
            ],
            "objectMetadataItems": [
                440
            ],
            "views": [
                441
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
                625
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
                625
            ],
            "isActive": [
                1
            ],
            "isPrivate": [
                1
            ],
            "key": [
                764
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                625
            ],
            "position": [
                9
            ],
            "type": [
                769
            ],
            "universalIdentifier": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "ModelFamily": {},
        "Mutation": {
            "activateSkill": [
                586,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "activateWorkspace": [
                778,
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
                        625,
                        "UUID!"
                    ]
                }
            ],
            "addAgentChatThreadParticipants": [
                625,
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
                        625,
                        "UUID!"
                    ],
                    "approvedIframeMediaPermissions": [
                        355,
                        "[IframeMediaPermissionInput!]!"
                    ]
                }
            ],
            "approveApplicationPendingPermissions": [
                58,
                {
                    "applicationId": [
                        625,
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
                        112,
                        "ArchiveInboxThreadInput!"
                    ]
                }
            ],
            "assignAgentChatThread": [
                1,
                {
                    "assigneeWorkspaceMemberId": [
                        625
                    ],
                    "threadId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToAgent": [
                1,
                {
                    "agentId": [
                        625,
                        "UUID!"
                    ],
                    "roleId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToApiKey": [
                1,
                {
                    "apiKeyId": [
                        625,
                        "UUID!"
                    ],
                    "roleId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "attachRecordToInboxThread": [
                1,
                {
                    "input": [
                        369,
                        "InboxThreadRecordInput!"
                    ]
                }
            ],
            "authorizeApp": [
                118,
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
                172,
                {
                    "input": [
                        171,
                        "CancelMessageCampaignInput!"
                    ]
                }
            ],
            "cancelSwitchBillingInterval": [
                157
            ],
            "cancelSwitchBillingPlan": [
                157
            ],
            "cancelSwitchResourceCreditPrice": [
                157
            ],
            "checkCustomDomainValidRecords": [
                272
            ],
            "checkPublicDomainValidRecords": [
                272,
                {
                    "domain": [
                        4,
                        "String!"
                    ]
                }
            ],
            "checkoutSession": [
                150,
                {
                    "plan": [
                        144,
                        "BillingPlanKey!"
                    ],
                    "recurringInterval": [
                        594,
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
                103,
                {
                    "applicationRegistrationId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeAppTarballUpload": [
                103,
                {
                    "fileId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "completeApplicationFileUploads": [
                194,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "fileIds": [
                        625,
                        "[UUID!]!"
                    ]
                }
            ],
            "completeFileUpload": [
                327,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeNewWorkspaceLogoUpload": [
                327,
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
                327,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeWorkspaceMemberProfilePictureUpload": [
                327,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "connectApplicationWithApiKey": [
                625,
                {
                    "input": [
                        195,
                        "ConnectApplicationWithApiKeyInput!"
                    ]
                }
            ],
            "createAgentChatChannel": [
                8,
                {
                    "input": [
                        203,
                        "CreateAgentChatChannelInput!"
                    ]
                }
            ],
            "createApiKey": [
                48,
                {
                    "input": [
                        205,
                        "CreateApiKeyInput!"
                    ]
                }
            ],
            "createAppMessageChannel": [
                416,
                {
                    "input": [
                        206,
                        "CreateAppMessageChannelInput!"
                    ]
                }
            ],
            "createApplicationFileUploads": [
                207,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "files": [
                        83,
                        "[ApplicationFileUploadRequestInput!]!"
                    ]
                }
            ],
            "createApplicationRegistration": [
                208,
                {
                    "input": [
                        210,
                        "CreateApplicationRegistrationInput!"
                    ]
                }
            ],
            "createApplicationRegistrationBillingPrice": [
                103,
                {
                    "input": [
                        209,
                        "CreateApplicationRegistrationBillingPriceInput!"
                    ]
                }
            ],
            "createApprovedAccessDomain": [
                111,
                {
                    "input": [
                        211,
                        "CreateApprovedAccessDomainInput!"
                    ]
                }
            ],
            "createBillingPaymentMethodSetupIntent": [
                142
            ],
            "createCalendarEvent": [
                213,
                {
                    "input": [
                        212,
                        "CreateCalendarEventInput!"
                    ]
                }
            ],
            "createChatThread": [
                18,
                {
                    "channelId": [
                        625
                    ]
                }
            ],
            "createCommandMenuItem": [
                190,
                {
                    "input": [
                        214,
                        "CreateCommandMenuItemInput!"
                    ]
                }
            ],
            "createDevelopmentApplication": [
                270,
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
                216,
                {
                    "input": [
                        215,
                        "CreateEmailGroupChannelInput!"
                    ]
                }
            ],
            "createEmailingDomain": [
                281,
                {
                    "input": [
                        217,
                        "CreateEmailingDomainInput!"
                    ]
                }
            ],
            "createFileUpload": [
                326,
                {
                    "fieldMetadataId": [
                        4
                    ],
                    "fieldMetadataUniversalIdentifier": [
                        4
                    ],
                    "fileFolder": [
                        325,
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
                332,
                {
                    "input": [
                        219,
                        "CreateFrontComponentInput!"
                    ]
                }
            ],
            "createManyNavigationMenuItems": [
                445,
                {
                    "inputs": [
                        225,
                        "[CreateNavigationMenuItemInput!]!"
                    ]
                }
            ],
            "createManyViewFieldGroups": [
                750,
                {
                    "inputs": [
                        239,
                        "[CreateViewFieldGroupInput!]!"
                    ]
                }
            ],
            "createManyViewFields": [
                749,
                {
                    "inputs": [
                        240,
                        "[CreateViewFieldInput!]!"
                    ]
                }
            ],
            "createManyViewGroups": [
                763,
                {
                    "inputs": [
                        243,
                        "[CreateViewGroupInput!]!"
                    ]
                }
            ],
            "createMcpServer": [
                411,
                {
                    "input": [
                        223,
                        "CreateMcpServerInput!"
                    ]
                }
            ],
            "createMessageSuppression": [
                427,
                {
                    "input": [
                        224,
                        "CreateMessageSuppressionInput!"
                    ]
                }
            ],
            "createNavigationMenuItem": [
                445,
                {
                    "input": [
                        225,
                        "CreateNavigationMenuItemInput!"
                    ]
                }
            ],
            "createNewWorkspaceLogoUpload": [
                326,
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
                581,
                {
                    "input": [
                        579,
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
                        625,
                        "UUID!"
                    ],
                    "properties": [
                        382
                    ],
                    "recordId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "createOneAgent": [
                7,
                {
                    "input": [
                        204,
                        "CreateAgentInput!"
                    ]
                }
            ],
            "createOneField": [
                312,
                {
                    "input": [
                        227,
                        "CreateOneFieldMetadataInput!"
                    ]
                }
            ],
            "createOneIndex": [
                371,
                {
                    "input": [
                        228,
                        "CreateOneIndexInput!"
                    ]
                }
            ],
            "createOneLogicFunction": [
                395,
                {
                    "input": [
                        222,
                        "CreateLogicFunctionFromSourceInput!"
                    ]
                }
            ],
            "createOneObject": [
                448,
                {
                    "input": [
                        229,
                        "CreateOneObjectInput!"
                    ]
                }
            ],
            "createOneRole": [
                529,
                {
                    "createRoleInput": [
                        234,
                        "CreateRoleInput!"
                    ]
                }
            ],
            "createPageLayout": [
                470,
                {
                    "input": [
                        230,
                        "CreatePageLayoutInput!"
                    ]
                }
            ],
            "createPageLayoutTab": [
                476,
                {
                    "input": [
                        231,
                        "CreatePageLayoutTabInput!"
                    ]
                }
            ],
            "createPageLayoutWidget": [
                479,
                {
                    "input": [
                        232,
                        "CreatePageLayoutWidgetInput!"
                    ]
                }
            ],
            "createPublicDomain": [
                500,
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
                521,
                {
                    "input": [
                        233,
                        "CreateRelatedRecordPathInput!"
                    ]
                }
            ],
            "createSAMLIdentityProvider": [
                581,
                {
                    "input": [
                        580,
                        "SetupSAMLSsoInput!"
                    ]
                }
            ],
            "createSkill": [
                586,
                {
                    "input": [
                        235,
                        "CreateSkillInput!"
                    ]
                }
            ],
            "createSubscriptionPaymentIntent": [
                142,
                {
                    "idempotencyKey": [
                        4,
                        "String!"
                    ],
                    "plan": [
                        144,
                        "BillingPlanKey!"
                    ],
                    "recurringInterval": [
                        594,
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
                628,
                {
                    "input": [
                        236,
                        "CreateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "createUsageLimit": [
                721,
                {
                    "input": [
                        237,
                        "CreateUsageLimitInput!"
                    ]
                }
            ],
            "createValidationRule": [
                741,
                {
                    "input": [
                        238,
                        "CreateValidationRuleInput!"
                    ]
                }
            ],
            "createView": [
                746,
                {
                    "input": [
                        244,
                        "CreateViewInput!"
                    ]
                }
            ],
            "createViewField": [
                749,
                {
                    "input": [
                        240,
                        "CreateViewFieldInput!"
                    ]
                }
            ],
            "createViewFieldGroup": [
                750,
                {
                    "input": [
                        239,
                        "CreateViewFieldGroupInput!"
                    ]
                }
            ],
            "createViewFilter": [
                759,
                {
                    "input": [
                        242,
                        "CreateViewFilterInput!"
                    ]
                }
            ],
            "createViewFilterGroup": [
                760,
                {
                    "input": [
                        241,
                        "CreateViewFilterGroupInput!"
                    ]
                }
            ],
            "createViewGroup": [
                763,
                {
                    "input": [
                        243,
                        "CreateViewGroupInput!"
                    ]
                }
            ],
            "createViewSort": [
                767,
                {
                    "input": [
                        245,
                        "CreateViewSortInput!"
                    ]
                }
            ],
            "createWebhook": [
                770,
                {
                    "input": [
                        246,
                        "CreateWebhookInput!"
                    ]
                }
            ],
            "deactivateSkill": [
                586,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "deleteAgentChatChannel": [
                1,
                {
                    "channelId": [
                        625,
                        "UUID!"
                    ],
                    "destinationChannelId": [
                        625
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
                416,
                {
                    "id": [
                        625,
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
            "deleteApplicationRegistrationBillingPrice": [
                103,
                {
                    "input": [
                        251,
                        "DeleteApplicationRegistrationBillingPriceInput!"
                    ]
                }
            ],
            "deleteApprovedAccessDomain": [
                1,
                {
                    "input": [
                        252,
                        "DeleteApprovedAccessDomainInput!"
                    ]
                }
            ],
            "deleteCommandMenuItem": [
                190,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "deleteConnectedAccount": [
                196,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "deleteCurrentWorkspace": [
                778
            ],
            "deleteEmailGroupChannel": [
                416,
                {
                    "id": [
                        625,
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
                332,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "deleteManyNavigationMenuItems": [
                445,
                {
                    "ids": [
                        625,
                        "[UUID!]!"
                    ]
                }
            ],
            "deleteMcpServer": [
                411,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "deleteMessageSuppression": [
                1,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "deleteNavigationMenuItem": [
                445,
                {
                    "id": [
                        625,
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
                312,
                {
                    "input": [
                        253,
                        "DeleteOneFieldInput!"
                    ]
                }
            ],
            "deleteOneIndex": [
                371,
                {
                    "input": [
                        254,
                        "DeleteOneIndexInput!"
                    ]
                }
            ],
            "deleteOneLogicFunction": [
                395,
                {
                    "input": [
                        399,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "deleteOneObject": [
                448,
                {
                    "input": [
                        255,
                        "DeleteOneObjectInput!"
                    ]
                }
            ],
            "deleteOneRole": [
                4,
                {
                    "roleId": [
                        625,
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
                        625,
                        "UUID!"
                    ]
                }
            ],
            "deleteRelatedRecordPath": [
                521,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "deleteSSOIdentityProvider": [
                256,
                {
                    "input": [
                        257,
                        "DeleteSsoInput!"
                    ]
                }
            ],
            "deleteSkill": [
                586,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "deleteTwoFactorAuthenticationMethod": [
                258,
                {
                    "twoFactorAuthenticationMethodId": [
                        625,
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
                        625,
                        "UUID!"
                    ]
                }
            ],
            "deleteUser": [
                734
            ],
            "deleteUserFromWorkspace": [
                738,
                {
                    "workspaceMemberIdToDelete": [
                        4,
                        "String!"
                    ]
                }
            ],
            "deleteValidationRule": [
                741,
                {
                    "id": [
                        625,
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
                749,
                {
                    "input": [
                        260,
                        "DeleteViewFieldInput!"
                    ]
                }
            ],
            "deleteViewFieldGroup": [
                750,
                {
                    "input": [
                        259,
                        "DeleteViewFieldGroupInput!"
                    ]
                }
            ],
            "deleteViewFilter": [
                759,
                {
                    "input": [
                        261,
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
                763,
                {
                    "input": [
                        262,
                        "DeleteViewGroupInput!"
                    ]
                }
            ],
            "deleteViewSort": [
                1,
                {
                    "input": [
                        263,
                        "DeleteViewSortInput!"
                    ]
                }
            ],
            "deleteWebhook": [
                770,
                {
                    "id": [
                        625,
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
                749,
                {
                    "input": [
                        266,
                        "DestroyViewFieldInput!"
                    ]
                }
            ],
            "destroyViewFieldGroup": [
                750,
                {
                    "input": [
                        265,
                        "DestroyViewFieldGroupInput!"
                    ]
                }
            ],
            "destroyViewFilter": [
                759,
                {
                    "input": [
                        267,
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
                763,
                {
                    "input": [
                        268,
                        "DestroyViewGroupInput!"
                    ]
                }
            ],
            "destroyViewSort": [
                1,
                {
                    "input": [
                        269,
                        "DestroyViewSortInput!"
                    ]
                }
            ],
            "detachRecordFromInboxThread": [
                1,
                {
                    "input": [
                        369,
                        "InboxThreadRecordInput!"
                    ]
                }
            ],
            "disconnectConnectedAccount": [
                196,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "duplicateDashboard": [
                273,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "duplicateMessageList": [
                274,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "editSSOIdentityProvider": [
                275,
                {
                    "input": [
                        276,
                        "EditSsoInput!"
                    ]
                }
            ],
            "emailPasswordResetLink": [
                279,
                {
                    "captchaToken": [
                        4
                    ],
                    "email": [
                        4,
                        "String!"
                    ],
                    "workspaceId": [
                        625
                    ]
                }
            ],
            "emitAppEvent": [
                286,
                {
                    "input": [
                        285,
                        "EmitAppEventInput!"
                    ]
                }
            ],
            "endSubscriptionTrialPeriod": [
                137
            ],
            "enqueueJob": [
                290,
                {
                    "input": [
                        288,
                        "EnqueueJobInput!"
                    ]
                }
            ],
            "enqueueJobs": [
                293,
                {
                    "input": [
                        291,
                        "EnqueueJobsInput!"
                    ]
                }
            ],
            "enrichWorkspaceCompany": [
                782
            ],
            "executeOneLogicFunction": [
                397,
                {
                    "input": [
                        308,
                        "ExecuteOneLogicFunctionInput!"
                    ]
                }
            ],
            "generate": [
                337,
                {
                    "input": [
                        336,
                        "GenerateInput!"
                    ]
                }
            ],
            "generateApiKeyToken": [
                50,
                {
                    "apiKeyId": [
                        625,
                        "UUID!"
                    ],
                    "expiresAt": [
                        4,
                        "String!"
                    ]
                }
            ],
            "generateFrontComponentApplicationTokenPair": [
                108,
                {
                    "applicationId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "generatePlaygroundToken": [
                115
            ],
            "generateTransientToken": [
                606
            ],
            "generateTwoFactorAuthenticationBackupCodes": [
                620,
                {
                    "otp": [
                        4
                    ]
                }
            ],
            "generateTwoFactorAuthenticationRecoveryCode": [
                622,
                {
                    "otp": [
                        4
                    ],
                    "userId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "getAuthTokensFromLoginToken": [
                117,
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
                117,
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
                117,
                {
                    "ssoExchangeToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getAuthTokensFromTwoFactorAuthenticationRecoveryCode": [
                623,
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
                339,
                {
                    "input": [
                        340,
                        "GetAuthorizationUrlForSSOInput!"
                    ]
                }
            ],
            "getLoginTokenFromCredentials": [
                402,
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
                465
            ],
            "grantApplicationCapabilities": [
                68,
                {
                    "input": [
                        349,
                        "GrantApplicationCapabilitiesInput!"
                    ]
                }
            ],
            "impersonate": [
                359,
                {
                    "userId": [
                        625,
                        "UUID!"
                    ],
                    "workspaceId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "ingestAppMessages": [
                377,
                {
                    "input": [
                        376,
                        "IngestAppMessagesInput!"
                    ]
                }
            ],
            "initiateOTPProvisioning": [
                379,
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
                379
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
                        625,
                        "UUID!"
                    ]
                }
            ],
            "markAppChannelThreadAsRead": [
                1,
                {
                    "input": [
                        403,
                        "MarkAppChannelThreadAsReadInput!"
                    ]
                }
            ],
            "moveAgentChatThreadToChannel": [
                1,
                {
                    "channelId": [
                        625
                    ],
                    "threadId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "openDirectMessage": [
                625,
                {
                    "workspaceMemberId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "prepareGettingStartedWorkflow": [
                345,
                {
                    "stepActionKey": [
                        342,
                        "GettingStartedStepActionKey!"
                    ]
                }
            ],
            "purchaseCreditOneTimeTopUp": [
                134,
                {
                    "creditAmount": [
                        2,
                        "Int!"
                    ],
                    "idempotencyKey": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "refreshEnterpriseValidityToken": [
                1
            ],
            "releaseEnterpriseServerBinding": [
                295
            ],
            "removeAgentChatMessageReaction": [
                25,
                {
                    "emoji": [
                        4,
                        "String!"
                    ],
                    "messageId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "removeMetadataShare": [
                434,
                {
                    "metadata": [
                        582,
                        "ShareableMetadataInput!"
                    ],
                    "sharedWithRoleId": [
                        625
                    ],
                    "sharedWithUserWorkspaceId": [
                        625
                    ]
                }
            ],
            "removeQueryFromEventStream": [
                1,
                {
                    "input": [
                        524,
                        "RemoveQueryFromEventStreamInput!"
                    ]
                }
            ],
            "removeRecordShare": [
                516,
                {
                    "principal": [
                        513,
                        "RecordSharePrincipalInput!"
                    ],
                    "target": [
                        520,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "removeRoleFromAgent": [
                1,
                {
                    "agentId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "renewApplicationToken": [
                108,
                {
                    "applicationRefreshToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "renewToken": [
                117,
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
                        625,
                        "UUID!"
                    ]
                }
            ],
            "reportAppConnectionAuthFailure": [
                1,
                {
                    "input": [
                        525,
                        "ReportAppConnectionAuthFailureInput!"
                    ]
                }
            ],
            "resendEmailVerificationToken": [
                526,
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
                568,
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
                190,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "resetNavigationMenuHomeToDefault": [
                445
            ],
            "resetPageLayoutTabToDefault": [
                476,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetPageLayoutToDefault": [
                470,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetPageLayoutWidgetToDefault": [
                479,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetTimelineActivityType": [
                601,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "retryChatMessage": [
                560,
                {
                    "modelId": [
                        4
                    ],
                    "threadId": [
                        625,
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
                        527,
                        "RevokeApiKeyInput!"
                    ]
                }
            ],
            "revokeApplicationAuthorization": [
                1,
                {
                    "applicationAuthorizationId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "revokeTwoFactorAuthenticationRecoveryCode": [
                1,
                {
                    "userId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "revokeUserSession": [
                1,
                {
                    "userSessionId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "revokeWorkspaceApplicationAuthorization": [
                1,
                {
                    "applicationAuthorizationId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "rotateApplicationRegistrationClientSecret": [
                534,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "runAgent": [
                548,
                {
                    "input": [
                        544,
                        "RunAgentInput!"
                    ]
                }
            ],
            "runApplicationHealthCheck": [
                86,
                {
                    "applicationId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "runMyApplicationHealthCheck": [
                86,
                {
                    "applicationId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "runSettingsFormAi": [
                576,
                {
                    "input": [
                        550,
                        "RunSettingsFormAiInput!"
                    ]
                }
            ],
            "saveImapSmtpCaldavAccount": [
                356,
                {
                    "connectionParameters": [
                        277,
                        "EmailAccountConnectionParameters!"
                    ],
                    "handle": [
                        4,
                        "String!"
                    ],
                    "id": [
                        625
                    ]
                }
            ],
            "sendAppChannelMessage": [
                559,
                {
                    "input": [
                        558,
                        "SendAppChannelMessageInput!"
                    ]
                }
            ],
            "sendChatMessage": [
                560,
                {
                    "browsingContext": [
                        382
                    ],
                    "channelId": [
                        625
                    ],
                    "fileAttachments": [
                        324,
                        "[FileAttachmentInput!]"
                    ],
                    "isAssistantMentioned": [
                        1
                    ],
                    "isAssistantParticipant": [
                        1
                    ],
                    "mentionedWorkspaceMemberIds": [
                        625,
                        "[UUID!]"
                    ],
                    "messageId": [
                        625,
                        "UUID!"
                    ],
                    "modelId": [
                        4
                    ],
                    "quotedMessageId": [
                        625
                    ],
                    "recipientWorkspaceMemberIds": [
                        625,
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
                        625,
                        "UUID!"
                    ]
                }
            ],
            "sendEmail": [
                563,
                {
                    "input": [
                        562,
                        "SendEmailInput!"
                    ]
                }
            ],
            "sendInboxMessage": [
                567,
                {
                    "input": [
                        566,
                        "SendInboxMessageInput!"
                    ]
                }
            ],
            "sendInvitations": [
                568,
                {
                    "emails": [
                        4,
                        "[String!]!"
                    ],
                    "roleId": [
                        625
                    ]
                }
            ],
            "sendMessageCampaign": [
                570,
                {
                    "input": [
                        569,
                        "SendMessageCampaignInput!"
                    ]
                }
            ],
            "sendMessageCampaignTest": [
                565,
                {
                    "input": [
                        571,
                        "SendMessageCampaignTestInput!"
                    ]
                }
            ],
            "setAppKeyValue": [
                52,
                {
                    "input": [
                        573,
                        "SetAppKeyValueInput!"
                    ]
                }
            ],
            "setApplicationPrimaryPublicDomain": [
                500,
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
                141,
                {
                    "partnerCode": [
                        4,
                        "String!"
                    ]
                }
            ],
            "setEnterpriseKey": [
                295,
                {
                    "enterpriseKey": [
                        4,
                        "String!"
                    ]
                }
            ],
            "setInboxAttentionPreferences": [
                738,
                {
                    "input": [
                        574,
                        "SetInboxAttentionPreferencesInput!"
                    ]
                }
            ],
            "setMetadataShare": [
                434,
                {
                    "metadata": [
                        582,
                        "ShareableMetadataInput!"
                    ],
                    "sharedWithRoleId": [
                        625
                    ],
                    "sharedWithUserWorkspaceId": [
                        625
                    ]
                }
            ],
            "setRecordPrivate": [
                516,
                {
                    "isPrivate": [
                        1,
                        "Boolean!"
                    ],
                    "target": [
                        520,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "setRecordShare": [
                516,
                {
                    "accessLevel": [
                        512,
                        "RecordShareAccessLevel!"
                    ],
                    "principal": [
                        513,
                        "RecordSharePrincipalInput!"
                    ],
                    "target": [
                        520,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "setResourceCreditSubscriptionPrice": [
                157,
                {
                    "priceId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "signIn": [
                122,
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
                122,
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
                584,
                {
                    "input": [
                        585
                    ]
                }
            ],
            "signUpInWorkspace": [
                584,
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
                        625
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
                466,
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
                        250,
                        "DateTime!"
                    ],
                    "threadId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "startAppChannelConversation": [
                559,
                {
                    "input": [
                        588,
                        "StartAppChannelConversationInput!"
                    ]
                }
            ],
            "startChannelSync": [
                175,
                {
                    "connectedAccountId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "startWorkspaceSetupChat": [
                589,
                {
                    "companyContext": [
                        382
                    ],
                    "personContext": [
                        382
                    ]
                }
            ],
            "stopAgentChatStream": [
                1,
                {
                    "threadId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "stopGenerate": [
                1,
                {
                    "input": [
                        590,
                        "StopGenerateInput!"
                    ]
                }
            ],
            "stopImpersonation": [
                591
            ],
            "switchBillingPlan": [
                157,
                {
                    "plan": [
                        144
                    ]
                }
            ],
            "switchSubscriptionInterval": [
                157
            ],
            "syncAppMessageFolders": [
                423,
                {
                    "input": [
                        598,
                        "SyncAppMessageFoldersInput!"
                    ]
                }
            ],
            "syncApplication": [
                793,
                {
                    "dryRun": [
                        1
                    ],
                    "inferDeletionFromMissingEntities": [
                        1
                    ],
                    "manifest": [
                        382,
                        "JSON!"
                    ]
                }
            ],
            "syncMarketplaceCatalog": [
                1
            ],
            "syncMcpServerTools": [
                411,
                {
                    "id": [
                        625,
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
                        382
                    ],
                    "type": [
                        46,
                        "AnalyticsType!"
                    ]
                }
            ],
            "transferApplicationRegistrationOwnership": [
                103,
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
                608,
                {
                    "input": [
                        607,
                        "TriggerAddPeopleToMessageListJobInput!"
                    ]
                }
            ],
            "triggerInstallApplication": [
                612,
                {
                    "input": [
                        609,
                        "TriggerInstallApplicationInput!"
                    ]
                }
            ],
            "triggerInstallApplicationJob": [
                611,
                {
                    "input": [
                        610,
                        "TriggerInstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUninstallApplication": [
                616,
                {
                    "input": [
                        613,
                        "TriggerUninstallApplicationInput!"
                    ]
                }
            ],
            "triggerUninstallApplicationJob": [
                615,
                {
                    "input": [
                        614,
                        "TriggerUninstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUpgradeApplication": [
                618,
                {
                    "input": [
                        617,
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
                        625,
                        "UUID!"
                    ],
                    "input": [
                        630,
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
                        250
                    ],
                    "threadIds": [
                        625,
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
                        250
                    ],
                    "threadIds": [
                        625,
                        "[UUID!]!"
                    ]
                }
            ],
            "updateApiKey": [
                48,
                {
                    "input": [
                        632,
                        "UpdateApiKeyInput!"
                    ]
                }
            ],
            "updateAppMessageChannel": [
                416,
                {
                    "input": [
                        633,
                        "UpdateAppMessageChannelInput!"
                    ]
                }
            ],
            "updateApplication": [
                58,
                {
                    "id": [
                        625,
                        "UUID!"
                    ],
                    "input": [
                        634,
                        "UpdateApplicationInput!"
                    ]
                }
            ],
            "updateApplicationRegistration": [
                103,
                {
                    "input": [
                        637,
                        "UpdateApplicationRegistrationInput!"
                    ]
                }
            ],
            "updateApplicationRegistrationBilling": [
                103,
                {
                    "input": [
                        635,
                        "UpdateApplicationRegistrationBillingInput!"
                    ]
                }
            ],
            "updateApplicationRegistrationBillingPrice": [
                103,
                {
                    "input": [
                        636,
                        "UpdateApplicationRegistrationBillingPriceInput!"
                    ]
                }
            ],
            "updateApplicationRegistrationVariable": [
                107,
                {
                    "input": [
                        639,
                        "UpdateApplicationRegistrationVariableInput!"
                    ]
                }
            ],
            "updateCalendarChannel": [
                159,
                {
                    "input": [
                        641,
                        "UpdateCalendarChannelInput!"
                    ]
                }
            ],
            "updateCommandMenuItem": [
                190,
                {
                    "input": [
                        643,
                        "UpdateCommandMenuItemInput!"
                    ]
                }
            ],
            "updateEmailGroupChannel": [
                416,
                {
                    "input": [
                        644,
                        "UpdateEmailGroupChannelInput!"
                    ]
                }
            ],
            "updateFrontComponent": [
                332,
                {
                    "input": [
                        646,
                        "UpdateFrontComponentInput!"
                    ]
                }
            ],
            "updateGettingStarted": [
                341,
                {
                    "input": [
                        648,
                        "UpdateGettingStartedInput!"
                    ]
                }
            ],
            "updateInboxNotificationSettings": [
                738,
                {
                    "input": [
                        649,
                        "UpdateInboxNotificationSettingsInput!"
                    ]
                }
            ],
            "updateLabPublicFeatureFlag": [
                310,
                {
                    "input": [
                        650,
                        "UpdateLabPublicFeatureFlagInput!"
                    ]
                }
            ],
            "updateManyNavigationMenuItems": [
                445,
                {
                    "inputs": [
                        663,
                        "[UpdateOneNavigationMenuItemInput!]!"
                    ]
                }
            ],
            "updateManyObjects": [
                448,
                {
                    "inputs": [
                        664,
                        "[UpdateOneObjectInput!]!"
                    ]
                }
            ],
            "updateManyViewGroups": [
                763,
                {
                    "inputs": [
                        690,
                        "[UpdateViewGroupInput!]!"
                    ]
                }
            ],
            "updateMcpServer": [
                411,
                {
                    "input": [
                        653,
                        "UpdateMcpServerInput!"
                    ]
                }
            ],
            "updateMessageChannel": [
                416,
                {
                    "input": [
                        655,
                        "UpdateMessageChannelInput!"
                    ]
                }
            ],
            "updateMessageFolder": [
                423,
                {
                    "input": [
                        657,
                        "UpdateMessageFolderInput!"
                    ]
                }
            ],
            "updateMessageFolders": [
                423,
                {
                    "input": [
                        659,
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
                445,
                {
                    "input": [
                        663,
                        "UpdateOneNavigationMenuItemInput!"
                    ]
                }
            ],
            "updateOneAgent": [
                7,
                {
                    "input": [
                        631,
                        "UpdateAgentInput!"
                    ]
                }
            ],
            "updateOneApplicationVariable": [
                1,
                {
                    "applicationId": [
                        625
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
                312,
                {
                    "input": [
                        662,
                        "UpdateOneFieldMetadataInput!"
                    ]
                }
            ],
            "updateOneLogicFunction": [
                1,
                {
                    "input": [
                        651,
                        "UpdateLogicFunctionFromSourceInput!"
                    ]
                }
            ],
            "updateOneObject": [
                448,
                {
                    "input": [
                        664,
                        "UpdateOneObjectInput!"
                    ]
                }
            ],
            "updateOneRole": [
                529,
                {
                    "updateRoleInput": [
                        674,
                        "UpdateRoleInput!"
                    ]
                }
            ],
            "updatePageLayout": [
                470,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        667,
                        "UpdatePageLayoutInput!"
                    ]
                }
            ],
            "updatePageLayoutTab": [
                476,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        668,
                        "UpdatePageLayoutTabInput!"
                    ]
                }
            ],
            "updatePageLayoutWidget": [
                479,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        670,
                        "UpdatePageLayoutWidgetInput!"
                    ]
                }
            ],
            "updatePageLayoutWithTabsAndWidgets": [
                470,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        672,
                        "UpdatePageLayoutWithTabsInput!"
                    ]
                }
            ],
            "updatePasswordViaResetToken": [
                380,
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
                521,
                {
                    "input": [
                        673,
                        "UpdateRelatedRecordPathInput!"
                    ]
                }
            ],
            "updateSkill": [
                586,
                {
                    "input": [
                        676,
                        "UpdateSkillInput!"
                    ]
                }
            ],
            "updateTabPresence": [
                1,
                {
                    "input": [
                        677,
                        "UpdateTabPresenceInput!"
                    ]
                }
            ],
            "updateTimelineActivityType": [
                601,
                {
                    "input": [
                        678,
                        "UpdateTimelineActivityTypeInput!"
                    ]
                }
            ],
            "updateUnsubscribeTopic": [
                628,
                {
                    "input": [
                        679,
                        "UpdateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "updateUsageLimit": [
                721,
                {
                    "input": [
                        680,
                        "UpdateUsageLimitInput!"
                    ]
                }
            ],
            "updateUserCreditsFallback": [
                136,
                {
                    "userCreditsFallback": [
                        736,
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
                741,
                {
                    "input": [
                        681,
                        "UpdateValidationRuleInput!"
                    ]
                }
            ],
            "updateView": [
                746,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        692,
                        "UpdateViewInput!"
                    ]
                }
            ],
            "updateViewField": [
                749,
                {
                    "input": [
                        685,
                        "UpdateViewFieldInput!"
                    ]
                }
            ],
            "updateViewFieldGroup": [
                750,
                {
                    "input": [
                        683,
                        "UpdateViewFieldGroupInput!"
                    ]
                }
            ],
            "updateViewFilter": [
                759,
                {
                    "input": [
                        688,
                        "UpdateViewFilterInput!"
                    ]
                }
            ],
            "updateViewFilterGroup": [
                760,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        687,
                        "UpdateViewFilterGroupInput!"
                    ]
                }
            ],
            "updateViewGroup": [
                763,
                {
                    "input": [
                        690,
                        "UpdateViewGroupInput!"
                    ]
                }
            ],
            "updateViewSort": [
                767,
                {
                    "input": [
                        693,
                        "UpdateViewSortInput!"
                    ]
                }
            ],
            "updateWebhook": [
                770,
                {
                    "input": [
                        695,
                        "UpdateWebhookInput!"
                    ]
                }
            ],
            "updateWorkspace": [
                778,
                {
                    "data": [
                        699,
                        "UpdateWorkspaceInput!"
                    ]
                }
            ],
            "updateWorkspaceAllowedEmbeddingOrigins": [
                778,
                {
                    "data": [
                        697,
                        "UpdateWorkspaceAllowedEmbeddingOriginsInput!"
                    ]
                }
            ],
            "updateWorkspaceIframeMediaPermissions": [
                778,
                {
                    "data": [
                        698,
                        "UpdateWorkspaceIframeMediaPermissionsInput!"
                    ]
                }
            ],
            "updateWorkspaceMemberRole": [
                788,
                {
                    "roleId": [
                        625,
                        "UUID!"
                    ],
                    "workspaceMemberId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "updateWorkspaceMemberSettings": [
                1,
                {
                    "input": [
                        700,
                        "UpdateWorkspaceMemberSettingsInput!"
                    ]
                }
            ],
            "uploadAppTarball": [
                103,
                {
                    "file": [
                        701,
                        "Upload!"
                    ],
                    "universalIdentifier": [
                        4
                    ]
                }
            ],
            "uploadApplicationFile": [
                323,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "file": [
                        701,
                        "Upload!"
                    ],
                    "fileFolder": [
                        325,
                        "FileFolder!"
                    ],
                    "filePath": [
                        4,
                        "String!"
                    ]
                }
            ],
            "uploadFilesFieldFileByUniversalIdentifier": [
                327,
                {
                    "fieldMetadataUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "file": [
                        701,
                        "Upload!"
                    ]
                }
            ],
            "uploadNewWorkspaceLogo": [
                327,
                {
                    "file": [
                        701,
                        "Upload!"
                    ],
                    "workspaceId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "uploadWorkspaceLogo": [
                327,
                {
                    "file": [
                        701,
                        "Upload!"
                    ]
                }
            ],
            "uploadWorkspaceMemberProfilePicture": [
                327,
                {
                    "file": [
                        701,
                        "Upload!"
                    ]
                }
            ],
            "upsertFieldPermissions": [
                319,
                {
                    "upsertFieldPermissionsInput": [
                        702,
                        "UpsertFieldPermissionsInput!"
                    ]
                }
            ],
            "upsertFieldsWidget": [
                746,
                {
                    "input": [
                        705,
                        "UpsertFieldsWidgetInput!"
                    ]
                }
            ],
            "upsertObjectPermissions": [
                456,
                {
                    "upsertObjectPermissionsInput": [
                        706,
                        "UpsertObjectPermissionsInput!"
                    ]
                }
            ],
            "upsertPermissionFlags": [
                532,
                {
                    "upsertPermissionFlagsInput": [
                        707,
                        "UpsertPermissionFlagsInput!"
                    ]
                }
            ],
            "upsertRoleApplications": [
                530,
                {
                    "upsertRoleApplicationsInput": [
                        708,
                        "UpsertRoleApplicationsInput!"
                    ]
                }
            ],
            "upsertRowLevelPermissionRules": [
                710,
                {
                    "input": [
                        709,
                        "UpsertRowLevelPermissionRulesInput!"
                    ]
                }
            ],
            "upsertViewWidget": [
                746,
                {
                    "input": [
                        711,
                        "UpsertViewWidgetInput!"
                    ]
                }
            ],
            "upsertWebPushSubscription": [
                1,
                {
                    "input": [
                        717,
                        "UpsertWebPushSubscriptionInput!"
                    ]
                }
            ],
            "validateApprovedAccessDomain": [
                111,
                {
                    "input": [
                        739,
                        "ValidateApprovedAccessDomainInput!"
                    ]
                }
            ],
            "verifyEmailAndGetLoginToken": [
                743,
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
                122,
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
                281,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "verifyTwoFactorAuthenticationMethodForAuthenticatedUser": [
                744,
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
                625
            ],
            "agentId": [
                625
            ],
            "applicationId": [
                625
            ],
            "builtInSectionKey": [
                4
            ],
            "color": [
                4
            ],
            "conditionalAvailability": [
                382
            ],
            "createdAt": [
                250
            ],
            "folderId": [
                625
            ],
            "icon": [
                4
            ],
            "id": [
                625
            ],
            "inboxChannelId": [
                625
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
                625
            ],
            "parentId": [
                625
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                625
            ],
            "targetRecordId": [
                625
            ],
            "targetRecordIdentifier": [
                509
            ],
            "type": [
                446
            ],
            "universalIdentifier": [
                625
            ],
            "updatedAt": [
                250
            ],
            "userWorkspaceId": [
                625
            ],
            "viewId": [
                625
            ],
            "visibleItemLimit": [
                2
            ],
            "workflowId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "NavigationMenuItemType": {},
        "NotesConfiguration": {
            "configurationType": [
                772
            ],
            "__typename": [
                4
            ]
        },
        "Object": {
            "applicationId": [
                625
            ],
            "color": [
                4
            ],
            "createdAt": [
                250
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
                451,
                {
                    "filter": [
                        317,
                        "FieldFilter!"
                    ],
                    "paging": [
                        248,
                        "CursorPaging!"
                    ]
                }
            ],
            "fieldsList": [
                312
            ],
            "icon": [
                4
            ],
            "id": [
                625
            ],
            "imageIdentifierFieldMetadataId": [
                625
            ],
            "indexMetadataList": [
                371
            ],
            "indexMetadatas": [
                453,
                {
                    "filter": [
                        374,
                        "IndexFilter!"
                    ],
                    "paging": [
                        248,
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
                625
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
                455
            ],
            "searchFieldMetadataList": [
                555
            ],
            "shortcut": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                250
            ],
            "__typename": [
                4
            ]
        },
        "ObjectConnection": {
            "edges": [
                450
            ],
            "pageInfo": [
                469
            ],
            "__typename": [
                4
            ]
        },
        "ObjectEdge": {
            "cursor": [
                200
            ],
            "node": [
                448
            ],
            "__typename": [
                4
            ]
        },
        "ObjectFieldsConnection": {
            "edges": [
                316
            ],
            "pageInfo": [
                469
            ],
            "__typename": [
                4
            ]
        },
        "ObjectFilter": {
            "and": [
                452
            ],
            "id": [
                626
            ],
            "isActive": [
                158
            ],
            "isRemote": [
                158
            ],
            "isSearchable": [
                158
            ],
            "isSystem": [
                158
            ],
            "isUICreatable": [
                158
            ],
            "isUIEditable": [
                158
            ],
            "isUIReadOnly": [
                158
            ],
            "or": [
                452
            ],
            "universalIdentifier": [
                626
            ],
            "__typename": [
                4
            ]
        },
        "ObjectIndexMetadatasConnection": {
            "edges": [
                372
            ],
            "pageInfo": [
                469
            ],
            "__typename": [
                4
            ]
        },
        "ObjectMetadataCommandMenuItemPayload": {
            "objectMetadataItemId": [
                625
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
                625
            ],
            "restrictedFields": [
                382
            ],
            "rowLevelPermissionPredicateGroups": [
                536
            ],
            "rowLevelPermissionPredicates": [
                535
            ],
            "uneditableFields": [
                625
            ],
            "unreadableFields": [
                625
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
                625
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
                249
            ],
            "objectNameSingular": [
                4
            ],
            "properties": [
                460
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
                382
            ],
            "before": [
                382
            ],
            "diff": [
                382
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
                459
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
                625
            ],
            "restrictedFields": [
                382
            ],
            "rowLevelRecordsPermissions": [
                543
            ],
            "uneditableFields": [
                625
            ],
            "unreadableFields": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "OnboardingStatus": {},
        "OnboardingStepNavigation": {
            "onboardingStatus": [
                464
            ],
            "previousOnboardingStatus": [
                464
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
                762
            ],
            "pageLayoutFilterId": [
                625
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
                200
            ],
            "hasNextPage": [
                1
            ],
            "hasPreviousPage": [
                1
            ],
            "startCursor": [
                200
            ],
            "__typename": [
                4
            ]
        },
        "PageLayout": {
            "applicationId": [
                625
            ],
            "createdAt": [
                250
            ],
            "defaultTabToFocusOnMobileAndSidePanelId": [
                625
            ],
            "deletedAt": [
                250
            ],
            "filters": [
                471
            ],
            "id": [
                625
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
                625
            ],
            "tabs": [
                476
            ],
            "type": [
                478
            ],
            "universalIdentifier": [
                625
            ],
            "updatedAt": [
                250
            ],
            "width": [
                485
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutFilter": {
            "bindings": [
                472
            ],
            "defaultValue": [
                473
            ],
            "fieldMetadataId": [
                625
            ],
            "icon": [
                4
            ],
            "id": [
                625
            ],
            "label": [
                4
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                625
            ],
            "type": [
                475
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutFilterBinding": {
            "fieldMetadataId": [
                625
            ],
            "id": [
                625
            ],
            "pageLayoutWidgetId": [
                625
            ],
            "relationTargetFieldMetadataId": [
                625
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
                762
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
                762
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
                625
            ],
            "conditionalAvailability": [
                382
            ],
            "createdAt": [
                250
            ],
            "deletedAt": [
                250
            ],
            "icon": [
                4
            ],
            "id": [
                625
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
                477
            ],
            "pageLayoutId": [
                625
            ],
            "position": [
                9
            ],
            "title": [
                4
            ],
            "universalIdentifier": [
                625
            ],
            "updatedAt": [
                250
            ],
            "widgets": [
                479
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutTabLayoutMode": {},
        "PageLayoutType": {},
        "PageLayoutWidget": {
            "applicationGrantedIframeMediaPermissions": [
                354
            ],
            "applicationId": [
                625
            ],
            "applicationName": [
                4
            ],
            "conditionalAvailability": [
                382
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalDisplay": [
                382
            ],
            "configuration": [
                771
            ],
            "createdAt": [
                250
            ],
            "deletedAt": [
                250
            ],
            "gridPosition": [
                351
            ],
            "id": [
                625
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
                625
            ],
            "pageLayoutTabId": [
                625
            ],
            "position": [
                482
            ],
            "title": [
                4
            ],
            "type": [
                773
            ],
            "universalIdentifier": [
                625
            ],
            "updatedAt": [
                250
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutWidgetCanvasPosition": {
            "layoutMode": [
                477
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
                477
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
                480
            ],
            "on_PageLayoutWidgetGridPosition": [
                481
            ],
            "on_PageLayoutWidgetVerticalListPosition": [
                484
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutWidgetVerticalListHeightBehavior": {},
        "PageLayoutWidgetVerticalListPosition": {
            "heightBehavior": [
                483
            ],
            "index": [
                2
            ],
            "layoutMode": [
                477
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
                625
            ],
            "createdAt": [
                250
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                625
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
                625
            ],
            "updatedAt": [
                250
            ],
            "__typename": [
                4
            ]
        },
        "PermissionFlagType": {},
        "PieChartConfiguration": {
            "aggregateFieldMetadataId": [
                625
            ],
            "aggregateOperation": [
                32
            ],
            "color": [
                4
            ],
            "configurationType": [
                772
            ],
            "dateGranularity": [
                462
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
                382
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "groupByFieldMetadataId": [
                625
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
                177
            ],
            "orderBy": [
                350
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
                492
            ],
            "formattedToRawLookup": [
                382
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
                382
            ],
            "objectMetadataId": [
                625
            ],
            "pageFilterValues": [
                468
            ],
            "widgetId": [
                625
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
                394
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
                250
            ],
            "__typename": [
                4
            ]
        },
        "PreviewMessageCampaignSendOutputDTO": {
            "audience": [
                170
            ],
            "blockers": [
                415
            ],
            "__typename": [
                4
            ]
        },
        "PublicApplicationRegistration": {
            "id": [
                625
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
                196
            ],
            "connectedAccountId": [
                625
            ],
            "handle": [
                4
            ],
            "id": [
                625
            ],
            "visibility": [
                163
            ],
            "__typename": [
                4
            ]
        },
        "PublicConnectionParametersOutput": {
            "connectionSecurity": [
                278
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
                625
            ],
            "createdAt": [
                250
            ],
            "domain": [
                4
            ],
            "id": [
                625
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
                311
            ],
            "metadata": [
                502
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
                499
            ],
            "IMAP": [
                499
            ],
            "SMTP": [
                499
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
                113
            ],
            "authProviders": [
                114
            ],
            "displayName": [
                4
            ],
            "id": [
                625
            ],
            "logo": [
                4
            ],
            "uiScale": [
                4
            ],
            "workspaceUrls": [
                797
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
                625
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
                        625,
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
                        625,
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
                        625,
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
                        338,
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
                        391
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
                416,
                {
                    "filter": [
                        392
                    ]
                }
            ],
            "appMessageFolders": [
                423,
                {
                    "filter": [
                        393
                    ]
                }
            ],
            "applicationConnectedAccounts": [
                69,
                {
                    "applicationId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "applicationConnectionProviders": [
                71,
                {
                    "applicationId": [
                        625,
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
                554,
                {
                    "applicationId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "barChartData": [
                125,
                {
                    "input": [
                        126,
                        "BarChartDataInput!"
                    ]
                }
            ],
            "billingApplicationConnectedAccountOwners": [
                132
            ],
            "billingApplicationInclusions": [
                133
            ],
            "billingPartnerCode": [
                141
            ],
            "billingPlans": [
                143
            ],
            "billingPortalSession": [
                150,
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
                498
            ],
            "callRecordingIdForCalendarEvent": [
                625,
                {
                    "calendarEventId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "callRecordingIdForCall": [
                625,
                {
                    "callId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "chatMessages": [
                23,
                {
                    "agentUniversalIdentifier": [
                        625
                    ],
                    "threadId": [
                        625
                    ],
                    "threadKey": [
                        4
                    ]
                }
            ],
            "chatStreamCatchupChunks": [
                179,
                {
                    "agentUniversalIdentifier": [
                        625
                    ],
                    "threadId": [
                        625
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
                        625,
                        "UUID!"
                    ]
                }
            ],
            "checkUserExists": [
                182,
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
                787,
                {
                    "inviteHash": [
                        4,
                        "String!"
                    ]
                }
            ],
            "checkWorkspaceSubdomainAvailability": [
                592,
                {
                    "subdomain": [
                        4,
                        "String!"
                    ]
                }
            ],
            "commandMenuItem": [
                190,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "commandMenuItems": [
                190
            ],
            "compileEmailDocumentHtml": [
                193,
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
                199,
                {
                    "connectionProviderId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "currentUser": [
                734
            ],
            "currentUserApplicationAuthorizations": [
                59
            ],
            "currentUserSessions": [
                737
            ],
            "currentWorkspace": [
                778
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
                296
            ],
            "eventLogs": [
                303,
                {
                    "input": [
                        302,
                        "EventLogQueryInput!"
                    ]
                }
            ],
            "exportApplication": [
                75,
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
                        625,
                        "UUID!"
                    ]
                }
            ],
            "field": [
                312,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "fields": [
                314,
                {
                    "filter": [
                        317,
                        "FieldFilter!"
                    ],
                    "paging": [
                        248,
                        "CursorPaging!"
                    ]
                }
            ],
            "findApplicationFiles": [
                80,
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
                497,
                {
                    "clientId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findApplicationRegistrationByUniversalIdentifier": [
                103,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findApplicationRegistrationMonitoring": [
                88,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "periodEnd": [
                        250
                    ],
                    "periodStart": [
                        250
                    ]
                }
            ],
            "findApplicationRegistrationStats": [
                105,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "periodEnd": [
                        250
                    ],
                    "periodStart": [
                        250
                    ]
                }
            ],
            "findApplicationRegistrationVariables": [
                107,
                {
                    "applicationRegistrationId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findClaimableApplicationRegistration": [
                183,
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
                385,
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
                103
            ],
            "findManyApplications": [
                58
            ],
            "findManyEventMetadata": [
                306
            ],
            "findManyLogicFunctions": [
                395
            ],
            "findManyMarketplaceApps": [
                404,
                {
                    "universalIdentifiers": [
                        4,
                        "[String!]"
                    ]
                }
            ],
            "findManyPublicDomains": [
                500
            ],
            "findMarketplaceAppDetail": [
                405,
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
                        625
                    ],
                    "universalIdentifier": [
                        625
                    ]
                }
            ],
            "findOneApplicationRegistration": [
                103,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findOneLogicFunction": [
                395,
                {
                    "input": [
                        399,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "findUninstallApplicationJobStatus": [
                385,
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
                385,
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
                780
            ],
            "findWorkspaceFromInviteHash": [
                785,
                {
                    "inviteHash": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findWorkspaceInvitations": [
                786
            ],
            "frontComponent": [
                332,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "frontComponents": [
                332
            ],
            "getAddressDetails": [
                493,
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
                529
            ],
            "getApprovedAccessDomains": [
                111
            ],
            "getAutoCompleteAddress": [
                119,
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
                382,
                {
                    "input": [
                        399,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "getConnectedImapSmtpCaldavAccount": [
                198,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "getEmailingDomains": [
                281
            ],
            "getInviteSuggestions": [
                381
            ],
            "getJobs": [
                385,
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
                        399,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "getPageLayout": [
                470,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutTab": [
                476,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutTabs": [
                476,
                {
                    "pageLayoutId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutWidget": [
                479,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutWidgets": [
                479,
                {
                    "pageLayoutTabId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayouts": [
                470,
                {
                    "objectMetadataId": [
                        4
                    ],
                    "pageLayoutType": [
                        478
                    ]
                }
            ],
            "getPermissionFlags": [
                487
            ],
            "getPublicWorkspaceDataByDomain": [
                504,
                {
                    "origin": [
                        4
                    ]
                }
            ],
            "getPublicWorkspaceDataById": [
                505,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "getResourceCreditUsage": [
                149
            ],
            "getRole": [
                529,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "getRoles": [
                529
            ],
            "getSSOIdentityProviders": [
                329
            ],
            "getToolIndex": [
                605
            ],
            "getToolInputSchema": [
                382,
                {
                    "toolName": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getUsageAnalytics": [
                718,
                {
                    "input": [
                        719
                    ]
                }
            ],
            "getView": [
                746,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewField": [
                749,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroup": [
                750,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroups": [
                750,
                {
                    "viewId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFields": [
                749,
                {
                    "viewId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilter": [
                759,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroup": [
                760,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroups": [
                760,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewFilters": [
                759,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewGroup": [
                763,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewGroups": [
                763,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewSort": [
                767,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewSorts": [
                767,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViews": [
                746,
                {
                    "objectMetadataId": [
                        4
                    ],
                    "viewTypes": [
                        769,
                        "[ViewType!]"
                    ]
                }
            ],
            "getWorkspaceCreationDefaults": [
                783
            ],
            "gettingStartedProgress": [
                341
            ],
            "gettingStartedWorkflowPreviews": [
                346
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
                360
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
                387,
                {
                    "input": [
                        388,
                        "LineChartDataInput!"
                    ]
                }
            ],
            "listPlans": [
                143
            ],
            "mcpServer": [
                411,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "mcpServers": [
                411
            ],
            "messageSuppressions": [
                428,
                {
                    "input": [
                        330,
                        "FindMessageSuppressionsInput!"
                    ]
                }
            ],
            "metadataSharing": [
                434,
                {
                    "metadata": [
                        582,
                        "ShareableMetadataInput!"
                    ]
                }
            ],
            "metadataTranslations": [
                435,
                {
                    "input": [
                        438,
                        "MetadataTranslationsInput!"
                    ]
                }
            ],
            "minimalMetadata": [
                439
            ],
            "mostlyEmptyFieldMetadataIds": [
                625,
                {
                    "objectMetadataId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "myApplicationPreferences": [
                102
            ],
            "myCalendarChannels": [
                159,
                {
                    "connectedAccountId": [
                        625
                    ]
                }
            ],
            "myConnectedAccounts": [
                196
            ],
            "myMessageChannels": [
                416,
                {
                    "connectedAccountId": [
                        625
                    ]
                }
            ],
            "myMessageFolders": [
                423,
                {
                    "messageChannelId": [
                        625
                    ]
                }
            ],
            "myUserApplicationVariables": [
                789
            ],
            "navigationMenuItem": [
                445,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "navigationMenuItems": [
                445
            ],
            "object": [
                448,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "objectRecordCounts": [
                458
            ],
            "objects": [
                449,
                {
                    "filter": [
                        452,
                        "ObjectFilter!"
                    ],
                    "paging": [
                        248,
                        "CursorPaging!"
                    ]
                }
            ],
            "onlineWorkspaceMemberIds": [
                625
            ],
            "pieChartData": [
                490,
                {
                    "input": [
                        491,
                        "PieChartDataInput!"
                    ]
                }
            ],
            "previewMessageCampaignAudience": [
                170,
                {
                    "input": [
                        494,
                        "PreviewMessageCampaignAudienceInput!"
                    ]
                }
            ],
            "previewMessageCampaignSend": [
                496,
                {
                    "input": [
                        495,
                        "PreviewMessageCampaignSendInput!"
                    ]
                }
            ],
            "publicMarketplaceAppDetail": [
                405,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "publicMarketplaceApps": [
                404
            ],
            "recordPermissions": [
                511,
                {
                    "targets": [
                        520,
                        "[RecordTargetInput!]!"
                    ]
                }
            ],
            "recordSharing": [
                516,
                {
                    "target": [
                        520,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "relatedRecordPaths": [
                521
            ],
            "rolesBypassingChannelVisibility": [
                533
            ],
            "skill": [
                586,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "skills": [
                586
            ],
            "timelineActivityTypes": [
                601
            ],
            "twoFactorAuthenticationBackupCodeStatus": [
                619
            ],
            "twoFactorAuthenticationRecoveryStatus": [
                624,
                {
                    "userId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "unsubscribeTopics": [
                628
            ],
            "usageLimits": [
                721
            ],
            "usageQuotaDefinitions": [
                725
            ],
            "usageQuotaScopeConsumption": [
                727,
                {
                    "input": [
                        728,
                        "UsageQuotaScopeInput!"
                    ]
                }
            ],
            "usageQuotasWithConsumption": [
                729
            ],
            "validatePasswordResetToken": [
                740,
                {
                    "passwordResetToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "validationRules": [
                741,
                {
                    "objectMetadataId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "validationRulesReadingField": [
                741,
                {
                    "fieldMetadataId": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "webhook": [
                770,
                {
                    "id": [
                        625,
                        "UUID!"
                    ]
                }
            ],
            "webhooks": [
                770
            ],
            "workspaceApplicationAuthorizations": [
                59,
                {
                    "applicationId": [
                        625
                    ]
                }
            ],
            "workspaceApplicationConnectedMemberCounts": [
                70
            ],
            "__typename": [
                4
            ]
        },
        "RatioAggregateConfig": {
            "fieldMetadataId": [
                625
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
                625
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
                625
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
                625
            ],
            "permissions": [
                510
            ],
            "recordId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "RecordShareAccessLevel": {},
        "RecordSharePrincipalInput": {
            "roleId": [
                625
            ],
            "workspaceMemberId": [
                625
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
                510
            ],
            "roles": [
                518
            ],
            "shares": [
                517
            ],
            "__typename": [
                4
            ]
        },
        "RecordSharingGrantDTO": {
            "accessLevel": [
                512
            ],
            "id": [
                19
            ],
            "principalId": [
                625
            ],
            "principalRoleId": [
                625
            ],
            "principalType": [
                514
            ],
            "rowCause": [
                515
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
                625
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
                772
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
                625
            ],
            "recordId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "RelatedRecordPath": {
            "firstFieldMetadataId": [
                625
            ],
            "id": [
                625
            ],
            "isActive": [
                1
            ],
            "isInherent": [
                1
            ],
            "objectMetadataId": [
                625
            ],
            "secondFieldMetadataId": [
                625
            ],
            "thirdFieldMetadataId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "Relation": {
            "sourceFieldMetadata": [
                312
            ],
            "sourceObjectMetadata": [
                448
            ],
            "targetFieldMetadata": [
                312
            ],
            "targetObjectMetadata": [
                448
            ],
            "type": [
                523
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
                625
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
                625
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
                319
            ],
            "icon": [
                4
            ],
            "id": [
                625
            ],
            "isEditable": [
                1
            ],
            "label": [
                4
            ],
            "objectPermissions": [
                456
            ],
            "permissionFlags": [
                532
            ],
            "roleApplications": [
                530
            ],
            "rowLevelPermissionFieldPermissions": [
                319
            ],
            "rowLevelPermissionPredicateGroups": [
                536
            ],
            "rowLevelPermissionPredicates": [
                535
            ],
            "rowLevelPermissionRules": [
                539
            ],
            "universalIdentifier": [
                625
            ],
            "workspaceMembers": [
                788
            ],
            "__typename": [
                4
            ]
        },
        "RoleApplication": {
            "authorizedApplicationId": [
                625
            ],
            "canAccessAllPermissionFlags": [
                1
            ],
            "canAccessApplication": [
                1
            ],
            "id": [
                625
            ],
            "roleId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "RoleApplicationInput": {
            "authorizedApplicationId": [
                625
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
                625
            ],
            "roleId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "RolesBypassingChannelVisibility": {
            "calendarEvents": [
                176
            ],
            "messages": [
                176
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
                538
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
                382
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
                537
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
                625
            ],
            "objectMetadataId": [
                625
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
                625
            ],
            "predicateGroups": [
                541
            ],
            "predicates": [
                542
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionRulePredicateGroupInput": {
            "id": [
                625
            ],
            "logicalOperator": [
                537
            ],
            "position": [
                9
            ],
            "predicateGroups": [
                541
            ],
            "predicates": [
                542
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionRulePredicateInput": {
            "fieldMetadataId": [
                625
            ],
            "id": [
                625
            ],
            "operand": [
                538
            ],
            "position": [
                9
            ],
            "relationFieldMetadataId": [
                625
            ],
            "subFieldName": [
                4
            ],
            "value": [
                382
            ],
            "workspaceMemberFieldMetadataId": [
                4
            ],
            "workspaceMemberRelationFieldMetadataId": [
                625
            ],
            "workspaceMemberRelationFilterFieldMetadataId": [
                625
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
                536
            ],
            "predicates": [
                535
            ],
            "ruleId": [
                625
            ],
            "uneditableFields": [
                625
            ],
            "unreadableFields": [
                625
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
                546
            ],
            "messages": [
                546
            ],
            "prompt": [
                4
            ],
            "responseFormat": [
                382
            ],
            "runAsWorkspaceMemberId": [
                625
            ],
            "thread": [
                549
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
                625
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
                545
            ],
            "content": [
                4
            ],
            "role": [
                547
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
                382
            ],
            "runId": [
                625
            ],
            "status": [
                4
            ],
            "success": [
                1
            ],
            "threadId": [
                625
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
                382
            ],
            "formType": [
                575
            ],
            "messages": [
                546
            ],
            "modelId": [
                4
            ],
            "runId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "SSOConnection": {
            "id": [
                625
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                553
            ],
            "type": [
                352
            ],
            "__typename": [
                4
            ]
        },
        "SSOIdentityProvider": {
            "id": [
                625
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                553
            ],
            "type": [
                352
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
                250
            ],
            "fieldMetadataId": [
                625
            ],
            "id": [
                625
            ],
            "position": [
                9
            ],
            "tsVectorFieldMetadataId": [
                625
            ],
            "updatedAt": [
                250
            ],
            "__typename": [
                4
            ]
        },
        "SendAppChannelMessageAttachmentInput": {
            "id": [
                625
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
                556
            ],
            "email": [
                557
            ],
            "idempotencyKey": [
                625
            ],
            "messageChannelId": [
                625
            ],
            "messageThreadId": [
                625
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
                625
            ],
            "messageThreadId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "SendChatMessageResult": {
            "mentionedParticipantWorkspaceMemberIds": [
                625
            ],
            "messageId": [
                4
            ],
            "queued": [
                1
            ],
            "recipientParticipantWorkspaceMemberIds": [
                625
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
                561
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
                564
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
                625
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
                625
            ],
            "idempotencyKey": [
                4
            ],
            "inboxChannelUniversalIdentifier": [
                625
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
                382
            ],
            "toolCalls": [
                382
            ],
            "workspaceMemberIds": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "SendInboxMessageResult": {
            "threadId": [
                625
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
                786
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
                250
            ],
            "__typename": [
                4
            ]
        },
        "SendMessageCampaignOutputDTO": {
            "audience": [
                170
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
                382
            ],
            "__typename": [
                4
            ]
        },
        "SetInboxAttentionPreferencesInput": {
            "preferences": [
                367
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
                382
            ],
            "object": [
                382
            ],
            "runId": [
                625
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
                625
            ],
            "createdAt": [
                250
            ],
            "frontComponentId": [
                625
            ],
            "icon": [
                4
            ],
            "id": [
                625
            ],
            "position": [
                9
            ],
            "scope": [
                578
            ],
            "slug": [
                4
            ],
            "title": [
                4
            ],
            "universalIdentifier": [
                625
            ],
            "updatedAt": [
                250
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
                625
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
                625
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                553
            ],
            "type": [
                352
            ],
            "__typename": [
                4
            ]
        },
        "ShareableMetadataInput": {
            "metadataId": [
                625
            ],
            "metadataName": [
                583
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
                115
            ],
            "workspace": [
                798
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
                625
            ],
            "content": [
                4
            ],
            "createdAt": [
                250
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                625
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
                250
            ],
            "__typename": [
                4
            ]
        },
        "StandaloneRichTextConfiguration": {
            "body": [
                528
            ],
            "configurationType": [
                772
            ],
            "__typename": [
                4
            ]
        },
        "StartAppChannelConversationInput": {
            "idempotencyKey": [
                625
            ],
            "messageChannelId": [
                625
            ],
            "personId": [
                625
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
                796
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
                625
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
                304,
                {
                    "fieldFilters": [
                        298,
                        "[EventLogFieldFilterInput!]"
                    ],
                    "table": [
                        305,
                        "EventLogTable!"
                    ]
                }
            ],
            "exportQueryResults": [
                508,
                {
                    "input": [
                        309,
                        "ExportQueryResultsInput!"
                    ]
                }
            ],
            "logicFunctionLogs": [
                400,
                {
                    "input": [
                        401,
                        "LogicFunctionLogsInput!"
                    ]
                }
            ],
            "onAgentChatEvent": [
                16,
                {
                    "agentUniversalIdentifier": [
                        625
                    ],
                    "runId": [
                        625
                    ],
                    "threadId": [
                        625
                    ],
                    "threadKey": [
                        4
                    ]
                }
            ],
            "onEventSubscription": [
                307,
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
                597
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "TabPresenceStatus": {},
        "TasksConfiguration": {
            "configurationType": [
                772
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
                625
            ],
            "createdAt": [
                250
            ],
            "emit": [
                602
            ],
            "frontComponentUniversalIdentifier": [
                625
            ],
            "icon": [
                4
            ],
            "id": [
                625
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
                625
            ],
            "replacesTimelineActivityTypeUniversalIdentifier": [
                625
            ],
            "universalIdentifier": [
                625
            ],
            "updatedAt": [
                250
            ],
            "__typename": [
                4
            ]
        },
        "TimelineActivityTypeEmit": {
            "objectUniversalIdentifier": [
                625
            ],
            "on": [
                4
            ],
            "through": [
                603
            ],
            "__typename": [
                4
            ]
        },
        "TimelineActivityTypeEmitThrough": {
            "happensAtFieldUniversalIdentifier": [
                625
            ],
            "relationFieldUniversalIdentifier": [
                625
            ],
            "triggerFieldUniversalIdentifiers": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "TimelineConfiguration": {
            "configurationType": [
                772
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
                382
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
                115
            ],
            "__typename": [
                4
            ]
        },
        "TriggerAddPeopleToMessageListJobInput": {
            "messageListId": [
                625
            ],
            "personFilter": [
                382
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "TwoFactorAuthenticationRecoveryCode": {
            "expiresAt": [
                250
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
                116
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
                250
            ],
            "__typename": [
                4
            ]
        },
        "UUID": {},
        "UUIDFilterComparison": {
            "eq": [
                625
            ],
            "gt": [
                625
            ],
            "gte": [
                625
            ],
            "iLike": [
                625
            ],
            "in": [
                625
            ],
            "is": [
                1
            ],
            "isNot": [
                1
            ],
            "like": [
                625
            ],
            "lt": [
                625
            ],
            "lte": [
                625
            ],
            "neq": [
                625
            ],
            "notILike": [
                625
            ],
            "notIn": [
                625
            ],
            "notLike": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "UnsubscribeHostnameStatus": {},
        "UnsubscribeTopic": {
            "createdAt": [
                250
            ],
            "description": [
                4
            ],
            "id": [
                625
            ],
            "name": [
                4
            ],
            "updatedAt": [
                250
            ],
            "visibility": [
                629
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
                625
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
                625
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
                382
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
                382
            ],
            "roleId": [
                625
            ],
            "triggers": [
                382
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
                625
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
                625
            ],
            "isSyncEnabled": [
                1
            ],
            "messagingProviderUniversalIdentifier": [
                625
            ],
            "visibility": [
                422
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
            "id": [
                4
            ],
            "__typename": [
                4
            ]
        },
        "UpdateApplicationRegistrationBillingPriceInput": {
            "amountCents": [
                2
            ],
            "applicationRegistrationId": [
                4
            ],
            "freeQuantity": [
                2
            ],
            "label": [
                4
            ],
            "per": [
                67
            ],
            "universalIdentifier": [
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
                638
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
                640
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
                625
            ],
            "update": [
                642
            ],
            "__typename": [
                4
            ]
        },
        "UpdateCalendarChannelInputUpdates": {
            "contactAutoCreationPolicy": [
                160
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
                163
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
                625
            ],
            "availabilityType": [
                191
            ],
            "engineComponentKey": [
                287
            ],
            "hotKeys": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                625
            ],
            "isPinned": [
                1
            ],
            "label": [
                4
            ],
            "pageLayoutId": [
                625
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "UpdateFieldInput": {
            "defaultValue": [
                382
            ],
            "description": [
                4
            ],
            "formula": [
                382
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
                382
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                625
            ],
            "options": [
                382
            ],
            "settings": [
                382
            ],
            "translations": [
                436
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
                625
            ],
            "update": [
                647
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
                342
            ],
            "completedStepChatThreadId": [
                4
            ],
            "isHidden": [
                1
            ],
            "selectedStepActionKey": [
                342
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
                625
            ],
            "update": [
                652
            ],
            "__typename": [
                4
            ]
        },
        "UpdateLogicFunctionFromSourceInputUpdates": {
            "cronTriggerSettings": [
                382
            ],
            "databaseEventTriggerSettings": [
                382
            ],
            "description": [
                4
            ],
            "handlerName": [
                4
            ],
            "httpRouteTriggerSettings": [
                382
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
                382
            ],
            "workflowActionTriggerSettings": [
                382
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMcpServerInput": {
            "id": [
                625
            ],
            "update": [
                654
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMcpServerInputUpdates": {
            "connectionProviderId": [
                625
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
                202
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
                625
            ],
            "update": [
                656
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMessageChannelInputUpdates": {
            "contactAutoCreationPolicy": [
                417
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
                424
            ],
            "visibility": [
                422
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMessageFolderInput": {
            "id": [
                625
            ],
            "update": [
                658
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
                625
            ],
            "update": [
                658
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
                382
            ],
            "folderId": [
                625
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
                625
            ],
            "parentId": [
                625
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
                625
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
                625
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
                455
            ],
            "shortcut": [
                4
            ],
            "translations": [
                436
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneFieldMetadataInput": {
            "id": [
                625
            ],
            "update": [
                645
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneNavigationMenuItemInput": {
            "id": [
                625
            ],
            "update": [
                660
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneObjectInput": {
            "id": [
                625
            ],
            "update": [
                661
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutFilterBindingInput": {
            "fieldMetadataId": [
                625
            ],
            "pageLayoutWidgetId": [
                625
            ],
            "relationTargetFieldMetadataId": [
                625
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
                665
            ],
            "defaultValue": [
                474
            ],
            "fieldMetadataId": [
                625
            ],
            "icon": [
                4
            ],
            "id": [
                625
            ],
            "label": [
                4
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                625
            ],
            "type": [
                475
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
                625
            ],
            "type": [
                478
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutTabInput": {
            "conditionalAvailability": [
                382
            ],
            "icon": [
                4
            ],
            "layoutMode": [
                477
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
                382
            ],
            "icon": [
                4
            ],
            "id": [
                625
            ],
            "layoutMode": [
                477
            ],
            "position": [
                9
            ],
            "title": [
                4
            ],
            "widgets": [
                671
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWidgetInput": {
            "conditionalAvailability": [
                382
            ],
            "configuration": [
                382
            ],
            "isActive": [
                1
            ],
            "objectMetadataId": [
                625
            ],
            "pageLayoutTabId": [
                625
            ],
            "position": [
                382
            ],
            "title": [
                4
            ],
            "type": [
                773
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWidgetWithIdInput": {
            "conditionalAvailability": [
                382
            ],
            "configuration": [
                382
            ],
            "id": [
                625
            ],
            "objectMetadataId": [
                625
            ],
            "pageLayoutTabId": [
                625
            ],
            "position": [
                382
            ],
            "title": [
                4
            ],
            "type": [
                773
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWithTabsInput": {
            "filters": [
                666
            ],
            "isFirstTabPinned": [
                1
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                625
            ],
            "tabs": [
                669
            ],
            "type": [
                478
            ],
            "__typename": [
                4
            ]
        },
        "UpdateRelatedRecordPathInput": {
            "id": [
                625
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
                625
            ],
            "update": [
                675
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
                625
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
                599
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
                625
            ],
            "isActive": [
                1
            ],
            "label": [
                4
            ],
            "translations": [
                436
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
                629
            ],
            "__typename": [
                4
            ]
        },
        "UpdateUsageLimitInput": {
            "id": [
                625
            ],
            "payload": [
                237
            ],
            "__typename": [
                4
            ]
        },
        "UpdateValidationRuleInput": {
            "id": [
                625
            ],
            "update": [
                682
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
                625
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
                625
            ],
            "update": [
                684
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
                625
            ],
            "update": [
                686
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
                382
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
                756
            ],
            "relationTargetFieldMetadataId": [
                625
            ],
            "size": [
                9
            ],
            "viewFieldGroupId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterGroupInput": {
            "id": [
                625
            ],
            "logicalOperator": [
                761
            ],
            "parentViewFilterGroupId": [
                625
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "viewId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterInput": {
            "id": [
                625
            ],
            "update": [
                689
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterInputUpdates": {
            "fieldMetadataId": [
                625
            ],
            "operand": [
                762
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                625
            ],
            "subFieldName": [
                4
            ],
            "value": [
                382
            ],
            "viewFilterGroupId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewGroupInput": {
            "id": [
                625
            ],
            "update": [
                691
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewGroupInputUpdates": {
            "fieldMetadataId": [
                625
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
                625
            ],
            "calendarFieldMetadataId": [
                625
            ],
            "calendarLayout": [
                747
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                625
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
                625
            ],
            "kanbanColumnWidth": [
                2
            ],
            "listPinnedFieldMetadataId": [
                625
            ],
            "mainGroupByFieldMetadataId": [
                625
            ],
            "name": [
                4
            ],
            "openRecordIn": [
                765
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
                436
            ],
            "type": [
                769
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewSortInput": {
            "id": [
                625
            ],
            "update": [
                694
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewSortInputUpdates": {
            "direction": [
                768
            ],
            "relationTargetFieldMetadataId": [
                625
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
                625
            ],
            "update": [
                696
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
                625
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
                382
            ],
            "allowImpersonation": [
                1
            ],
            "customDomain": [
                4
            ],
            "defaultRoleId": [
                625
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
                784
            ],
            "__typename": [
                4
            ]
        },
        "UpdateWorkspaceMemberSettingsInput": {
            "update": [
                382
            ],
            "workspaceMemberId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "Upload": {},
        "UpsertFieldPermissionsInput": {
            "fieldPermissions": [
                320
            ],
            "roleId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetFieldInput": {
            "conditionalAvailability": [
                382
            ],
            "fieldMetadataId": [
                625
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "viewFieldId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetGroupInput": {
            "fields": [
                703
            ],
            "id": [
                625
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
                703
            ],
            "groups": [
                704
            ],
            "widgetId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "UpsertObjectPermissionsInput": {
            "objectPermissions": [
                457
            ],
            "roleId": [
                625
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRoleApplicationsInput": {
            "roleApplications": [
                531
            ],
            "roleId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRowLevelPermissionRulesInput": {
            "objectMetadataId": [
                625
            ],
            "roleId": [
                625
            ],
            "rules": [
                540
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRowLevelPermissionRulesResult": {
            "predicateGroups": [
                536
            ],
            "predicates": [
                535
            ],
            "rules": [
                539
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetInput": {
            "view": [
                715
            ],
            "viewFields": [
                712
            ],
            "viewFilterGroups": [
                713
            ],
            "viewFilters": [
                714
            ],
            "viewSorts": [
                716
            ],
            "widgetId": [
                625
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
                625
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
                625
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewFilterGroupInput": {
            "id": [
                625
            ],
            "logicalOperator": [
                761
            ],
            "parentViewFilterGroupId": [
                625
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
                625
            ],
            "id": [
                625
            ],
            "operand": [
                762
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                625
            ],
            "subFieldName": [
                4
            ],
            "value": [
                382
            ],
            "viewFilterGroupId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewSettingsInput": {
            "calendarEndFieldMetadataId": [
                625
            ],
            "calendarFieldMetadataId": [
                625
            ],
            "calendarLayout": [
                747
            ],
            "kanbanAggregateOperation": [
                32
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                625
            ],
            "kanbanColumnWidth": [
                2
            ],
            "mainGroupByFieldMetadataId": [
                625
            ],
            "openRecordIn": [
                765
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                769
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewSortInput": {
            "direction": [
                768
            ],
            "fieldMetadataId": [
                625
            ],
            "id": [
                625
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
                250
            ],
            "periodStart": [
                250
            ],
            "timeSeries": [
                731
            ],
            "usageByApplication": [
                720
            ],
            "usageByModel": [
                720
            ],
            "usageByOperationType": [
                720
            ],
            "usageByUser": [
                720
            ],
            "userDailyUsage": [
                733
            ],
            "__typename": [
                4
            ]
        },
        "UsageAnalyticsInput": {
            "operationTypes": [
                723
            ],
            "periodEnd": [
                250
            ],
            "periodStart": [
                250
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
                130
            ],
            "createdAt": [
                250
            ],
            "id": [
                625
            ],
            "limitKind": [
                4
            ],
            "limitValue": [
                130
            ],
            "operationType": [
                723
            ],
            "periodCount": [
                2
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                730
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                732
            ],
            "updatedAt": [
                250
            ],
            "__typename": [
                4
            ]
        },
        "UsageLimitOperationDefinition": {
            "allowedUnits": [
                732
            ],
            "operationType": [
                723
            ],
            "__typename": [
                4
            ]
        },
        "UsageOperationType": {},
        "UsageQuotaDefinition": {
            "allowedOperations": [
                722
            ],
            "allowedSpenderTypes": [
                4
            ],
            "limitKind": [
                4
            ],
            "operatorOnlyScopes": [
                726
            ],
            "resourceType": [
                730
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaDefinitions": {
            "definitions": [
                724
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
                723
            ],
            "periodUnit": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                732
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaScopeConsumption": {
            "consumedValue": [
                130
            ],
            "periodEnd": [
                250
            ],
            "periodStart": [
                250
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaScopeInput": {
            "operationType": [
                723
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                730
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                732
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaWithConsumption": {
            "consumedValue": [
                130
            ],
            "id": [
                625
            ],
            "isEnforced": [
                1
            ],
            "limitValue": [
                130
            ],
            "operationType": [
                723
            ],
            "periodEnd": [
                250
            ],
            "periodStart": [
                250
            ],
            "periodUnit": [
                4
            ],
            "remainingValue": [
                130
            ],
            "resourceType": [
                730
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
                732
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
                731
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
                121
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
                250
            ],
            "currentUserWorkspace": [
                738
            ],
            "currentWorkspace": [
                778
            ],
            "deletedAt": [
                250
            ],
            "deletedWorkspaceMembers": [
                264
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
                625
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
                464
            ],
            "previousOnboardingStatus": [
                464
            ],
            "supportUserHash": [
                4
            ],
            "updatedAt": [
                250
            ],
            "userVars": [
                383
            ],
            "userWorkspaces": [
                738
            ],
            "workspaceMember": [
                788
            ],
            "workspaceMembers": [
                788
            ],
            "workspaces": [
                738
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
                382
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
                250
            ],
            "expiresAt": [
                250
            ],
            "id": [
                625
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
                250
            ],
            "region": [
                4
            ],
            "userAgent": [
                4
            ],
            "workspaceId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "UserWorkspace": {
            "createdAt": [
                250
            ],
            "deletedAt": [
                250
            ],
            "id": [
                625
            ],
            "inboxAttentionPreferences": [
                363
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
                463
            ],
            "permissionFlags": [
                488
            ],
            "twoFactorAuthenticationMethodSummary": [
                621
            ],
            "unauthorizedApplicationIds": [
                625
            ],
            "updatedAt": [
                250
            ],
            "user": [
                734
            ],
            "userId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "ValidateApprovedAccessDomainInput": {
            "approvedAccessDomainId": [
                625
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
                625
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
                625
            ],
            "expression": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                625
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
                625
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
                115
            ],
            "workspaceUrls": [
                797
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
                625
            ],
            "calendarEndFieldMetadataId": [
                625
            ],
            "calendarFieldMetadataId": [
                625
            ],
            "calendarLayout": [
                747
            ],
            "createdAt": [
                250
            ],
            "createdByUserWorkspaceId": [
                625
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                625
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
                625
            ],
            "kanbanColumnWidth": [
                2
            ],
            "key": [
                764
            ],
            "listPinnedFieldMetadataId": [
                625
            ],
            "mainGroupByFieldMetadataId": [
                625
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                625
            ],
            "openRecordIn": [
                765
            ],
            "position": [
                9
            ],
            "presetFilter": [
                766
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                769
            ],
            "universalIdentifier": [
                625
            ],
            "updatedAt": [
                250
            ],
            "viewFieldGroups": [
                750
            ],
            "viewFields": [
                749
            ],
            "viewFilterGroups": [
                760
            ],
            "viewFilters": [
                759
            ],
            "viewGroups": [
                763
            ],
            "viewSorts": [
                767
            ],
            "workspaceId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "ViewCalendarLayout": {},
        "ViewConfiguration": {
            "configurationType": [
                772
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
                625
            ],
            "conditionalAvailability": [
                382
            ],
            "createdAt": [
                250
            ],
            "fieldMetadataId": [
                625
            ],
            "id": [
                625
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
                751
            ],
            "relationTargetFieldMetadataId": [
                625
            ],
            "size": [
                9
            ],
            "universalIdentifier": [
                625
            ],
            "updatedAt": [
                250
            ],
            "viewFieldGroupId": [
                625
            ],
            "viewId": [
                625
            ],
            "workspaceId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldGroup": {
            "createdAt": [
                250
            ],
            "id": [
                625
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
                250
            ],
            "viewFields": [
                749
            ],
            "viewId": [
                625
            ],
            "workspaceId": [
                625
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
                753
            ],
            "filters": [
                752
            ],
            "limit": [
                2
            ],
            "sorts": [
                757
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilter": {
            "fieldMetadataId": [
                625
            ],
            "filterGroupId": [
                625
            ],
            "id": [
                625
            ],
            "operand": [
                762
            ],
            "relationTargetFieldMetadataId": [
                625
            ],
            "subFieldName": [
                4
            ],
            "value": [
                382
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterGroup": {
            "id": [
                625
            ],
            "logicalOperator": [
                761
            ],
            "parentFilterGroupId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterGroupInput": {
            "id": [
                625
            ],
            "logicalOperator": [
                761
            ],
            "parentFilterGroupId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterInput": {
            "fieldMetadataId": [
                625
            ],
            "filterGroupId": [
                625
            ],
            "id": [
                625
            ],
            "operand": [
                762
            ],
            "relationTargetFieldMetadataId": [
                625
            ],
            "subFieldName": [
                4
            ],
            "value": [
                382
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
                754
            ],
            "filters": [
                755
            ],
            "limit": [
                2
            ],
            "sorts": [
                758
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeSort": {
            "direction": [
                768
            ],
            "fieldMetadataId": [
                625
            ],
            "relationTargetFieldMetadataId": [
                625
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
                768
            ],
            "fieldMetadataId": [
                625
            ],
            "relationTargetFieldMetadataId": [
                625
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
                250
            ],
            "fieldMetadataId": [
                625
            ],
            "id": [
                625
            ],
            "isActive": [
                1
            ],
            "operand": [
                762
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                625
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                250
            ],
            "value": [
                382
            ],
            "viewFilterGroupId": [
                625
            ],
            "viewId": [
                625
            ],
            "workspaceId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "ViewFilterGroup": {
            "createdAt": [
                250
            ],
            "id": [
                625
            ],
            "isActive": [
                1
            ],
            "logicalOperator": [
                761
            ],
            "parentViewFilterGroupId": [
                625
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "updatedAt": [
                250
            ],
            "viewId": [
                625
            ],
            "workspaceId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "ViewFilterGroupLogicalOperator": {},
        "ViewFilterOperand": {},
        "ViewGroup": {
            "createdAt": [
                250
            ],
            "fieldValue": [
                4
            ],
            "id": [
                625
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
                250
            ],
            "viewId": [
                625
            ],
            "workspaceId": [
                625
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
                250
            ],
            "direction": [
                768
            ],
            "fieldMetadataId": [
                625
            ],
            "id": [
                625
            ],
            "isActive": [
                1
            ],
            "relationTargetFieldMetadataId": [
                625
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                250
            ],
            "viewId": [
                625
            ],
            "workspaceId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "ViewSortDirection": {},
        "ViewType": {},
        "Webhook": {
            "applicationId": [
                625
            ],
            "createdAt": [
                250
            ],
            "deletedAt": [
                250
            ],
            "description": [
                4
            ],
            "id": [
                625
            ],
            "operations": [
                4
            ],
            "role": [
                529
            ],
            "secret": [
                4
            ],
            "targetUrl": [
                4
            ],
            "updatedAt": [
                250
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
                124
            ],
            "on_CalendarConfiguration": [
                164
            ],
            "on_CallRecordingSummaryConfiguration": [
                168
            ],
            "on_CallRecordingTranscriptConfiguration": [
                169
            ],
            "on_ChatConfiguration": [
                178
            ],
            "on_ChatThreadsConfiguration": [
                181
            ],
            "on_EmailThreadConfiguration": [
                280
            ],
            "on_EmailsConfiguration": [
                284
            ],
            "on_FieldConfiguration": [
                313
            ],
            "on_FieldRichTextConfiguration": [
                321
            ],
            "on_FieldsConfiguration": [
                322
            ],
            "on_FilesConfiguration": [
                328
            ],
            "on_FormFieldConfiguration": [
                331
            ],
            "on_FrontComponentConfiguration": [
                333
            ],
            "on_IframeConfiguration": [
                353
            ],
            "on_LineChartConfiguration": [
                386
            ],
            "on_MessageCampaignBodyConfiguration": [
                413
            ],
            "on_MessageCampaignDetailsConfiguration": [
                414
            ],
            "on_NotesConfiguration": [
                447
            ],
            "on_PieChartConfiguration": [
                489
            ],
            "on_RecordTableConfiguration": [
                519
            ],
            "on_StandaloneRichTextConfiguration": [
                587
            ],
            "on_TasksConfiguration": [
                600
            ],
            "on_TimelineConfiguration": [
                604
            ],
            "on_ViewConfiguration": [
                748
            ],
            "on_WorkflowConfiguration": [
                775
            ],
            "on_WorkflowRunConfiguration": [
                776
            ],
            "on_WorkflowVersionConfiguration": [
                777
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
                772
            ],
            "__typename": [
                4
            ]
        },
        "WorkflowRunConfiguration": {
            "configurationType": [
                772
            ],
            "__typename": [
                4
            ]
        },
        "WorkflowVersionConfiguration": {
            "configurationType": [
                772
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
                779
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
                382
            ],
            "allowImpersonation": [
                1
            ],
            "allowedEmbeddingOrigins": [
                4
            ],
            "billingCustomer": [
                136
            ],
            "billingEntitlements": [
                138
            ],
            "billingSubscriptions": [
                151
            ],
            "createdAt": [
                250
            ],
            "currentBillingSubscription": [
                151
            ],
            "customDomain": [
                4
            ],
            "databaseSchema": [
                4
            ],
            "defaultRole": [
                529
            ],
            "deletedAt": [
                250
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
                310
            ],
            "hasValidEnterpriseValidityToken": [
                1
            ],
            "hasValidSignedEnterpriseKey": [
                1
            ],
            "id": [
                625
            ],
            "iframeMediaPermissions": [
                354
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
                625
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
                250
            ],
            "viewFields": [
                749
            ],
            "viewFilterGroups": [
                760
            ],
            "viewFilters": [
                759
            ],
            "viewGroups": [
                763
            ],
            "viewSorts": [
                767
            ],
            "views": [
                746
            ],
            "workspaceCustomApplication": [
                58
            ],
            "workspaceCustomApplicationId": [
                4
            ],
            "workspaceDiscoverability": [
                784
            ],
            "workspaceMembersCount": [
                9
            ],
            "workspaceUrls": [
                797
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
                382
            ],
            "outcome": [
                781
            ],
            "personEnrichment": [
                382
            ],
            "personOutcome": [
                795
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
                625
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
                250
            ],
            "id": [
                625
            ],
            "roleId": [
                625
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
                790
            ],
            "id": [
                625
            ],
            "locale": [
                4
            ],
            "name": [
                335
            ],
            "numberFormat": [
                791
            ],
            "openRecordIn": [
                467
            ],
            "roles": [
                529
            ],
            "timeFormat": [
                792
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
                625
            ],
            "userWorkspaceId": [
                625
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceMemberApplicationVariables": {
            "userWorkspaceId": [
                625
            ],
            "variables": [
                735
            ],
            "workspaceMemberId": [
                625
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
                382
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
                625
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
                625
            ],
            "workspaceUrls": [
                797
            ],
            "__typename": [
                4
            ]
        }
    }
}