import { SettingsLogicFunctionTriggerPayloadFormat } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionTriggerPayloadFormat';
import { type TriggerCronSettings } from '@/triggers/types/TriggerSettings';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledHint = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
  margin-top: ${themeCssVariables.spacing[2]};
`;

type SettingsLogicFunctionCronTriggerFieldsProps = {
  triggerId: string;
  settings: TriggerCronSettings;
  onChange: (settings: TriggerCronSettings) => void;
  readonly: boolean;
};

export const SettingsLogicFunctionCronTriggerFields = ({
  triggerId,
  settings,
  onChange,
  readonly,
}: SettingsLogicFunctionCronTriggerFieldsProps) => {
  const { t } = useLingui();

  return (
    <>
      <SettingsTextInput
        instanceId={`logic-function-cron-trigger-pattern-${triggerId}`}
        label={t`Expression`}
        placeholder="0 */1 * * *"
        value={settings.pattern}
        onChange={(pattern: string) => onChange({ ...settings, pattern })}
        readOnly={readonly}
        fullWidth
      />
      <StyledHint>
        {t`Format: [Minute] [Hour] [Day of Month] [Month] [Day of Week]`}
      </StyledHint>
      <SettingsLogicFunctionTriggerPayloadFormat
        payload={{}}
        hint={t`Cron triggers pass no payload — the handler is called with an empty object.`}
      />
    </>
  );
};
