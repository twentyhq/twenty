import { lazy } from 'react';
import {
  isStandardTimelineActivityRendererUniversalIdentifier,
  STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS,
  type StandardTimelineActivityRendererUniversalIdentifier,
} from 'twenty-shared/timeline';
import { isDefined } from 'twenty-shared/utils';

import { EventRowCallAction } from '@/activities/timeline-activities/rows/call/components/EventRowCallAction';
import {
  type StandardTimelineActivityRendererDefinition,
  type StandardTimelineActivityRendererProps,
} from '@/activities/timeline-activities/rows/components/TimelineActivityRenderer';
import { isTimelineActivityWithLinkedRecord } from '@/activities/timeline-activities/types/TimelineActivity';

const EventCardCalendarEvent = lazy(() =>
  import('@/activities/timeline-activities/rows/calendar/components/EventCardCalendarEvent').then(
    (module) => ({ default: module.EventCardCalendarEvent }),
  ),
);

const EventCardCall = lazy(() =>
  import('@/activities/timeline-activities/rows/call/components/EventCardCall').then(
    (module) => ({ default: module.EventCardCall }),
  ),
);

const EventCardMessage = lazy(() =>
  import('@/activities/timeline-activities/rows/message/components/EventCardMessage').then(
    (module) => ({ default: module.EventCardMessage }),
  ),
);

type MessageTimelineActivityRendererProps =
  StandardTimelineActivityRendererProps;

const MessageTimelineActivityRenderer = ({
  event,
  authorFullName,
}: MessageTimelineActivityRendererProps) =>
  isTimelineActivityWithLinkedRecord(event) ? (
    <EventCardMessage
      messageId={event.linkedRecordId}
      authorFullName={authorFullName}
    />
  ) : null;

type CalendarEventTimelineActivityRendererProps =
  StandardTimelineActivityRendererProps;

const CalendarEventTimelineActivityRenderer = ({
  event,
}: CalendarEventTimelineActivityRendererProps) =>
  isTimelineActivityWithLinkedRecord(event) ? (
    <EventCardCalendarEvent calendarEventId={event.linkedRecordId} />
  ) : null;

type CallTimelineActivityRendererProps = StandardTimelineActivityRendererProps;

const CallTimelineActivityRenderer = ({
  event,
}: CallTimelineActivityRendererProps) =>
  isTimelineActivityWithLinkedRecord(event) ? (
    <EventCardCall callId={event.linkedRecordId} />
  ) : null;

const STANDARD_TIMELINE_ACTIVITY_RENDERERS: Record<
  StandardTimelineActivityRendererUniversalIdentifier,
  StandardTimelineActivityRendererDefinition
> = {
  [STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS.message]: {
    Component: MessageTimelineActivityRenderer,
  },
  [STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS.calendarEvent]: {
    Component: CalendarEventTimelineActivityRenderer,
  },
  [STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS.call]: {
    Component: CallTimelineActivityRenderer,
    RowAction: EventRowCallAction,
    linkedRecordFields: { direction: true, status: true },
  },
};

export const getStandardTimelineActivityRenderer = (
  universalIdentifier: string | null | undefined,
): StandardTimelineActivityRendererDefinition | null => {
  if (
    !isDefined(universalIdentifier) ||
    !isStandardTimelineActivityRendererUniversalIdentifier(universalIdentifier)
  ) {
    return null;
  }

  return STANDARD_TIMELINE_ACTIVITY_RENDERERS[universalIdentifier];
};
