import { type LogicFunctionFormValues } from '@/logic-functions/hooks/useLogicFunctionUpdateFormState';
import { SettingsLogicFunctionTriggerSection } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionTriggerSection';
import { SettingsLogicFunctionToolTriggerSection } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionToolTriggerSection';
import { SettingsLogicFunctionWorkflowActionTriggerSection } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionWorkflowActionTriggerSection';
import { TriggersSection } from '@/triggers/components/TriggersSection';
import { type Trigger } from '@/triggers/types/Trigger';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Callout } from 'twenty-ui/components/feedback';
import { IconCopy, IconInfoCircle } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import { useCopyToClipboard } from '~/hooks/useCopyToClipboard';

const StyledEmptyState = styled.div`
  background-color: ${themeCssVariables.background.secondary};
  border: 1px dashed ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.md};
  padding: ${themeCssVariables.spacing[4]};
  text-align: center;
`;

const StyledCalloutWrapper = styled.div`
  margin-bottom: ${themeCssVariables.spacing[6]};
`;

export const SettingsLogicFunctionTriggersTab = ({
  logicFunctionId,
  triggers,
  formValues,
  onChange,
  readonly = false,
  applicationName,
  hasServerRouteTrigger = false,
  serverRouteUrl,
}: {
  logicFunctionId: string;
  triggers: Trigger[];
  formValues: LogicFunctionFormValues;
  onChange: <TKey extends keyof LogicFunctionFormValues>(
    key: TKey,
  ) => (value: LogicFunctionFormValues[TKey]) => void;
  readonly?: boolean;
  applicationName?: string;
  hasServerRouteTrigger?: boolean;
  serverRouteUrl?: string;
}) => {
  const { t } = useLingui();
  const { copyToClipboard } = useCopyToClipboard();

  const hasAnyTrigger =
    isNonEmptyArray(triggers) ||
    hasServerRouteTrigger ||
    isDefined(formValues.toolTriggerSettings) ||
    isDefined(formValues.workflowActionTriggerSettings);

  if (readonly && !hasAnyTrigger) {
    return isDefined(applicationName) ? (
      <StyledCalloutWrapper>
        <Callout
          status="info"
          fullWidth
          icon={
            <IconInfoCircle
              size={themeCssVariables.icon.size.md}
              aria-hidden="true"
            />
          }
          title={t`Bundled with ${applicationName}`}
          description={t`This function has no trigger configured, so it can only be invoked from the Test tab or by other functions.`}
        />
      </StyledCalloutWrapper>
    ) : (
      <StyledEmptyState>
        {t`No trigger is configured for this function.`}
      </StyledEmptyState>
    );
  }

  return (
    <>
      {(!readonly || isNonEmptyArray(triggers)) && (
        <TriggersSection targetId={{ logicFunctionId }} isReadOnly={readonly} />
      )}
      {hasServerRouteTrigger && (
        <SettingsLogicFunctionTriggerSection
          title={t`Server route`}
          description={t`Triggers the function with an HTTP request on the server`}
          enabled
          onEnabledChange={() => {}}
          readonly
        >
          {isDefined(serverRouteUrl) && (
            <SettingsTextInput
              instanceId="logic-function-server-route-trigger-url"
              label={t`URL`}
              value={serverRouteUrl}
              onChange={() => {}}
              readOnly
              fullWidth
              RightIcon={IconCopy}
              onRightIconClick={() =>
                copyToClipboard(serverRouteUrl, t`URL copied to clipboard`)
              }
            />
          )}
        </SettingsLogicFunctionTriggerSection>
      )}
      <SettingsLogicFunctionToolTriggerSection
        value={formValues.toolTriggerSettings}
        onChange={onChange('toolTriggerSettings')}
        readonly={readonly}
      />
      <SettingsLogicFunctionWorkflowActionTriggerSection
        value={formValues.workflowActionTriggerSettings}
        onChange={onChange('workflowActionTriggerSettings')}
        readonly={readonly}
      />
    </>
  );
};
