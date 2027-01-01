import { HTTPMethod } from 'twenty-shared/types';

import { validateFlatTriggerRouteTarget } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-route-target.util';

const SETTINGS_WITHOUT_PATH = {
  httpMethods: [HTTPMethod.GET],
  isAuthRequired: false,
};
const SETTINGS_WITH_PATH = { ...SETTINGS_WITHOUT_PATH, path: '/orders' };

describe('validateFlatTriggerRouteTarget', () => {
  it('should accept a logic function called at a path', () => {
    expect(
      validateFlatTriggerRouteTarget({
        flatTrigger: {
          logicFunctionUniversalIdentifier: 'logic-function',
          agentUniversalIdentifier: null,
          universalSettings: SETTINGS_WITH_PATH,
        },
      }),
    ).toEqual([]);
  });

  it('should accept a workflow called at its own address', () => {
    expect(
      validateFlatTriggerRouteTarget({
        flatTrigger: {
          logicFunctionUniversalIdentifier: null,
          agentUniversalIdentifier: null,
          universalSettings: SETTINGS_WITHOUT_PATH,
        },
      }),
    ).toEqual([]);
  });

  it('should reject a logic function without a path', () => {
    expect(
      validateFlatTriggerRouteTarget({
        flatTrigger: {
          logicFunctionUniversalIdentifier: 'logic-function',
          agentUniversalIdentifier: null,
          universalSettings: SETTINGS_WITHOUT_PATH,
        },
      }),
    ).toHaveLength(1);
  });

  it('should reject a workflow with a path', () => {
    expect(
      validateFlatTriggerRouteTarget({
        flatTrigger: {
          logicFunctionUniversalIdentifier: null,
          agentUniversalIdentifier: null,
          universalSettings: SETTINGS_WITH_PATH,
        },
      }),
    ).toHaveLength(1);
  });

  it('should reject an agent', () => {
    expect(
      validateFlatTriggerRouteTarget({
        flatTrigger: {
          logicFunctionUniversalIdentifier: null,
          agentUniversalIdentifier: 'agent',
          universalSettings: SETTINGS_WITHOUT_PATH,
        },
      }),
    ).toHaveLength(1);
  });
});
