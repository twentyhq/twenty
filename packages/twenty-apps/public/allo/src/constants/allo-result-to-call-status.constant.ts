import { type CallStatus } from 'src/logic-functions/types/call-sync-fields.type';

export const ALLO_RESULT_TO_CALL_STATUS: Record<string, CallStatus> = {
  ANSWERED: 'ANSWERED',
  VOICEMAIL: 'VOICEMAIL',
  TRANSFERRED_AI: 'ANSWERED',
  TRANSFERRED_EXTERNAL: 'ANSWERED',
  RECEIVED: 'NO_ANSWER',
  CLOSED: 'NO_ANSWER',
  BLOCKED: 'FAILED',
  FAILED: 'FAILED',
  FAILED_EXTERNAL: 'FAILED',
};
