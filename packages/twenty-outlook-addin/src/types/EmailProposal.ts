export type EmailProposal = {
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  htmlBody: string;
  inReplyTo: string | null;
};
