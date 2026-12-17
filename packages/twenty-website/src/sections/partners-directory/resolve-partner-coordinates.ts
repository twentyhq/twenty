import { isDefined } from 'twenty-shared/utils';

import { type ServedGeo } from '@/partners-marketplace/served-geos';

import { REGION_CENTER } from './region-center.data';
import { PARTNER_PLACE_COORDINATES } from './partner-place-coordinates.data';

const stripDiacritics = (value: string): string =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '');

const CITY_KEYS = Object.keys(PARTNER_PLACE_COORDINATES.cities);

type ResolvePartnerCoordinatesArgs = {
  city: string;
  country: string;
  regions?: readonly ServedGeo[];
};

export const resolvePartnerCoordinates = ({
  city,
  country,
  regions = [],
}: ResolvePartnerCoordinatesArgs): readonly [number, number] | null => {
  const normalizedCity = stripDiacritics(city).toLowerCase();
  const cityKey = CITY_KEYS.find((key) => normalizedCity.includes(key));
  const countryKey = stripDiacritics(country)
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');

  const place = isDefined(cityKey)
    ? PARTNER_PLACE_COORDINATES.cities[cityKey]
    : PARTNER_PLACE_COORDINATES.countries[countryKey];
  if (isDefined(place)) {
    return place;
  }
  if (!isDefined(regions[0])) {
    return null;
  }

  return REGION_CENTER[regions[0]] ?? null;
};
