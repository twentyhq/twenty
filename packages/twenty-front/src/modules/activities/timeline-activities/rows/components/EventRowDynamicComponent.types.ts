import { type TimelineActivity } from '@/activities/timeline-activities/types/TimelineActivity';
import {
  type TimelineActivityRenderer,
  type TimelineActivityRowActionProps,
} from '@/activities/timeline-activities/rows/components/TimelineActivityRenderer';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type ComponentType } from 'react';
import { type TimelineActivityAction } from 'twenty-shared/timeline';

export type EventRowNativeComponentProps = {
  labelIdentifierValue: string;
  event: TimelineActivity;
  eventAction: TimelineActivityAction | null;
  eventTypeLabel?: string;
  hasRenderer?: boolean;
  RowAction?: ComponentType<TimelineActivityRowActionProps>;
  mainObjectMetadataItem: EnrichedObjectMetadataItem;
  linkedObjectMetadataItem: EnrichedObjectMetadataItem | null;
  authorFullName: string;
  happensAt?: string;
};

export type EventRowDynamicComponentProps = Omit<
  EventRowNativeComponentProps,
  'hasRenderer' | 'RowAction'
> & {
  renderer: TimelineActivityRenderer | null;
};
