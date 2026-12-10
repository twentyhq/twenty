import { buildFlatObjectMetadataMapsByName } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/build-flat-object-metadata-maps-by-name.mock';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { CallParticipantCreateManyPreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-create-many.pre-query-hook';
import { CallParticipantCreateOnePreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-create-one.pre-query-hook';
import { CallParticipantUpdateManyPreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-update-many.pre-query-hook';
import { CallParticipantUpdateOnePreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-update-one.pre-query-hook';
import { CallTargetCreateManyPreQueryHook } from 'src/modules/call/query-hooks/call-target/call-target-create-many.pre-query-hook';
import { CallTargetCreateOnePreQueryHook } from 'src/modules/call/query-hooks/call-target/call-target-create-one.pre-query-hook';
import { CallObjectIdentityService } from 'src/modules/call/query-hooks/services/call-object-identity.service';

const AUTH_CONTEXT = { workspace: { id: 'workspace-id' } } as never;

const buildCallObjectIdentityService = (
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>,
) =>
  new CallObjectIdentityService({
    getOrRecompute: async () => ({ flatObjectMetadataMaps }),
  } as unknown as WorkspaceCacheService);

const STANDARD_CALL_OBJECTS = buildFlatObjectMetadataMapsByName({
  standardObjectNames: ['callParticipant', 'callTarget'],
});

const CUSTOM_OBJECTS_HOLDING_CALL_NAMES = buildFlatObjectMetadataMapsByName({
  customObjectNames: ['callParticipant', 'callTarget'],
});

const HANDLE_RECORD = { handle: 'contact-123' };
const TARGET_RECORD = { personId: 'person-id' };

const HOOK_CASES = [
  {
    hookName: 'callParticipant.createOne',
    Hook: CallParticipantCreateOnePreQueryHook,
    payload: { data: HANDLE_RECORD },
    standardPayload: { data: { handle: '+123' } },
  },
  {
    hookName: 'callParticipant.createMany',
    Hook: CallParticipantCreateManyPreQueryHook,
    payload: { data: [HANDLE_RECORD] },
    standardPayload: { data: [{ handle: '+123' }] },
  },
  {
    hookName: 'callParticipant.updateOne',
    Hook: CallParticipantUpdateOnePreQueryHook,
    payload: { id: 'record-id', data: HANDLE_RECORD },
    standardPayload: { id: 'record-id', data: { handle: '+123' } },
  },
  {
    hookName: 'callParticipant.updateMany',
    Hook: CallParticipantUpdateManyPreQueryHook,
    payload: { filter: {}, data: HANDLE_RECORD },
    standardPayload: { filter: {}, data: { handle: '+123' } },
  },
  {
    hookName: 'callTarget.createOne',
    Hook: CallTargetCreateOnePreQueryHook,
    payload: { data: TARGET_RECORD },
    standardPayload: { data: { ...TARGET_RECORD, isManuallyAssigned: true } },
  },
  {
    hookName: 'callTarget.createMany',
    Hook: CallTargetCreateManyPreQueryHook,
    payload: { data: [TARGET_RECORD] },
    standardPayload: {
      data: [{ ...TARGET_RECORD, isManuallyAssigned: true }],
    },
  },
];

describe('call pre-query hooks', () => {
  it.each(HOOK_CASES)(
    '$hookName rewrites a record of the standard object',
    async ({ Hook, payload, standardPayload }) => {
      const hook = new Hook(
        buildCallObjectIdentityService(STANDARD_CALL_OBJECTS),
      );

      await expect(
        hook.execute(AUTH_CONTEXT, 'unused', payload as never),
      ).resolves.toEqual(standardPayload);
    },
  );

  it.each(HOOK_CASES)(
    '$hookName leaves a record of a custom object holding the name untouched',
    async ({ Hook, payload }) => {
      const hook = new Hook(
        buildCallObjectIdentityService(CUSTOM_OBJECTS_HOLDING_CALL_NAMES),
      );

      await expect(
        hook.execute(AUTH_CONTEXT, 'unused', payload as never),
      ).resolves.toEqual(payload);
    },
  );
});
