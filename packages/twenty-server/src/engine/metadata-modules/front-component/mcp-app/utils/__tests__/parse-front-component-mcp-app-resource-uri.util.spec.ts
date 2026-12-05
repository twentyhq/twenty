import { buildFrontComponentMcpAppResourceUri } from 'src/engine/metadata-modules/front-component/mcp-app/utils/build-front-component-mcp-app-resource-uri.util';
import { parseFrontComponentMcpAppResourceUri } from 'src/engine/metadata-modules/front-component/mcp-app/utils/parse-front-component-mcp-app-resource-uri.util';

const FRONT_COMPONENT_ID = '20202020-0000-4000-8000-000000000001';

describe('parseFrontComponentMcpAppResourceUri', () => {
  it('should read back the URI it was built from', () => {
    const uri = buildFrontComponentMcpAppResourceUri({
      frontComponentId: FRONT_COMPONENT_ID,
      documentChecksum: 'abc123',
    });

    expect(uri).toBe(`ui://front-components/${FRONT_COMPONENT_ID}/abc123`);
    expect(parseFrontComponentMcpAppResourceUri(uri)).toEqual({
      frontComponentId: FRONT_COMPONENT_ID,
      documentChecksum: 'abc123',
    });
  });

  it.each([
    ['another scheme', `https://front-components/${FRONT_COMPONENT_ID}/abc123`],
    ['no checksum', `ui://front-components/${FRONT_COMPONENT_ID}`],
    ['an empty checksum', `ui://front-components/${FRONT_COMPONENT_ID}/`],
    ['an invalid id', 'ui://front-components/not-a-uuid/abc123'],
    ['extra segments', `ui://front-components/${FRONT_COMPONENT_ID}/abc123/x`],
  ])('should reject a URI with %s', (_, uri) => {
    expect(parseFrontComponentMcpAppResourceUri(uri)).toBeNull();
  });
});
