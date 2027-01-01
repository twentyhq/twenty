import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { TriggerTypePicker } from '@/triggers/components/TriggerTypePicker';
import { useAppEvents } from '@/triggers/hooks/useAppEvents';
import { useOpenTriggerSidePanelPage } from '@/triggers/hooks/useOpenTriggerSidePanelPage';
import { usePersistTrigger } from '@/triggers/hooks/usePersistTrigger';
import { useTriggersOfTarget } from '@/triggers/hooks/useTriggersOfTarget';
import { type Trigger } from '@/triggers/types/Trigger';
import { type TriggerTargetId } from '@/triggers/types/TriggerTargetId';
import { type TriggerTypeOption } from '@/triggers/types/TriggerTypeOption';
import { buildDefaultAppEventTriggerSettings } from '@/triggers/utils/buildDefaultAppEventTriggerSettings';
import { buildDefaultCronTriggerSettings } from '@/triggers/utils/buildDefaultCronTriggerSettings';
import { buildDefaultRecordEventTriggerSettings } from '@/triggers/utils/buildDefaultRecordEventTriggerSettings';
import { buildDefaultRouteTriggerSettings } from '@/triggers/utils/buildDefaultRouteTriggerSettings';
import { convertScheduleToCronExpression } from '@/triggers/utils/convertScheduleToCronExpression';
import { getDefaultTriggerObjectMetadataId } from '@/triggers/utils/getDefaultTriggerObjectMetadataId';
import { getDefaultTriggerSchedule } from '@/triggers/utils/getDefaultTriggerSchedule';
import { getTriggerTargetDefinition } from '@/triggers/utils/getTriggerTargetDefinition';
import { getTriggerTypeLabelAndIcon } from '@/triggers/utils/getTriggerTypeLabelAndIcon';
import { DATABASE_TRIGGER_TYPES } from '@/workflow/workflow-trigger/constants/DatabaseTriggerTypes';
import { TriggerType } from '~/generated-metadata/graphql';

type TriggerTypeListProps = {
  targetId: TriggerTargetId;
};

export const TriggerTypeList = ({ targetId }: TriggerTypeListProps) => {
  const { triggers } = useTriggersOfTarget(targetId);
  const { createTrigger, isPersistingTriggerList } = usePersistTrigger();
  const { openTriggerPage } = useOpenTriggerSidePanelPage();
  const { objectMetadataItems } = useFilteredObjectMetadataItems();
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();
  const { selectableAppEvents } = useAppEvents();
  const [defaultRoutePath] = useState(() => `/${v4()}`);

  const {
    defaultScheduleType,
    routeUnavailableReason,
    wildcardUnavailableReason,
  } = getTriggerTargetDefinition(targetId);

  const defaultObjectMetadataId = getDefaultTriggerObjectMetadataId({
    triggers,
    objectMetadataItems: objectMetadataItems.filter(({ isActive }) => isActive),
  });

  // Triggers are only added to the workspace's own targets, which receive the events of its own application and Twenty's
  const workspaceAppEvents = selectableAppEvents.filter(
    (appEvent) => getIsMetadataItemCustom(appEvent) || appEvent.isSystemEvent,
  );

  const addTrigger = async (trigger: Pick<Trigger, 'type' | 'settings'>) => {
    if (isPersistingTriggerList) {
      return;
    }

    const createdTrigger = await createTrigger({ targetId, ...trigger });

    if (isDefined(createdTrigger)) {
      openTriggerPage({ targetId, trigger: createdTrigger });
    }
  };

  const buildTriggerTypeOption = ({
    id,
    trigger,
    unavailableReason,
  }: Pick<TriggerTypeOption, 'id' | 'unavailableReason'> & {
    trigger: Pick<Trigger, 'type' | 'settings'>;
  }): TriggerTypeOption => ({
    ...getTriggerTypeLabelAndIcon(trigger),
    id,
    unavailableReason,
    onSelect: () => addTrigger(trigger),
  });

  const buildRecordTrigger = (action: string | null) => ({
    type: TriggerType.DATABASE_EVENT,
    settings: buildDefaultRecordEventTriggerSettings({
      objectMetadataId: defaultObjectMetadataId ?? null,
      action,
    }),
  });

  const recordTriggerOptions = [
    ...DATABASE_TRIGGER_TYPES.map(({ event }) =>
      buildTriggerTypeOption({ id: event, trigger: buildRecordTrigger(event) }),
    ),
    buildTriggerTypeOption({
      id: 'every-action',
      trigger: buildRecordTrigger(null),
      unavailableReason: wildcardUnavailableReason,
    }),
  ];

  const otherTriggerOptions = [
    buildTriggerTypeOption({
      id: TriggerType.CRON,
      trigger: {
        type: TriggerType.CRON,
        settings: buildDefaultCronTriggerSettings(
          convertScheduleToCronExpression(
            getDefaultTriggerSchedule(defaultScheduleType),
          ),
        ),
      },
    }),
    buildTriggerTypeOption({
      id: TriggerType.ROUTE,
      trigger: {
        type: TriggerType.ROUTE,
        settings: buildDefaultRouteTriggerSettings(defaultRoutePath),
      },
      unavailableReason: routeUnavailableReason,
    }),
  ];

  return (
    <TriggerTypePicker
      recordTriggerOptions={
        isDefined(defaultObjectMetadataId) ? recordTriggerOptions : []
      }
      otherTriggerOptions={otherTriggerOptions}
      appEvents={workspaceAppEvents}
      onAppEventSelect={({ universalIdentifier }) =>
        addTrigger({
          type: TriggerType.APP_EVENT,
          settings: buildDefaultAppEventTriggerSettings(universalIdentifier),
        })
      }
    />
  );
};
