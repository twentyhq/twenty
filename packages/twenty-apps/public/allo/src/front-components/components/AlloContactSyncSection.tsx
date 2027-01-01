import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';
import { IconRefresh } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';

import { SettingsOptionCardContentSwitch } from 'src/front-components/components/SettingsOptionCardContentSwitch';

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
    <Card.Root fullWidth>
      <SettingsOptionCardContentSwitch
        Icon={IconRefresh}
        title={t('Sync contacts')}
        description={t(
          'Send everyone with a phone number, and keep them updated. This overwrites Allo contacts with the same number.',
        )}
        checked={isContactSyncEnabled}
        onChange={onChange}
      />
    </Card.Root>
  </Section.Root>
);
