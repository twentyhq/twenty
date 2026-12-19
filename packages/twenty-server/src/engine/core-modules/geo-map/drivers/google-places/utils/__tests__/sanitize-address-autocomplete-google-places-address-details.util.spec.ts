import { type AddressAutocompleteGooglePlacesAddressComponent } from 'src/engine/core-modules/geo-map/drivers/google-places/types/address-autocomplete-google-places-address-component.type';
import { sanitizeAddressAutocompleteGooglePlacesAddressDetails } from 'src/engine/core-modules/geo-map/drivers/google-places/utils/sanitize-address-autocomplete-google-places-address-details.util';

// Google Places API (New) address components for "48 Pirrama Road, Pyrmont NSW 2009, Australia"
const GOOGLE_OFFICE_SYDNEY: AddressAutocompleteGooglePlacesAddressComponent[] =
  [
    { longText: '48', shortText: '48', types: ['street_number'] },
    {
      longText: 'Pirrama Road',
      shortText: 'Pirrama Rd',
      types: ['route'],
    },
    {
      longText: 'Pyrmont',
      shortText: 'Pyrmont',
      types: ['locality', 'political'],
    },
    {
      longText: 'City of Sydney',
      shortText: 'City of Sydney',
      types: ['administrative_area_level_2', 'political'],
    },
    {
      longText: 'New South Wales',
      shortText: 'NSW',
      types: ['administrative_area_level_1', 'political'],
    },
    {
      longText: 'Australia',
      shortText: 'AU',
      types: ['country', 'political'],
    },
    { longText: '2009', shortText: '2009', types: ['postal_code'] },
  ];

// Google Places API (New) address components for "111 8th Avenue, New York, NY 10011, USA"
const NYC_ADDRESS: AddressAutocompleteGooglePlacesAddressComponent[] = [
  { longText: '111', shortText: '111', types: ['street_number'] },
  {
    longText: '8th Avenue',
    shortText: '8th Ave',
    types: ['route'],
  },
  {
    longText: 'New York',
    shortText: 'New York',
    types: ['locality', 'political'],
  },
  {
    longText: 'New York County',
    shortText: 'New York County',
    types: ['administrative_area_level_2', 'political'],
  },
  {
    longText: 'New York',
    shortText: 'NY',
    types: ['administrative_area_level_1', 'political'],
  },
  {
    longText: 'United States',
    shortText: 'US',
    types: ['country', 'political'],
  },
  { longText: '10011', shortText: '10011', types: ['postal_code'] },
  {
    longText: '1305',
    shortText: '1305',
    types: ['postal_code_suffix'],
  },
];

// UK address using postal_town (London addresses often lack locality)
const UK_ADDRESS: AddressAutocompleteGooglePlacesAddressComponent[] = [
  { longText: '221B', shortText: '221B', types: ['street_number'] },
  {
    longText: 'Baker Street',
    shortText: 'Baker St',
    types: ['route'],
  },
  {
    longText: 'London',
    shortText: 'London',
    types: ['postal_town'],
  },
  {
    longText: 'Greater London',
    shortText: 'Greater London',
    types: ['administrative_area_level_2', 'political'],
  },
  {
    longText: 'England',
    shortText: 'England',
    types: ['administrative_area_level_1', 'political'],
  },
  {
    longText: 'United Kingdom',
    shortText: 'GB',
    types: ['country', 'political'],
  },
  { longText: 'NW1 6XE', shortText: 'NW1 6XE', types: ['postal_code'] },
];

// Landmark without street_number or route
const LANDMARK: AddressAutocompleteGooglePlacesAddressComponent[] = [
  {
    longText: 'Paris',
    shortText: 'Paris',
    types: ['locality', 'political'],
  },
  {
    longText: 'Paris',
    shortText: 'Paris',
    types: ['administrative_area_level_2', 'political'],
  },
  {
    longText: 'Île-de-France',
    shortText: 'IDF',
    types: ['administrative_area_level_1', 'political'],
  },
  {
    longText: 'France',
    shortText: 'FR',
    types: ['country', 'political'],
  },
  { longText: '75007', shortText: '75007', types: ['postal_code'] },
];

describe('sanitizeAddressAutocompleteGooglePlacesAddressDetails', () => {
  it('should return empty object when address components are missing', () => {
    expect(
      sanitizeAddressAutocompleteGooglePlacesAddressDetails({
        addressComponents: undefined,
      }),
    ).toEqual({});
  });

  it('should return empty object for empty array', () => {
    expect(
      sanitizeAddressAutocompleteGooglePlacesAddressDetails({
        addressComponents: [],
      }),
    ).toEqual({});
  });

  it('should parse a full US address (Google Sydney office)', () => {
    const result = sanitizeAddressAutocompleteGooglePlacesAddressDetails({
      addressComponents: GOOGLE_OFFICE_SYDNEY,
      location: { latitude: -33.866489, longitude: 151.1958561 },
    });

    expect(result).toEqual({
      street: '48 Pirrama Road',
      city: 'Pyrmont',
      state: 'New South Wales',
      country: 'AU',
      postcode: '2009',
      location: { lat: -33.866489, lng: 151.1958561 },
    });
  });

  it('should parse US address with postal_code_suffix', () => {
    const result = sanitizeAddressAutocompleteGooglePlacesAddressDetails({
      addressComponents: NYC_ADDRESS,
    });

    expect(result).toEqual({
      street: '111 8th Avenue',
      city: 'New York',
      state: 'New York',
      country: 'US',
      postcode: '10011-1305',
      location: undefined,
    });
  });

  it('should use postal_town as city fallback (UK address)', () => {
    const result = sanitizeAddressAutocompleteGooglePlacesAddressDetails({
      addressComponents: UK_ADDRESS,
    });

    expect(result).toEqual({
      street: '221B Baker Street',
      city: 'London',
      state: 'England',
      country: 'GB',
      postcode: 'NW1 6XE',
      location: undefined,
    });
  });

  it('should not set street when no street_number or route', () => {
    const result = sanitizeAddressAutocompleteGooglePlacesAddressDetails({
      addressComponents: LANDMARK,
    });

    expect(result.street).toBeUndefined();
    expect(result.city).toBe('Paris');
    expect(result.country).toBe('FR');
  });

  it('should set street with only route (no street_number)', () => {
    const result = sanitizeAddressAutocompleteGooglePlacesAddressDetails({
      addressComponents: [
        {
          longText: 'Broadway',
          shortText: 'Broadway',
          types: ['route'],
        },
      ],
    });

    expect(result.street).toBe('Broadway');
  });

  it('should use administrative_area_level_2 as state fallback', () => {
    const result = sanitizeAddressAutocompleteGooglePlacesAddressDetails({
      addressComponents: [
        {
          longText: 'Some County',
          shortText: 'Some County',
          types: ['administrative_area_level_2', 'political'],
        },
      ],
    });

    expect(result.state).toBe('Some County');
  });

  it('should prefer administrative_area_level_1 over level_2 for state', () => {
    const result = sanitizeAddressAutocompleteGooglePlacesAddressDetails({
      addressComponents: [
        {
          longText: 'Some County',
          shortText: 'Some County',
          types: ['administrative_area_level_2', 'political'],
        },
        {
          longText: 'California',
          shortText: 'CA',
          types: ['administrative_area_level_1', 'political'],
        },
      ],
    });

    expect(result.state).toBe('California');
  });

  it('should prefer locality over postal_town for city', () => {
    const result = sanitizeAddressAutocompleteGooglePlacesAddressDetails({
      addressComponents: [
        {
          longText: 'Westminster',
          shortText: 'Westminster',
          types: ['locality', 'political'],
        },
        {
          longText: 'London',
          shortText: 'London',
          types: ['postal_town'],
        },
      ],
    });

    expect(result.city).toBe('Westminster');
  });

  it('should use administrative_area_level_3 as city fallback', () => {
    const result = sanitizeAddressAutocompleteGooglePlacesAddressDetails({
      addressComponents: [
        {
          longText: 'Small Town',
          shortText: 'Small Town',
          types: ['administrative_area_level_3', 'political'],
        },
      ],
    });

    expect(result.city).toBe('Small Town');
  });

  it('should use shortText for country', () => {
    const result = sanitizeAddressAutocompleteGooglePlacesAddressDetails({
      addressComponents: [
        {
          longText: 'United States',
          shortText: 'US',
          types: ['country', 'political'],
        },
      ],
    });

    expect(result.country).toBe('US');
  });
});
