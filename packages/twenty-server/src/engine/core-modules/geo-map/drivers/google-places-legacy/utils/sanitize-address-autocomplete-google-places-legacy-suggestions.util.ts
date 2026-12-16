import { isNonEmptyArray } from 'twenty-shared/utils';

import { type GeoMapAutocompleteSanitizedResult } from 'src/engine/core-modules/geo-map/types/geo-map-autocomplete-sanitized-result.type';
import { type AddressAutocompleteGooglePlacesLegacyPrediction } from 'src/engine/core-modules/geo-map/drivers/google-places-legacy/types/address-autocomplete-google-places-legacy-prediction.type';

export const sanitizeAddressAutocompleteGooglePlacesLegacySuggestions = (
  autocompleteResults: AddressAutocompleteGooglePlacesLegacyPrediction[],
): GeoMapAutocompleteSanitizedResult[] => {
  if (!isNonEmptyArray(autocompleteResults)) {
    return [];
  }

  return autocompleteResults.map((result) => ({
    text: result.description,
    placeId: result.place_id,
  }));
};
