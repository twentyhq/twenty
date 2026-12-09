export const getLinkedinConnectionKvKey = ({
  kind,
  connectedAccountId,
}: {
  kind: 'settings' | 'history-import' | 'recipient-options';
  connectedAccountId: string;
}): string => `linkedin-${kind}:${connectedAccountId}`;
