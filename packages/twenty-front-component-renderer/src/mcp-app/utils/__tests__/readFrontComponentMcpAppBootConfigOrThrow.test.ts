import { FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_ELEMENT_ID } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { readFrontComponentMcpAppBootConfigOrThrow } from '@/mcp-app/utils/readFrontComponentMcpAppBootConfigOrThrow';

const BOOT_CONFIG = {
  frontComponentId: 'front-component-id',
  apiUrl: 'https://api.example.com',
  functionsBaseUrl: 'https://functions.example.com',
  workspaceUrl: 'https://acme.example.com',
};

const buildDocument = (bootConfigText?: string): Document => {
  const targetDocument = document.implementation.createHTMLDocument();

  if (isDefined(bootConfigText)) {
    const bootConfigElement = targetDocument.createElement('script');

    bootConfigElement.type = 'application/json';
    bootConfigElement.id = FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_ELEMENT_ID;
    bootConfigElement.textContent = bootConfigText;
    targetDocument.head.append(bootConfigElement);
  }

  return targetDocument;
};

describe('readFrontComponentMcpAppBootConfigOrThrow', () => {
  it('reads the boot config the server put in the document', () => {
    expect(
      readFrontComponentMcpAppBootConfigOrThrow(
        buildDocument(JSON.stringify(BOOT_CONFIG)),
      ),
    ).toEqual(BOOT_CONFIG);
  });

  it('throws when the document has no boot config', () => {
    expect(() =>
      readFrontComponentMcpAppBootConfigOrThrow(buildDocument()),
    ).toThrow('The MCP App document has no boot config');
  });

  it('throws when the boot config misses a field', () => {
    const { apiUrl: _apiUrl, ...bootConfigWithoutApiUrl } = BOOT_CONFIG;

    expect(() =>
      readFrontComponentMcpAppBootConfigOrThrow(
        buildDocument(JSON.stringify(bootConfigWithoutApiUrl)),
      ),
    ).toThrow();
  });
});
