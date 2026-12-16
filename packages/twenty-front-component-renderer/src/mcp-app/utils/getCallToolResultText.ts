import { type CallToolResult } from '@modelcontextprotocol/client';

export const getCallToolResultText = (result: CallToolResult): string =>
  result.content
    .flatMap((contentBlock) =>
      contentBlock.type === 'text' ? [contentBlock.text] : [],
    )
    .join('\n');
