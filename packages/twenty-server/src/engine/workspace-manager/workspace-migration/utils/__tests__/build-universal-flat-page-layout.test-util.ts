import { PageLayoutType, PageLayoutWidth } from 'twenty-shared/types';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export const buildUniversalFlatPageLayout = ({
  universalIdentifier,
  defaultTabUniversalIdentifier = null,
}: {
  universalIdentifier: string;
  defaultTabUniversalIdentifier?: string | null;
}): AllUniversalWorkspaceMigrationAction<
  'create',
  'pageLayout'
>['flatEntities'][number] => ({
  universalIdentifier,
  applicationUniversalIdentifier: 'application',
  name: 'Layout',
  type: PageLayoutType.RECORD_PAGE,
  isSystemSideEffect: false,
  isFirstTabPinned: false,
  width: PageLayoutWidth.WIDE,
  isPrivate: false,
  createdByUserWorkspaceId: null,
  objectMetadataUniversalIdentifier: null,
  defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier:
    defaultTabUniversalIdentifier,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  deletedAt: null,
});
