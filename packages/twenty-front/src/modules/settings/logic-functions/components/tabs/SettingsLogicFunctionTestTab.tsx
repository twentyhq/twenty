import { LogicFunctionExecutionResult } from '@/logic-functions/components/LogicFunctionExecutionResult';
import { LogicFunctionLogs } from '@/logic-functions/components/LogicFunctionLogs';
import { type LogicFunctionFormValues } from '@/logic-functions/hooks/useLogicFunctionUpdateFormState';
import { useExecuteLogicFunction } from '@/logic-functions/hooks/useExecuteLogicFunction';
import { buildToolPayloadFromSchema } from '@/settings/logic-functions/utils/buildToolPayloadFromSchema';
import { useBuildTriggerSamplePayload } from '@/triggers/hooks/useBuildTriggerSamplePayload';
import { useGetTriggerDescription } from '@/triggers/hooks/useGetTriggerDescription';
import { type Trigger } from '@/triggers/types/Trigger';
import { getTriggerTypeLabelAndIcon } from '@/triggers/utils/getTriggerTypeLabelAndIcon';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { CodeEditor, CodeEditorHeader } from 'twenty-ui/components/code-editor';
import { type IconComponent, IconPlayerPlay, IconTool } from 'twenty-ui/icon';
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

export const SettingsLogicFunctionTestTab = ({
  handleExecute,
  logicFunctionId,
  formValues,
  triggers,
  isTesting = false,
}: {
  handleExecute: () => void;
  logicFunctionId: string;
  formValues: LogicFunctionFormValues;
  triggers: Trigger[];
  isTesting?: boolean;
}) => {
  const { t } = useLingui();

  const { updateLogicFunctionInput, logicFunctionTestData } =
    useExecuteLogicFunction({
      logicFunctionId,
    });

  const { getIcon } = useIcons();
  const { getTriggerDescription } = useGetTriggerDescription();
  const { buildTriggerSamplePayload } = useBuildTriggerSamplePayload();
  const { toolTriggerSettings } = formValues;

  const sampleInputs: SampleInput[] = [
    ...triggers.flatMap((trigger) => {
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
    }),
    ...(isDefined(toolTriggerSettings)
      ? [
          {
            id: 'tool',
            label: t`AI tool`,
            Icon: IconTool,
            payload: buildToolPayloadFromSchema(
              toolTriggerSettings.inputSchema,
            ),
          },
        ]
      : []),
  ];

  const onChange = (value: string | undefined) => {
    if (!isDefined(value)) {
      return;
    }

    try {
      updateLogicFunctionInput(JSON.parse(value));
    } catch {
      // ignore invalid JSON while user is still typing
    }
  };

  return (
    <Section.Root>
      <Section.Header
        title={t`Test your function`}
        description={t`Insert a JSON input, then press "Run Function".`}
      />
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
                  onClick={() => updateLogicFunctionInput(payload)}
                  variant="outline"
                >
                  {label}
                </Button>
              ))}
            </StyledTriggerButtonRow>
          </div>
        )}
        <StyledCodeEditorContainer>
          <CodeEditorHeader
            title={t`Input`}
            endElement={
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
          <CodeEditor
            value={JSON.stringify(logicFunctionTestData.input, null, 4)}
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
    </Section.Root>
  );
};
