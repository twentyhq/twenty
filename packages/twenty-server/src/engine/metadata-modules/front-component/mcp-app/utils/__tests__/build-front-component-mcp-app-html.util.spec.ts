import { buildFrontComponentMcpAppHtml } from 'src/engine/metadata-modules/front-component/mcp-app/utils/build-front-component-mcp-app-html.util';

const BOOT_CONFIG = {
  frontComponentId: '20202020-0000-4000-8000-000000000001',
  apiUrl: 'https://api.twenty.com',
  functionsBaseUrl: null,
  workspaceUrl: 'https://acme.twenty.com/',
};

const getRawTextElements = ({
  html,
  tagName,
}: {
  html: string;
  tagName: 'script' | 'style';
}) =>
  [
    ...html.matchAll(
      new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)</${tagName}>`, 'g'),
    ),
  ].map(([, content]) => content);

describe('buildFrontComponentMcpAppHtml', () => {
  it('should keep raw text from closing its element', () => {
    const html = buildFrontComponentMcpAppHtml({
      title: 'Pipeline',
      bootConfig: {
        ...BOOT_CONFIG,
        workspaceUrl: 'https://acme.com/</script>',
      },
      stylesheet: '.a::after{content:"</style><b>"}',
      script: 'console.log("</script><script>alert(1)</SCRIPT>")',
    });

    const [stylesheet] = getRawTextElements({ html, tagName: 'style' });
    const [bootConfigJson, script] = getRawTextElements({
      html,
      tagName: 'script',
    });

    expect(stylesheet).toBe('.a::after{content:"<\\/style><b>"}');
    expect(JSON.parse(bootConfigJson)).toEqual({
      ...BOOT_CONFIG,
      workspaceUrl: 'https://acme.com/</script>',
    });
    expect(script).toBe(
      'console.log("<\\/script><script>alert(1)<\\/SCRIPT>")',
    );
  });

  it('should escape the title', () => {
    const html = buildFrontComponentMcpAppHtml({
      title: '<b>Deals</b> & co',
      bootConfig: BOOT_CONFIG,
      stylesheet: '',
      script: '',
    });

    expect(html).toContain('<title>&lt;b&gt;Deals&lt;/b&gt; &amp; co</title>');
  });
});
