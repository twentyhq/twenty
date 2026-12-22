import { isNonEmptyString, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type GoogleChatLinkPreviewRecord } from 'src/logic-functions/types/google-chat-link-preview-record.type';
import { type GoogleChatRecordCard } from 'src/logic-functions/types/google-chat-record-card.type';
import { type GoogleChatRecordLink } from 'src/logic-functions/types/google-chat-record-link.type';

const OBJECT_LABELS: Record<
  GoogleChatRecordLink['objectNameSingular'],
  string
> = { person: 'Person', company: 'Company', opportunity: 'Opportunity' };

const formatName = (name: GoogleChatLinkPreviewRecord['name']) =>
  isString(name)
    ? name
    : [name?.firstName, name?.lastName].filter(isNonEmptyString).join(' ');

const formatAmount = (amount: GoogleChatLinkPreviewRecord['amount']) =>
  isDefined(amount?.amountMicros)
    ? `${amount.amountMicros / 1_000_000} ${amount.currencyCode ?? ''}`.trim()
    : undefined;

const formatOption = (option: string | null | undefined) =>
  isNonEmptyString(option)
    ? `${option[0]}${option.slice(1).toLowerCase().replace(/_/g, ' ')}`
    : undefined;

// Card text renders a subset of HTML
const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const buildGoogleChatRecordCard = ({
  recordLink,
  record,
}: {
  recordLink: Pick<GoogleChatRecordLink, 'objectNameSingular' | 'url'>;
  record: GoogleChatLinkPreviewRecord;
}): GoogleChatRecordCard | undefined => {
  const title = formatName(record.name);

  if (!isNonEmptyString(title)) {
    return undefined;
  }

  const fields = [
    ['Job title', record.jobTitle],
    ['Email', record.emails?.primaryEmail],
    ['Stage', formatOption(record.stage)],
    ['Amount', formatAmount(record.amount)],
    ['Close date', record.closeDate?.slice(0, 10)],
    ['Company', record.company?.name],
    ['Domain', record.domainName?.primaryLinkUrl],
    ['City', record.address?.addressCity],
    ['Account owner', formatName(record.accountOwner?.name)],
  ] as const;

  return {
    cardId: 'twenty-record',
    card: {
      header: {
        title,
        subtitle: OBJECT_LABELS[recordLink.objectNameSingular],
      },
      sections: [
        {
          widgets: [
            ...fields.flatMap(([topLabel, text]) =>
              isNonEmptyString(text)
                ? [{ decoratedText: { topLabel, text: escapeHtml(text) } }]
                : [],
            ),
            {
              buttonList: {
                buttons: [
                  {
                    text: 'Open in Twenty',
                    onClick: { openLink: { url: recordLink.url } },
                  },
                ],
              },
            },
          ],
        },
      ],
    },
  };
};
