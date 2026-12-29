import { LogicFunctionExecutionResult } from '@/logic-functions/components/LogicFunctionExecutionResult';
import { LogicFunctionLogs } from '@/logic-functions/components/LogicFunctionLogs';
import { type LogicFunctionFormValues } from '@/logic-functions/hooks/useLogicFunctionUpdateFormState';
import { useExecuteLogicFunction } from '@/logic-functions/hooks/useExecuteLogicFunction';
import {
  buildDatabaseEventPayload,
  buildHttpPayload,
  buildToolPayloadFromSchema,
  type TriggerKind,
} from '@/settings/logic-functions/utils/getTriggerSamplePayload';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { getTriggerRecordEvent } from '@/settings/logic-functions/utils/getTriggerRecordEvent';
import { type Trigger } from '@/triggers/types/Trigger';
import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { CodeEditor, CodeEditorHeader } from 'twenty-ui/components/code-editor';
import {
  IconClock,
  IconDatabase,
  IconPlayerPlay,
  IconTool,
  IconWebhook,
  type IconComponent,
} from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

type TriggerButton = {
  kind: TriggerKind;
  label: string;
  Icon: IconComponent;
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

  const { objectMetadataItems } = useFilteredObjectMetadataItems();
  const { toolTriggerSettings } = formValues;

  const findTriggerSettings = <TTypename extends TriggerSettings['__typename']>(
    typename: TTypename,
  ) =>
    triggers
      .map(({ settings }) => settings)
      .find(
        (
          settings,
        ): settings is Extract<TriggerSettings, { __typename: TTypename }> =>
          settings.__typename === typename,
      );

  const routeSettings = findTriggerSettings('TriggerRouteSettings');
  const cronSettings = findTriggerSettings('TriggerCronSettings');
  const recordEventSettings = findTriggerSettings(
    'TriggerDatabaseEventSettings',
  );

  const triggerButtons: TriggerButton[] = [];
  if (isDefined(routeSettings)) {
    triggerButtons.push({ kind: 'http', label: t`HTTP`, Icon: IconWebhook });
  }
  if (isDefined(cronSettings)) {
    triggerButtons.push({ kind: 'cron', label: t`Cron`, Icon: IconClock });
  }
  if (isDefined(recordEventSettings)) {
    triggerButtons.push({
      kind: 'databaseEvent',
      label: t`Database event`,
      Icon: IconDatabase,
    });
  }
  if (isDefined(toolTriggerSettings)) {
    triggerButtons.push({ kind: 'tool', label: t`AI tool`, Icon: IconTool });
  }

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

  const fillSamplePayload = (kind: TriggerKind) => {
    const payload = (() => {
      switch (kind) {
        case 'http':
          return isDefined(routeSettings)
            ? buildHttpPayload(routeSettings)
            : {};
        case 'cron':
          return {};
        case 'databaseEvent':
          return isDefined(recordEventSettings)
            ? buildDatabaseEventPayload(
                getTriggerRecordEvent({
                  settings: recordEventSettings,
                  objectMetadataItems,
                }),
              )
            : {};
        case 'tool':
          return buildToolPayloadFromSchema(toolTriggerSettings?.inputSchema);
      }
    })();
    updateLogicFunctionInput(payload);
  };

  return (
    <Section.Root>
      <Section.Header
        title={t`Test your function`}
        description={t`Insert a JSON input, then press "Run Function".`}
      />
      <StyledInputsContainer>
        {triggerButtons.length > 0 && (
          <div>
            <StyledTriggerLabel>{t`Fill with sample input from`}</StyledTriggerLabel>
            <StyledTriggerButtonRow>
              {triggerButtons.map((trigger) => (
                <Button
                  key={trigger.kind}
                  startIcon={
                    isDefined(trigger.Icon) ? <trigger.Icon /> : undefined
                  }
                  size="sm"
                  onClick={() => fillSamplePayload(trigger.kind)}
                  variant="outline"
                >
                  {trigger.label}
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
