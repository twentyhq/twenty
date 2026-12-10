export const getLinkedinConnectionKvKey = ({
  kind,
  connectedAccountId,
}: {
  kind:
    | 'settings'
    | 'history-import'
    | 'recipient-options'
    | 'sales-lead-list-options'
    | 'sales-account-list-options';
  connectedAccountId: string;
}): string => `linkedin-${kind}:${connectedAccountId}`;
