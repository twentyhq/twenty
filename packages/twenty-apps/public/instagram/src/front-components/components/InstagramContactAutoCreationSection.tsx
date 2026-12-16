import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';

import { InstagramContactAutoCreationIcon } from 'src/front-components/components/InstagramContactAutoCreationIcon';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';
import { type InstagramContactAutoCreationPolicy } from 'src/types/instagram-contact-auto-creation-policy.type';

type InstagramContactAutoCreationSectionProps = {
  policy: InstagramContactAutoCreationPolicy;
  onChange: (policy: InstagramContactAutoCreationPolicy) => void;
};

export const InstagramContactAutoCreationSection = ({
  policy,
  onChange,
}: InstagramContactAutoCreationSectionProps) => (
  <Section.Root>
    <Section.Header
      title={t('Contact auto-creation')}
      description={t(
        'Automatically create People records for the Instagram accounts you chat with',
      )}
    />
    <SettingsRadioCard
      value={policy}
      onChange={onChange}
      options={[
        {
          value: 'SENT_AND_RECEIVED',
          cardMedia: (
            <InstagramContactAutoCreationIcon isSentActive isReceivedActive />
          ),
          title: t('Sent and Received'),
          description: t('People I’ve messaged and received messages from.'),
        },
        {
          value: 'SENT',
          cardMedia: (
            <InstagramContactAutoCreationIcon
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
            <InstagramContactAutoCreationIcon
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
