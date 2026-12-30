import { type LogicFunctionFormValues } from '@/logic-functions/hooks/useLogicFunctionUpdateFormState';
import { SettingsLogicFunctionTriggerSection } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionTriggerSection';
import { SettingsLogicFunctionToolTriggerSection } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionToolTriggerSection';
import { SettingsLogicFunctionTriggerTypeSections } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionTriggerTypeSections';
import { SettingsLogicFunctionWorkflowActionTriggerSection } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionWorkflowActionTriggerSection';
import { type Trigger } from '@/triggers/types/Trigger';
import { buildDefaultCronTriggerSettings } from '@/triggers/utils/buildDefaultCronTriggerSettings';
import { buildDefaultRecordEventTriggerSettings } from '@/triggers/utils/buildDefaultRecordEventTriggerSettings';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { HTTPMethod } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Callout } from 'twenty-ui/components/feedback';
import { IconCopy, IconInfoCircle } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import { TriggerType } from '~/generated-metadata/graphql';
import { useCopyToClipboard } from '~/hooks/useCopyToClipboard';

const DEFAULT_CRON_PATTERN = '0 */1 * * *';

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
      <SettingsLogicFunctionTriggerTypeSections
        logicFunctionId={logicFunctionId}
        type={TriggerType.ROUTE}
        title={t`HTTP`}
        description={t`Triggers the function with an HTTP request`}
        triggers={triggers}
        defaultSettings={{
          __typename: 'TriggerRouteSettings',
          path: `/${logicFunctionId}`,
          httpMethods: [HTTPMethod.POST],
          isAuthRequired: false,
          forwardedRequestHeaders: null,
        }}
        readonly={readonly}
      />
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
      <SettingsLogicFunctionTriggerTypeSections
        logicFunctionId={logicFunctionId}
        type={TriggerType.CRON}
        title={t`Cron`}
        description={t`Triggers the function at regular intervals`}
        triggers={triggers}
        defaultSettings={buildDefaultCronTriggerSettings(DEFAULT_CRON_PATTERN)}
        readonly={readonly}
      />
      <SettingsLogicFunctionTriggerTypeSections
        logicFunctionId={logicFunctionId}
        type={TriggerType.DATABASE_EVENT}
        title={t`Database event`}
        description={t`Triggers the function when a record changes`}
        triggers={triggers}
        defaultSettings={buildDefaultRecordEventTriggerSettings({
          objectMetadataId: null,
          action: 'created',
        })}
        readonly={readonly}
      />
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
      {!readonly && !hasAnyTrigger && (
        <StyledEmptyState>
          {t`No trigger is enabled. Toggle one of the options above to choose how this function gets invoked.`}
        </StyledEmptyState>
      )}
    </>
  );
};
