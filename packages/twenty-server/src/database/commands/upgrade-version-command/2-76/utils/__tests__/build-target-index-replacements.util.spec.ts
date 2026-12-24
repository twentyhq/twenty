import { isDefined } from 'twenty-shared/utils';

import { buildTargetIndexReplacements } from 'src/database/commands/upgrade-version-command/2-76/utils/build-target-index-replacements.util';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

const WORKSPACE_ID = '20202020-1111-4111-8111-111111111111';

const TARGET_IS_SET_WHERE_CLAUSE =
  /^("deletedAt" IS NULL AND )?"target(Person|Company|Opportunity)Id" IS NOT NULL$/;

describe('buildTargetIndexReplacements', () => {
  const {
    allFlatEntityMaps: {
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatIndexMaps,
    },
  } = computeTwentyStandardApplicationAllFlatEntityMaps({
    now: '2024-01-01T00:00:00.000Z',
    workspaceId: WORKSPACE_ID,
    twentyStandardApplicationId: '20202020-2222-4222-8222-222222222222',
  });

  const standardTargetIndexes = Object.values(
    flatIndexMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(({ indexWhereClause }) =>
      TARGET_IS_SET_WHERE_CLAUSE.test(indexWhereClause ?? ''),
    );

  const legacyFlatIndexMaps = {
    ...flatIndexMaps,
    byUniversalIdentifier: {
      ...flatIndexMaps.byUniversalIdentifier,
      ...Object.fromEntries(
        standardTargetIndexes.map((standardTargetIndex) => [
          standardTargetIndex.universalIdentifier,
          {
            ...standardTargetIndex,
            name: `legacy_${standardTargetIndex.name}`,
            indexWhereClause: standardTargetIndex.isUnique
              ? '"deletedAt" IS NULL'
              : null,
          },
        ]),
      ),
    },
  };

  it('replaces every legacy target index with its standard definition', () => {
    const targetIndexReplacements = buildTargetIndexReplacements({
      workspaceId: WORKSPACE_ID,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatIndexMaps: legacyFlatIndexMaps,
    });

    expect(standardTargetIndexes).toHaveLength(36);
    expect(
      targetIndexReplacements
        .map(({ replacementFlatIndexMetadata }) => replacementFlatIndexMetadata)
        .sort((a, b) => a.name.localeCompare(b.name)),
    ).toEqual(
      [...standardTargetIndexes].sort((a, b) => a.name.localeCompare(b.name)),
    );
  });

  it('builds each replacement on the columns of the index it replaces', () => {
    const targetIndexReplacements = buildTargetIndexReplacements({
      workspaceId: WORKSPACE_ID,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatIndexMaps: legacyFlatIndexMaps,
    });

    expect(
      targetIndexReplacements
        .filter(({ tableName }) => tableName === 'messageThreadTarget')
        .map(({ currentFlatIndexMetadata, columns }) => ({
          legacyIndexWhereClause: currentFlatIndexMetadata.indexWhereClause,
          columns,
        })),
    ).toEqual([
      { legacyIndexWhereClause: null, columns: ['targetPersonId'] },
      { legacyIndexWhereClause: null, columns: ['targetCompanyId'] },
      { legacyIndexWhereClause: null, columns: ['targetOpportunityId'] },
      {
        legacyIndexWhereClause: '"deletedAt" IS NULL',
        columns: ['messageThreadId', 'targetPersonId'],
      },
      {
        legacyIndexWhereClause: '"deletedAt" IS NULL',
        columns: ['messageThreadId', 'targetCompanyId'],
      },
      {
        legacyIndexWhereClause: '"deletedAt" IS NULL',
        columns: ['messageThreadId', 'targetOpportunityId'],
      },
    ]);
  });

  it('leaves a workspace whose target indexes are already replaced untouched', () => {
    expect(
      buildTargetIndexReplacements({
        workspaceId: WORKSPACE_ID,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        flatIndexMaps,
      }),
    ).toEqual([]);
  });
});
