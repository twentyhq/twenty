export type InstagramPersonRecord = {
  id: string;
  instagramProfile?: {
    primaryLinkUrl?: string | null;
    secondaryLinks?: { url?: string | null }[] | null;
  } | null;
};
