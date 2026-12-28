import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.76.0', 1798448287966)
export class AddAccessLevelToMetadataShareFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "core"."metadataShare" ADD "accessLevel" character varying NOT NULL DEFAULT 'READ_WRITE'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // A view only share has no equivalent without the column: keeping it would let its holder edit
    await queryRunner.query(
      `DELETE FROM "core"."metadataShare" WHERE "accessLevel" = 'READ'`,
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" DROP COLUMN "accessLevel"',
    );
  }
}
