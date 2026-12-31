import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { getEventSchemaConnectionPropertyName } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { useApplicationConnectedAccountSelectOptions } from '@/accounts/hooks/useApplicationConnectedAccountSelectOptions';
import { AppMenuItemIcon } from '@/applications/components/AppMenuItemIcon';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useAppEvents } from '@/triggers/hooks/useAppEvents';
import { getAppEventSelectOptions } from '@/triggers/utils/getAppEventSelectOptions';
import { Select } from '@/ui/input/components/Select';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type AppEvent = ReturnType<typeof useAppEvents>['appEvents'][number];

type TriggerAppEventFieldsProps = {
  dropdownId: string;
  eventUniversalIdentifier: string;
  savedEventLabel?: string;
  // Agents and functions only receive the events of their own application and Twenty's
  emittingApplicationId?: string;
  noAccountLabel?: string;
  connectedAccountId?: string;
  isReadOnly: boolean;
  onAppEventChange?: (appEvent: AppEvent) => void;
  onConnectedAccountIdChange?: (connectedAccountId: string | undefined) => void;
};

export const TriggerAppEventFields = ({
  dropdownId,
  eventUniversalIdentifier,
  savedEventLabel,
  emittingApplicationId,
  noAccountLabel,
  connectedAccountId,
  isReadOnly,
  onAppEventChange,
  onConnectedAccountIdChange,
}: TriggerAppEventFieldsProps) => {
  const { t } = useLingui();
  const { appEvents, selectableAppEvents, twentyStandardApplicationId } =
    useAppEvents();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const selectedAppEvent = appEvents.find(
    (event) => event.universalIdentifier === eventUniversalIdentifier,
  );

  const isConnectionEvent =
    isDefined(selectedAppEvent) &&
    isDefined(getEventSchemaConnectionPropertyName(selectedAppEvent.schema));

  const { options: connectedAccountOptions, addAccountCallToAction } =
    useApplicationConnectedAccountSelectOptions(
      selectedAppEvent?.applicationId,
    );

  // A trigger can hold another member's personal account, which this member does not list
  const isConnectedAccountListed = connectedAccountOptions.some(
    (option) => option.value === connectedAccountId,
  );
  const selectedConnectedAccountOptions =
    isNonEmptyString(connectedAccountId) && !isConnectedAccountListed
      ? [{ label: t`Another member's account`, value: connectedAccountId }]
      : [];

  const eventOptions = getAppEventSelectOptions({
    appEvents: isDefined(emittingApplicationId)
      ? selectableAppEvents.filter(
          ({ applicationId }) =>
            applicationId === emittingApplicationId ||
            applicationId === twentyStandardApplicationId,
        )
      : selectableAppEvents,
    currentWorkspace,
  }).map(({ applicationId, ...option }) => ({
    ...option,
    LeftComponent: <AppMenuItemIcon applicationId={applicationId} />,
  }));

  // Keep a saved event visible while events load, after its app is removed or when this member may not select it
  const isSelectedEventListed = eventOptions.some(
    ({ value }) => value === eventUniversalIdentifier,
  );
  const selectedEventOptions =
    isNonEmptyString(eventUniversalIdentifier) && !isSelectedEventListed
      ? [
          {
            label:
              selectedAppEvent?.label ??
              savedEventLabel ??
              eventUniversalIdentifier,
            value: eventUniversalIdentifier,
          },
        ]
      : [];

  const handleEventChange = (selectedEventUniversalIdentifier: string) => {
    const appEvent = appEvents.find(
      (event) => event.universalIdentifier === selectedEventUniversalIdentifier,
    );

    if (isDefined(appEvent)) {
      onAppEventChange?.(appEvent);
    }
  };

  return (
    <>
      <Select
        dropdownId={dropdownId}
        label={t`Event`}
        fullWidth
        disabled={isReadOnly}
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
          dropdownId={`${dropdownId}-connected-account`}
          label={t`Account`}
          fullWidth
          disabled={isReadOnly}
          value={connectedAccountId ?? ''}
          emptyOption={{
            label: noAccountLabel ?? t`Select an account`,
            value: '',
          }}
          options={[
            ...connectedAccountOptions,
            ...selectedConnectedAccountOptions,
          ]}
          onChange={(selectedConnectedAccountId) =>
            onConnectedAccountIdChange?.(
              isNonEmptyString(selectedConnectedAccountId)
                ? selectedConnectedAccountId
                : undefined,
            )
          }
          callToActionButton={addAccountCallToAction}
          dropdownSideOffset={4}
          dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
        />
      )}
    </>
  );
};
