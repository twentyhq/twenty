import { isNonEmptyString } from '@sniptt/guards';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type PrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/types/private-universal-identifiers-by-metadata-name.type';
import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import { type MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { getWidgetViewUniversalIdentifier } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/get-widget-view-universal-identifier.util';
import { resolveEffectiveUniversalFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity-property.util';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';

export const buildFilterExcludingPrivateMetadata = ({
  metadataName,
  privateUniversalIdentifiersByMetadataName,
}: {
  metadataName: AllMetadataName;
  privateUniversalIdentifiersByMetadataName?: PrivateUniversalIdentifiersByMetadataName;
}) => {
  if (!isDefined(privateUniversalIdentifiersByMetadataName)) {
    return undefined;
  }

  if (
    metadataName === 'pageLayoutWidget' &&
    (privateUniversalIdentifiersByMetadataName.view.size > 0 ||
      privateUniversalIdentifiersByMetadataName.pageLayoutTab.size > 0)
  ) {
    return (flatEntity: MetadataFlatEntity<AllMetadataName>) => {
      const viewUniversalIdentifier =
        'universalConfiguration' in flatEntity
          ? getWidgetViewUniversalIdentifier(flatEntity.universalConfiguration)
          : undefined;
      const isInPrivatePage =
        'pageLayoutTabUniversalIdentifier' in flatEntity &&
        privateUniversalIdentifiersByMetadataName.pageLayoutTab.has(
          resolveEffectiveUniversalFlatEntityProperty({
            metadataName,
            universalFlatEntity: flatEntity,
            property: 'pageLayoutTabUniversalIdentifier',
          }),
        );

      return (
        !isInPrivatePage &&
        (!isDefined(viewUniversalIdentifier) ||
          !privateUniversalIdentifiersByMetadataName.view.has(
            viewUniversalIdentifier,
          ))
      );
    };
  }

  if (
    metadataName === 'pageLayoutFilterBinding' &&
    privateUniversalIdentifiersByMetadataName.pageLayoutFilter.size > 0
  ) {
    return (flatEntity: MetadataFlatEntity<AllMetadataName>) =>
      !(
        'pageLayoutFilterUniversalIdentifier' in flatEntity &&
        isNonEmptyString(flatEntity.pageLayoutFilterUniversalIdentifier) &&
        privateUniversalIdentifiersByMetadataName.pageLayoutFilter.has(
          flatEntity.pageLayoutFilterUniversalIdentifier,
        )
      );
  }

  const privateIdentifiers = isPrivatableMetadataName(metadataName)
    ? privateUniversalIdentifiersByMetadataName[metadataName]
    : undefined;
  const privateParentRelations = Object.values<{
    metadataName: AllMetadataName;
    universalForeignKey: string;
  } | null>(ALL_MANY_TO_ONE_METADATA_RELATIONS[metadataName]).flatMap(
    (relation) => {
      if (
        !isDefined(relation) ||
        !isPrivatableMetadataName(relation.metadataName)
      ) {
        return [];
      }

      const privateParentIdentifiers =
        privateUniversalIdentifiersByMetadataName[relation.metadataName];

      return privateParentIdentifiers.size > 0
        ? [
            {
              universalForeignKey: relation.universalForeignKey,
              privateParentIdentifiers,
            },
          ]
        : [];
    },
  );

  if (!privateIdentifiers?.size && privateParentRelations.length === 0) {
    return undefined;
  }

  return (flatEntity: {
    universalIdentifier: string;
    [key: string]: unknown;
  }) =>
    !privateIdentifiers?.has(flatEntity.universalIdentifier) &&
    !privateParentRelations.some(
      ({ universalForeignKey, privateParentIdentifiers }) => {
        const parentIdentifier = flatEntity[universalForeignKey];

        return (
          isNonEmptyString(parentIdentifier) &&
          privateParentIdentifiers.has(parentIdentifier)
        );
      },
    );
};
