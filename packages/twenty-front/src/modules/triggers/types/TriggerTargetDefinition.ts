import { type TriggerSchedule } from 'twenty-shared/application';
import { type MessageDescriptor } from '@lingui/core';

export type TriggerTargetDefinition = {
  // A null reason means that the target supports it
  routeUnavailableReason: MessageDescriptor | null;
  wildcardUnavailableReason: MessageDescriptor | null;
  defaultScheduleType: TriggerSchedule['type'];
  hasSampleInput: boolean;
  sectionDescription: MessageDescriptor;
  emptyMessage: MessageDescriptor;
};
