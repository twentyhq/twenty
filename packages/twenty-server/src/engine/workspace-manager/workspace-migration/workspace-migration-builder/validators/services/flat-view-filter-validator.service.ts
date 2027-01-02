import { Injectable } from '@nestjs/common';

import { validateFlatViewFilterCreation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-filter-creation.util';
import { validateFlatViewFilterDeletion } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-filter-deletion.util';
import { validateFlatViewFilterUpdate } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-filter-update.util';

@Injectable()
export class FlatViewFilterValidatorService {
  public validateCreation = validateFlatViewFilterCreation;
  public validateDeletion = validateFlatViewFilterDeletion;
  public validateUpdate = validateFlatViewFilterUpdate;
}
