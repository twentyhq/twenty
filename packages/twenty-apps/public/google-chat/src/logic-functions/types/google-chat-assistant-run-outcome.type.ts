export type GoogleChatAssistantRunOutcome =
  | { status: 'RUNNING' }
  | { status: 'COMPLETED'; responseText: string }
  | { status: 'FAILED'; errorMessage: string };
