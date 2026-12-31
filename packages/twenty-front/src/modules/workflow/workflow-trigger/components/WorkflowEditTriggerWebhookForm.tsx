import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { FormRawJsonFieldInput } from '@/object-record/record-field/ui/form-types/components/FormRawJsonFieldInput';
import { TriggerHttpMethodSelect } from '@/triggers/components/TriggerHttpMethodSelect';
import { TriggerLiveUrlField } from '@/triggers/components/TriggerLiveUrlField';
import { Select } from '@/ui/input/components/Select';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { workflowVisualizerWorkflowIdComponentState } from '@/workflow/states/workflowVisualizerWorkflowIdComponentState';
import { type WorkflowWebhookTrigger } from '@/workflow/types/Workflow';
import { parseAndValidateVariableFriendlyStringifiedJson } from '~/utils/parseAndValidateVariableFriendlyStringifiedJson';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { WEBHOOK_TRIGGER_AUTHENTICATION_OPTIONS } from '@/workflow/workflow-trigger/constants/WebhookTriggerAuthenticationOptions';
import { WEBHOOK_TRIGGER_HTTP_METHODS } from '@/workflow/workflow-trigger/constants/WebhookTriggerHttpMethods';
import { getWebhookTriggerDefaultSettings } from '@/workflow/workflow-trigger/utils/getWebhookTriggerDefaultSettings';
import { isNonEmptyString } from '@sniptt/guards';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { getOutputSchemaFromValue } from 'twenty-shared/logic-function';
import { TRIGGER_STEP_ID } from 'twenty-shared/workflow';
import { useLingui } from '@lingui/react/macro';

import { REACT_APP_SERVER_BASE_URL } from '~/config';

type WorkflowEditTriggerWebhookFormProps = {
  trigger: WorkflowWebhookTrigger;
  triggerOptions:
    | {
        readonly: true;
        onTriggerUpdate?: undefined;
      }
    | {
        readonly?: false;
        onTriggerUpdate: (
          trigger: WorkflowWebhookTrigger,
          options?: { computeOutputSchema: boolean },
        ) => void;
      };
};

type FormErrorMessages = {
  expectedBody?: string | undefined;
};

export const WorkflowEditTriggerWebhookForm = ({
  trigger,
  triggerOptions,
}: WorkflowEditTriggerWebhookFormProps) => {
  const { t } = useLingui();
  const [errorMessages, setErrorMessages] = useState<FormErrorMessages>({});
  const [errorMessagesVisible, setErrorMessagesVisible] = useState(false);
  const workflowVisualizerWorkflowId = useAtomComponentStateValue(
    workflowVisualizerWorkflowIdComponentState,
  );
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const onBlur = () => {
    setErrorMessagesVisible(true);
  };

  const webhookUrl = `${REACT_APP_SERVER_BASE_URL}/webhooks/workflows/${currentWorkspace?.id}/${workflowVisualizerWorkflowId}`;

  if (!isDefined(currentWorkspace)) {
    return <></>;
  }

  return (
    <>
      <WorkflowStepBody>
        <TriggerLiveUrlField url={webhookUrl} />
        <TriggerHttpMethodSelect
          dropdownId="workflow-edit-webhook-trigger-http-method"
          availableMethods={WEBHOOK_TRIGGER_HTTP_METHODS}
          httpMethods={[trigger.settings.httpMethod]}
          onHttpMethodChange={(httpMethod) =>
            triggerOptions.onTriggerUpdate?.(
              {
                ...trigger,
                settings: getWebhookTriggerDefaultSettings(httpMethod),
              },
              { computeOutputSchema: false },
            )
          }
          isReadOnly={triggerOptions.readonly ?? false}
        />
        {trigger.settings.httpMethod === 'POST' && (
          <FormRawJsonFieldInput
            label={t`Expected Body`}
            placeholder={t`Enter a JSON object`}
            error={
              errorMessagesVisible ? errorMessages.expectedBody : undefined
            }
            onBlur={onBlur}
            readonly={triggerOptions.readonly}
            defaultValue={JSON.stringify(
              trigger.settings.expectedBody,
              null,
              2,
            )}
            onChange={(newExpectedBody) => {
              if (triggerOptions.readonly) {
                return;
              }

              const parsingResult =
                parseAndValidateVariableFriendlyStringifiedJson(
                  isNonEmptyString(newExpectedBody) ? newExpectedBody : '{}',
                );

              if (!parsingResult.isValid) {
                setErrorMessages((prev) => ({
                  ...prev,
                  expectedBody: parsingResult.error,
                }));

                return;
              }

              setErrorMessages((prev) => ({
                ...prev,
                expectedBody: undefined,
              }));

              const outputSchema = getOutputSchemaFromValue(parsingResult.data);

              triggerOptions.onTriggerUpdate(
                {
                  ...trigger,
                  settings: {
                    ...trigger.settings,
                    httpMethod: 'POST',
                    expectedBody: parsingResult.data,
                    expectedOutputSchema: parsingResult.data,
                    outputSchema,
                  } satisfies WorkflowWebhookTrigger['settings'],
                },
                { computeOutputSchema: false },
              );
            }}
          />
        )}
        <Select
          dropdownId="workflow-edit-webhook-trigger-auth"
          label={t`Auth`}
          fullWidth
          disabled
          value={trigger.settings.authentication}
          options={WEBHOOK_TRIGGER_AUTHENTICATION_OPTIONS.map(
            (authenticationOption) => ({
              ...authenticationOption,
              label: t(authenticationOption.label),
            }),
          )}
          onChange={(newAuthenticationType) => {
            if (triggerOptions.readonly) {
              return;
            }

            triggerOptions.onTriggerUpdate({
              ...trigger,
              settings: {
                ...trigger.settings,
                authentication: newAuthenticationType,
              },
            });
          }}
        />
      </WorkflowStepBody>
      {!triggerOptions.readonly && (
        <WorkflowStepFooter stepId={TRIGGER_STEP_ID} />
      )}
    </>
  );
};
