import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { resolveEffectiveUniversalFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity-property.util';
import { ViewExceptionCode } from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-field.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

type FlatViewFieldGroupReference = Pick<
  UniversalFlatViewField,
  | 'viewUniversalIdentifier'
  | 'viewFieldGroupUniversalIdentifier'
  | 'applicationUniversalIdentifier'
  | 'universalOverrides'
>;

type ViewFieldGroupBuildOptions = Pick<
  WorkspaceMigrationValidationBuildOptions,
  'workspaceCustomApplicationUniversalIdentifier'
>;

const getViewFieldGroupUniversalIdentifiers = ({
  flatViewField,
  buildOptions,
}: {
  flatViewField: FlatViewFieldGroupReference;
  buildOptions: ViewFieldGroupBuildOptions;
}): string[] => {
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

  return [
    flatViewField.viewFieldGroupUniversalIdentifier,
    effectiveViewFieldGroupUniversalIdentifier,
  ].filter(isDefined);
};

export const validateFlatViewFieldGroupBelongsToView = ({
  flatViewField,
  existingFlatViewField,
  flatViewFieldGroupMaps,
  buildOptions,
}: {
  flatViewField: FlatViewFieldGroupReference;
  existingFlatViewField?: FlatViewFieldGroupReference;
  flatViewFieldGroupMaps: MetadataUniversalFlatEntityMaps<'viewFieldGroup'>;
  buildOptions: ViewFieldGroupBuildOptions;
}): FlatEntityValidationError<ViewExceptionCode>[] => {
  const unchangedViewFieldGroupUniversalIdentifiers =
    isDefined(existingFlatViewField) &&
    existingFlatViewField.viewUniversalIdentifier ===
      flatViewField.viewUniversalIdentifier
      ? getViewFieldGroupUniversalIdentifiers({
          flatViewField: existingFlatViewField,
          buildOptions,
        })
      : [];

  const isViewFieldGroupOnAnotherView = getViewFieldGroupUniversalIdentifiers({
    flatViewField,
    buildOptions,
  })
    .filter(
      (viewFieldGroupUniversalIdentifier) =>
        !unchangedViewFieldGroupUniversalIdentifiers.includes(
          viewFieldGroupUniversalIdentifier,
        ),
    )
    .some((viewFieldGroupUniversalIdentifier) => {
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
