import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/timeline';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatTimelineActivityType } from 'src/engine/metadata-modules/flat-timeline-activity-type/types/flat-timeline-activity-type.type';
import { buildStandardFlatTimelineActivityTypeMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/timeline-activity-type/build-standard-flat-timeline-activity-type-maps.util';

const getTimelineActivityTypeOrThrow = (
  flatTimelineActivityTypeMaps: FlatEntityMaps<FlatTimelineActivityType>,
  name: string,
) => {
  const timelineActivityType = Object.values(
    flatTimelineActivityTypeMaps.byUniversalIdentifier,
  ).find((type) => type?.name === name);

  if (!isDefined(timelineActivityType)) {
    throw new Error(`Timeline activity type ${name} not found`);
  }

  return timelineActivityType;
};

const buildMaps = (
  hiddenTimelineActivityTypeColumnPropertyNames: ReadonlySet<string>,
  isWorkspaceCreation = false,
) =>
  buildStandardFlatTimelineActivityTypeMaps({
    now: '2026-08-22T00:00:00.000Z',
    workspaceId: '20202020-0000-4000-8000-000000000001',
    twentyStandardApplicationId: '20202020-0000-4000-8000-000000000002',
    hiddenTimelineActivityTypeColumnPropertyNames,
    isWorkspaceCreation,
  });

describe('buildStandardFlatTimelineActivityTypeMaps', () => {
  it('should omit routing properties before their upgrade command is applied', () => {
    const maps = buildMaps(
      new Set([
        'targetRelationFieldUniversalIdentifier',
        'triggerFieldUniversalIdentifiers',
        'happensAtFieldUniversalIdentifier',
      ]),
    );

    expect(
      getTimelineActivityTypeOrThrow(maps, 'messageLinked')
        .targetRelationFieldUniversalIdentifier,
    ).toBeNull();
    expect(
      getTimelineActivityTypeOrThrow(maps, 'noteUpdated')
        .triggerFieldUniversalIdentifiers,
    ).toBeNull();
    expect(
      getTimelineActivityTypeOrThrow(maps, 'messageLinked')
        .happensAtFieldUniversalIdentifier,
    ).toBeNull();
  });

  it('should include routing properties after their upgrade command is applied', () => {
    const maps = buildMaps(new Set());

    expect(
      getTimelineActivityTypeOrThrow(maps, 'messageLinked')
        .targetRelationFieldUniversalIdentifier,
    ).toBe(
      STANDARD_OBJECTS.message.fields.messageParticipants.universalIdentifier,
    );
    expect(
      getTimelineActivityTypeOrThrow(maps, 'noteUpdated')
        .triggerFieldUniversalIdentifiers,
    ).toEqual([STANDARD_OBJECTS.note.fields.title.universalIdentifier]);
    expect(
      getTimelineActivityTypeOrThrow(maps, 'messageLinked')
        .frontComponentUniversalIdentifier,
    ).toBe(STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS.message);
    expect(
      getTimelineActivityTypeOrThrow(maps, 'attachmentLinked')
        .targetRelationFieldUniversalIdentifier,
    ).toBe(STANDARD_OBJECTS.attachment.fields.targetPerson.universalIdentifier);
    expect(
      getTimelineActivityTypeOrThrow(maps, 'messageLinked')
        .happensAtFieldUniversalIdentifier,
    ).toBe(STANDARD_OBJECTS.message.fields.receivedAt.universalIdentifier);
    expect(
      getTimelineActivityTypeOrThrow(maps, 'calendarEventLinked')
        .happensAtFieldUniversalIdentifier,
    ).toBe(STANDARD_OBJECTS.calendarEvent.fields.startsAt.universalIdentifier);
    expect(
      getTimelineActivityTypeOrThrow(maps, 'attachmentLinked')
        .happensAtFieldUniversalIdentifier,
    ).toBeNull();
  });

  it('should route linked calls through call targets at the call start', () => {
    const callLinked = getTimelineActivityTypeOrThrow(
      buildMaps(new Set(), true),
      'callLinked',
    );

    expect(callLinked).toMatchObject({
      action: 'linked',
      objectUniversalIdentifier: STANDARD_OBJECTS.call.universalIdentifier,
      targetRelationFieldUniversalIdentifier:
        STANDARD_OBJECTS.call.fields.callTargets.universalIdentifier,
      happensAtFieldUniversalIdentifier:
        STANDARD_OBJECTS.call.fields.startedAt.universalIdentifier,
      frontComponentUniversalIdentifier: null,
    });
  });

  it('should leave call timeline type creation to the 2.72 upgrade for existing workspaces', () => {
    const maps = buildMaps(new Set());

    expect(Object.values(maps.byUniversalIdentifier)).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ name: 'callLinked' })]),
    );
  });
});
