export const getMessengerConnectionKvKey = ({
  kind,
  connectedAccountId,
}: {
  kind: 'settings' | 'history-import' | 'history-attachment-downloads';
  connectedAccountId: string;
}): string => `messenger-${kind}:${connectedAccountId}`;
