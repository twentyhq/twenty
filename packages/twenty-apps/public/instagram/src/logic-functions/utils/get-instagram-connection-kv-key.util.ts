export const getInstagramConnectionKvKey = ({
  kind,
  connectedAccountId,
}: {
  kind:
    | 'settings'
    | 'history-import'
    | 'history-attachment-downloads-paused-until';
  connectedAccountId: string;
}): string => `instagram-${kind}:${connectedAccountId}`;
