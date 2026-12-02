export type EmailContact = {
  displayName: string;
  emailAddress: string;
};

export type OpenEmail = {
  id: string;
  subject: string;
  from: EmailContact | null;
  to: EmailContact[];
  cc: EmailContact[];
  createdAt: string | null;
  bodyExcerpt: string | null;
  isBodyTruncated: boolean;
  isDraft: boolean;
};
