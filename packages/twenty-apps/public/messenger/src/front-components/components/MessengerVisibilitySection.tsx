import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';

import { MessengerVisibilityIcon } from 'src/front-components/components/MessengerVisibilityIcon';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';
import { type MessengerVisibility } from 'src/types/messenger-visibility.type';

type MessengerVisibilitySectionProps = {
  visibility: MessengerVisibility;
  onChange: (visibility: MessengerVisibility) => void;
};

export const MessengerVisibilitySection = ({
  visibility,
  onChange,
}: MessengerVisibilitySectionProps) => (
  <Section.Root>
    <Section.Header
      title={t('Visibility')}
      description={t(
        'Specify which part of your conversations other users can see',
      )}
    />
    <SettingsRadioCard
      value={visibility}
      onChange={onChange}
      options={[
        {
          value: 'SHARE_EVERYTHING',
          cardMedia: <MessengerVisibilityIcon isBodyActive />,
          title: t('Everything'),
          description: t(
            'Messages and attachments will be shared with your team.',
          ),
        },
        {
          value: 'METADATA',
          cardMedia: <MessengerVisibilityIcon isBodyActive={false} />,
          title: t('Metadata'),
          description: t(
            'Timestamp and participants will be shared with your team.',
          ),
        },
      ]}
    />
  </Section.Root>
);
