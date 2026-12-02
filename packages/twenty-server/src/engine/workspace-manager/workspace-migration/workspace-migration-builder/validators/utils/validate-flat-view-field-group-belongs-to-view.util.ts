import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { resolveEffectiveUniversalFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity-property.util';
import { ViewExceptionCode } from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-field.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

export const validateFlatViewFieldGroupBelongsToView = ({
  flatViewField,
  flatViewFieldGroupMaps,
  buildOptions,
}: {
  flatViewField: Pick<
    UniversalFlatViewField,
    | 'viewUniversalIdentifier'
    | 'viewFieldGroupUniversalIdentifier'
    | 'applicationUniversalIdentifier'
    | 'universalOverrides'
  >;
  flatViewFieldGroupMaps: MetadataUniversalFlatEntityMaps<'viewFieldGroup'>;
  buildOptions: Pick<
    WorkspaceMigrationValidationBuildOptions,
    'workspaceCustomApplicationUniversalIdentifier'
  >;
}): FlatEntityValidationError<ViewExceptionCode>[] => {
  const effectiveViewFieldGroupUniversalIdentifier =
    resolveEffectiveUniversalFlatEntityProperty({
      metadataName: 'viewField',
      universalFlatEntity: flatViewField,
      property: 'viewFieldGroupUniversalIdentifier',
      authorContext: {
        workspaceCustomApplicationUniversalIdentifier:
          buildOptions.workspaceCustomApplicationUniversalIdentifier,
      },
    });

  const viewFieldGroupUniversalIdentifiers = new Set(
    [
      flatViewField.viewFieldGroupUniversalIdentifier,
      effectiveViewFieldGroupUniversalIdentifier,
    ].filter(isDefined),
  );

  const isViewFieldGroupOnAnotherView = [
    ...viewFieldGroupUniversalIdentifiers,
  ].some((viewFieldGroupUniversalIdentifier) => {
    const flatViewFieldGroup = findFlatEntityByUniversalIdentifier({
      universalIdentifier: viewFieldGroupUniversalIdentifier,
      flatEntityMaps: flatViewFieldGroupMaps,
    });

    return (
      isDefined(flatViewFieldGroup) &&
      flatViewFieldGroup.viewUniversalIdentifier !==
        flatViewField.viewUniversalIdentifier
    );
  });

  if (!isViewFieldGroupOnAnotherView) {
    return [];
  }

  return [
    {
      code: ViewExceptionCode.INVALID_VIEW_DATA,
      message: t`View field group must belong to the same view`,
      userFriendlyMessage: msg`View field group must belong to the same view`,
    },
  ];
};
