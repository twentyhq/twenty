import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { findViewFields } from 'test/integration/metadata/suites/view-field/utils/find-view-fields.util';
import { findViewFilters } from 'test/integration/metadata/suites/view-filter/utils/find-view-filters.util';
import { waitForDeferredWorkspaceOperationsOrThrow } from 'test/integration/utils/wait-for-deferred-workspace-operations-or-throw.util';
import {
  getFieldUniversalIdentifier,
  type Manifest,
  type ObjectManifest,
} from 'twenty-shared/application';
import {
  FieldMetadataType,
  RelationOnDeleteAction,
  RelationType,
  ViewFilterOperand,
  ViewType,
} from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const SALES_APP_ID = uuidv4();
const SALES_ROLE_ID = uuidv4();
const DEAL_OBJECT_ID = uuidv4();

const SUPPORT_APP_ID = uuidv4();
const SUPPORT_ROLE_ID = uuidv4();
const TICKET_OBJECT_ID = uuidv4();
const TICKET_DEAL_FIELD_ID = uuidv4();
const DEAL_TICKETS_FIELD_ID = uuidv4();
const TICKET_SUBJECT_MORPH_ID = uuidv4();
const TICKET_SUBJECT_DEAL_FIELD_ID = uuidv4();
const DEAL_SUBJECT_TICKETS_FIELD_ID = uuidv4();
const TICKET_DEAL_INDEX_ID = uuidv4();
const TICKET_DEAL_INDEX_FIELD_ID = uuidv4();
const TICKET_VIEW_ID = uuidv4();
const TICKET_VIEW_DEAL_COLUMN_ID = uuidv4();
const TICKET_VIEW_CREATED_AT_COLUMN_ID = uuidv4();
const TICKET_VIEW_DEAL_FILTER_ID = uuidv4();

const WORKSPACE_SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const TICKET_TABLE = '_uninstallTicket';
const TICKET_JOIN_COLUMNS = ['dealId', 'subjectUninstallDealId'];

const SALES_MANIFEST: Manifest = buildBaseManifest({
  appId: SALES_APP_ID,
  roleId: SALES_ROLE_ID,
  overrides: {
    roles: [
      {
        universalIdentifier: SALES_ROLE_ID,
        label: 'Uninstall Sales Role',
        description: 'Role owned by Sales',
      },
    ],
    objects: [
      buildDefaultObjectManifest({
        applicationUniversalIdentifier: SALES_APP_ID,
        universalIdentifier: DEAL_OBJECT_ID,
        nameSingular: 'uninstallDeal',
        namePlural: 'uninstallDeals',
        labelSingular: 'Uninstall Deal',
        labelPlural: 'Uninstall Deals',
      }),
    ],
  },
});

const TICKET_RELATION_FIELDS: ObjectManifest['fields'] = [
  {
    universalIdentifier: TICKET_DEAL_FIELD_ID,
    type: FieldMetadataType.RELATION,
    name: 'deal',
    label: 'Deal',
    relationTargetFieldMetadataUniversalIdentifier: DEAL_TICKETS_FIELD_ID,
    relationTargetObjectMetadataUniversalIdentifier: DEAL_OBJECT_ID,
    universalSettings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: 'dealId',
      onDelete: RelationOnDeleteAction.SET_NULL,
    },
  },
  {
    universalIdentifier: TICKET_SUBJECT_DEAL_FIELD_ID,
    type: FieldMetadataType.MORPH_RELATION,
    morphId: TICKET_SUBJECT_MORPH_ID,
    name: 'subjectUninstallDeal',
    label: 'Subject',
    relationTargetFieldMetadataUniversalIdentifier:
      DEAL_SUBJECT_TICKETS_FIELD_ID,
    relationTargetObjectMetadataUniversalIdentifier: DEAL_OBJECT_ID,
    universalSettings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: 'subjectUninstallDealId',
      onDelete: RelationOnDeleteAction.SET_NULL,
    },
  },
];

const SUPPORT_MANIFEST: Manifest = buildBaseManifest({
  appId: SUPPORT_APP_ID,
  roleId: SUPPORT_ROLE_ID,
  overrides: {
    roles: [
      {
        universalIdentifier: SUPPORT_ROLE_ID,
        label: 'Uninstall Support Role',
        description: 'Role owned by Support',
      },
    ],
    objects: [
      buildDefaultObjectManifest({
        applicationUniversalIdentifier: SUPPORT_APP_ID,
        universalIdentifier: TICKET_OBJECT_ID,
        nameSingular: 'uninstallTicket',
        namePlural: 'uninstallTickets',
        labelSingular: 'Uninstall Ticket',
        labelPlural: 'Uninstall Tickets',
        additionalFields: TICKET_RELATION_FIELDS,
      }),
    ],
    fields: [
      {
        universalIdentifier: DEAL_TICKETS_FIELD_ID,
        type: FieldMetadataType.RELATION,
        name: 'tickets',
        label: 'Tickets',
        objectUniversalIdentifier: DEAL_OBJECT_ID,
        relationTargetFieldMetadataUniversalIdentifier: TICKET_DEAL_FIELD_ID,
        relationTargetObjectMetadataUniversalIdentifier: TICKET_OBJECT_ID,
        universalSettings: { relationType: RelationType.ONE_TO_MANY },
      },
      {
        universalIdentifier: DEAL_SUBJECT_TICKETS_FIELD_ID,
        type: FieldMetadataType.RELATION,
        name: 'subjectTickets',
        label: 'Subject Tickets',
        objectUniversalIdentifier: DEAL_OBJECT_ID,
        relationTargetFieldMetadataUniversalIdentifier:
          TICKET_SUBJECT_DEAL_FIELD_ID,
        relationTargetObjectMetadataUniversalIdentifier: TICKET_OBJECT_ID,
        universalSettings: { relationType: RelationType.ONE_TO_MANY },
      },
    ],
    views: [
      {
        universalIdentifier: TICKET_VIEW_ID,
        name: 'Tickets with a deal',
        objectUniversalIdentifier: TICKET_OBJECT_ID,
        type: ViewType.TABLE,
        fields: [
          {
            universalIdentifier: TICKET_VIEW_DEAL_COLUMN_ID,
            fieldMetadataUniversalIdentifier: TICKET_DEAL_FIELD_ID,
            position: 0,
          },
          {
            universalIdentifier: TICKET_VIEW_CREATED_AT_COLUMN_ID,
            fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
              applicationUniversalIdentifier: SUPPORT_APP_ID,
              objectUniversalIdentifier: TICKET_OBJECT_ID,
              name: 'createdAt',
            }),
            position: 1,
          },
        ],
        filters: [
          {
            universalIdentifier: TICKET_VIEW_DEAL_FILTER_ID,
            fieldMetadataUniversalIdentifier: TICKET_DEAL_FIELD_ID,
            operand: ViewFilterOperand.IS_NOT_EMPTY,
            value: '',
          },
        ],
      },
    ],
    indexes: [
      {
        universalIdentifier: TICKET_DEAL_INDEX_ID,
        objectUniversalIdentifier: TICKET_OBJECT_ID,
        fields: [
          {
            universalIdentifier: TICKET_DEAL_INDEX_FIELD_ID,
            fieldUniversalIdentifier: TICKET_DEAL_FIELD_ID,
          },
        ],
      },
    ],
  },
});

const installSales = async () => {
  await setupApplicationForSync({
    applicationUniversalIdentifier: SALES_APP_ID,
    name: 'Uninstall Sales',
    description: 'App owning the relation target object',
    sourcePath: 'test-uninstall-sales',
  });
  await syncApplication({ manifest: SALES_MANIFEST, expectToFail: false });
};

const installSupport = async () => {
  await setupApplicationForSync({
    applicationUniversalIdentifier: SUPPORT_APP_ID,
    name: 'Uninstall Support',
    description: 'App relating its own object to the Sales object',
    sourcePath: 'test-uninstall-support',
  });
  await syncApplication({ manifest: SUPPORT_MANIFEST, expectToFail: false });
};

const uninstall = async (applicationUniversalIdentifier: string) => {
  const { data, errors } = await uninstallApplication({
    universalIdentifier: applicationUniversalIdentifier,
    expectToFail: false,
  });

  expect(errors).toBeUndefined();
  expect(data.uninstallApplication).toBe(true);

  await cleanupApplicationAndAppRegistration({
    applicationUniversalIdentifier,
  });
};

const findTicketJoinColumns = async (): Promise<string[]> => {
  const columns: { name: string }[] = await globalThis.testDataSource.query(
    `SELECT column_name AS name FROM information_schema.columns
     WHERE table_schema = $1 AND table_name = $2 AND column_name = ANY($3)
     ORDER BY column_name`,
    [WORKSPACE_SCHEMA, TICKET_TABLE, TICKET_JOIN_COLUMNS],
  );

  return columns.map(({ name }) => name);
};

const findTicketRelationFieldNames = async (): Promise<string[]> => {
  const fields: { name: string }[] = await globalThis.testDataSource.query(
    `SELECT field.name FROM core."fieldMetadata" field
     JOIN core."objectMetadata" object ON object.id = field."objectMetadataId"
     WHERE field."workspaceId" = $1 AND object."universalIdentifier" = $2
       AND (field."universalIdentifier" = $3 OR field."morphId" = $4)`,
    [
      SEED_APPLE_WORKSPACE_ID,
      TICKET_OBJECT_ID,
      TICKET_DEAL_FIELD_ID,
      TICKET_SUBJECT_MORPH_ID,
    ],
  );

  return fields.map(({ name }) => name);
};

const countTicketDealIndexes = async (): Promise<number> => {
  const indexes: unknown[] = await globalThis.testDataSource.query(
    `SELECT id FROM core."indexMetadata"
     WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
    [SEED_APPLE_WORKSPACE_ID, TICKET_DEAL_INDEX_ID],
  );

  return indexes.length;
};

const findTicketIds = async (): Promise<string[]> => {
  const { body } = await makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName: 'uninstallTicket',
      objectMetadataPluralName: 'uninstallTickets',
      gqlFields: 'id',
    }),
  );

  expect(body.errors).toBeUndefined();

  return body.data.uninstallTickets.edges.map(
    ({ node }: { node: { id: string } }) => node.id,
  );
};

const findTicketView = async () => {
  const [view]: { id: string }[] = await globalThis.testDataSource.query(
    `SELECT id FROM core."view"
     WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
    [SEED_APPLE_WORKSPACE_ID, TICKET_VIEW_ID],
  );
  const { data: columnData } = await findViewFields({
    viewId: view.id,
    gqlFields: 'universalIdentifier',
    expectToFail: false,
  });
  const { data: filterData } = await findViewFilters({
    viewId: view.id,
    gqlFields: 'operand',
    expectToFail: false,
  });

  return {
    columns: columnData.getViewFields
      .map(({ universalIdentifier }) => universalIdentifier)
      .sort(),
    filterOperands: filterData.getViewFilters.map(({ operand }) => operand),
  };
};

const FULL_TICKET_VIEW = {
  columns: [
    TICKET_VIEW_DEAL_COLUMN_ID,
    TICKET_VIEW_CREATED_AT_COLUMN_ID,
  ].sort(),
  filterOperands: [ViewFilterOperand.IS_NOT_EMPTY],
};

const createTicket = async (): Promise<string> => {
  const { data } = await createOneOperation({
    objectMetadataSingularName: 'uninstallTicket',
    input: {},
  });

  return data.createOneResponse.id;
};

const expectSupportRelationsToBeRemoved = async () => {
  expect(await findTicketJoinColumns()).toEqual([]);
  expect(await findTicketRelationFieldNames()).toEqual([]);
  expect(await countTicketDealIndexes()).toBe(0);
  expect(await findTicketView()).toEqual({
    columns: [TICKET_VIEW_CREATED_AT_COLUMN_ID],
    filterOperands: [],
  });
};

const expectSupportSyncToRestoreRelations = async () => {
  const { errors } = await syncApplication({
    manifest: SUPPORT_MANIFEST,
    expectToFail: false,
  });

  expect(errors).toBeUndefined();
  expect(await findTicketJoinColumns()).toEqual(TICKET_JOIN_COLUMNS);
  expect(await countTicketDealIndexes()).toBe(1);
  expect(await findTicketView()).toEqual(FULL_TICKET_VIEW);

  await waitForDeferredWorkspaceOperationsOrThrow();

  const { data } = await syncApplication({
    manifest: SUPPORT_MANIFEST,
    expectToFail: false,
  });

  expect(data.syncApplication.actions).toEqual([]);
};

describe('Remove an application object targeted by relations of another application', () => {
  beforeEach(async () => {
    await installSales();
    await installSupport();
  }, 90000);

  afterEach(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: SUPPORT_APP_ID,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: SALES_APP_ID,
    });
  }, 90000);

  it('drops the dependent join columns, keeps the dependent records and lets both applications be applied again', async () => {
    expect(await findTicketJoinColumns()).toEqual(TICKET_JOIN_COLUMNS);
    expect(await countTicketDealIndexes()).toBe(1);
    expect(await findTicketView()).toEqual(FULL_TICKET_VIEW);

    const ticketId = await createTicket();

    await uninstall(SALES_APP_ID);

    await expectSupportRelationsToBeRemoved();
    expect(await findTicketIds()).toEqual([ticketId]);

    await installSales();
    await expectSupportSyncToRestoreRelations();

    expect(await findTicketIds()).toEqual([ticketId]);
  }, 90000);

  it('does the same when the target object is removed from its manifest', async () => {
    const ticketId = await createTicket();

    const { errors } = await syncApplication({
      manifest: { ...SALES_MANIFEST, objects: [] },
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    await expectSupportRelationsToBeRemoved();
    expect(await findTicketIds()).toEqual([ticketId]);

    await syncApplication({ manifest: SALES_MANIFEST, expectToFail: false });
    await expectSupportSyncToRestoreRelations();
  }, 90000);

  it('lets both applications be reinstalled after both are uninstalled', async () => {
    await uninstall(SALES_APP_ID);
    await uninstall(SUPPORT_APP_ID);

    await installSales();
    await installSupport();
    await expectSupportSyncToRestoreRelations();
  }, 90000);
});
