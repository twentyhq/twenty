import { findFlatTriggerTargetApplicationUniversalIdentifier } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/find-flat-trigger-target-application-universal-identifier.util';

const maps = {
  flatLogicFunctionMaps: {
    byUniversalIdentifier: {
      'logic-function': {
        applicationUniversalIdentifier: 'logic-function-application',
      },
    },
  },
  flatAgentMaps: {
    byUniversalIdentifier: {
      agent: { applicationUniversalIdentifier: 'agent-application' },
    },
  },
  flatWorkflowMaps: {
    byUniversalIdentifier: {
      workflow: { applicationUniversalIdentifier: 'workflow-application' },
    },
  },
};

const NO_TARGET = {
  logicFunctionUniversalIdentifier: null,
  agentUniversalIdentifier: null,
  workflowUniversalIdentifier: null,
};

describe('findFlatTriggerTargetApplicationUniversalIdentifier', () => {
  it.each([
    [
      'logic function',
      { logicFunctionUniversalIdentifier: 'logic-function' },
      'logic-function-application',
    ],
    ['agent', { agentUniversalIdentifier: 'agent' }, 'agent-application'],
    [
      'workflow',
      { workflowUniversalIdentifier: 'workflow' },
      'workflow-application',
    ],
  ])(
    'should return the application of the %s the trigger starts',
    (_target, targetIdentifier, expectedApplicationUniversalIdentifier) => {
      expect(
        findFlatTriggerTargetApplicationUniversalIdentifier({
          flatTrigger: { ...NO_TARGET, ...targetIdentifier },
          maps,
        }),
      ).toBe(expectedApplicationUniversalIdentifier);
    },
  );

  it('should return undefined for a target that does not exist', () => {
    expect(
      findFlatTriggerTargetApplicationUniversalIdentifier({
        flatTrigger: { ...NO_TARGET, agentUniversalIdentifier: 'deleted' },
        maps,
      }),
    ).toBeUndefined();
  });

  it('should return undefined for a trigger without target', () => {
    expect(
      findFlatTriggerTargetApplicationUniversalIdentifier({
        flatTrigger: NO_TARGET,
        maps,
      }),
    ).toBeUndefined();
  });
});
