import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getEffectiveViewIsPrivate } from 'src/engine/metadata-modules/view/utils/get-effective-view-is-private.util';
import { type HiddenPrivatableUniversalIdentifiers } from 'src/engine/permissions/metadata-permissions/types/hidden-privatable-universal-identifiers.type';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';

const collectHiddenUniversalIdentifiers = <
  TFlatEntity extends PrivatableEntity & { universalIdentifier: string },
>({
  byUniversalIdentifier = {},
  getIsPrivate,
  authContext,
}: {
  byUniversalIdentifier?: Partial<Record<string, TFlatEntity>>;
  getIsPrivate: (flatEntity: TFlatEntity) => boolean;
  authContext: WorkspaceAuthContext | null;
}): Set<string> =>
  new Set(
    Object.values(byUniversalIdentifier)
      .filter(isDefined)
      .filter(
        (flatEntity) =>
          !isPrivatableEntityVisibleToCaller({
            privatableEntity: {
              isPrivate: getIsPrivate(flatEntity),
              createdByUserWorkspaceId: flatEntity.createdByUserWorkspaceId,
            },
            authContext,
          }),
      )
      .map(({ universalIdentifier }) => universalIdentifier),
  );

export const getHiddenPrivatableUniversalIdentifiers = ({
  flatEntityMaps: { flatViewMaps, flatWorkflowMaps, flatAgentMaps },
  authContext,
}: {
  flatEntityMaps: Partial<
    Pick<
      AllFlatEntityMaps,
      'flatViewMaps' | 'flatWorkflowMaps' | 'flatAgentMaps'
    >
  >;
  authContext: WorkspaceAuthContext | null;
}): HiddenPrivatableUniversalIdentifiers => ({
  view: collectHiddenUniversalIdentifiers({
    byUniversalIdentifier: flatViewMaps?.byUniversalIdentifier,
    getIsPrivate: getEffectiveViewIsPrivate,
    authContext,
  }),
  workflow: collectHiddenUniversalIdentifiers({
    byUniversalIdentifier: flatWorkflowMaps?.byUniversalIdentifier,
    getIsPrivate: (flatWorkflow) => flatWorkflow.isPrivate,
    authContext,
  }),
  agent: collectHiddenUniversalIdentifiers({
    byUniversalIdentifier: flatAgentMaps?.byUniversalIdentifier,
    getIsPrivate: (flatAgent) => flatAgent.isPrivate,
    authContext,
  }),
});
