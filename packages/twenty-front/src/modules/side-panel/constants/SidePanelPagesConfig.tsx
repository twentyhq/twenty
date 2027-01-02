import { SidePanelCommandMenuItemDisplayPage } from '@/command-menu-item/display/components/SidePanelCommandMenuItemDisplayPage';
import { SidePanelCommandMenuItemEditPage } from '@/command-menu-item/edit/components/SidePanelCommandMenuItemEditPage';
import { CORE_AGENT_FILTERS } from '@/object-core/agents/constants/CoreAgentFilters';
import { SidePanelCoreObjectFiltersPage } from '@/object-core/filters/components/SidePanelCoreObjectFiltersPage';
import { SidePanelCoreAgentTestPage } from '@/object-core/agents/components/SidePanelCoreAgentTestPage';
import { SidePanelCoreAgentPermissionsPage } from '@/object-core/agents/components/SidePanelCoreAgentPermissionsPage';
import { CORE_LOGIC_FUNCTION_FILTERS } from '@/object-core/logic-functions/constants/CoreLogicFunctionFilters';
import { CORE_WEBHOOK_FILTERS } from '@/object-core/webhooks/constants/CoreWebhookFilters';
import { SidePanelCoreLogicFunctionTestPage } from '@/object-core/logic-functions/components/SidePanelCoreLogicFunctionTestPage';
import { SidePanelShareAgentPage } from '@/object-core/agents/components/SidePanelShareAgentPage';
import { SidePanelShareInboxChannelPage } from '@/inbox/sharing/components/SidePanelShareInboxChannelPage';
import { SidePanelShareViewPage } from '@/views/sharing/components/SidePanelShareViewPage';
import { SidePanelShareWorkflowPage } from '@/object-core/workflows/components/SidePanelShareWorkflowPage';
import { SidePanelCoreWorkflowSettingsPage } from '@/object-core/workflows/components/SidePanelCoreWorkflowSettingsPage';
import { SidePanelTriggerPage } from '@/triggers/components/SidePanelTriggerPage';
import { SidePanelTriggerTypePage } from '@/triggers/components/SidePanelTriggerTypePage';
import { CORE_WORKFLOW_FILTERS } from '@/object-core/workflows/constants/CoreWorkflowFilters';
import { SidePanelCoreWorkflowVersionPage } from '@/object-core/workflows/versions/components/SidePanelCoreWorkflowVersionPage';
import { SidePanelCoreWorkflowVersionsPage } from '@/object-core/workflows/versions/components/SidePanelCoreWorkflowVersionsPage';
import { SidePanelRoutedPage } from '@/side-panel/routing/components/SidePanelRoutedPage';
import { SidePanelEmailBlockSettingsPage } from '@/side-panel/pages/email-block-settings/components/SidePanelEmailBlockSettingsPage';
import { SidePanelEmailDesignPage } from '@/side-panel/pages/email-block-settings/components/SidePanelEmailDesignPage';
import { SidePanelEmailPageStylePage } from '@/side-panel/pages/email-block-settings/components/SidePanelEmailPageStylePage';
import { SidePanelAddToMessageListPage } from '@/side-panel/pages/add-to-message-list/components/SidePanelAddToMessageListPage';
import { SidePanelAskAiPage } from '@/side-panel/pages/ask-ai/components/SidePanelAskAiPage';
import { SidePanelComposeEmailPage } from '@/side-panel/pages/compose-email/components/SidePanelComposeEmailPage';
import { SidePanelComposeCalendarEventPage } from '@/side-panel/pages/compose-calendar-event/components/SidePanelComposeCalendarEventPage';
import { SidePanelCreateRelatedRecordPage } from '@/side-panel/pages/create-related-record/components/SidePanelCreateRelatedRecordPage';
import { SidePanelEditColumnPage } from '@/side-panel/pages/edit-column/components/SidePanelEditColumnPage';
import { SidePanelNavigationMenuItemVisibilityPage } from '@/side-panel/pages/navigation-menu-item-visibility/components/SidePanelNavigationMenuItemVisibilityPage';
import { SidePanelRecordCreationFormPage } from '@/side-panel/pages/record-creation-form/components/SidePanelRecordCreationFormPage';
import { SidePanelRecordCreationFormSettingsPage } from '@/side-panel/pages/record-creation-form-settings/components/SidePanelRecordCreationFormSettingsPage';
import { SidePanelRecordUpdateFormPage } from '@/side-panel/pages/record-update-form/components/SidePanelRecordUpdateFormPage';
import { SidePanelSendCampaignPage } from '@/side-panel/pages/send-campaign/components/SidePanelSendCampaignPage';
import { SidePanelSendCampaignTestPage } from '@/side-panel/pages/send-campaign-test/components/SidePanelSendCampaignTestPage';
import { SidePanelStartAppConversationPage } from '@/side-panel/pages/start-app-conversation/components/SidePanelStartAppConversationPage';
import { SidePanelShareRecordPage } from '@/side-panel/pages/share-record/components/SidePanelShareRecordPage';
import { SidePanelChangeRecordAvatarPage } from '@/side-panel/pages/change-record-avatar/components/SidePanelChangeRecordAvatarPage';
import { SidePanelSnoozeAiChatPage } from '@/side-panel/pages/snooze-ai-chat/components/SidePanelSnoozeAiChatPage';
import { SidePanelAddAiChatParticipantsPage } from '@/side-panel/pages/ai-chat-participants/components/SidePanelAddAiChatParticipantsPage';
import { SidePanelAiChatParticipantsPage } from '@/side-panel/pages/ai-chat-participants/components/SidePanelAiChatParticipantsPage';
import { SidePanelAiChatToolCallPage } from '@/side-panel/pages/ai-chat-tool-call/components/SidePanelAiChatToolCallPage';
import { SidePanelAiChatPromptDetailsPage } from '@/side-panel/pages/ai-chat-prompt-details/components/SidePanelAiChatPromptDetailsPage';
import { SidePanelAssignAiChatPage } from '@/side-panel/pages/assign-ai-chat/components/SidePanelAssignAiChatPage';
import { SidePanelLinkAiChatToRecordsPage } from '@/side-panel/pages/link-ai-chat-to-records/components/SidePanelLinkAiChatToRecordsPage';
import { SidePanelMoveAiChatToChannelPage } from '@/side-panel/pages/move-ai-chat-to-channel/components/SidePanelMoveAiChatToChannelPage';
import { SidePanelFrontComponentPage } from '@/side-panel/pages/front-component/components/SidePanelFrontComponentPage';
import { SidePanelDashboardChartSettings } from '@/side-panel/pages/page-layout/components/dashboard/SidePanelDashboardChartSettings';
import { SidePanelDashboardIframeSettings } from '@/side-panel/pages/page-layout/components/dashboard/SidePanelDashboardIframeSettings';
import { SidePanelDashboardRecordTableSettings } from '@/side-panel/pages/page-layout/components/dashboard/SidePanelDashboardRecordTableSettings';
import { SidePanelRecordPageFieldSettings } from '@/side-panel/pages/page-layout/components/record-page/SidePanelRecordPageFieldSettings';
import { SidePanelRecordPageFieldsSettings } from '@/side-panel/pages/page-layout/components/record-page/SidePanelRecordPageFieldsSettings';
import { SidePanelPageLayoutDashboardWidgetTypeSelect } from '@/side-panel/pages/page-layout/components/SidePanelPageLayoutDashboardWidgetTypeSelect';
import { SidePanelPageLayoutRecordPageWidgetTypeSelect } from '@/side-panel/pages/page-layout/components/SidePanelPageLayoutRecordPageWidgetTypeSelect';
import { SidePanelPageLayoutTabSettings } from '@/side-panel/pages/page-layout/components/SidePanelPageLayoutTabSettings';
import { SidePanelDashboardFilterSettings } from '@/side-panel/pages/page-layout/components/SidePanelDashboardFilterSettings';
import { SidePanelPageLayoutWidgetSettings } from '@/side-panel/pages/page-layout/components/SidePanelPageLayoutWidgetSettings';
import { SidePanelMergeRecordPage } from '@/side-panel/pages/record-page/components/SidePanelMergeRecordPage';
import { SidePanelMergeWithRecordPage } from '@/side-panel/pages/merge-with-record/components/SidePanelMergeWithRecordPage';
import { SidePanelUpdateMultipleRecords } from '@/side-panel/pages/record-page/components/SidePanelUpdateMultipleRecords';
import { SidePanelEditRichTextPage } from '@/side-panel/pages/rich-text-page/components/SidePanelEditRichTextPage';
import { SidePanelSearchRecordsPage } from '@/side-panel/pages/search/components/SidePanelSearchRecordsPage';
import { SidePanelSearchAiChatsPage } from '@/side-panel/pages/search-ai-chats/components/SidePanelSearchAiChatsPage';
import { SidePanelWorkflowCreateStep } from '@/side-panel/pages/workflow/step/create/components/SidePanelWorkflowCreateStep';
import { SidePanelWorkflowEditStep } from '@/side-panel/pages/workflow/step/edit/components/SidePanelWorkflowEditStep';
import { SidePanelWorkflowStepSettings } from '@/side-panel/pages/workflow/step/settings/components/SidePanelWorkflowStepSettings';
import { SidePanelWorkflowEditStepType } from '@/side-panel/pages/workflow/step/edit/components/SidePanelWorkflowEditStepType';
import { SidePanelWorkflowRunViewStep } from '@/side-panel/pages/workflow/step/view-run/components/SidePanelWorkflowRunViewStep';
import { SidePanelWorkflowViewStep } from '@/side-panel/pages/workflow/step/view/components/SidePanelWorkflowViewStep';
import { SidePanelWorkflowSelectTriggerType } from '@/side-panel/pages/workflow/trigger-type/components/SidePanelWorkflowSelectTriggerType';
import { type ActiveSidePanelPage } from '@/side-panel/types/SidePanelPage';
import { SidePanelPages } from 'twenty-shared/types';

export const SIDE_PANEL_PAGES_CONFIG = new Map<
  ActiveSidePanelPage,
  React.ReactNode
>([
  [SidePanelPages.CommandMenuDisplay, <SidePanelCommandMenuItemDisplayPage />],
  [SidePanelPages.MergeRecords, <SidePanelMergeRecordPage />],
  [SidePanelPages.MergeWithRecord, <SidePanelMergeWithRecordPage />],
  [SidePanelPages.UpdateRecords, <SidePanelUpdateMultipleRecords />],
  [SidePanelPages.EditRichText, <SidePanelEditRichTextPage />],
  [
    SidePanelPages.WorkflowTriggerSelectType,
    <SidePanelWorkflowSelectTriggerType />,
  ],
  [SidePanelPages.WorkflowStepCreate, <SidePanelWorkflowCreateStep />],
  [SidePanelPages.WorkflowStepEditType, <SidePanelWorkflowEditStepType />],
  [SidePanelPages.WorkflowStepEdit, <SidePanelWorkflowEditStep />],
  [SidePanelPages.WorkflowStepSettings, <SidePanelWorkflowStepSettings />],
  [SidePanelPages.WorkflowStepView, <SidePanelWorkflowViewStep />],
  [SidePanelPages.WorkflowRunStepView, <SidePanelWorkflowRunViewStep />],
  [SidePanelPages.SearchRecords, <SidePanelSearchRecordsPage />],
  [SidePanelPages.SearchAiChats, <SidePanelSearchAiChatsPage />],
  [SidePanelPages.AskAI, <SidePanelAskAiPage />],
  [
    SidePanelPages.PageLayoutDashboardWidgetTypeSelect,
    <SidePanelPageLayoutDashboardWidgetTypeSelect />,
  ],
  [SidePanelPages.DashboardChartSettings, <SidePanelDashboardChartSettings />],
  [
    SidePanelPages.DashboardIframeSettings,
    <SidePanelDashboardIframeSettings />,
  ],
  [SidePanelPages.PageLayoutTabSettings, <SidePanelPageLayoutTabSettings />],
  [
    SidePanelPages.DashboardFilterSettings,
    <SidePanelDashboardFilterSettings />,
  ],
  [
    SidePanelPages.PageLayoutWidgetSettings,
    <SidePanelPageLayoutWidgetSettings />,
  ],
  [
    SidePanelPages.DashboardRecordTableSettings,
    <SidePanelDashboardRecordTableSettings />,
  ],
  [
    SidePanelPages.RecordPageFieldsSettings,
    <SidePanelRecordPageFieldsSettings />,
  ],
  [
    SidePanelPages.RecordPageFieldSettings,
    <SidePanelRecordPageFieldSettings />,
  ],
  [SidePanelPages.ViewFrontComponent, <SidePanelFrontComponentPage />],
  [
    SidePanelPages.PageLayoutRecordPageWidgetTypeSelect,
    <SidePanelPageLayoutRecordPageWidgetTypeSelect />,
  ],
  [SidePanelPages.CommandMenuEdit, <SidePanelCommandMenuItemEditPage />],
  [SidePanelPages.ComposeCalendarEvent, <SidePanelComposeCalendarEventPage />],
  [SidePanelPages.ComposeEmail, <SidePanelComposeEmailPage />],
  [SidePanelPages.StartAppConversation, <SidePanelStartAppConversationPage />],
  [SidePanelPages.CreateRelatedRecord, <SidePanelCreateRelatedRecordPage />],
  [SidePanelPages.RecordCreationForm, <SidePanelRecordCreationFormPage />],
  [
    SidePanelPages.RecordCreationFormSettings,
    <SidePanelRecordCreationFormSettingsPage />,
  ],
  [SidePanelPages.RecordUpdateForm, <SidePanelRecordUpdateFormPage />],
  [SidePanelPages.SendCampaign, <SidePanelSendCampaignPage />],
  [SidePanelPages.SendCampaignTest, <SidePanelSendCampaignTestPage />],
  [SidePanelPages.AddToMessageList, <SidePanelAddToMessageListPage />],
  [SidePanelPages.EmailBlockSettings, <SidePanelEmailDesignPage />],
  [SidePanelPages.EmailBlockStyle, <SidePanelEmailBlockSettingsPage />],
  [SidePanelPages.EmailPageStyle, <SidePanelEmailPageStylePage />],
  [SidePanelPages.RoutedPage, <SidePanelRoutedPage />],
  [
    SidePanelPages.WorkflowCoreFilters,
    <SidePanelCoreObjectFiltersPage filters={CORE_WORKFLOW_FILTERS} />,
  ],
  [
    SidePanelPages.AgentCoreFilters,
    <SidePanelCoreObjectFiltersPage filters={CORE_AGENT_FILTERS} />,
  ],
  [
    SidePanelPages.LogicFunctionCoreFilters,
    <SidePanelCoreObjectFiltersPage filters={CORE_LOGIC_FUNCTION_FILTERS} />,
  ],
  [
    SidePanelPages.WebhookCoreFilters,
    <SidePanelCoreObjectFiltersPage filters={CORE_WEBHOOK_FILTERS} />,
  ],
  [SidePanelPages.TriggerType, <SidePanelTriggerTypePage />],
  [SidePanelPages.Trigger, <SidePanelTriggerPage />],
  [SidePanelPages.AgentCoreDataAccess, <SidePanelCoreAgentPermissionsPage />],
  [SidePanelPages.AgentCoreTest, <SidePanelCoreAgentTestPage />],
  [SidePanelPages.WorkflowSettings, <SidePanelCoreWorkflowSettingsPage />],
  [
    SidePanelPages.LogicFunctionCoreTest,
    <SidePanelCoreLogicFunctionTestPage />,
  ],
  [SidePanelPages.WorkflowVersions, <SidePanelCoreWorkflowVersionsPage />],
  [SidePanelPages.WorkflowVersion, <SidePanelCoreWorkflowVersionPage />],
  [SidePanelPages.ShareRecord, <SidePanelShareRecordPage />],
  [SidePanelPages.ShareWorkflow, <SidePanelShareWorkflowPage />],
  [SidePanelPages.ShareAgent, <SidePanelShareAgentPage />],
  [SidePanelPages.ShareView, <SidePanelShareViewPage />],
  [SidePanelPages.ShareInboxChannel, <SidePanelShareInboxChannelPage />],
  [SidePanelPages.ChangeRecordAvatar, <SidePanelChangeRecordAvatarPage />],
  [SidePanelPages.SnoozeAiChat, <SidePanelSnoozeAiChatPage />],
  [SidePanelPages.AssignAiChat, <SidePanelAssignAiChatPage />],
  [SidePanelPages.AiChatParticipants, <SidePanelAiChatParticipantsPage />],
  [
    SidePanelPages.AddAiChatParticipants,
    <SidePanelAddAiChatParticipantsPage />,
  ],
  [SidePanelPages.MoveAiChatToChannel, <SidePanelMoveAiChatToChannelPage />],
  [SidePanelPages.LinkAiChatToRecords, <SidePanelLinkAiChatToRecordsPage />],
  [SidePanelPages.AiChatToolCall, <SidePanelAiChatToolCallPage />],
  [SidePanelPages.AiChatPromptDetails, <SidePanelAiChatPromptDetailsPage />],
  [SidePanelPages.EditColumn, <SidePanelEditColumnPage />],
  [
    SidePanelPages.NavigationMenuItemVisibility,
    <SidePanelNavigationMenuItemVisibilityPage />,
  ],
]);
