import { COMPANION_TRIGGER_DEFAULT_PROPERTIES } from 'src/engine/metadata-modules/flat-trigger/constants/companion-trigger-default-properties.constant';
import {
  getWorkflowTriggerUniversalIdentifier,
  type TriggerType,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import {
  APPLICATION,
  buildFlatTriggerDerivationLookup,
  COMPANY,
  COMPANY_ACCOUNT_OWNER,
  COMPANY_EMPLOYEES,
  FOREIGN_EVENT,
  OTHER_APPLICATION,
} from 'src/engine/metadata-modules/flat-trigger/utils/__tests__/flat-trigger-derivation-lookup.fixture';
import { deriveUniversalFlatTriggersFromWorkflowVersion } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-flat-triggers-from-workflow-version.util';
import { type UniversalFlatWorkflowVersion } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-workflow-version.type';

const WORKFLOW = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CONNECTED_ACCOUNT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const CREATED_AT = '2026-01-01T00:00:00.000Z';

type WorkflowVersion = Parameters<
  typeof deriveUniversalFlatTriggersFromWorkflowVersion
>[0]['universalFlatWorkflowVersion'];

// Stored triggers are not checked against their type when read
type StoredTrigger = {
  type: string;
  settings: Record<string, unknown> | null;
};

const toStoredTriggers = (
  trigger: StoredTrigger | undefined,
): UniversalFlatWorkflowVersion['triggers'] =>
  JSON.parse(
    JSON.stringify(
      isDefined(trigger) ? [{ name: 'Trigger', ...trigger }] : null,
    ),
  );

const derive = ({
  trigger,
  overrides = {},
}: {
  trigger: StoredTrigger | undefined;
  overrides?: Partial<WorkflowVersion>;
}) =>
  deriveUniversalFlatTriggersFromWorkflowVersion({
    universalFlatWorkflow: {
      universalIdentifier: WORKFLOW,
      applicationUniversalIdentifier: APPLICATION,
    },
    universalFlatWorkflowVersion: {
      applicationUniversalIdentifier: APPLICATION,
      status: WorkflowVersionStatus.ACTIVE,
      triggers: toStoredTriggers(trigger),
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
      ...overrides,
    },
    lookup: buildFlatTriggerDerivationLookup(),
  });

const identifierOf = (triggerType: TriggerType) =>
  getWorkflowTriggerUniversalIdentifier({
    applicationUniversalIdentifier: APPLICATION,
    workflowUniversalIdentifier: WORKFLOW,
    triggerType,
  });

const buildFilter = (stepFilter: Record<string, unknown>) => ({
  stepFilterGroups: [{ id: 'group', logicalOperator: 'AND' }],
  stepFilters: [{ id: 'filter', stepFilterGroupId: 'group', ...stepFilter }],
});

const EMPLOYEES_FILTER = buildFilter({
  type: 'NUMBER',
  operand: 'GREATER_THAN_OR_EQUAL',
  value: '100',
  stepOutputKey: '{{trigger.properties.after.employees}}',
});

const settingsOf = (derivation: ReturnType<typeof derive>) =>
  derivation.universalFlatTriggers[0]?.universalSettings;

describe('deriveUniversalFlatTriggersFromWorkflowVersion', () => {
  it('derives the whole row of a schedule, under an identifier that never changes', () => {
    expect(
      derive({
        trigger: {
          type: 'CRON',
          settings: { type: 'HOURS', schedule: { hour: 2, minute: 15 } },
        },
      }),
    ).toEqual({
      universalFlatTriggers: [
        {
          universalIdentifier: identifierOf('CRON'),
          applicationUniversalIdentifier: APPLICATION,
          type: 'CRON',
          universalSettings: { pattern: '15 */2 * * *' },
          isActive: true,
          logicFunctionUniversalIdentifier: null,
          agentUniversalIdentifier: null,
          workflowUniversalIdentifier: WORKFLOW,
          ...COMPANION_TRIGGER_DEFAULT_PROPERTIES,
          targetSettings: null,
          createdAt: CREATED_AT,
          updatedAt: CREATED_AT,
        },
      ],
    });
  });

  it.each([
    WorkflowVersionStatus.DRAFT,
    WorkflowVersionStatus.DEACTIVATED,
    WorkflowVersionStatus.ARCHIVED,
  ])('derives nothing from a version that is %s', (status) => {
    expect(
      derive({
        trigger: {
          type: 'CRON',
          settings: { type: 'CUSTOM', pattern: '0 9 * * 1' },
        },
        overrides: { status },
      }),
    ).toEqual({ universalFlatTriggers: [] });
  });

  it.each([undefined, { type: 'MANUAL', settings: {} }])(
    'derives nothing from a trigger nothing fires: %j',
    (trigger) => {
      expect(derive({ trigger })).toEqual({ universalFlatTriggers: [] });
    },
  );

  it.each([
    { httpMethod: 'GET', authentication: null },
    { httpMethod: 'POST', authentication: 'API_KEY', expectedBody: {} },
    {},
  ])(
    'derives the route its address serves from the webhook %j, whatever it states',
    (settings) => {
      expect(derive({ trigger: { type: 'WEBHOOK', settings } })).toEqual({
        universalFlatTriggers: [
          {
            universalIdentifier: identifierOf('ROUTE'),
            applicationUniversalIdentifier: APPLICATION,
            type: 'ROUTE',
            universalSettings: {
              httpMethods: ['GET', 'POST'],
              isAuthRequired: false,
            },
            isActive: true,
            logicFunctionUniversalIdentifier: null,
            agentUniversalIdentifier: null,
            workflowUniversalIdentifier: WORKFLOW,
            ...COMPANION_TRIGGER_DEFAULT_PROPERTIES,
            targetSettings: null,
            createdAt: CREATED_AT,
            updatedAt: CREATED_AT,
          },
        ],
      });
    },
  );

  it.each([
    { type: 'CUSTOM', pattern: 'every monday' },
    { type: 'DAYS' },
    { type: 'YEARS', schedule: { year: 1 } },
  ])('writes no row for the schedule %j', (settings) => {
    expect(derive({ trigger: { type: 'CRON', settings } })).toEqual({
      universalFlatTriggers: [],
      failure: { reason: 'INVALID_CRON_SCHEDULE' },
    });
  });

  it('names the object and the action of a record event', () => {
    expect(
      settingsOf(
        derive({
          trigger: {
            type: 'DATABASE_EVENT',
            settings: { eventName: 'company.created' },
          },
        }),
      ),
    ).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'created',
    });
  });

  it('names the watched fields of an update, a relation by its join column', () => {
    expect(
      settingsOf(
        derive({
          trigger: {
            type: 'DATABASE_EVENT',
            settings: {
              eventName: 'company.updated',
              fields: ['employees', 'accountOwnerId'],
            },
          },
        }),
      ),
    ).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'updated',
      watchedFieldMetadataUniversalIdentifiers: [
        COMPANY_EMPLOYEES,
        COMPANY_ACCOUNT_OWNER,
      ],
    });
  });

  it('watches every field of an update that lists none', () => {
    expect(
      settingsOf(
        derive({
          trigger: {
            type: 'DATABASE_EVENT',
            settings: { eventName: 'company.updated', fields: [] },
          },
        }),
      ),
    ).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'updated',
    });
  });

  it('leaves the action out of a trigger on every action of an object', () => {
    expect(
      settingsOf(
        derive({
          trigger: {
            type: 'DATABASE_EVENT',
            settings: { eventName: 'company.*' },
          },
        }),
      ),
    ).toEqual({ objectMetadataUniversalIdentifier: COMPANY });
  });

  it('keeps an upsert trigger apart from the update it comes next to', () => {
    expect(
      settingsOf(
        derive({
          trigger: {
            type: 'DATABASE_EVENT',
            settings: { eventName: 'company.upserted', fields: ['employees'] },
          },
        }),
      ),
    ).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'upserted',
      watchedFieldMetadataUniversalIdentifiers: [COMPANY_EMPLOYEES],
    });
  });

  it('converts the filter of a record event to a condition tree', () => {
    const derivation = derive({
      trigger: {
        type: 'DATABASE_EVENT',
        settings: { eventName: 'company.created', filter: EMPLOYEES_FILTER },
      },
    });

    expect(derivation.failure).toBeUndefined();
    expect(settingsOf(derivation)).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'created',
      conditionTree: expect.objectContaining({ type: expect.any(String) }),
    });
  });

  it('takes a filter without a condition for no filter', () => {
    expect(
      settingsOf(
        derive({
          trigger: {
            type: 'DATABASE_EVENT',
            settings: {
              eventName: 'company.created',
              filter: { stepFilterGroups: [], stepFilters: [] },
            },
          },
        }),
      ),
    ).toEqual({
      objectMetadataUniversalIdentifier: COMPANY,
      action: 'created',
    });
  });

  it('writes no row rather than drop a filter it cannot convert', () => {
    expect(
      derive({
        trigger: {
          type: 'DATABASE_EVENT',
          settings: {
            eventName: 'company.created',
            filter: buildFilter({
              type: 'TEXT',
              operand: 'CONTAINS',
              value: 'acme',
              stepOutputKey: '{{trigger.properties.after.unknownField}}',
            }),
          },
        },
      }),
    ).toEqual({
      universalFlatTriggers: [],
      failure: {
        reason: 'UNCONVERTIBLE_FILTER',
        stepFilterFailures: [
          expect.objectContaining({ reason: 'UNKNOWN_FIELD' }),
        ],
      },
    });
  });

  it('writes no row rather than throw on a filter the converter cannot read', () => {
    expect(
      derive({
        trigger: {
          type: 'DATABASE_EVENT',
          settings: {
            eventName: 'company.created',
            filter: { stepFilterGroups: [], stepFilters: [null] },
          },
        },
      }),
    ).toEqual({
      universalFlatTriggers: [],
      failure: { reason: 'FILTER_CONVERSION_ERROR' },
    });
  });

  it('writes no row for an automated trigger stored without settings', () => {
    expect(derive({ trigger: { type: 'CRON', settings: null } })).toEqual({
      universalFlatTriggers: [],
      failure: { reason: 'UNRESOLVED_SETTINGS' },
    });
  });

  it.each(['company.*', '*.created', 'ghost.created'])(
    'writes no row for a filter on %s, which reads no single record shape',
    (eventName) => {
      expect(
        derive({
          trigger: {
            type: 'DATABASE_EVENT',
            settings: { eventName, filter: EMPLOYEES_FILTER },
          },
        }),
      ).toEqual({
        universalFlatTriggers: [],
        failure: { reason: 'FILTER_WITHOUT_ONE_OBJECT_AND_ACTION' },
      });
    },
  );

  it.each([
    { eventName: 'ghost.created' },
    { eventName: 'company.archived' },
    { eventName: 'company.updated', fields: ['ghost'] },
    { eventName: '*.updated', fields: ['employees'] },
    {},
  ])('writes no row for record event settings %j', (settings) => {
    expect(derive({ trigger: { type: 'DATABASE_EVENT', settings } })).toEqual({
      universalFlatTriggers: [],
      failure: { reason: 'UNRESOLVED_SETTINGS' },
    });
  });

  it('listens to the event of another application, with its account and its filter', () => {
    const derivation = derive({
      trigger: {
        type: 'APP_EVENT',
        settings: {
          eventUniversalIdentifier: FOREIGN_EVENT,
          connectedAccountId: CONNECTED_ACCOUNT,
          filter: buildFilter({
            type: 'TEXT',
            operand: 'CONTAINS',
            value: 'hello',
            stepOutputKey: '{{trigger.text}}',
          }),
        },
      },
    });

    expect(derivation.failure).toBeUndefined();
    expect(derivation.universalFlatTriggers[0]).toMatchObject({
      universalIdentifier: identifierOf('APP_EVENT'),
      type: 'APP_EVENT',
      universalSettings: {
        eventUniversalIdentifier: FOREIGN_EVENT,
        connectedAccountId: CONNECTED_ACCOUNT,
        conditionTree: expect.objectContaining({ type: expect.any(String) }),
      },
    });
  });

  it('writes no row for an event that does not exist', () => {
    expect(
      derive({
        trigger: {
          type: 'APP_EVENT',
          settings: { eventUniversalIdentifier: WORKFLOW },
        },
      }),
    ).toEqual({
      universalFlatTriggers: [],
      failure: { reason: 'UNRESOLVED_SETTINGS' },
    });
  });

  it('writes no row for a connected account that is no identifier', () => {
    expect(
      derive({
        trigger: {
          type: 'APP_EVENT',
          settings: {
            eventUniversalIdentifier: FOREIGN_EVENT,
            connectedAccountId: 'my-account',
          },
        },
      }),
    ).toEqual({
      universalFlatTriggers: [],
      failure: { reason: 'INVALID_CONNECTED_ACCOUNT' },
    });
  });

  it('writes no row for a version another application owns', () => {
    expect(
      derive({
        trigger: {
          type: 'CRON',
          settings: { type: 'CUSTOM', pattern: '0 9 * * 1' },
        },
        overrides: { applicationUniversalIdentifier: OTHER_APPLICATION },
      }),
    ).toEqual({
      universalFlatTriggers: [],
      failure: { reason: 'APPLICATION_MISMATCH' },
    });
  });
});
