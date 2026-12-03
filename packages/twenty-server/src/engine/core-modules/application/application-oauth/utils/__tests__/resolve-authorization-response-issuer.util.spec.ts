import { resolveAuthorizationResponseIssuer } from 'src/engine/core-modules/application/application-oauth/utils/resolve-authorization-response-issuer.util';

describe('resolveAuthorizationResponseIssuer', () => {
  it('should keep an issuer the client carried to /authorize', () => {
    expect(
      resolveAuthorizationResponseIssuer({
        issuer: 'https://api.twenty.com',
        resource: 'https://acme.twenty.com/mcp',
        requestBaseUrl: 'https://crm.acme.com',
      }),
    ).toBe('https://api.twenty.com');
  });

  it('should name the resource origin when a domain redirect moved /authorize to another host', () => {
    expect(
      resolveAuthorizationResponseIssuer({
        resource: 'https://acme.twenty.com/mcp',
        requestBaseUrl: 'https://crm.acme.com',
      }),
    ).toBe('https://acme.twenty.com');
  });

  it('should keep the request origin when the resource is on it', () => {
    expect(
      resolveAuthorizationResponseIssuer({
        resource: 'https://crm.acme.com/mcp',
        requestBaseUrl: 'https://crm.acme.com',
      }),
    ).toBe('https://crm.acme.com');
  });

  it('should keep the request origin when no resource is sent', () => {
    expect(
      resolveAuthorizationResponseIssuer({
        requestBaseUrl: 'https://crm.acme.com',
      }),
    ).toBe('https://crm.acme.com');
  });

  it('should keep the request origin when the resource is not a URL', () => {
    expect(
      resolveAuthorizationResponseIssuer({
        resource: 'not a url',
        requestBaseUrl: 'https://crm.acme.com',
      }),
    ).toBe('https://crm.acme.com');
  });
});
