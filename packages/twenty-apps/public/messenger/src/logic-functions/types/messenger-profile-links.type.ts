export type MessengerProfileLinks = {
  primaryLinkUrl?: string | null;
  primaryLinkLabel?: string | null;
  secondaryLinks?: { url?: string | null; label?: string | null }[] | null;
};
