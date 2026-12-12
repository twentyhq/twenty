import { Logger } from '@nestjs/common';

import { DataSource, QueryRunner } from 'typeorm';

import { type PlaintextString } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { SECRET_ENCRYPTION_ENVELOPE_V2_PREFIX } from 'src/engine/core-modules/secret-encryption/constants/secret-encryption.constant';
import { SecretEncryptionService } from 'src/engine/core-modules/secret-encryption/secret-encryption.service';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';

const BACKFILL_BATCH_SIZE = 500;

const CLIENT_SECRET_CHECK_CONSTRAINT_NAME =
  'CHK_workspaceSSOIdentityProvider_clientSecret_encrypted';

const V2_ENCRYPTED_LIKE_PATTERN = `${SECRET_ENCRYPTION_ENVELOPE_V2_PREFIX}%`;

type IdentityProviderRow = {
  id: string;
  workspaceId: string;
  clientSecret: string;
};

@RegisteredInstanceCommand('2.72.0', 1797078829000, { type: 'slow' })
export class EncryptSsoClientSecretSlowInstanceCommand implements SlowInstanceCommand {
  private readonly logger = new Logger(
    EncryptSsoClientSecretSlowInstanceCommand.name,
  );

  constructor(
    private readonly secretEncryptionService: SecretEncryptionService,
  ) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    let cursor = '00000000-0000-0000-0000-000000000000';
    let totalEncrypted = 0;

    while (true) {
      const rows: IdentityProviderRow[] = await dataSource.query(
        `SELECT id, "workspaceId", "clientSecret"
           FROM "core"."workspaceSSOIdentityProvider"
          WHERE id > $1
            AND "clientSecret" IS NOT NULL
            AND "clientSecret" NOT LIKE $2
          ORDER BY id
          LIMIT $3`,
        [cursor, V2_ENCRYPTED_LIKE_PATTERN, BACKFILL_BATCH_SIZE],
      );

      if (rows.length === 0) {
        break;
      }

      for (const row of rows) {
        const encryptedClientSecret =
          this.secretEncryptionService.encryptVersioned(
            row.clientSecret as PlaintextString,
            { workspaceId: row.workspaceId },
          );

        await dataSource.query(
          `UPDATE "core"."workspaceSSOIdentityProvider"
              SET "clientSecret" = $2
            WHERE id = $1
              AND "clientSecret" = $3`,
          [row.id, encryptedClientSecret, row.clientSecret],
        );
      }

      totalEncrypted += rows.length;
      cursor = rows[rows.length - 1].id;
    }

    this.logger.log(`Encrypted ${totalEncrypted} SSO client secrets`);
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "core"."workspaceSSOIdentityProvider"
       ADD CONSTRAINT "${CLIENT_SECRET_CHECK_CONSTRAINT_NAME}"
       CHECK ("clientSecret" IS NULL OR "clientSecret" LIKE '${V2_ENCRYPTED_LIKE_PATTERN}')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "core"."workspaceSSOIdentityProvider"
       DROP CONSTRAINT IF EXISTS "${CLIENT_SECRET_CHECK_CONSTRAINT_NAME}"`,
    );
  }
}
