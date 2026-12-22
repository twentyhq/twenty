type FullName = { firstName?: string | null; lastName?: string | null };

export type GoogleChatLinkPreviewRecord = {
  name?: string | FullName | null;
  jobTitle?: string | null;
  emails?: { primaryEmail?: string | null } | null;
  company?: { name?: string | null } | null;
  domainName?: { primaryLinkUrl?: string | null } | null;
  address?: { addressCity?: string | null } | null;
  accountOwner?: { name?: FullName | null } | null;
  stage?: string | null;
  amount?: {
    amountMicros?: number | null;
    currencyCode?: string | null;
  } | null;
  closeDate?: string | null;
};
