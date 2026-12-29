import { type AllMetadataName } from 'twenty-shared/metadata';
import { isUndefined } from '@sniptt/guards';

import { WORKSPACE_OWNED_PROPERTIES_BY_METADATA_NAME } from 'src/engine/metadata-modules/flat-entity/constant/workspace-owned-properties-by-metadata-name.constant';

export const pickWorkspaceOwnedProperties = ({
  metadataName,
  flatEntity,
}: {
  metadataName: AllMetadataName;
  flatEntity: object;
}): Record<string, unknown> => {
  const workspaceOwnedProperties: ReadonlySet<string> = new Set(
    WORKSPACE_OWNED_PROPERTIES_BY_METADATA_NAME[metadataName] ?? [],
  );

  return Object.fromEntries(
    Object.entries(flatEntity).filter(
      ([property, value]) =>
        // null is a value the workspace holds; only a missing one predates the property
        workspaceOwnedProperties.has(property) && !isUndefined(value),
    ),
  );
};
