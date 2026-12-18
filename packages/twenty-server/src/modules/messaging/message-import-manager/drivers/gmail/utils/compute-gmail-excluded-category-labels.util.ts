import { MESSAGING_GMAIL_EXCLUDED_CATEGORY_LABELS } from 'src/modules/messaging/message-import-manager/drivers/gmail/constants/messaging-gmail-excluded-category-labels.constant';
import { MESSAGING_GMAIL_GROUP_EMAIL_CATEGORY_LABEL } from 'src/modules/messaging/message-import-manager/drivers/gmail/constants/messaging-gmail-group-email-category-label.constant';

export const computeGmailExcludedCategoryLabels = (
  excludeGroupEmails: boolean,
): string[] =>
  excludeGroupEmails
    ? MESSAGING_GMAIL_EXCLUDED_CATEGORY_LABELS
    : MESSAGING_GMAIL_EXCLUDED_CATEGORY_LABELS.filter(
        (labelId) => labelId !== MESSAGING_GMAIL_GROUP_EMAIL_CATEGORY_LABEL,
      );
