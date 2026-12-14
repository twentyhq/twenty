import { type UniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-field.type';
import { type UniversalFlatViewFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-filter.type';
import { type UniversalFlatViewSort } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-sort.type';
import { type UniversalFlatView } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view.type';

export type AgentChatChannelViewsToCreate = {
  viewsToCreate: (UniversalFlatView & { id: string })[];
  viewFiltersToCreate: (UniversalFlatViewFilter & { id: string })[];
  viewFieldsToCreate: UniversalFlatViewField[];
  viewSortsToCreate: (UniversalFlatViewSort & { id: string })[];
};
