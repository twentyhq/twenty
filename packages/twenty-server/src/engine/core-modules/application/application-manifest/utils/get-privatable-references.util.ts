import { isNonEmptyString } from '@sniptt/guards';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type PrivatableReference } from 'src/engine/core-modules/application/application-manifest/types/privatable-reference.type';
import { type PrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/types/private-universal-identifiers-by-metadata-name.type';
import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import { getViewUniversalIdentifierFromWidgetUniversalConfiguration } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/get-view-universal-identifier-from-widget-universal-configuration.util';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';

type PrivatableRelation = {
  metadataName: PrivatableMetadataName;
  universalForeignKey: string;
};

const WIDGET_CONFIGURATION_VIEW_REFERENCE: PrivatableReference = {
  metadataName: 'view',
  getUniversalIdentifier: ({ universalConfiguration }) =>
    getViewUniversalIdentifierFromWidgetUniversalConfiguration(
      universalConfiguration,
    ),
};

export const getPrivatableReferences = ({
  metadataName,
  privateUniversalIdentifiersByMetadataName,
}: {
  metadataName: AllMetadataName;
  privateUniversalIdentifiersByMetadataName: PrivateUniversalIdentifiersByMetadataName;
}): PrivatableReference[] =>
  [
    ...Object.values(ALL_MANY_TO_ONE_METADATA_RELATIONS[metadataName])
      .filter(
        (relation): relation is PrivatableRelation =>
          isDefined(relation) &&
          isPrivatableMetadataName(relation.metadataName),
      )
      .map(
        ({
          metadataName: referencedMetadataName,
          universalForeignKey,
        }): PrivatableReference => ({
          metadataName: referencedMetadataName,
          getUniversalIdentifier: (flatEntity) => {
            const universalIdentifier = flatEntity[universalForeignKey];

            return isNonEmptyString(universalIdentifier)
              ? universalIdentifier
              : undefined;
          },
        }),
      ),
    ...(metadataName === 'pageLayoutWidget'
      ? [WIDGET_CONFIGURATION_VIEW_REFERENCE]
      : []),
  ].filter(
    (reference) =>
      privateUniversalIdentifiersByMetadataName[reference.metadataName].size >
      0,
  );
