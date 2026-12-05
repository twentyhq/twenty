import { type FrontComponentMcpAppBootConfig } from 'twenty-shared/application';

import { escapeHtml } from 'src/engine/core-modules/emailing-domain/utils/escape-html.util';
import { serializeJsonForHtmlScript } from 'src/engine/core-modules/frontend/utils/serialize-json-for-html-script.util';
import { FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_ELEMENT_ID } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-boot-config-element-id.constant';

// Raw text elements end at the first closing tag, whatever token of their language it sits in
const escapeRawText = ({
  text,
  tagName,
}: {
  text: string;
  tagName: 'script' | 'style';
}): string => text.replace(new RegExp(`</(${tagName})`, 'gi'), '<\\/$1');

export const buildFrontComponentMcpAppHtml = ({
  title,
  bootConfig,
  stylesheet,
  script,
}: {
  title: string;
  bootConfig: FrontComponentMcpAppBootConfig;
  stylesheet: string;
  script: string;
}): string => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <style>${escapeRawText({ text: stylesheet, tagName: 'style' })}</style>
    <script type="application/json" id="${FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_ELEMENT_ID}">${serializeJsonForHtmlScript(bootConfig)}</script>
    <script type="module">${escapeRawText({ text: script, tagName: 'script' })}</script>
  </head>
  <body></body>
</html>
`;
