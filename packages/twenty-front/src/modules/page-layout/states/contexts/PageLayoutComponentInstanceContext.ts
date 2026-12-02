import { createComponentInstanceContext } from '@/ui/utilities/state/component-state/utils/createComponentInstanceContext';

export const PageLayoutComponentInstanceContext =
  createComponentInstanceContext<{
    instanceId: string;
    surfaceInstanceId?: string;
  }>();
