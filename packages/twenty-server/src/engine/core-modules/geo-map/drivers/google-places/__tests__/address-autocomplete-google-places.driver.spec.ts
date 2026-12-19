import { AxiosError, AxiosHeaders, type AxiosInstance } from 'axios';

import { AddressAutocompleteGooglePlacesDriver } from 'src/engine/core-modules/geo-map/drivers/google-places/address-autocomplete-google-places.driver';
import { type AddressAutocompleteDriver } from 'src/engine/core-modules/geo-map/drivers/types/address-autocomplete-driver.type';

const buildAxiosError = (status: number): AxiosError =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { error: { message: 'Places API (New) has not been used' } },
  });

describe('AddressAutocompleteGooglePlacesDriver', () => {
  let httpClient: { get: jest.Mock; post: jest.Mock };
  let legacyDriver: {
    getSuggestions: jest.Mock;
    getAddressDetails: jest.Mock;
  };
  let driver: AddressAutocompleteGooglePlacesDriver;

  beforeEach(() => {
    httpClient = { get: jest.fn(), post: jest.fn() };
    legacyDriver = {
      getSuggestions: jest
        .fn()
        .mockResolvedValue([{ text: 'Legacy result', placeId: 'legacy-id' }]),
      getAddressDetails: jest.fn().mockResolvedValue({ city: 'Paris' }),
    };
    driver = new AddressAutocompleteGooglePlacesDriver(
      'api-key',
      httpClient as unknown as AxiosInstance,
      legacyDriver as AddressAutocompleteDriver,
    );
  });

  it('should return suggestions from Places API (New)', async () => {
    httpClient.post.mockResolvedValue({
      data: {
        suggestions: [
          { placePrediction: { placeId: 'new-id', text: { text: 'New' } } },
        ],
      },
    });

    const result = await driver.getSuggestions({ query: 'Par' });

    expect(result).toEqual([{ text: 'New', placeId: 'new-id' }]);
    expect(legacyDriver.getSuggestions).not.toHaveBeenCalled();
  });

  it('should fall back to the legacy API when Places API (New) returns 403', async () => {
    httpClient.post.mockRejectedValue(buildAxiosError(403));

    const result = await driver.getSuggestions({ query: 'Par' });

    expect(result).toEqual([{ text: 'Legacy result', placeId: 'legacy-id' }]);
    expect(legacyDriver.getSuggestions).toHaveBeenCalledWith(
      expect.objectContaining({ query: 'Par' }),
    );
  });

  it('should keep using the legacy API after a 403 without calling Places API (New) again', async () => {
    httpClient.get.mockRejectedValue(buildAxiosError(403));

    await driver.getAddressDetails({ placeId: 'place-id' });
    const result = await driver.getAddressDetails({ placeId: 'place-id' });
    await driver.getSuggestions({ query: 'Par' });

    expect(result).toEqual({ city: 'Paris' });
    expect(httpClient.get).toHaveBeenCalledTimes(1);
    expect(httpClient.post).not.toHaveBeenCalled();
    expect(legacyDriver.getAddressDetails).toHaveBeenCalledTimes(2);
    expect(legacyDriver.getSuggestions).toHaveBeenCalledTimes(1);
  });

  it('should return empty results without falling back on other errors', async () => {
    httpClient.post.mockRejectedValue(buildAxiosError(500));

    const result = await driver.getSuggestions({ query: 'Par' });

    expect(result).toEqual([]);
    expect(legacyDriver.getSuggestions).not.toHaveBeenCalled();
  });
});
