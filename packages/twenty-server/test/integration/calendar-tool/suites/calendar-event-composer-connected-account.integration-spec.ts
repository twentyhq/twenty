import { type CalendarEventComposerService } from 'src/modules/calendar/calendar-event-creation-manager/services/calendar-event-composer.service';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

const WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';

const PHIL_USER_WORKSPACE_ID = '20202020-7169-42cf-bc47-1cfef15264b1';
const PHIL_CONNECTED_ACCOUNT_ID = '20202020-cafc-4323-908d-e5b42ad69fdf';

const JONY_USER_WORKSPACE_ID = '20202020-3957-4908-9c36-2929a23f8353';
const JONY_CONNECTED_ACCOUNT_ID = '20202020-0cc8-4d60-a3a4-803245698908';

const OTHER_WORKSPACE_ID = '20202020-0000-4000-8000-0000000000aa';
const UNKNOWN_USER_WORKSPACE_ID = '20202020-0000-4000-8000-00000000dead';

const GOOGLE_CALENDAR_EVENTS_SCOPE =
  'https://www.googleapis.com/auth/calendar.events';

const NO_ACCESS_MESSAGE = 'You do not have access to this connected account.';
const NOT_FOUND_MESSAGE = 'Connected account not found.';
const NO_ACCOUNT_AVAILABLE_MESSAGE =
  'No Google, Microsoft or CalDAV account with calendar sync is available to you in this workspace';

const baseParameters = {
  title: 'Kickoff',
  startsAt: '2026-07-01T15:00:00Z',
  endsAt: '2026-07-01T16:00:00Z',
};

const TESTED_CONNECTED_ACCOUNT_IDS = [
  PHIL_CONNECTED_ACCOUNT_ID,
  JONY_CONNECTED_ACCOUNT_ID,
];

type ConnectedAccountState = {
  id: string;
  scope: string;
  scopes: string[] | null;
};

const readConnectedAccountStates = async (): Promise<ConnectedAccountState[]> =>
  global.testDataSource.query(
    `SELECT id, scope, scopes FROM core."connectedAccount" WHERE id = ANY($1)`,
    [TESTED_CONNECTED_ACCOUNT_IDS],
  );

const setScope = async ({
  connectedAccountId,
  scope,
}: {
  connectedAccountId: string;
  scope: string;
}) => {
  await global.testDataSource.query(
    `UPDATE core."connectedAccount" SET scope = $1 WHERE id = $2`,
    [scope, connectedAccountId],
  );
};

const setScopes = async ({
  connectedAccountId,
  scopes,
}: {
  connectedAccountId: string;
  scopes: string[] | null;
}) => {
  await global.testDataSource.query(
    `UPDATE core."connectedAccount" SET scopes = $1 WHERE id = $2`,
    [scopes, connectedAccountId],
  );
};

describe('CalendarEventComposerService connected account resolution (integration)', () => {
  let service: CalendarEventComposerService;
  let initialStates: ConnectedAccountState[];

  beforeAll(async () => {
    service = getAppProviderByClassName<CalendarEventComposerService>(
      'CalendarEventComposerService',
    );
    initialStates = await readConnectedAccountStates();

    for (const connectedAccountId of TESTED_CONNECTED_ACCOUNT_IDS) {
      await setScopes({
        connectedAccountId,
        scopes: [GOOGLE_CALENDAR_EVENTS_SCOPE],
      });
    }
  });

  afterEach(async () => {
    for (const { id, scope } of initialStates) {
      await setScope({ connectedAccountId: id, scope });
    }
  });

  afterAll(async () => {
    for (const { id, scopes } of initialStates) {
      await setScopes({ connectedAccountId: id, scopes });
    }
  });

  describe('when the caller names a connected account', () => {
    it('composes on the caller own account', async () => {
      const result = await service.composeCalendarEvent({
        parameters: {
          ...baseParameters,
          connectedAccountId: PHIL_CONNECTED_ACCOUNT_ID,
        },
        workspaceId: WORKSPACE_ID,
        userWorkspaceId: PHIL_USER_WORKSPACE_ID,
      });

      expect(result.success && result.data.connectedAccount.id).toBe(
        PHIL_CONNECTED_ACCOUNT_ID,
      );
    });

    it('refuses the private account of a colleague', async () => {
      const result = await service.composeCalendarEvent({
        parameters: {
          ...baseParameters,
          connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
        },
        workspaceId: WORKSPACE_ID,
        userWorkspaceId: PHIL_USER_WORKSPACE_ID,
      });

      expect(!result.success && result.error.message).toBe(NO_ACCESS_MESSAGE);
    });

    it('refuses a private account when the caller has no user workspace', async () => {
      const result = await service.composeCalendarEvent({
        parameters: {
          ...baseParameters,
          connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
        },
        workspaceId: WORKSPACE_ID,
        userWorkspaceId: undefined,
      });

      expect(!result.success && result.error.message).toBe(NO_ACCESS_MESSAGE);
    });

    it('uses a colleague account once it is shared with the whole workspace', async () => {
      await setScope({
        connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
        scope: 'WORKSPACE',
      });

      const result = await service.composeCalendarEvent({
        parameters: {
          ...baseParameters,
          connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
        },
        workspaceId: WORKSPACE_ID,
        userWorkspaceId: PHIL_USER_WORKSPACE_ID,
      });

      expect(result.success && result.data.connectedAccount.id).toBe(
        JONY_CONNECTED_ACCOUNT_ID,
      );
    });

    it('does not find an account from another workspace', async () => {
      const result = await service.composeCalendarEvent({
        parameters: {
          ...baseParameters,
          connectedAccountId: PHIL_CONNECTED_ACCOUNT_ID,
        },
        workspaceId: OTHER_WORKSPACE_ID,
        userWorkspaceId: PHIL_USER_WORKSPACE_ID,
      });

      expect(!result.success && result.error.message).toBe(NOT_FOUND_MESSAGE);
    });

    it('creates a workflow step event on the account picked in it, whoever runs the workflow', async () => {
      const result = await service.composeCalendarEventForWorkflowStep({
        parameters: {
          ...baseParameters,
          connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
        },
        workspaceId: WORKSPACE_ID,
      });

      expect(result.success && result.data.connectedAccount.id).toBe(
        JONY_CONNECTED_ACCOUNT_ID,
      );
    });
  });

  describe('when the caller names none', () => {
    it.each([
      {
        member: 'Phil',
        userWorkspaceId: PHIL_USER_WORKSPACE_ID,
        connectedAccountId: PHIL_CONNECTED_ACCOUNT_ID,
      },
      {
        member: 'Jony',
        userWorkspaceId: JONY_USER_WORKSPACE_ID,
        connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
      },
    ])(
      'composes on the own account of $member rather than the first of the workspace',
      async ({ userWorkspaceId, connectedAccountId }) => {
        const result = await service.composeCalendarEvent({
          parameters: baseParameters,
          workspaceId: WORKSPACE_ID,
          userWorkspaceId,
        });

        expect(result.success && result.data.connectedAccount.id).toBe(
          connectedAccountId,
        );
      },
    );

    it('falls back to an account shared with the whole workspace', async () => {
      await setScope({
        connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
        scope: 'WORKSPACE',
      });

      const result = await service.composeCalendarEvent({
        parameters: baseParameters,
        workspaceId: WORKSPACE_ID,
        userWorkspaceId: UNKNOWN_USER_WORKSPACE_ID,
      });

      expect(result.success && result.data.connectedAccount.id).toBe(
        JONY_CONNECTED_ACCOUNT_ID,
      );
    });

    it('finds no account for a caller who only has colleagues with calendars', async () => {
      const result = await service.composeCalendarEvent({
        parameters: baseParameters,
        workspaceId: WORKSPACE_ID,
        userWorkspaceId: UNKNOWN_USER_WORKSPACE_ID,
      });

      expect(!result.success && result.error.message).toBe(
        NO_ACCOUNT_AVAILABLE_MESSAGE,
      );
    });

    it('finds no private account for a caller without a user workspace', async () => {
      const result = await service.composeCalendarEvent({
        parameters: baseParameters,
        workspaceId: WORKSPACE_ID,
        userWorkspaceId: undefined,
      });

      expect(!result.success && result.error.message).toBe(
        NO_ACCOUNT_AVAILABLE_MESSAGE,
      );
    });

    it('still resolves a workspace calendar account for a workflow step', async () => {
      const result = await service.composeCalendarEventForWorkflowStep({
        parameters: baseParameters,
        workspaceId: WORKSPACE_ID,
      });

      expect(!result.success && result.error.message).not.toBe(
        NO_ACCOUNT_AVAILABLE_MESSAGE,
      );
      expect(!result.success && result.error.message).not.toBe(
        NO_ACCESS_MESSAGE,
      );
    });
  });
});
