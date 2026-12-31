import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { AppMenuItem } from '@/applications/components/AppMenuItem';
import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { TriggerTypeItem } from '@/triggers/components/TriggerTypeItem';
import { useAppEvents } from '@/triggers/hooks/useAppEvents';
import { useOpenTriggerSidePanelPage } from '@/triggers/hooks/useOpenTriggerSidePanelPage';
import { usePersistTrigger } from '@/triggers/hooks/usePersistTrigger';
import { useTriggersOfTarget } from '@/triggers/hooks/useTriggersOfTarget';
import { type Trigger } from '@/triggers/types/Trigger';
import { type TriggerTargetId } from '@/triggers/types/TriggerTargetId';
import { buildDefaultAppEventTriggerSettings } from '@/triggers/utils/buildDefaultAppEventTriggerSettings';
import { buildDefaultCronTriggerSettings } from '@/triggers/utils/buildDefaultCronTriggerSettings';
import { buildDefaultRecordEventTriggerSettings } from '@/triggers/utils/buildDefaultRecordEventTriggerSettings';
import { buildDefaultRouteTriggerSettings } from '@/triggers/utils/buildDefaultRouteTriggerSettings';
import { convertScheduleToCronExpression } from '@/triggers/utils/convertScheduleToCronExpression';
import { getDefaultTriggerObjectMetadataId } from '@/triggers/utils/getDefaultTriggerObjectMetadataId';
import { getDefaultTriggerSchedule } from '@/triggers/utils/getDefaultTriggerSchedule';
import { getTriggerTargetDefinition } from '@/triggers/utils/getTriggerTargetDefinition';
import { SidePanelStepListContainer } from '@/workflow/workflow-steps/components/SidePanelWorkflowSelectStepContainer';
import { DATABASE_TRIGGER_TYPES } from '@/workflow/workflow-trigger/constants/DatabaseTriggerTypes';
import { TriggerType } from '~/generated-metadata/graphql';

type TriggerTypeListProps = {
  targetId: TriggerTargetId;
};

export const TriggerTypeList = ({ targetId }: TriggerTypeListProps) => {
  const { t } = useLingui();
  const { triggers } = useTriggersOfTarget(targetId);
  const { createTrigger, isPersistingTriggerList } = usePersistTrigger();
  const { openTriggerPage } = useOpenTriggerSidePanelPage();
  const { objectMetadataItems } = useFilteredObjectMetadataItems();
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();
  const { selectableAppEvents, twentyStandardApplicationId } = useAppEvents();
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
    (appEvent) =>
      getIsMetadataItemCustom(appEvent) ||
      appEvent.applicationId === twentyStandardApplicationId,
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

  const buildRecordTrigger = (action: string | null) => ({
    type: TriggerType.DATABASE_EVENT,
    settings: buildDefaultRecordEventTriggerSettings({
      objectMetadataId: defaultObjectMetadataId ?? null,
      action,
    }),
  });

  const everyActionTrigger = buildRecordTrigger(null);
  const cronTrigger = {
    type: TriggerType.CRON,
    settings: buildDefaultCronTriggerSettings(
      convertScheduleToCronExpression(
        getDefaultTriggerSchedule(defaultScheduleType),
      ),
    ),
  };
  const routeTrigger = {
    type: TriggerType.ROUTE,
    settings: buildDefaultRouteTriggerSettings(defaultRoutePath),
  };

  return (
    <SidePanelStepListContainer>
      {isDefined(defaultObjectMetadataId) && (
        <CommandMenuItemSectionGroup heading={t`Data`}>
          {DATABASE_TRIGGER_TYPES.map(({ event }) => {
            const recordTrigger = buildRecordTrigger(event);

            return (
              <TriggerTypeItem
                key={event}
                trigger={recordTrigger}
                onClick={() => addTrigger(recordTrigger)}
              />
            );
          })}
          <TriggerTypeItem
            trigger={everyActionTrigger}
            unavailableReason={wildcardUnavailableReason}
            onClick={() => addTrigger(everyActionTrigger)}
          />
        </CommandMenuItemSectionGroup>
      )}
      <CommandMenuItemSectionGroup heading={t`Others`}>
        <TriggerTypeItem
          trigger={cronTrigger}
          onClick={() => addTrigger(cronTrigger)}
        />
        <TriggerTypeItem
          trigger={routeTrigger}
          unavailableReason={routeUnavailableReason}
          onClick={() => addTrigger(routeTrigger)}
        />
      </CommandMenuItemSectionGroup>
      {isNonEmptyArray(workspaceAppEvents) && (
        <CommandMenuItemSectionGroup heading={t`Events`}>
          {workspaceAppEvents.map(
            ({ universalIdentifier, applicationId, label }) => (
              <AppMenuItem
                key={universalIdentifier}
                applicationId={applicationId}
                text={label}
                onClick={() =>
                  addTrigger({
                    type: TriggerType.APP_EVENT,
                    settings:
                      buildDefaultAppEventTriggerSettings(universalIdentifier),
                  })
                }
              />
            ),
          )}
        </CommandMenuItemSectionGroup>
      )}
    </SidePanelStepListContainer>
  );
};
