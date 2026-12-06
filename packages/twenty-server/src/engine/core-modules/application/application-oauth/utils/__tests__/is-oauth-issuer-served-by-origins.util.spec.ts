import { isOAuthIssuerServedByOrigins } from 'src/engine/core-modules/application/application-oauth/utils/is-oauth-issuer-served-by-origins.util';

const ORIGINS = [
  'https://api.twenty.com/',
  'https://acme.twenty.com/',
  'https://crm.acme.com/',
];

describe('isOAuthIssuerServedByOrigins', () => {
  it.each([
    'https://api.twenty.com',
    'https://acme.twenty.com',
    'https://crm.acme.com',
  ])('should accept %s', (issuer) => {
    expect(isOAuthIssuerServedByOrigins({ issuer, origins: ORIGINS })).toBe(
      true,
    );
  });

  it.each([
    'https://attacker.example.com',
    'https://api.twenty.com.attacker.example.com',
    'http://api.twenty.com',
    'https://api.twenty.com:8443',
    'https://other.twenty.com',
    'https://crm.acme.com/',
    'https://crm.acme.com:443',
    'https://CRM.acme.com',
    'https://api.twenty.com/mcp',
    'https://api.twenty.com/?x=1',
    'https://api.twenty.com/#fragment',
    'https://user@api.twenty.com',
    'https://:secret@api.twenty.com',
    'api.twenty.com',
    '',
  ])('should refuse %s', (issuer) => {
    expect(isOAuthIssuerServedByOrigins({ issuer, origins: ORIGINS })).toBe(
      false,
    );
  });
});
