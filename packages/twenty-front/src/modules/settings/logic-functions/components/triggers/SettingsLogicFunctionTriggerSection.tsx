import { type ReactNode } from 'react';
import { Section } from 'twenty-ui/components/layout';
import { Switch } from 'twenty-ui/primitives/input';

type SettingsLogicFunctionTriggerSectionProps = {
  title: string;
  description: string;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  readonly: boolean;
  children?: ReactNode;
};

export const SettingsLogicFunctionTriggerSection = ({
  title,
  description,
  enabled,
  onEnabledChange,
  readonly,
  children,
}: SettingsLogicFunctionTriggerSectionProps) => {
  if (readonly && !enabled) {
    return null;
  }

  return (
    <Section.Root>
      <Section.Header
        title={title}
        description={description}
        actions={
          !readonly && (
            <Switch
              aria-label={title}
              checked={enabled}
              onCheckedChange={onEnabledChange}
              size="sm"
            />
          )
        }
      />
      {enabled && children}
    </Section.Root>
  );
};
