import { Test } from '@nestjs/testing';

import { buildFlatObjectMetadataMapsByName } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/build-flat-object-metadata-maps-by-name.mock';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { CallParticipantCreateManyPreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-create-many.pre-query-hook';
import { CallParticipantCreateOnePreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-create-one.pre-query-hook';
import { CallParticipantUpdateManyPreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-update-many.pre-query-hook';
import { CallParticipantUpdateOnePreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-update-one.pre-query-hook';
import { CallTargetCreateManyPreQueryHook } from 'src/modules/call/query-hooks/call-target/call-target-create-many.pre-query-hook';
import { CallTargetCreateOnePreQueryHook } from 'src/modules/call/query-hooks/call-target/call-target-create-one.pre-query-hook';
import { CallObjectIdentityService } from 'src/modules/call/query-hooks/services/call-object-identity.service';

const AUTH_CONTEXT = buildSystemAuthContext('workspace-id');
const HANDLE_RECORD = { handle: 'contact-123' };
const CANONICAL_HANDLE_RECORD = { handle: '+123' };
const TARGET_RECORD = { personId: 'person-id' };
const MANUAL_TARGET_RECORD = { ...TARGET_RECORD, isManuallyAssigned: true };
const PAYLOADS = {
  callParticipantCreateOne: { data: HANDLE_RECORD },
  callParticipantCreateMany: { data: [HANDLE_RECORD] },
  callParticipantUpdateOne: { id: 'record-id', data: HANDLE_RECORD },
  callParticipantUpdateMany: { filter: {}, data: HANDLE_RECORD },
  callTargetCreateOne: { data: TARGET_RECORD },
  callTargetCreateMany: { data: [TARGET_RECORD] },
};

const runCallHooks = async (
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>,
) => {
  const testingModule = await Test.createTestingModule({
    providers: [
      CallObjectIdentityService,
      CallParticipantCreateOnePreQueryHook,
      CallParticipantCreateManyPreQueryHook,
      CallParticipantUpdateOnePreQueryHook,
      CallParticipantUpdateManyPreQueryHook,
      CallTargetCreateOnePreQueryHook,
      CallTargetCreateManyPreQueryHook,
      {
        provide: WorkspaceCacheService,
        useValue: { getOrRecompute: async () => ({ flatObjectMetadataMaps }) },
      },
    ],
  }).compile();

  return {
    callParticipantCreateOne: await testingModule
      .get(CallParticipantCreateOnePreQueryHook)
      .execute(
        AUTH_CONTEXT,
        'callParticipant',
        PAYLOADS.callParticipantCreateOne,
      ),
    callParticipantCreateMany: await testingModule
      .get(CallParticipantCreateManyPreQueryHook)
      .execute(
        AUTH_CONTEXT,
        'callParticipant',
        PAYLOADS.callParticipantCreateMany,
      ),
    callParticipantUpdateOne: await testingModule
      .get(CallParticipantUpdateOnePreQueryHook)
      .execute(
        AUTH_CONTEXT,
        'callParticipant',
        PAYLOADS.callParticipantUpdateOne,
      ),
    callParticipantUpdateMany: await testingModule
      .get(CallParticipantUpdateManyPreQueryHook)
      .execute(
        AUTH_CONTEXT,
        'callParticipant',
        PAYLOADS.callParticipantUpdateMany,
      ),
    callTargetCreateOne: await testingModule
      .get(CallTargetCreateOnePreQueryHook)
      .execute(AUTH_CONTEXT, 'callTarget', PAYLOADS.callTargetCreateOne),
    callTargetCreateMany: await testingModule
      .get(CallTargetCreateManyPreQueryHook)
      .execute(AUTH_CONTEXT, 'callTarget', PAYLOADS.callTargetCreateMany),
  };
};

describe('call pre-query hooks', () => {
  it('rewrite the records of the standard call objects', async () => {
    await expect(
      runCallHooks(
        buildFlatObjectMetadataMapsByName({
          standardObjectNames: ['callParticipant', 'callTarget'],
        }),
      ),
    ).resolves.toEqual({
      callParticipantCreateOne: { data: CANONICAL_HANDLE_RECORD },
      callParticipantCreateMany: { data: [CANONICAL_HANDLE_RECORD] },
      callParticipantUpdateOne: {
        id: 'record-id',
        data: CANONICAL_HANDLE_RECORD,
      },
      callParticipantUpdateMany: { filter: {}, data: CANONICAL_HANDLE_RECORD },
      callTargetCreateOne: { data: MANUAL_TARGET_RECORD },
      callTargetCreateMany: { data: [MANUAL_TARGET_RECORD] },
    });
  });

  it('leave the records of custom objects holding the call object names untouched', async () => {
    await expect(
      runCallHooks(
        buildFlatObjectMetadataMapsByName({
          customObjectNames: ['callParticipant', 'callTarget'],
        }),
      ),
    ).resolves.toEqual(PAYLOADS);
  });
});
