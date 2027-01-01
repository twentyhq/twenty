import { type PageLayoutManifest } from 'twenty-shared/application';
import { PageLayoutWidth } from 'twenty-shared/types';

import { type UniversalFlatPageLayout } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout.type';

export const fromPageLayoutManifestToUniversalFlatPageLayout = ({
  pageLayoutManifest,
  applicationUniversalIdentifier,
  now,
}: {
  pageLayoutManifest: PageLayoutManifest;
  applicationUniversalIdentifier: string;
  now: string;
}): UniversalFlatPageLayout => {
  return {
    universalIdentifier: pageLayoutManifest.universalIdentifier,
    applicationUniversalIdentifier,
    name: pageLayoutManifest.name,
    type: pageLayoutManifest.type,
    objectMetadataUniversalIdentifier:
      pageLayoutManifest.objectUniversalIdentifier ?? null,
    defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier:
      pageLayoutManifest.defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier ??
      null,
    navigationMenuItemUniversalIdentifiers: [],
    tabUniversalIdentifiers: [],
    filterUniversalIdentifiers: [],
    isSystemSideEffect: false,
    isFirstTabPinned: pageLayoutManifest.isFirstTabPinned ?? true,
    width: pageLayoutManifest.width ?? PageLayoutWidth.WIDE,
    isPrivate: false,
    createdByUserWorkspaceId: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
};
