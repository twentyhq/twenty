import { useIsThirdPartyApplication } from '@/applications/hooks/useIsThirdPartyApplication';
import { LogicFunctionExecutionResult } from '@/logic-functions/components/LogicFunctionExecutionResult';
import { LogicFunctionLogs } from '@/logic-functions/components/LogicFunctionLogs';
import { LogicFunctionTestInputInitEffect } from '@/logic-functions/components/LogicFunctionTestInputInitEffect';
import { useExecuteLogicFunction } from '@/logic-functions/hooks/useExecuteLogicFunction';
import { useGetOneLogicFunction } from '@/logic-functions/hooks/useGetOneLogicFunction';
import { InputLabel } from '@/ui/input/components/internal/InputLabel/InputLabel';
import { TabList } from '@/ui/layout/tab-list/components/TabList';
import { TabListRoot } from '@/ui/layout/tab-list/components/TabListRoot';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { type WorkflowLogicFunctionAction } from '@/workflow/types/Workflow';
import { WorkflowExpectedOutputBodyInput } from '@/workflow/workflow-steps/components/WorkflowExpectedOutputBodyInput';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepCmdEnterButton } from '@/workflow/workflow-steps/components/WorkflowStepCmdEnterButton';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { WorkflowStepTabPanel } from '@/workflow/workflow-steps/components/WorkflowStepTabPanel';
import { WorkflowEditActionCodeFields } from '@/workflow/workflow-steps/workflow-actions/code-action/components/WorkflowEditActionCodeFields';
import { mergeDefaultFunctionInputAndFunctionInput } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/mergeDefaultFunctionInputAndFunctionInput';
import { setNestedValue } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/setNestedValue';
import { WORKFLOW_LOGIC_FUNCTION_ACTION_TAB_LIST_COMPONENT_ID } from '@/workflow/workflow-steps/workflow-actions/logic-function-action/constants/WorkflowLogicFunctionActionTabListComponentId';
import { getDeclaredOutputPreview } from '@/workflow/workflow-steps/workflow-actions/logic-function-action/utils/getDeclaredOutputPreview';
import { getLogicFunctionActionInput } from '@/workflow/workflow-steps/workflow-actions/logic-function-action/utils/getLogicFunctionActionInput';
import { WorkflowVariablePicker } from '@/workflow/workflow-variables/components/WorkflowVariablePicker';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useMemo, useState } from 'react';
import {
  getDeclaredOutputSchema,
  getOutputSchemaFromValue,
} from 'twenty-shared/logic-function';
import { type FunctionInput } from 'twenty-shared/workflow';
import { JsonTree } from 'twenty-ui/components/data-display';
import { Callout } from 'twenty-ui/components/feedback';
import { IconPlayerPlay, IconSettingsAutomation } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import { isDefined } from 'twenty-shared/utils';
import { useDebouncedCallback } from 'use-debounce';
import { useCopyToClipboard } from '~/hooks/useCopyToClipboard';

const INPUT_TAB_ID = 'input';
const TEST_TAB_ID = 'test';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledTabListContainer = styled.div`
  background-color: ${themeCssVariables.background.secondary};
  padding-left: ${themeCssVariables.spacing[2]};
`;

const StyledJsonTreeContainer = styled.div`
  overflow-x: auto;
`;

const StyledResultContainer = styled.div`
  display: flex;
  flex-direction: column;
  position: relative;
`;

type WorkflowLogicFunctionActionSettings =
  WorkflowLogicFunctionAction['settings'];

type WorkflowLogicFunctionActionSettingsEdits = Partial<
  Pick<
    WorkflowLogicFunctionActionSettings,
    'expectedOutputSchema' | 'outputSchema'
  >
> & {
  logicFunctionInput?: FunctionInput;
};

type WorkflowEditActionLogicFunctionProps = {
  action: WorkflowLogicFunctionAction;
  actionOptions:
    | {
        readonly: true;
      }
    | {
        readonly?: false;
        onActionUpdate: (action: WorkflowLogicFunctionAction) => void;
      };
};

export const WorkflowEditActionLogicFunction = ({
  action,
  actionOptions,
}: WorkflowEditActionLogicFunctionProps) => {
  const { t } = useLingui();
  const { copyToClipboard } = useCopyToClipboard();

  const logicFunctionId = action.settings.input.logicFunctionId;

  const { logicFunction, loading } = useGetOneLogicFunction({
    id: logicFunctionId,
  });

  const isThirdPartyApp = useIsThirdPartyApplication(
    logicFunction?.applicationId,
  );

  const activeTabId = useAtomComponentStateValue(
    activeTabIdComponentState,
    WORKFLOW_LOGIC_FUNCTION_ACTION_TAB_LIST_COMPONENT_ID,
  );

  const inputSchema = logicFunction?.workflowActionTriggerSettings?.inputSchema;

  // The server ignores expectedOutputSchema when the function declares its output
  const declaredOutputSchema = getDeclaredOutputSchema(
    logicFunction?.workflowActionTriggerSettings?.outputSchema,
  );

  // Edits wait here until the debounced save, so that quick successive edits compose
  const [pendingSettingsEdits, setPendingSettingsEdits] =
    useState<WorkflowLogicFunctionActionSettingsEdits>({});

  const {
    logicFunctionInput: pendingLogicFunctionInput,
    ...pendingSettingsFields
  } = pendingSettingsEdits;

  const logicFunctionInput =
    pendingLogicFunctionInput ?? action.settings.input.logicFunctionInput;

  const functionInput = useMemo(
    () => getLogicFunctionActionInput({ inputSchema, logicFunctionInput }),
    [inputSchema, logicFunctionInput],
  );

  const saveSettings = useDebouncedCallback(() => {
    if (actionOptions.readonly === true) {
      return;
    }

    actionOptions.onActionUpdate({
      ...action,
      settings: {
        ...action.settings,
        ...pendingSettingsFields,
        input: {
          ...action.settings.input,
          logicFunctionInput,
        },
      },
    });

    setPendingSettingsEdits({});
  }, 500);

  const updateSettings = (
    getUpdatedSettingsEdits: (
      currentSettingsEdits: WorkflowLogicFunctionActionSettingsEdits,
    ) => WorkflowLogicFunctionActionSettingsEdits,
  ) => {
    setPendingSettingsEdits(getUpdatedSettingsEdits);
    saveSettings();
  };

  const updateOutputSchemaFromTestResult = (testResult: object) => {
    if (actionOptions.readonly === true || isDefined(declaredOutputSchema)) {
      return;
    }

    const newOutputSchema = getOutputSchemaFromValue(testResult);

    updateSettings((currentSettingsEdits) => ({
      ...currentSettingsEdits,
      outputSchema: newOutputSchema,
    }));
  };

  const {
    executeLogicFunction,
    isExecuting,
    logicFunctionTestData,
    updateLogicFunctionInput,
  } = useExecuteLogicFunction({
    logicFunctionId,
    callback: updateOutputSchemaFromTestResult,
  });

  const testInput = mergeDefaultFunctionInputAndFunctionInput({
    newInput: functionInput,
    oldInput: logicFunctionTestData.input,
  });

  const handleInputChange = (value: unknown, path: string[]) => {
    updateSettings((currentSettingsEdits) => ({
      ...currentSettingsEdits,
      logicFunctionInput: setNestedValue(
        getLogicFunctionActionInput({
          inputSchema,
          logicFunctionInput:
            currentSettingsEdits.logicFunctionInput ??
            action.settings.input.logicFunctionInput,
        }),
        path,
        value,
      ),
    }));
  };

  const handleTestInputChange = (value: unknown, path: string[]) => {
    if (actionOptions.readonly === true) {
      return;
    }

    const updatedTestFunctionInput = setNestedValue(testInput, path, value);

    updateLogicFunctionInput(updatedTestFunctionInput);
  };

  const handleExpectedOutputBodyChange = (
    parsedValue: Record<string, unknown>,
  ) => {
    if (actionOptions.readonly === true) {
      return;
    }

    updateSettings((currentSettingsEdits) => ({
      ...currentSettingsEdits,
      expectedOutputSchema: parsedValue,
    }));
  };

  const handleTestFunction = async () => {
    if (actionOptions.readonly === true) {
      return;
    }

    await executeLogicFunction();
  };

  if (loading) {
    return null;
  }

  const hasInputFields = Object.keys(functionInput).length > 0;

  const isTestTabActive = !isThirdPartyApp && activeTabId === TEST_TAB_ID;

  const tabs = [
    {
      id: INPUT_TAB_ID,
      title: t`Input`,
      Icon: IconSettingsAutomation,
    },
    {
      id: TEST_TAB_ID,
      title: t`Test`,
      Icon: IconPlayerPlay,
    },
  ];

  const stepBody = (
    <WorkflowStepBody>
      {isTestTabActive ? (
        <>
          <WorkflowEditActionCodeFields
            functionInput={testInput}
            inputSchema={inputSchema}
            onInputChange={handleTestInputChange}
            readonly={actionOptions.readonly}
          />
          <StyledResultContainer>
            <InputLabel>{t`Result`}</InputLabel>
            <LogicFunctionExecutionResult
              logicFunctionTestData={logicFunctionTestData}
              isTesting={isExecuting}
            />
          </StyledResultContainer>
          {logicFunctionTestData.output.logs.length > 0 && (
            <StyledResultContainer>
              <LogicFunctionLogs
                componentInstanceId={`workflow-edit-action-logs-${action.id}`}
                value={isExecuting ? '' : logicFunctionTestData.output.logs}
              />
            </StyledResultContainer>
          )}
        </>
      ) : (
        <StyledContainer>
          {hasInputFields ? (
            <WorkflowEditActionCodeFields
              functionInput={functionInput}
              inputSchema={inputSchema}
              readonly={actionOptions.readonly}
              onInputChange={handleInputChange}
              VariablePicker={WorkflowVariablePicker}
              fullWidth
            />
          ) : (
            <Callout
              status={'neutral'}
              title={t`No input fields for this action`}
              description={t`You can see the function logic in your application settings.`}
            />
          )}
          {isDefined(declaredOutputSchema) ? (
            <div>
              <InputLabel>{t`Expected Output Body`}</InputLabel>
              <StyledJsonTreeContainer>
                <JsonTree
                  value={getDeclaredOutputPreview(declaredOutputSchema)}
                  emptyArrayLabel={t`Empty Array`}
                  emptyObjectLabel={t`Empty Object`}
                  emptyStringLabel={t`[empty string]`}
                  arrowButtonCollapsedLabel={t`Expand`}
                  arrowButtonExpandedLabel={t`Collapse`}
                  onNodeValueClick={copyToClipboard}
                />
              </StyledJsonTreeContainer>
            </div>
          ) : (
            <WorkflowExpectedOutputBodyInput
              defaultValue={action.settings.expectedOutputSchema}
              onChange={handleExpectedOutputBodyChange}
              readonly={actionOptions.readonly}
            />
          )}
        </StyledContainer>
      )}
    </WorkflowStepBody>
  );

  return (
    <TabListRoot
      componentInstanceId={WORKFLOW_LOGIC_FUNCTION_ACTION_TAB_LIST_COMPONENT_ID}
      enabled={!isThirdPartyApp}
    >
      <LogicFunctionTestInputInitEffect logicFunctionId={logicFunctionId} />
      {!isThirdPartyApp && (
        <StyledTabListContainer>
          <TabList
            aria-label={t`Function step`}
            tabs={tabs}
            behaveAsLinks={false}
            componentInstanceId={
              WORKFLOW_LOGIC_FUNCTION_ACTION_TAB_LIST_COMPONENT_ID
            }
          />
        </StyledTabListContainer>
      )}
      {isThirdPartyApp ? (
        stepBody
      ) : (
        <WorkflowStepTabPanel value={activeTabId ?? ''}>
          {stepBody}
        </WorkflowStepTabPanel>
      )}
      {!actionOptions.readonly && (
        <WorkflowStepFooter
          stepId={action.id}
          additionalActions={
            isTestTabActive
              ? [
                  <WorkflowStepCmdEnterButton
                    title={t`Test`}
                    onClick={handleTestFunction}
                    disabled={isExecuting}
                  />,
                ]
              : []
          }
        />
      )}
    </TabListRoot>
  );
};
