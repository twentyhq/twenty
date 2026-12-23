import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';
import { IconCircleOff, IconRefresh } from 'twenty-ui/icon';

import { StyledSettingsCardIcon } from 'src/front-components/components/SettingsCardContentBase';
import { SettingsOptionIconCustomizer } from 'src/front-components/components/SettingsOptionIconCustomizer';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';

type AlloContactSyncSectionProps = {
  isContactSyncEnabled: boolean;
  onChange: (isContactSyncEnabled: boolean) => void;
};

export const AlloContactSyncSection = ({
  isContactSyncEnabled,
  onChange,
}: AlloContactSyncSectionProps) => (
  <Section.Root>
    <Section.Header
      title={t('Contact sync to Allo')}
      description={t(
        "Send your people and companies to Allo, so it shows who's calling.",
      )}
    />
    <SettingsRadioCard
      value={isContactSyncEnabled ? 'ON' : 'OFF'}
      onChange={(value) => onChange(value === 'ON')}
      options={[
        {
          value: 'OFF',
          cardMedia: (
            <StyledSettingsCardIcon>
              <SettingsOptionIconCustomizer Icon={IconCircleOff} />
            </StyledSettingsCardIcon>
          ),
          title: t('Off'),
          description: t('Nothing is sent to Allo.'),
        },
        {
          value: 'ON',
          cardMedia: (
            <StyledSettingsCardIcon>
              <SettingsOptionIconCustomizer Icon={IconRefresh} />
            </StyledSettingsCardIcon>
          ),
          title: t('On'),
          description: t(
            'Send everyone with a phone number now, and keep them updated. This overwrites Allo contacts with the same number.',
          ),
        },
      ]}
    />
  </Section.Root>
);
