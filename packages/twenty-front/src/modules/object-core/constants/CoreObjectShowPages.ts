import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { LEGACY_AGENT_CHAT_THREAD_OBJECT_NAME_SINGULAR } from '@/object-core/constants/LegacyAgentChatThreadObjectNameSingular';
import { type CoreObjectShowPageProps } from '@/object-core/types/CoreObjectShowPageProps';

type CoreObjectShowPageComponent = LazyExoticComponent<
  ComponentType<CoreObjectShowPageProps>
>;

export const CORE_OBJECT_SHOW_PAGES: ReadonlyMap<
  string,
  CoreObjectShowPageComponent
> = new Map<string, CoreObjectShowPageComponent>([
  [
    StandardObjectNameSingular.Workflow,
    lazy(() =>
      import('~/pages/object-core/WorkflowCoreObjectShowPage').then(
        (module) => ({
          default: module.WorkflowCoreObjectShowPage,
        }),
      ),
    ),
  ],
  [
    StandardObjectNameSingular.AgentChatThread,
    lazy(() =>
      import('@/inbox/components/AiChatThreadRecordView').then((module) => ({
        default: module.AiChatThreadRecordView,
      })),
    ),
  ],
  [
    LEGACY_AGENT_CHAT_THREAD_OBJECT_NAME_SINGULAR,
    lazy(() =>
      import('@/inbox/components/AiChatThreadRecordView').then((module) => ({
        default: module.AiChatThreadRecordView,
      })),
    ),
  ],
]);
