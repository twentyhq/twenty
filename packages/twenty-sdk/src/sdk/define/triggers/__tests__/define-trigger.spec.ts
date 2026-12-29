import { defineTrigger } from '@/sdk/define';

const TARGET = {
  universalIdentifier: 'a29ae15d-dd16-4b99-bb6c-079842da55ab',
  logicFunctionUniversalIdentifier: 'b7d36e10-2a8d-4c1b-9e50-8bfd6c3a1940',
};
const AGENT_TARGET = {
  universalIdentifier: TARGET.universalIdentifier,
  agentUniversalIdentifier: 'c7d36e10-2a8d-4c1b-9e50-8bfd6c3a1940',
};
const OBJECT = 'd7d36e10-2a8d-4c1b-9e50-8bfd6c3a1940';
const CRON = { type: 'CRON' as const, settings: { pattern: '0 9 * * 1' } };

describe('defineTrigger', () => {
  it.each([
    ['a schedule', { ...TARGET, ...CRON }],
    [
      'a record event of an agent with its instructions',
      {
        ...AGENT_TARGET,
        type: 'EVENT' as const,
        settings: {
          on: 'recordEvent' as const,
          objectUniversalIdentifier: OBJECT,
          action: 'created' as const,
        },
        targetSettings: { instructions: 'Score the new company' },
      },
    ],
    [
      'an application event',
      {
        ...TARGET,
        type: 'EVENT' as const,
        settings: {
          on: 'appEvent' as const,
          eventUniversalIdentifier: OBJECT,
          condition: 'isDefined(event.userId)',
        },
      },
    ],
    [
      'a route',
      {
        ...TARGET,
        type: 'ROUTE' as const,
        settings: {
          path: '/orders',
          httpMethods: ['GET' as const, 'POST' as const],
          isAuthRequired: false,
        },
      },
    ],
  ])('should accept %s', (_, trigger) => {
    expect(defineTrigger(trigger)).toMatchObject({
      success: true,
      errors: [],
      config: trigger,
    });
  });

  it('should reject a trigger without a target', () => {
    expect(
      defineTrigger({
        ...TARGET,
        logicFunctionUniversalIdentifier: '',
        ...CRON,
      }).errors,
    ).toEqual([
      'Trigger must set either logicFunctionUniversalIdentifier or agentUniversalIdentifier to a valid UUID',
    ]);
  });

  it('should reject a pattern that never fires and a spread out of range', () => {
    expect(
      defineTrigger({
        ...TARGET,
        type: 'CRON',
        settings: { pattern: 'every day', spreadMs: 1 },
      }).errors,
    ).toEqual([
      "Trigger pattern 'every day' is not a valid cron pattern",
      expect.stringContaining('Trigger spreadMs must be an integer between'),
    ]);
  });

  it('should reject a route without a leading slash or a method', () => {
    expect(
      defineTrigger({
        ...TARGET,
        type: 'ROUTE',
        settings: { path: 'orders', httpMethods: [], isAuthRequired: true },
      }).errors,
    ).toEqual([
      "Trigger path must start with '/'",
      'Trigger httpMethods must list at least one of: GET, POST, PUT, PATCH, DELETE',
    ]);
  });

  it('should reject a route that does not say whether it needs authentication', () => {
    expect(
      defineTrigger({
        ...TARGET,
        type: 'ROUTE',
        settings: JSON.parse('{"path":"/orders","httpMethods":["GET"]}'),
      }).errors,
    ).toEqual(['Trigger isAuthRequired must be true or false']);
  });

  it('should reject a route running an agent', () => {
    expect(
      defineTrigger({
        ...AGENT_TARGET,
        type: 'ROUTE',
        settings: {
          path: '/orders',
          httpMethods: ['GET'],
          isAuthRequired: true,
        },
      }).errors,
    ).toEqual(['A ROUTE trigger can only run a logic function']);
  });

  it('should reject an agent listening to every object', () => {
    expect(
      defineTrigger({
        ...AGENT_TARGET,
        type: 'EVENT',
        settings: { on: 'recordEvent', action: 'created' },
      }).errors,
    ).toEqual([
      'Trigger needs an objectUniversalIdentifier to watch fields or check a condition',
    ]);
  });
});
