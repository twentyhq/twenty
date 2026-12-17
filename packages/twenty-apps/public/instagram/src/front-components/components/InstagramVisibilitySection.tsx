import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';

import { InstagramVisibilityIcon } from 'src/front-components/components/InstagramVisibilityIcon';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';
import { type InstagramVisibility } from 'src/types/instagram-visibility.type';

type InstagramVisibilitySectionProps = {
  visibility: InstagramVisibility;
  onChange: (visibility: InstagramVisibility) => void;
};

export const InstagramVisibilitySection = ({
  visibility,
  onChange,
}: InstagramVisibilitySectionProps) => (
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
          cardMedia: <InstagramVisibilityIcon isBodyActive />,
          title: t('Everything'),
          description: t(
            'Messages and attachments will be shared with your team.',
          ),
        },
        {
          value: 'METADATA',
          cardMedia: <InstagramVisibilityIcon isBodyActive={false} />,
          title: t('Metadata'),
          description: t(
            'Timestamp and participants will be shared with your team.',
          ),
        },
      ]}
    />
  </Section.Root>
);
