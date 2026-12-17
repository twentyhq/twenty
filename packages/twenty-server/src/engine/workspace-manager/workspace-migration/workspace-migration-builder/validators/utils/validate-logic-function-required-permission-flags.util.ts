import { msg, t } from '@lingui/core/macro';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { LogicFunctionExceptionCode } from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getPermissionFlagNotFoundError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-permission-flag-not-found-error.util';

export const validateLogicFunctionRequiredPermissionFlags = ({
  applicationUniversalIdentifier,
  requiredPermissionFlagUniversalIdentifiers,
  flatPermissionFlagMaps,
}: {
  applicationUniversalIdentifier: string;
  requiredPermissionFlagUniversalIdentifiers: string[] | null | undefined;
  flatPermissionFlagMaps: MetadataUniversalFlatEntityMaps<'permissionFlag'>;
}): FlatEntityValidationError[] =>
  (requiredPermissionFlagUniversalIdentifiers ?? []).flatMap(
    (permissionFlagUniversalIdentifier) => {
      const permissionFlag = findFlatEntityByUniversalIdentifier({
        universalIdentifier: permissionFlagUniversalIdentifier,
        flatEntityMaps: flatPermissionFlagMaps,
      });

      if (!isDefined(permissionFlag)) {
        return [
          getPermissionFlagNotFoundError(permissionFlagUniversalIdentifier),
        ];
      }

      if (
        permissionFlag.applicationUniversalIdentifier ===
          applicationUniversalIdentifier ||
        permissionFlag.applicationUniversalIdentifier ===
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
      ) {
        return [];
      }

      return [
        {
          code: LogicFunctionExceptionCode.INVALID_LOGIC_FUNCTION_INPUT,
          message: t`A logic function can only require system permission flags or flags of its own application (${permissionFlagUniversalIdentifier})`,
          userFriendlyMessage: msg`A logic function requires a permission flag of another application.`,
        },
      ];
    },
  );
