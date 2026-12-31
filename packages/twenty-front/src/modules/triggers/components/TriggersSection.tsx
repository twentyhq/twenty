import { useLingui } from '@lingui/react/macro';
import { MAX_TRIGGERS_PER_TARGET } from 'twenty-shared/application';
import { Section } from 'twenty-ui/components/layout';
import { IconPlus } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { TriggerPauseButton } from '@/triggers/components/TriggerPauseButton';
import { TriggerTypeIcon } from '@/triggers/components/TriggerTypeIcon';
import { useGetTriggerDescription } from '@/triggers/hooks/useGetTriggerDescription';
import { useOpenTriggerSidePanelPage } from '@/triggers/hooks/useOpenTriggerSidePanelPage';
import { usePersistTrigger } from '@/triggers/hooks/usePersistTrigger';
import { useTriggersOfTarget } from '@/triggers/hooks/useTriggersOfTarget';
import { type Trigger } from '@/triggers/types/Trigger';
import { type TriggerTargetId } from '@/triggers/types/TriggerTargetId';
import { getTriggerTargetDefinition } from '@/triggers/utils/getTriggerTargetDefinition';
import { getTriggerTypeLabelAndIcon } from '@/triggers/utils/getTriggerTypeLabelAndIcon';
import { SectionList } from '@/ui/layout/section-list/components/SectionList';
import { SectionListBody } from '@/ui/layout/section-list/components/SectionListBody';
import { type SectionListItem } from '@/ui/layout/section-list/types/SectionListItem';

type TriggersSectionProps = {
  targetId: TriggerTargetId;
  isReadOnly: boolean;
};

export const TriggersSection = ({
  targetId,
  isReadOnly,
}: TriggersSectionProps) => {
  const { t } = useLingui();
  const { openTriggerPage, openTriggerTypePage } =
    useOpenTriggerSidePanelPage();
  const { triggers, isLoading } = useTriggersOfTarget(targetId);
  const { deleteTrigger } = usePersistTrigger();
  const { getTriggerDescription } = useGetTriggerDescription();
  const { sectionDescription, emptyMessage } =
    getTriggerTargetDefinition(targetId);

  const getItemActions = ({
    trigger,
    triggerLabel,
  }: {
    trigger: Trigger;
    triggerLabel: string;
  }): Pick<SectionListItem, 'view' | 'edit' | 'remove'> => {
    const openTrigger = () => openTriggerPage({ targetId, trigger });

    if (isReadOnly) {
      return { view: { label: t`View ${triggerLabel}`, onClick: openTrigger } };
    }

    return {
      edit: { label: t`Edit ${triggerLabel}`, onClick: openTrigger },
      remove: {
        label: t`Remove ${triggerLabel}`,
        onClick: () => deleteTrigger(trigger.id),
      },
    };
  };

  const items: SectionListItem[] = triggers.map((trigger) => {
    const { label } = getTriggerTypeLabelAndIcon(trigger);
    const description = getTriggerDescription(trigger);
    const triggerLabel = `${label}, ${description}`;

    return {
      id: trigger.id,
      label,
      description,
      icon: <TriggerTypeIcon trigger={trigger} />,
      leadingAction: (
        <TriggerPauseButton trigger={trigger} triggerLabel={triggerLabel} />
      ),
      ...getItemActions({ trigger, triggerLabel }),
    };
  });

  return (
    <Section.Root>
      <Section.Header title={t`Triggers`} description={t(sectionDescription)} />
      <SectionListBody>
        <SectionList items={items} emptyMessage={t(emptyMessage)} />
        {!isReadOnly && (
          <Button
            variant="outline"
            startIcon={<IconPlus />}
            disabled={isLoading || triggers.length >= MAX_TRIGGERS_PER_TARGET}
            onClick={() => openTriggerTypePage(targetId)}
          >{t`Add trigger`}</Button>
        )}
      </SectionListBody>
    </Section.Root>
  );
};
