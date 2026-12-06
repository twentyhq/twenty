// Recipient links (unsubscribe, tracking) for mail that no emailing domain
// carries are served from the server's own host.
export const getServerRecipientLinksBaseUrl = (serverUrl: string): string =>
  new URL(serverUrl).origin;
