import { typedObjectEntries } from 'twenty-shared/utils';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { type AllStandardObjectName } from 'src/engine/workspace-manager/twenty-standard-application/types/all-standard-object-name.type';
import { computeStandardAgentChatThreadViewSorts } from 'src/engine/workspace-manager/twenty-standard-application/utils/view-sort/compute-standard-agent-chat-thread-view-sorts.util';
import { type CreateStandardViewSortArgs } from 'src/engine/workspace-manager/twenty-standard-application/utils/view-sort/create-standard-view-sort-flat-metadata.util';

type StandardViewSortBuilder<P extends AllStandardObjectName> = (
  args: Omit<CreateStandardViewSortArgs<P>, 'context'>,
) => Record<string, FlatViewSort>;

const STANDARD_FLAT_VIEW_SORT_METADATA_BUILDERS_BY_OBJECT_NAME = {
  agentChatThread: computeStandardAgentChatThreadViewSorts,
} as const satisfies {
  [P in AllStandardObjectName]?: StandardViewSortBuilder<P>;
};

export const buildStandardFlatViewSortMetadataMaps = (
  args: Omit<CreateStandardViewSortArgs, 'context' | 'objectName'>,
): FlatEntityMaps<FlatViewSort> => {
  const allViewSortMetadatas: FlatViewSort[] = typedObjectEntries(
    STANDARD_FLAT_VIEW_SORT_METADATA_BUILDERS_BY_OBJECT_NAME,
  ).flatMap(([objectName, builder]) =>
    Object.values(builder({ ...args, objectName })),
  );

  let flatViewSortMaps = createEmptyFlatEntityMaps();

  for (const viewSortMetadata of allViewSortMetadatas) {
    flatViewSortMaps = addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: viewSortMetadata,
      flatEntityMaps: flatViewSortMaps,
    });
  }

  return flatViewSortMaps;
};
