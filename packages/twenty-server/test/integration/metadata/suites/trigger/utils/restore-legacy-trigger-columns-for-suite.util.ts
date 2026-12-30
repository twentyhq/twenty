import { DropLegacyCampaignSendingCoreTablesFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-45/2-45-instance-command-fast-1790842027068-drop-legacy-campaign-sending-core-tables';

// The 2.76 and 2.77 commands under test read columns that 2.79 drops
export const restoreLegacyTriggerColumnsForSuite = () => {
  const dropCommand = new DropLegacyTriggerColumnsFastInstanceCommand();
  const queryRunner = globalThis.testDataSource.createQueryRunner();

  beforeAll(() => dropCommand.down(queryRunner));

  afterAll(async () => {
    await dropCommand.up(queryRunner);
    await queryRunner.release();
  });
};
