import { DropLegacyTriggerColumnsFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-79/2-79-instance-command-fast-1798649425805-drop-legacy-trigger-columns';

// The 2.76 and 2.77 commands under test read columns that 2.79 drops
export const restoreLegacyTriggerColumnsForSuite = () => {
  const dropCommand = new DropLegacyTriggerColumnsFastInstanceCommand();

  beforeAll(async () => {
    const queryRunner = globalThis.testDataSource.createQueryRunner();

    await dropCommand.down(queryRunner);
    await queryRunner.release();
  });

  afterAll(async () => {
    const queryRunner = globalThis.testDataSource.createQueryRunner();

    await dropCommand.up(queryRunner);
    await queryRunner.release();
  });
};
