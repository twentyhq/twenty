import { type EventOccurrence } from 'twenty-shared/application';

export type DispatchStandardEventTriggersJobData = {
  workspaceId: string;
  emittingApplicationId: string;
  eventUniversalIdentifier: string;
  occurrence: EventOccurrence;
};
