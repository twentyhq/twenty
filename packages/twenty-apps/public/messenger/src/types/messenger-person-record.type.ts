export type MessengerPersonRecord = {
  id: string;
  messengerProfile?: {
    primaryLinkUrl?: string | null;
    secondaryLinks?: { url?: string | null }[] | null;
  } | null;
};
