import { normalizeHttpRequestHeaderValues } from 'src/engine/core-modules/tool/tools/http-tool/utils/normalize-http-request-header-values.util';

describe('normalizeHttpRequestHeaderValues', () => {
  it('should turn number and boolean header values into strings', () => {
    expect(
      normalizeHttpRequestHeaderValues({
        'X-Count': 3,
        'X-Flag': true,
        'X-Name': 'acme',
      }),
    ).toEqual({ 'X-Count': '3', 'X-Flag': 'true', 'X-Name': 'acme' });
  });

  it('should drop null and undefined header values', () => {
    expect(
      normalizeHttpRequestHeaderValues({
        'X-Null': null,
        'X-Undefined': undefined,
        'X-Name': 'acme',
      }),
    ).toEqual({ 'X-Name': 'acme' });
  });

  it('should leave other values for the schema to reject', () => {
    expect(
      normalizeHttpRequestHeaderValues({
        'X-Object': { a: 1 },
        'X-Array': ['a', 'b'],
      }),
    ).toEqual({ 'X-Object': { a: 1 }, 'X-Array': ['a', 'b'] });
  });

  it('should return a value that is not an object unchanged', () => {
    expect(normalizeHttpRequestHeaderValues(undefined)).toBeUndefined();
  });
});
