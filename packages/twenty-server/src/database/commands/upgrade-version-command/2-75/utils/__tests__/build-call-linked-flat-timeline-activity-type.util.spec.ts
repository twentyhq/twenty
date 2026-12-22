import { CALL_LINKED_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIER } from 'src/database/commands/upgrade-version-command/2-75/constants/call-linked-timeline-activity-type-universal-identifier.constant';
import { buildCallLinkedFlatTimelineActivityType } from 'src/database/commands/upgrade-version-command/2-75/utils/build-call-linked-flat-timeline-activity-type.util';
import { buildStandardFlatTimelineActivityTypeMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/timeline-activity-type/build-standard-flat-timeline-activity-type-maps.util';

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';
const APPLICATION_ID = '20202020-0000-4000-8000-000000000002';
const NOW = '2026-12-21T00:00:00.000Z';

describe('buildCallLinkedFlatTimelineActivityType', () => {
  it('should match the type a new workspace gets, before its renderer is set', () => {
    const standardCallLinkedType = buildStandardFlatTimelineActivityTypeMaps({
      now: NOW,
      workspaceId: WORKSPACE_ID,
      twentyStandardApplicationId: APPLICATION_ID,
      hiddenTimelineActivityTypeColumnPropertyNames: new Set(),
    }).byUniversalIdentifier[
      CALL_LINKED_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIER
    ];

    expect(
      buildCallLinkedFlatTimelineActivityType({
        workspaceId: WORKSPACE_ID,
        applicationId: APPLICATION_ID,
        now: NOW,
      }),
    ).toEqual({
      ...standardCallLinkedType,
      id: expect.any(String),
      frontComponentUniversalIdentifier: null,
    });
  });
});
