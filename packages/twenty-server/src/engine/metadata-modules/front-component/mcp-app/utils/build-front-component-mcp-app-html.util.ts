import {
  FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_ELEMENT_ID,
  type FrontComponentMcpAppBootConfig,
} from 'twenty-shared/application';

import { escapeHtml } from 'src/engine/core-modules/emailing-domain/utils/escape-html.util';
import { serializeJsonForHtmlScript } from 'src/engine/core-modules/frontend/utils/serialize-json-for-html-script.util';

export const buildFrontComponentMcpAppHtml = ({
  title,
  bootConfig,
  runtimeUrl,
}: {
  title: string;
  bootConfig: FrontComponentMcpAppBootConfig;
  runtimeUrl: string;
}): string => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <script type="application/json" id="${FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_ELEMENT_ID}">${serializeJsonForHtmlScript(bootConfig)}</script>
    <script defer src="${escapeHtml(runtimeUrl)}"></script>
  </head>
  <body></body>
</html>
`;
