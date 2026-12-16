export type IframeMessagingHostUpdate =
  | { type: 'acknowledged'; sequence: number }
  | { type: 'message'; data: unknown; origin: string };
