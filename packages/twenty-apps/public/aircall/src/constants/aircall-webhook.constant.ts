export const AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER = 'connectionId';
export const AIRCALL_WEBHOOK_SETUP_QUERY_PARAMETER = 'setupId';

export const AIRCALL_CALL_CREATED_EVENT = 'call.created';
export const AIRCALL_TRANSCRIPTION_CREATED_EVENT = 'transcription.created';
export const AIRCALL_SUMMARY_CREATED_EVENT = 'summary.created';

// call.comm_assets_generated brings the call again when its recording was not ready in call.ended
export const AIRCALL_WEBHOOK_EVENTS = [
  AIRCALL_CALL_CREATED_EVENT,
  'call.ended',
  'call.comm_assets_generated',
  AIRCALL_TRANSCRIPTION_CREATED_EVENT,
  AIRCALL_SUMMARY_CREATED_EVENT,
];
