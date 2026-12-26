import { useLingui } from '@lingui/react/macro';
import { useToast } from 'twenty-ui/components/feedback';
import { IconSwitchHorizontal } from 'twenty-ui/icon';

import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { CORE_WORKFLOW_SETTINGS_ITEM_IDS } from '@/object-core/workflows/constants/CoreWorkflowSettingsItemIds';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { useRunCoreWorkflowsAsMe } from '@/workflow/run-identity/hooks/useRunCoreWorkflowsAsMe';
import { logError } from '~/utils/logError';

type RunWorkflowAsMeSettingItemProps = {
  coreWorkflowId: string;
};

export const RunWorkflowAsMeSettingItem = ({
  coreWorkflowId,
}: RunWorkflowAsMeSettingItemProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { runCoreWorkflowsAsMe, isChangingRunIdentity } =
    useRunCoreWorkflowsAsMe();

  const handleClick = async () => {
    try {
      await runCoreWorkflowsAsMe([coreWorkflowId]);
      enqueueToast({
        status: 'success',
        children: t`This workflow now runs as you`,
      });
    } catch (error) {
      logError(error);
      enqueueToast({
        status: 'error',
        children: t`Could not change who this workflow runs as`,
      });
    }
  };

  return (
    <SelectableListItem
      itemId={CORE_WORKFLOW_SETTINGS_ITEM_IDS.RUN_AS_ME}
      onEnter={handleClick}
    >
      <CommandMenuItem
        id={CORE_WORKFLOW_SETTINGS_ITEM_IDS.RUN_AS_ME}
        Icon={IconSwitchHorizontal}
        label={t`Run as me`}
        disabled={isChangingRunIdentity}
        onClick={handleClick}
      />
    </SelectableListItem>
  );
};
