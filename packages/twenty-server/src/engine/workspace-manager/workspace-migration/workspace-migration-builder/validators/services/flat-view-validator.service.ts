import { Injectable } from '@nestjs/common';

import { validateFlatViewCreation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-creation.util';
import { validateFlatViewDeletion } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-deletion.util';
import { validateFlatViewUpdate } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-update.util';

@Injectable()
export class FlatViewValidatorService {
  public validateCreation = validateFlatViewCreation;
  public validateDeletion = validateFlatViewDeletion;
  public validateUpdate = validateFlatViewUpdate;
}
