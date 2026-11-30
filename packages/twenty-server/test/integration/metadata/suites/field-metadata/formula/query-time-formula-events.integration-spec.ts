import { randomUUID } from 'crypto';

import gql from 'graphql-tag';
import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { FieldMetadataType } from 'twenty-shared/types';
import { getFieldMetadataFormulaEvaluation } from 'twenty-shared/utils';

import { type EventStreamService } from 'src/engine/subscriptions/event-stream.service';
import { type WorkflowTriggerDispatchWorkspaceService } from 'src/modules/workflow/workflow-trigger/workspace-services/workflow-trigger-dispatch.workspace-service';
import { type SubscriptionService } from 'src/engine/subscriptions/subscription.service';
import { type EventStreamPayload } from 'src/engine/subscriptions/types/event-stream-payload.type';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const GADGET_NAME_SINGULAR = 'eventFormulaGadget';
const EXPENSIVE_GADGETS_QUERY_ID = 'expensive-gadgets';
const PUBLISH_TIMEOUT_MS = 30_000;

describe('Query-time formula fields in events', () => {
  const eventStreamChannelId = randomUUID();
  let gadgetObjectMetadataId: string;
  let coreWorkflowId: string;

  const getEventStreamService = () =>
    getAppProviderByClassName<EventStreamService>('EventStreamService');

  const runGraphqlOperation = async (query: string) => {
    const response = await makeGraphqlApiRequest({ query: gql(query) });

    expect(response.body.errors).toBeUndefined();

    return response.body.data;
  };

  const findPublishedGadgetEvents = (publishSpy: jest.SpyInstance) =>
    publishSpy.mock.calls.flatMap(
      ([{ eventStreamChannelId: publishedChannelId, payload }]: [
        { eventStreamChannelId: string; payload: EventStreamPayload },
      ]) =>
        publishedChannelId === eventStreamChannelId
          ? payload.objectRecordEventsWithQueryIds.map(
              ({ queryIds, objectRecordEvent }) => ({
                queryIds,
                action: objectRecordEvent.action,
                recordAfter: (
                  objectRecordEvent.properties as {
                    after?: Record<string, unknown>;
                  }
                ).after,
              }),
            )
          : [],
    );

  const waitForPublishedGadgetEvent = async (publishSpy: jest.SpyInstance) => {
    const startedAt = Date.now();

    while (
      findPublishedGadgetEvents(publishSpy).length === 0 &&
      Date.now() - startedAt < PUBLISH_TIMEOUT_MS
    ) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    return findPublishedGadgetEvents(publishSpy);
  };

  beforeAll(async () => {
    gadgetObjectMetadataId = (
      await createOneObjectMetadata({
        expectToFail: false,
        input: {
          nameSingular: GADGET_NAME_SINGULAR,
          namePlural: `${GADGET_NAME_SINGULAR}s`,
          labelSingular: GADGET_NAME_SINGULAR,
          labelPlural: `${GADGET_NAME_SINGULAR}s`,
          icon: 'IconBox',
          isLabelSyncedWithName: false,
        },
      })
    ).data.createOneObject.id;

    for (const name of ['price', 'quantity']) {
      await createOneFieldMetadata({
        expectToFail: false,
        input: {
          name,
          label: name,
          type: FieldMetadataType.NUMBER,
          objectMetadataId: gadgetObjectMetadataId,
          isLabelSyncedWithName: false,
        },
        gqlFields: 'id',
      });
    }

    const {
      data: { createOneField },
    } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'total',
        label: 'total',
        type: FieldMetadataType.NUMBER,
        objectMetadataId: gadgetObjectMetadataId,
        isLabelSyncedWithName: false,
        formula: { expression: 'price * quantity' },
      },
      gqlFields: 'id formula',
    });

    expect(getFieldMetadataFormulaEvaluation(createOneField)).toBe(
      'QUERY_TIME',
    );

    const createdCoreWorkflow = await createCoreWorkflow({
      name: 'Query-time formula trigger',
    });

    coreWorkflowId = createdCoreWorkflow.coreWorkflowId;

    await updateCoreWorkflowVersionTrigger({
      coreWorkflowVersionId: createdCoreWorkflow.coreWorkflowVersionId,
      trigger: {
        name: 'Gadget is created',
        type: 'DATABASE_EVENT',
        settings: {
          eventName: `${GADGET_NAME_SINGULAR}.created`,
          outputSchema: {},
        },
        nextStepIds: [],
        position: { x: 0, y: 0 },
      },
    });
    await createCoreWorkflowVersionStep({
      coreWorkflowVersionId: createdCoreWorkflow.coreWorkflowVersionId,
      stepType: 'CODE',
    });
    await activateCoreWorkflowVersion({
      coreWorkflowVersionId: createdCoreWorkflow.coreWorkflowVersionId,
    });

    await getEventStreamService().createEventStream({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      eventStreamChannelId,
      authContext: {
        userId: USER_DATA_SEED_IDS.TIM,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
      },
    });
    await getEventStreamService().addQuery({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      eventStreamChannelId,
      queryId: EXPENSIVE_GADGETS_QUERY_ID,
      operationSignature: {
        objectNameSingular: GADGET_NAME_SINGULAR,
        variables: { filter: { total: { gt: 10 } } },
      },
    });
  });

  afterAll(async () => {
    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
    await getEventStreamService().destroyEventStream({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      eventStreamChannelId,
    });
    await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: gadgetObjectMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneObjectMetadata({
      expectToFail: false,
      input: { idToDelete: gadgetObjectMetadataId },
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should deliver the formula of a written record to a query filtering on it', async () => {
    const publishSpy = jest.spyOn(
      getAppProviderByClassName<SubscriptionService>('SubscriptionService'),
      'publishToEventStream',
    );

    const { createEventFormulaGadget } = await runGraphqlOperation(
      `mutation { createEventFormulaGadget(data: { name: "Widget", price: 3, quantity: 5 }) { id } }`,
    );

    expect(await waitForPublishedGadgetEvent(publishSpy)).toEqual([
      {
        queryIds: [EXPENSIVE_GADGETS_QUERY_ID],
        action: 'created',
        recordAfter: expect.objectContaining({
          id: createEventFormulaGadget.id,
          total: 15,
        }),
      },
    ]);

    publishSpy.mockClear();

    await runGraphqlOperation(
      `mutation { updateEventFormulaGadget(id: "${createEventFormulaGadget.id}", data: { quantity: 4 }) { id } }`,
    );

    expect(await waitForPublishedGadgetEvent(publishSpy)).toEqual([
      {
        queryIds: [EXPENSIVE_GADGETS_QUERY_ID],
        action: 'updated',
        recordAfter: expect.objectContaining({ total: 12 }),
      },
    ]);

    publishSpy.mockClear();

    // Leaves the filter: the query still hears of it, or it would keep showing the record
    await runGraphqlOperation(
      `mutation { updateEventFormulaGadget(id: "${createEventFormulaGadget.id}", data: { quantity: 1 }) { id } }`,
    );

    expect(await waitForPublishedGadgetEvent(publishSpy)).toEqual([
      {
        queryIds: [EXPENSIVE_GADGETS_QUERY_ID],
        action: 'updated',
        recordAfter: expect.objectContaining({ total: 3 }),
      },
    ]);
  });

  it('should give a workflow triggered by a write the formula of the written record', async () => {
    const enqueueTriggerSpy = jest.spyOn(
      getAppProviderByClassName<WorkflowTriggerDispatchWorkspaceService>(
        'WorkflowTriggerDispatchWorkspaceService',
      ),
      'enqueueTriggerOrFailRun',
    );
    const findTriggeredRecords = () =>
      enqueueTriggerSpy.mock.calls.flatMap(([{ jobData }]) =>
        jobData.workflowId === coreWorkflowId
          ? [
              (
                jobData.payload as {
                  properties: { after: Record<string, unknown> };
                }
              ).properties.after,
            ]
          : [],
      );

    await runGraphqlOperation(
      `mutation { createEventFormulaGadget(data: { name: "Sprocket", price: 2, quantity: 6 }) { id } }`,
    );

    const startedAt = Date.now();

    while (
      findTriggeredRecords().length === 0 &&
      Date.now() - startedAt < PUBLISH_TIMEOUT_MS
    ) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    expect(findTriggeredRecords()).toEqual([
      expect.objectContaining({ name: 'Sprocket', total: 12 }),
    ]);
  });
});
