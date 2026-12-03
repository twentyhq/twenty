/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import {
  FlatDeleteValidationRuleAction,
  UniversalDeleteValidationRuleAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/validation-rule/types/workspace-migration-validation-rule-action.type';
import { WorkspaceMigrationActionRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteValidationRuleActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'validationRule',
) {
  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteValidationRuleAction>,
  ): Promise<FlatDeleteValidationRuleAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }
}
