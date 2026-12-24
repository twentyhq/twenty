export type AircallInsightCardLine =
  | { type: 'title'; text: string; link?: string }
  | { type: 'shortText'; label: string; text: string; link?: string };
