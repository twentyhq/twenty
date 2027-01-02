import { Injectable } from '@nestjs/common';

import { validateFlatPermissionFlagCreation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-permission-flag-creation.util';
import { validateFlatPermissionFlagDeletion } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-permission-flag-deletion.util';
import { validateFlatPermissionFlagUpdate } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-permission-flag-update.util';

@Injectable()
export class FlatPermissionFlagValidatorService {
  public validateCreation = validateFlatPermissionFlagCreation;
  public validateDeletion = validateFlatPermissionFlagDeletion;
  public validateUpdate = validateFlatPermissionFlagUpdate;
}
