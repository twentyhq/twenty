import { lazy, Suspense, type ComponentType } from 'react';
import {
  isStandardTimelineActivityRendererUniversalIdentifier,
  STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS,
  type StandardTimelineActivityRendererUniversalIdentifier,
} from 'twenty-shared/timeline';
import { isDefined } from 'twenty-shared/utils';

import { EventCardCalendarEventSkeleton } from '@/activities/timeline-activities/rows/calendar/components/EventCardCalendarEventSkeleton';
import { EventCardCallSkeleton } from '@/activities/timeline-activities/rows/call/components/EventCardCallSkeleton';
import { EventCardMessageSkeleton } from '@/activities/timeline-activities/rows/message/components/EventCardMessageSkeleton';
import { type StandardTimelineActivityRendererProps } from '@/activities/timeline-activities/rows/components/TimelineActivityRenderer';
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
    <Suspense fallback={<EventCardMessageSkeleton />}>
      <EventCardMessage
        messageId={event.linkedRecordId}
        authorFullName={authorFullName}
      />
    </Suspense>
  ) : null;

type CalendarEventTimelineActivityRendererProps =
  StandardTimelineActivityRendererProps;

const CalendarEventTimelineActivityRenderer = ({
  event,
}: CalendarEventTimelineActivityRendererProps) =>
  isTimelineActivityWithLinkedRecord(event) ? (
    <Suspense fallback={<EventCardCalendarEventSkeleton />}>
      <EventCardCalendarEvent calendarEventId={event.linkedRecordId} />
    </Suspense>
  ) : null;

type CallTimelineActivityRendererProps = StandardTimelineActivityRendererProps;

const CallTimelineActivityRenderer = ({
  event,
}: CallTimelineActivityRendererProps) =>
  isTimelineActivityWithLinkedRecord(event) ? (
    <Suspense fallback={<EventCardCallSkeleton />}>
      <EventCardCall callId={event.linkedRecordId} />
    </Suspense>
  ) : null;

const STANDARD_TIMELINE_ACTIVITY_RENDERERS: Record<
  StandardTimelineActivityRendererUniversalIdentifier,
  ComponentType<StandardTimelineActivityRendererProps>
> = {
  [STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS.message]:
    MessageTimelineActivityRenderer,
  [STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS.calendarEvent]:
    CalendarEventTimelineActivityRenderer,
  [STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS.call]:
    CallTimelineActivityRenderer,
};

export const getStandardTimelineActivityRenderer = (
  universalIdentifier: string | null | undefined,
): ComponentType<StandardTimelineActivityRendererProps> | null => {
  if (
    !isDefined(universalIdentifier) ||
    !isStandardTimelineActivityRendererUniversalIdentifier(universalIdentifier)
  ) {
    return null;
  }

  return STANDARD_TIMELINE_ACTIVITY_RENDERERS[universalIdentifier];
};
