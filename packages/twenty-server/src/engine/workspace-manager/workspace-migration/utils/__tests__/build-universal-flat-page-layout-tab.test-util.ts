import { PageLayoutTabLayoutMode } from 'twenty-shared/types';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export const buildUniversalFlatPageLayoutTab = ({
  universalIdentifier,
  pageLayoutUniversalIdentifier,
}: {
  universalIdentifier: string;
  pageLayoutUniversalIdentifier: string;
}): AllUniversalWorkspaceMigrationAction<
  'create',
  'pageLayoutTab'
>['flatEntities'][number] => ({
  universalIdentifier,
  pageLayoutUniversalIdentifier,
  applicationUniversalIdentifier: 'application',
  title: 'Tab',
  position: 0,
  icon: null,
  layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
  conditionalAvailability: null,
  overrides: null,
  isActive: true,
  isSystemSideEffect: false,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  deletedAt: null,
});
