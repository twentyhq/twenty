export const getMessengerConnectionKvKey = ({
  kind,
  connectedAccountId,
}: {
  kind:
    | 'settings'
    | 'history-import'
    | 'history-attachment-downloads-paused-until';
  connectedAccountId: string;
}): string => `messenger-${kind}:${connectedAccountId}`;
