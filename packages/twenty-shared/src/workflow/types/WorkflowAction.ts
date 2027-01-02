import { type z } from 'zod';

import { type workflowActionSchema } from '@/workflow/schemas/workflow-action-schema';

export type WorkflowAction = z.infer<typeof workflowActionSchema>;

type WorkflowActionOfType<TType extends WorkflowAction['type']> = Extract<
  WorkflowAction,
  { type: TType }
>;

export type WorkflowCodeAction = WorkflowActionOfType<'CODE'>;
export type WorkflowLogicFunctionAction =
  WorkflowActionOfType<'LOGIC_FUNCTION'>;
export type WorkflowMcpToolAction = WorkflowActionOfType<'MCP_TOOL'>;
export type WorkflowSendEmailAction = WorkflowActionOfType<'SEND_EMAIL'>;
export type WorkflowDraftEmailAction = WorkflowActionOfType<'DRAFT_EMAIL'>;
export type WorkflowSendChatMessageAction =
  WorkflowActionOfType<'SEND_CHAT_MESSAGE'>;
export type WorkflowCreateCalendarEventAction =
  WorkflowActionOfType<'CREATE_CALENDAR_EVENT'>;
export type WorkflowCreateRecordAction = WorkflowActionOfType<'CREATE_RECORD'>;
export type WorkflowUpdateRecordAction = WorkflowActionOfType<'UPDATE_RECORD'>;
export type WorkflowDeleteRecordAction = WorkflowActionOfType<'DELETE_RECORD'>;
export type WorkflowUpsertRecordAction = WorkflowActionOfType<'UPSERT_RECORD'>;
export type WorkflowFindRecordsAction = WorkflowActionOfType<'FIND_RECORDS'>;
export type WorkflowPickRecordAction = WorkflowActionOfType<'PICK_RECORD'>;
export type WorkflowFormAction = WorkflowActionOfType<'FORM'>;
export type WorkflowFilterAction = WorkflowActionOfType<'FILTER'>;
export type WorkflowIfElseAction = WorkflowActionOfType<'IF_ELSE'>;
export type WorkflowHttpRequestAction = WorkflowActionOfType<'HTTP_REQUEST'>;
export type WorkflowAiAgentAction = WorkflowActionOfType<'AI_AGENT'>;
export type WorkflowClassifyAction = WorkflowActionOfType<'CLASSIFY'>;
export type WorkflowIteratorAction = WorkflowActionOfType<'ITERATOR'>;
export type WorkflowEmptyAction = WorkflowActionOfType<'EMPTY'>;
export type WorkflowDelayAction = WorkflowActionOfType<'DELAY'>;
export type WorkflowWaitForEventAction = WorkflowActionOfType<'WAIT_FOR_EVENT'>;
