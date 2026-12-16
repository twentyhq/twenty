import { useTranslate } from 'twenty-sdk/front-component';
import { Callout, Section } from 'twenty-ui/components';
import { type IconComponent } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';

import { SettingsOptionCardContentSwitch } from 'src/front-components/components/SettingsOptionCardContentSwitch';

type FeatureSettingsSectionProps = {
  Icon: IconComponent;
  title: string;
  label: string;
  description: string;
  isEnabled: boolean;
  isSaving: boolean;
  hasSaveError: boolean;
  onChange: (isEnabled: boolean) => void;
};

export const FeatureSettingsSection = ({
  Icon,
  title,
  label,
  description,
  isEnabled,
  isSaving,
  hasSaveError,
  onChange,
}: FeatureSettingsSectionProps) => {
  const { t } = useTranslate();

  return (
    <Section.Root aria-label={title}>
      <Section.Header title={title} />
      <Card.Root>
        <SettingsOptionCardContentSwitch
          Icon={Icon}
          title={label}
          description={description}
          checked={isEnabled}
          disabled={isSaving}
          onChange={onChange}
        />
      </Card.Root>
      {hasSaveError && (
        <Callout
          role="alert"
          status="error"
          title={t('Could not save this setting. Please try again.')}
        />
      )}
    </Section.Root>
  );
};
