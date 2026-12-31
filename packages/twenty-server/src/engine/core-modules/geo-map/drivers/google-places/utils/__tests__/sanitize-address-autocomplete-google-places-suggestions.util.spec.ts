import { type AddressAutocompleteGooglePlacesSuggestion } from 'src/engine/core-modules/geo-map/drivers/google-places/types/address-autocomplete-google-places-suggestion.type';
import { sanitizeAddressAutocompleteGooglePlacesSuggestions } from 'src/engine/core-modules/geo-map/drivers/google-places/utils/sanitize-address-autocomplete-google-places-suggestions.util';

const GOOGLE_SUGGESTIONS: AddressAutocompleteGooglePlacesSuggestion[] = [
  {
    placePrediction: {
      placeId: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
      text: { text: '48 Pirrama Road, Pyrmont NSW 2009, Australia' },
    },
  },
  {
    placePrediction: {
      placeId: 'ChIJaXQRs6lZwokRY6EFpJnhNNE',
      text: { text: '111 8th Avenue, New York, NY 10011, USA' },
    },
  },
  {
    placePrediction: {
      placeId: 'ChIJLU7jZClu5kcR4PcOOO6p3I0',
      text: { text: 'Eiffel Tower, Avenue Anatole France, Paris, France' },
    },
  },
];

describe('sanitizeAddressAutocompleteGooglePlacesSuggestions', () => {
  it('should return empty array for missing suggestions', () => {
    expect(
      sanitizeAddressAutocompleteGooglePlacesSuggestions(undefined),
    ).toEqual([]);
  });

  it('should return empty array for empty input', () => {
    expect(sanitizeAddressAutocompleteGooglePlacesSuggestions([])).toEqual([]);
  });

  it('should map place predictions to text and placeId', () => {
    expect(
      sanitizeAddressAutocompleteGooglePlacesSuggestions(GOOGLE_SUGGESTIONS),
    ).toEqual([
      {
        text: '48 Pirrama Road, Pyrmont NSW 2009, Australia',
        placeId: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
      },
      {
        text: '111 8th Avenue, New York, NY 10011, USA',
        placeId: 'ChIJaXQRs6lZwokRY6EFpJnhNNE',
      },
      {
        text: 'Eiffel Tower, Avenue Anatole France, Paris, France',
        placeId: 'ChIJLU7jZClu5kcR4PcOOO6p3I0',
      },
    ]);
  });

  it('should skip suggestions without a place prediction', () => {
    expect(
      sanitizeAddressAutocompleteGooglePlacesSuggestions([
        {},
        GOOGLE_SUGGESTIONS[0],
      ]),
    ).toEqual([
      {
        text: '48 Pirrama Road, Pyrmont NSW 2009, Australia',
        placeId: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
      },
    ]);
  });
});
