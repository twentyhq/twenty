export const getMessengerConnectionKvKey = ({
  kind,
  connectedAccountId,
}: {
  kind: 'settings' | 'history-import';
  connectedAccountId: string;
}): string => `messenger-${kind}:${connectedAccountId}`;
