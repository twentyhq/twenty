import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { type PageLayoutFilterType } from 'twenty-shared/types';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { type UniversalFlatObjectMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-metadata.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validatePageLayoutFilterTargetObject = ({
  type,
  targetObjectMetadataUniversalIdentifier,
  targetFlatObjectMetadata,
  isInactiveTargetObjectAllowed,
}: {
  type: PageLayoutFilterType;
  targetObjectMetadataUniversalIdentifier: string | null;
  targetFlatObjectMetadata: UniversalFlatObjectMetadata | undefined;
  isInactiveTargetObjectAllowed: boolean;
}): FlatEntityValidationError[] => {
  if (
    type !== 'RELATION' &&
    isDefined(targetObjectMetadataUniversalIdentifier)
  ) {
    return [
      {
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`Only a relation filter can have a target object`,
        userFriendlyMessage: msg`Only a relation filter picks records from an object`,
      },
    ];
  }

  if (type !== 'RELATION') {
    return [];
  }

  const isTargetObjectUsable =
    isDefined(targetFlatObjectMetadata) &&
    (isInactiveTargetObjectAllowed ||
      resolveEffectiveFlatEntityProperty({
        metadataName: 'objectMetadata',
        flatEntity: targetFlatObjectMetadata,
        property: 'isActive',
      }));

  if (!isTargetObjectUsable) {
    return [
      {
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`A relation filter requires an active target object`,
        userFriendlyMessage: msg`Choose the object the filter's records come from`,
      },
    ];
  }

  return [];
};
