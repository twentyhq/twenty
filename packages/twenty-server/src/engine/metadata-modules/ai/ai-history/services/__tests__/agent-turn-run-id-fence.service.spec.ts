import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';
import { AgentTurnRunIdFenceService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-turn-run-id-fence.service';

const RUN_ID_FIELD_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.agentTurn.fields.runId.universalIdentifier;

const buildService = (fieldUniversalIdentifiers: string[]) =>
  new AgentTurnRunIdFenceService({
    getOrRecompute: jest.fn().mockResolvedValue({
      flatFieldMetadataMaps: {
        byUniversalIdentifier: Object.fromEntries(
          fieldUniversalIdentifiers.map((universalIdentifier) => [
            universalIdentifier,
            { universalIdentifier },
          ]),
        ),
      },
    }),
  } as never);

describe('AgentTurnRunIdFenceService', () => {
  it('lets a workspace through once its turns have the runId field', async () => {
    const service = buildService([RUN_ID_FIELD_UNIVERSAL_IDENTIFIER]);

    await expect(service.hasRunId('workspace-id')).resolves.toBe(true);
    await expect(
      service.assertHasRunIdOrThrow('workspace-id'),
    ).resolves.toBeUndefined();
  });

  it('holds back a workspace the upgrade command has not reached', async () => {
    const service = buildService([]);

    await expect(service.hasRunId('workspace-id')).resolves.toBe(false);
    await expect(
      service.assertHasRunIdOrThrow('workspace-id'),
    ).rejects.toMatchObject({ code: AiExceptionCode.CHAT_UPGRADE_IN_PROGRESS });
  });
});
