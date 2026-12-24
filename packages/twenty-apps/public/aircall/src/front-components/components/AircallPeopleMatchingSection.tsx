import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';
import { IconId, IconPhone } from 'twenty-ui/icon';

import { SettingsCardIcon } from 'src/front-components/components/SettingsCardIcon';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';

type AircallPeopleMatchingSectionProps = {
  isNameMatchingEnabled: boolean;
  onChange: (isNameMatchingEnabled: boolean) => void;
};

export const AircallPeopleMatchingSection = ({
  isNameMatchingEnabled,
  onChange,
}: AircallPeopleMatchingSectionProps) => (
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
          cardMedia: <SettingsCardIcon Icon={IconPhone} />,
          title: t('Phone number'),
          description: t('Match the number against the phones on People.'),
        },
        {
          value: 'PHONE_THEN_NAME',
          cardMedia: <SettingsCardIcon Icon={IconId} />,
          title: t('Phone number, then name'),
          description: t(
            'Otherwise add the number to the only person with the same first and last name and no phone.',
          ),
        },
      ]}
    />
  </Section.Root>
);
