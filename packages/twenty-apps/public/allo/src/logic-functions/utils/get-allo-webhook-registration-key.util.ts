export const getAlloWebhookRegistrationKey = (
  connectedAccountId: string,
): string => `allo-webhook:${connectedAccountId}`;
