export const getTelegramConnectionKvKey = ({
  kind,
  connectedAccountId,
}: {
  kind:
    | 'settings'
    | 'history-import'
    | 'bot-user'
    | 'history-attachment-downloads-paused-until';
  connectedAccountId: string;
}): string => `telegram-${kind}:${connectedAccountId}`;
