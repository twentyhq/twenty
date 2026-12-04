import { type CommandMenuCoreObjectName } from 'twenty-shared/types';
import { createContextStoreComponentState } from '@/context-store/utils/createContextStoreComponentState';

export const contextStoreCurrentCoreObjectNameComponentState =
  createContextStoreComponentState<CommandMenuCoreObjectName | null>({
    key: 'contextStoreCurrentCoreObjectNameComponentState',
    defaultValue: null,
  });
