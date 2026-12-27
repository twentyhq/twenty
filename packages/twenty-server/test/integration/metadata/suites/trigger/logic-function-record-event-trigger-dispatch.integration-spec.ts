import { createHash } from 'crypto';

import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { updateOneOperationFactory } from 'test/integration/graphql/utils/update-one-operation-factory.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uploadApplicationFile } from 'test/integration/metadata/suites/application/utils/upload-application-file.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { deleteOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/delete-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import {
  isLogicFunctionAndAgentTriggersReconcileRecorded,
  setLogicFunctionAndAgentTriggersReconcileRecorded,
} from 'test/integration/metadata/suites/trigger/utils/trigger-rows-reconcile-record.util';
import { type MarkerServer } from 'test/integration/types/marker-server.type';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { startMarkerServer } from 'test/integration/utils/start-marker-server.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { getLogicFunctionTriggerUniversalIdentifier } from 'twenty-shared/application';
import { FieldMetadataType } from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const ON_GADGET_UPDATED_FUNCTION_ID = uuidv4();
const OBJECT_NAME_SINGULAR = 'triggerDispatchGadget';
const RENAMED_OBJECT_NAME_SINGULAR = 'triggerDispatchWidget';

const TRIGGER_UNIVERSAL_IDENTIFIER = getLogicFunctionTriggerUniversalIdentifier(
  {
    applicationUniversalIdentifier: TEST_APP_ID,
    logicFunctionUniversalIdentifier: ON_GADGET_UPDATED_FUNCTION_ID,
    triggerType: 'DATABASE_EVENT',
  },
);

describe('logic function triggered by a record event, dispatched from its trigger row (e2e)', () => {
  let markerServer: MarkerServer;
  let executionsUrl: string;
  let objectMetadataId: string;
  let watchedFieldMetadataId: string;
  let otherWatchedFieldMetadataId: string;
  let recordId: string;
  let objectNameSingular = OBJECT_NAME_SINGULAR;
  let wasReconcileRecorded: boolean;

  const countExecutions = () =>
    markerServer.hasMarker(executionsUrl)
      ? markerServer.readMarker(executionsUrl).trim().split('\n').length
      : 0;

  const updateRecord = async (data: object) => {
    const response = await makeGraphqlApiRequest(
      updateOneOperationFactory({
        objectMetadataSingularName: objectNameSingular,
        gqlFields: 'id',
        recordId,
        data,
      }),
    );

    expect(response.body.errors).toBeUndefined();
    await waitForAllJobsToFinish();
  };

  const findTriggerRow = async () => {
    const [triggerRow] = await globalThis.testDataSource.query(
      `SELECT settings, "isActive" FROM core."trigger" WHERE "universalIdentifier" = $1`,
      [TRIGGER_UNIVERSAL_IDENTIFIER],
    );

    return triggerRow;
  };

  // There is no API on trigger rows yet
  const setTriggerRowActive = async (isActive: boolean) => {
    await globalThis.testDataSource.query(
      `UPDATE core."trigger" SET "isActive" = $2 WHERE "universalIdentifier" = $1`,
      [TRIGGER_UNIVERSAL_IDENTIFIER, isActive],
    );
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatTriggerMaps']);
  };

  beforeAll(async () => {
    wasReconcileRecorded =
      await isLogicFunctionAndAgentTriggersReconcileRecorded();
    await setLogicFunctionAndAgentTriggersReconcileRecorded(true);
    markerServer = await startMarkerServer();
    executionsUrl = markerServer.markerUrl('record-event-executions');

    const {
      data: { createOneObject },
    } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: OBJECT_NAME_SINGULAR,
        namePlural: `${OBJECT_NAME_SINGULAR}s`,
        labelSingular: 'Trigger dispatch gadget',
        labelPlural: 'Trigger dispatch gadgets',
        icon: 'IconBox',
        isLabelSyncedWithName: false,
      },
    });

    objectMetadataId = createOneObject.id;

    const {
      data: { createOneField },
    } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        objectMetadataId,
        name: 'status',
        label: 'Status',
        type: FieldMetadataType.TEXT,
        isLabelSyncedWithName: false,
      },
    });

    watchedFieldMetadataId = createOneField.id;

    const {
      data: { createOneField: createOtherField },
    } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        objectMetadataId,
        name: 'priority',
        label: 'Priority',
        type: FieldMetadataType.TEXT,
        isLabelSyncedWithName: false,
      },
    });

    otherWatchedFieldMetadataId = createOtherField.id;

    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description: 'App for testing the dispatch of trigger rows',
      sourcePath: 'test-trigger-row-dispatch',
    });
    // The file upload fails while fake timers are on
    jest.useRealTimers();

    const handlerSource = `export const handler = async (payload) => {
  await fetch(${JSON.stringify(executionsUrl)}, { method: 'POST', body: JSON.stringify(payload) + '\\n' });
  return { ok: true };
};`;

    const uploaded = await uploadApplicationFile({
      applicationUniversalIdentifier: TEST_APP_ID,
      fileFolder: 'BuiltLogicFunction',
      filePath: 'dist/on-gadget-updated.mjs',
      filename: 'on-gadget-updated.mjs',
      contentType: 'application/javascript',
      fileBuffer: Buffer.from(handlerSource),
    });

    expect(uploaded.errors).toBeUndefined();

    const { errors } = await syncApplication({
      manifest: buildBaseManifest({
        appId: TEST_APP_ID,
        roleId: TEST_ROLE_ID,
        overrides: {
          roles: [
            {
              universalIdentifier: TEST_ROLE_ID,
              label: 'Trigger dispatch role',
              description: 'Reads every record',
              canReadAllObjectRecords: true,
            },
          ],
          logicFunctions: [
            {
              universalIdentifier: ON_GADGET_UPDATED_FUNCTION_ID,
              name: 'on-gadget-updated',
              handlerName: 'handler',
              sourceHandlerPath: 'src/on-gadget-updated.ts',
              builtHandlerPath: 'dist/on-gadget-updated.mjs',
              builtHandlerChecksum: createHash('sha256')
                .update(handlerSource)
                .digest('hex'),
              timeoutSeconds: 10,
              databaseEventTriggerSettings: {
                eventName: `${OBJECT_NAME_SINGULAR}.updated`,
                updatedFields: ['status', 'priority'],
              },
            },
          ],
        },
      }),
    });

    expect(errors).toBeUndefined();

    const response = await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: OBJECT_NAME_SINGULAR,
        gqlFields: 'id',
        data: { name: 'Gadget', status: 'new' },
      }),
    );

    expect(response.body.errors).toBeUndefined();
    recordId = response.body.data.createTriggerDispatchGadget.id;
    await waitForAllJobsToFinish();
  }, 180000);

  afterAll(async () => {
    await setLogicFunctionAndAgentTriggersReconcileRecorded(
      wasReconcileRecorded,
    );
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
    await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: objectMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneObjectMetadata({
      expectToFail: false,
      input: { idToDelete: objectMetadataId },
    });
    await markerServer.close();
  }, 120000);

  it('runs the logic function on an update of a watched field only', async () => {
    expect(await findTriggerRow()).toEqual({
      settings: {
        objectMetadataId,
        action: 'updated',
        watchedFieldMetadataIds: [
          watchedFieldMetadataId,
          otherWatchedFieldMetadataId,
        ],
      },
      isActive: true,
    });
    expect(countExecutions()).toBe(0);

    await updateRecord({ name: 'Gadget renamed' });
    expect(countExecutions()).toBe(0);

    await updateRecord({ status: 'open' });
    expect(countExecutions()).toBe(1);
  });

  it('keeps running it once the watched field is renamed', async () => {
    await updateOneFieldMetadata({
      expectToFail: false,
      input: {
        idToUpdate: watchedFieldMetadataId,
        updatePayload: { name: 'state' },
      },
    });

    await updateRecord({ state: 'in progress' });

    expect(countExecutions()).toBe(2);
  });

  it('keeps running it once the object is renamed', async () => {
    await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: objectMetadataId,
        updatePayload: {
          nameSingular: RENAMED_OBJECT_NAME_SINGULAR,
          namePlural: `${RENAMED_OBJECT_NAME_SINGULAR}s`,
        },
      },
    });
    objectNameSingular = RENAMED_OBJECT_NAME_SINGULAR;

    await updateRecord({ state: 'blocked' });

    expect(countExecutions()).toBe(3);
  });

  it('stops running it while its row is paused', async () => {
    await setTriggerRowActive(false);
    await updateRecord({ state: 'paused' });

    expect(countExecutions()).toBe(3);

    await setTriggerRowActive(true);
    await updateRecord({ state: 'resumed' });

    expect(countExecutions()).toBe(4);
  });

  it('keeps running it on the watched field that is left once another is deleted', async () => {
    await updateOneFieldMetadata({
      expectToFail: false,
      input: {
        idToUpdate: otherWatchedFieldMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneFieldMetadata({
      expectToFail: false,
      input: { idToDelete: otherWatchedFieldMetadataId },
    });

    await updateRecord({ name: 'Gadget without a priority' });
    expect(countExecutions()).toBe(4);

    await updateRecord({ state: 'done' });
    expect(countExecutions()).toBe(5);
  });

  it('stops running it, without failing writes, once no watched field is left', async () => {
    await updateOneFieldMetadata({
      expectToFail: false,
      input: {
        idToUpdate: watchedFieldMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneFieldMetadata({
      expectToFail: false,
      input: { idToDelete: watchedFieldMetadataId },
    });

    await updateRecord({ name: 'Gadget without a state' });

    expect(countExecutions()).toBe(5);
  });
});
