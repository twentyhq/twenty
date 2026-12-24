import { type GoogleChatRecordCard } from 'src/logic-functions/types/google-chat-record-card.type';
import { type GoogleChatRecordLink } from 'src/logic-functions/types/google-chat-record-link.type';

const OBJECT_LABELS: Record<
  GoogleChatRecordLink['objectNameSingular'],
  string
> = { person: 'Person', company: 'Company', opportunity: 'Opportunity' };

// Shows nothing of the record: the app cannot read it with the permissions of the member who pasted the link
export const buildGoogleChatRecordCard = ({
  objectNameSingular,
  url,
}: Pick<
  GoogleChatRecordLink,
  'objectNameSingular' | 'url'
>): GoogleChatRecordCard => ({
  cardId: 'twenty-record',
  card: {
    header: { title: OBJECT_LABELS[objectNameSingular], subtitle: 'Twenty' },
    sections: [
      {
        widgets: [
          {
            buttonList: {
              buttons: [
                { text: 'Open in Twenty', onClick: { openLink: { url } } },
              ],
            },
          },
        ],
      },
    ],
  },
});
