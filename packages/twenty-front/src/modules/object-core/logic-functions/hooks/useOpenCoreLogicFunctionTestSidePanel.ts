import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { SidePanelPages } from 'twenty-shared/types';
import { IconPlayerPlay } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { coreLogicFunctionSidePanelLogicFunctionIdComponentState } from '@/object-core/logic-functions/states/coreLogicFunctionSidePanelLogicFunctionIdComponentState';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

export const useOpenCoreLogicFunctionTestSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openCoreLogicFunctionTestSidePanel = (logicFunctionId: string) => {
    const pageId = v4();

    store.set(
      coreLogicFunctionSidePanelLogicFunctionIdComponentState.atomFamily({
        instanceId: pageId,
      }),
      logicFunctionId,
    );

    navigateSidePanelMenu({
      page: SidePanelPages.LogicFunctionCoreTest,
      pageTitle: t`Test function`,
      pageIcon: IconPlayerPlay,
      pageId,
      resetNavigationStack: true,
    });
  };

  return { openCoreLogicFunctionTestSidePanel };
};
