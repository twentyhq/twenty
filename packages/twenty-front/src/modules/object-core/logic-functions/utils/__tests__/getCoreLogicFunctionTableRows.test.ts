import { getCoreLogicFunctionTableRows } from '@/object-core/logic-functions/utils/getCoreLogicFunctionTableRows';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const LOGIC_FUNCTION = {
  id: 'function',
  name: 'Sync',
  updatedAt: '2026-12-29T00:00:00.000Z',
  cronTriggerSettings: null,
  databaseEventTriggerSettings: null,
  httpRouteTriggerSettings: null,
  serverRouteTriggerSettings: null,
  toolTriggerSettings: null,
  workflowActionTriggerSettings: null,
};

const [installedApplication] = mockCurrentWorkspace.installedApplications;

const currentWorkspace = {
  workspaceCustomApplication: null,
  installedApplications: [
    {
      ...installedApplication,
      id: 'installed-app',
      universalIdentifier: 'installed-app-uid',
      name: 'Instagram',
    },
  ],
};

describe('getCoreLogicFunctionTableRows', () => {
  it('names the app each function comes from', () => {
    const logicFunction = { ...LOGIC_FUNCTION, applicationId: 'installed-app' };

    expect(
      getCoreLogicFunctionTableRows({
        logicFunctions: [logicFunction],
        currentWorkspace,
      }),
    ).toEqual([{ ...logicFunction, applicationName: 'Instagram' }]);
  });

  it.each([null, 'unknown-app'])(
    'leaves the app name empty for the app %s',
    (applicationId) => {
      expect(
        getCoreLogicFunctionTableRows({
          logicFunctions: [{ ...LOGIC_FUNCTION, applicationId }],
          currentWorkspace,
        }),
      ).toMatchObject([{ applicationName: '' }]);
    },
  );
});
