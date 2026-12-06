import 'reflect-metadata';

import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';

import * as semver from 'semver';

import { TWENTY_CURRENT_VERSION } from 'src/engine/core-modules/upgrade/constants/twenty-current-version.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { UpgradeMigrationService } from 'src/engine/core-modules/upgrade/services/upgrade-migration.service';
import { UpgradeSequenceReaderService } from 'src/engine/core-modules/upgrade/services/upgrade-sequence-reader.service';
import { UpgradeAwareEntityMetadataAdapter } from 'src/engine/twenty-orm/upgrade-aware/upgrade-aware-entity-metadata.adapter';

const EARLIER_STEP = '2.7.0_Earlier_1800000000000';
const INTRODUCE_SCOPE_STEP = '2.8.0_IntroduceScope_1800000000001';

class EntityWithIntroducedColumn {
  @WasIntroducedInUpgrade({ upgradeCommandName: INTRODUCE_SCOPE_STEP })
  scope: string;
}

const buildAdapter = async (
  lastAttemptedInstanceCommand: { name: string; status: string } | null,
) => {
  const metadata = {
    target: EntityWithIntroducedColumn,
    tableName: 'entityWithIntroducedColumn',
    tablePath: 'core.entityWithIntroducedColumn',
    givenTableName: 'entityWithIntroducedColumn',
    schema: 'core',
    columns: [
      {
        propertyName: 'scope',
        databaseName: 'scope',
        isSelect: true,
        isInsert: true,
        isUpdate: true,
      },
    ],
  };

  const getLastAttemptedInstanceCommand = jest
    .fn()
    .mockResolvedValue(lastAttemptedInstanceCommand);
  const getUpgradeSequence = jest
    .fn()
    .mockReturnValue([{ name: EARLIER_STEP }, { name: INTRODUCE_SCOPE_STEP }]);

  const moduleRef = await Test.createTestingModule({
    providers: [
      UpgradeAwareEntityMetadataAdapter,
      {
        provide: UpgradeMigrationService,
        useValue: { getLastAttemptedInstanceCommand },
      },
      {
        provide: UpgradeSequenceReaderService,
        useValue: { getUpgradeSequence },
      },
      {
        provide: getDataSourceToken(),
        useValue: { entityMetadatas: [metadata] },
      },
    ],
  }).compile();

  const adapter = moduleRef.get(UpgradeAwareEntityMetadataAdapter);

  await adapter.onModuleInit();

  expect(getUpgradeSequence).toHaveBeenCalledTimes(1);
  expect(getUpgradeSequence).toHaveBeenCalledWith();
  expect(getLastAttemptedInstanceCommand).toHaveBeenCalledTimes(1);
  expect(getLastAttemptedInstanceCommand).toHaveBeenCalledWith();

  return { adapter, metadata };
};

describe('UpgradeAwareEntityMetadataAdapter', () => {
  it('hides a column whose introducing step has not run yet', async () => {
    const { adapter, metadata } = await buildAdapter({
      name: EARLIER_STEP,
      status: 'completed',
    });

    expect(
      adapter.getHiddenColumnPropertyNames(EntityWithIntroducedColumn),
    ).toEqual(new Set(['scope']));
    expect(metadata.columns).toEqual([]);
  });

  it('keeps every column when a newer server already ran instance steps this build does not know', async () => {
    const { adapter, metadata } = await buildAdapter({
      name: `${semver.inc(TWENTY_CURRENT_VERSION, 'minor')}_FromANewerRelease_1800000000002`,
      status: 'completed',
    });

    expect(
      adapter.getHiddenColumnPropertyNames(EntityWithIntroducedColumn).size,
    ).toBe(0);
    expect(metadata.columns.map((column) => column.propertyName)).toEqual([
      'scope',
    ]);
  });

  it('hides upgrade-introduced columns when the last instance command predates the supported upgrade window', async () => {
    const { adapter, metadata } = await buildAdapter({
      name: '1.0.0_FromBeforeTheWindow_1700000000000',
      status: 'completed',
    });

    expect(
      adapter.getHiddenColumnPropertyNames(EntityWithIntroducedColumn),
    ).toEqual(new Set(['scope']));
    expect(metadata.columns).toEqual([]);
  });
});
