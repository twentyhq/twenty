import { LogicFunctionExecutionResult } from '@/logic-functions/components/LogicFunctionExecutionResult';
import { LogicFunctionLogs } from '@/logic-functions/components/LogicFunctionLogs';
import { type LogicFunctionFormValues } from '@/logic-functions/hooks/useLogicFunctionUpdateFormState';
import { useExecuteLogicFunction } from '@/logic-functions/hooks/useExecuteLogicFunction';
import { buildToolPayloadFromSchema } from '@/settings/logic-functions/utils/buildToolPayloadFromSchema';
import { useBuildTriggerSamplePayload } from '@/triggers/hooks/useBuildTriggerSamplePayload';
import { useGetTriggerDescription } from '@/triggers/hooks/useGetTriggerDescription';
import { useTriggersOfTarget } from '@/triggers/hooks/useTriggersOfTarget';
import { getTriggerTypeLabelAndIcon } from '@/triggers/utils/getTriggerTypeLabelAndIcon';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode, useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { CodeEditor, CodeEditorHeader } from 'twenty-ui/components/code-editor';
import { type IconComponent, IconTool } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

type SampleInput = {
  id: string;
  label: string;
  Icon: IconComponent;
  payload: object;
};

const StyledInputsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledCodeEditorContainer = styled.div`
  display: flex;
  flex-direction: column;
`;

const StyledTriggerButtonRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledTriggerLabel = styled.span`
  color: ${themeCssVariables.font.color.light};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.semiBold};
`;

export const SettingsLogicFunctionTestFields = ({
  logicFunctionId,
  toolTriggerSettings,
  isTesting = false,
  inputHeaderAction,
}: {
  logicFunctionId: string;
  toolTriggerSettings?: LogicFunctionFormValues['toolTriggerSettings'];
  isTesting?: boolean;
  inputHeaderAction?: ReactNode;
}) => {
  const { t } = useLingui();
  // reformatting the parsed input on every keystroke would move the caret
  const [draftInput, setDraftInput] = useState<string>();

  const { updateLogicFunctionInput, logicFunctionTestData } =
    useExecuteLogicFunction({
      logicFunctionId,
    });

  const { triggers } = useTriggersOfTarget({ logicFunctionId });
  const { buildTriggerSamplePayload } = useBuildTriggerSamplePayload();
  const { getTriggerDescription } = useGetTriggerDescription();
  const { getIcon } = useIcons();

  const triggerSampleInputs = triggers.flatMap<SampleInput>((trigger) => {
    const payload = buildTriggerSamplePayload(trigger.settings);

    if (!isDefined(payload)) {
      return [];
    }

    const { label, icon } = getTriggerTypeLabelAndIcon(trigger);

    return [
      {
        id: trigger.id,
        label: `${label} · ${getTriggerDescription({ ...trigger, isActive: true })}`,
        Icon: getIcon(icon),
        payload,
      },
    ];
  });

  const toolSampleInputs: SampleInput[] = isDefined(toolTriggerSettings)
    ? [
        {
          id: 'tool',
          label: t`AI tool`,
          Icon: IconTool,
          payload: buildToolPayloadFromSchema(toolTriggerSettings.inputSchema),
        },
      ]
    : [];

  const sampleInputs = [...triggerSampleInputs, ...toolSampleInputs];

  const onChange = (value: string | undefined) => {
    if (!isDefined(value)) {
      return;
    }

    setDraftInput(value);

    try {
      updateLogicFunctionInput(JSON.parse(value));
    } catch {
      // ignore invalid JSON while user is still typing
    }
  };

  const fillSamplePayload = (payload: object) => {
    setDraftInput(undefined);
    updateLogicFunctionInput(payload);
  };

  return (
    <StyledInputsContainer>
      {isNonEmptyArray(sampleInputs) && (
        <div>
          <StyledTriggerLabel>{t`Fill with sample input from`}</StyledTriggerLabel>
          <StyledTriggerButtonRow>
            {sampleInputs.map(({ id, label, Icon, payload }) => (
              <Button
                key={id}
                startIcon={<Icon />}
                size="sm"
                onClick={() => fillSamplePayload(payload)}
                variant="outline"
              >
                {label}
              </Button>
            ))}
          </StyledTriggerButtonRow>
        </div>
      )}
      <StyledCodeEditorContainer>
        <CodeEditorHeader title={t`Input`} endElement={inputHeaderAction} />
        <CodeEditor
          value={
            draftInput ?? JSON.stringify(logicFunctionTestData.input, null, 4)
          }
          language="json"
          height={100}
          onChange={onChange}
          variant="with-header"
          resizable
          resizeLabel={t`Resize input`}
        />
      </StyledCodeEditorContainer>
      <LogicFunctionExecutionResult
        logicFunctionTestData={logicFunctionTestData}
        isTesting={isTesting}
      />
      {logicFunctionTestData.output.logs.length > 0 && (
        <StyledCodeEditorContainer>
          <LogicFunctionLogs
            componentInstanceId={`settings-logic-function-logs-${logicFunctionId}`}
            value={isTesting ? '' : logicFunctionTestData.output.logs}
          />
        </StyledCodeEditorContainer>
      )}
    </StyledInputsContainer>
  );
};
