import { type ActiveSidePanelPage } from '@/side-panel/types/SidePanelPage';
import { SidePanelPages } from 'twenty-shared/types';
import {
  lazyWithPreload,
  type PreloadableComponent,
} from '~/utils/lazyWithPreload';

export const SIDE_PANEL_PAGES_CONFIG = new Map<
  ActiveSidePanelPage,
  PreloadableComponent
>([
  [
    SidePanelPages.CommandMenuDisplay,
    lazyWithPreload(() =>
      import('@/command-menu-item/display/components/SidePanelCommandMenuItemDisplayPage').then(
        (module) => ({ default: module.SidePanelCommandMenuItemDisplayPage }),
      ),
    ),
  ],
  [
    SidePanelPages.MergeRecords,
    lazyWithPreload(() =>
      import('@/side-panel/pages/record-page/components/SidePanelMergeRecordPage').then(
        (module) => ({ default: module.SidePanelMergeRecordPage }),
      ),
    ),
  ],
  [
    SidePanelPages.MergeWithRecord,
    lazyWithPreload(() =>
      import('@/side-panel/pages/merge-with-record/components/SidePanelMergeWithRecordPage').then(
        (module) => ({ default: module.SidePanelMergeWithRecordPage }),
      ),
    ),
  ],
  [
    SidePanelPages.UpdateRecords,
    lazyWithPreload(() =>
      import('@/side-panel/pages/record-page/components/SidePanelUpdateMultipleRecords').then(
        (module) => ({ default: module.SidePanelUpdateMultipleRecords }),
      ),
    ),
  ],
  [
    SidePanelPages.EditRichText,
    lazyWithPreload(() =>
      import('@/side-panel/pages/rich-text-page/components/SidePanelEditRichTextPage').then(
        (module) => ({ default: module.SidePanelEditRichTextPage }),
      ),
    ),
  ],
  [
    SidePanelPages.WorkflowTriggerSelectType,
    lazyWithPreload(() =>
      import('@/side-panel/pages/workflow/trigger-type/components/SidePanelWorkflowSelectTriggerType').then(
        (module) => ({ default: module.SidePanelWorkflowSelectTriggerType }),
      ),
    ),
  ],
  [
    SidePanelPages.WorkflowStepCreate,
    lazyWithPreload(() =>
      import('@/side-panel/pages/workflow/step/create/components/SidePanelWorkflowCreateStep').then(
        (module) => ({ default: module.SidePanelWorkflowCreateStep }),
      ),
    ),
  ],
  [
    SidePanelPages.WorkflowStepEditType,
    lazyWithPreload(() =>
      import('@/side-panel/pages/workflow/step/edit/components/SidePanelWorkflowEditStepType').then(
        (module) => ({ default: module.SidePanelWorkflowEditStepType }),
      ),
    ),
  ],
  [
    SidePanelPages.WorkflowStepEdit,
    lazyWithPreload(() =>
      import('@/side-panel/pages/workflow/step/edit/components/SidePanelWorkflowEditStep').then(
        (module) => ({ default: module.SidePanelWorkflowEditStep }),
      ),
    ),
  ],
  [
    SidePanelPages.WorkflowStepSettings,
    lazyWithPreload(() =>
      import('@/side-panel/pages/workflow/step/settings/components/SidePanelWorkflowStepSettings').then(
        (module) => ({ default: module.SidePanelWorkflowStepSettings }),
      ),
    ),
  ],
  [
    SidePanelPages.WorkflowStepView,
    lazyWithPreload(() =>
      import('@/side-panel/pages/workflow/step/view/components/SidePanelWorkflowViewStep').then(
        (module) => ({ default: module.SidePanelWorkflowViewStep }),
      ),
    ),
  ],
  [
    SidePanelPages.WorkflowRunStepView,
    lazyWithPreload(() =>
      import('@/side-panel/pages/workflow/step/view-run/components/SidePanelWorkflowRunViewStep').then(
        (module) => ({ default: module.SidePanelWorkflowRunViewStep }),
      ),
    ),
  ],
  [
    SidePanelPages.SearchRecords,
    lazyWithPreload(() =>
      import('@/side-panel/pages/search/components/SidePanelSearchRecordsPage').then(
        (module) => ({ default: module.SidePanelSearchRecordsPage }),
      ),
    ),
  ],
  [
    SidePanelPages.SearchAiChats,
    lazyWithPreload(() =>
      import('@/side-panel/pages/search-ai-chats/components/SidePanelSearchAiChatsPage').then(
        (module) => ({ default: module.SidePanelSearchAiChatsPage }),
      ),
    ),
  ],
  [
    SidePanelPages.AskAI,
    lazyWithPreload(() =>
      import('@/side-panel/pages/ask-ai/components/SidePanelAskAiPage').then(
        (module) => ({ default: module.SidePanelAskAiPage }),
      ),
    ),
  ],
  [
    SidePanelPages.PageLayoutDashboardWidgetTypeSelect,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/SidePanelPageLayoutDashboardWidgetTypeSelect').then(
        (module) => ({
          default: module.SidePanelPageLayoutDashboardWidgetTypeSelect,
        }),
      ),
    ),
  ],
  [
    SidePanelPages.DashboardChartSettings,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/dashboard/SidePanelDashboardChartSettings').then(
        (module) => ({ default: module.SidePanelDashboardChartSettings }),
      ),
    ),
  ],
  [
    SidePanelPages.DashboardIframeSettings,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/dashboard/SidePanelDashboardIframeSettings').then(
        (module) => ({ default: module.SidePanelDashboardIframeSettings }),
      ),
    ),
  ],
  [
    SidePanelPages.PageLayoutTabSettings,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/SidePanelPageLayoutTabSettings').then(
        (module) => ({ default: module.SidePanelPageLayoutTabSettings }),
      ),
    ),
  ],
  [
    SidePanelPages.DashboardFilterSettings,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/SidePanelDashboardFilterSettings').then(
        (module) => ({ default: module.SidePanelDashboardFilterSettings }),
      ),
    ),
  ],
  [
    SidePanelPages.PageLayoutWidgetSettings,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/SidePanelPageLayoutWidgetSettings').then(
        (module) => ({ default: module.SidePanelPageLayoutWidgetSettings }),
      ),
    ),
  ],
  [
    SidePanelPages.DashboardRecordTableSettings,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/dashboard/SidePanelDashboardRecordTableSettings').then(
        (module) => ({ default: module.SidePanelDashboardRecordTableSettings }),
      ),
    ),
  ],
  [
    SidePanelPages.RecordPageFieldsSettings,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/record-page/SidePanelRecordPageFieldsSettings').then(
        (module) => ({ default: module.SidePanelRecordPageFieldsSettings }),
      ),
    ),
  ],
  [
    SidePanelPages.RecordPageFieldSettings,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/record-page/SidePanelRecordPageFieldSettings').then(
        (module) => ({ default: module.SidePanelRecordPageFieldSettings }),
      ),
    ),
  ],
  [
    SidePanelPages.ViewFrontComponent,
    lazyWithPreload(() =>
      import('@/side-panel/pages/front-component/components/SidePanelFrontComponentPage').then(
        (module) => ({ default: module.SidePanelFrontComponentPage }),
      ),
    ),
  ],
  [
    SidePanelPages.PageLayoutRecordPageWidgetTypeSelect,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/SidePanelPageLayoutRecordPageWidgetTypeSelect').then(
        (module) => ({
          default: module.SidePanelPageLayoutRecordPageWidgetTypeSelect,
        }),
      ),
    ),
  ],
  [
    SidePanelPages.CommandMenuEdit,
    lazyWithPreload(() =>
      import('@/command-menu-item/edit/components/SidePanelCommandMenuItemEditPage').then(
        (module) => ({ default: module.SidePanelCommandMenuItemEditPage }),
      ),
    ),
  ],
  [
    SidePanelPages.ComposeCalendarEvent,
    lazyWithPreload(() =>
      import('@/side-panel/pages/compose-calendar-event/components/SidePanelComposeCalendarEventPage').then(
        (module) => ({ default: module.SidePanelComposeCalendarEventPage }),
      ),
    ),
  ],
  [
    SidePanelPages.ComposeEmail,
    lazyWithPreload(() =>
      import('@/side-panel/pages/compose-email/components/SidePanelComposeEmailPage').then(
        (module) => ({ default: module.SidePanelComposeEmailPage }),
      ),
    ),
  ],
  [
    SidePanelPages.StartAppConversation,
    lazyWithPreload(() =>
      import('@/side-panel/pages/start-app-conversation/components/SidePanelStartAppConversationPage').then(
        (module) => ({ default: module.SidePanelStartAppConversationPage }),
      ),
    ),
  ],
  [
    SidePanelPages.CreateRelatedRecord,
    lazyWithPreload(() =>
      import('@/side-panel/pages/create-related-record/components/SidePanelCreateRelatedRecordPage').then(
        (module) => ({ default: module.SidePanelCreateRelatedRecordPage }),
      ),
    ),
  ],
  [
    SidePanelPages.RecordCreationForm,
    lazyWithPreload(() =>
      import('@/side-panel/pages/record-creation-form/components/SidePanelRecordCreationFormPage').then(
        (module) => ({ default: module.SidePanelRecordCreationFormPage }),
      ),
    ),
  ],
  [
    SidePanelPages.RecordCreationFormSettings,
    lazyWithPreload(() =>
      import('@/side-panel/pages/record-creation-form-settings/components/SidePanelRecordCreationFormSettingsPage').then(
        (module) => ({
          default: module.SidePanelRecordCreationFormSettingsPage,
        }),
      ),
    ),
  ],
  [
    SidePanelPages.RecordUpdateForm,
    lazyWithPreload(() =>
      import('@/side-panel/pages/record-update-form/components/SidePanelRecordUpdateFormPage').then(
        (module) => ({ default: module.SidePanelRecordUpdateFormPage }),
      ),
    ),
  ],
  [
    SidePanelPages.SendCampaign,
    lazyWithPreload(() =>
      import('@/side-panel/pages/send-campaign/components/SidePanelSendCampaignPage').then(
        (module) => ({ default: module.SidePanelSendCampaignPage }),
      ),
    ),
  ],
  [
    SidePanelPages.SendCampaignTest,
    lazyWithPreload(() =>
      import('@/side-panel/pages/send-campaign-test/components/SidePanelSendCampaignTestPage').then(
        (module) => ({ default: module.SidePanelSendCampaignTestPage }),
      ),
    ),
  ],
  [
    SidePanelPages.AddToMessageList,
    lazyWithPreload(() =>
      import('@/side-panel/pages/add-to-message-list/components/SidePanelAddToMessageListPage').then(
        (module) => ({ default: module.SidePanelAddToMessageListPage }),
      ),
    ),
  ],
  [
    SidePanelPages.EmailBlockSettings,
    lazyWithPreload(() =>
      import('@/side-panel/pages/email-block-settings/components/SidePanelEmailDesignPage').then(
        (module) => ({ default: module.SidePanelEmailDesignPage }),
      ),
    ),
  ],
  [
    SidePanelPages.EmailBlockStyle,
    lazyWithPreload(() =>
      import('@/side-panel/pages/email-block-settings/components/SidePanelEmailBlockSettingsPage').then(
        (module) => ({ default: module.SidePanelEmailBlockSettingsPage }),
      ),
    ),
  ],
  [
    SidePanelPages.EmailPageStyle,
    lazyWithPreload(() =>
      import('@/side-panel/pages/email-block-settings/components/SidePanelEmailPageStylePage').then(
        (module) => ({ default: module.SidePanelEmailPageStylePage }),
      ),
    ),
  ],
  [
    SidePanelPages.RoutedPage,
    lazyWithPreload(() =>
      import('@/side-panel/routing/components/SidePanelRoutedPage').then(
        (module) => ({ default: module.SidePanelRoutedPage }),
      ),
    ),
  ],
  [
    SidePanelPages.WorkflowCoreFilters,
    lazyWithPreload(() =>
      import('@/object-core/workflows/components/SidePanelCoreWorkflowFiltersPage').then(
        (module) => ({ default: module.SidePanelCoreWorkflowFiltersPage }),
      ),
    ),
  ],
  [
    SidePanelPages.AgentCoreFilters,
    lazyWithPreload(() =>
      import('@/object-core/agents/components/SidePanelCoreAgentFiltersPage').then(
        (module) => ({ default: module.SidePanelCoreAgentFiltersPage }),
      ),
    ),
  ],
  [
    SidePanelPages.TriggerType,
    lazyWithPreload(() =>
      import('@/triggers/components/SidePanelTriggerTypePage').then(
        (module) => ({ default: module.SidePanelTriggerTypePage }),
      ),
    ),
  ],
  [
    SidePanelPages.Trigger,
    lazyWithPreload(() =>
      import('@/triggers/components/SidePanelTriggerPage').then((module) => ({
        default: module.SidePanelTriggerPage,
      })),
    ),
  ],
  [
    SidePanelPages.AgentCoreDataAccess,
    lazyWithPreload(() =>
      import('@/object-core/agents/components/SidePanelCoreAgentPermissionsPage').then(
        (module) => ({ default: module.SidePanelCoreAgentPermissionsPage }),
      ),
    ),
  ],
  [
    SidePanelPages.AgentCoreTest,
    lazyWithPreload(() =>
      import('@/object-core/agents/components/SidePanelCoreAgentTestPage').then(
        (module) => ({ default: module.SidePanelCoreAgentTestPage }),
      ),
    ),
  ],
  [
    SidePanelPages.WorkflowSettings,
    lazyWithPreload(() =>
      import('@/object-core/workflows/components/SidePanelCoreWorkflowSettingsPage').then(
        (module) => ({ default: module.SidePanelCoreWorkflowSettingsPage }),
      ),
    ),
  ],
  [
    SidePanelPages.LogicFunctionCoreFilters,
    lazyWithPreload(() =>
      import('@/object-core/logic-functions/components/SidePanelCoreLogicFunctionFiltersPage').then(
        (module) => ({ default: module.SidePanelCoreLogicFunctionFiltersPage }),
      ),
    ),
  ],
  [
    SidePanelPages.LogicFunctionCoreTest,
    lazyWithPreload(() =>
      import('@/object-core/logic-functions/components/SidePanelCoreLogicFunctionTestPage').then(
        (module) => ({ default: module.SidePanelCoreLogicFunctionTestPage }),
      ),
    ),
  ],
  [
    SidePanelPages.WebhookCoreFilters,
    lazyWithPreload(() =>
      import('@/object-core/webhooks/components/SidePanelCoreWebhookFiltersPage').then(
        (module) => ({ default: module.SidePanelCoreWebhookFiltersPage }),
      ),
    ),
  ],
  [
    SidePanelPages.WorkflowVersions,
    lazyWithPreload(() =>
      import('@/object-core/workflows/versions/components/SidePanelCoreWorkflowVersionsPage').then(
        (module) => ({ default: module.SidePanelCoreWorkflowVersionsPage }),
      ),
    ),
  ],
  [
    SidePanelPages.WorkflowVersion,
    lazyWithPreload(() =>
      import('@/object-core/workflows/versions/components/SidePanelCoreWorkflowVersionPage').then(
        (module) => ({ default: module.SidePanelCoreWorkflowVersionPage }),
      ),
    ),
  ],
  [
    SidePanelPages.ShareRecord,
    lazyWithPreload(() =>
      import('@/side-panel/pages/share-record/components/SidePanelShareRecordPage').then(
        (module) => ({ default: module.SidePanelShareRecordPage }),
      ),
    ),
  ],
  [
    SidePanelPages.ShareWorkflow,
    lazyWithPreload(() =>
      import('@/object-core/workflows/components/SidePanelShareWorkflowPage').then(
        (module) => ({ default: module.SidePanelShareWorkflowPage }),
      ),
    ),
  ],
  [
    SidePanelPages.ShareAgent,
    lazyWithPreload(() =>
      import('@/object-core/agents/components/SidePanelShareAgentPage').then(
        (module) => ({ default: module.SidePanelShareAgentPage }),
      ),
    ),
  ],
  [
    SidePanelPages.ShareView,
    lazyWithPreload(() =>
      import('@/views/sharing/components/SidePanelShareViewPage').then(
        (module) => ({ default: module.SidePanelShareViewPage }),
      ),
    ),
  ],
  [
    SidePanelPages.ShareInboxChannel,
    lazyWithPreload(() =>
      import('@/inbox/sharing/components/SidePanelShareInboxChannelPage').then(
        (module) => ({ default: module.SidePanelShareInboxChannelPage }),
      ),
    ),
  ],
  [
    SidePanelPages.ChangeRecordAvatar,
    lazyWithPreload(() =>
      import('@/side-panel/pages/change-record-avatar/components/SidePanelChangeRecordAvatarPage').then(
        (module) => ({ default: module.SidePanelChangeRecordAvatarPage }),
      ),
    ),
  ],
  [
    SidePanelPages.SnoozeAiChat,
    lazyWithPreload(() =>
      import('@/side-panel/pages/snooze-ai-chat/components/SidePanelSnoozeAiChatPage').then(
        (module) => ({ default: module.SidePanelSnoozeAiChatPage }),
      ),
    ),
  ],
  [
    SidePanelPages.AssignAiChat,
    lazyWithPreload(() =>
      import('@/side-panel/pages/assign-ai-chat/components/SidePanelAssignAiChatPage').then(
        (module) => ({ default: module.SidePanelAssignAiChatPage }),
      ),
    ),
  ],
  [
    SidePanelPages.AiChatParticipants,
    lazyWithPreload(() =>
      import('@/side-panel/pages/ai-chat-participants/components/SidePanelAiChatParticipantsPage').then(
        (module) => ({ default: module.SidePanelAiChatParticipantsPage }),
      ),
    ),
  ],
  [
    SidePanelPages.AddAiChatParticipants,
    lazyWithPreload(() =>
      import('@/side-panel/pages/ai-chat-participants/components/SidePanelAddAiChatParticipantsPage').then(
        (module) => ({ default: module.SidePanelAddAiChatParticipantsPage }),
      ),
    ),
  ],
  [
    SidePanelPages.MoveAiChatToChannel,
    lazyWithPreload(() =>
      import('@/side-panel/pages/move-ai-chat-to-channel/components/SidePanelMoveAiChatToChannelPage').then(
        (module) => ({ default: module.SidePanelMoveAiChatToChannelPage }),
      ),
    ),
  ],
  [
    SidePanelPages.LinkAiChatToRecords,
    lazyWithPreload(() =>
      import('@/side-panel/pages/link-ai-chat-to-records/components/SidePanelLinkAiChatToRecordsPage').then(
        (module) => ({ default: module.SidePanelLinkAiChatToRecordsPage }),
      ),
    ),
  ],
  [
    SidePanelPages.AiChatToolCall,
    lazyWithPreload(() =>
      import('@/side-panel/pages/ai-chat-tool-call/components/SidePanelAiChatToolCallPage').then(
        (module) => ({ default: module.SidePanelAiChatToolCallPage }),
      ),
    ),
  ],
  [
    SidePanelPages.AiChatPromptDetails,
    lazyWithPreload(() =>
      import('@/side-panel/pages/ai-chat-prompt-details/components/SidePanelAiChatPromptDetailsPage').then(
        (module) => ({ default: module.SidePanelAiChatPromptDetailsPage }),
      ),
    ),
  ],
  [
    SidePanelPages.EditColumn,
    lazyWithPreload(() =>
      import('@/side-panel/pages/edit-column/components/SidePanelEditColumnPage').then(
        (module) => ({ default: module.SidePanelEditColumnPage }),
      ),
    ),
  ],
  [
    SidePanelPages.NavigationMenuItemVisibility,
    lazyWithPreload(() =>
      import('@/side-panel/pages/navigation-menu-item-visibility/components/SidePanelNavigationMenuItemVisibilityPage').then(
        (module) => ({
          default: module.SidePanelNavigationMenuItemVisibilityPage,
        }),
      ),
    ),
  ],
]);
