import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';

export type PrivatableEntityVisibilityPredicate = (
  privatableEntity: PrivatableEntity & { id: string },
) => boolean;
