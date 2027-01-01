import { AddApplicationWorkflowSideEffectsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-45/2-45-instance-command-fast-1790853315722-add-application-workflow-side-effects';
// Auto-edited by generate:instance-command — do not edit manually

import { AddViewFieldGroupIdIndexOnViewFieldFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-21/1-21-instance-command-fast-1775129420309-add-view-field-group-id-index-on-view-field';
import { MigrateMessagingCalendarToCoreFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-21/1-21-instance-command-fast-1775165049548-migrate-messaging-calendar-to-core';
import { AddEmailThreadWidgetTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-21/1-21-instance-command-fast-1775200000000-add-email-thread-widget-type';
import { AddPermissionFlagRoleIdIndexFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-22/1-22-instance-command-fast-1775749486425-add-permission-flag-role-id-index';
import { AddWorkspaceIdToIndirectEntitiesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-22/1-22-instance-command-fast-1775758621017-add-workspace-id-to-indirect-entities';
import { AddWorkspaceIdIndexesAndFksFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-22/1-22-instance-command-fast-1775761294897-add-workspace-id-indexes-and-fks-to-indirect-entities';
import { DropObjectMetadataDataSourceFkFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-22/1-22-instance-command-fast-1775804361516-drop-object-metadata-data-source-fk';
import { AddCreditBalanceToBillingCustomerFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-22/1-22-instance-command-fast-1776078919203-add-credit-balance-to-billing-customer';
import { BackfillWorkspaceIdOnIndirectEntitiesSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/1-22/1-22-instance-command-slow-1775758621018-backfill-workspace-id-on-indirect-entities';
import { AddConditionalAvailabilityExpressionToPageLayoutWidgetFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-23/1-23-instance-command-fast-1775654781000-add-conditional-availability-expression-to-page-layout-widget';
import { AddTableWidgetViewTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-23/1-23-instance-command-fast-1775752190522-add-table-widget-view-type';
import { AddStandalonePageFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-23/1-23-instance-command-fast-1775752781995-add-standalone-page';
import { AddGlobalObjectContextToCommandMenuItemAvailabilityTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-23/1-23-instance-command-fast-1776090711153-add-global-object-context-to-command-menu-item-availability-type';
import { AddPageLayoutIdToCommandMenuItemFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-23/1-23-instance-command-fast-1776168404836-add-page-layout-id-to-command-menu-item';
import { DropWorkspaceVersionColumnFastInstanceCommand } from 'src/database/commands/upgrade-version-command/1-23/1-23-instance-command-fast-1785000000000-drop-workspace-version-column';
import { AddIsPreInstalledToApplicationRegistrationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-1/2-1-instance-command-fast-1776886452831-add-is-pre-installed-to-application-registration';
import { AddProviderExecutedToAgentMessagePartFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-1/2-1-instance-command-fast-1777012800000-add-provider-executed-to-agent-message-part';
import { BackfillPageLayoutWidgetPositionSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-1/2-1-instance-command-slow-1795000002000-backfill-page-layout-widget-position';
import { DropEmailingDomainDriverColumnFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-11/2-11-instance-command-fast-1780926908000-drop-emailing-domain-driver-column';
import { DropIsCustomFromObjectAndFieldMetadataFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-12/2-12-instance-command-fast-1780579070012-drop-is-custom-from-object-and-field-metadata';
import { ViewOverridableEntityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-12/2-12-instance-command-fast-1781114009075-view-overridable-entity';
import { AddEmailingDomainUnsubscribeHostFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-13/2-13-instance-command-fast-1780088214774-add-emailing-domain-unsubscribe-host';
import { AddArchivedAtToConnectedAccountFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-13/2-13-instance-command-fast-1781171103000-add-archived-at-to-connected-account';
import { CreateMessageSuppressionCoreTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-13/2-13-instance-command-fast-1781250000000-create-message-suppression-core-table';
import { CommandMenuItemOverridableEntityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-13/2-13-instance-command-fast-1781253016028-command-menu-item-overridable-entity';
import { CreateUnsubscribeTopicCoreTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-13/2-13-instance-command-fast-1781260000000-create-unsubscribe-topic-core-table';
import { RenameIsUiReadOnlyToIsUiEditableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-13/2-13-instance-command-fast-1781277453604-rename-is-ui-read-only-to-is-ui-editable';
import { BackfillNonUiCreatableStandardSystemObjectsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-13/2-13-instance-command-slow-1781277480000-backfill-non-ui-creatable-standard-system-objects';
import { SetTableWidgetViewsVisibilityToWorkspaceSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-14/2-14-instance-command-slow-1781515653781-set-table-widget-views-visibility-to-workspace';
import { AddHasPaymentMethodToBillingCustomerFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-15/2-15-instance-command-fast-1781280240009-add-has-payment-method-to-billing-customer';
import { AddIsSystemSideEffectFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-15/2-15-instance-command-fast-1781600000000-add-is-system-side-effect';
import { BackfillConnectionSecuritySlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-15/2-15-instance-command-slow-1781461753981-backfill-connection-security';
import { AddChannelWebhookSubscriptionFieldsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-16/2-16-instance-command-fast-1782152096938-add-channel-webhook-subscription-fields';
import { AddUniversalIdentifierAndApplicationIdToSearchFieldMetadataFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-16/2-16-instance-command-fast-1782200000000-add-universal-identifier-and-application-id-to-search-field-metadata';
import { AddServerTriggerSettingsToLogicFunctionFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-16/2-16-instance-command-fast-1782211913427-add-server-trigger-settings-to-logic-function';
import { AddPrimaryPublicDomainToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-16/2-16-instance-command-fast-1782281874768-add-primary-public-domain-to-application';
import { MakePublicDomainApplicationIdNotNullSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-16/2-16-instance-command-slow-1782281874769-make-public-domain-application-id-not-null';
import { CreateDpaAgreementCoreTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-17/2-17-instance-command-fast-1801000020000-create-dpa-agreement-core-table';
import { CreateApplicationTranslationCoreTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-17/2-17-instance-command-fast-1801000100000-create-application-translation-core-table';
import { AddTsVectorFieldMetadataIdToSearchFieldMetadataFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-18/2-18-instance-command-fast-1810000001000-add-ts-vector-field-metadata-id-to-search-field-metadata';
import { BackfillTsVectorFieldMetadataIdOnSearchFieldMetadataSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-18/2-18-instance-command-slow-1810000003000-backfill-ts-vector-field-metadata-id-on-search-field-metadata';
import { AddMetadataOverridesColumnFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-19/2-19-instance-command-fast-1782986475000-add-metadata-overrides-column';
import { AddLastStreamErrorToAgentChatThreadFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-19/2-19-instance-command-fast-1782996657000-add-last-stream-error-to-agent-chat-thread';
import { AddPendingQuestionMessageIdToAgentChatThreadFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-19/2-19-instance-command-fast-1782999138000-add-pending-question-to-agent-chat-thread';
import { AddLogoFileIdToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-19/2-19-instance-command-fast-1783062755137-add-logo-file-id-to-application';
import { AddTypeAndOptionsToApplicationVariablesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-19/2-19-instance-command-fast-1783065514000-add-type-and-options-to-application-variables';
import { BackfillMetadataOverridesSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-19/2-19-instance-command-slow-1782986476000-backfill-metadata-overrides';
import { AddCacheTokensToAgentChatThreadFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-2/2-2-instance-command-fast-1777455269302-add-cache-tokens-to-agent-chat-thread';
import { AddLogoToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-2/2-2-instance-command-fast-1777539664664-add-logo-to-application';
import { AllowServerScopedFileFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-20/2-20-instance-command-fast-1783499671541-allow-server-scoped-file';
import { AddCalendarEndFieldMetadataIdToViewFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-22/2-22-instance-command-fast-1783956795000-add-calendar-end-field-metadata-id-to-view';
import { AddAutoUpgradeToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-23/2-23-instance-command-fast-1784297307235-add-auto-upgrade-to-application';
import { AddSdkClientCoreChecksumToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-23/2-23-instance-command-fast-1784625638000-add-sdk-client-core-checksum-to-application';
import { AddChannelWebhookSubscriptionExternalIdIndexesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-25/2-25-instance-command-fast-1785173910915-add-channel-webhook-subscription-external-id-indexes';
import { AddConnectedAccountHandleProviderIndexFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-26/2-26-instance-command-fast-1785420705255-add-connected-account-handle-provider-index';
import { AddOpenRecordInToObjectMetadataFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-27/2-27-instance-command-fast-1785504900000-add-open-record-in-to-object-metadata';
import { CreateUserSessionCoreTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-27/2-27-instance-command-fast-1785518325511-create-user-session-core-table';
import { CreateApplicationAuthorizationCoreTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-27/2-27-instance-command-fast-1785681272278-create-application-authorization-core-table';
import { AddOnDisconnectLogicFunctionToConnectionProviderFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-27/2-27-instance-command-fast-1785810340935-add-on-disconnect-logic-function-to-connection-provider';
import { AddCallRecordingWidgetTypesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-29/2-29-instance-command-fast-1786009374684-add-call-recording-widget-types';
import { AddIsSystemSideEffectToViewFieldGroupFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-31/2-31-instance-command-fast-1786437480000-add-is-system-side-effect-to-view-field-group';
import { AddFrontComponentSharedDependenciesToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-31/2-31-instance-command-fast-1786529082690-add-front-component-shared-dependencies-to-application';
import { AddSubFieldNameToViewSortEarlyFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-3/2-3-instance-command-fast-1747234200000-add-sub-field-name-to-view-sort';
import { AddRelationTargetFieldMetadataIdToViewFilterEarlyFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-3/2-3-instance-command-fast-1747234300000-add-relation-target-field-metadata-id-to-view-filter';
import { AddUpgradeMigrationWorkspaceIdIndexFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-3/2-3-instance-command-fast-1777308014234-add-upgrade-migration-workspace-id-index';
import { AddDeletedAtToAgentChatThreadFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-3/2-3-instance-command-fast-1777682000000-add-deleted-at-to-agent-chat-thread';
import { ConnectionProviderSyncableEntityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-3/2-3-instance-command-fast-1777896012579-connection-provider-syncable-entity';
import { RemoveUserDefaultAvatarUrlFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-3/2-3-instance-command-fast-1777915958318-remove-user-default-avatar-url';
import { TransformApplicationVariableToSyncableEntityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-3/2-3-instance-command-fast-1777966965587-transform-application-variable-to-syncable-entity';
import { AddToolAndWorkflowActionTriggerSettingsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-3/2-3-instance-command-fast-1797000001000-add-tool-and-workflow-action-trigger-settings';
import { BackfillApplicationVariableUniversalIdentifierSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-3/2-3-instance-command-slow-1777966965588-backfill-application-variable-universal-identifier';
import { MigrateToolTriggerSettingsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-3/2-3-instance-command-slow-1797000002000-migrate-tool-trigger-settings';
import { AddListViewTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-30/2-30-instance-command-fast-1785929606728-add-list-view-type';
import { AddListWidgetViewTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-30/2-30-instance-command-fast-1786227282471-add-list-widget-view-type';
import { AddRelationTargetFieldMetadataIdToViewFilterEarly2_4FastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-4/2-4-instance-command-fast-1747234400000-add-relation-target-field-metadata-id-to-view-filter';
import { AddMetadataToBillingPriceFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-4/2-4-instance-command-fast-1777100000000-add-metadata-to-billing-price';
import { AddEmailGroupChannelTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-4/2-4-instance-command-fast-1778256809018-add-email-group-channel-type';
import { AddApplicationIdToPublicDomainFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-4/2-4-instance-command-fast-1798000003000-add-application-id-to-public-domain';
import { AddRelationTargetFieldMetadataIdToViewFilterEarly2_5FastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-5/2-5-instance-command-fast-1747234500000-add-relation-target-field-metadata-id-to-view-filter';
import { AddSubFieldNameToViewSortFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-5/2-5-instance-command-fast-1778502963794-add-sub-field-name-to-view-sort';
import { AddIsInternalMessagesImportEnabledFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-5/2-5-instance-command-fast-1778525104406-add-is-internal-messages-import-enabled';
import { CreateSigningKeyTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-5/2-5-instance-command-fast-1778550000000-create-signing-key-table';
import { DropPostgresCredentialsTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-5/2-5-instance-command-fast-1798500000000-drop-postgres-credentials-table';
import { EncryptConnectedAccountTokensSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-5/2-5-instance-command-slow-1798000004000-encrypt-connected-account-tokens';
import { EncryptApplicationVariableSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-5/2-5-instance-command-slow-1798000005000-encrypt-application-variable';
import { EncryptApplicationRegistrationVariableSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-5/2-5-instance-command-slow-1798000006000-encrypt-application-registration-variable';
import { EncryptSigningKeyPrivateKeysSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-5/2-5-instance-command-slow-1798000007000-encrypt-signing-key-private-keys';
import { EncryptSensitiveConfigStorageSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-5/2-5-instance-command-slow-1798000008000-encrypt-sensitive-config-storage';
import { EncryptTotpSecretsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-5/2-5-instance-command-slow-1798000009000-encrypt-totp-secrets';
import { RenamePermissionFlagToRolePermissionFlagFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-6/2-6-instance-command-fast-1778235340020-rename-permission-flag-to-role-permission-flag';
import { PermissionFlagSyncableEntityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-6/2-6-instance-command-fast-1778235340021-permission-flag-syncable-entity';
import { LinkRolePermissionFlagToPermissionFlagFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-6/2-6-instance-command-fast-1778235340022-link-role-permission-flag-to-permission-flag';
import { AddRelationTargetFieldMetadataIdToViewFilterFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-6/2-6-instance-command-fast-1798000005000-add-relation-target-field-metadata-id-to-view-filter';
import { AddChannelSyncStageIndexesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-6/2-6-instance-command-fast-1798000010000-add-channel-sync-stage-indexes';
import { BackfillRolePermissionFlagPermissionFlagIdSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-6/2-6-instance-command-slow-1778235340023-backfill-role-permission-flag-permission-flag-id';
import { FinalizeRolePermissionFlagCutoverFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-7/2-7-instance-command-fast-1779600000000-finalize-role-permission-flag-cutover';
import { EncryptConnectionParametersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-7/2-7-instance-command-slow-1798000010000-encrypt-connection-parameters';
import { AddSubFieldNameToIndexFieldMetadataFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-8/2-8-instance-command-fast-1798200000000-add-sub-field-name-to-index-field-metadata';
import { DropFieldMetadataIsUniqueColumnFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-8/2-8-instance-command-fast-1798300000000-drop-field-metadata-is-unique-column';
import { EmailingDomainTenantStatusAndGlobalUniquenessFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-9/2-9-instance-command-fast-1799000020000-emailing-domain-tenant-status-and-global-uniqueness';
import { AddLogicFunctionExecutionModeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-9/2-9-instance-command-fast-1799000030000-add-logic-function-execution-mode';
import { EncryptNonSecretApplicationVariableSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-9/2-9-instance-command-slow-1798400000000-encrypt-non-secret-application-variable';
import { MigrateAiModelPreferencesSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-9/2-9-instance-command-slow-1799000010000-migrate-ai-model-preferences';
import { AddFolderImportToMessageFolderPendingSyncActionFastInstanceCommand } from './2-15/2-15-instance-command-fast-1781714499016-add-folder-import-to-message-folder-pending-sync-action';
import { AddViewKanbanColumnWidthFastInstanceCommand } from './2-15/2-15-instance-command-fast-1781900000000-add-view-kanban-column-width';
import { AddWorkspaceDiscoverabilityToWorkspaceFastInstanceCommand } from './2-19/2-19-instance-command-fast-1783004140000-add-workspace-discoverability-to-workspace';
import { AddLogoToApplicationRegistrationFastInstanceCommand } from './2-19/2-19-instance-command-fast-1783069672191-add-logo-to-application-registration';
import { AddDisplayFieldsToApplicationRegistrationFastInstanceCommand } from './2-19/2-19-instance-command-fast-1783073776590-add-display-fields-to-application-registration';
import { AddStatusToFileFastInstanceCommand } from './2-19/2-19-instance-command-fast-1783082964705-add-status-to-file';
import { AddPendingMimeCheckToFileFastInstanceCommand } from './2-19/2-19-instance-command-fast-1783094691548-add-pending-mime-check-to-file';
import { BackfillLogoOnApplicationRegistrationSlowInstanceCommand } from './2-19/2-19-instance-command-slow-1783069673191-backfill-logo-on-application-registration';
import { BackfillDisplayFieldsOnApplicationRegistrationSlowInstanceCommand } from './2-19/2-19-instance-command-slow-1783073776591-backfill-display-fields-on-application-registration';
import { BackfillIsFeaturedOnApplicationRegistrationSlowInstanceCommand } from './2-19/2-19-instance-command-slow-1783120000000-backfill-is-featured-on-application-registration';
import { DropMetadataStandardOverridesColumnFastInstanceCommand } from './2-20/2-20-instance-command-fast-1783511477234-drop-metadata-standard-overrides-column';
import { CreateWorkflowVersionCoreTableFastInstanceCommand } from './2-20/2-20-instance-command-fast-1783512000000-create-workflow-version-core-table';
import { RenameIsFeaturedToIsVettedOnApplicationRegistrationFastInstanceCommand } from './2-20/2-20-instance-command-fast-1783527064000-rename-is-featured-to-is-vetted-on-application-registration';
import { AddIsSystemSideEffectToSearchFieldMetadataFastInstanceCommand } from './2-20/2-20-instance-command-fast-1783580127637-add-is-system-side-effect-to-search-field-metadata';
import { CreateWorkflowCoreTableFastInstanceCommand } from './2-20/2-20-instance-command-fast-1783603454479-create-workflow-core-table';
import { AddWorkflowVersionSyncableColumnsFastInstanceCommand } from './2-20/2-20-instance-command-fast-1783603454480-add-workflow-version-syncable-columns';
import { AddGalleryImagesToApplicationRegistrationFastInstanceCommand } from './2-20/2-20-instance-command-fast-1783615890055-add-gallery-images-to-application-registration';
import { BackfillNameFieldIsSystemSideEffectSlowInstanceCommand } from './2-20/2-20-instance-command-slow-1783529458168-backfill-name-field-is-system-side-effect';
import { BackfillGalleryImagesOnApplicationRegistrationSlowInstanceCommand } from './2-20/2-20-instance-command-slow-1783615890056-backfill-gallery-images-on-application-registration';
import { AddLogoFileIdToApplicationRegistrationFastInstanceCommand } from './2-21/2-21-instance-command-fast-1783945979243-add-logo-file-id-to-application-registration';
import { BackfillWorkspaceDatabaseSchemaSlowInstanceCommand } from './2-21/2-21-instance-command-slow-1783934147089-backfill-workspace-database-schema';
import { AddCreatedWorkspaceActivationStatusSlowInstanceCommand } from './2-22/2-22-instance-command-slow-1784106205000-add-created-workspace-activation-status';
import { AddKanbanAndCalendarWidgetViewTypesFastInstanceCommand } from './2-23/2-23-instance-command-fast-1784620626405-add-kanban-and-calendar-widget-view-types';
import { WidenViewCalendarIntegrityConstraintFastInstanceCommand } from './2-23/2-23-instance-command-fast-1784620626406-widen-view-calendar-integrity-constraint';
import { AddApplicationIdToKeyValuePairFastInstanceCommand } from './2-23/2-23-instance-command-fast-1784659343818-add-application-id-to-key-value-pair';
import { AddLogoFileIdToApplicationRegistration2_23FastInstanceCommand } from './2-23/2-23-instance-command-fast-1784823473532-add-logo-file-id-to-application-registration';
import { BackfillCreatedWorkspaceActivationStatusSlowInstanceCommand } from './2-23/2-23-instance-command-slow-1784286705000-backfill-created-workspace-activation-status';
import { UnlistUnclaimedNpmApplicationRegistrationsSlowInstanceCommand } from './2-23/2-23-instance-command-slow-1784322591746-unlist-unclaimed-npm-application-registrations';
import { AddStatusesToBillingSubscriptionIndexSlowInstanceCommand } from './2-23/2-23-instance-command-slow-1784650048045-add-statuses-to-billing-subscription-index';
import { AddOnConnectLogicFunctionToConnectionProviderFastInstanceCommand } from './2-24/2-24-instance-command-fast-1784712843602-add-on-connect-logic-function-to-connection-provider';
import { RepairKeyValuePairApplicationIdFastInstanceCommand } from './2-24/2-24-instance-command-fast-1784897347051-repair-key-value-pair-application-id';
import { AddAgentForeignKeyToRoleTargetFastInstanceCommand } from './2-25/2-25-instance-command-fast-1784820332810-add-agent-foreign-key-to-role-target';
import { AddPageLayoutCascadeDeleteIndexesFastInstanceCommand } from './2-25/2-25-instance-command-fast-1784904030251-add-page-layout-cascade-delete-indexes';
import { AddMessageChannelDisplayNameFastInstanceCommand } from './2-25/2-25-instance-command-fast-1784904030252-add-message-channel-display-name';
import { AddAppTokenSsoExchangeIndexFastInstanceCommand } from './2-25/2-25-instance-command-fast-1785143586000-add-app-token-sso-exchange-index';
import { AddMessageCampaignWidgetTypeFastInstanceCommand } from './2-25/2-25-instance-command-fast-1785229950000-add-message-campaign-widget-type';
import { AddIsHiddenToAgentMessageFastInstanceCommand } from './2-25/2-25-instance-command-fast-1785230296000-add-is-hidden-to-agent-message';
import { CreateBillingCreditGrantTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-31/2-31-instance-command-fast-1786532184000-create-billing-credit-grant-table';
import { BackfillCreditBalanceIntoGrantsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-31/2-31-instance-command-slow-1786532184001-backfill-credit-balance-into-grants';
import { AddPreviousPeriodStartToBillingSubscriptionFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-31/2-31-instance-command-fast-1786532184002-add-previous-period-start-to-billing-subscription';
import { AddIsDeprecatedToApplicationVariablesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-31/2-31-instance-command-fast-1786533439000-add-is-deprecated-to-application-variables';
import { EncryptEmptyApplicationVariablesSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-31/2-31-instance-command-slow-1786533438000-encrypt-empty-application-variables';
import { AddWritabilityToMetadataFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-32/2-32-instance-command-fast-1786713600000-add-writability-to-metadata';
import { AddUninstallLogicFunctionIdToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-32/2-32-instance-command-fast-1786959731000-add-uninstall-logic-function-id-to-application';
import { BackfillUninstallLogicFunctionIdOnApplicationSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-32/2-32-instance-command-slow-1786959731001-backfill-uninstall-logic-function-id-on-application';
import { AddUninstallHookCompletedForRequestedAtToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-instance-command-fast-1787151824000-add-uninstall-hook-completed-for-requested-at-to-application';
import { AddTimelineActivityTypeTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-instance-command-fast-1787352088649-add-timeline-activity-type-table';
import { RefactorTimelineActivityTypeRenderingFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-34/2-34-instance-command-fast-1787471608312-refactor-timeline-activity-type-rendering';
import { AddTimelineActivityRoutingFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-34/2-34-instance-command-fast-1787471608313-add-timeline-activity-routing';
import { AddTimelineActivityTypeReplacementFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-34/2-34-instance-command-fast-1787471608314-add-timeline-activity-type-replacement';
import { TimelineActivityTypeOverridableEntityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-34/2-34-instance-command-fast-1787471608315-timeline-activity-type-overridable-entity';
import { EnforceTimelineActivityTypeEmitUniquenessFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-34/2-34-instance-command-fast-1787471608316-enforce-timeline-activity-type-emit-uniqueness';
import { AddCommandMenuItemTargetObjectMetadataFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-35/2-35-instance-command-fast-1787573269955-add-command-menu-item-target-object-metadata';
import { DropTimelineActivityTypeRendererFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-35/2-35-instance-command-fast-1787648000001-drop-timeline-activity-type-renderer';
import { AddLabelToApplicationVariableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-36/2-36-instance-command-fast-1787761629092-add-label-to-application-variable';
import { AddUsageLimitFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-36/2-36-instance-command-fast-1787821567133-add-usage-limit';
import { MakeUserEmailCaseInsensitiveFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-37/2-37-instance-command-fast-1787836741000-make-user-email-case-insensitive';
import { BackfillMissingPageLayoutWidgetPositionsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-37/2-37-instance-command-slow-1787838153752-backfill-missing-page-layout-widget-positions';
import { AddCommandMenuItemConditionalPinnedExpressionFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-39/2-39-instance-command-fast-1788701640813-add-command-menu-item-conditional-pinned-expression';
import { AddCampaignDeliveryClaimTokenIndexFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-39/2-39-instance-command-fast-1788767400000-add-campaign-delivery-claim-token-index';
import { AddBillingToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-38/2-38-instance-command-fast-1788340843000-add-billing-to-application';
import { AddPricingDescriptionToApplicationRegistrationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-38/2-38-instance-command-fast-1788340844000-add-pricing-description-to-application-registration';
import { AddRecordFormPageLayoutAndFormFieldWidgetFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-38/2-38-instance-command-fast-1787920209300-add-record-form-page-layout-and-form-field-widget';
import { DropBillingCustomerCreditBalanceMicroFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-38/2-38-instance-command-fast-1787906740818-drop-billing-customer-credit-balance-micro';
import { DropHasReachedCurrentPeriodCapFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-38/2-38-instance-command-fast-1787906740819-drop-has-reached-current-period-cap';
import { AddTimelineActivityHappensAtFieldFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-38/2-38-instance-command-fast-1787918663364-add-timeline-activity-happens-at-field';
import { AddPageLayoutIsFirstTabPinnedFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-38/2-38-instance-command-fast-1787929843737-add-page-layout-is-first-tab-pinned';
import { CreateCampaignDeliveryFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-38/2-38-instance-command-fast-1788200700000-create-campaign-delivery';
import { AddStateToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-38/2-38-instance-command-fast-1788260646460-add-state-to-application';
import { RenameEmailingDomainPermanentlySuspendedToSandboxFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-38/2-38-instance-command-fast-1788272351966-rename-emailing-domain-permanently-suspended-to-sandbox';
import { RelaxNavigationPayloadCheckFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-38/2-38-instance-command-fast-1788272351970-relax-navigation-payload-check';
import { EraseObjectNavigationCommandMenuItemPayloadsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-38/2-38-instance-command-slow-1788272351971-erase-object-navigation-command-menu-item-payloads';
import { ReshapeUsageLimitPeriodFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-38/2-38-instance-command-fast-1788367160891-reshape-usage-limit-period';
import { AddLogoToConnectionProviderFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-39/2-39-instance-command-fast-1788542613404-add-logo-to-connection-provider';
import { AddReadabilityToObjectMetadataFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-39/2-39-instance-command-fast-1788548844925-add-readability-to-object-metadata';
import { AddAuthFailedReasonToConnectedAccountFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-40/2-40-instance-command-fast-1788781233982-add-auth-failed-reason-to-connected-account';
import { MakeBillingCreditGrantExpiresAtNullableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-40/2-40-instance-command-fast-1788871259040-make-billing-credit-grant-expires-at-nullable';
import { ConvertLiveCreditGrantsToNoExpirySlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-40/2-40-instance-command-slow-1788877128693-convert-live-credit-grants-to-no-expiry';
import { AddIsAuditLoggedToFieldMetadataFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-40/2-40-instance-command-fast-1788885873410-add-is-audit-logged-to-field-metadata';
import { BackfillIsAuditLoggedOnPositionFieldMetadataSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-40/2-40-instance-command-slow-1788885873411-backfill-is-audit-logged-on-position-field-metadata';
import { AddCoreWorkflowIdToWorkflowVersionFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-40/2-40-instance-command-fast-1788960408161-add-core-workflow-id-to-workflow-version';
import { AddAiModelTiersToWorkspaceFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-40/2-40-instance-command-fast-1789000000000-add-ai-model-tiers-to-workspace';
import { MigrateWorkspaceModelsToTiersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-40/2-40-instance-command-slow-1789000000001-migrate-workspace-models-to-tiers';
import { AddIsSystemToSkillFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-40/2-40-instance-command-fast-1789129759228-add-is-system-to-skill';
import { MigrateCanvasTabsToVerticalListSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-40/2-40-instance-command-slow-1789139070588-migrate-canvas-tabs-to-vertical-list';
import { AddWorkspaceWorkflowIdToWorkflowFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-41/2-41-instance-command-fast-1789350000001-add-workspace-workflow-id-to-workflow';
import { AddCoreVersionPointersFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-41/2-41-instance-command-fast-1789370101008-add-core-version-pointers';
import { AddWorkspaceWorkflowVersionIdToWorkflowVersionFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-42/2-42-instance-command-fast-1789652804000-add-workspace-workflow-version-id-to-workflow-version';
import { AddReadabilityParentFieldsToObjectMetadataFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-41/2-41-instance-command-fast-1789373200000-add-readability-parent-fields-to-object-metadata';
import { AddAppMessageChannelTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-41/2-41-instance-command-fast-1789395506192-add-app-message-channel-type';
import { AddAppMessageChannelUniqueHandleFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-41/2-41-instance-command-fast-1789418882171-add-app-message-channel-unique-handle';
import { AddCampaignTrackingFlagsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-44/2-44-instance-command-fast-1790615265539-add-campaign-tracking-flags';
import { AddWorkflowExecutionCompatibilityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-42/2-42-instance-command-fast-1789719131000-add-workflow-execution-compatibility';
import { CoreWorkflowCommandMenuItemsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-42/2-42-instance-command-fast-1789730706712-core-workflow-command-menu-items';
import { AddWorkflowVisibilityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-42/2-42-instance-command-fast-1789893300000-add-workflow-visibility';
import { AddAiEvaluationModelToWorkspaceFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-42/2-42-instance-command-fast-1789918648347-add-ai-evaluation-model-to-workspace';
import { AddIsRequiredToApplicationVariablesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-42/2-42-instance-command-fast-1789920900000-add-is-required-to-application-variables';
import { AddDeferredWorkspaceMigrationActionTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-42/2-42-instance-command-fast-1790085198967-add-deferred-workspace-migration-action-table';
import { RenameDeferredWorkspaceMigrationActionNameFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-43/2-43-instance-command-fast-1790255000000-rename-deferred-workspace-migration-action-name';
import { AddHealthCheckToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-42/2-42-instance-command-fast-1790088275000-add-health-check-to-application';
import { AddApplicationGrantedCapabilitiesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-42/2-42-instance-command-fast-1790088525621-add-application-granted-capabilities';
import { AddViewGroupLoadLimitFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-42/2-42-instance-command-fast-1790088647379-add-view-group-load-limit';
import { AddSettingsMenuItemFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-42/2-42-instance-command-fast-1790165860000-add-settings-menu-item';
import { BackfillSettingsMenuItemSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-42/2-42-instance-command-slow-1790165870000-backfill-settings-menu-item';
import { AddChatMessageSenderFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-43/2-43-instance-command-fast-1790171503074-add-chat-message-sender';
import { AddWorkspaceAllowedIframeOriginsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-43/2-43-instance-command-fast-1790232481570-add-workspace-allowed-iframe-origins';
import { AddUsageLimitInstanceOverrideFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-43/2-43-instance-command-fast-1790245573467-add-usage-limit-instance-override';
import { EnforceWorkflowVersionCoreParentSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-43/2-43-instance-command-slow-1790323148754-enforce-workflow-version-core-parent';
import { AddCoreForeignKeyIndexesSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-43/2-43-instance-command-slow-1790343790126-add-core-foreign-key-indexes';
import { AddChatThreadsWidgetTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-44/2-44-instance-command-fast-1790621229217-add-chat-threads-widget-type';
import { AddValidationRuleTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-44/2-44-instance-command-fast-1790624264147-add-validation-rule-table';
import { ReapplyUsageLimitPeriodReshapeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-44/2-44-instance-command-fast-1790755883509-reapply-usage-limit-period-reshape';
import { AddChatWidgetTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-44/2-44-instance-command-fast-1790756560653-add-chat-widget-type';
import { DropLegacyCampaignSendingCoreTablesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-45/2-45-instance-command-fast-1790842027068-drop-legacy-campaign-sending-core-tables';
import { AddSharingReachToObjectMetadataFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-45/2-45-instance-command-fast-1790876699146-add-sharing-reach-to-object-metadata';
import { AddIsSystemToAgentAndWorkflowFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791130291063-add-is-system-to-agent-and-workflow';
import { DropCoreAgentHistoryTablesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-47/2-47-instance-command-fast-1791094130961-drop-core-agent-history-tables';
import { RenameUsageLimitMeterToUnitFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791186790123-rename-usage-limit-meter-to-unit';
import { AddUpgradeMigrationWorkspaceIdCreatedAtIndexFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791215192958-add-upgrade-migration-workspace-id-created-at-index';
import { DropAgentEvaluationInputsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791216099453-drop-agent-evaluation-inputs';
import { AddTriggersToAgentFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791219100450-add-triggers-to-agent';
import { AddScopeAndDefaultValueToApplicationVariablesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791274238040-add-scope-and-default-value-to-application-variables';
import { CreatePendingWakeUpTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791299810581-create-pending-wake-up-table';
import { CreateAgentRunSuspensionTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791301683545-create-agent-run-suspension-table';
import { AddUserApplicationVariableValueFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791328043361-add-user-application-variable-value';
import { AddTwoFactorAuthenticationRecoveryCodeIndexFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791375726691-add-two-factor-authentication-recovery-code-index';
import { DropAgentEvaluationInputsDeferredFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-47/2-47-instance-command-fast-1791401524803-drop-agent-evaluation-inputs';
import { AddTwoFactorAuthenticationRecoveryCodeIndexConcurrentlySlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-slow-1791401524804-add-two-factor-authentication-recovery-code-index-concurrently';
import { AddUpgradeMigrationWorkspaceIdCreatedAtIndexConcurrentlySlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-slow-1791401524805-add-upgrade-migration-workspace-id-created-at-index-concurrently';
import { AddPayloadToPendingWakeUpFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791438611736-add-payload-to-pending-wake-up';
import { MoveAgentRunSuspensionsToPendingWakeUpsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-slow-1791438611737-move-agent-run-suspensions-to-pending-wake-ups';
import { RestoreAgentEvaluationInputsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791464994704-restore-agent-evaluation-inputs';
import { AddPurchaseToBillingCreditGrantTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791470452911-add-purchase-to-billing-credit-grant-type';
import { RestoreUsageLimitMeterCompatibilityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-46/2-46-instance-command-fast-1791538680877-restore-usage-limit-meter-compatibility';
import { DropUsageLimitMeterFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-47/2-47-instance-command-fast-1791720497488-drop-usage-limit-meter';
import { SetWorkspaceEventLogRetentionDefaultFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-47/2-47-instance-command-fast-1791790299002-set-workspace-event-log-retention-default';
import { AddWidgetAvailabilityToFrontComponentFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-47/2-47-instance-command-fast-1791898075681-add-widget-availability-to-front-component';
import { AddIdentifyAccountLogicFunctionAndExternalAccountIdFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-48/2-48-instance-command-fast-1791975194413-add-identify-account-logic-function-and-external-account-id';
import { AddApplicationRegistrationVersionsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-48/2-48-instance-command-fast-1792077317736-add-application-registration-versions';
import { BackfillApplicationRegistrationVersionsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-48/2-48-instance-command-slow-1792077361238-backfill-application-registration-versions';
import { AddUserCreditsFallbackToBillingCustomerFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-49/2-49-instance-command-fast-1792154197828-add-user-credits-fallback-to-billing-customer';
import { AddConnectionProviderScopeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-49/2-49-instance-command-fast-1792162723868-add-connection-provider-scope';
import { AddConnectedAccountScopeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-49/2-49-instance-command-fast-1792170228100-add-connected-account-scope';
import { AddExcludePrivateEventsToCalendarChannelFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-49/2-49-instance-command-fast-1792319637000-add-exclude-private-events-to-calendar-channel';
import { AddPeriodMaxSeatsToBillingSubscriptionFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-50/2-50-instance-command-fast-1792410699010-add-period-max-seats-to-billing-subscription';
import { DropBillingMeterTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-50/2-50-instance-command-fast-1792480059403-drop-billing-meter-table';
import { AddContentSha256ToFileFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-51/2-51-instance-command-fast-1792581115000-add-content-sha256-to-file';
import { RepairApplicationRegistrationVersionsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-51/2-51-instance-command-fast-1792655604265-repair-application-registration-versions';
import { RepairBackfillApplicationRegistrationVersionsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-51/2-51-instance-command-slow-1792655604266-repair-backfill-application-registration-versions';
import { AddAgentChatChannelFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-51/2-51-instance-command-fast-1792686569823-add-agent-chat-channel';
import { BackfillRoleAgentChatChannelAccessSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-51/2-51-instance-command-slow-1792686689823-backfill-role-agent-chat-channel-access';
import { AddAgentChatChannelNavigationMenuItemFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-51/2-51-instance-command-fast-1792686749823-add-agent-chat-channel-navigation-menu-item';
import { AddParticipantHandleFieldToMessageChannelFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-52/2-52-instance-command-fast-1792907887530-add-participant-handle-field-to-message-channel';
import { AddCustomConfigToConnectionProviderFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-52/2-52-instance-command-fast-1793032438836-add-custom-config-to-connection-provider';
import { AddObjectMetadataDisabledObjectPermissionActionsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-53/2-53-instance-command-fast-1793111477950-add-object-metadata-disabled-object-permission-actions';
import { AddFieldMetadataDisabledFieldPermissionActionsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-53/2-53-instance-command-fast-1793205123217-add-field-metadata-disabled-field-permission-actions';
import { BackfillApplicationAutoUpgradeSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-53/2-53-instance-command-slow-1793170402367-backfill-application-auto-upgrade';
import { AddMessagingProviderFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-52/2-52-instance-command-fast-1793032438837-add-messaging-provider';
import { AddMcpServerFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-53/2-53-instance-command-fast-1793150000000-add-mcp-server';
import { AgentAndSkillOverridableEntityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-53/2-53-instance-command-fast-1793203146887-agent-and-skill-overridable-entity';
import { DropIsCustomFromAgentSkillViewIndexAndAgentChatChannelFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-54/2-54-instance-command-fast-1793139794914-drop-is-custom-from-agent-skill-view-index-and-agent-chat-channel';
import { UnlistUnreviewedApplicationRegistrationsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-54/2-54-instance-command-slow-1793278636737-unlist-unreviewed-application-registrations';
import { PurgeSoftDeletedAgentsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-54/2-54-instance-command-slow-1793272266091-purge-soft-deleted-agents';
import { AddGeolocationToUserSessionFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-54/2-54-instance-command-fast-1793274494191-add-geolocation-to-user-session';
import { AddWorkspaceChatAssistantModesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-54/2-54-instance-command-fast-1793280483473-add-workspace-chat-assistant-modes';
import { AddRelatedRecordPathTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-54/2-54-instance-command-fast-1793291361887-add-related-record-path-table';
import { AddAccessTokenExpiresAtToConnectedAccountFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-54/2-54-instance-command-fast-1793357800472-add-access-token-expires-at-to-connected-account';
import { AddWebhookIdToRoleTargetFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-55/2-55-instance-command-fast-1793369399690-add-webhook-id-to-role-target';
import { AddWorkspaceIframeMediaPermissionsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-55/2-55-instance-command-fast-1793371022948-add-workspace-iframe-media-permissions';
import { RenameWorkspaceAllowedIframeOriginsToAllowedEmbeddingOriginsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-55/2-55-instance-command-fast-1793371022971-rename-workspace-allowed-iframe-origins-to-allowed-embedding-origins';
import { AddRelatedRecordPathIsInherentFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-55/2-55-instance-command-fast-1793375358574-add-related-record-path-is-inherent';
import { AddRelationFieldMetadataIdToRowLevelPermissionPredicateFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-55/2-55-instance-command-fast-1793381326752-add-relation-field-metadata-id-to-row-level-permission-predicate';
import { IndexTemporaryFileExpirationSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-55/2-55-instance-command-slow-1793462047826-index-temporary-file-expiration';
import { EnableUserHealthCheckFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-55/2-55-instance-command-fast-1793473469981-enable-user-health-check';
import { AddSettingsMenuItemSlugFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-55/2-55-instance-command-fast-1793618487873-add-settings-menu-item-slug';
import { AddApplicationGrantedIframeMediaPermissionsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-56/2-56-instance-command-fast-1793700975254-add-application-granted-iframe-media-permissions';
import { AddRlsGrantOperationsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-56/2-56-instance-command-fast-1793726601132-add-rls-grant-operations';
import { AddToolsToMcpServerFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-56/2-56-instance-command-fast-1793760000000-add-tools-to-mcp-server';
import { CreateBillingArrangementTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-56/2-56-instance-command-fast-1793777543826-create-billing-arrangement-table';
import { AddNativePageNavigationMenuItemFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-56/2-56-instance-command-fast-1793783100801-add-native-page-navigation-menu-item';
import { AddCommandMenuItemAvailabilityCoreObjectNameFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-56/2-56-instance-command-fast-1793783100803-add-command-menu-item-availability-core-object-name';
import { AddApplicationRoleTargetFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-56/2-56-instance-command-fast-1793816136545-add-application-role-target';
import { AddWorkspaceAssistantProfileSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-56/2-56-instance-command-slow-1793810534548-add-workspace-assistant-profile';
import { AddFieldMetadataOptionTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-56/2-56-instance-command-fast-1793814954654-add-field-metadata-option-table';
import { MakeFieldMetadataOptionValueUniqueDeferredFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-57/2-57-instance-command-fast-1793898855453-make-field-metadata-option-value-unique-deferred';
import { AddAiDataPolicyToWorkspaceSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-57/2-57-instance-command-slow-1793907961109-add-ai-data-policy-to-workspace';
import { AddCanCreatePermissionsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-57/2-57-instance-command-fast-1793995650464-add-can-create-permissions';
import { AddRlsRuleFieldPermissionsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-57/2-57-instance-command-fast-1794155686000-add-rls-rule-field-permissions';
import { AddMessagingProviderConversationStyleFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-58/2-58-instance-command-fast-1794225486244-add-messaging-provider-conversation-style';
import { AddViewShouldDisplayGroupsAsTabsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-58/2-58-instance-command-fast-1794238559013-add-view-should-display-groups-as-tabs';
import { AddJobConfigToWorkflowAndLogicFunctionFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-58/2-58-instance-command-fast-1794319991745-add-job-config-to-workflow-and-logic-function';
import { AddRemoteOriginToFileFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-58/2-58-instance-command-fast-1794243399000-add-remote-origin-to-file';
import { AddAvatarToAgentFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-58/2-58-instance-command-fast-1794298452467-add-avatar-to-agent';
import { AddWorkflowAndAgentNavigationMenuItemsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-58/2-58-instance-command-fast-1794298453467-add-workflow-and-agent-navigation-menu-items';
import { AddRowLevelPermissionRuleTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-58/2-58-instance-command-fast-1794327249159-add-row-level-permission-rule-table';
import { AddRowLevelPermissionRuleLinksFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-58/2-58-instance-command-fast-1794337540366-add-row-level-permission-rule-links';
import { AddOauthDiscoveryToConnectionProviderFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-59/2-59-instance-command-fast-1794507959766-add-oauth-discovery-to-connection-provider';
import { RenameDeferredWorkspaceMigrationActionToDeferredWorkspaceOperationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-59/2-59-instance-command-fast-1794508996000-rename-deferred-workspace-migration-action-to-deferred-workspace-operation';
import { AddMarkThreadAsReadToMessagingProviderFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-59/2-59-instance-command-fast-1794570405290-add-mark-thread-as-read-to-messaging-provider';
import { AddViewFieldIsCanonicalFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-59/2-59-instance-command-fast-1794578763738-add-view-field-is-canonical';
import { AddIsInternalImportEnabledToWorkspaceSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-59/2-59-instance-command-slow-1794588217126-add-is-internal-import-enabled-to-workspace';
import { BackfillFieldMetadataOptionRowsFromStoredOptionsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-59/2-59-instance-command-fast-1794590652080-backfill-field-metadata-option-rows-from-stored-options';
import { AddViewFieldRelationTargetFieldMetadataIdFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-59/2-59-instance-command-fast-1794606690417-add-view-field-relation-target-field-metadata-id';
import { RenameNavigationMenuItemFolderIdToParentIdFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-60/2-60-instance-command-fast-1794839679151-rename-navigation-menu-item-folder-id-to-parent-id';
import { AddTabAndSectionNavigationMenuItemsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-60/2-60-instance-command-fast-1794921429000-add-tab-and-section-navigation-menu-items';
import { AddIsSystemSideEffectToRoleAndRoleTargetFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-60/2-60-instance-command-fast-1794922746000-add-is-system-side-effect-to-role-and-role-target';
import { AllowSystemSideEffectRoleTargetsPerUserWorkspaceSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-60/2-60-instance-command-slow-1794922746001-allow-system-side-effect-role-targets-per-user-workspace';
import { AddWorkflowVersionCoreWorkflowForeignKeySlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-60/2-60-instance-command-slow-1794926980299-add-workflow-version-core-workflow-foreign-key';
import { DropJobConfigFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-61/2-61-instance-command-fast-1794932308059-drop-job-config';
import { AddAgentPrivacyFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-61/2-61-instance-command-fast-1795109265317-add-agent-privacy';
import { AddRequestedRoleIdToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-60/2-60-instance-command-fast-1794992742917-add-requested-role-id-to-application';
import { BackfillApplicationRequestedRoleIdSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-60/2-60-instance-command-slow-1794992743917-backfill-application-requested-role-id';
import { AddViewSortRelationTargetFieldMetadataIdFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-61/2-61-instance-command-fast-1795006012069-add-view-sort-relation-target-field-metadata-id';
import { AddNavigationMenuItemBuiltInSectionKeyFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-61/2-61-instance-command-fast-1795087899814-add-navigation-menu-item-built-in-section-key';
import { CreateWebPushSubscriptionCoreTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-61/2-61-instance-command-fast-1795163526357-create-web-push-subscription-core-table';
import { AddUserWorkspaceInboxNotificationSettingsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-61/2-61-instance-command-fast-1795163561823-add-user-workspace-inbox-notification-settings';
import { AddNavigationMenuItemOverridableEntityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-61/2-61-instance-command-fast-1795167647639-add-navigation-menu-item-overridable-entity';
import { DropConnectedAccountVisibilityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-61/2-61-instance-command-fast-1795178831970-drop-connected-account-visibility';
import { AddAcceptedBillingPricesToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-61/2-61-instance-command-fast-1795183195168-add-accepted-billing-prices-to-application';
import { AddWorkspaceMemberRelationToRowLevelPermissionPredicateFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-61/2-61-instance-command-fast-1795297090000-add-workspace-member-relation-to-row-level-permission-predicate';
import { AddWorkflowIsPrivateFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-62/2-62-instance-command-fast-1795368198117-add-workflow-is-private';
import { AddViewFieldRelationScopeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-instance-command-fast-1795429428999-add-view-field-relation-scope';
import { AddViewFieldLabelFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-instance-command-fast-1795429429999-add-view-field-label';
import { AddConditionalAvailabilityToPageLayoutWidgetFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-instance-command-fast-1795439034166-add-conditional-availability-to-page-layout-widget';
import { RelatedRecordPathOverridableEntityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-instance-command-fast-1795470470000-related-record-path-overridable-entity';
import { AddViewIsPrivateFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-instance-command-fast-1795477704494-add-view-is-private';
import { BackfillViewIsPrivateOverridesSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-instance-command-slow-1795477704495-backfill-view-is-private-overrides';
import { RelaxWorkflowVisibilityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-instance-command-fast-1795478750333-relax-workflow-visibility';
import { AddLogicFunctionJobFailureHandlerNameAndRetryLimitFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-instance-command-fast-1795507394217-add-logic-function-job-failure-handler-name-and-retry-limit';
import { AddFieldMetadataOptionDescriptionFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-instance-command-fast-1795521314196-add-field-metadata-option-description';
import { DropWorkflowVisibilityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-64/2-64-instance-command-fast-1795439685598-drop-workflow-visibility';
import { AddPresetFilterToViewFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-instance-command-fast-1795514647600-add-preset-filter-to-view';
import { AddWorkspaceMemberRelationFilterToRowLevelPermissionPredicateFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-instance-command-fast-1795523223000-add-workspace-member-relation-filter-to-row-level-permission-predicate';
import { AddSourceFieldToFieldPermissionFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-instance-command-fast-1795523227174-add-source-field-to-field-permission';
import { AddInboxViewTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-instance-command-fast-1795526052553-add-inbox-view-type';
import { AddUserWorkspaceDefaultAvatarFileIdSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-64/2-64-instance-command-slow-1795536145181-add-user-workspace-default-avatar-file-id';
import { DropLegacyWorkflowVersionIdColumnsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-64/2-64-instance-command-fast-1795538016002-drop-legacy-workflow-version-id-columns';
import { AddStripeCustomerEmailToBillingCustomerFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-64/2-64-instance-command-fast-1795601185766-add-stripe-customer-email-to-billing-customer';
import { RelaxViewVisibilityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-64/2-64-instance-command-fast-1795618787744-relax-view-visibility';
import { RenameAgentChatChannelTablesToInboxChannelFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-64/2-64-instance-command-fast-1795688525750-rename-agent-chat-channel-tables-to-inbox-channel';
import { AddFieldMetadataFormulaColumnFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-65/2-65-instance-command-fast-1795701090644-add-field-metadata-formula-column';
import { MoveFieldMetadataFormulaOutOfSettingsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-65/2-65-instance-command-slow-1795701107918-move-field-metadata-formula-out-of-settings';
import { DropViewVisibilityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-65/2-65-instance-command-fast-1795709923763-drop-view-visibility';
import { AddListPinnedFieldMetadataIdToViewFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-65/2-65-instance-command-fast-1795713501522-add-list-pinned-field-metadata-id-to-view';
import { RelaxViewDeletedAtSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-65/2-65-instance-command-slow-1795715543417-relax-view-deleted-at';
import { AddValidationRuleTreeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-65/2-65-instance-command-fast-1795719490855-add-validation-rule-tree';
import { PurgeExpiredRefreshTokensSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-65/2-65-instance-command-slow-1795731384123-purge-expired-refresh-tokens';
import { AddNavigationMenuItemVisibleItemLimitFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-65/2-65-instance-command-fast-1795772817031-add-navigation-menu-item-visible-item-limit';
import { BackfillRecentChatsSectionVisibleItemLimitSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-65/2-65-instance-command-slow-1795772818031-backfill-recent-chats-section-visible-item-limit';
import { AddEventMetadataFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-instance-command-fast-1795792442166-add-event-metadata';
import { AddStartConversationLogicFunctionToMessagingProviderFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-instance-command-fast-1795809856924-add-start-conversation-logic-function-to-messaging-provider';
import { DropValidationRuleExpressionAndBindingsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-instance-command-fast-1795859275327-drop-validation-rule-expression-and-bindings';
import { AddCheckConnectionLogicFunctionToConnectionProviderFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-instance-command-fast-1795859320621-add-check-connection-logic-function-to-connection-provider';
import { AddIsBetweenFilterOperandFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-instance-command-fast-1796036542205-add-is-between-filter-operand';
import { DropViewDeletedAtFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-instance-command-fast-1796044455693-drop-view-deleted-at';
import { DropAgentChatChannelViewsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-instance-command-fast-1796044785368-drop-agent-chat-channel-views';
import { AddApplicationAllowedOutboundHostsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-instance-command-fast-1796050306510-add-application-allowed-outbound-hosts';
import { AddSplitViewObjectOpenRecordInFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-instance-command-fast-1796051028339-add-split-view-object-open-record-in';
import { SetLogicFunctionRuntimeDefaultToNodejs26FastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-instance-command-fast-1796055516864-set-logic-function-runtime-default-to-nodejs26';
import { AddAppEventTriggerSettingsToLogicFunctionFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-instance-command-fast-1796070784495-add-app-event-trigger-settings-to-logic-function';
import { AddCommandMenuItemAvailabilityNativePageKeyFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-fast-1796128625635-add-command-menu-item-availability-native-page-key';
import { BackfillCommandMenuItemAvailabilityNativePageKeySlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-slow-1796128626635-backfill-command-menu-item-availability-native-page-key';
import { ConvertRecordAccessGroupPlanRowsToStepsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-slow-1796145143000-convert-record-access-group-plan-rows-to-steps';
import { AddAccentColorAndUiScaleToWorkspaceSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-slow-1796215130356-add-accent-color-and-ui-scale-to-workspace';
import { RelaxLogicFunctionRuntimeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-fast-1796215820355-relax-logic-function-runtime';
import { AddPageLayoutFilterFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-fast-1796236839707-add-page-layout-filter';
import { AddIsCollapsedByDefaultToViewFieldGroupFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-fast-1796241784506-add-is-collapsed-by-default-to-view-field-group';
import { AddConditionalAvailabilityToPageLayoutTabFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-fast-1796244922739-add-conditional-availability-to-page-layout-tab';
import { AddPageLayoutFilterBindingFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-fast-1796296689874-add-page-layout-filter-binding';
import { DropInboxViewTypeSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-slow-1796305559042-drop-inbox-view-type';
import { LowercaseWorkspaceCustomDomainSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-slow-1796317041355-lowercase-workspace-custom-domain';
import { AddConditionalAvailabilityToNavigationMenuItemFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-69/2-69-instance-command-fast-1796568288781-add-conditional-availability-to-navigation-menu-item';
import { BackfillDirectMessagesSectionVisibleItemLimitSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-69/2-69-instance-command-slow-1796591594987-backfill-direct-messages-section-visible-item-limit';
import { AddPermissionsApprovalLogicFunctionIdToApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-70/2-70-instance-command-fast-1796645936619-add-permissions-approval-logic-function-id-to-application';
import { CreateMetadataShareCoreTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-70/2-70-instance-command-fast-1796647921000-create-metadata-share-core-table';
import { EmptyFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-71/2-71-instance-command-fast-1796664962056-empty';
import { AddConditionalAvailabilityToViewFieldFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-71/2-71-instance-command-fast-1796669781821-add-conditional-availability-to-view-field';
import { MoveViewIsPrivateOverridesToColumnSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-slow-1796688631978-move-view-is-private-overrides-to-column';
import { AddUserWorkspaceInboxAttentionPreferencesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-fast-1796724692097-add-user-workspace-inbox-attention-preferences';
import { AddRoleToMetadataShareFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-fast-1796742656464-add-role-to-metadata-share';
import { AddFaceToAgentFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-fast-1796758829053-add-face-to-agent';
import { ReplaceSleepyAssistantAvatarFaceSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-slow-1796758830053-replace-sleepy-assistant-avatar-face';
import { SetMarcelAsDefaultAssistantProfileSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-slow-1796758831053-set-marcel-as-default-assistant-profile';
import { BackfillInboxPushPreferencesFromNotificationLevelSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-slow-1796820217945-backfill-inbox-push-preferences-from-notification-level';
import { AddPageLayoutIsFullWidthFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-fast-1796827704000-add-page-layout-is-full-width';
import { AddConditionalRulesToCommandMenuItemFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-fast-1796904882949-add-conditional-rules-to-command-menu-item';
import { AddSelectPageLayoutFilterTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-fast-1796921582783-add-select-page-layout-filter-type';
import { AddPreCreatedWorkspaceActivationStatusSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-slow-1796986891836-add-pre-created-workspace-activation-status';
import { AddPageLayoutWidthFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-fast-1796996058978-add-page-layout-width';
import { BackfillPageLayoutWidthSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-slow-1796996059978-backfill-page-layout-width';
import { AddNoneChannelVisibilityFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-fast-1797008996038-add-none-channel-visibility';
import { AddRelationPageLayoutFilterTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-instance-command-fast-1797249569499-add-relation-page-layout-filter-type';
import { AddPageLayoutFilterTargetObjectConstraintsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-instance-command-fast-1797249570499-add-page-layout-filter-target-object-constraints';
import { AddBillingSubscriptionItemStripeProductIdIndexFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-instance-command-fast-1797336613830-add-billing-subscription-item-stripe-product-id-index';
import { AddNumberPageLayoutFilterTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-instance-command-fast-1797343894148-add-number-page-layout-filter-type';
import { AddTextPageLayoutFilterTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-instance-command-fast-1797354464685-add-text-page-layout-filter-type';
import { AddBooleanPageLayoutFilterTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-instance-command-fast-1797356699456-add-boolean-page-layout-filter-type';
import { AddApplicationBillingColumnsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-instance-command-fast-1797859652981-add-application-billing-columns';
import { BackfillApplicationRegistrationBillingPricesSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-instance-command-slow-1797860480661-backfill-application-registration-billing-prices';
import { AddIntegrityToApplicationRegistrationVersionFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-instance-command-fast-1797932970008-add-integrity-to-application-registration-version';
import { AddOverridesToViewChildrenFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-instance-command-fast-1798013416335-add-overrides-to-view-children';
import { AddWorkflowIdToRoleTargetFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-fast-1798051963135-add-workflow-id-to-role-target';
import { AddRunAsToWorkflowFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-fast-1798051963136-add-run-as-to-workflow';
import { AddLogicFunctionRequiredPermissionFlagsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-fast-1798099849356-add-logic-function-required-permission-flags';
import { AddRoleApplicationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-fast-1798099729356-add-role-application';
import { BackfillRoleCanAccessAllApplicationsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-slow-1798099789356-backfill-role-can-access-all-applications';
import { RenameRoleCanAccessAllInboxChannelsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-fast-1798119740117-rename-role-can-access-all-inbox-channels';
import { AddPermissionFlagPresentationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-fast-1798190160643-add-permission-flag-presentation';
import { AddTriggerTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-fast-1798380788565-add-trigger-table';
import { BackfillLogicFunctionAndAgentTriggersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-slow-1798383016947-backfill-logic-function-and-agent-triggers';
import { BackfillWorkflowTriggersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-slow-1798393261550-backfill-workflow-triggers';
import { AddRouteTriggerTypeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-fast-1798402285339-add-route-trigger-type';
import { BackfillRouteTriggersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-slow-1798402536418-backfill-route-triggers';
import { AddScopeToRolePermissionFlagFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-fast-1798468327959-add-scope-to-role-permission-flag';
import { AddConversationTargetToTriggerFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-fast-1798468984300-add-conversation-target-to-trigger';
import { ReconcileLogicFunctionAndAgentTriggersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-instance-command-slow-1798388197578-reconcile-logic-function-and-agent-triggers';
import { AddOauthClientInstallRequestFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-instance-command-fast-1798531394987-add-oauth-client-install-request';
import { AddIsOauthClientInstallRestrictedToWorkspaceSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-instance-command-slow-1798531442537-add-is-oauth-client-install-restricted-to-workspace';
import { ReconcileWorkflowTriggersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-instance-command-slow-1798546411695-reconcile-workflow-triggers';
import { AddSuspendedAtToUserWorkspaceSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-instance-command-slow-1798567499152-add-suspended-at-to-user-workspace';
import { AddAgentIdToRolePermissionFlagFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-instance-command-fast-1798657080475-add-agent-id-to-role-permission-flag';
import { AddViewIdToRolePermissionFlagFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-instance-command-fast-1798657456522-add-view-id-to-role-permission-flag';
import { AddHumanReviewToAgentFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-instance-command-fast-1798662951991-add-human-review-to-agent';
import { AddPageLayoutIdToRolePermissionFlagFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-instance-command-fast-1798726500000-add-page-layout-id-to-role-permission-flag';
import { AddPrivacyToPageLayoutFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-instance-command-fast-1798723800000-add-privacy-to-page-layout';
import { DropMetadataShareCoreTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-79/2-79-instance-command-fast-1798648207519-drop-metadata-share-core-table';

export const INSTANCE_COMMANDS = [
  AddViewFieldGroupIdIndexOnViewFieldFastInstanceCommand,
  MigrateMessagingCalendarToCoreFastInstanceCommand,
  AddEmailThreadWidgetTypeFastInstanceCommand,
  AddTableWidgetViewTypeFastInstanceCommand,
  AddStandalonePageFastInstanceCommand,
  AddPermissionFlagRoleIdIndexFastInstanceCommand,
  AddWorkspaceIdToIndirectEntitiesFastInstanceCommand,
  BackfillWorkspaceIdOnIndirectEntitiesSlowInstanceCommand,
  AddWorkspaceIdIndexesAndFksFastInstanceCommand,
  DropObjectMetadataDataSourceFkFastInstanceCommand,
  AddCreditBalanceToBillingCustomerFastInstanceCommand,
  DropWorkspaceVersionColumnFastInstanceCommand,
  AddGlobalObjectContextToCommandMenuItemAvailabilityTypeFastInstanceCommand,
  AddPageLayoutIdToCommandMenuItemFastInstanceCommand,
  AddConditionalAvailabilityExpressionToPageLayoutWidgetFastInstanceCommand,
  AddSubFieldNameToViewSortEarlyFastInstanceCommand,
  AddRelationTargetFieldMetadataIdToViewFilterEarlyFastInstanceCommand,
  AddRelationTargetFieldMetadataIdToViewFilterEarly2_4FastInstanceCommand,
  AddRelationTargetFieldMetadataIdToViewFilterEarly2_5FastInstanceCommand,
  AddUpgradeMigrationWorkspaceIdIndexFastInstanceCommand,
  AddIsPreInstalledToApplicationRegistrationFastInstanceCommand,
  AddProviderExecutedToAgentMessagePartFastInstanceCommand,
  BackfillPageLayoutWidgetPositionSlowInstanceCommand,
  AddMetadataToBillingPriceFastInstanceCommand,
  AddCacheTokensToAgentChatThreadFastInstanceCommand,
  AddLogoToApplicationFastInstanceCommand,
  AddDeletedAtToAgentChatThreadFastInstanceCommand,
  AddToolAndWorkflowActionTriggerSettingsFastInstanceCommand,
  MigrateToolTriggerSettingsSlowInstanceCommand,
  ConnectionProviderSyncableEntityFastInstanceCommand,
  RemoveUserDefaultAvatarUrlFastInstanceCommand,
  TransformApplicationVariableToSyncableEntityFastInstanceCommand,
  BackfillApplicationVariableUniversalIdentifierSlowInstanceCommand,
  RenamePermissionFlagToRolePermissionFlagFastInstanceCommand,
  PermissionFlagSyncableEntityFastInstanceCommand,
  LinkRolePermissionFlagToPermissionFlagFastInstanceCommand,
  BackfillRolePermissionFlagPermissionFlagIdSlowInstanceCommand,
  AddEmailGroupChannelTypeFastInstanceCommand,
  AddApplicationIdToPublicDomainFastInstanceCommand,
  AddIsInternalMessagesImportEnabledFastInstanceCommand,
  CreateSigningKeyTableFastInstanceCommand,
  EncryptConnectedAccountTokensSlowInstanceCommand,
  AddRelationTargetFieldMetadataIdToViewFilterFastInstanceCommand,
  EmailingDomainTenantStatusAndGlobalUniquenessFastInstanceCommand,
  EncryptApplicationVariableSlowInstanceCommand,
  EncryptApplicationRegistrationVariableSlowInstanceCommand,
  EncryptSigningKeyPrivateKeysSlowInstanceCommand,
  EncryptSensitiveConfigStorageSlowInstanceCommand,
  EncryptTotpSecretsSlowInstanceCommand,
  EncryptConnectionParametersSlowInstanceCommand,
  AddSubFieldNameToViewSortFastInstanceCommand,
  DropPostgresCredentialsTableFastInstanceCommand,
  AddChannelSyncStageIndexesFastInstanceCommand,
  FinalizeRolePermissionFlagCutoverFastInstanceCommand,
  AddSubFieldNameToIndexFieldMetadataFastInstanceCommand,
  DropFieldMetadataIsUniqueColumnFastInstanceCommand,
  AddLogicFunctionExecutionModeFastInstanceCommand,
  MigrateAiModelPreferencesSlowInstanceCommand,
  EncryptNonSecretApplicationVariableSlowInstanceCommand,
  DropIsCustomFromObjectAndFieldMetadataFastInstanceCommand,
  DropEmailingDomainDriverColumnFastInstanceCommand,
  AddHasPaymentMethodToBillingCustomerFastInstanceCommand,
  AddEmailingDomainUnsubscribeHostFastInstanceCommand,
  ViewOverridableEntityFastInstanceCommand,
  CreateMessageSuppressionCoreTableFastInstanceCommand,
  CreateUnsubscribeTopicCoreTableFastInstanceCommand,
  AddArchivedAtToConnectedAccountFastInstanceCommand,
  RenameIsUiReadOnlyToIsUiEditableFastInstanceCommand,
  BackfillNonUiCreatableStandardSystemObjectsSlowInstanceCommand,
  CommandMenuItemOverridableEntityFastInstanceCommand,
  SetTableWidgetViewsVisibilityToWorkspaceSlowInstanceCommand,
  AddIsSystemSideEffectFastInstanceCommand,
  BackfillConnectionSecuritySlowInstanceCommand,
  AddFolderImportToMessageFolderPendingSyncActionFastInstanceCommand,
  AddViewKanbanColumnWidthFastInstanceCommand,
  AddChannelWebhookSubscriptionFieldsFastInstanceCommand,
  AddServerTriggerSettingsToLogicFunctionFastInstanceCommand,
  AddUniversalIdentifierAndApplicationIdToSearchFieldMetadataFastInstanceCommand,
  AddPrimaryPublicDomainToApplicationFastInstanceCommand,
  MakePublicDomainApplicationIdNotNullSlowInstanceCommand,
  CreateDpaAgreementCoreTableFastInstanceCommand,
  CreateApplicationTranslationCoreTableFastInstanceCommand,
  AddTsVectorFieldMetadataIdToSearchFieldMetadataFastInstanceCommand,
  BackfillTsVectorFieldMetadataIdOnSearchFieldMetadataSlowInstanceCommand,
  AddPendingQuestionMessageIdToAgentChatThreadFastInstanceCommand,
  AddWorkspaceDiscoverabilityToWorkspaceFastInstanceCommand,
  AddMetadataOverridesColumnFastInstanceCommand,
  BackfillMetadataOverridesSlowInstanceCommand,
  AddLastStreamErrorToAgentChatThreadFastInstanceCommand,
  AddLogoFileIdToApplicationFastInstanceCommand,
  DropMetadataStandardOverridesColumnFastInstanceCommand,
  AddTypeAndOptionsToApplicationVariablesFastInstanceCommand,
  AddLogoToApplicationRegistrationFastInstanceCommand,
  BackfillLogoOnApplicationRegistrationSlowInstanceCommand,
  AddDisplayFieldsToApplicationRegistrationFastInstanceCommand,
  BackfillDisplayFieldsOnApplicationRegistrationSlowInstanceCommand,
  AddStatusToFileFastInstanceCommand,
  AddPendingMimeCheckToFileFastInstanceCommand,
  BackfillIsFeaturedOnApplicationRegistrationSlowInstanceCommand,
  AllowServerScopedFileFastInstanceCommand,
  CreateWorkflowVersionCoreTableFastInstanceCommand,
  BackfillNameFieldIsSystemSideEffectSlowInstanceCommand,
  RenameIsFeaturedToIsVettedOnApplicationRegistrationFastInstanceCommand,
  AddIsSystemSideEffectToSearchFieldMetadataFastInstanceCommand,
  CreateWorkflowCoreTableFastInstanceCommand,
  AddGalleryImagesToApplicationRegistrationFastInstanceCommand,
  BackfillGalleryImagesOnApplicationRegistrationSlowInstanceCommand,
  AddWorkflowVersionSyncableColumnsFastInstanceCommand,
  BackfillWorkspaceDatabaseSchemaSlowInstanceCommand,
  AddLogoFileIdToApplicationRegistrationFastInstanceCommand,
  AddCalendarEndFieldMetadataIdToViewFastInstanceCommand,
  AddCreatedWorkspaceActivationStatusSlowInstanceCommand,
  UnlistUnclaimedNpmApplicationRegistrationsSlowInstanceCommand,
  BackfillCreatedWorkspaceActivationStatusSlowInstanceCommand,
  AddKanbanAndCalendarWidgetViewTypesFastInstanceCommand,
  WidenViewCalendarIntegrityConstraintFastInstanceCommand,
  AddAutoUpgradeToApplicationFastInstanceCommand,
  AddApplicationIdToKeyValuePairFastInstanceCommand,
  AddSdkClientCoreChecksumToApplicationFastInstanceCommand,
  AddLogoFileIdToApplicationRegistration2_23FastInstanceCommand,
  AddMessageChannelDisplayNameFastInstanceCommand,
  AddMessageCampaignWidgetTypeFastInstanceCommand,
  AddStatusesToBillingSubscriptionIndexSlowInstanceCommand,
  AddOnConnectLogicFunctionToConnectionProviderFastInstanceCommand,
  RepairKeyValuePairApplicationIdFastInstanceCommand,
  AddAgentForeignKeyToRoleTargetFastInstanceCommand,
  AddAppTokenSsoExchangeIndexFastInstanceCommand,
  AddPageLayoutCascadeDeleteIndexesFastInstanceCommand,
  AddChannelWebhookSubscriptionExternalIdIndexesFastInstanceCommand,
  AddIsHiddenToAgentMessageFastInstanceCommand,
  AddOnDisconnectLogicFunctionToConnectionProviderFastInstanceCommand,
  AddConnectedAccountHandleProviderIndexFastInstanceCommand,
  AddOpenRecordInToObjectMetadataFastInstanceCommand,
  CreateUserSessionCoreTableFastInstanceCommand,
  CreateApplicationAuthorizationCoreTableFastInstanceCommand,
  AddListViewTypeFastInstanceCommand,
  AddCallRecordingWidgetTypesFastInstanceCommand,
  AddListWidgetViewTypeFastInstanceCommand,
  AddIsSystemSideEffectToViewFieldGroupFastInstanceCommand,
  AddFrontComponentSharedDependenciesToApplicationFastInstanceCommand,
  CreateBillingCreditGrantTableFastInstanceCommand,
  BackfillCreditBalanceIntoGrantsSlowInstanceCommand,
  AddPreviousPeriodStartToBillingSubscriptionFastInstanceCommand,
  AddIsDeprecatedToApplicationVariablesFastInstanceCommand,
  EncryptEmptyApplicationVariablesSlowInstanceCommand,
  AddWritabilityToMetadataFastInstanceCommand,
  AddUninstallLogicFunctionIdToApplicationFastInstanceCommand,
  BackfillUninstallLogicFunctionIdOnApplicationSlowInstanceCommand,
  AddUninstallHookCompletedForRequestedAtToApplicationFastInstanceCommand,
  AddTimelineActivityTypeTableFastInstanceCommand,
  RefactorTimelineActivityTypeRenderingFastInstanceCommand,
  AddTimelineActivityRoutingFastInstanceCommand,
  AddTimelineActivityTypeReplacementFastInstanceCommand,
  TimelineActivityTypeOverridableEntityFastInstanceCommand,
  EnforceTimelineActivityTypeEmitUniquenessFastInstanceCommand,
  AddCommandMenuItemTargetObjectMetadataFastInstanceCommand,
  DropTimelineActivityTypeRendererFastInstanceCommand,
  AddLabelToApplicationVariableFastInstanceCommand,
  AddUsageLimitFastInstanceCommand,
  MakeUserEmailCaseInsensitiveFastInstanceCommand,
  BackfillMissingPageLayoutWidgetPositionsSlowInstanceCommand,
  AddBillingToApplicationFastInstanceCommand,
  AddPricingDescriptionToApplicationRegistrationFastInstanceCommand,
  AddRecordFormPageLayoutAndFormFieldWidgetFastInstanceCommand,
  DropBillingCustomerCreditBalanceMicroFastInstanceCommand,
  DropHasReachedCurrentPeriodCapFastInstanceCommand,
  AddTimelineActivityHappensAtFieldFastInstanceCommand,
  AddPageLayoutIsFirstTabPinnedFastInstanceCommand,
  CreateCampaignDeliveryFastInstanceCommand,
  AddStateToApplicationFastInstanceCommand,
  RenameEmailingDomainPermanentlySuspendedToSandboxFastInstanceCommand,
  RelaxNavigationPayloadCheckFastInstanceCommand,
  EraseObjectNavigationCommandMenuItemPayloadsSlowInstanceCommand,
  ReshapeUsageLimitPeriodFastInstanceCommand,
  AddLogoToConnectionProviderFastInstanceCommand,
  AddReadabilityToObjectMetadataFastInstanceCommand,
  AddCommandMenuItemConditionalPinnedExpressionFastInstanceCommand,
  AddCampaignDeliveryClaimTokenIndexFastInstanceCommand,
  AddAuthFailedReasonToConnectedAccountFastInstanceCommand,
  MakeBillingCreditGrantExpiresAtNullableFastInstanceCommand,
  ConvertLiveCreditGrantsToNoExpirySlowInstanceCommand,
  AddIsAuditLoggedToFieldMetadataFastInstanceCommand,
  BackfillIsAuditLoggedOnPositionFieldMetadataSlowInstanceCommand,
  AddCoreWorkflowIdToWorkflowVersionFastInstanceCommand,
  AddAiModelTiersToWorkspaceFastInstanceCommand,
  MigrateWorkspaceModelsToTiersSlowInstanceCommand,
  AddIsSystemToSkillFastInstanceCommand,
  MigrateCanvasTabsToVerticalListSlowInstanceCommand,
  AddWorkspaceWorkflowIdToWorkflowFastInstanceCommand,
  AddCoreVersionPointersFastInstanceCommand,
  AddWorkspaceWorkflowVersionIdToWorkflowVersionFastInstanceCommand,
  AddWorkflowExecutionCompatibilityFastInstanceCommand,
  CoreWorkflowCommandMenuItemsFastInstanceCommand,
  AddWorkflowVisibilityFastInstanceCommand,
  AddReadabilityParentFieldsToObjectMetadataFastInstanceCommand,
  AddAppMessageChannelTypeFastInstanceCommand,
  AddAppMessageChannelUniqueHandleFastInstanceCommand,
  AddCampaignTrackingFlagsFastInstanceCommand,
  AddAiEvaluationModelToWorkspaceFastInstanceCommand,
  AddIsRequiredToApplicationVariablesFastInstanceCommand,
  AddDeferredWorkspaceMigrationActionTableFastInstanceCommand,
  RenameDeferredWorkspaceMigrationActionNameFastInstanceCommand,
  AddHealthCheckToApplicationFastInstanceCommand,
  AddApplicationGrantedCapabilitiesFastInstanceCommand,
  AddViewGroupLoadLimitFastInstanceCommand,
  AddSettingsMenuItemFastInstanceCommand,
  BackfillSettingsMenuItemSlowInstanceCommand,
  AddChatMessageSenderFastInstanceCommand,
  AddWorkspaceAllowedIframeOriginsFastInstanceCommand,
  AddUsageLimitInstanceOverrideFastInstanceCommand,
  EnforceWorkflowVersionCoreParentSlowInstanceCommand,
  AddCoreForeignKeyIndexesSlowInstanceCommand,
  AddChatThreadsWidgetTypeFastInstanceCommand,
  AddValidationRuleTableFastInstanceCommand,
  ReapplyUsageLimitPeriodReshapeFastInstanceCommand,
  AddChatWidgetTypeFastInstanceCommand,
  DropLegacyCampaignSendingCoreTablesFastInstanceCommand,
  AddApplicationWorkflowSideEffectsFastInstanceCommand,
  AddSharingReachToObjectMetadataFastInstanceCommand,
  AddIsSystemToAgentAndWorkflowFastInstanceCommand,
  DropCoreAgentHistoryTablesFastInstanceCommand,
  RenameUsageLimitMeterToUnitFastInstanceCommand,
  AddUpgradeMigrationWorkspaceIdCreatedAtIndexFastInstanceCommand,
  DropAgentEvaluationInputsFastInstanceCommand,
  AddTriggersToAgentFastInstanceCommand,
  AddScopeAndDefaultValueToApplicationVariablesFastInstanceCommand,
  CreatePendingWakeUpTableFastInstanceCommand,
  CreateAgentRunSuspensionTableFastInstanceCommand,
  AddUserApplicationVariableValueFastInstanceCommand,
  AddTwoFactorAuthenticationRecoveryCodeIndexFastInstanceCommand,
  DropAgentEvaluationInputsDeferredFastInstanceCommand,
  AddTwoFactorAuthenticationRecoveryCodeIndexConcurrentlySlowInstanceCommand,
  AddUpgradeMigrationWorkspaceIdCreatedAtIndexConcurrentlySlowInstanceCommand,
  AddPayloadToPendingWakeUpFastInstanceCommand,
  MoveAgentRunSuspensionsToPendingWakeUpsSlowInstanceCommand,
  RestoreAgentEvaluationInputsFastInstanceCommand,
  AddPurchaseToBillingCreditGrantTypeFastInstanceCommand,
  RestoreUsageLimitMeterCompatibilityFastInstanceCommand,
  DropUsageLimitMeterFastInstanceCommand,
  SetWorkspaceEventLogRetentionDefaultFastInstanceCommand,
  AddWidgetAvailabilityToFrontComponentFastInstanceCommand,
  AddIdentifyAccountLogicFunctionAndExternalAccountIdFastInstanceCommand,
  AddApplicationRegistrationVersionsFastInstanceCommand,
  BackfillApplicationRegistrationVersionsSlowInstanceCommand,
  AddUserCreditsFallbackToBillingCustomerFastInstanceCommand,
  AddConnectionProviderScopeFastInstanceCommand,
  AddConnectedAccountScopeFastInstanceCommand,
  AddExcludePrivateEventsToCalendarChannelFastInstanceCommand,
  AddPeriodMaxSeatsToBillingSubscriptionFastInstanceCommand,
  DropBillingMeterTableFastInstanceCommand,
  AddContentSha256ToFileFastInstanceCommand,
  RepairApplicationRegistrationVersionsFastInstanceCommand,
  RepairBackfillApplicationRegistrationVersionsSlowInstanceCommand,
  AddAgentChatChannelFastInstanceCommand,
  BackfillRoleAgentChatChannelAccessSlowInstanceCommand,
  AddAgentChatChannelNavigationMenuItemFastInstanceCommand,
  AddParticipantHandleFieldToMessageChannelFastInstanceCommand,
  AddCustomConfigToConnectionProviderFastInstanceCommand,
  AddMessagingProviderFastInstanceCommand,
  AddMcpServerFastInstanceCommand,
  AddObjectMetadataDisabledObjectPermissionActionsFastInstanceCommand,
  BackfillApplicationAutoUpgradeSlowInstanceCommand,
  AgentAndSkillOverridableEntityFastInstanceCommand,
  DropIsCustomFromAgentSkillViewIndexAndAgentChatChannelFastInstanceCommand,
  UnlistUnreviewedApplicationRegistrationsSlowInstanceCommand,
  AddFieldMetadataDisabledFieldPermissionActionsFastInstanceCommand,
  PurgeSoftDeletedAgentsSlowInstanceCommand,
  AddGeolocationToUserSessionFastInstanceCommand,
  AddWorkspaceChatAssistantModesFastInstanceCommand,
  AddRelatedRecordPathTableFastInstanceCommand,
  AddAccessTokenExpiresAtToConnectedAccountFastInstanceCommand,
  AddWebhookIdToRoleTargetFastInstanceCommand,
  AddWorkspaceIframeMediaPermissionsFastInstanceCommand,
  RenameWorkspaceAllowedIframeOriginsToAllowedEmbeddingOriginsFastInstanceCommand,
  AddRelatedRecordPathIsInherentFastInstanceCommand,
  AddRelationFieldMetadataIdToRowLevelPermissionPredicateFastInstanceCommand,
  IndexTemporaryFileExpirationSlowInstanceCommand,
  EnableUserHealthCheckFastInstanceCommand,
  AddSettingsMenuItemSlugFastInstanceCommand,
  AddApplicationGrantedIframeMediaPermissionsFastInstanceCommand,
  AddRlsGrantOperationsFastInstanceCommand,
  AddToolsToMcpServerFastInstanceCommand,
  CreateBillingArrangementTableFastInstanceCommand,
  AddNativePageNavigationMenuItemFastInstanceCommand,
  AddCommandMenuItemAvailabilityCoreObjectNameFastInstanceCommand,
  AddApplicationRoleTargetFastInstanceCommand,
  AddWorkspaceAssistantProfileSlowInstanceCommand,
  AddFieldMetadataOptionTableFastInstanceCommand,
  MakeFieldMetadataOptionValueUniqueDeferredFastInstanceCommand,
  AddAiDataPolicyToWorkspaceSlowInstanceCommand,
  AddCanCreatePermissionsFastInstanceCommand,
  AddRlsRuleFieldPermissionsFastInstanceCommand,
  AddMessagingProviderConversationStyleFastInstanceCommand,
  AddViewShouldDisplayGroupsAsTabsFastInstanceCommand,
  AddRemoteOriginToFileFastInstanceCommand,
  AddAvatarToAgentFastInstanceCommand,
  AddWorkflowAndAgentNavigationMenuItemsFastInstanceCommand,
  AddJobConfigToWorkflowAndLogicFunctionFastInstanceCommand,
  AddRowLevelPermissionRuleTableFastInstanceCommand,
  AddRowLevelPermissionRuleLinksFastInstanceCommand,
  AddOauthDiscoveryToConnectionProviderFastInstanceCommand,
  RenameDeferredWorkspaceMigrationActionToDeferredWorkspaceOperationFastInstanceCommand,
  AddMarkThreadAsReadToMessagingProviderFastInstanceCommand,
  AddViewFieldIsCanonicalFastInstanceCommand,
  AddIsInternalImportEnabledToWorkspaceSlowInstanceCommand,
  BackfillFieldMetadataOptionRowsFromStoredOptionsFastInstanceCommand,
  AddViewFieldRelationTargetFieldMetadataIdFastInstanceCommand,
  RenameNavigationMenuItemFolderIdToParentIdFastInstanceCommand,
  AddTabAndSectionNavigationMenuItemsFastInstanceCommand,
  AddIsSystemSideEffectToRoleAndRoleTargetFastInstanceCommand,
  AllowSystemSideEffectRoleTargetsPerUserWorkspaceSlowInstanceCommand,
  AddWorkflowVersionCoreWorkflowForeignKeySlowInstanceCommand,
  DropJobConfigFastInstanceCommand,
  AddRequestedRoleIdToApplicationFastInstanceCommand,
  BackfillApplicationRequestedRoleIdSlowInstanceCommand,
  AddViewSortRelationTargetFieldMetadataIdFastInstanceCommand,
  AddNavigationMenuItemBuiltInSectionKeyFastInstanceCommand,
  AddAgentPrivacyFastInstanceCommand,
  CreateWebPushSubscriptionCoreTableFastInstanceCommand,
  AddUserWorkspaceInboxNotificationSettingsFastInstanceCommand,
  AddNavigationMenuItemOverridableEntityFastInstanceCommand,
  DropConnectedAccountVisibilityFastInstanceCommand,
  AddAcceptedBillingPricesToApplicationFastInstanceCommand,
  AddWorkspaceMemberRelationToRowLevelPermissionPredicateFastInstanceCommand,
  AddWorkflowIsPrivateFastInstanceCommand,
  AddViewFieldRelationScopeFastInstanceCommand,
  AddViewFieldLabelFastInstanceCommand,
  AddConditionalAvailabilityToPageLayoutWidgetFastInstanceCommand,
  RelatedRecordPathOverridableEntityFastInstanceCommand,
  AddViewIsPrivateFastInstanceCommand,
  BackfillViewIsPrivateOverridesSlowInstanceCommand,
  RelaxWorkflowVisibilityFastInstanceCommand,
  AddLogicFunctionJobFailureHandlerNameAndRetryLimitFastInstanceCommand,
  DropWorkflowVisibilityFastInstanceCommand,
  AddPresetFilterToViewFastInstanceCommand,
  AddFieldMetadataOptionDescriptionFastInstanceCommand,
  AddWorkspaceMemberRelationFilterToRowLevelPermissionPredicateFastInstanceCommand,
  AddSourceFieldToFieldPermissionFastInstanceCommand,
  AddInboxViewTypeFastInstanceCommand,
  AddUserWorkspaceDefaultAvatarFileIdSlowInstanceCommand,
  DropLegacyWorkflowVersionIdColumnsFastInstanceCommand,
  AddStripeCustomerEmailToBillingCustomerFastInstanceCommand,
  RelaxViewVisibilityFastInstanceCommand,
  RenameAgentChatChannelTablesToInboxChannelFastInstanceCommand,
  AddFieldMetadataFormulaColumnFastInstanceCommand,
  MoveFieldMetadataFormulaOutOfSettingsSlowInstanceCommand,
  DropViewVisibilityFastInstanceCommand,
  AddListPinnedFieldMetadataIdToViewFastInstanceCommand,
  RelaxViewDeletedAtSlowInstanceCommand,
  AddValidationRuleTreeFastInstanceCommand,
  PurgeExpiredRefreshTokensSlowInstanceCommand,
  AddNavigationMenuItemVisibleItemLimitFastInstanceCommand,
  BackfillRecentChatsSectionVisibleItemLimitSlowInstanceCommand,
  AddEventMetadataFastInstanceCommand,
  AddStartConversationLogicFunctionToMessagingProviderFastInstanceCommand,
  DropValidationRuleExpressionAndBindingsFastInstanceCommand,
  AddCheckConnectionLogicFunctionToConnectionProviderFastInstanceCommand,
  AddIsBetweenFilterOperandFastInstanceCommand,
  DropViewDeletedAtFastInstanceCommand,
  DropAgentChatChannelViewsFastInstanceCommand,
  AddApplicationAllowedOutboundHostsFastInstanceCommand,
  AddSplitViewObjectOpenRecordInFastInstanceCommand,
  SetLogicFunctionRuntimeDefaultToNodejs26FastInstanceCommand,
  AddAppEventTriggerSettingsToLogicFunctionFastInstanceCommand,
  AddCommandMenuItemAvailabilityNativePageKeyFastInstanceCommand,
  BackfillCommandMenuItemAvailabilityNativePageKeySlowInstanceCommand,
  ConvertRecordAccessGroupPlanRowsToStepsSlowInstanceCommand,
  AddAccentColorAndUiScaleToWorkspaceSlowInstanceCommand,
  RelaxLogicFunctionRuntimeFastInstanceCommand,
  AddPageLayoutFilterFastInstanceCommand,
  AddIsCollapsedByDefaultToViewFieldGroupFastInstanceCommand,
  AddConditionalAvailabilityToPageLayoutTabFastInstanceCommand,
  AddPageLayoutFilterBindingFastInstanceCommand,
  DropInboxViewTypeSlowInstanceCommand,
  LowercaseWorkspaceCustomDomainSlowInstanceCommand,
  AddConditionalAvailabilityToNavigationMenuItemFastInstanceCommand,
  BackfillDirectMessagesSectionVisibleItemLimitSlowInstanceCommand,
  AddPermissionsApprovalLogicFunctionIdToApplicationFastInstanceCommand,
  CreateMetadataShareCoreTableFastInstanceCommand,
  EmptyFastInstanceCommand,
  AddConditionalAvailabilityToViewFieldFastInstanceCommand,
  MoveViewIsPrivateOverridesToColumnSlowInstanceCommand,
  AddUserWorkspaceInboxAttentionPreferencesFastInstanceCommand,
  AddRoleToMetadataShareFastInstanceCommand,
  AddFaceToAgentFastInstanceCommand,
  ReplaceSleepyAssistantAvatarFaceSlowInstanceCommand,
  SetMarcelAsDefaultAssistantProfileSlowInstanceCommand,
  BackfillInboxPushPreferencesFromNotificationLevelSlowInstanceCommand,
  AddPageLayoutIsFullWidthFastInstanceCommand,
  AddConditionalRulesToCommandMenuItemFastInstanceCommand,
  AddSelectPageLayoutFilterTypeFastInstanceCommand,
  AddPreCreatedWorkspaceActivationStatusSlowInstanceCommand,
  AddPageLayoutWidthFastInstanceCommand,
  BackfillPageLayoutWidthSlowInstanceCommand,
  AddNoneChannelVisibilityFastInstanceCommand,
  AddRelationPageLayoutFilterTypeFastInstanceCommand,
  AddPageLayoutFilterTargetObjectConstraintsFastInstanceCommand,
  AddBillingSubscriptionItemStripeProductIdIndexFastInstanceCommand,
  AddNumberPageLayoutFilterTypeFastInstanceCommand,
  AddTextPageLayoutFilterTypeFastInstanceCommand,
  AddBooleanPageLayoutFilterTypeFastInstanceCommand,
  AddApplicationBillingColumnsFastInstanceCommand,
  BackfillApplicationRegistrationBillingPricesSlowInstanceCommand,
  AddIntegrityToApplicationRegistrationVersionFastInstanceCommand,
  AddOverridesToViewChildrenFastInstanceCommand,
  AddWorkflowIdToRoleTargetFastInstanceCommand,
  AddRunAsToWorkflowFastInstanceCommand,
  AddRoleApplicationFastInstanceCommand,
  BackfillRoleCanAccessAllApplicationsSlowInstanceCommand,
  AddLogicFunctionRequiredPermissionFlagsFastInstanceCommand,
  RenameRoleCanAccessAllInboxChannelsFastInstanceCommand,
  AddPermissionFlagPresentationFastInstanceCommand,
  AddTriggerTableFastInstanceCommand,
  BackfillLogicFunctionAndAgentTriggersSlowInstanceCommand,
  BackfillWorkflowTriggersSlowInstanceCommand,
  AddRouteTriggerTypeFastInstanceCommand,
  BackfillRouteTriggersSlowInstanceCommand,
  AddScopeToRolePermissionFlagFastInstanceCommand,
  AddConversationTargetToTriggerFastInstanceCommand,
  ReconcileLogicFunctionAndAgentTriggersSlowInstanceCommand,
  AddOauthClientInstallRequestFastInstanceCommand,
  AddIsOauthClientInstallRestrictedToWorkspaceSlowInstanceCommand,
  ReconcileWorkflowTriggersSlowInstanceCommand,
  AddSuspendedAtToUserWorkspaceSlowInstanceCommand,
  AddAgentIdToRolePermissionFlagFastInstanceCommand,
  AddViewIdToRolePermissionFlagFastInstanceCommand,
  AddHumanReviewToAgentFastInstanceCommand,
  AddPrivacyToPageLayoutFastInstanceCommand,
  AddPageLayoutIdToRolePermissionFlagFastInstanceCommand,
  DropMetadataShareCoreTableFastInstanceCommand,
];
