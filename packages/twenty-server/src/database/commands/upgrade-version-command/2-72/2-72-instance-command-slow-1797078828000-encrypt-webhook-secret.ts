import { Logger } from '@nestjs/common';

import { DataSource, QueryRunner } from 'typeorm';

import { type PlaintextString } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { SECRET_ENCRYPTION_ENVELOPE_V2_PREFIX } from 'src/engine/core-modules/secret-encryption/constants/secret-encryption.constant';
import { SecretEncryptionService } from 'src/engine/core-modules/secret-encryption/secret-encryption.service';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';

const BACKFILL_BATCH_SIZE = 500;

const SECRET_CHECK_CONSTRAINT_NAME = 'CHK_webhook_secret_encrypted';

const V2_ENCRYPTED_LIKE_PATTERN = `${SECRET_ENCRYPTION_ENVELOPE_V2_PREFIX}%`;

type WebhookRow = {
  id: string;
  workspaceId: string;
  secret: string;
};

@RegisteredInstanceCommand('2.72.0', 1797078828000, { type: 'slow' })
export class EncryptWebhookSecretSlowInstanceCommand implements SlowInstanceCommand {
  private readonly logger = new Logger(
    EncryptWebhookSecretSlowInstanceCommand.name,
  );

  constructor(
    private readonly secretEncryptionService: SecretEncryptionService,
  ) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    let cursor = '00000000-0000-0000-0000-000000000000';
    let totalEncrypted = 0;

    // Soft-deleted rows are included: the CHECK constraint covers them too
    while (true) {
      const rows: WebhookRow[] = await dataSource.query(
        `SELECT id, "workspaceId", "secret"
           FROM "core"."webhook"
          WHERE id > $1
            AND "secret" NOT LIKE $2
          ORDER BY id
          LIMIT $3`,
        [cursor, V2_ENCRYPTED_LIKE_PATTERN, BACKFILL_BATCH_SIZE],
      );

      if (rows.length === 0) {
        break;
      }

      for (const row of rows) {
        const encryptedSecret = this.secretEncryptionService.encryptVersioned(
          row.secret as PlaintextString,
          { workspaceId: row.workspaceId },
        );

        await dataSource.query(
          `UPDATE "core"."webhook"
              SET "secret" = $2
            WHERE id = $1
              AND "secret" = $3`,
          [row.id, encryptedSecret, row.secret],
        );
      }

      totalEncrypted += rows.length;
      cursor = rows[rows.length - 1].id;
    }

    this.logger.log(`Encrypted ${totalEncrypted} webhook secrets`);
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "core"."webhook"
       ADD CONSTRAINT "${SECRET_CHECK_CONSTRAINT_NAME}"
       CHECK ("secret" LIKE '${V2_ENCRYPTED_LIKE_PATTERN}')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "core"."webhook"
       DROP CONSTRAINT IF EXISTS "${SECRET_CHECK_CONSTRAINT_NAME}"`,
    );
  }
}
