import { MESSAGING_GMAIL_GROUP_EMAIL_CATEGORY_LABEL } from 'src/modules/messaging/message-import-manager/drivers/gmail/constants/messaging-gmail-group-email-category-label.constant';

export const computeGmailExcludedLabels = ({
  excludedLabels,
  excludeGroupEmails,
}: {
  excludedLabels: string[];
  excludeGroupEmails: boolean;
}): string[] =>
  excludeGroupEmails
    ? excludedLabels
    : excludedLabels.filter(
        (labelId) => labelId !== MESSAGING_GMAIL_GROUP_EMAIL_CATEGORY_LABEL,
      );
