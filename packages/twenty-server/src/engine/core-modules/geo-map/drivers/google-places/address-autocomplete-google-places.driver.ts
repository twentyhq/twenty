import { Logger } from '@nestjs/common';

import { type AxiosInstance, isAxiosError } from 'axios';
import { isNonEmptyString } from '@sniptt/guards';

import {
  type AddressAutocompleteDetailsInput,
  type AddressAutocompleteDriver,
  type AddressAutocompleteSuggestionsInput,
} from 'src/engine/core-modules/geo-map/drivers/types/address-autocomplete-driver.type';
import { type AddressAutocompleteGooglePlacesAddressComponent } from 'src/engine/core-modules/geo-map/drivers/google-places/types/address-autocomplete-google-places-address-component.type';
import { type AddressAutocompleteGooglePlacesLocation } from 'src/engine/core-modules/geo-map/drivers/google-places/types/address-autocomplete-google-places-location.type';
import { type AddressAutocompleteGooglePlacesSuggestion } from 'src/engine/core-modules/geo-map/drivers/google-places/types/address-autocomplete-google-places-suggestion.type';
import { sanitizeAddressAutocompleteGooglePlacesAddressDetails } from 'src/engine/core-modules/geo-map/drivers/google-places/utils/sanitize-address-autocomplete-google-places-address-details.util';
import { sanitizeAddressAutocompleteGooglePlacesSuggestions } from 'src/engine/core-modules/geo-map/drivers/google-places/utils/sanitize-address-autocomplete-google-places-suggestions.util';
import { type GeoMapAddressFields } from 'src/engine/core-modules/geo-map/types/geo-map-address-fields.type';
import { type GeoMapAutocompleteSanitizedResult } from 'src/engine/core-modules/geo-map/types/geo-map-autocomplete-sanitized-result.type';

const ADDRESS_AUTOCOMPLETE_GOOGLE_PLACES_API_URL =
  'https://places.googleapis.com/v1';

const PLACES_API_NEW_RETRY_DELAY_MS = 60 * 60 * 1000;

export class AddressAutocompleteGooglePlacesDriver implements AddressAutocompleteDriver {
  private readonly logger = new Logger(
    AddressAutocompleteGooglePlacesDriver.name,
  );

  private placesApiNewUnavailableUntil = 0;

  constructor(
    private readonly apiKey: string,
    private readonly httpClient: AxiosInstance,
    private readonly legacyDriver: AddressAutocompleteDriver,
  ) {}

  async getSuggestions({
    query,
    sessionToken,
    country,
    isCityOnly,
  }: AddressAutocompleteSuggestionsInput): Promise<
    GeoMapAutocompleteSanitizedResult[]
  > {
    if (this.isPlacesApiNewUnavailable()) {
      return this.legacyDriver.getSuggestions({
        query,
        sessionToken,
        country,
        isCityOnly,
      });
    }

    try {
      const result = await this.httpClient.post<{
        suggestions?: AddressAutocompleteGooglePlacesSuggestion[];
      }>(
        `${ADDRESS_AUTOCOMPLETE_GOOGLE_PLACES_API_URL}/places:autocomplete`,
        {
          input: query,
          ...(isNonEmptyString(sessionToken) && { sessionToken }),
          ...(isNonEmptyString(country) && { includedRegionCodes: [country] }),
          ...(isCityOnly && { includedPrimaryTypes: ['(cities)'] }),
        },
        {
          headers: {
            'X-Goog-Api-Key': this.apiKey,
            'X-Goog-FieldMask':
              'suggestions.placePrediction.placeId,suggestions.placePrediction.text.text',
          },
        },
      );

      return sanitizeAddressAutocompleteGooglePlacesSuggestions(
        result.data.suggestions,
      );
    } catch (error) {
      if (this.shouldFallBackToLegacyApi(error)) {
        return this.legacyDriver.getSuggestions({
          query,
          sessionToken,
          country,
          isCityOnly,
        });
      }

      this.logRequestError({ request: 'autocomplete', error });

      return [];
    }
  }

  async getAddressDetails({
    placeId,
    sessionToken,
  }: AddressAutocompleteDetailsInput): Promise<GeoMapAddressFields> {
    if (this.isPlacesApiNewUnavailable()) {
      return this.legacyDriver.getAddressDetails({ placeId, sessionToken });
    }

    try {
      const result = await this.httpClient.get<{
        addressComponents?: AddressAutocompleteGooglePlacesAddressComponent[];
        location?: AddressAutocompleteGooglePlacesLocation;
      }>(
        `${ADDRESS_AUTOCOMPLETE_GOOGLE_PLACES_API_URL}/places/${encodeURIComponent(placeId)}`,
        {
          params: isNonEmptyString(sessionToken) ? { sessionToken } : {},
          headers: {
            'X-Goog-Api-Key': this.apiKey,
            'X-Goog-FieldMask': 'addressComponents,location',
          },
        },
      );

      return sanitizeAddressAutocompleteGooglePlacesAddressDetails(result.data);
    } catch (error) {
      if (this.shouldFallBackToLegacyApi(error)) {
        return this.legacyDriver.getAddressDetails({ placeId, sessionToken });
      }

      this.logRequestError({ request: 'place details', error });

      return {};
    }
  }

  private isPlacesApiNewUnavailable(): boolean {
    return Date.now() < this.placesApiNewUnavailableUntil;
  }

  // Keys that only have the legacy Places API enabled get a 403 from Places API (New)
  private shouldFallBackToLegacyApi(error: unknown): boolean {
    if (!isAxiosError(error) || error.response?.status !== 403) {
      return false;
    }

    this.placesApiNewUnavailableUntil =
      Date.now() + PLACES_API_NEW_RETRY_DELAY_MS;

    this.logger.warn(
      `Places API (New) is not available for this API key, falling back to the legacy Places API. Enable Places API (New) on the key's project, the legacy API is deprecated. Google error: ${getGoogleErrorMessage(error) ?? error.message}`,
    );

    return true;
  }

  private logRequestError({
    request,
    error,
  }: {
    request: string;
    error: unknown;
  }): void {
    this.logger.warn(
      `Google Places ${request} request failed: ${getGoogleErrorMessage(error) ?? String(error)}`,
    );
  }
}

const getGoogleErrorMessage = (error: unknown): string | undefined =>
  isAxiosError(error) ? error.response?.data?.error?.message : undefined;
