import {
  type FilePart,
  type ModelMessage,
  type TextPart,
  type ToolModelMessage,
} from 'ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type ModelInputFile } from 'src/engine/core-modules/tool/types/model-input-file.type';
import { getModelInputFile } from 'src/engine/core-modules/tool/utils/get-model-input-file.util';

const extractModelInputFiles = (message: ToolModelMessage): ModelInputFile[] =>
  message.content.flatMap((part) => {
    if (part.type !== 'tool-result' || part.output.type !== 'json') {
      return [];
    }

    const modelInputFile = getModelInputFile(part.output.value);

    return isDefined(modelInputFile) ? [modelInputFile] : [];
  });

export const insertModelInputFileMessages = (
  messages: ModelMessage[],
): ModelMessage[] =>
  messages.flatMap((message): ModelMessage[] => {
    if (message.role !== 'tool') {
      return [message];
    }

    const modelInputFiles = extractModelInputFiles(message);

    if (!isNonEmptyArray(modelInputFiles)) {
      return [message];
    }

    return [
      message,
      {
        role: 'user',
        content: modelInputFiles.flatMap(
          ({ url, filename, mediaType }): (TextPart | FilePart)[] => [
            { type: 'text', text: `Content of ${filename}:` },
            { type: 'file', data: url, filename, mediaType },
          ],
        ),
      },
    ];
  });
