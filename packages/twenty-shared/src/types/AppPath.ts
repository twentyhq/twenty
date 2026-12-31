export enum AppPath {
  Verify = '/verify',
  VerifyEmail = '/verify-email',
  SignInUp = '/welcome',
  Invite = '/invite/:workspaceInviteHash',
  ResetPassword = '/reset-password/:passwordResetToken',

  WorkspaceActivation = '/workspace-activation',
  CreateProfile = '/create/profile',
  SyncEmails = '/sync/emails',
  InviteTeam = '/invite-team',
  PlanRequired = '/plan-required',
  PlanRequiredSuccess = '/plan-required/payment-success',
  BookCall = '/book-call',

  FrontComponentPreview = '/component-preview/:draftId',
  AiChat = '/chat/:threadId?',
  AiChatInbox = '/inbox/:threadId?',
  GettingStarted = '/getting-started',
  Index = '/',
  // Mobile only: the navigation menu is a page there rather than a drawer.
  Home = '/home',
  TasksPage = '/objects/tasks',
  OpportunitiesPage = '/objects/opportunities',

  RecordIndexPage = '/objects/:objectNamePlural',
  RecordShowPage = '/object/:objectNameSingular/:objectRecordId',
  PageLayoutPage = '/page/:pageLayoutId',
  WorkflowIndexPage = '/workflows',
  WorkflowCoreShowPage = '/workflow/:coreWorkflowId',
  AgentIndexPage = '/agents',
  AgentShowPage = '/agent/:agentId',
  LogicFunctionIndexPage = '/functions',
  LogicFunctionShowPage = '/function/:logicFunctionId',
  // `/webhooks` is served by the API
  WebhookIndexPage = '/outgoing-webhooks',
  WebhookNewPage = '/outgoing-webhooks/new',
  WebhookShowPage = '/outgoing-webhook/:webhookId',

  Settings = `settings`,
  SettingsCatchAll = `/${Settings}/*`,
  Developers = `developers`,
  DevelopersCatchAll = `/${Developers}/*`,

  Authorize = '/authorize',

  // Deep link for twenty.com/dpa → in-app DPA generator (login-gated redirect).
  Dpa = '/dpa',

  NotFoundWildcard = '*',
  NotFound = '/not-found',
}
