import { msg, t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validateRoleLabelIsNotEmpty = ({
  label,
}: {
  label: string;
}): FlatEntityValidationError[] => {
  if (isDefined(label) && !isNonEmptyString(label.trim())) {
    return [
      {
        code: PermissionsExceptionCode.INVALID_ARG,
        message: t`Role label cannot be empty`,
        userFriendlyMessage: msg`Role label cannot be empty`,
      },
    ];
  }

  return [];
};
