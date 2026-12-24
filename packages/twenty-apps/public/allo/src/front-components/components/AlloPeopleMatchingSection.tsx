import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';
import { IconId, IconPhone } from 'twenty-ui/icon';

import { StyledSettingsCardIcon } from 'src/front-components/components/SettingsCardContentBase';
import { SettingsOptionIconCustomizer } from 'src/front-components/components/SettingsOptionIconCustomizer';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';

type AlloPeopleMatchingSectionProps = {
  isNameMatchingEnabled: boolean;
  onChange: (isNameMatchingEnabled: boolean) => void;
};

export const AlloPeopleMatchingSection = ({
  isNameMatchingEnabled,
  onChange,
}: AlloPeopleMatchingSectionProps) => (
  <Section.Root>
    <Section.Header
      title={t('People matching')}
      description={t('How Twenty finds the person behind a phone number')}
    />
    <SettingsRadioCard
      value={isNameMatchingEnabled ? 'PHONE_THEN_NAME' : 'PHONE'}
      onChange={(value) => onChange(value === 'PHONE_THEN_NAME')}
      options={[
        {
          value: 'PHONE',
          cardMedia: (
            <StyledSettingsCardIcon>
              <SettingsOptionIconCustomizer Icon={IconPhone} />
            </StyledSettingsCardIcon>
          ),
          title: t('Phone number'),
          description: t('Match the number against the phones on People.'),
        },
        {
          value: 'PHONE_THEN_NAME',
          cardMedia: (
            <StyledSettingsCardIcon>
              <SettingsOptionIconCustomizer Icon={IconId} />
            </StyledSettingsCardIcon>
          ),
          title: t('Phone number, then name'),
          description: t(
            'Otherwise add the number to the only person with the same first and last name and no phone.',
          ),
        },
      ]}
    />
  </Section.Root>
);
