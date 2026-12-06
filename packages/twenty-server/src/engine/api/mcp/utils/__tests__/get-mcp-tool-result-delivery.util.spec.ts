import { type McpAppToolMeta } from 'src/engine/api/mcp/types/mcp-app-tool-meta.type';
import { type McpToolResultDelivery } from 'src/engine/api/mcp/types/mcp-tool-result-delivery.type';
import { getMcpToolResultDelivery } from 'src/engine/api/mcp/utils/get-mcp-tool-result-delivery.util';

const CASES: [string, McpAppToolMeta | undefined, McpToolResultDelivery][] = [
  ['a tool without a view', undefined, 'model'],
  ['a tool with a view', { ui: { resourceUri: 'ui://x' } }, 'modelAndView'],
  [
    'a tool both the model and the view call',
    { ui: { visibility: ['model', 'app'] } },
    'modelAndView',
  ],
  ['a tool only the view calls', { ui: { visibility: ['app'] } }, 'view'],
];

describe('getMcpToolResultDelivery', () => {
  it.each(CASES)('should route the result of %s', (_, toolMeta, expected) => {
    expect(getMcpToolResultDelivery(toolMeta)).toBe(expected);
  });
});
