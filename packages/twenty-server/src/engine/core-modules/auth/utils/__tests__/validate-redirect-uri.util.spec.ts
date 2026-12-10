import { validateRedirectUri } from 'src/engine/core-modules/auth/utils/validate-redirect-uri.util';

describe('validateRedirectUri', () => {
  it('should accept a valid HTTPS URI', () => {
    const result = validateRedirectUri('https://example.com/callback');

    expect(result.valid).toBe(true);

    if (result.valid) {
      expect(result.parsed.href).toBe('https://example.com/callback');
    }
  });

  it('should accept localhost HTTP', () => {
    const result = validateRedirectUri('http://localhost:3000/callback');

    expect(result.valid).toBe(true);
  });

  it('should accept 127.0.0.1 HTTP', () => {
    const result = validateRedirectUri('http://127.0.0.1:8080/callback');

    expect(result.valid).toBe(true);
  });

  it('should reject non-HTTPS non-localhost URIs', () => {
    const result = validateRedirectUri('http://example.com/callback');

    expect(result.valid).toBe(false);

    if (!result.valid) {
      expect(result.reason).toContain('HTTPS');
    }
  });

  it('should reject URIs with fragments', () => {
    const result = validateRedirectUri('https://example.com/callback#section');

    expect(result.valid).toBe(false);

    if (!result.valid) {
      expect(result.reason).toContain('fragments');
    }
  });

  it('should reject invalid URIs', () => {
    const result = validateRedirectUri('not-a-url');

    expect(result.valid).toBe(false);

    if (!result.valid) {
      expect(result.reason).toContain('Invalid redirect URI');
    }
  });

  it('should accept cursor:// custom scheme for desktop app OAuth', () => {
    const result = validateRedirectUri(
      'cursor://anysphere.cursor-mcp/oauth/callback',
    );

    expect(result.valid).toBe(true);
  });

  it('should accept vscode:// custom scheme', () => {
    const result = validateRedirectUri('vscode://vscode.github/oauth/callback');

    expect(result.valid).toBe(true);
  });

  it('should reject unknown custom schemes', () => {
    const result = validateRedirectUri('evilapp://callback');

    expect(result.valid).toBe(false);

    if (!result.valid) {
      expect(result.reason).toContain('allowed custom scheme');
    }
  });

  it.each([
    'javascript://localhost/%0aalert(1)//',
    'javascript://127.0.0.1/x',
    'data://localhost/x',
  ])('should reject non-HTTP schemes on loopback hosts: %s', (uri) => {
    const result = validateRedirectUri(uri);

    expect(result.valid).toBe(false);
  });

  it('should accept the bare cursor:// custom scheme', () => {
    const result = validateRedirectUri('cursor://cb');

    expect(result.valid).toBe(true);
  });

  it('should accept HTTPS with query parameters', () => {
    const result = validateRedirectUri(
      'https://example.com/callback?state=abc',
    );

    expect(result.valid).toBe(true);
  });

  it('should accept HTTPS with port', () => {
    const result = validateRedirectUri('https://example.com:8443/callback');

    expect(result.valid).toBe(true);
  });
});
