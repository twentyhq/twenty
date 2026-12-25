import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type AddressAutocompleteGooglePlacesAddressComponent } from 'src/engine/core-modules/geo-map/drivers/google-places/types/address-autocomplete-google-places-address-component.type';
import { type AddressAutocompleteGooglePlacesLocation } from 'src/engine/core-modules/geo-map/drivers/google-places/types/address-autocomplete-google-places-location.type';
import { type GeoMapAddressFields } from 'src/engine/core-modules/geo-map/types/geo-map-address-fields.type';

const hasType = (
  addressComponent: AddressAutocompleteGooglePlacesAddressComponent,
  type: string,
): boolean => addressComponent.types.includes(type);

export const sanitizeAddressAutocompleteGooglePlacesAddressDetails = ({
  addressComponents,
  location,
}: {
  addressComponents?: AddressAutocompleteGooglePlacesAddressComponent[];
  location?: AddressAutocompleteGooglePlacesLocation;
}): GeoMapAddressFields => {
  if (!isNonEmptyArray(addressComponents)) {
    return {};
  }

  const address: GeoMapAddressFields = {};

  for (const addressComponent of addressComponents) {
    if (hasType(addressComponent, 'street_number')) {
      address.street = addressComponent.longText + ' ' + (address.street ?? '');
      continue;
    }

    if (hasType(addressComponent, 'route')) {
      address.street = (address.street ?? '') + addressComponent.longText;
      continue;
    }

    if (hasType(addressComponent, 'postal_code')) {
      address.postcode = addressComponent.longText + (address.postcode ?? '');
      continue;
    }

    if (hasType(addressComponent, 'postal_code_suffix')) {
      address.postcode =
        (address.postcode ?? '') + '-' + addressComponent.longText;
      continue;
    }

    if (hasType(addressComponent, 'locality')) {
      address.city = addressComponent.longText;
      continue;
    }

    if (
      hasType(addressComponent, 'postal_town') ||
      hasType(addressComponent, 'administrative_area_level_3')
    ) {
      if (!address.city) {
        address.city = addressComponent.longText;
      }
      continue;
    }

    if (hasType(addressComponent, 'administrative_area_level_1')) {
      address.state = addressComponent.longText;
      continue;
    }

    if (hasType(addressComponent, 'administrative_area_level_2')) {
      if (!address.state) {
        address.state = addressComponent.longText;
      }
      continue;
    }

    if (hasType(addressComponent, 'country')) {
      address.country = addressComponent.shortText;
    }
  }

  address.location = isDefined(location)
    ? { lat: location.latitude, lng: location.longitude }
    : undefined;

  return address;
};
