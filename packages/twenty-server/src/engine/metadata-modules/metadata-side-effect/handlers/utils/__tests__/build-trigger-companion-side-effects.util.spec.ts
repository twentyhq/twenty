import { COMPANION_TRIGGER_DEFAULT_PROPERTIES } from 'src/engine/metadata-modules/flat-trigger/constants/companion-trigger-default-properties.constant';
import { buildTriggerCompanionSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-trigger-companion-side-effects.util';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';

const CREATED_AT = '2026-01-01T00:00:00.000Z';
const UPDATED_AT = '2026-02-01T00:00:00.000Z';

const buildFlatTrigger = ({
  universalIdentifier,
  pattern = '0 9 * * 1',
  createdAt = CREATED_AT,
}: {
  universalIdentifier: string;
  pattern?: string;
  createdAt?: string;
}): UniversalFlatTrigger => ({
  universalIdentifier,
  applicationUniversalIdentifier: 'application',
  type: 'CRON',
  universalSettings: { pattern },
  isActive: true,
  logicFunctionUniversalIdentifier: 'logic-function',
  agentUniversalIdentifier: null,
  workflowUniversalIdentifier: null,
  ...COMPANION_TRIGGER_DEFAULT_PROPERTIES,
  targetSettings: null,
  createdAt,
  updatedAt: createdAt,
});

describe('buildTriggerCompanionSideEffects', () => {
  it('should do nothing when the rows already match the derived triggers', () => {
    expect(
      buildTriggerCompanionSideEffects({
        derivedFlatTriggers: [
          buildFlatTrigger({
            universalIdentifier: 'kept',
            createdAt: UPDATED_AT,
          }),
        ],
        existingFlatTriggers: [
          buildFlatTrigger({ universalIdentifier: 'kept' }),
        ],
      }),
    ).toEqual({ status: 'noop' });
  });

  it('should do nothing without derived triggers nor rows', () => {
    expect(
      buildTriggerCompanionSideEffects({
        derivedFlatTriggers: [],
        existingFlatTriggers: [],
      }),
    ).toEqual({ status: 'noop' });
  });

  it('should create, update and delete rows to match the derived triggers', () => {
    const created = buildFlatTrigger({ universalIdentifier: 'created' });
    const deleted = buildFlatTrigger({ universalIdentifier: 'deleted' });

    expect(
      buildTriggerCompanionSideEffects({
        derivedFlatTriggers: [
          created,
          buildFlatTrigger({
            universalIdentifier: 'updated',
            pattern: '0 10 * * 1',
            createdAt: UPDATED_AT,
          }),
        ],
        existingFlatTriggers: [
          buildFlatTrigger({ universalIdentifier: 'updated' }),
          deleted,
        ],
      }),
    ).toEqual({
      status: 'success',
      operations: {
        trigger: {
          flatEntityToCreate: { created },
          flatEntityToUpdate: {
            updated: {
              ...buildFlatTrigger({
                universalIdentifier: 'updated',
                pattern: '0 10 * * 1',
                createdAt: UPDATED_AT,
              }),
              createdAt: CREATED_AT,
            },
          },
          flatEntityToDelete: { deleted },
        },
      },
    });
  });
});
