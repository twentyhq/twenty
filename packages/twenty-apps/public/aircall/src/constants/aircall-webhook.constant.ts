export const AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER = 'connectionId';
export const AIRCALL_WEBHOOK_SETUP_QUERY_PARAMETER = 'setupId';

// call.comm_assets_generated brings the call again when its recording was not ready in call.ended
export const AIRCALL_WEBHOOK_EVENTS = [
  'call.ended',
  'call.comm_assets_generated',
];
