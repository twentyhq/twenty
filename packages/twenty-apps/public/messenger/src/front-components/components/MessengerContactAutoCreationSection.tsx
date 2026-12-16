import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';

import { MessengerContactAutoCreationIcon } from 'src/front-components/components/MessengerContactAutoCreationIcon';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';
import { type MessengerContactAutoCreationPolicy } from 'src/types/messenger-contact-auto-creation-policy.type';

type MessengerContactAutoCreationSectionProps = {
  policy: MessengerContactAutoCreationPolicy;
  onChange: (policy: MessengerContactAutoCreationPolicy) => void;
};

export const MessengerContactAutoCreationSection = ({
  policy,
  onChange,
}: MessengerContactAutoCreationSectionProps) => (
  <Section.Root>
    <Section.Header
      title={t('Contact auto-creation')}
      description={t(
        'Automatically create People records for the Messenger accounts you chat with',
      )}
    />
    <SettingsRadioCard
      value={policy}
      onChange={onChange}
      options={[
        {
          value: 'SENT_AND_RECEIVED',
          cardMedia: (
            <MessengerContactAutoCreationIcon isSentActive isReceivedActive />
          ),
          title: t('Sent and Received'),
          description: t('People I’ve messaged and received messages from.'),
        },
        {
          value: 'SENT',
          cardMedia: (
            <MessengerContactAutoCreationIcon
              isSentActive
              isReceivedActive={false}
            />
          ),
          title: t('Sent'),
          description: t('People I’ve messaged.'),
        },
        {
          value: 'NONE',
          cardMedia: (
            <MessengerContactAutoCreationIcon
              isSentActive={false}
              isReceivedActive={false}
            />
          ),
          title: t('None'),
          description: t('Don’t auto-create contacts.'),
        },
      ]}
    />
  </Section.Root>
);
