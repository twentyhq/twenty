export type GoogleChatEventHandlerResult = {
  outcome:
    | 'SKIPPED'
    | 'WELCOMED'
    | 'SPACE_FORGOTTEN'
    | 'HELPED'
    | 'DOMAIN_CONNECTED'
    | 'DOMAIN_CONFLICT'
    | 'CONNECT_CODE_INVALID'
    | 'NO_MATCHING_MEMBER'
    | 'UNSUPPORTED_MESSAGE'
    | 'ANSWERED'
    | 'FAILED'
    | 'STILL_RUNNING';
};
