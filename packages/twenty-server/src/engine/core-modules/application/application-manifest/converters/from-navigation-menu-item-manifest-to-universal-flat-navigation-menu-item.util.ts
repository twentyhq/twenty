import {
  normalizeNavigationMenuItemManifest,
  type NavigationMenuItemManifest,
} from 'twenty-shared/application';

import { fromConditionalAvailabilityExpressionToNodeOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-conditional-availability-expression-to-node-or-throw.util';
import { type UniversalFlatNavigationMenuItem } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-navigation-menu-item.type';

export const fromNavigationMenuItemManifestToUniversalFlatNavigationMenuItem =
  ({
    navigationMenuItemManifest,
    applicationUniversalIdentifier,
    now,
  }: {
    navigationMenuItemManifest: NavigationMenuItemManifest;
    applicationUniversalIdentifier: string;
    now: string;
  }): UniversalFlatNavigationMenuItem => {
    return {
      universalIdentifier: navigationMenuItemManifest.universalIdentifier,
      applicationUniversalIdentifier,
      type: navigationMenuItemManifest.type,
      name: navigationMenuItemManifest.name ?? null,
      icon: navigationMenuItemManifest.icon ?? null,
      color: navigationMenuItemManifest.color ?? null,
      position: navigationMenuItemManifest.position,
      viewUniversalIdentifier:
        navigationMenuItemManifest.viewUniversalIdentifier ?? null,
      link: navigationMenuItemManifest.link ?? null,
      nativePageKey: navigationMenuItemManifest.nativePageKey ?? null,
      builtInSectionKey: navigationMenuItemManifest.builtInSectionKey ?? null,
      visibleItemLimit: navigationMenuItemManifest.visibleItemLimit ?? null,
      conditionalAvailability:
        fromConditionalAvailabilityExpressionToNodeOrThrow({
          expression: navigationMenuItemManifest.conditionalAvailability,
          metadataName: 'navigationMenuItem',
          fields: undefined,
          savedConditionalAvailability: undefined,
          existingApplicationState: undefined,
          entityLabel:
            navigationMenuItemManifest.name ??
            navigationMenuItemManifest.universalIdentifier,
        }),
      parentUniversalIdentifier:
        normalizeNavigationMenuItemManifest(navigationMenuItemManifest)
          .parentUniversalIdentifier ?? null,
      targetObjectMetadataUniversalIdentifier:
        navigationMenuItemManifest.targetObjectUniversalIdentifier ?? null,
      pageLayoutUniversalIdentifier:
        navigationMenuItemManifest.pageLayoutUniversalIdentifier ?? null,
      agentChatChannelUniversalIdentifier: null,
      workflowUniversalIdentifier: null,
      agentUniversalIdentifier: null,
      targetRecordId: null,
      userWorkspaceId: null,
      isActive: true,
      overrides: null,
      createdAt: now,
      updatedAt: now,
    };
  };
