import { buildFrontComponentMcpAppHtml } from 'src/engine/metadata-modules/front-component/mcp-app/utils/build-front-component-mcp-app-html.util';

const BOOT_CONFIG = {
  frontComponentId: '20202020-0000-4000-8000-000000000001',
  apiUrl: 'https://api.twenty.com',
  functionsBaseUrl: 'https://acme.twenty.app',
  workspaceUrl: 'https://acme.twenty.com/',
};

const RUNTIME_URL =
  'https://app.twenty.com/assets/front-component-mcp-app-runtime.js';

describe('buildFrontComponentMcpAppHtml', () => {
  it('should load the runtime after the boot config it reads', () => {
    const html = buildFrontComponentMcpAppHtml({
      title: 'Pipeline',
      bootConfig: BOOT_CONFIG,
      runtimeUrl: RUNTIME_URL,
    });

    const bootConfigMatch =
      /<script type="application\/json" id="twenty-front-component-mcp-app-boot-config">([\s\S]*?)<\/script>/.exec(
        html,
      );

    expect(JSON.parse(bootConfigMatch?.[1] ?? '')).toEqual(BOOT_CONFIG);
    expect(html.indexOf(`<script defer src="${RUNTIME_URL}">`)).toBeGreaterThan(
      bootConfigMatch?.index ?? Infinity,
    );
  });

  it('should keep values from closing their element', () => {
    const html = buildFrontComponentMcpAppHtml({
      title: '<b>Deals</b> & co',
      bootConfig: {
        ...BOOT_CONFIG,
        workspaceUrl: 'https://acme.com/</script>',
      },
      runtimeUrl: 'https://app.twenty.com/"><script>alert(1)</script>',
    });

    expect(html).toContain('<title>&lt;b&gt;Deals&lt;/b&gt; &amp; co</title>');
    expect(html).toContain('https://acme.com/\\u003c/script\\u003e');
    expect(html).toContain(
      'src="https://app.twenty.com/&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;"',
    );
  });
});
