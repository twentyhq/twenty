import { type ToolResultOutput } from '@ai-sdk/provider-utils';
import { type ContentBlock } from '@modelcontextprotocol/server';
import { isString } from '@sniptt/guards';

type ModelOutputContentParts = Extract<
  ToolResultOutput,
  { type: 'content' }
>['value'];

export const buildMcpContentFromModelOutput = (
  parts: ModelOutputContentParts,
): ContentBlock[] =>
  parts.flatMap((part): ContentBlock[] => {
    switch (part.type) {
      case 'text':
        return [{ type: 'text', text: part.text }];
      case 'file':
        return part.data.type === 'data' &&
          isString(part.data.data) &&
          part.mediaType.startsWith('image/')
          ? [{ type: 'image', data: part.data.data, mimeType: part.mediaType }]
          : [];
      default:
        return [];
    }
  });
