import { myConnectedAccountsState } from '@/accounts/states/myConnectedAccountsState';
import { filterActiveConnectedAccountsOfApplication } from '@/accounts/utils/filterActiveConnectedAccountsOfApplication';
import { AppMenuItemIcon } from '@/applications/components/AppMenuItemIcon';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { Select } from '@/ui/input/components/Select';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { type WorkflowAppEventTrigger } from '@/workflow/types/Workflow';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { WorkflowStepFilterBuilder } from '@/workflow/workflow-steps/filters/components/WorkflowStepFilterBuilder';
import { type FilterSettings } from '@/workflow/workflow-steps/filters/types/FilterSettings';
import { useAppEventsForWorkflowTrigger } from '@/workflow/workflow-trigger/hooks/useAppEventsForWorkflowTrigger';
import { buildAppEventWorkflowTrigger } from '@/workflow/workflow-trigger/utils/buildAppEventWorkflowTrigger';
import { getAppEventSelectOptions } from '@/workflow/workflow-trigger/utils/getAppEventSelectOptions';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { getEventSchemaConnectionPropertyName } from 'twenty-shared/application';
import { SettingsPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { TRIGGER_STEP_ID } from 'twenty-shared/workflow';
import { IconPlus } from 'twenty-ui/icon';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

type WorkflowEditTriggerAppEventFormProps = {
  trigger: WorkflowAppEventTrigger;
  triggerOptions:
    | {
        readonly: true;
        onTriggerUpdate?: undefined;
      }
    | {
        readonly?: false;
        onTriggerUpdate: (trigger: WorkflowAppEventTrigger) => void;
      };
};

export const WorkflowEditTriggerAppEventForm = ({
  trigger,
  triggerOptions,
}: WorkflowEditTriggerAppEventFormProps) => {
  const { t } = useLingui();
  const { appEvents } = useAppEventsForWorkflowTrigger();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const myConnectedAccounts = useAtomStateValue(myConnectedAccountsState);
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const hasConnectedAccountsPermission = useHasPermissionFlag(
    PermissionFlagType.CONNECTED_ACCOUNTS,
  );
  const navigateSettings = useNavigateSettings();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { eventUniversalIdentifier, connectedAccountId } = trigger.settings;

  const selectedAppEvent = appEvents.find(
    (event) => event.universalIdentifier === eventUniversalIdentifier,
  );

  const isConnectionEvent =
    isDefined(selectedAppEvent) &&
    isDefined(getEventSchemaConnectionPropertyName(selectedAppEvent.schema));

  const connectedAccountOptions = filterActiveConnectedAccountsOfApplication({
    connectedAccounts: myConnectedAccounts,
    applicationId: selectedAppEvent?.applicationId,
  }).map((connectedAccount) => ({
    label: connectedAccount.name ?? connectedAccount.handle,
    value: connectedAccount.id,
    LeftComponent: (
      <AppMenuItemIcon applicationId={selectedAppEvent?.applicationId} />
    ),
  }));

  // A workflow can be bound to a personal account of its creator, which other members do not list
  const isConnectedAccountListed = connectedAccountOptions.some(
    (option) => option.value === connectedAccountId,
  );
  const selectedConnectedAccountOptions =
    isNonEmptyString(connectedAccountId) && !isConnectedAccountListed
      ? [{ label: t`Another member's account`, value: connectedAccountId }]
      : [];

  const eventOptions = getAppEventSelectOptions({
    appEvents,
    currentWorkspace,
  }).map(({ applicationId, ...option }) => ({
    ...option,
    LeftComponent: <AppMenuItemIcon applicationId={applicationId} />,
  }));

  // Keep a saved event visible while events load or after its app is removed
  const selectedEventOptions =
    isNonEmptyString(eventUniversalIdentifier) &&
    !eventOptions.some((option) => option.value === eventUniversalIdentifier)
      ? [
          {
            label: trigger.name ?? eventUniversalIdentifier,
            value: eventUniversalIdentifier,
          },
        ]
      : [];

  const handleEventChange = (selectedEventUniversalIdentifier: string) => {
    const appEvent = appEvents.find(
      (event) => event.universalIdentifier === selectedEventUniversalIdentifier,
    );

    if (triggerOptions.readonly || !isDefined(appEvent)) {
      return;
    }

    const appEventWorkflowTrigger = buildAppEventWorkflowTrigger(appEvent);

    const myConnectedAccountId = isDefined(
      getEventSchemaConnectionPropertyName(appEvent.schema),
    )
      ? filterActiveConnectedAccountsOfApplication({
          connectedAccounts: myConnectedAccounts,
          applicationId: appEvent.applicationId,
        }).find(
          (connectedAccount) =>
            connectedAccount.userWorkspaceId ===
            currentWorkspaceMember?.userWorkspaceId,
        )?.id
      : undefined;

    triggerOptions.onTriggerUpdate({
      ...trigger,
      ...appEventWorkflowTrigger,
      settings: {
        ...appEventWorkflowTrigger.settings,
        connectedAccountId: myConnectedAccountId,
      },
    });
  };

  const handleConnectedAccountChange = (selectedConnectedAccountId: string) => {
    if (triggerOptions.readonly) {
      return;
    }

    triggerOptions.onTriggerUpdate({
      ...trigger,
      settings: {
        ...trigger.settings,
        connectedAccountId: isNonEmptyString(selectedConnectedAccountId)
          ? selectedConnectedAccountId
          : undefined,
      },
    });
  };

  const handleFilterSettingsUpdate = (filterSettings: FilterSettings) => {
    if (triggerOptions.readonly) {
      return;
    }

    triggerOptions.onTriggerUpdate({
      ...trigger,
      settings: {
        ...trigger.settings,
        filter: {
          stepFilterGroups: filterSettings.stepFilterGroups ?? [],
          stepFilters: filterSettings.stepFilters ?? [],
        },
      },
    });
  };

  return (
    <>
      <WorkflowStepBody>
        <Select
          dropdownId="workflow-edit-trigger-app-event"
          label={t`Event`}
          fullWidth
          disabled={triggerOptions.readonly}
          value={eventUniversalIdentifier}
          emptyOption={{ label: t`Select an event`, value: '' }}
          options={[...eventOptions, ...selectedEventOptions]}
          onChange={handleEventChange}
          withSearchInput
          dropdownSideOffset={4}
          dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
        />
        {isConnectionEvent && (
          <Select
            dropdownId="workflow-edit-trigger-app-event-connected-account"
            label={t`Account`}
            fullWidth
            disabled={triggerOptions.readonly}
            value={connectedAccountId ?? ''}
            emptyOption={{ label: t`Select an account`, value: '' }}
            options={[
              ...connectedAccountOptions,
              ...selectedConnectedAccountOptions,
            ]}
            onChange={handleConnectedAccountChange}
            callToActionButton={
              hasConnectedAccountsPermission && isDefined(selectedAppEvent)
                ? {
                    onClick: () => {
                      closeSidePanelMenu();
                      navigateSettings(SettingsPath.AppPreferencesApp, {
                        applicationId: selectedAppEvent.applicationId,
                      });
                    },
                    Icon: IconPlus,
                    text: t`Add account`,
                  }
                : undefined
            }
            dropdownSideOffset={4}
            dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
          />
        )}
        {isNonEmptyString(eventUniversalIdentifier) && (
          <WorkflowStepFilterBuilder
            instanceId={TRIGGER_STEP_ID}
            defaultValue={
              trigger.settings.filter ?? {
                stepFilterGroups: [],
                stepFilters: [],
              }
            }
            readonly={triggerOptions.readonly ?? false}
            onFilterSettingsUpdate={handleFilterSettingsUpdate}
          />
        )}
      </WorkflowStepBody>
      {!triggerOptions.readonly && (
        <WorkflowStepFooter stepId={TRIGGER_STEP_ID} />
      )}
    </>
  );
};
