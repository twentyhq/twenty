import { type LogicFunctionFormValues } from '@/logic-functions/hooks/useLogicFunctionUpdateFormState';
import { SettingsLogicFunctionTestFields } from '@/settings/logic-functions/components/SettingsLogicFunctionTestFields';
import { useLingui } from '@lingui/react/macro';
import { Section } from 'twenty-ui/components/layout';
import { IconPlayerPlay } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

export const SettingsLogicFunctionTestTab = ({
  handleExecute,
  logicFunctionId,
  formValues,
  isTesting = false,
}: {
  handleExecute: () => void;
  logicFunctionId: string;
  formValues: LogicFunctionFormValues;
  isTesting?: boolean;
}) => {
  const { t } = useLingui();

  return (
    <Section.Root>
      <Section.Header
        title={t`Test your function`}
        description={t`Insert a JSON input, then press "Run Function".`}
      />
      <SettingsLogicFunctionTestFields
        logicFunctionId={logicFunctionId}
        toolTriggerSettings={formValues.toolTriggerSettings}
        isTesting={isTesting}
        inputHeaderAction={
          <Button
            size="sm"
            startIcon={<IconPlayerPlay />}
            onClick={handleExecute}
            disabled={isTesting}
            variant="solid"
            color="accent"
          >{t`Run Function`}</Button>
        }
      />
    </Section.Root>
  );
};
