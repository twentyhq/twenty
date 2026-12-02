import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const pageLayoutEditingWidgetTabListIdComponentState =
  createAtomComponentState<string | null>({
    key: 'pageLayoutEditingWidgetTabListIdComponentState',
    defaultValue: null,
    componentInstanceContext: PageLayoutComponentInstanceContext,
  });
