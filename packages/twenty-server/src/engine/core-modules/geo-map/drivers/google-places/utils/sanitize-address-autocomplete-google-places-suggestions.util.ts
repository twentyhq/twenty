import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type AddressAutocompleteGooglePlacesSuggestion } from 'src/engine/core-modules/geo-map/drivers/google-places/types/address-autocomplete-google-places-suggestion.type';
import { type GeoMapAutocompleteSanitizedResult } from 'src/engine/core-modules/geo-map/types/geo-map-autocomplete-sanitized-result.type';

export const sanitizeAddressAutocompleteGooglePlacesSuggestions = (
  suggestions: AddressAutocompleteGooglePlacesSuggestion[] | undefined,
): GeoMapAutocompleteSanitizedResult[] => {
  if (!isNonEmptyArray(suggestions)) {
    return [];
  }

  return suggestions
    .map(({ placePrediction }) => placePrediction)
    .filter(isDefined)
    .map((placePrediction) => ({
      text: placePrediction.text.text,
      placeId: placePrediction.placeId,
    }));
};
