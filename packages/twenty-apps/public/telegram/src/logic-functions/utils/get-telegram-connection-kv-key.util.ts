export const getTelegramConnectionKvKey = ({
  kind,
  connectedAccountId,
}: {
  kind: 'settings' | 'history-import' | 'bot-user';
  connectedAccountId: string;
}): string => `telegram-${kind}:${connectedAccountId}`;
