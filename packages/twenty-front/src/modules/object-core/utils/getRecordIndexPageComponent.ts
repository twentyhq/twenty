import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { RecordIndexContainerGater } from '@/object-record/record-index/components/RecordIndexContainerGater';

const CORE_OBJECT_INDEX_PAGES = new Map<
  string,
  LazyExoticComponent<ComponentType>
>([
  [
    StandardObjectNameSingular.InboxThread,
    lazy(() =>
      import('@/inbox/components/InboxRecordIndex').then((module) => ({
        default: module.InboxRecordIndex,
      })),
    ),
  ],
]);

export const getRecordIndexPageComponent = (objectNameSingular: string) =>
  CORE_OBJECT_INDEX_PAGES.get(objectNameSingular) ?? RecordIndexContainerGater;
