import { isNonEmptyString } from '@sniptt/guards';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';

type ProbedFlatEntity = Record<string, unknown>;

type FlatEntityMapsByUniversalIdentifier = {
  byUniversalIdentifier: Partial<Record<string, ProbedFlatEntity>>;
};

type PrivatableParentRelation = {
  metadataName: PrivatableMetadataName;
  universalForeignKey: string;
};

const getPrivatableParentRelations = (
  metadataName: AllMetadataName,
): PrivatableParentRelation[] =>
  Object.values(ALL_MANY_TO_ONE_METADATA_RELATIONS[metadataName]).filter(
    (relation): relation is PrivatableParentRelation =>
      isDefined(relation) && isPrivatableMetadataName(relation.metadataName),
  );

const omitFlatEntities = <
  TFlatEntityMaps extends FlatEntityMapsByUniversalIdentifier,
>({
  flatEntityMaps,
  universalIdentifiers,
}: {
  flatEntityMaps: TFlatEntityMaps;
  universalIdentifiers: Set<string>;
}): TFlatEntityMaps => ({
  ...flatEntityMaps,
  byUniversalIdentifier: Object.fromEntries(
    Object.entries(flatEntityMaps.byUniversalIdentifier).filter(
      ([universalIdentifier]) => !universalIdentifiers.has(universalIdentifier),
    ),
  ),
});

export const leavePrivateMetadataOutOfFlatEntityMaps = <
  TFlatEntityMaps extends FlatEntityMapsByUniversalIdentifier,
>({
  metadataName,
  fromFlatEntityMaps,
  toFlatEntityMaps,
  privateUniversalIdentifiersByMetadataName,
}: {
  metadataName: AllMetadataName;
  fromFlatEntityMaps: TFlatEntityMaps;
  toFlatEntityMaps: TFlatEntityMaps;
  privateUniversalIdentifiersByMetadataName: Record<
    PrivatableMetadataName,
    Set<string>
  >;
}): {
  fromFlatEntityMaps: TFlatEntityMaps;
  toFlatEntityMaps: TFlatEntityMaps;
} => {
  const privateUniversalIdentifiers = isPrivatableMetadataName(metadataName)
    ? privateUniversalIdentifiersByMetadataName[metadataName]
    : new Set<string>();

  const privateParentRelations = getPrivatableParentRelations(
    metadataName,
  ).filter(
    (relation) =>
      privateUniversalIdentifiersByMetadataName[relation.metadataName].size > 0,
  );

  if (
    privateUniversalIdentifiers.size === 0 &&
    privateParentRelations.length === 0
  ) {
    return { fromFlatEntityMaps, toFlatEntityMaps };
  }

  const hasPrivateParent = ([, flatEntity]: [
    string,
    ProbedFlatEntity | undefined,
  ]): boolean =>
    isDefined(flatEntity) &&
    privateParentRelations.some((relation) => {
      const parentUniversalIdentifier =
        flatEntity[relation.universalForeignKey];

      return (
        isNonEmptyString(parentUniversalIdentifier) &&
        privateUniversalIdentifiersByMetadataName[relation.metadataName].has(
          parentUniversalIdentifier,
        )
      );
    });

  const ownedEntriesToLeaveOut = Object.entries(
    fromFlatEntityMaps.byUniversalIdentifier,
  ).filter(
    ([universalIdentifier, flatEntity]) =>
      privateUniversalIdentifiers.has(universalIdentifier) ||
      hasPrivateParent([universalIdentifier, flatEntity]),
  );
  const manifestEntriesWithPrivateParent = Object.entries(
    toFlatEntityMaps.byUniversalIdentifier,
  ).filter(hasPrivateParent);

  const universalIdentifiersToLeaveOut = new Set(
    [...ownedEntriesToLeaveOut, ...manifestEntriesWithPrivateParent].map(
      ([universalIdentifier]) => universalIdentifier,
    ),
  );

  if (universalIdentifiersToLeaveOut.size === 0) {
    return { fromFlatEntityMaps, toFlatEntityMaps };
  }

  return {
    fromFlatEntityMaps: omitFlatEntities({
      flatEntityMaps: fromFlatEntityMaps,
      universalIdentifiers: universalIdentifiersToLeaveOut,
    }),
    toFlatEntityMaps: omitFlatEntities({
      flatEntityMaps: toFlatEntityMaps,
      universalIdentifiers: universalIdentifiersToLeaveOut,
    }),
  };
};
