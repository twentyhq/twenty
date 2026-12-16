import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';

@RegisteredInstanceCommand('2.67.0', 1796145143000, { type: 'slow' })
export class ConvertRecordAccessGroupPlanRowsToStepsSlowInstanceCommand
  implements SlowInstanceCommand
{
  async runDataMigration(dataSource: DataSource): Promise<void> {
    await dataSource.query(
      `UPDATE "core"."deferredWorkspaceOperation"
        SET "payload" = jsonb_build_object(
          'steps',
          COALESCE(
            (
              SELECT jsonb_agg(
                jsonb_build_object('type', 'object') || "objectCompute"."value"
                ORDER BY "objectCompute"."position"
              )
              FROM jsonb_array_elements("payload"->'objectComputes')
                WITH ORDINALITY AS "objectCompute"("value", "position")
            ),
            '[]'::jsonb
          )
        )
        WHERE "name" = 'compute_recordAccessGroupIds'
          AND "payload" ? 'objectComputes'`,
    );
  }

  public async up(_queryRunner: QueryRunner): Promise<void> {
    return;
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "core"."deferredWorkspaceOperation"
        SET "payload" = jsonb_build_object(
          'objectComputes',
          COALESCE(
            (
              SELECT jsonb_agg(
                "step"."value" - 'type'
                ORDER BY "step"."position"
              )
              FROM jsonb_array_elements("payload"->'steps')
                WITH ORDINALITY AS "step"("value", "position")
              WHERE "step"."value"->>'type' = 'object'
            ),
            '[]'::jsonb
          )
        )
        WHERE "name" = 'compute_recordAccessGroupIds'
          AND "payload" ? 'steps'`,
    );
  }
}
