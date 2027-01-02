import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { type PlaintextString } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { SecretEncryptionService } from 'src/engine/core-modules/secret-encryption/secret-encryption.service';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';

@Injectable()
export class CreateApplicationVariableActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'applicationVariable',
) {
  constructor(
    private readonly secretEncryptionService: SecretEncryptionService,
  ) {
    super();
  }

  protected override async resolveAdditionalProperties(
    { scope, defaultValue }: MetadataUniversalFlatEntity<'applicationVariable'>,
    workspaceId: string,
  ) {
    return {
      // A user variable's values belong to each member, so it has no workspace value
      value:
        scope === 'USER'
          ? null
          : this.secretEncryptionService.encryptVersioned(
              (defaultValue ?? '') as PlaintextString,
              { workspaceId },
            ),
    };
  }
}
