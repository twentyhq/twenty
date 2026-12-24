export type GoogleChatEventHandlerResult = {
  outcome:
    | 'SKIPPED'
    | 'WELCOMED'
    | 'SPACE_FORGOTTEN'
    | 'STOP_REQUESTED'
    | 'HELPED'
    | 'DOMAIN_CONNECTED'
    | 'DOMAIN_CONFLICT'
    | 'CONNECT_CODE_INVALID'
    | 'NO_MATCHING_MEMBER'
    | 'UNSUPPORTED_MESSAGE'
    | 'LINK_PREVIEWED'
    | 'ANSWERED'
    | 'FAILED'
    | 'STILL_RUNNING';
};
