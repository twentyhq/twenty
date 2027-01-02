import { resolveInput } from 'twenty-shared/utils';

import { type ObjectMetadataInfo } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { convertStepObjectRecordTipTapToMarkdown } from 'src/modules/workflow/workflow-executor/utils/convert-step-object-record-tiptap-to-markdown.util';
import { resolveRichTextMarkdownVariables } from 'src/modules/workflow/workflow-executor/utils/resolve-rich-text-markdown-variables.util';

export const resolveRecordActionInput = <
  TInput extends { objectRecord: Record<string, unknown> },
>({
  input,
  objectMetadataInfo,
  context,
}: {
  input: TInput;
  objectMetadataInfo: ObjectMetadataInfo;
  context: Record<string, unknown>;
}): TInput =>
  resolveInput(
    {
      ...input,
      objectRecord: resolveRichTextMarkdownVariables(
        convertStepObjectRecordTipTapToMarkdown(
          input.objectRecord,
          objectMetadataInfo,
        ),
        objectMetadataInfo,
        context,
      ),
    },
    context,
  ) as TInput;
