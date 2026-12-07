import { type ServedGeo } from '@/partners-marketplace/served-geos';

export const REGION_CARD_VIEW: Record<
  ServedGeo,
  { center: readonly [number, number]; zoom: number }
> = {
  EUROPE: { center: [6, 49], zoom: 2.3 },
  US: { center: [-98, 34], zoom: 1.7 },
  LATAM: { center: [-73, -1], zoom: 1.1 },
  MENA: { center: [23, 34], zoom: 2.5 },
  APAC: { center: [112, 0], zoom: 1 },
  AFRICA: { center: [20, -1], zoom: 1.1 },
};
