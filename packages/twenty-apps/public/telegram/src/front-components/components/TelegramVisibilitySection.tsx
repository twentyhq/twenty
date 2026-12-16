import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';

import { TelegramVisibilityIcon } from 'src/front-components/components/TelegramVisibilityIcon';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';
import { type TelegramVisibility } from 'src/types/telegram-visibility.type';

type TelegramVisibilitySectionProps = {
  visibility: TelegramVisibility;
  onChange: (visibility: TelegramVisibility) => void;
};

export const TelegramVisibilitySection = ({
  visibility,
  onChange,
}: TelegramVisibilitySectionProps) => (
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
          cardMedia: <TelegramVisibilityIcon isBodyActive />,
          title: t('Everything'),
          description: t(
            'Messages and attachments will be shared with your team.',
          ),
        },
        {
          value: 'METADATA',
          cardMedia: <TelegramVisibilityIcon isBodyActive={false} />,
          title: t('Metadata'),
          description: t(
            'Timestamp and participants will be shared with your team.',
          ),
        },
      ]}
    />
  </Section.Root>
);
