import { HTTPMethod } from 'twenty-shared/types';

import { validateFlatTriggerRouteIsUnique } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-route-is-unique.util';

const buildRouteTrigger = ({
  universalIdentifier,
  applicationUniversalIdentifier = 'application',
  path = '/orders/:id',
  httpMethods = [HTTPMethod.POST],
}: {
  universalIdentifier: string;
  applicationUniversalIdentifier?: string;
  path?: string;
  httpMethods?: HTTPMethod[];
}) => ({
  universalIdentifier,
  applicationUniversalIdentifier,
  type: 'ROUTE' as const,
  universalSettings: { path, httpMethods, isAuthRequired: true },
});

const buildMaps = (triggers: ReturnType<typeof buildRouteTrigger>[]) => ({
  byUniversalIdentifier: Object.fromEntries(
    triggers.map((trigger) => [trigger.universalIdentifier, trigger]),
  ),
});

const validate = ({
  flatTrigger,
  storedTriggers,
  finalTriggers = [...storedTriggers, flatTrigger],
}: {
  flatTrigger: ReturnType<typeof buildRouteTrigger>;
  storedTriggers: ReturnType<typeof buildRouteTrigger>[];
  finalTriggers?: ReturnType<typeof buildRouteTrigger>[];
}) =>
  validateFlatTriggerRouteIsUnique({
    flatTrigger,
    flatTriggerMaps: buildMaps(storedTriggers),
    finalFlatTriggerMaps: buildMaps(finalTriggers),
  });

describe('validateFlatTriggerRouteIsUnique', () => {
  const first = buildRouteTrigger({ universalIdentifier: 'first' });

  it('should reject a new route another trigger answers, whatever its parameters are named', () => {
    expect(
      validate({
        flatTrigger: buildRouteTrigger({
          universalIdentifier: 'second',
          path: '/orders/:orderId',
          httpMethods: [HTTPMethod.GET, HTTPMethod.POST],
        }),
        storedTriggers: [first],
      }),
    ).toHaveLength(1);
  });

  it('should accept the same path on another method', () => {
    expect(
      validate({
        flatTrigger: buildRouteTrigger({
          universalIdentifier: 'second',
          httpMethods: [HTTPMethod.GET],
        }),
        storedTriggers: [first],
      }),
    ).toEqual([]);
  });

  it('should accept the same route in another application', () => {
    expect(
      validate({
        flatTrigger: buildRouteTrigger({
          universalIdentifier: 'second',
          applicationUniversalIdentifier: 'other-application',
        }),
        storedTriggers: [first],
      }),
    ).toEqual([]);
  });

  it('should leave an existing duplicate alone while its route is unchanged', () => {
    const duplicate = buildRouteTrigger({ universalIdentifier: 'second' });

    expect(
      validate({
        flatTrigger: duplicate,
        storedTriggers: [first, duplicate],
      }),
    ).toEqual([]);
  });

  it('should let two triggers swap their routes in one change', () => {
    const second = buildRouteTrigger({
      universalIdentifier: 'second',
      path: '/invoices',
    });
    const movedFirst = {
      ...first,
      universalSettings: second.universalSettings,
    };
    const movedSecond = {
      ...second,
      universalSettings: first.universalSettings,
    };

    expect(
      validate({
        flatTrigger: movedFirst,
        storedTriggers: [first, second],
        finalTriggers: [movedFirst, movedSecond],
      }),
    ).toEqual([]);
  });
});
