import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';

import { TelegramContactAutoCreationIcon } from 'src/front-components/components/TelegramContactAutoCreationIcon';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';
import { type TelegramContactAutoCreationPolicy } from 'src/types/telegram-contact-auto-creation-policy.type';

type TelegramContactAutoCreationSectionProps = {
  policy: TelegramContactAutoCreationPolicy;
  onChange: (policy: TelegramContactAutoCreationPolicy) => void;
};

export const TelegramContactAutoCreationSection = ({
  policy,
  onChange,
}: TelegramContactAutoCreationSectionProps) => (
  <Section.Root>
    <Section.Header
      title={t('Contact auto-creation')}
      description={t(
        'Automatically create People records for the Telegram users you chat with',
      )}
    />
    <SettingsRadioCard
      value={policy}
      onChange={onChange}
      options={[
        {
          value: 'SENT_AND_RECEIVED',
          cardMedia: (
            <TelegramContactAutoCreationIcon isSentActive isReceivedActive />
          ),
          title: t('Sent and Received'),
          description: t('People I’ve messaged and received messages from.'),
        },
        {
          value: 'SENT',
          cardMedia: (
            <TelegramContactAutoCreationIcon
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
            <TelegramContactAutoCreationIcon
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
