import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';

export type VisibilityCandidate = Pick<PrivatableEntity, 'isPrivate'> &
  Partial<Pick<PrivatableEntity, 'createdByUserWorkspaceId'>> & {
    universalIdentifier: string;
  };
