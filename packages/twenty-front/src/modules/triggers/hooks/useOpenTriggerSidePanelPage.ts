import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { SidePanelPages } from 'twenty-shared/types';
import { IconBolt } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { v4 } from 'uuid';

import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { sidePanelTriggerIdComponentState } from '@/triggers/states/sidePanelTriggerIdComponentState';
import { sidePanelTriggerTargetIdComponentState } from '@/triggers/states/sidePanelTriggerTargetIdComponentState';
import { type Trigger } from '@/triggers/types/Trigger';
import { type TriggerTargetId } from '@/triggers/types/TriggerTargetId';
import { getTriggerTypeLabelAndIcon } from '@/triggers/utils/getTriggerTypeLabelAndIcon';

export const useOpenTriggerSidePanelPage = () => {
  const { t } = useLingui();
  const store = useStore();
  const { getIcon } = useIcons();
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openTriggerTypePage = (targetId: TriggerTargetId) => {
    const pageId = v4();

    store.set(
      sidePanelTriggerTargetIdComponentState.atomFamily({ instanceId: pageId }),
      targetId,
    );

    navigateSidePanelMenu({
      page: SidePanelPages.TriggerType,
      pageTitle: t`Add trigger`,
      pageIcon: IconBolt,
      pageId,
      resetNavigationStack: true,
    });
  };

  const openTriggerPage = ({
    targetId,
    trigger,
  }: {
    targetId: TriggerTargetId;
    trigger: Pick<Trigger, 'id' | 'settings'>;
  }) => {
    const pageId = v4();
    const { label, icon } = getTriggerTypeLabelAndIcon(trigger);

    store.set(
      sidePanelTriggerTargetIdComponentState.atomFamily({ instanceId: pageId }),
      targetId,
    );
    store.set(
      sidePanelTriggerIdComponentState.atomFamily({ instanceId: pageId }),
      trigger.id,
    );

    navigateSidePanelMenu({
      page: SidePanelPages.Trigger,
      pageTitle: label,
      pageIcon: getIcon(icon),
      pageId,
      resetNavigationStack: true,
    });
  };

  return { openTriggerTypePage, openTriggerPage };
};
