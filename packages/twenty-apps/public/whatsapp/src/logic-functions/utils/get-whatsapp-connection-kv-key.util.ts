export const getWhatsappConnectionKvKey = ({
  kind,
  connectedAccountId,
}: {
  kind:
    | 'settings'
    | 'history-import'
    | 'history-attachment-downloads-paused-until';
  connectedAccountId: string;
}): string => `whatsapp-${kind}:${connectedAccountId}`;
