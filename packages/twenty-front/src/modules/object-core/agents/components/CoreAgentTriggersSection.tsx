import { useLingui } from '@lingui/react/macro';
import { MAX_TRIGGERS_PER_TARGET } from 'twenty-shared/application';
import { SidePanelPages } from 'twenty-shared/types';
import { Section } from 'twenty-ui/components/layout';
import { IconBolt, IconPlus } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Button } from 'twenty-ui/primitives/input';

import { CoreAgentSectionList } from '@/object-core/agents/components/CoreAgentSectionList';
import { CoreAgentSectionBody } from '@/object-core/agents/components/CoreAgentSectionBody';
import { CoreAgentTriggerTypeIcon } from '@/object-core/agents/components/CoreAgentTriggerTypeIcon';
import { useGetCoreAgentTriggerDescription } from '@/object-core/agents/hooks/useGetCoreAgentTriggerDescription';
import { useOpenCoreAgentSidePanelPage } from '@/object-core/agents/hooks/useOpenCoreAgentSidePanelPage';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { type CoreAgentSectionListItem } from '@/object-core/agents/types/CoreAgentSectionListItem';
import { getCoreAgentTriggerTypeLabelAndIcon } from '@/object-core/agents/utils/getCoreAgentTriggerTypeLabelAndIcon';
import { TriggerPauseButton } from '@/triggers/components/TriggerPauseButton';
import { usePersistTrigger } from '@/triggers/hooks/usePersistTrigger';
import { useTriggersOfTarget } from '@/triggers/hooks/useTriggersOfTarget';

type CoreAgentTriggersSectionProps = {
  agent: CoreAgent;
  isReadOnly: boolean;
};

export const CoreAgentTriggersSection = ({
  agent,
  isReadOnly,
}: CoreAgentTriggersSectionProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const { openCoreAgentSidePanelPage } = useOpenCoreAgentSidePanelPage();
  const { triggers, isLoading } = useTriggersOfTarget({ agentId: agent.id });
  const { deleteTrigger } = usePersistTrigger();
  const { getCoreAgentTriggerDescription } =
    useGetCoreAgentTriggerDescription();

  const items: CoreAgentSectionListItem[] = triggers.map((trigger) => {
    const { label, icon } = getCoreAgentTriggerTypeLabelAndIcon(trigger);
    const description = getCoreAgentTriggerDescription(trigger);

    return {
      id: trigger.id,
      label,
      description,
      icon: <CoreAgentTriggerTypeIcon trigger={trigger} />,
      leadingAction: (
        <TriggerPauseButton
          trigger={trigger}
          triggerLabel={`${label}, ${description}`}
        />
      ),
      edit: isReadOnly
        ? undefined
        : {
            label: t`Edit ${label}, ${description}`,
            onClick: () =>
              openCoreAgentSidePanelPage({
                agentId: agent.id,
                triggerId: trigger.id,
                page: SidePanelPages.AgentCoreTrigger,
                pageTitle: label,
                pageIcon: getIcon(icon),
              }),
          },
      remove: isReadOnly
        ? undefined
        : {
            label: t`Remove ${label}, ${description}`,
            onClick: () => deleteTrigger(trigger.id),
          },
    };
  });

  return (
    <Section.Root>
      <Section.Header
        title={t`Trigger`}
        description={t`When should this agent run on its own`}
      />
      <CoreAgentSectionBody>
        <CoreAgentSectionList
          items={items}
          emptyMessage={t`This agent only runs when a workflow, an app or the API calls it.`}
        />
        {!isReadOnly && (
          <Button
            variant="outline"
            startIcon={<IconPlus />}
            disabled={isLoading || triggers.length >= MAX_TRIGGERS_PER_TARGET}
            onClick={() =>
              openCoreAgentSidePanelPage({
                agentId: agent.id,
                page: SidePanelPages.AgentCoreTriggerType,
                pageTitle: t`Add trigger`,
                pageIcon: IconBolt,
              })
            }
          >{t`Add trigger`}</Button>
        )}
      </CoreAgentSectionBody>
    </Section.Root>
  );
};
