import { LogicFunctionTriggerSection } from '@/logic-functions/components/triggers/LogicFunctionTriggerSection';
import { useLingui } from '@lingui/react/macro';
import { type ToolTriggerSettings } from 'twenty-shared/application';
import { DEFAULT_TOOL_INPUT_SCHEMA } from 'twenty-shared/logic-function';
import { isDefined } from 'twenty-shared/utils';
import { SettingsToolParameterTable } from '@/settings/ai/components/SettingsToolParameterTable';

const DEFAULT_TOOL_TRIGGER_SETTINGS: ToolTriggerSettings = {
  inputSchema: DEFAULT_TOOL_INPUT_SCHEMA,
};

type ToolInputSchema = {
  properties?: Record<string, unknown>;
  required?: string[];
};

type LogicFunctionToolTriggerSectionProps = {
  value: ToolTriggerSettings | null;
  onChange: (value: ToolTriggerSettings | null) => void;
  readonly: boolean;
};

export const LogicFunctionToolTriggerSection = ({
  value,
  onChange,
  readonly,
}: LogicFunctionToolTriggerSectionProps) => {
  const { t } = useLingui();

  const schema = (value?.inputSchema as ToolInputSchema | undefined) ?? {};
  const schemaProperties = isDefined(schema.properties)
    ? (schema.properties as Record<
        string,
        { type?: string; description?: string; format?: string }
      >)
    : {};

  return (
    <LogicFunctionTriggerSection
      title={t`AI tool`}
      description={t`Exposes the function as a tool that AI agents can call`}
      enabled={isDefined(value)}
      onEnabledChange={(checked) =>
        onChange(checked ? DEFAULT_TOOL_TRIGGER_SETTINGS : null)
      }
      readonly={readonly}
    >
      <SettingsToolParameterTable
        schemaProperties={schemaProperties}
        requiredFields={schema.required}
      />
    </LogicFunctionTriggerSection>
  );
};
