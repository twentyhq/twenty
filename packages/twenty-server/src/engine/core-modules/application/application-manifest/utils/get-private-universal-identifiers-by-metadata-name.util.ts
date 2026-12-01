import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getEffectiveViewIsPrivate } from 'src/engine/metadata-modules/view/utils/get-effective-view-is-private.util';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';

const collectPrivateUniversalIdentifiers = <
  TFlatEntity extends { universalIdentifier: string },
>({
  byUniversalIdentifier,
  isPrivate,
}: {
  byUniversalIdentifier: Partial<Record<string, TFlatEntity>>;
  isPrivate: (flatEntity: TFlatEntity) => boolean;
}): Set<string> =>
  new Set(
    Object.values(byUniversalIdentifier)
      .filter(isDefined)
      .filter((flatEntity) => isPrivate(flatEntity))
      .map((flatEntity) => flatEntity.universalIdentifier),
  );

export const getPrivateUniversalIdentifiersByMetadataName = ({
  flatViewMaps,
  flatWorkflowMaps,
  flatAgentMaps,
}: Pick<
  AllFlatEntityMaps,
  'flatViewMaps' | 'flatWorkflowMaps' | 'flatAgentMaps'
>): Record<PrivatableMetadataName, Set<string>> => ({
  view: collectPrivateUniversalIdentifiers({
    byUniversalIdentifier: flatViewMaps.byUniversalIdentifier,
    isPrivate: (flatView) => getEffectiveViewIsPrivate(flatView),
  }),
  workflow: collectPrivateUniversalIdentifiers({
    byUniversalIdentifier: flatWorkflowMaps.byUniversalIdentifier,
    isPrivate: (flatWorkflow) => flatWorkflow.isPrivate,
  }),
  agent: collectPrivateUniversalIdentifiers({
    byUniversalIdentifier: flatAgentMaps.byUniversalIdentifier,
    isPrivate: (flatAgent) => flatAgent.isPrivate,
  }),
});
