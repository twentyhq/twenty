import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useContext } from 'react';

export const useIsWorkflowRunStepShownInPane = () =>
  useContext(PaneContext)?.panePosition === 'second';
