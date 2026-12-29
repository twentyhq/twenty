import { useLingui } from '@lingui/react/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';

import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { CoreAgentTriggerTypeItem } from '@/object-core/agents/components/CoreAgentTriggerTypeItem';
import { useOpenCoreAgentSidePanelPage } from '@/object-core/agents/hooks/useOpenCoreAgentSidePanelPage';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { getCoreAgentDefaultTriggerObjectMetadataId } from '@/object-core/agents/utils/getCoreAgentDefaultTriggerObjectMetadataId';
import { getCoreAgentTriggerTypeLabelAndIcon } from '@/object-core/agents/utils/getCoreAgentTriggerTypeLabelAndIcon';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { usePersistTrigger } from '@/triggers/hooks/usePersistTrigger';
import { useTriggersOfTarget } from '@/triggers/hooks/useTriggersOfTarget';
import { type Trigger } from '@/triggers/types/Trigger';
import { buildDefaultCronTriggerSettings } from '@/triggers/utils/buildDefaultCronTriggerSettings';
import { buildDefaultRecordEventTriggerSettings } from '@/triggers/utils/buildDefaultRecordEventTriggerSettings';
import { convertScheduleToCronExpression } from '@/triggers/utils/convertScheduleToCronExpression';
import { getDefaultTriggerSchedule } from '@/triggers/utils/getDefaultTriggerSchedule';
import { SidePanelStepListContainer } from '@/workflow/workflow-steps/components/SidePanelWorkflowSelectStepContainer';
import { DATABASE_TRIGGER_TYPES } from '@/workflow/workflow-trigger/constants/DatabaseTriggerTypes';
import { TriggerType } from '~/generated-metadata/graphql';

type CoreAgentTriggerTypeListProps = {
  agent: CoreAgent;
};

export const CoreAgentTriggerTypeList = ({
  agent,
}: CoreAgentTriggerTypeListProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const { triggers } = useTriggersOfTarget({ agentId: agent.id });
  const { createTrigger, isPersistingTriggerList } = usePersistTrigger();
  const { openCoreAgentSidePanelPage } = useOpenCoreAgentSidePanelPage();
  const { objectMetadataItems } = useFilteredObjectMetadataItems();

  const defaultObjectMetadataId = getCoreAgentDefaultTriggerObjectMetadataId({
    triggers,
    objectMetadataItems: objectMetadataItems.filter(({ isActive }) => isActive),
  });

  const addTrigger = async (trigger: Pick<Trigger, 'type' | 'settings'>) => {
    if (isPersistingTriggerList) {
      return;
    }

    const createdTrigger = await createTrigger({
      targetId: { agentId: agent.id },
      ...trigger,
    });

    if (!isDefined(createdTrigger)) {
      return;
    }

    const { label, icon } = getCoreAgentTriggerTypeLabelAndIcon(createdTrigger);

    openCoreAgentSidePanelPage({
      agentId: agent.id,
      triggerId: createdTrigger.id,
      page: SidePanelPages.AgentCoreTrigger,
      pageTitle: label,
      pageIcon: getIcon(icon),
    });
  };

  const cronTrigger = {
    type: TriggerType.CRON,
    settings: buildDefaultCronTriggerSettings(
      convertScheduleToCronExpression(getDefaultTriggerSchedule('DAYS')),
    ),
  };
  const recordTriggerActions = isDefined(defaultObjectMetadataId)
    ? DATABASE_TRIGGER_TYPES.map(({ event }) => event)
    : [];

  return (
    <SidePanelStepListContainer>
      <CommandMenuItemSectionGroup heading={t`Data`}>
        {recordTriggerActions.map((action) => {
          const trigger = {
            type: TriggerType.DATABASE_EVENT,
            settings: buildDefaultRecordEventTriggerSettings({
              objectMetadataId: defaultObjectMetadataId ?? null,
              action,
            }),
          };

          return (
            <CoreAgentTriggerTypeItem
              key={action}
              trigger={trigger}
              onClick={() => addTrigger(trigger)}
            />
          );
        })}
      </CommandMenuItemSectionGroup>
      <CommandMenuItemSectionGroup heading={t`Others`}>
        <CoreAgentTriggerTypeItem
          trigger={cronTrigger}
          onClick={() => addTrigger(cronTrigger)}
        />
      </CommandMenuItemSectionGroup>
    </SidePanelStepListContainer>
  );
};
