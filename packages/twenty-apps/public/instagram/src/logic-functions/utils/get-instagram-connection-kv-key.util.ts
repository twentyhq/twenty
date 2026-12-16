export const getInstagramConnectionKvKey = ({
  kind,
  connectedAccountId,
}: {
  kind: 'settings' | 'history-import';
  connectedAccountId: string;
}): string => `instagram-${kind}:${connectedAccountId}`;
