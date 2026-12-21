import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

const findCallLinkedTimelineActivityType = (isWorkspaceCreation?: boolean) =>
  Object.values(
    computeTwentyStandardApplicationAllFlatEntityMaps({
      now: '2026-12-21T00:00:00.000Z',
      workspaceId: '20202020-1111-4111-8111-111111111111',
      twentyStandardApplicationId: '20202020-2222-4222-8222-222222222222',
      isWorkspaceCreation,
    }).allFlatEntityMaps.flatTimelineActivityTypeMaps.byUniversalIdentifier,
  ).find((timelineActivityType) => timelineActivityType?.name === 'callLinked');

describe('timeline activity types only workspace creation builds', () => {
  it('should leave the call timeline type out of what upgrade commands build', () => {
    expect(findCallLinkedTimelineActivityType()).toBeUndefined();
  });

  it('should build it for a new workspace', () => {
    expect(findCallLinkedTimelineActivityType(true)).toBeDefined();
  });
});
