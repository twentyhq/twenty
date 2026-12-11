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
        61,
        62,
        63,
        64,
        75,
        84,
        97,
        103,
        116,
        120,
        121,
        123,
        127,
        131,
        136,
        139,
        144,
        152,
        153,
        154,
        155,
        157,
        159,
        166,
        169,
        183,
        188,
        191,
        193,
        240,
        241,
        268,
        272,
        273,
        277,
        289,
        295,
        301,
        305,
        308,
        315,
        332,
        334,
        340,
        342,
        352,
        358,
        365,
        372,
        373,
        374,
        386,
        388,
        406,
        407,
        408,
        409,
        410,
        411,
        413,
        414,
        415,
        418,
        419,
        421,
        426,
        431,
        435,
        444,
        451,
        453,
        456,
        464,
        466,
        467,
        472,
        476,
        500,
        502,
        503,
        511,
        523,
        524,
        533,
        539,
        561,
        564,
        569,
        580,
        581,
        583,
        585,
        611,
        613,
        615,
        685,
        706,
        713,
        715,
        719,
        730,
        744,
        745,
        747,
        748,
        749,
        751,
        752,
        755,
        756,
        757,
        762,
        764,
        767,
        773,
        774,
        775,
        778,
        779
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
                611
            ],
            "workspaceMemberIds": [
                611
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
                372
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
                611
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
                241
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                372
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
                372
            ],
            "roleId": [
                611
            ],
            "triggers": [
                372
            ],
            "universalIdentifier": [
                611
            ],
            "updatedAt": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatChannel": {
            "applicationId": [
                611
            ],
            "color": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                611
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
                611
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
                611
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "AgentChatChannelThreadStatus": {},
        "AgentChatEvent": {
            "event": [
                372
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
                241
            ],
            "deletedAt": [
                241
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
                241
            ],
            "__typename": [
                4
            ]
        },
        "ID": {},
        "AgentChatThreadParticipant": {
            "archivedAt": [
                241
            ],
            "id": [
                611
            ],
            "isSubscribed": [
                1
            ],
            "lastMentionedAt": [
                241
            ],
            "lastReadAt": [
                241
            ],
            "mentionsResolvedAt": [
                241
            ],
            "snoozedUntil": [
                241
            ],
            "threadId": [
                611
            ],
            "updatedAt": [
                241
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "AgentMessage": {
            "agentId": [
                611
            ],
            "createdAt": [
                241
            ],
            "id": [
                611
            ],
            "isBuiltInAssistant": [
                1
            ],
            "parts": [
                24
            ],
            "processedAt": [
                241
            ],
            "reactions": [
                25
            ],
            "role": [
                4
            ],
            "senderApplicationId": [
                611
            ],
            "senderWorkspaceMemberId": [
                611
            ],
            "status": [
                4
            ],
            "threadId": [
                611
            ],
            "turnId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "AgentMessagePart": {
            "createdAt": [
                241
            ],
            "errorMessage": [
                4
            ],
            "fileFilename": [
                4
            ],
            "fileId": [
                611
            ],
            "fileMediaType": [
                4
            ],
            "fileUrl": [
                4
            ],
            "id": [
                611
            ],
            "messageId": [
                611
            ],
            "orderIndex": [
                2
            ],
            "providerExecuted": [
                1
            ],
            "providerMetadata": [
                372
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
                372
            ],
            "toolName": [
                4
            ],
            "toolOutput": [
                372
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
                611
            ],
            "emoji": [
                4
            ],
            "hasAssistantReacted": [
                1
            ],
            "workspaceMemberIds": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "AgentRecentRun": {
            "createdAt": [
                241
            ],
            "id": [
                611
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
                241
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
                241
            ],
            "errorMessage": [
                4
            ],
            "id": [
                611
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
                241
            ],
            "status": [
                30
            ],
            "threadId": [
                611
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
                611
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
                611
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
                611
            ],
            "aggregateOperation": [
                32
            ],
            "configurationType": [
                755
            ],
            "description": [
                4
            ],
            "displayDataLabel": [
                1
            ],
            "filter": [
                372
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "label": [
                4
            ],
            "numberFormat": [
                169
            ],
            "prefix": [
                4
            ],
            "ratioAggregateConfig": [
                495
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
                123
            ],
            "kind": [
                4
            ],
            "limitValue": [
                123
            ],
            "periodEnd": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "AiChatUserCreditsUsage": {
            "consumedValue": [
                123
            ],
            "limitValue": [
                123
            ],
            "periodEnd": [
                241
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
                241
            ],
            "expiresAt": [
                241
            ],
            "id": [
                611
            ],
            "name": [
                4
            ],
            "revokedAt": [
                241
            ],
            "role": [
                517
            ],
            "updatedAt": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "ApiKeyForRole": {
            "expiresAt": [
                241
            ],
            "id": [
                611
            ],
            "name": [
                4
            ],
            "revokedAt": [
                241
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
                188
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
                372
            ],
            "__typename": [
                4
            ]
        },
        "AppKeyValueScope": {},
        "AppMessageAttachmentInput": {
            "fileId": [
                611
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
            "participants": [
                57
            ],
            "receivedAt": [
                241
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
                611
            ],
            "role": [
                415
            ],
            "workspaceMemberId": [
                611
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
                99
            ],
            "applicationRegistrationId": [
                611
            ],
            "applicationVariables": [
                102
            ],
            "autoUpgrade": [
                1
            ],
            "availablePackages": [
                372
            ],
            "canBeUninstalled": [
                1
            ],
            "commandMenuItems": [
                182
            ],
            "content": [
                70
            ],
            "createdAt": [
                241
            ],
            "defaultLogicFunctionRole": [
                517
            ],
            "defaultRoleId": [
                4
            ],
            "description": [
                4
            ],
            "frontComponents": [
                322
            ],
            "functionsBaseUrl": [
                4
            ],
            "grantRoleId": [
                611
            ],
            "grantedIframeMediaPermissions": [
                344
            ],
            "healthCheckLogicFunctionId": [
                611
            ],
            "id": [
                611
            ],
            "isUninstallBlockedByOtherWorkspaceInstallations": [
                1
            ],
            "logicFunctions": [
                385
            ],
            "logoFileId": [
                611
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "objects": [
                437
            ],
            "packageJsonChecksum": [
                4
            ],
            "packageJsonFileId": [
                611
            ],
            "pendingPermissions": [
                93
            ],
            "primaryPublicDomainId": [
                611
            ],
            "requestedIframeMediaPermissions": [
                344
            ],
            "requestedRoleId": [
                611
            ],
            "runHealthCheckOnUserPreferences": [
                1
            ],
            "settingsCustomTabFrontComponentId": [
                611
            ],
            "settingsMenuItems": [
                563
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationAuthorization": {
            "applicationId": [
                611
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
                241
            ],
            "id": [
                611
            ],
            "lastAuthorizedAt": [
                241
            ],
            "lastUsedAt": [
                241
            ],
            "marketplaceAppUniversalIdentifier": [
                4
            ],
            "scopes": [
                4
            ],
            "userId": [
                611
            ],
            "workspaceId": [
                611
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
                62
            ],
            "currency": [
                61
            ],
            "label": [
                4
            ],
            "per": [
                64
            ],
            "type": [
                63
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationConnectedAccountDTO": {
            "applicationId": [
                611
            ],
            "archivedAt": [
                241
            ],
            "authFailedAt": [
                241
            ],
            "authFailedReason": [
                4
            ],
            "connectionParameters": [
                491
            ],
            "connectionProviderId": [
                611
            ],
            "createdAt": [
                241
            ],
            "handle": [
                4
            ],
            "handleAliases": [
                4
            ],
            "id": [
                611
            ],
            "isOwnedByCurrentUser": [
                1
            ],
            "lastCredentialsRefreshedAt": [
                241
            ],
            "lastSignedInAt": [
                241
            ],
            "name": [
                4
            ],
            "provider": [
                4
            ],
            "scope": [
                188
            ],
            "scopes": [
                4
            ],
            "updatedAt": [
                241
            ],
            "userWorkspaceId": [
                611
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
                611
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
                611
            ],
            "logoUrl": [
                4
            ],
            "name": [
                4
            ],
            "oauth": [
                69
            ],
            "scope": [
                193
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
                71
            ],
            "commandMenuItems": [
                71
            ],
            "connectionProviders": [
                71
            ],
            "fields": [
                71
            ],
            "frontComponents": [
                71
            ],
            "indexes": [
                71
            ],
            "logicFunctions": [
                71
            ],
            "mcpServers": [
                71
            ],
            "navigationMenuItems": [
                71
            ],
            "objects": [
                71
            ],
            "pageLayoutTabs": [
                71
            ],
            "pageLayouts": [
                71
            ],
            "permissionFlags": [
                71
            ],
            "publicAssets": [
                71
            ],
            "roles": [
                71
            ],
            "skills": [
                71
            ],
            "translations": [
                71
            ],
            "viewFields": [
                71
            ],
            "views": [
                71
            ],
            "workflows": [
                71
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
                73
            ],
            "coverage": [
                74
            ],
            "files": [
                76
            ],
            "manifest": [
                372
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
                97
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
                75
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
                315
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
                611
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
                315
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
                315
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
                241
            ],
            "fileFolder": [
                315
            ],
            "fileId": [
                611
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
                82
            ],
            "description": [
                4
            ],
            "status": [
                84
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
                86
            ],
            "bucketSizeInSeconds": [
                2
            ],
            "creditUsage": [
                87
            ],
            "creditsUsed": [
                9
            ],
            "failedRunCount": [
                2
            ],
            "functions": [
                88
            ],
            "issues": [
                89
            ],
            "lifecycle": [
                90
            ],
            "lifecycleFailureCount": [
                2
            ],
            "lookbackInHours": [
                2
            ],
            "periodEnd": [
                241
            ],
            "periodStart": [
                241
            ],
            "rateLimitEventCount": [
                2
            ],
            "runCount": [
                2
            ],
            "versions": [
                91
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationMonitoringActivityBucket": {
            "bucketStart": [
                241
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
                241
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
                241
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
                241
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
                611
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
                94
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
                92
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationPreferences": {
            "applicationId": [
                611
            ],
            "connectionProviders": [
                68
            ],
            "settingsMenuItems": [
                563
            ],
            "variables": [
                718
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistration": {
            "createdAt": [
                241
            ],
            "galleryImagesUrls": [
                4
            ],
            "id": [
                611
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
                611
            ],
            "sourcePackage": [
                4
            ],
            "sourceType": [
                97
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                241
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
                238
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
                728
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistrationSummary": {
            "id": [
                611
            ],
            "latestAvailableVersion": [
                4
            ],
            "logoUrl": [
                4
            ],
            "sourceType": [
                97
            ],
            "__typename": [
                4
            ]
        },
        "ApplicationRegistrationVariable": {
            "createdAt": [
                241
            ],
            "description": [
                4
            ],
            "id": [
                611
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
                372
            ],
            "type": [
                4
            ],
            "updatedAt": [
                241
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
                108
            ],
            "applicationRefreshToken": [
                108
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
                611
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
                372
            ],
            "scope": [
                103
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
                241
            ],
            "domain": [
                4
            ],
            "id": [
                611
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
                611
            ],
            "workspaceMemberIds": [
                611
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
                538
            ],
            "__typename": [
                4
            ]
        },
        "AuthToken": {
            "expiresAt": [
                241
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
                108
            ],
            "refreshToken": [
                108
            ],
            "__typename": [
                4
            ]
        },
        "AuthTokens": {
            "tokens": [
                109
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
                611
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
                537
            ],
            "workspaceUrls": [
                780
            ],
            "__typename": [
                4
            ]
        },
        "AvailableWorkspaces": {
            "availableWorkspacesForSignIn": [
                113
            ],
            "availableWorkspacesForSignUp": [
                113
            ],
            "__typename": [
                4
            ]
        },
        "AvailableWorkspacesAndAccessTokens": {
            "availableWorkspaces": [
                114
            ],
            "tokens": [
                109
            ],
            "__typename": [
                4
            ]
        },
        "AxisNameDisplay": {},
        "BarChartConfiguration": {
            "aggregateFieldMetadataId": [
                611
            ],
            "aggregateOperation": [
                32
            ],
            "axisNameDisplay": [
                116
            ],
            "color": [
                4
            ],
            "configurationType": [
                755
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
                372
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "groupMode": [
                120
            ],
            "isCumulative": [
                1
            ],
            "layout": [
                121
            ],
            "numberFormat": [
                169
            ],
            "omitNullValues": [
                1
            ],
            "primaryAxisDateGranularity": [
                451
            ],
            "primaryAxisGroupByFieldMetadataId": [
                611
            ],
            "primaryAxisGroupBySubFieldName": [
                4
            ],
            "primaryAxisManualSortOrder": [
                4
            ],
            "primaryAxisOrderBy": [
                340
            ],
            "rangeMax": [
                9
            ],
            "rangeMin": [
                9
            ],
            "secondaryAxisGroupByDateGranularity": [
                451
            ],
            "secondaryAxisGroupByFieldMetadataId": [
                611
            ],
            "secondaryAxisGroupBySubFieldName": [
                4
            ],
            "secondaryAxisManualSortOrder": [
                4
            ],
            "secondaryAxisOrderBy": [
                340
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
                372
            ],
            "formattedToRawLookup": [
                372
            ],
            "groupMode": [
                120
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
                121
            ],
            "series": [
                122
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
                372
            ],
            "objectMetadataId": [
                611
            ],
            "pageFilterValues": [
                457
            ],
            "widgetId": [
                611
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
                148
            ],
            "__typename": [
                4
            ]
        },
        "BillingApplicationConnectedAccountOwner": {
            "billingSubscriptionItemId": [
                611
            ],
            "connectedAccountCount": [
                2
            ],
            "userWorkspaceId": [
                611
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
                127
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
                611
            ],
            "stripeCustomerEmail": [
                4
            ],
            "userCreditsFallback": [
                719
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
                143
            ],
            "currentBillingSubscription": [
                143
            ],
            "hasPaymentMethod": [
                1
            ],
            "status": [
                581
            ],
            "__typename": [
                4
            ]
        },
        "BillingEntitlement": {
            "key": [
                131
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
                140
            ],
            "name": [
                4
            ],
            "prices": [
                137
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
                132
            ],
            "downgradePlanKeys": [
                136
            ],
            "isCheckoutDefault": [
                1
            ],
            "isSellable": [
                1
            ],
            "planKey": [
                136
            ],
            "resourceCreditProducts": [
                132
            ],
            "upgradePlanKeys": [
                136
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
                580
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
                140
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
                136
            ],
            "productKey": [
                139
            ],
            "__typename": [
                4
            ]
        },
        "BillingResourceCreditUsage": {
            "periodEnd": [
                241
            ],
            "periodStart": [
                241
            ],
            "productKey": [
                139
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
                145
            ],
            "cancelAt": [
                241
            ],
            "collectionMethod": [
                144
            ],
            "currentPeriodEnd": [
                241
            ],
            "hasUserCredits": [
                1
            ],
            "id": [
                611
            ],
            "interval": [
                580
            ],
            "isCreditOneTimeTopUpAllowed": [
                1
            ],
            "metadata": [
                372
            ],
            "phases": [
                146
            ],
            "status": [
                581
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
                64
            ],
            "billingProduct": [
                138
            ],
            "creditAmount": [
                9
            ],
            "hasReachedCurrentPeriodCap": [
                1
            ],
            "id": [
                611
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
                147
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
                143
            ],
            "currentBillingSubscription": [
                143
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
                187
            ],
            "connectedAccountId": [
                611
            ],
            "contactAutoCreationPolicy": [
                152
            ],
            "createdAt": [
                241
            ],
            "excludePrivateEvents": [
                1
            ],
            "handle": [
                4
            ],
            "id": [
                611
            ],
            "isContactAutoCreationEnabled": [
                1
            ],
            "isSyncEnabled": [
                1
            ],
            "syncStage": [
                153
            ],
            "syncStageStartedAt": [
                241
            ],
            "syncStatus": [
                154
            ],
            "syncedAt": [
                241
            ],
            "throttleFailureCount": [
                9
            ],
            "updatedAt": [
                241
            ],
            "visibility": [
                155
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
                755
            ],
            "__typename": [
                4
            ]
        },
        "CalendarEventRecurrenceFrequency": {},
        "CalendarEventRecurrenceInput": {
            "daysOfWeek": [
                159
            ],
            "endDate": [
                4
            ],
            "endOccurrenceCount": [
                2
            ],
            "frequency": [
                157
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
                755
            ],
            "__typename": [
                4
            ]
        },
        "CallRecordingTranscriptConfiguration": {
            "configurationType": [
                755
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
                166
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
                755
            ],
            "__typename": [
                4
            ]
        },
        "ChatStreamCatchupChunks": {
            "chunks": [
                372
            ],
            "error": [
                172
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
                755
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
                431
            ],
            "modelFamilyLabel": [
                4
            ],
            "modelId": [
                4
            ],
            "nativeCapabilities": [
                433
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
                176
            ],
            "aiModelTiers": [
                178
            ],
            "aiModels": [
                177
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
                107
            ],
            "billing": [
                124
            ],
            "calendarBookingPageId": [
                4
            ],
            "canManageFeatureFlags": [
                1
            ],
            "captcha": [
                165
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
                180
            ],
            "publicFeatureFlags": [
                489
            ],
            "publicFunctionDomain": [
                4
            ],
            "sentry": [
                558
            ],
            "serverUrl": [
                4
            ],
            "signInPrefilled": [
                1
            ],
            "support": [
                582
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
                241
            ],
            "link": [
                4
            ],
            "startAt": [
                241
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
                611
            ],
            "availabilityCoreObjectName": [
                4
            ],
            "availabilityNativePageKey": [
                4
            ],
            "availabilityObjectMetadataId": [
                611
            ],
            "availabilityType": [
                183
            ],
            "conditionalAvailability": [
                372
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalPinned": [
                372
            ],
            "conditionalPinnedExpression": [
                4
            ],
            "coreWorkflowVersionId": [
                611
            ],
            "createdAt": [
                241
            ],
            "engineComponentKey": [
                277
            ],
            "frontComponent": [
                322
            ],
            "frontComponentId": [
                611
            ],
            "hotKeys": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                611
            ],
            "pageLayoutId": [
                611
            ],
            "payload": [
                184
            ],
            "position": [
                9
            ],
            "shortLabel": [
                4
            ],
            "universalIdentifier": [
                611
            ],
            "updatedAt": [
                241
            ],
            "workflowVersionId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "CommandMenuItemAvailabilityType": {},
        "CommandMenuItemPayload": {
            "on_ObjectMetadataCommandMenuItemPayload": [
                443
            ],
            "on_PathCommandMenuItemPayload": [
                474
            ],
            "__typename": [
                4
            ]
        },
        "CompleteApplicationFileUploadsResult": {
            "errors": [
                78
            ],
            "files": [
                313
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
                611
            ],
            "providerName": [
                4
            ],
            "reconnectingConnectedAccountId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "ConnectedAccountPublicDTO": {
            "applicationId": [
                611
            ],
            "archivedAt": [
                241
            ],
            "authFailedAt": [
                241
            ],
            "authFailedReason": [
                4
            ],
            "connectionParameters": [
                491
            ],
            "connectionProviderId": [
                611
            ],
            "createdAt": [
                241
            ],
            "handle": [
                4
            ],
            "handleAliases": [
                4
            ],
            "id": [
                611
            ],
            "lastCredentialsRefreshedAt": [
                241
            ],
            "lastSignedInAt": [
                241
            ],
            "name": [
                4
            ],
            "provider": [
                4
            ],
            "scope": [
                188
            ],
            "scopes": [
                4
            ],
            "updatedAt": [
                241
            ],
            "userWorkspaceId": [
                611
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
                347
            ],
            "handle": [
                4
            ],
            "id": [
                611
            ],
            "provider": [
                4
            ],
            "userWorkspaceId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "ConnectionCheckResult": {
            "connectedAccountId": [
                611
            ],
            "result": [
                83
            ],
            "__typename": [
                4
            ]
        },
        "ConnectionCursor": {},
        "ConnectionParametersInput": {
            "connectionSecurity": [
                268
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
                611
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
                372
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
                372
            ],
            "roleId": [
                611
            ],
            "triggers": [
                372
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "CreateAppMessageChannelInput": {
            "connectedAccountId": [
                611
            ],
            "displayName": [
                4
            ],
            "handle": [
                4
            ],
            "messagingProviderUniversalIdentifier": [
                611
            ],
            "participantHandleFieldUniversalIdentifier": [
                611
            ],
            "visibility": [
                411
            ],
            "__typename": [
                4
            ]
        },
        "CreateApplicationFileUploadsResult": {
            "errors": [
                79
            ],
            "targets": [
                81
            ],
            "__typename": [
                4
            ]
        },
        "CreateApplicationRegistration": {
            "applicationRegistration": [
                96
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
                158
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
                611
            ],
            "availabilityType": [
                183
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalPinnedExpression": [
                4
            ],
            "coreWorkflowVersionId": [
                611
            ],
            "engineComponentKey": [
                277
            ],
            "frontComponentId": [
                611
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
                611
            ],
            "pageLayoutId": [
                611
            ],
            "payload": [
                372
            ],
            "position": [
                9
            ],
            "shortLabel": [
                4
            ],
            "workflowVersionId": [
                611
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
                405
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
                372
            ],
            "description": [
                4
            ],
            "formula": [
                372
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
                372
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                611
            ],
            "options": [
                372
            ],
            "relationCreationPayload": [
                372
            ],
            "settings": [
                372
            ],
            "type": [
                308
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
                611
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
                611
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
                210
            ],
            "indexType": [
                365
            ],
            "objectMetadataId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "CreateLogicFunctionFromSourceInput": {
            "cronTriggerSettings": [
                372
            ],
            "databaseEventTriggerSettings": [
                372
            ],
            "description": [
                4
            ],
            "httpRouteTriggerSettings": [
                372
            ],
            "id": [
                611
            ],
            "name": [
                4
            ],
            "serverRouteTriggerSettings": [
                372
            ],
            "source": [
                372
            ],
            "timeoutSeconds": [
                9
            ],
            "toolTriggerSettings": [
                372
            ],
            "universalIdentifier": [
                611
            ],
            "workflowActionTriggerSettings": [
                372
            ],
            "__typename": [
                4
            ]
        },
        "CreateMcpServerInput": {
            "connectionProviderId": [
                611
            ],
            "id": [
                611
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
                193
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "CreateNavigationMenuItemInput": {
            "agentChatChannelId": [
                611
            ],
            "agentId": [
                611
            ],
            "builtInSectionKey": [
                4
            ],
            "color": [
                4
            ],
            "conditionalAvailability": [
                372
            ],
            "folderId": [
                611
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                611
            ],
            "parentId": [
                611
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                611
            ],
            "targetRecordId": [
                611
            ],
            "type": [
                435
            ],
            "userWorkspaceId": [
                611
            ],
            "viewId": [
                611
            ],
            "visibleItemLimit": [
                2
            ],
            "workflowId": [
                611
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
                372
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
                208
            ],
            "__typename": [
                4
            ]
        },
        "CreateOneIndexInput": {
            "index": [
                211
            ],
            "__typename": [
                4
            ]
        },
        "CreateOneObjectInput": {
            "object": [
                216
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
                611
            ],
            "type": [
                467
            ],
            "__typename": [
                4
            ]
        },
        "CreatePageLayoutTabInput": {
            "conditionalAvailability": [
                372
            ],
            "layoutMode": [
                466
            ],
            "pageLayoutId": [
                611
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
                372
            ],
            "configuration": [
                372
            ],
            "objectMetadataId": [
                611
            ],
            "pageLayoutTabId": [
                611
            ],
            "position": [
                372
            ],
            "title": [
                4
            ],
            "type": [
                756
            ],
            "__typename": [
                4
            ]
        },
        "CreateRecordExportInput": {
            "fieldMetadataIds": [
                611
            ],
            "filter": [
                372
            ],
            "objectMetadataId": [
                611
            ],
            "orderBy": [
                372
            ],
            "__typename": [
                4
            ]
        },
        "CreateRelatedRecordPathInput": {
            "firstFieldMetadataId": [
                611
            ],
            "isInherent": [
                1
            ],
            "objectMetadataId": [
                611
            ],
            "secondFieldMetadataId": [
                611
            ],
            "thirdFieldMetadataId": [
                611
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
                611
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
                615
            ],
            "__typename": [
                4
            ]
        },
        "CreateUsageLimitInput": {
            "burstValue": [
                123
            ],
            "limitKind": [
                4
            ],
            "limitValue": [
                123
            ],
            "operationType": [
                706
            ],
            "periodCount": [
                2
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                713
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                715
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
                611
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFieldGroupInput": {
            "id": [
                611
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
                611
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
                372
            ],
            "fieldMetadataId": [
                611
            ],
            "id": [
                611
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
                739
            ],
            "relationTargetFieldMetadataId": [
                611
            ],
            "size": [
                9
            ],
            "viewFieldGroupId": [
                611
            ],
            "viewId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFilterGroupInput": {
            "id": [
                611
            ],
            "logicalOperator": [
                744
            ],
            "parentViewFilterGroupId": [
                611
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "viewId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewFilterInput": {
            "fieldMetadataId": [
                611
            ],
            "id": [
                611
            ],
            "operand": [
                745
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                611
            ],
            "subFieldName": [
                4
            ],
            "value": [
                372
            ],
            "viewFilterGroupId": [
                611
            ],
            "viewId": [
                611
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
                611
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "viewId": [
                611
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
                611
            ],
            "calendarFieldMetadataId": [
                611
            ],
            "calendarLayout": [
                730
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                611
            ],
            "kanbanColumnWidth": [
                2
            ],
            "key": [
                747
            ],
            "listPinnedFieldMetadataId": [
                611
            ],
            "mainGroupByFieldMetadataId": [
                611
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                611
            ],
            "openRecordIn": [
                748
            ],
            "position": [
                9
            ],
            "presetFilter": [
                749
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                752
            ],
            "__typename": [
                4
            ]
        },
        "CreateViewSortInput": {
            "direction": [
                751
            ],
            "fieldMetadataId": [
                611
            ],
            "id": [
                611
            ],
            "relationTargetFieldMetadataId": [
                611
            ],
            "subFieldName": [
                4
            ],
            "viewId": [
                611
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
                611
            ],
            "operations": [
                4
            ],
            "roleId": [
                611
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
                706
            ],
            "resource": [
                713
            ],
            "__typename": [
                4
            ]
        },
        "CursorPaging": {
            "after": [
                191
            ],
            "before": [
                191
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneFieldInput": {
            "id": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneIndexInput": {
            "id": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "DeleteOneObjectInput": {
            "id": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "DeleteSso": {
            "identityProviderId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "DeleteSsoInput": {
            "identityProviderId": [
                611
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewFieldInput": {
            "id": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewFilterInput": {
            "id": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewGroupInput": {
            "id": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "DeleteViewSortInput": {
            "id": [
                611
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
                611
            ],
            "name": [
                325
            ],
            "userEmail": [
                4
            ],
            "userWorkspaceId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFieldGroupInput": {
            "id": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFieldInput": {
            "id": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewFilterInput": {
            "id": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewGroupInput": {
            "id": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "DestroyViewSortInput": {
            "id": [
                611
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
                611
            ],
            "isCustomDomainEnabled": [
                1
            ],
            "records": [
                261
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
                611
            ],
            "pageLayoutId": [
                611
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
                611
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
                611
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                539
            ],
            "type": [
                342
            ],
            "__typename": [
                4
            ]
        },
        "EditSsoInput": {
            "id": [
                611
            ],
            "status": [
                539
            ],
            "__typename": [
                4
            ]
        },
        "EmailAccountConnectionParameters": {
            "CALDAV": [
                192
            ],
            "IMAP": [
                192
            ],
            "SMTP": [
                192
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
                755
            ],
            "__typename": [
                4
            ]
        },
        "EmailingDomain": {
            "createdAt": [
                241
            ],
            "domain": [
                4
            ],
            "id": [
                611
            ],
            "status": [
                272
            ],
            "tenantStatus": [
                273
            ],
            "unsubscribeHostnameStatus": [
                613
            ],
            "updatedAt": [
                241
            ],
            "verificationRecords": [
                725
            ],
            "verifiedAt": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "EmailingDomainStatus": {},
        "EmailingDomainTenantStatus": {},
        "EmailsConfiguration": {
            "configurationType": [
                755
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
                372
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
                372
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
                372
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
                279
            ],
            "limiter": [
                282
            ],
            "logicFunctionUniversalIdentifier": [
                4
            ],
            "payloads": [
                372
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
                284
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
                241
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
                241
            ],
            "currentPeriodEnd": [
                241
            ],
            "expiresAt": [
                241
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
                241
            ],
            "start": [
                241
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
                289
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
                287
            ],
            "eventType": [
                4
            ],
            "fieldFilters": [
                288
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
                290
            ],
            "first": [
                2
            ],
            "table": [
                295
            ],
            "__typename": [
                4
            ]
        },
        "EventLogQueryResult": {
            "pageInfo": [
                291
            ],
            "records": [
                294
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
                372
            ],
            "recordId": [
                4
            ],
            "timestamp": [
                241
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
                611
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                611
            ],
            "label": [
                4
            ],
            "name": [
                4
            ],
            "schema": [
                372
            ],
            "universalIdentifier": [
                611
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
                420
            ],
            "objectRecordEventsWithQueryIds": [
                450
            ],
            "queueJobEvents": [
                375
            ],
            "__typename": [
                4
            ]
        },
        "ExecuteOneLogicFunctionInput": {
            "id": [
                611
            ],
            "payload": [
                372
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
                372
            ],
            "__typename": [
                4
            ]
        },
        "FeatureFlag": {
            "key": [
                301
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
                611
            ],
            "createdAt": [
                241
            ],
            "defaultValue": [
                372
            ],
            "description": [
                4
            ],
            "disabledFieldPermissionActions": [
                4
            ],
            "formula": [
                372
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                611
            ],
            "morphRelations": [
                510
            ],
            "name": [
                4
            ],
            "object": [
                437
            ],
            "objectMetadataId": [
                611
            ],
            "options": [
                372
            ],
            "relation": [
                510
            ],
            "settings": [
                372
            ],
            "type": [
                308
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "FieldConfiguration": {
            "configurationType": [
                755
            ],
            "fieldDisplayMode": [
                305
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
                306
            ],
            "pageInfo": [
                458
            ],
            "__typename": [
                4
            ]
        },
        "FieldDisplayMode": {},
        "FieldEdge": {
            "cursor": [
                191
            ],
            "node": [
                302
            ],
            "__typename": [
                4
            ]
        },
        "FieldFilter": {
            "and": [
                307
            ],
            "id": [
                612
            ],
            "isActive": [
                150
            ],
            "isSystem": [
                150
            ],
            "isUIEditable": [
                150
            ],
            "isUIReadOnly": [
                150
            ],
            "objectMetadataId": [
                612
            ],
            "or": [
                307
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
                611
            ],
            "id": [
                611
            ],
            "objectMetadataId": [
                611
            ],
            "roleId": [
                611
            ],
            "rowLevelPermissionPredicateGroupId": [
                611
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
                611
            ],
            "objectMetadataId": [
                611
            ],
            "rowLevelPermissionPredicateGroupId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "FieldRichTextConfiguration": {
            "configurationType": [
                755
            ],
            "__typename": [
                4
            ]
        },
        "FieldsConfiguration": {
            "configurationType": [
                755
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
                241
            ],
            "id": [
                611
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
                611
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
                241
            ],
            "fileId": [
                611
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
                241
            ],
            "id": [
                611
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
                755
            ],
            "__typename": [
                4
            ]
        },
        "FindAvailableSSOIDP": {
            "id": [
                611
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                539
            ],
            "type": [
                342
            ],
            "workspace": [
                777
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
                418
            ],
            "searchTerm": [
                4
            ],
            "unsubscribeTopicId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "FormFieldConfiguration": {
            "configurationType": [
                755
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
                344
            ],
            "applicationId": [
                611
            ],
            "applicationName": [
                4
            ],
            "applicationTokenPair": [
                101
            ],
            "applicationVariables": [
                372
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
                241
            ],
            "description": [
                4
            ],
            "frontComponentSharedDependenciesChecksum": [
                4
            ],
            "id": [
                611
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
                611
            ],
            "updatedAt": [
                241
            ],
            "usesSdkClient": [
                1
            ],
            "widgetAvailability": [
                324
            ],
            "__typename": [
                4
            ]
        },
        "FrontComponentConfiguration": {
            "configurationType": [
                755
            ],
            "frontComponentId": [
                611
            ],
            "headerCommandMenuItemUniversalIdentifiers": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "FrontComponentWidgetAvailability": {
            "objectMetadataId": [
                611
            ],
            "pageLayoutType": [
                467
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
                532
            ],
            "instructions": [
                4
            ],
            "modelId": [
                4
            ],
            "responseFormat": [
                372
            ],
            "runId": [
                611
            ],
            "scope": [
                372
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
                372
            ],
            "runId": [
                611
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
                611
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
                611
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
                611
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
                332
            ],
            "isHidden": [
                1
            ],
            "selectedStepActionKey": [
                332
            ],
            "snoozedUntil": [
                4
            ],
            "steps": [
                333
            ],
            "__typename": [
                4
            ]
        },
        "GettingStartedStepActionKey": {},
        "GettingStartedStepDefinition": {
            "actionKey": [
                332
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
                334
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
                337
            ],
            "stepActionKey": [
                332
            ],
            "trigger": [
                338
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
                757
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
                611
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
                755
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
                348
            ],
            "IMAP": [
                348
            ],
            "SMTP": [
                348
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
                268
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
                108
            ],
            "workspace": [
                781
            ],
            "__typename": [
                4
            ]
        },
        "InboxAttention": {
            "channels": [
                354
            ],
            "directMessages": [
                355
            ],
            "total": [
                351
            ],
            "triage": [
                351
            ],
            "triageCounts": [
                360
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
                352
            ],
            "__typename": [
                4
            ]
        },
        "InboxAttentionLevel": {},
        "InboxAttentionPreferences": {
            "member": [
                356
            ],
            "__typename": [
                4
            ]
        },
        "InboxChannelAttention": {
            "channelId": [
                611
            ],
            "count": [
                2
            ],
            "level": [
                352
            ],
            "__typename": [
                4
            ]
        },
        "InboxDirectMessageAttention": {
            "level": [
                352
            ],
            "threadId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "InboxPreference": {
            "badge": [
                352
            ],
            "key": [
                358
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
                352
            ],
            "key": [
                358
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
                611
            ],
            "threadId": [
                611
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
                611
            ],
            "createdAt": [
                241
            ],
            "id": [
                611
            ],
            "indexFieldMetadataList": [
                363
            ],
            "indexType": [
                365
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
                241
            ],
            "__typename": [
                4
            ]
        },
        "IndexEdge": {
            "cursor": [
                191
            ],
            "node": [
                361
            ],
            "__typename": [
                4
            ]
        },
        "IndexField": {
            "createdAt": [
                241
            ],
            "fieldMetadataId": [
                611
            ],
            "id": [
                611
            ],
            "order": [
                9
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "IndexFilter": {
            "and": [
                364
            ],
            "id": [
                612
            ],
            "isCustom": [
                150
            ],
            "or": [
                364
            ],
            "__typename": [
                4
            ]
        },
        "IndexType": {},
        "IngestAppMessagesInput": {
            "messageChannelId": [
                611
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
                368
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
                611
            ],
            "messageThreadId": [
                611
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
                374
            ],
            "__typename": [
                4
            ]
        },
        "LineChartConfiguration": {
            "aggregateFieldMetadataId": [
                611
            ],
            "aggregateOperation": [
                32
            ],
            "axisNameDisplay": [
                116
            ],
            "color": [
                4
            ],
            "configurationType": [
                755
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
                372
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
                169
            ],
            "omitNullValues": [
                1
            ],
            "primaryAxisDateGranularity": [
                451
            ],
            "primaryAxisGroupByFieldMetadataId": [
                611
            ],
            "primaryAxisGroupBySubFieldName": [
                4
            ],
            "primaryAxisManualSortOrder": [
                4
            ],
            "primaryAxisOrderBy": [
                340
            ],
            "rangeMax": [
                9
            ],
            "rangeMin": [
                9
            ],
            "secondaryAxisGroupByDateGranularity": [
                451
            ],
            "secondaryAxisGroupByFieldMetadataId": [
                611
            ],
            "secondaryAxisGroupBySubFieldName": [
                4
            ],
            "secondaryAxisManualSortOrder": [
                4
            ],
            "secondaryAxisOrderBy": [
                340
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
                372
            ],
            "hasTooManyGroups": [
                1
            ],
            "series": [
                380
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
                372
            ],
            "objectMetadataId": [
                611
            ],
            "pageFilterValues": [
                457
            ],
            "widgetId": [
                611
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
                379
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
                188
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "ListAppMessageFoldersInput": {
            "messageChannelId": [
                611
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
                611
            ],
            "canRunOnDemand": [
                1
            ],
            "createdAt": [
                241
            ],
            "cronTriggerSettings": [
                372
            ],
            "databaseEventTriggerSettings": [
                372
            ],
            "description": [
                4
            ],
            "executionMode": [
                386
            ],
            "handlerName": [
                4
            ],
            "httpRouteTriggerSettings": [
                372
            ],
            "id": [
                611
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
                372
            ],
            "universalIdentifier": [
                611
            ],
            "updatedAt": [
                241
            ],
            "workflowActionTriggerSettings": [
                372
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionExecutionMode": {},
        "LogicFunctionExecutionResult": {
            "data": [
                372
            ],
            "duration": [
                9
            ],
            "error": [
                372
            ],
            "logs": [
                4
            ],
            "status": [
                388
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "LogicFunctionLogsInput": {
            "applicationId": [
                611
            ],
            "applicationUniversalIdentifier": [
                611
            ],
            "id": [
                611
            ],
            "name": [
                4
            ],
            "universalIdentifier": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "LoginToken": {
            "loginToken": [
                108
            ],
            "__typename": [
                4
            ]
        },
        "MarkAppChannelThreadAsReadInput": {
            "messageChannelId": [
                611
            ],
            "messageThreadId": [
                611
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
                60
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
                70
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
                372
            ],
            "name": [
                4
            ],
            "objects": [
                396
            ],
            "pricingDescription": [
                4
            ],
            "requestedCapabilities": [
                4
            ],
            "requestedIframeMediaPermissions": [
                344
            ],
            "roles": [
                397
            ],
            "screenshots": [
                4
            ],
            "sourcePackage": [
                4
            ],
            "sourceType": [
                97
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
                398
            ],
            "icon": [
                4
            ],
            "label": [
                4
            ],
            "objectPermissions": [
                399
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
                611
            ],
            "connectionProviderId": [
                611
            ],
            "createdAt": [
                241
            ],
            "id": [
                611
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
                193
            ],
            "tools": [
                401
            ],
            "toolsSyncError": [
                4
            ],
            "toolsSyncedAt": [
                241
            ],
            "updatedAt": [
                241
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
                372
            ],
            "description": [
                4
            ],
            "inputSchema": [
                372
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
                755
            ],
            "__typename": [
                4
            ]
        },
        "MessageCampaignDetailsConfiguration": {
            "configurationType": [
                755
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
                187
            ],
            "connectedAccountId": [
                611
            ],
            "contactAutoCreationPolicy": [
                406
            ],
            "createdAt": [
                241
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
                611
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
                413
            ],
            "messagingProviderUniversalIdentifier": [
                611
            ],
            "participantHandleFieldUniversalIdentifier": [
                611
            ],
            "pendingGroupEmailsAction": [
                407
            ],
            "syncStage": [
                408
            ],
            "syncStageStartedAt": [
                241
            ],
            "syncStatus": [
                409
            ],
            "syncedAt": [
                241
            ],
            "throttleFailureCount": [
                9
            ],
            "throttleRetryAfter": [
                241
            ],
            "type": [
                410
            ],
            "updatedAt": [
                241
            ],
            "visibility": [
                411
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
                241
            ],
            "externalId": [
                4
            ],
            "id": [
                611
            ],
            "isSentFolder": [
                1
            ],
            "isSynced": [
                1
            ],
            "messageChannelId": [
                611
            ],
            "name": [
                4
            ],
            "parentFolderId": [
                4
            ],
            "pendingSyncAction": [
                414
            ],
            "updatedAt": [
                241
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
                241
            ],
            "emailAddress": [
                4
            ],
            "id": [
                611
            ],
            "reason": [
                418
            ],
            "source": [
                419
            ],
            "unsubscribeTopicId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "MessageSuppressionList": {
            "records": [
                416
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
                449
            ],
            "recordId": [
                4
            ],
            "type": [
                421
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
                241
            ],
            "id": [
                611
            ],
            "sharedWithRoleId": [
                611
            ],
            "sharedWithUserWorkspaceId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "MetadataSharingDTO": {
            "shares": [
                422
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
                611
            ],
            "property": [
                4
            ],
            "provenance": [
                426
            ],
            "recordId": [
                611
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
                611
            ],
            "locale": [
                4
            ],
            "objectMetadataId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "MinimalMetadata": {
            "collectionHashes": [
                181
            ],
            "objectMetadataItems": [
                429
            ],
            "views": [
                430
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
                611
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
                611
            ],
            "isActive": [
                1
            ],
            "isPrivate": [
                1
            ],
            "key": [
                747
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                611
            ],
            "position": [
                9
            ],
            "type": [
                752
            ],
            "universalIdentifier": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "ModelFamily": {},
        "Mutation": {
            "activateSkill": [
                572,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "activateWorkspace": [
                761,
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
                        611,
                        "UUID!"
                    ]
                }
            ],
            "addAgentChatThreadParticipants": [
                611,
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
                        611,
                        "UUID!"
                    ],
                    "approvedIframeMediaPermissions": [
                        345,
                        "[IframeMediaPermissionInput!]!"
                    ]
                }
            ],
            "approveApplicationPendingPermissions": [
                58,
                {
                    "applicationId": [
                        611,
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
                        105,
                        "ArchiveInboxThreadInput!"
                    ]
                }
            ],
            "assignAgentChatThread": [
                1,
                {
                    "assigneeWorkspaceMemberId": [
                        611
                    ],
                    "threadId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToAgent": [
                1,
                {
                    "agentId": [
                        611,
                        "UUID!"
                    ],
                    "roleId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "assignRoleToApiKey": [
                1,
                {
                    "apiKeyId": [
                        611,
                        "UUID!"
                    ],
                    "roleId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "attachRecordToInboxThread": [
                1,
                {
                    "input": [
                        359,
                        "InboxThreadRecordInput!"
                    ]
                }
            ],
            "authorizeApp": [
                111,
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
                164,
                {
                    "input": [
                        163,
                        "CancelMessageCampaignInput!"
                    ]
                }
            ],
            "cancelSwitchBillingInterval": [
                149
            ],
            "cancelSwitchBillingPlan": [
                149
            ],
            "cancelSwitchResourceCreditPrice": [
                149
            ],
            "checkCustomDomainValidRecords": [
                262
            ],
            "checkPublicDomainValidRecords": [
                262,
                {
                    "domain": [
                        4,
                        "String!"
                    ]
                }
            ],
            "checkoutSession": [
                142,
                {
                    "plan": [
                        136,
                        "BillingPlanKey!"
                    ],
                    "recurringInterval": [
                        580,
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
                96,
                {
                    "applicationRegistrationId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeAppTarballUpload": [
                96,
                {
                    "fileId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "completeApplicationFileUploads": [
                185,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "fileIds": [
                        611,
                        "[UUID!]!"
                    ]
                }
            ],
            "completeFileUpload": [
                317,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeNewWorkspaceLogoUpload": [
                317,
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
                317,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "completeWorkspaceMemberProfilePictureUpload": [
                317,
                {
                    "fileId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "connectApplicationWithApiKey": [
                611,
                {
                    "input": [
                        186,
                        "ConnectApplicationWithApiKeyInput!"
                    ]
                }
            ],
            "createAgentChatChannel": [
                8,
                {
                    "input": [
                        194,
                        "CreateAgentChatChannelInput!"
                    ]
                }
            ],
            "createApiKey": [
                48,
                {
                    "input": [
                        196,
                        "CreateApiKeyInput!"
                    ]
                }
            ],
            "createAppMessageChannel": [
                405,
                {
                    "input": [
                        197,
                        "CreateAppMessageChannelInput!"
                    ]
                }
            ],
            "createApplicationFileUploads": [
                198,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "files": [
                        80,
                        "[ApplicationFileUploadRequestInput!]!"
                    ]
                }
            ],
            "createApplicationRegistration": [
                199,
                {
                    "input": [
                        200,
                        "CreateApplicationRegistrationInput!"
                    ]
                }
            ],
            "createApprovedAccessDomain": [
                104,
                {
                    "input": [
                        201,
                        "CreateApprovedAccessDomainInput!"
                    ]
                }
            ],
            "createBillingPaymentMethodSetupIntent": [
                134
            ],
            "createCalendarEvent": [
                203,
                {
                    "input": [
                        202,
                        "CreateCalendarEventInput!"
                    ]
                }
            ],
            "createChatThread": [
                18,
                {
                    "channelId": [
                        611
                    ]
                }
            ],
            "createCommandMenuItem": [
                182,
                {
                    "input": [
                        204,
                        "CreateCommandMenuItemInput!"
                    ]
                }
            ],
            "createDevelopmentApplication": [
                260,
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
                206,
                {
                    "input": [
                        205,
                        "CreateEmailGroupChannelInput!"
                    ]
                }
            ],
            "createEmailingDomain": [
                271,
                {
                    "input": [
                        207,
                        "CreateEmailingDomainInput!"
                    ]
                }
            ],
            "createFileUpload": [
                316,
                {
                    "fieldMetadataId": [
                        4
                    ],
                    "fieldMetadataUniversalIdentifier": [
                        4
                    ],
                    "fileFolder": [
                        315,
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
                322,
                {
                    "input": [
                        209,
                        "CreateFrontComponentInput!"
                    ]
                }
            ],
            "createManyNavigationMenuItems": [
                434,
                {
                    "inputs": [
                        215,
                        "[CreateNavigationMenuItemInput!]!"
                    ]
                }
            ],
            "createManyViewFieldGroups": [
                733,
                {
                    "inputs": [
                        230,
                        "[CreateViewFieldGroupInput!]!"
                    ]
                }
            ],
            "createManyViewFields": [
                732,
                {
                    "inputs": [
                        231,
                        "[CreateViewFieldInput!]!"
                    ]
                }
            ],
            "createManyViewGroups": [
                746,
                {
                    "inputs": [
                        234,
                        "[CreateViewGroupInput!]!"
                    ]
                }
            ],
            "createMcpServer": [
                400,
                {
                    "input": [
                        213,
                        "CreateMcpServerInput!"
                    ]
                }
            ],
            "createMessageSuppression": [
                416,
                {
                    "input": [
                        214,
                        "CreateMessageSuppressionInput!"
                    ]
                }
            ],
            "createNavigationMenuItem": [
                434,
                {
                    "input": [
                        215,
                        "CreateNavigationMenuItemInput!"
                    ]
                }
            ],
            "createNewWorkspaceLogoUpload": [
                316,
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
                567,
                {
                    "input": [
                        565,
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
                        611,
                        "UUID!"
                    ],
                    "properties": [
                        372
                    ],
                    "recordId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "createOneAgent": [
                7,
                {
                    "input": [
                        195,
                        "CreateAgentInput!"
                    ]
                }
            ],
            "createOneField": [
                302,
                {
                    "input": [
                        217,
                        "CreateOneFieldMetadataInput!"
                    ]
                }
            ],
            "createOneIndex": [
                361,
                {
                    "input": [
                        218,
                        "CreateOneIndexInput!"
                    ]
                }
            ],
            "createOneLogicFunction": [
                385,
                {
                    "input": [
                        212,
                        "CreateLogicFunctionFromSourceInput!"
                    ]
                }
            ],
            "createOneObject": [
                437,
                {
                    "input": [
                        219,
                        "CreateOneObjectInput!"
                    ]
                }
            ],
            "createOneRole": [
                517,
                {
                    "createRoleInput": [
                        225,
                        "CreateRoleInput!"
                    ]
                }
            ],
            "createPageLayout": [
                459,
                {
                    "input": [
                        220,
                        "CreatePageLayoutInput!"
                    ]
                }
            ],
            "createPageLayoutTab": [
                465,
                {
                    "input": [
                        221,
                        "CreatePageLayoutTabInput!"
                    ]
                }
            ],
            "createPageLayoutWidget": [
                468,
                {
                    "input": [
                        222,
                        "CreatePageLayoutWidgetInput!"
                    ]
                }
            ],
            "createPublicDomain": [
                488,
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
                509,
                {
                    "input": [
                        224,
                        "CreateRelatedRecordPathInput!"
                    ]
                }
            ],
            "createSAMLIdentityProvider": [
                567,
                {
                    "input": [
                        566,
                        "SetupSAMLSsoInput!"
                    ]
                }
            ],
            "createSkill": [
                572,
                {
                    "input": [
                        226,
                        "CreateSkillInput!"
                    ]
                }
            ],
            "createSubscriptionPaymentIntent": [
                134,
                {
                    "idempotencyKey": [
                        4,
                        "String!"
                    ],
                    "plan": [
                        136,
                        "BillingPlanKey!"
                    ],
                    "recurringInterval": [
                        580,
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
                614,
                {
                    "input": [
                        227,
                        "CreateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "createUsageLimit": [
                704,
                {
                    "input": [
                        228,
                        "CreateUsageLimitInput!"
                    ]
                }
            ],
            "createValidationRule": [
                724,
                {
                    "input": [
                        229,
                        "CreateValidationRuleInput!"
                    ]
                }
            ],
            "createView": [
                729,
                {
                    "input": [
                        235,
                        "CreateViewInput!"
                    ]
                }
            ],
            "createViewField": [
                732,
                {
                    "input": [
                        231,
                        "CreateViewFieldInput!"
                    ]
                }
            ],
            "createViewFieldGroup": [
                733,
                {
                    "input": [
                        230,
                        "CreateViewFieldGroupInput!"
                    ]
                }
            ],
            "createViewFilter": [
                742,
                {
                    "input": [
                        233,
                        "CreateViewFilterInput!"
                    ]
                }
            ],
            "createViewFilterGroup": [
                743,
                {
                    "input": [
                        232,
                        "CreateViewFilterGroupInput!"
                    ]
                }
            ],
            "createViewGroup": [
                746,
                {
                    "input": [
                        234,
                        "CreateViewGroupInput!"
                    ]
                }
            ],
            "createViewSort": [
                750,
                {
                    "input": [
                        236,
                        "CreateViewSortInput!"
                    ]
                }
            ],
            "createWebhook": [
                753,
                {
                    "input": [
                        237,
                        "CreateWebhookInput!"
                    ]
                }
            ],
            "deactivateSkill": [
                572,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "deleteAgentChatChannel": [
                1,
                {
                    "channelId": [
                        611,
                        "UUID!"
                    ],
                    "destinationChannelId": [
                        611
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
                405,
                {
                    "id": [
                        611,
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
                        242,
                        "DeleteApprovedAccessDomainInput!"
                    ]
                }
            ],
            "deleteCommandMenuItem": [
                182,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "deleteConnectedAccount": [
                187,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "deleteCurrentWorkspace": [
                761
            ],
            "deleteEmailGroupChannel": [
                405,
                {
                    "id": [
                        611,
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
                322,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "deleteManyNavigationMenuItems": [
                434,
                {
                    "ids": [
                        611,
                        "[UUID!]!"
                    ]
                }
            ],
            "deleteMcpServer": [
                400,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "deleteMessageSuppression": [
                1,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "deleteNavigationMenuItem": [
                434,
                {
                    "id": [
                        611,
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
                302,
                {
                    "input": [
                        243,
                        "DeleteOneFieldInput!"
                    ]
                }
            ],
            "deleteOneIndex": [
                361,
                {
                    "input": [
                        244,
                        "DeleteOneIndexInput!"
                    ]
                }
            ],
            "deleteOneLogicFunction": [
                385,
                {
                    "input": [
                        389,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "deleteOneObject": [
                437,
                {
                    "input": [
                        245,
                        "DeleteOneObjectInput!"
                    ]
                }
            ],
            "deleteOneRole": [
                4,
                {
                    "roleId": [
                        611,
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
                        611,
                        "UUID!"
                    ]
                }
            ],
            "deleteRelatedRecordPath": [
                509,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "deleteSSOIdentityProvider": [
                246,
                {
                    "input": [
                        247,
                        "DeleteSsoInput!"
                    ]
                }
            ],
            "deleteSkill": [
                572,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "deleteTwoFactorAuthenticationMethod": [
                248,
                {
                    "twoFactorAuthenticationMethodId": [
                        611,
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
                        611,
                        "UUID!"
                    ]
                }
            ],
            "deleteUser": [
                717
            ],
            "deleteUserFromWorkspace": [
                721,
                {
                    "workspaceMemberIdToDelete": [
                        4,
                        "String!"
                    ]
                }
            ],
            "deleteValidationRule": [
                724,
                {
                    "id": [
                        611,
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
                732,
                {
                    "input": [
                        250,
                        "DeleteViewFieldInput!"
                    ]
                }
            ],
            "deleteViewFieldGroup": [
                733,
                {
                    "input": [
                        249,
                        "DeleteViewFieldGroupInput!"
                    ]
                }
            ],
            "deleteViewFilter": [
                742,
                {
                    "input": [
                        251,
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
                746,
                {
                    "input": [
                        252,
                        "DeleteViewGroupInput!"
                    ]
                }
            ],
            "deleteViewSort": [
                1,
                {
                    "input": [
                        253,
                        "DeleteViewSortInput!"
                    ]
                }
            ],
            "deleteWebhook": [
                753,
                {
                    "id": [
                        611,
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
                732,
                {
                    "input": [
                        256,
                        "DestroyViewFieldInput!"
                    ]
                }
            ],
            "destroyViewFieldGroup": [
                733,
                {
                    "input": [
                        255,
                        "DestroyViewFieldGroupInput!"
                    ]
                }
            ],
            "destroyViewFilter": [
                742,
                {
                    "input": [
                        257,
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
                746,
                {
                    "input": [
                        258,
                        "DestroyViewGroupInput!"
                    ]
                }
            ],
            "destroyViewSort": [
                1,
                {
                    "input": [
                        259,
                        "DestroyViewSortInput!"
                    ]
                }
            ],
            "detachRecordFromInboxThread": [
                1,
                {
                    "input": [
                        359,
                        "InboxThreadRecordInput!"
                    ]
                }
            ],
            "disconnectConnectedAccount": [
                187,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "duplicateDashboard": [
                263,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "duplicateMessageList": [
                264,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "editSSOIdentityProvider": [
                265,
                {
                    "input": [
                        266,
                        "EditSsoInput!"
                    ]
                }
            ],
            "emailPasswordResetLink": [
                269,
                {
                    "captchaToken": [
                        4
                    ],
                    "email": [
                        4,
                        "String!"
                    ],
                    "workspaceId": [
                        611
                    ]
                }
            ],
            "emitAppEvent": [
                276,
                {
                    "input": [
                        275,
                        "EmitAppEventInput!"
                    ]
                }
            ],
            "endSubscriptionTrialPeriod": [
                129
            ],
            "enqueueJob": [
                280,
                {
                    "input": [
                        278,
                        "EnqueueJobInput!"
                    ]
                }
            ],
            "enqueueJobs": [
                283,
                {
                    "input": [
                        281,
                        "EnqueueJobsInput!"
                    ]
                }
            ],
            "enrichWorkspaceCompany": [
                765
            ],
            "executeOneLogicFunction": [
                387,
                {
                    "input": [
                        298,
                        "ExecuteOneLogicFunctionInput!"
                    ]
                }
            ],
            "generate": [
                327,
                {
                    "input": [
                        326,
                        "GenerateInput!"
                    ]
                }
            ],
            "generateApiKeyToken": [
                50,
                {
                    "apiKeyId": [
                        611,
                        "UUID!"
                    ],
                    "expiresAt": [
                        4,
                        "String!"
                    ]
                }
            ],
            "generateFrontComponentApplicationTokenPair": [
                101,
                {
                    "applicationId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "generatePlaygroundToken": [
                108
            ],
            "generateTransientToken": [
                592
            ],
            "generateTwoFactorAuthenticationBackupCodes": [
                606,
                {
                    "otp": [
                        4
                    ]
                }
            ],
            "generateTwoFactorAuthenticationRecoveryCode": [
                608,
                {
                    "otp": [
                        4
                    ],
                    "userId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "getAuthTokensFromLoginToken": [
                110,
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
                110,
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
                110,
                {
                    "ssoExchangeToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getAuthTokensFromTwoFactorAuthenticationRecoveryCode": [
                609,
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
                329,
                {
                    "input": [
                        330,
                        "GetAuthorizationUrlForSSOInput!"
                    ]
                }
            ],
            "getLoginTokenFromCredentials": [
                392,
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
                454
            ],
            "grantApplicationCapabilities": [
                65,
                {
                    "input": [
                        339,
                        "GrantApplicationCapabilitiesInput!"
                    ]
                }
            ],
            "impersonate": [
                349,
                {
                    "userId": [
                        611,
                        "UUID!"
                    ],
                    "workspaceId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "ingestAppMessages": [
                367,
                {
                    "input": [
                        366,
                        "IngestAppMessagesInput!"
                    ]
                }
            ],
            "initiateOTPProvisioning": [
                369,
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
                369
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
                        611,
                        "UUID!"
                    ]
                }
            ],
            "markAppChannelThreadAsRead": [
                1,
                {
                    "input": [
                        393,
                        "MarkAppChannelThreadAsReadInput!"
                    ]
                }
            ],
            "moveAgentChatThreadToChannel": [
                1,
                {
                    "channelId": [
                        611
                    ],
                    "threadId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "openDirectMessage": [
                611,
                {
                    "workspaceMemberId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "prepareGettingStartedWorkflow": [
                335,
                {
                    "stepActionKey": [
                        332,
                        "GettingStartedStepActionKey!"
                    ]
                }
            ],
            "purchaseCreditOneTimeTopUp": [
                126,
                {
                    "creditAmount": [
                        2,
                        "Int!"
                    ],
                    "idempotencyKey": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "refreshEnterpriseValidityToken": [
                1
            ],
            "releaseEnterpriseServerBinding": [
                285
            ],
            "removeAgentChatMessageReaction": [
                25,
                {
                    "emoji": [
                        4,
                        "String!"
                    ],
                    "messageId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "removeMetadataShare": [
                423,
                {
                    "metadata": [
                        568,
                        "ShareableMetadataInput!"
                    ],
                    "sharedWithRoleId": [
                        611
                    ],
                    "sharedWithUserWorkspaceId": [
                        611
                    ]
                }
            ],
            "removeQueryFromEventStream": [
                1,
                {
                    "input": [
                        512,
                        "RemoveQueryFromEventStreamInput!"
                    ]
                }
            ],
            "removeRecordShare": [
                504,
                {
                    "principal": [
                        501,
                        "RecordSharePrincipalInput!"
                    ],
                    "target": [
                        508,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "removeRoleFromAgent": [
                1,
                {
                    "agentId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "renewApplicationToken": [
                101,
                {
                    "applicationRefreshToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "renewToken": [
                110,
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
                        611,
                        "UUID!"
                    ]
                }
            ],
            "reportAppConnectionAuthFailure": [
                1,
                {
                    "input": [
                        513,
                        "ReportAppConnectionAuthFailureInput!"
                    ]
                }
            ],
            "resendEmailVerificationToken": [
                514,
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
                554,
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
                182,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "resetNavigationMenuHomeToDefault": [
                434
            ],
            "resetPageLayoutTabToDefault": [
                465,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetPageLayoutToDefault": [
                459,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetPageLayoutWidgetToDefault": [
                468,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "resetTimelineActivityType": [
                587,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "retryChatMessage": [
                546,
                {
                    "modelId": [
                        4
                    ],
                    "threadId": [
                        611,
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
                        515,
                        "RevokeApiKeyInput!"
                    ]
                }
            ],
            "revokeApplicationAuthorization": [
                1,
                {
                    "applicationAuthorizationId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "revokeTwoFactorAuthenticationRecoveryCode": [
                1,
                {
                    "userId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "revokeUserSession": [
                1,
                {
                    "userSessionId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "revokeWorkspaceApplicationAuthorization": [
                1,
                {
                    "applicationAuthorizationId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "rotateApplicationRegistrationClientSecret": [
                520,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "runAgent": [
                534,
                {
                    "input": [
                        530,
                        "RunAgentInput!"
                    ]
                }
            ],
            "runApplicationHealthCheck": [
                83,
                {
                    "applicationId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "runMyApplicationHealthCheck": [
                83,
                {
                    "applicationId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "runSettingsFormAi": [
                562,
                {
                    "input": [
                        536,
                        "RunSettingsFormAiInput!"
                    ]
                }
            ],
            "saveImapSmtpCaldavAccount": [
                346,
                {
                    "connectionParameters": [
                        267,
                        "EmailAccountConnectionParameters!"
                    ],
                    "handle": [
                        4,
                        "String!"
                    ],
                    "id": [
                        611
                    ]
                }
            ],
            "sendAppChannelMessage": [
                545,
                {
                    "input": [
                        544,
                        "SendAppChannelMessageInput!"
                    ]
                }
            ],
            "sendChatMessage": [
                546,
                {
                    "browsingContext": [
                        372
                    ],
                    "channelId": [
                        611
                    ],
                    "fileAttachments": [
                        314,
                        "[FileAttachmentInput!]"
                    ],
                    "isAssistantMentioned": [
                        1
                    ],
                    "isAssistantParticipant": [
                        1
                    ],
                    "mentionedWorkspaceMemberIds": [
                        611,
                        "[UUID!]"
                    ],
                    "messageId": [
                        611,
                        "UUID!"
                    ],
                    "modelId": [
                        4
                    ],
                    "quotedMessageId": [
                        611
                    ],
                    "recipientWorkspaceMemberIds": [
                        611,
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
                        611,
                        "UUID!"
                    ]
                }
            ],
            "sendEmail": [
                549,
                {
                    "input": [
                        548,
                        "SendEmailInput!"
                    ]
                }
            ],
            "sendInboxMessage": [
                553,
                {
                    "input": [
                        552,
                        "SendInboxMessageInput!"
                    ]
                }
            ],
            "sendInvitations": [
                554,
                {
                    "emails": [
                        4,
                        "[String!]!"
                    ],
                    "roleId": [
                        611
                    ]
                }
            ],
            "sendMessageCampaign": [
                556,
                {
                    "input": [
                        555,
                        "SendMessageCampaignInput!"
                    ]
                }
            ],
            "sendMessageCampaignTest": [
                551,
                {
                    "input": [
                        557,
                        "SendMessageCampaignTestInput!"
                    ]
                }
            ],
            "setAppKeyValue": [
                52,
                {
                    "input": [
                        559,
                        "SetAppKeyValueInput!"
                    ]
                }
            ],
            "setApplicationPrimaryPublicDomain": [
                488,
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
                133,
                {
                    "partnerCode": [
                        4,
                        "String!"
                    ]
                }
            ],
            "setEnterpriseKey": [
                285,
                {
                    "enterpriseKey": [
                        4,
                        "String!"
                    ]
                }
            ],
            "setInboxAttentionPreferences": [
                721,
                {
                    "input": [
                        560,
                        "SetInboxAttentionPreferencesInput!"
                    ]
                }
            ],
            "setMetadataShare": [
                423,
                {
                    "metadata": [
                        568,
                        "ShareableMetadataInput!"
                    ],
                    "sharedWithRoleId": [
                        611
                    ],
                    "sharedWithUserWorkspaceId": [
                        611
                    ]
                }
            ],
            "setRecordPrivate": [
                504,
                {
                    "isPrivate": [
                        1,
                        "Boolean!"
                    ],
                    "target": [
                        508,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "setRecordShare": [
                504,
                {
                    "accessLevel": [
                        500,
                        "RecordShareAccessLevel!"
                    ],
                    "principal": [
                        501,
                        "RecordSharePrincipalInput!"
                    ],
                    "target": [
                        508,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "setResourceCreditSubscriptionPrice": [
                149,
                {
                    "priceId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "signIn": [
                115,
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
                115,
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
                570,
                {
                    "input": [
                        571
                    ]
                }
            ],
            "signUpInWorkspace": [
                570,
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
                        611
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
                455,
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
                        241,
                        "DateTime!"
                    ],
                    "threadId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "startAppChannelConversation": [
                545,
                {
                    "input": [
                        574,
                        "StartAppChannelConversationInput!"
                    ]
                }
            ],
            "startChannelSync": [
                167,
                {
                    "connectedAccountId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "startWorkspaceSetupChat": [
                575,
                {
                    "companyContext": [
                        372
                    ],
                    "personContext": [
                        372
                    ]
                }
            ],
            "stopAgentChatStream": [
                1,
                {
                    "threadId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "stopGenerate": [
                1,
                {
                    "input": [
                        576,
                        "StopGenerateInput!"
                    ]
                }
            ],
            "stopImpersonation": [
                577
            ],
            "switchBillingPlan": [
                149,
                {
                    "plan": [
                        136
                    ]
                }
            ],
            "switchSubscriptionInterval": [
                149
            ],
            "syncAppMessageFolders": [
                412,
                {
                    "input": [
                        584,
                        "SyncAppMessageFoldersInput!"
                    ]
                }
            ],
            "syncApplication": [
                776,
                {
                    "dryRun": [
                        1
                    ],
                    "inferDeletionFromMissingEntities": [
                        1
                    ],
                    "manifest": [
                        372,
                        "JSON!"
                    ]
                }
            ],
            "syncMarketplaceCatalog": [
                1
            ],
            "syncMcpServerTools": [
                400,
                {
                    "id": [
                        611,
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
                        372
                    ],
                    "type": [
                        46,
                        "AnalyticsType!"
                    ]
                }
            ],
            "transferApplicationRegistrationOwnership": [
                96,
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
                594,
                {
                    "input": [
                        593,
                        "TriggerAddPeopleToMessageListJobInput!"
                    ]
                }
            ],
            "triggerInstallApplication": [
                598,
                {
                    "input": [
                        595,
                        "TriggerInstallApplicationInput!"
                    ]
                }
            ],
            "triggerInstallApplicationJob": [
                597,
                {
                    "input": [
                        596,
                        "TriggerInstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUninstallApplication": [
                602,
                {
                    "input": [
                        599,
                        "TriggerUninstallApplicationInput!"
                    ]
                }
            ],
            "triggerUninstallApplicationJob": [
                601,
                {
                    "input": [
                        600,
                        "TriggerUninstallApplicationJobInput!"
                    ]
                }
            ],
            "triggerUpgradeApplication": [
                604,
                {
                    "input": [
                        603,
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
                        611,
                        "UUID!"
                    ],
                    "input": [
                        616,
                        "UpdateAgentChatChannelInput!"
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
                        241
                    ],
                    "threadIds": [
                        611,
                        "[UUID!]!"
                    ]
                }
            ],
            "updateApiKey": [
                48,
                {
                    "input": [
                        618,
                        "UpdateApiKeyInput!"
                    ]
                }
            ],
            "updateAppMessageChannel": [
                405,
                {
                    "input": [
                        619,
                        "UpdateAppMessageChannelInput!"
                    ]
                }
            ],
            "updateApplication": [
                58,
                {
                    "id": [
                        611,
                        "UUID!"
                    ],
                    "input": [
                        620,
                        "UpdateApplicationInput!"
                    ]
                }
            ],
            "updateApplicationRegistration": [
                96,
                {
                    "input": [
                        621,
                        "UpdateApplicationRegistrationInput!"
                    ]
                }
            ],
            "updateApplicationRegistrationVariable": [
                100,
                {
                    "input": [
                        623,
                        "UpdateApplicationRegistrationVariableInput!"
                    ]
                }
            ],
            "updateCalendarChannel": [
                151,
                {
                    "input": [
                        625,
                        "UpdateCalendarChannelInput!"
                    ]
                }
            ],
            "updateCommandMenuItem": [
                182,
                {
                    "input": [
                        627,
                        "UpdateCommandMenuItemInput!"
                    ]
                }
            ],
            "updateEmailGroupChannel": [
                405,
                {
                    "input": [
                        628,
                        "UpdateEmailGroupChannelInput!"
                    ]
                }
            ],
            "updateFrontComponent": [
                322,
                {
                    "input": [
                        630,
                        "UpdateFrontComponentInput!"
                    ]
                }
            ],
            "updateGettingStarted": [
                331,
                {
                    "input": [
                        632,
                        "UpdateGettingStartedInput!"
                    ]
                }
            ],
            "updateInboxNotificationSettings": [
                721,
                {
                    "input": [
                        633,
                        "UpdateInboxNotificationSettingsInput!"
                    ]
                }
            ],
            "updateLabPublicFeatureFlag": [
                300,
                {
                    "input": [
                        634,
                        "UpdateLabPublicFeatureFlagInput!"
                    ]
                }
            ],
            "updateManyNavigationMenuItems": [
                434,
                {
                    "inputs": [
                        647,
                        "[UpdateOneNavigationMenuItemInput!]!"
                    ]
                }
            ],
            "updateManyObjects": [
                437,
                {
                    "inputs": [
                        648,
                        "[UpdateOneObjectInput!]!"
                    ]
                }
            ],
            "updateManyViewGroups": [
                746,
                {
                    "inputs": [
                        674,
                        "[UpdateViewGroupInput!]!"
                    ]
                }
            ],
            "updateMcpServer": [
                400,
                {
                    "input": [
                        637,
                        "UpdateMcpServerInput!"
                    ]
                }
            ],
            "updateMessageChannel": [
                405,
                {
                    "input": [
                        639,
                        "UpdateMessageChannelInput!"
                    ]
                }
            ],
            "updateMessageFolder": [
                412,
                {
                    "input": [
                        641,
                        "UpdateMessageFolderInput!"
                    ]
                }
            ],
            "updateMessageFolders": [
                412,
                {
                    "input": [
                        643,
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
                434,
                {
                    "input": [
                        647,
                        "UpdateOneNavigationMenuItemInput!"
                    ]
                }
            ],
            "updateOneAgent": [
                7,
                {
                    "input": [
                        617,
                        "UpdateAgentInput!"
                    ]
                }
            ],
            "updateOneApplicationVariable": [
                1,
                {
                    "applicationId": [
                        611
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
                302,
                {
                    "input": [
                        646,
                        "UpdateOneFieldMetadataInput!"
                    ]
                }
            ],
            "updateOneLogicFunction": [
                1,
                {
                    "input": [
                        635,
                        "UpdateLogicFunctionFromSourceInput!"
                    ]
                }
            ],
            "updateOneObject": [
                437,
                {
                    "input": [
                        648,
                        "UpdateOneObjectInput!"
                    ]
                }
            ],
            "updateOneRole": [
                517,
                {
                    "updateRoleInput": [
                        658,
                        "UpdateRoleInput!"
                    ]
                }
            ],
            "updatePageLayout": [
                459,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        651,
                        "UpdatePageLayoutInput!"
                    ]
                }
            ],
            "updatePageLayoutTab": [
                465,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        652,
                        "UpdatePageLayoutTabInput!"
                    ]
                }
            ],
            "updatePageLayoutWidget": [
                468,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        654,
                        "UpdatePageLayoutWidgetInput!"
                    ]
                }
            ],
            "updatePageLayoutWithTabsAndWidgets": [
                459,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        656,
                        "UpdatePageLayoutWithTabsInput!"
                    ]
                }
            ],
            "updatePasswordViaResetToken": [
                370,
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
                509,
                {
                    "input": [
                        657,
                        "UpdateRelatedRecordPathInput!"
                    ]
                }
            ],
            "updateSkill": [
                572,
                {
                    "input": [
                        660,
                        "UpdateSkillInput!"
                    ]
                }
            ],
            "updateTabPresence": [
                1,
                {
                    "input": [
                        661,
                        "UpdateTabPresenceInput!"
                    ]
                }
            ],
            "updateTimelineActivityType": [
                587,
                {
                    "input": [
                        662,
                        "UpdateTimelineActivityTypeInput!"
                    ]
                }
            ],
            "updateUnsubscribeTopic": [
                614,
                {
                    "input": [
                        663,
                        "UpdateUnsubscribeTopicInput!"
                    ]
                }
            ],
            "updateUsageLimit": [
                704,
                {
                    "input": [
                        664,
                        "UpdateUsageLimitInput!"
                    ]
                }
            ],
            "updateUserCreditsFallback": [
                128,
                {
                    "userCreditsFallback": [
                        719,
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
                724,
                {
                    "input": [
                        665,
                        "UpdateValidationRuleInput!"
                    ]
                }
            ],
            "updateView": [
                729,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        676,
                        "UpdateViewInput!"
                    ]
                }
            ],
            "updateViewField": [
                732,
                {
                    "input": [
                        669,
                        "UpdateViewFieldInput!"
                    ]
                }
            ],
            "updateViewFieldGroup": [
                733,
                {
                    "input": [
                        667,
                        "UpdateViewFieldGroupInput!"
                    ]
                }
            ],
            "updateViewFilter": [
                742,
                {
                    "input": [
                        672,
                        "UpdateViewFilterInput!"
                    ]
                }
            ],
            "updateViewFilterGroup": [
                743,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "input": [
                        671,
                        "UpdateViewFilterGroupInput!"
                    ]
                }
            ],
            "updateViewGroup": [
                746,
                {
                    "input": [
                        674,
                        "UpdateViewGroupInput!"
                    ]
                }
            ],
            "updateViewSort": [
                750,
                {
                    "input": [
                        677,
                        "UpdateViewSortInput!"
                    ]
                }
            ],
            "updateWebhook": [
                753,
                {
                    "input": [
                        679,
                        "UpdateWebhookInput!"
                    ]
                }
            ],
            "updateWorkspace": [
                761,
                {
                    "data": [
                        683,
                        "UpdateWorkspaceInput!"
                    ]
                }
            ],
            "updateWorkspaceAllowedEmbeddingOrigins": [
                761,
                {
                    "data": [
                        681,
                        "UpdateWorkspaceAllowedEmbeddingOriginsInput!"
                    ]
                }
            ],
            "updateWorkspaceIframeMediaPermissions": [
                761,
                {
                    "data": [
                        682,
                        "UpdateWorkspaceIframeMediaPermissionsInput!"
                    ]
                }
            ],
            "updateWorkspaceMemberRole": [
                771,
                {
                    "roleId": [
                        611,
                        "UUID!"
                    ],
                    "workspaceMemberId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "updateWorkspaceMemberSettings": [
                1,
                {
                    "input": [
                        684,
                        "UpdateWorkspaceMemberSettingsInput!"
                    ]
                }
            ],
            "uploadAppTarball": [
                96,
                {
                    "file": [
                        685,
                        "Upload!"
                    ],
                    "universalIdentifier": [
                        4
                    ]
                }
            ],
            "uploadApplicationFile": [
                313,
                {
                    "applicationUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "file": [
                        685,
                        "Upload!"
                    ],
                    "fileFolder": [
                        315,
                        "FileFolder!"
                    ],
                    "filePath": [
                        4,
                        "String!"
                    ]
                }
            ],
            "uploadFilesFieldFileByUniversalIdentifier": [
                317,
                {
                    "fieldMetadataUniversalIdentifier": [
                        4,
                        "String!"
                    ],
                    "file": [
                        685,
                        "Upload!"
                    ]
                }
            ],
            "uploadNewWorkspaceLogo": [
                317,
                {
                    "file": [
                        685,
                        "Upload!"
                    ],
                    "workspaceId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "uploadWorkspaceLogo": [
                317,
                {
                    "file": [
                        685,
                        "Upload!"
                    ]
                }
            ],
            "uploadWorkspaceMemberProfilePicture": [
                317,
                {
                    "file": [
                        685,
                        "Upload!"
                    ]
                }
            ],
            "upsertFieldPermissions": [
                309,
                {
                    "upsertFieldPermissionsInput": [
                        686,
                        "UpsertFieldPermissionsInput!"
                    ]
                }
            ],
            "upsertFieldsWidget": [
                729,
                {
                    "input": [
                        689,
                        "UpsertFieldsWidgetInput!"
                    ]
                }
            ],
            "upsertObjectPermissions": [
                445,
                {
                    "upsertObjectPermissionsInput": [
                        690,
                        "UpsertObjectPermissionsInput!"
                    ]
                }
            ],
            "upsertPermissionFlags": [
                518,
                {
                    "upsertPermissionFlagsInput": [
                        691,
                        "UpsertPermissionFlagsInput!"
                    ]
                }
            ],
            "upsertRowLevelPermissionRules": [
                693,
                {
                    "input": [
                        692,
                        "UpsertRowLevelPermissionRulesInput!"
                    ]
                }
            ],
            "upsertViewWidget": [
                729,
                {
                    "input": [
                        694,
                        "UpsertViewWidgetInput!"
                    ]
                }
            ],
            "upsertWebPushSubscription": [
                1,
                {
                    "input": [
                        700,
                        "UpsertWebPushSubscriptionInput!"
                    ]
                }
            ],
            "validateApprovedAccessDomain": [
                104,
                {
                    "input": [
                        722,
                        "ValidateApprovedAccessDomainInput!"
                    ]
                }
            ],
            "verifyEmailAndGetLoginToken": [
                726,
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
                115,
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
                271,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "verifyTwoFactorAuthenticationMethodForAuthenticatedUser": [
                727,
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
                611
            ],
            "agentId": [
                611
            ],
            "applicationId": [
                611
            ],
            "builtInSectionKey": [
                4
            ],
            "color": [
                4
            ],
            "conditionalAvailability": [
                372
            ],
            "createdAt": [
                241
            ],
            "folderId": [
                611
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                611
            ],
            "parentId": [
                611
            ],
            "position": [
                9
            ],
            "targetObjectMetadataId": [
                611
            ],
            "targetRecordId": [
                611
            ],
            "targetRecordIdentifier": [
                497
            ],
            "type": [
                435
            ],
            "universalIdentifier": [
                611
            ],
            "updatedAt": [
                241
            ],
            "userWorkspaceId": [
                611
            ],
            "viewId": [
                611
            ],
            "visibleItemLimit": [
                2
            ],
            "workflowId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "NavigationMenuItemType": {},
        "NotesConfiguration": {
            "configurationType": [
                755
            ],
            "__typename": [
                4
            ]
        },
        "Object": {
            "applicationId": [
                611
            ],
            "color": [
                4
            ],
            "createdAt": [
                241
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
                440,
                {
                    "filter": [
                        307,
                        "FieldFilter!"
                    ],
                    "paging": [
                        239,
                        "CursorPaging!"
                    ]
                }
            ],
            "fieldsList": [
                302
            ],
            "icon": [
                4
            ],
            "id": [
                611
            ],
            "imageIdentifierFieldMetadataId": [
                611
            ],
            "indexMetadataList": [
                361
            ],
            "indexMetadatas": [
                442,
                {
                    "filter": [
                        364,
                        "IndexFilter!"
                    ],
                    "paging": [
                        239,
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
                611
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
                444
            ],
            "searchFieldMetadataList": [
                541
            ],
            "shortcut": [
                4
            ],
            "universalIdentifier": [
                4
            ],
            "updatedAt": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "ObjectConnection": {
            "edges": [
                439
            ],
            "pageInfo": [
                458
            ],
            "__typename": [
                4
            ]
        },
        "ObjectEdge": {
            "cursor": [
                191
            ],
            "node": [
                437
            ],
            "__typename": [
                4
            ]
        },
        "ObjectFieldsConnection": {
            "edges": [
                306
            ],
            "pageInfo": [
                458
            ],
            "__typename": [
                4
            ]
        },
        "ObjectFilter": {
            "and": [
                441
            ],
            "id": [
                612
            ],
            "isActive": [
                150
            ],
            "isRemote": [
                150
            ],
            "isSearchable": [
                150
            ],
            "isSystem": [
                150
            ],
            "isUICreatable": [
                150
            ],
            "isUIEditable": [
                150
            ],
            "isUIReadOnly": [
                150
            ],
            "or": [
                441
            ],
            "universalIdentifier": [
                612
            ],
            "__typename": [
                4
            ]
        },
        "ObjectIndexMetadatasConnection": {
            "edges": [
                362
            ],
            "pageInfo": [
                458
            ],
            "__typename": [
                4
            ]
        },
        "ObjectMetadataCommandMenuItemPayload": {
            "objectMetadataItemId": [
                611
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
                611
            ],
            "restrictedFields": [
                372
            ],
            "rowLevelPermissionPredicateGroups": [
                522
            ],
            "rowLevelPermissionPredicates": [
                521
            ],
            "uneditableFields": [
                611
            ],
            "unreadableFields": [
                611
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
                611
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
                240
            ],
            "objectNameSingular": [
                4
            ],
            "properties": [
                449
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
                372
            ],
            "before": [
                372
            ],
            "diff": [
                372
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
                448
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
                611
            ],
            "restrictedFields": [
                372
            ],
            "rowLevelRecordsPermissions": [
                529
            ],
            "uneditableFields": [
                611
            ],
            "unreadableFields": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "OnboardingStatus": {},
        "OnboardingStepNavigation": {
            "onboardingStatus": [
                453
            ],
            "previousOnboardingStatus": [
                453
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
                745
            ],
            "pageLayoutFilterId": [
                611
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
                191
            ],
            "hasNextPage": [
                1
            ],
            "hasPreviousPage": [
                1
            ],
            "startCursor": [
                191
            ],
            "__typename": [
                4
            ]
        },
        "PageLayout": {
            "applicationId": [
                611
            ],
            "createdAt": [
                241
            ],
            "defaultTabToFocusOnMobileAndSidePanelId": [
                611
            ],
            "deletedAt": [
                241
            ],
            "filters": [
                460
            ],
            "id": [
                611
            ],
            "isFirstTabPinned": [
                1
            ],
            "isFullWidth": [
                1
            ],
            "isSystemSideEffect": [
                1
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                611
            ],
            "tabs": [
                465
            ],
            "type": [
                467
            ],
            "universalIdentifier": [
                611
            ],
            "updatedAt": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutFilter": {
            "bindings": [
                461
            ],
            "defaultValue": [
                462
            ],
            "fieldMetadataId": [
                611
            ],
            "icon": [
                4
            ],
            "id": [
                611
            ],
            "label": [
                4
            ],
            "position": [
                9
            ],
            "type": [
                464
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutFilterBinding": {
            "fieldMetadataId": [
                611
            ],
            "id": [
                611
            ],
            "pageLayoutWidgetId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutFilterDefaultValue": {
            "operand": [
                745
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
                745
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
                611
            ],
            "conditionalAvailability": [
                372
            ],
            "createdAt": [
                241
            ],
            "deletedAt": [
                241
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                466
            ],
            "pageLayoutId": [
                611
            ],
            "position": [
                9
            ],
            "title": [
                4
            ],
            "universalIdentifier": [
                611
            ],
            "updatedAt": [
                241
            ],
            "widgets": [
                468
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutTabLayoutMode": {},
        "PageLayoutType": {},
        "PageLayoutWidget": {
            "applicationGrantedIframeMediaPermissions": [
                344
            ],
            "applicationId": [
                611
            ],
            "applicationName": [
                4
            ],
            "conditionalAvailability": [
                372
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalDisplay": [
                372
            ],
            "configuration": [
                754
            ],
            "createdAt": [
                241
            ],
            "deletedAt": [
                241
            ],
            "gridPosition": [
                341
            ],
            "id": [
                611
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
                611
            ],
            "pageLayoutTabId": [
                611
            ],
            "position": [
                471
            ],
            "title": [
                4
            ],
            "type": [
                756
            ],
            "universalIdentifier": [
                611
            ],
            "updatedAt": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutWidgetCanvasPosition": {
            "layoutMode": [
                466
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
                466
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
                469
            ],
            "on_PageLayoutWidgetGridPosition": [
                470
            ],
            "on_PageLayoutWidgetVerticalListPosition": [
                473
            ],
            "__typename": [
                4
            ]
        },
        "PageLayoutWidgetVerticalListHeightBehavior": {},
        "PageLayoutWidgetVerticalListPosition": {
            "heightBehavior": [
                472
            ],
            "index": [
                2
            ],
            "layoutMode": [
                466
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
                611
            ],
            "createdAt": [
                241
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                611
            ],
            "updatedAt": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "PermissionFlagType": {},
        "PieChartConfiguration": {
            "aggregateFieldMetadataId": [
                611
            ],
            "aggregateOperation": [
                32
            ],
            "color": [
                4
            ],
            "configurationType": [
                755
            ],
            "dateGranularity": [
                451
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
                372
            ],
            "firstDayOfTheWeek": [
                2
            ],
            "groupByFieldMetadataId": [
                611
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
                169
            ],
            "orderBy": [
                340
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
                480
            ],
            "formattedToRawLookup": [
                372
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
                372
            ],
            "objectMetadataId": [
                611
            ],
            "pageFilterValues": [
                457
            ],
            "widgetId": [
                611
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
                384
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
                241
            ],
            "__typename": [
                4
            ]
        },
        "PreviewMessageCampaignSendOutputDTO": {
            "audience": [
                162
            ],
            "blockers": [
                404
            ],
            "__typename": [
                4
            ]
        },
        "PublicApplicationRegistration": {
            "id": [
                611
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
                187
            ],
            "connectedAccountId": [
                611
            ],
            "handle": [
                4
            ],
            "id": [
                611
            ],
            "visibility": [
                155
            ],
            "__typename": [
                4
            ]
        },
        "PublicConnectionParametersOutput": {
            "connectionSecurity": [
                268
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
                611
            ],
            "createdAt": [
                241
            ],
            "domain": [
                4
            ],
            "id": [
                611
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
                301
            ],
            "metadata": [
                490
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
                487
            ],
            "IMAP": [
                487
            ],
            "SMTP": [
                487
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
                106
            ],
            "authProviders": [
                107
            ],
            "displayName": [
                4
            ],
            "id": [
                611
            ],
            "logo": [
                4
            ],
            "uiScale": [
                4
            ],
            "workspaceUrls": [
                780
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
                611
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
                        611,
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
                        611,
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
                        611,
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
                        328,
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
                        381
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
                405,
                {
                    "filter": [
                        382
                    ]
                }
            ],
            "appMessageFolders": [
                412,
                {
                    "filter": [
                        383
                    ]
                }
            ],
            "applicationConnectedAccounts": [
                66,
                {
                    "applicationId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "applicationConnectionProviders": [
                68,
                {
                    "applicationId": [
                        611,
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
                540,
                {
                    "applicationId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "barChartData": [
                118,
                {
                    "input": [
                        119,
                        "BarChartDataInput!"
                    ]
                }
            ],
            "billingApplicationConnectedAccountOwners": [
                125
            ],
            "billingPartnerCode": [
                133
            ],
            "billingPlans": [
                135
            ],
            "billingPortalSession": [
                142,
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
                486
            ],
            "callRecordingIdForCalendarEvent": [
                611,
                {
                    "calendarEventId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "chatMessages": [
                23,
                {
                    "agentUniversalIdentifier": [
                        611
                    ],
                    "threadId": [
                        611
                    ],
                    "threadKey": [
                        4
                    ]
                }
            ],
            "chatStreamCatchupChunks": [
                171,
                {
                    "agentUniversalIdentifier": [
                        611
                    ],
                    "threadId": [
                        611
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
                        611,
                        "UUID!"
                    ]
                }
            ],
            "checkUserExists": [
                174,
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
                770,
                {
                    "inviteHash": [
                        4,
                        "String!"
                    ]
                }
            ],
            "checkWorkspaceSubdomainAvailability": [
                578,
                {
                    "subdomain": [
                        4,
                        "String!"
                    ]
                }
            ],
            "commandMenuItem": [
                182,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "commandMenuItems": [
                182
            ],
            "connectionChecks": [
                190,
                {
                    "connectionProviderId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "currentUser": [
                717
            ],
            "currentUserApplicationAuthorizations": [
                59
            ],
            "currentUserSessions": [
                720
            ],
            "currentWorkspace": [
                761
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
                286
            ],
            "eventLogs": [
                293,
                {
                    "input": [
                        292,
                        "EventLogQueryInput!"
                    ]
                }
            ],
            "exportApplication": [
                72,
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
                        611,
                        "UUID!"
                    ]
                }
            ],
            "field": [
                302,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "fields": [
                304,
                {
                    "filter": [
                        307,
                        "FieldFilter!"
                    ],
                    "paging": [
                        239,
                        "CursorPaging!"
                    ]
                }
            ],
            "findApplicationFiles": [
                77,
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
                485,
                {
                    "clientId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findApplicationRegistrationByUniversalIdentifier": [
                96,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findApplicationRegistrationMonitoring": [
                85,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "periodEnd": [
                        241
                    ],
                    "periodStart": [
                        241
                    ]
                }
            ],
            "findApplicationRegistrationStats": [
                98,
                {
                    "id": [
                        4,
                        "String!"
                    ],
                    "periodEnd": [
                        241
                    ],
                    "periodStart": [
                        241
                    ]
                }
            ],
            "findApplicationRegistrationVariables": [
                100,
                {
                    "applicationRegistrationId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findClaimableApplicationRegistration": [
                175,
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
                375,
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
                96
            ],
            "findManyApplications": [
                58
            ],
            "findManyEventMetadata": [
                296
            ],
            "findManyLogicFunctions": [
                385
            ],
            "findManyMarketplaceApps": [
                394,
                {
                    "universalIdentifiers": [
                        4,
                        "[String!]"
                    ]
                }
            ],
            "findManyPublicDomains": [
                488
            ],
            "findMarketplaceAppDetail": [
                395,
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
                        611
                    ],
                    "universalIdentifier": [
                        611
                    ]
                }
            ],
            "findOneApplicationRegistration": [
                96,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findOneLogicFunction": [
                385,
                {
                    "input": [
                        389,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "findUninstallApplicationJobStatus": [
                375,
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
                375,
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
                763
            ],
            "findWorkspaceFromInviteHash": [
                768,
                {
                    "inviteHash": [
                        4,
                        "String!"
                    ]
                }
            ],
            "findWorkspaceInvitations": [
                769
            ],
            "frontComponent": [
                322,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "frontComponents": [
                322
            ],
            "getAddressDetails": [
                481,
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
                517
            ],
            "getApprovedAccessDomains": [
                104
            ],
            "getAutoCompleteAddress": [
                112,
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
                372,
                {
                    "input": [
                        389,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "getConnectedImapSmtpCaldavAccount": [
                189,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "getEmailingDomains": [
                271
            ],
            "getInviteSuggestions": [
                371
            ],
            "getJobs": [
                375,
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
                        389,
                        "LogicFunctionIdInput!"
                    ]
                }
            ],
            "getPageLayout": [
                459,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutTab": [
                465,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutTabs": [
                465,
                {
                    "pageLayoutId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutWidget": [
                468,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayoutWidgets": [
                468,
                {
                    "pageLayoutTabId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getPageLayouts": [
                459,
                {
                    "objectMetadataId": [
                        4
                    ],
                    "pageLayoutType": [
                        467
                    ]
                }
            ],
            "getPermissionFlags": [
                475
            ],
            "getPublicWorkspaceDataByDomain": [
                492,
                {
                    "origin": [
                        4
                    ]
                }
            ],
            "getPublicWorkspaceDataById": [
                493,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "getResourceCreditUsage": [
                141
            ],
            "getRole": [
                517,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "getRoles": [
                517
            ],
            "getSSOIdentityProviders": [
                319
            ],
            "getToolIndex": [
                591
            ],
            "getToolInputSchema": [
                372,
                {
                    "toolName": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getUsageAnalytics": [
                701,
                {
                    "input": [
                        702
                    ]
                }
            ],
            "getView": [
                729,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewField": [
                732,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroup": [
                733,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFieldGroups": [
                733,
                {
                    "viewId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFields": [
                732,
                {
                    "viewId": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilter": [
                742,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroup": [
                743,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewFilterGroups": [
                743,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewFilters": [
                742,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewGroup": [
                746,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewGroups": [
                746,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViewSort": [
                750,
                {
                    "id": [
                        4,
                        "String!"
                    ]
                }
            ],
            "getViewSorts": [
                750,
                {
                    "viewId": [
                        4
                    ]
                }
            ],
            "getViews": [
                729,
                {
                    "objectMetadataId": [
                        4
                    ],
                    "viewTypes": [
                        752,
                        "[ViewType!]"
                    ]
                }
            ],
            "getWorkspaceCreationDefaults": [
                766
            ],
            "gettingStartedProgress": [
                331
            ],
            "gettingStartedWorkflowPreviews": [
                336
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
                350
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
                377,
                {
                    "input": [
                        378,
                        "LineChartDataInput!"
                    ]
                }
            ],
            "listPlans": [
                135
            ],
            "mcpServer": [
                400,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "mcpServers": [
                400
            ],
            "messageSuppressions": [
                417,
                {
                    "input": [
                        320,
                        "FindMessageSuppressionsInput!"
                    ]
                }
            ],
            "metadataSharing": [
                423,
                {
                    "metadata": [
                        568,
                        "ShareableMetadataInput!"
                    ]
                }
            ],
            "metadataTranslations": [
                424,
                {
                    "input": [
                        427,
                        "MetadataTranslationsInput!"
                    ]
                }
            ],
            "minimalMetadata": [
                428
            ],
            "mostlyEmptyFieldMetadataIds": [
                611,
                {
                    "objectMetadataId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "myApplicationPreferences": [
                95
            ],
            "myCalendarChannels": [
                151,
                {
                    "connectedAccountId": [
                        611
                    ]
                }
            ],
            "myConnectedAccounts": [
                187
            ],
            "myMessageChannels": [
                405,
                {
                    "connectedAccountId": [
                        611
                    ]
                }
            ],
            "myMessageFolders": [
                412,
                {
                    "messageChannelId": [
                        611
                    ]
                }
            ],
            "myUserApplicationVariables": [
                772
            ],
            "navigationMenuItem": [
                434,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "navigationMenuItems": [
                434
            ],
            "object": [
                437,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "objectRecordCounts": [
                447
            ],
            "objects": [
                438,
                {
                    "filter": [
                        441,
                        "ObjectFilter!"
                    ],
                    "paging": [
                        239,
                        "CursorPaging!"
                    ]
                }
            ],
            "onlineWorkspaceMemberIds": [
                611
            ],
            "pieChartData": [
                478,
                {
                    "input": [
                        479,
                        "PieChartDataInput!"
                    ]
                }
            ],
            "previewMessageCampaignAudience": [
                162,
                {
                    "input": [
                        482,
                        "PreviewMessageCampaignAudienceInput!"
                    ]
                }
            ],
            "previewMessageCampaignSend": [
                484,
                {
                    "input": [
                        483,
                        "PreviewMessageCampaignSendInput!"
                    ]
                }
            ],
            "publicMarketplaceAppDetail": [
                395,
                {
                    "universalIdentifier": [
                        4,
                        "String!"
                    ]
                }
            ],
            "publicMarketplaceApps": [
                394
            ],
            "recordPermissions": [
                499,
                {
                    "targets": [
                        508,
                        "[RecordTargetInput!]!"
                    ]
                }
            ],
            "recordSharing": [
                504,
                {
                    "target": [
                        508,
                        "RecordTargetInput!"
                    ]
                }
            ],
            "relatedRecordPaths": [
                509
            ],
            "rolesBypassingChannelVisibility": [
                519
            ],
            "skill": [
                572,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "skills": [
                572
            ],
            "timelineActivityTypes": [
                587
            ],
            "twoFactorAuthenticationBackupCodeStatus": [
                605
            ],
            "twoFactorAuthenticationRecoveryStatus": [
                610,
                {
                    "userId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "unsubscribeTopics": [
                614
            ],
            "usageLimits": [
                704
            ],
            "usageQuotaDefinitions": [
                708
            ],
            "usageQuotaScopeConsumption": [
                710,
                {
                    "input": [
                        711,
                        "UsageQuotaScopeInput!"
                    ]
                }
            ],
            "usageQuotasWithConsumption": [
                712
            ],
            "validatePasswordResetToken": [
                723,
                {
                    "passwordResetToken": [
                        4,
                        "String!"
                    ]
                }
            ],
            "validationRules": [
                724,
                {
                    "objectMetadataId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "validationRulesReadingField": [
                724,
                {
                    "fieldMetadataId": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "webhook": [
                753,
                {
                    "id": [
                        611,
                        "UUID!"
                    ]
                }
            ],
            "webhooks": [
                753
            ],
            "workspaceApplicationAuthorizations": [
                59,
                {
                    "applicationId": [
                        611
                    ]
                }
            ],
            "workspaceApplicationConnectedMemberCounts": [
                67
            ],
            "__typename": [
                4
            ]
        },
        "RatioAggregateConfig": {
            "fieldMetadataId": [
                611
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
                611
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
                611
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
                611
            ],
            "permissions": [
                498
            ],
            "recordId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "RecordShareAccessLevel": {},
        "RecordSharePrincipalInput": {
            "roleId": [
                611
            ],
            "workspaceMemberId": [
                611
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
                498
            ],
            "roles": [
                506
            ],
            "shares": [
                505
            ],
            "__typename": [
                4
            ]
        },
        "RecordSharingGrantDTO": {
            "accessLevel": [
                500
            ],
            "id": [
                19
            ],
            "principalId": [
                611
            ],
            "principalRoleId": [
                611
            ],
            "principalType": [
                502
            ],
            "rowCause": [
                503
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
                611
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
                755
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
                611
            ],
            "recordId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "RelatedRecordPath": {
            "firstFieldMetadataId": [
                611
            ],
            "id": [
                611
            ],
            "isActive": [
                1
            ],
            "isInherent": [
                1
            ],
            "objectMetadataId": [
                611
            ],
            "secondFieldMetadataId": [
                611
            ],
            "thirdFieldMetadataId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "Relation": {
            "sourceFieldMetadata": [
                302
            ],
            "sourceObjectMetadata": [
                437
            ],
            "targetFieldMetadata": [
                302
            ],
            "targetObjectMetadata": [
                437
            ],
            "type": [
                511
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
                611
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
                611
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
                309
            ],
            "icon": [
                4
            ],
            "id": [
                611
            ],
            "isEditable": [
                1
            ],
            "label": [
                4
            ],
            "objectPermissions": [
                445
            ],
            "permissionFlags": [
                518
            ],
            "rowLevelPermissionFieldPermissions": [
                309
            ],
            "rowLevelPermissionPredicateGroups": [
                522
            ],
            "rowLevelPermissionPredicates": [
                521
            ],
            "rowLevelPermissionRules": [
                525
            ],
            "universalIdentifier": [
                611
            ],
            "workspaceMembers": [
                771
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
                611
            ],
            "roleId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "RolesBypassingChannelVisibility": {
            "calendarEvents": [
                168
            ],
            "messages": [
                168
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
                524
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
                372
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
                523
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
                611
            ],
            "objectMetadataId": [
                611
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
                611
            ],
            "predicateGroups": [
                527
            ],
            "predicates": [
                528
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionRulePredicateGroupInput": {
            "id": [
                611
            ],
            "logicalOperator": [
                523
            ],
            "position": [
                9
            ],
            "predicateGroups": [
                527
            ],
            "predicates": [
                528
            ],
            "__typename": [
                4
            ]
        },
        "RowLevelPermissionRulePredicateInput": {
            "fieldMetadataId": [
                611
            ],
            "id": [
                611
            ],
            "operand": [
                524
            ],
            "position": [
                9
            ],
            "relationFieldMetadataId": [
                611
            ],
            "subFieldName": [
                4
            ],
            "value": [
                372
            ],
            "workspaceMemberFieldMetadataId": [
                4
            ],
            "workspaceMemberRelationFieldMetadataId": [
                611
            ],
            "workspaceMemberRelationFilterFieldMetadataId": [
                611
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
                522
            ],
            "predicates": [
                521
            ],
            "ruleId": [
                611
            ],
            "uneditableFields": [
                611
            ],
            "unreadableFields": [
                611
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
                532
            ],
            "messages": [
                532
            ],
            "prompt": [
                4
            ],
            "responseFormat": [
                372
            ],
            "runAsWorkspaceMemberId": [
                611
            ],
            "thread": [
                535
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
                611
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
                531
            ],
            "content": [
                4
            ],
            "role": [
                533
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
                372
            ],
            "runId": [
                611
            ],
            "status": [
                4
            ],
            "success": [
                1
            ],
            "threadId": [
                611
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
                372
            ],
            "formType": [
                561
            ],
            "messages": [
                532
            ],
            "modelId": [
                4
            ],
            "runId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "SSOConnection": {
            "id": [
                611
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                539
            ],
            "type": [
                342
            ],
            "__typename": [
                4
            ]
        },
        "SSOIdentityProvider": {
            "id": [
                611
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                539
            ],
            "type": [
                342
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
                241
            ],
            "fieldMetadataId": [
                611
            ],
            "id": [
                611
            ],
            "position": [
                9
            ],
            "tsVectorFieldMetadataId": [
                611
            ],
            "updatedAt": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "SendAppChannelMessageAttachmentInput": {
            "id": [
                611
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
                542
            ],
            "email": [
                543
            ],
            "idempotencyKey": [
                611
            ],
            "messageChannelId": [
                611
            ],
            "messageThreadId": [
                611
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
                611
            ],
            "messageThreadId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "SendChatMessageResult": {
            "mentionedParticipantWorkspaceMemberIds": [
                611
            ],
            "messageId": [
                4
            ],
            "queued": [
                1
            ],
            "recipientParticipantWorkspaceMemberIds": [
                611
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
                547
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
                550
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
                611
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
            "inboxChannelUniversalIdentifier": [
                611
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
                372
            ],
            "toolCalls": [
                372
            ],
            "workspaceMemberIds": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "SendInboxMessageResult": {
            "threadId": [
                611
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
                769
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
                241
            ],
            "__typename": [
                4
            ]
        },
        "SendMessageCampaignOutputDTO": {
            "audience": [
                162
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
                372
            ],
            "__typename": [
                4
            ]
        },
        "SetInboxAttentionPreferencesInput": {
            "preferences": [
                357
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
                372
            ],
            "object": [
                372
            ],
            "runId": [
                611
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
                611
            ],
            "createdAt": [
                241
            ],
            "frontComponentId": [
                611
            ],
            "icon": [
                4
            ],
            "id": [
                611
            ],
            "position": [
                9
            ],
            "scope": [
                564
            ],
            "slug": [
                4
            ],
            "title": [
                4
            ],
            "universalIdentifier": [
                611
            ],
            "updatedAt": [
                241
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
                611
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
                611
            ],
            "issuer": [
                4
            ],
            "name": [
                4
            ],
            "status": [
                539
            ],
            "type": [
                342
            ],
            "__typename": [
                4
            ]
        },
        "ShareableMetadataInput": {
            "metadataId": [
                611
            ],
            "metadataName": [
                569
            ],
            "__typename": [
                4
            ]
        },
        "ShareableMetadataName": {},
        "SignUp": {
            "loginToken": [
                108
            ],
            "workspace": [
                781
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
                611
            ],
            "content": [
                4
            ],
            "createdAt": [
                241
            ],
            "description": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                241
            ],
            "__typename": [
                4
            ]
        },
        "StandaloneRichTextConfiguration": {
            "body": [
                516
            ],
            "configurationType": [
                755
            ],
            "__typename": [
                4
            ]
        },
        "StartAppChannelConversationInput": {
            "idempotencyKey": [
                611
            ],
            "messageChannelId": [
                611
            ],
            "personId": [
                611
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
                779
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
                611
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
                294,
                {
                    "fieldFilters": [
                        288,
                        "[EventLogFieldFilterInput!]"
                    ],
                    "table": [
                        295,
                        "EventLogTable!"
                    ]
                }
            ],
            "exportQueryResults": [
                496,
                {
                    "input": [
                        299,
                        "ExportQueryResultsInput!"
                    ]
                }
            ],
            "exportRecords": [
                496,
                {
                    "input": [
                        223,
                        "CreateRecordExportInput!"
                    ]
                }
            ],
            "logicFunctionLogs": [
                390,
                {
                    "input": [
                        391,
                        "LogicFunctionLogsInput!"
                    ]
                }
            ],
            "onAgentChatEvent": [
                16,
                {
                    "agentUniversalIdentifier": [
                        611
                    ],
                    "runId": [
                        611
                    ],
                    "threadId": [
                        611
                    ],
                    "threadKey": [
                        4
                    ]
                }
            ],
            "onEventSubscription": [
                297,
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
                583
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "TabPresenceStatus": {},
        "TasksConfiguration": {
            "configurationType": [
                755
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
                611
            ],
            "createdAt": [
                241
            ],
            "emit": [
                588
            ],
            "frontComponentUniversalIdentifier": [
                611
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                611
            ],
            "replacesTimelineActivityTypeUniversalIdentifier": [
                611
            ],
            "universalIdentifier": [
                611
            ],
            "updatedAt": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "TimelineActivityTypeEmit": {
            "objectUniversalIdentifier": [
                611
            ],
            "on": [
                4
            ],
            "through": [
                589
            ],
            "__typename": [
                4
            ]
        },
        "TimelineActivityTypeEmitThrough": {
            "happensAtFieldUniversalIdentifier": [
                611
            ],
            "relationFieldUniversalIdentifier": [
                611
            ],
            "triggerFieldUniversalIdentifiers": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "TimelineConfiguration": {
            "configurationType": [
                755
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
                372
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
                108
            ],
            "__typename": [
                4
            ]
        },
        "TriggerAddPeopleToMessageListJobInput": {
            "messageListId": [
                611
            ],
            "personFilter": [
                372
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "TwoFactorAuthenticationRecoveryCode": {
            "expiresAt": [
                241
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
                109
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
                241
            ],
            "__typename": [
                4
            ]
        },
        "UUID": {},
        "UUIDFilterComparison": {
            "eq": [
                611
            ],
            "gt": [
                611
            ],
            "gte": [
                611
            ],
            "iLike": [
                611
            ],
            "in": [
                611
            ],
            "is": [
                1
            ],
            "isNot": [
                1
            ],
            "like": [
                611
            ],
            "lt": [
                611
            ],
            "lte": [
                611
            ],
            "neq": [
                611
            ],
            "notILike": [
                611
            ],
            "notIn": [
                611
            ],
            "notLike": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "UnsubscribeHostnameStatus": {},
        "UnsubscribeTopic": {
            "createdAt": [
                241
            ],
            "description": [
                4
            ],
            "id": [
                611
            ],
            "name": [
                4
            ],
            "updatedAt": [
                241
            ],
            "visibility": [
                615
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
                611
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
                611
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
                372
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
                372
            ],
            "roleId": [
                611
            ],
            "triggers": [
                372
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
                611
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
                611
            ],
            "isSyncEnabled": [
                1
            ],
            "messagingProviderUniversalIdentifier": [
                611
            ],
            "visibility": [
                411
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
                622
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
                624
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
                611
            ],
            "update": [
                626
            ],
            "__typename": [
                4
            ]
        },
        "UpdateCalendarChannelInputUpdates": {
            "contactAutoCreationPolicy": [
                152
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
                155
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
                611
            ],
            "availabilityType": [
                183
            ],
            "engineComponentKey": [
                277
            ],
            "hotKeys": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                611
            ],
            "isPinned": [
                1
            ],
            "label": [
                4
            ],
            "pageLayoutId": [
                611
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "UpdateFieldInput": {
            "defaultValue": [
                372
            ],
            "description": [
                4
            ],
            "formula": [
                372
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
                372
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                611
            ],
            "options": [
                372
            ],
            "settings": [
                372
            ],
            "translations": [
                425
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
                611
            ],
            "update": [
                631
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
                332
            ],
            "completedStepChatThreadId": [
                4
            ],
            "isHidden": [
                1
            ],
            "selectedStepActionKey": [
                332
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
                611
            ],
            "update": [
                636
            ],
            "__typename": [
                4
            ]
        },
        "UpdateLogicFunctionFromSourceInputUpdates": {
            "cronTriggerSettings": [
                372
            ],
            "databaseEventTriggerSettings": [
                372
            ],
            "description": [
                4
            ],
            "handlerName": [
                4
            ],
            "httpRouteTriggerSettings": [
                372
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
                372
            ],
            "workflowActionTriggerSettings": [
                372
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMcpServerInput": {
            "id": [
                611
            ],
            "update": [
                638
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMcpServerInputUpdates": {
            "connectionProviderId": [
                611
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
                193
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
                611
            ],
            "update": [
                640
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMessageChannelInputUpdates": {
            "contactAutoCreationPolicy": [
                406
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
                413
            ],
            "visibility": [
                411
            ],
            "__typename": [
                4
            ]
        },
        "UpdateMessageFolderInput": {
            "id": [
                611
            ],
            "update": [
                642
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
                611
            ],
            "update": [
                642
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
                372
            ],
            "folderId": [
                611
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
                611
            ],
            "parentId": [
                611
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
                611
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
                611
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
                444
            ],
            "shortcut": [
                4
            ],
            "translations": [
                425
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneFieldMetadataInput": {
            "id": [
                611
            ],
            "update": [
                629
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneNavigationMenuItemInput": {
            "id": [
                611
            ],
            "update": [
                644
            ],
            "__typename": [
                4
            ]
        },
        "UpdateOneObjectInput": {
            "id": [
                611
            ],
            "update": [
                645
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutFilterBindingInput": {
            "fieldMetadataId": [
                611
            ],
            "pageLayoutWidgetId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutFilterInput": {
            "bindings": [
                649
            ],
            "defaultValue": [
                463
            ],
            "fieldMetadataId": [
                611
            ],
            "icon": [
                4
            ],
            "id": [
                611
            ],
            "label": [
                4
            ],
            "position": [
                9
            ],
            "type": [
                464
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
                611
            ],
            "type": [
                467
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutTabInput": {
            "conditionalAvailability": [
                372
            ],
            "icon": [
                4
            ],
            "layoutMode": [
                466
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
                372
            ],
            "icon": [
                4
            ],
            "id": [
                611
            ],
            "layoutMode": [
                466
            ],
            "position": [
                9
            ],
            "title": [
                4
            ],
            "widgets": [
                655
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWidgetInput": {
            "conditionalAvailability": [
                372
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalDisplay": [
                372
            ],
            "configuration": [
                372
            ],
            "isActive": [
                1
            ],
            "objectMetadataId": [
                611
            ],
            "pageLayoutTabId": [
                611
            ],
            "position": [
                372
            ],
            "title": [
                4
            ],
            "type": [
                756
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWidgetWithIdInput": {
            "conditionalAvailability": [
                372
            ],
            "conditionalAvailabilityExpression": [
                4
            ],
            "conditionalDisplay": [
                372
            ],
            "configuration": [
                372
            ],
            "id": [
                611
            ],
            "objectMetadataId": [
                611
            ],
            "pageLayoutTabId": [
                611
            ],
            "position": [
                372
            ],
            "title": [
                4
            ],
            "type": [
                756
            ],
            "__typename": [
                4
            ]
        },
        "UpdatePageLayoutWithTabsInput": {
            "filters": [
                650
            ],
            "isFirstTabPinned": [
                1
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                611
            ],
            "tabs": [
                653
            ],
            "type": [
                467
            ],
            "__typename": [
                4
            ]
        },
        "UpdateRelatedRecordPathInput": {
            "id": [
                611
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
                611
            ],
            "update": [
                659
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
                611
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
                585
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
                611
            ],
            "isActive": [
                1
            ],
            "label": [
                4
            ],
            "translations": [
                425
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
                615
            ],
            "__typename": [
                4
            ]
        },
        "UpdateUsageLimitInput": {
            "id": [
                611
            ],
            "payload": [
                228
            ],
            "__typename": [
                4
            ]
        },
        "UpdateValidationRuleInput": {
            "id": [
                611
            ],
            "update": [
                666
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
                611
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
                611
            ],
            "update": [
                668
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
                611
            ],
            "update": [
                670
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
                372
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
                739
            ],
            "relationTargetFieldMetadataId": [
                611
            ],
            "size": [
                9
            ],
            "viewFieldGroupId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterGroupInput": {
            "id": [
                611
            ],
            "logicalOperator": [
                744
            ],
            "parentViewFilterGroupId": [
                611
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "viewId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterInput": {
            "id": [
                611
            ],
            "update": [
                673
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewFilterInputUpdates": {
            "fieldMetadataId": [
                611
            ],
            "operand": [
                745
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                611
            ],
            "subFieldName": [
                4
            ],
            "value": [
                372
            ],
            "viewFilterGroupId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewGroupInput": {
            "id": [
                611
            ],
            "update": [
                675
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewGroupInputUpdates": {
            "fieldMetadataId": [
                611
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
                611
            ],
            "calendarFieldMetadataId": [
                611
            ],
            "calendarLayout": [
                730
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                611
            ],
            "kanbanColumnWidth": [
                2
            ],
            "listPinnedFieldMetadataId": [
                611
            ],
            "mainGroupByFieldMetadataId": [
                611
            ],
            "name": [
                4
            ],
            "openRecordIn": [
                748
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
                425
            ],
            "type": [
                752
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewSortInput": {
            "id": [
                611
            ],
            "update": [
                678
            ],
            "__typename": [
                4
            ]
        },
        "UpdateViewSortInputUpdates": {
            "direction": [
                751
            ],
            "relationTargetFieldMetadataId": [
                611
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
                611
            ],
            "update": [
                680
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
                611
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
                372
            ],
            "allowImpersonation": [
                1
            ],
            "customDomain": [
                4
            ],
            "defaultRoleId": [
                611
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
                767
            ],
            "__typename": [
                4
            ]
        },
        "UpdateWorkspaceMemberSettingsInput": {
            "update": [
                372
            ],
            "workspaceMemberId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "Upload": {},
        "UpsertFieldPermissionsInput": {
            "fieldPermissions": [
                310
            ],
            "roleId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetFieldInput": {
            "conditionalAvailability": [
                372
            ],
            "fieldMetadataId": [
                611
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "viewFieldId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "UpsertFieldsWidgetGroupInput": {
            "fields": [
                687
            ],
            "id": [
                611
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
                687
            ],
            "groups": [
                688
            ],
            "widgetId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "UpsertObjectPermissionsInput": {
            "objectPermissions": [
                446
            ],
            "roleId": [
                611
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRowLevelPermissionRulesInput": {
            "objectMetadataId": [
                611
            ],
            "roleId": [
                611
            ],
            "rules": [
                526
            ],
            "__typename": [
                4
            ]
        },
        "UpsertRowLevelPermissionRulesResult": {
            "predicateGroups": [
                522
            ],
            "predicates": [
                521
            ],
            "rules": [
                525
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetInput": {
            "view": [
                698
            ],
            "viewFields": [
                695
            ],
            "viewFilterGroups": [
                696
            ],
            "viewFilters": [
                697
            ],
            "viewSorts": [
                699
            ],
            "widgetId": [
                611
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
                611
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
                611
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewFilterGroupInput": {
            "id": [
                611
            ],
            "logicalOperator": [
                744
            ],
            "parentViewFilterGroupId": [
                611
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
                611
            ],
            "id": [
                611
            ],
            "operand": [
                745
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                611
            ],
            "subFieldName": [
                4
            ],
            "value": [
                372
            ],
            "viewFilterGroupId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewSettingsInput": {
            "calendarEndFieldMetadataId": [
                611
            ],
            "calendarFieldMetadataId": [
                611
            ],
            "calendarLayout": [
                730
            ],
            "kanbanAggregateOperation": [
                32
            ],
            "kanbanAggregateOperationFieldMetadataId": [
                611
            ],
            "kanbanColumnWidth": [
                2
            ],
            "mainGroupByFieldMetadataId": [
                611
            ],
            "openRecordIn": [
                748
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                752
            ],
            "__typename": [
                4
            ]
        },
        "UpsertViewWidgetViewSortInput": {
            "direction": [
                751
            ],
            "fieldMetadataId": [
                611
            ],
            "id": [
                611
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
                241
            ],
            "periodStart": [
                241
            ],
            "timeSeries": [
                714
            ],
            "usageByApplication": [
                703
            ],
            "usageByModel": [
                703
            ],
            "usageByOperationType": [
                703
            ],
            "usageByUser": [
                703
            ],
            "userDailyUsage": [
                716
            ],
            "__typename": [
                4
            ]
        },
        "UsageAnalyticsInput": {
            "operationTypes": [
                706
            ],
            "periodEnd": [
                241
            ],
            "periodStart": [
                241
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
                123
            ],
            "createdAt": [
                241
            ],
            "id": [
                611
            ],
            "limitKind": [
                4
            ],
            "limitValue": [
                123
            ],
            "operationType": [
                706
            ],
            "periodCount": [
                2
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                713
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                715
            ],
            "updatedAt": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "UsageLimitOperationDefinition": {
            "allowedUnits": [
                715
            ],
            "operationType": [
                706
            ],
            "__typename": [
                4
            ]
        },
        "UsageOperationType": {},
        "UsageQuotaDefinition": {
            "allowedOperations": [
                705
            ],
            "allowedSpenderTypes": [
                4
            ],
            "limitKind": [
                4
            ],
            "operatorOnlyScopes": [
                709
            ],
            "resourceType": [
                713
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaDefinitions": {
            "definitions": [
                707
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
                706
            ],
            "periodUnit": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                715
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaScopeConsumption": {
            "consumedValue": [
                123
            ],
            "periodEnd": [
                241
            ],
            "periodStart": [
                241
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaScopeInput": {
            "operationType": [
                706
            ],
            "periodUnit": [
                4
            ],
            "resourceType": [
                713
            ],
            "spenderId": [
                4
            ],
            "spenderType": [
                4
            ],
            "unit": [
                715
            ],
            "__typename": [
                4
            ]
        },
        "UsageQuotaWithConsumption": {
            "consumedValue": [
                123
            ],
            "id": [
                611
            ],
            "isEnforced": [
                1
            ],
            "limitValue": [
                123
            ],
            "operationType": [
                706
            ],
            "periodEnd": [
                241
            ],
            "periodStart": [
                241
            ],
            "periodUnit": [
                4
            ],
            "remainingValue": [
                123
            ],
            "resourceType": [
                713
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
                715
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
                714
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
                114
            ],
            "canAccessFullAdminPanel": [
                1
            ],
            "canImpersonate": [
                1
            ],
            "createdAt": [
                241
            ],
            "currentUserWorkspace": [
                721
            ],
            "currentWorkspace": [
                761
            ],
            "deletedAt": [
                241
            ],
            "deletedWorkspaceMembers": [
                254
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
                611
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
                453
            ],
            "previousOnboardingStatus": [
                453
            ],
            "supportUserHash": [
                4
            ],
            "updatedAt": [
                241
            ],
            "userVars": [
                373
            ],
            "userWorkspaces": [
                721
            ],
            "workspaceMember": [
                771
            ],
            "workspaceMembers": [
                771
            ],
            "workspaces": [
                721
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
                372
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
                241
            ],
            "expiresAt": [
                241
            ],
            "id": [
                611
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
                241
            ],
            "region": [
                4
            ],
            "userAgent": [
                4
            ],
            "workspaceId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "UserWorkspace": {
            "createdAt": [
                241
            ],
            "deletedAt": [
                241
            ],
            "id": [
                611
            ],
            "inboxAttentionPreferences": [
                353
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
                452
            ],
            "permissionFlags": [
                476
            ],
            "twoFactorAuthenticationMethodSummary": [
                607
            ],
            "updatedAt": [
                241
            ],
            "user": [
                717
            ],
            "userId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "ValidateApprovedAccessDomainInput": {
            "approvedAccessDomainId": [
                611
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
                611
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
                611
            ],
            "expression": [
                4
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                611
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
                108
            ],
            "workspaceUrls": [
                780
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
                611
            ],
            "calendarEndFieldMetadataId": [
                611
            ],
            "calendarFieldMetadataId": [
                611
            ],
            "calendarLayout": [
                730
            ],
            "createdAt": [
                241
            ],
            "createdByUserWorkspaceId": [
                611
            ],
            "groupLoadLimit": [
                2
            ],
            "icon": [
                4
            ],
            "id": [
                611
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
                611
            ],
            "kanbanColumnWidth": [
                2
            ],
            "key": [
                747
            ],
            "listPinnedFieldMetadataId": [
                611
            ],
            "mainGroupByFieldMetadataId": [
                611
            ],
            "name": [
                4
            ],
            "objectMetadataId": [
                611
            ],
            "openRecordIn": [
                748
            ],
            "position": [
                9
            ],
            "presetFilter": [
                749
            ],
            "shouldDisplayGroupsAsTabs": [
                1
            ],
            "shouldHideEmptyGroups": [
                1
            ],
            "type": [
                752
            ],
            "universalIdentifier": [
                611
            ],
            "updatedAt": [
                241
            ],
            "viewFieldGroups": [
                733
            ],
            "viewFields": [
                732
            ],
            "viewFilterGroups": [
                743
            ],
            "viewFilters": [
                742
            ],
            "viewGroups": [
                746
            ],
            "viewSorts": [
                750
            ],
            "workspaceId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "ViewCalendarLayout": {},
        "ViewConfiguration": {
            "configurationType": [
                755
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
                611
            ],
            "conditionalAvailability": [
                372
            ],
            "createdAt": [
                241
            ],
            "fieldMetadataId": [
                611
            ],
            "id": [
                611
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
                734
            ],
            "relationTargetFieldMetadataId": [
                611
            ],
            "size": [
                9
            ],
            "universalIdentifier": [
                611
            ],
            "updatedAt": [
                241
            ],
            "viewFieldGroupId": [
                611
            ],
            "viewId": [
                611
            ],
            "workspaceId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldGroup": {
            "createdAt": [
                241
            ],
            "id": [
                611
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
                241
            ],
            "viewFields": [
                732
            ],
            "viewId": [
                611
            ],
            "workspaceId": [
                611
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
                736
            ],
            "filters": [
                735
            ],
            "limit": [
                2
            ],
            "sorts": [
                740
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilter": {
            "fieldMetadataId": [
                611
            ],
            "filterGroupId": [
                611
            ],
            "id": [
                611
            ],
            "operand": [
                745
            ],
            "relationTargetFieldMetadataId": [
                611
            ],
            "subFieldName": [
                4
            ],
            "value": [
                372
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterGroup": {
            "id": [
                611
            ],
            "logicalOperator": [
                744
            ],
            "parentFilterGroupId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterGroupInput": {
            "id": [
                611
            ],
            "logicalOperator": [
                744
            ],
            "parentFilterGroupId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeFilterInput": {
            "fieldMetadataId": [
                611
            ],
            "filterGroupId": [
                611
            ],
            "id": [
                611
            ],
            "operand": [
                745
            ],
            "relationTargetFieldMetadataId": [
                611
            ],
            "subFieldName": [
                4
            ],
            "value": [
                372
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
                737
            ],
            "filters": [
                738
            ],
            "limit": [
                2
            ],
            "sorts": [
                741
            ],
            "__typename": [
                4
            ]
        },
        "ViewFieldRelationScopeSort": {
            "direction": [
                751
            ],
            "fieldMetadataId": [
                611
            ],
            "relationTargetFieldMetadataId": [
                611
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
                751
            ],
            "fieldMetadataId": [
                611
            ],
            "relationTargetFieldMetadataId": [
                611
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
                241
            ],
            "fieldMetadataId": [
                611
            ],
            "id": [
                611
            ],
            "operand": [
                745
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "relationTargetFieldMetadataId": [
                611
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                241
            ],
            "value": [
                372
            ],
            "viewFilterGroupId": [
                611
            ],
            "viewId": [
                611
            ],
            "workspaceId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "ViewFilterGroup": {
            "createdAt": [
                241
            ],
            "id": [
                611
            ],
            "logicalOperator": [
                744
            ],
            "parentViewFilterGroupId": [
                611
            ],
            "positionInViewFilterGroup": [
                9
            ],
            "updatedAt": [
                241
            ],
            "viewId": [
                611
            ],
            "workspaceId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "ViewFilterGroupLogicalOperator": {},
        "ViewFilterOperand": {},
        "ViewGroup": {
            "createdAt": [
                241
            ],
            "fieldValue": [
                4
            ],
            "id": [
                611
            ],
            "isVisible": [
                1
            ],
            "position": [
                9
            ],
            "updatedAt": [
                241
            ],
            "viewId": [
                611
            ],
            "workspaceId": [
                611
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
                241
            ],
            "direction": [
                751
            ],
            "fieldMetadataId": [
                611
            ],
            "id": [
                611
            ],
            "relationTargetFieldMetadataId": [
                611
            ],
            "subFieldName": [
                4
            ],
            "updatedAt": [
                241
            ],
            "viewId": [
                611
            ],
            "workspaceId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "ViewSortDirection": {},
        "ViewType": {},
        "Webhook": {
            "applicationId": [
                611
            ],
            "createdAt": [
                241
            ],
            "deletedAt": [
                241
            ],
            "description": [
                4
            ],
            "id": [
                611
            ],
            "operations": [
                4
            ],
            "role": [
                517
            ],
            "secret": [
                4
            ],
            "targetUrl": [
                4
            ],
            "updatedAt": [
                241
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
                117
            ],
            "on_CalendarConfiguration": [
                156
            ],
            "on_CallRecordingSummaryConfiguration": [
                160
            ],
            "on_CallRecordingTranscriptConfiguration": [
                161
            ],
            "on_ChatConfiguration": [
                170
            ],
            "on_ChatThreadsConfiguration": [
                173
            ],
            "on_EmailThreadConfiguration": [
                270
            ],
            "on_EmailsConfiguration": [
                274
            ],
            "on_FieldConfiguration": [
                303
            ],
            "on_FieldRichTextConfiguration": [
                311
            ],
            "on_FieldsConfiguration": [
                312
            ],
            "on_FilesConfiguration": [
                318
            ],
            "on_FormFieldConfiguration": [
                321
            ],
            "on_FrontComponentConfiguration": [
                323
            ],
            "on_IframeConfiguration": [
                343
            ],
            "on_LineChartConfiguration": [
                376
            ],
            "on_MessageCampaignBodyConfiguration": [
                402
            ],
            "on_MessageCampaignDetailsConfiguration": [
                403
            ],
            "on_NotesConfiguration": [
                436
            ],
            "on_PieChartConfiguration": [
                477
            ],
            "on_RecordTableConfiguration": [
                507
            ],
            "on_StandaloneRichTextConfiguration": [
                573
            ],
            "on_TasksConfiguration": [
                586
            ],
            "on_TimelineConfiguration": [
                590
            ],
            "on_ViewConfiguration": [
                731
            ],
            "on_WorkflowConfiguration": [
                758
            ],
            "on_WorkflowRunConfiguration": [
                759
            ],
            "on_WorkflowVersionConfiguration": [
                760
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
                755
            ],
            "__typename": [
                4
            ]
        },
        "WorkflowRunConfiguration": {
            "configurationType": [
                755
            ],
            "__typename": [
                4
            ]
        },
        "WorkflowVersionConfiguration": {
            "configurationType": [
                755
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
                762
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
                372
            ],
            "allowImpersonation": [
                1
            ],
            "allowedEmbeddingOrigins": [
                4
            ],
            "billingCustomer": [
                128
            ],
            "billingEntitlements": [
                130
            ],
            "billingSubscriptions": [
                143
            ],
            "createdAt": [
                241
            ],
            "currentBillingSubscription": [
                143
            ],
            "customDomain": [
                4
            ],
            "databaseSchema": [
                4
            ],
            "defaultRole": [
                517
            ],
            "deletedAt": [
                241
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
                300
            ],
            "hasValidEnterpriseValidityToken": [
                1
            ],
            "hasValidSignedEnterpriseKey": [
                1
            ],
            "id": [
                611
            ],
            "iframeMediaPermissions": [
                344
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
                611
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
                241
            ],
            "viewFields": [
                732
            ],
            "viewFilterGroups": [
                743
            ],
            "viewFilters": [
                742
            ],
            "viewGroups": [
                746
            ],
            "viewSorts": [
                750
            ],
            "views": [
                729
            ],
            "workspaceCustomApplication": [
                58
            ],
            "workspaceCustomApplicationId": [
                4
            ],
            "workspaceDiscoverability": [
                767
            ],
            "workspaceMembersCount": [
                9
            ],
            "workspaceUrls": [
                780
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
                372
            ],
            "outcome": [
                764
            ],
            "personEnrichment": [
                372
            ],
            "personOutcome": [
                778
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
                611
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
                241
            ],
            "id": [
                611
            ],
            "roleId": [
                611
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
                773
            ],
            "id": [
                611
            ],
            "locale": [
                4
            ],
            "name": [
                325
            ],
            "numberFormat": [
                774
            ],
            "openRecordIn": [
                456
            ],
            "roles": [
                517
            ],
            "timeFormat": [
                775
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
                611
            ],
            "userWorkspaceId": [
                611
            ],
            "__typename": [
                4
            ]
        },
        "WorkspaceMemberApplicationVariables": {
            "userWorkspaceId": [
                611
            ],
            "variables": [
                718
            ],
            "workspaceMemberId": [
                611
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
                372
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
                611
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
                611
            ],
            "workspaceUrls": [
                780
            ],
            "__typename": [
                4
            ]
        }
    }
}