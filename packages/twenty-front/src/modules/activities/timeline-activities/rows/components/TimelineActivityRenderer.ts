import { type ComponentType } from 'react';
import { type RecordGqlFields } from 'twenty-shared/types';

import { type TimelineActivity } from '@/activities/timeline-activities/types/TimelineActivity';

export type StandardTimelineActivityRendererProps = {
  event: TimelineActivity;
  authorFullName: string;
};

export type TimelineActivityRowActionProps = {
  linkedRecordId: string;
  linkedRecordName: string | undefined;
};

export type StandardTimelineActivityRendererDefinition = {
  Component: ComponentType<StandardTimelineActivityRendererProps>;
  RowAction?: ComponentType<TimelineActivityRowActionProps>;
  linkedRecordFields?: RecordGqlFields;
};

export type TimelineActivityRenderer =
  | ({
      type: 'standard';
    } & Pick<
      StandardTimelineActivityRendererDefinition,
      'Component' | 'RowAction'
    >)
  | {
      type: 'frontComponent';
      frontComponentId: string;
    };
