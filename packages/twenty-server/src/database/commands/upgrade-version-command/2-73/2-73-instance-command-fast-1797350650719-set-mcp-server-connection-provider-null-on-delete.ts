import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.73.0', 1797350650719)
export class SetMcpServerConnectionProviderNullOnDeleteFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."mcpServer" DROP CONSTRAINT "FK_b5eae743ed1d0658b26a73a79c6"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."mcpServer" ADD CONSTRAINT "FK_b5eae743ed1d0658b26a73a79c6" FOREIGN KEY ("connectionProviderId") REFERENCES "core"."connectionProvider"("id") ON DELETE SET NULL ON UPDATE NO ACTION',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."mcpServer" DROP CONSTRAINT "FK_b5eae743ed1d0658b26a73a79c6"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."mcpServer" ADD CONSTRAINT "FK_b5eae743ed1d0658b26a73a79c6" FOREIGN KEY ("connectionProviderId") REFERENCES "core"."connectionProvider"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
  }
}
