import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';

import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { getSidePanelGroupPreview } from '@/side-panel/utils/getSidePanelGroupPreview';
import { AppEventIcon } from '@/triggers/components/AppEventIcon';
import { TriggerTypePickerItem } from '@/triggers/components/TriggerTypePickerItem';
import { type AppEvent } from '@/triggers/types/AppEvent';
import { type TriggerTypeOption } from '@/triggers/types/TriggerTypeOption';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
import { getTriggerIconColor } from '@/workflow/workflow-trigger/utils/getTriggerIconColor';

const SYSTEM_EVENTS_HEADER_ITEM_ID = 'system-events';

type TriggerTypePickerProps = {
  recordTriggerOptions: TriggerTypeOption[];
  otherTriggerOptions: TriggerTypeOption[];
  appEvents: AppEvent[];
  onAppEventSelect: (appEvent: AppEvent) => void;
};

export const TriggerTypePicker = ({
  recordTriggerOptions,
  otherTriggerOptions,
  appEvents,
  onAppEventSelect,
}: TriggerTypePickerProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const [isSystemEventsOpen, setIsSystemEventsOpen] = useState(false);

  const systemEvents = appEvents.filter(({ isSystemEvent }) => isSystemEvent);
  const installedAppEvents = appEvents.filter(
    ({ isSystemEvent }) => !isSystemEvent,
  );

  const selectableItemIds = [
    ...[...recordTriggerOptions, ...otherTriggerOptions]
      .filter(({ unavailableReason }) => !isDefined(unavailableReason))
      .map(({ id }) => id),
    ...installedAppEvents.map(({ universalIdentifier }) => universalIdentifier),
    ...(isNonEmptyArray(systemEvents) ? [SYSTEM_EVENTS_HEADER_ITEM_ID] : []),
    ...(isSystemEventsOpen
      ? systemEvents.map(({ universalIdentifier }) => universalIdentifier)
      : []),
  ];

  const renderOption = (
    { id, label, icon, unavailableReason, onSelect }: TriggerTypeOption,
    iconColor: string,
  ) => {
    const Icon = getIcon(icon);

    return (
      <TriggerTypePickerItem
        key={id}
        id={id}
        label={label}
        description={
          isDefined(unavailableReason) ? t(unavailableReason) : undefined
        }
        startIcon={
          <ListItemIconContainer>
            <Icon color={iconColor} size={16} />
          </ListItemIconContainer>
        }
        disabled={isDefined(unavailableReason)}
        onSelect={onSelect}
      />
    );
  };

  const renderAppEvent = (appEvent: AppEvent) => (
    <TriggerTypePickerItem
      key={appEvent.universalIdentifier}
      id={appEvent.universalIdentifier}
      label={appEvent.label}
      description={
        appEvent.isSystemEvent ? undefined : appEvent.applicationName
      }
      startIcon={<AppEventIcon appEvent={appEvent} />}
      onSelect={() => onAppEventSelect(appEvent)}
    />
  );

  return (
    <SidePanelList selectableItemIds={selectableItemIds}>
      <SidePanelGroup heading={t`Data`}>
        {recordTriggerOptions.map((option) =>
          renderOption(option, getTriggerIconColor('DATABASE_EVENT')),
        )}
      </SidePanelGroup>
      <SidePanelGroup heading={t`Others`}>
        {otherTriggerOptions.map((option) =>
          renderOption(option, getTriggerIconColor('MANUAL')),
        )}
      </SidePanelGroup>
      <SidePanelGroup heading={t`Apps`}>
        {installedAppEvents.map(renderAppEvent)}
      </SidePanelGroup>
      <SidePanelGroup
        heading={t`System events`}
        collapsible={{
          headerItemId: SYSTEM_EVENTS_HEADER_ITEM_ID,
          isOpen: isSystemEventsOpen,
          preview: getSidePanelGroupPreview(
            systemEvents.map(({ label }) => label),
          ),
          onToggle: () => setIsSystemEventsOpen(!isSystemEventsOpen),
        }}
      >
        {systemEvents.map(renderAppEvent)}
      </SidePanelGroup>
    </SidePanelList>
  );
};
