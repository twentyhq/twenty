import { Injectable } from '@nestjs/common';

import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { FindRecordsService } from 'src/engine/core-modules/record-crud/services/find-records.service';
import { ReadFileInputZodSchema } from 'src/engine/core-modules/tool/tools/read-file-tool/read-file-tool.schema';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type ToolInput } from 'src/engine/core-modules/tool/types/tool-input.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';

const FAILURE_MESSAGE = 'Could not read this file';

const SignedFilesZodSchema = z.array(
  z.object({ fileId: z.string(), label: z.string(), url: z.string() }),
);

const failure = (error: string): ToolOutput => ({
  success: false,
  message: FAILURE_MESSAGE,
  error,
});

@Injectable()
export class ReadFileTool implements Tool {
  description =
    'Read a PDF or an image of a record, from a FILES field such as the "file" field of an attachment. The content of the file is added to the conversation right after this call. For other file types, pass the url of the file to code_interpreter instead.';
  inputSchema = ReadFileInputZodSchema;

  constructor(
    private readonly fileService: FileService,
    private readonly findRecordsService: FindRecordsService,
  ) {}

  async execute(
    parameters: ToolInput,
    context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    const parseResult = ReadFileInputZodSchema.safeParse(parameters);

    if (!parseResult.success) {
      return failure(parseResult.error.message);
    }

    if (!isDefined(context.authContext)) {
      return failure('Reading a file needs an authenticated request.');
    }

    const { objectName, recordId, fieldName, fileId } = parseResult.data;

    const findResult = await this.findRecordsService.execute({
      objectName,
      filter: { id: { eq: recordId } },
      select: [fieldName],
      limit: 1,
      authContext: context.authContext,
      shouldBuildEffectiveSelectFields: true,
    });

    if (!findResult.success) {
      return failure(findResult.error ?? findResult.message);
    }

    const record = findResult.result?.records[0];

    const filesOfField = SignedFilesZodSchema.safeParse(
      isPlainObject(record) ? record[fieldName] : undefined,
    );

    if (!filesOfField.success) {
      return failure(
        `No record found, or its field "${fieldName}" is not a FILES field.`,
      );
    }

    const fileOfField = filesOfField.data.find(
      (file) => !isDefined(fileId) || file.fileId === fileId,
    );

    if (
      !isDefined(fileOfField) ||
      (!isDefined(fileId) && filesOfField.data.length > 1)
    ) {
      return failure(
        `Pass the fileId of one of the files in this field: ${filesOfField.data
          .map((file) => `${file.fileId} (${file.label})`)
          .join(', ')}.`,
      );
    }

    const file = await this.fileService.getFileBySignedUrl({
      fileUrl: fileOfField.url,
      workspaceId: context.workspaceId,
    });

    if (!isDefined(file) || file.id !== fileOfField.fileId) {
      return failure(
        `No file found for this field. Check that "${fieldName}" is a FILES field.`,
      );
    }

    return {
      success: true,
      message: `The content of ${fileOfField.label} follows this tool result`,
      modelInputFile: {
        url: fileOfField.url,
        filename: fileOfField.label,
        mediaType: file.mimeType,
      },
    };
  }
}
