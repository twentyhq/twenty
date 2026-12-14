import { inspect } from 'util';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString, isNull, isString } from '@sniptt/guards';
import { FieldMetadataType } from 'twenty-shared/types';
import {
  isPlainObject,
  isSafeUrl,
  parseJson,
  richTextDocumentSchema,
} from 'twenty-shared/utils';
import { z } from 'zod';

import { type FileInput } from 'src/engine/api/common/common-args-processors/data-arg-processor/types/file-item.type';
import { buildExpectedCompositeShapeMessageOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/build-expected-composite-shape-message-or-throw.util';
import { validateFilesFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-files-field-or-throw.util';
import { validateRawJsonFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-raw-json-field-or-throw.util';
import { validateTextFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-text-field-or-throw.util';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';

const isDangerousUrl = (url: unknown): boolean =>
  isString(url) && url.trim().length > 0 && !isSafeUrl(url.trim());

const hasDangerousBlockNoteUrl = (value: unknown): boolean => {
  if (Array.isArray(value)) {
    return value.some(hasDangerousBlockNoteUrl);
  }

  if (!isPlainObject(value)) {
    return false;
  }

  return Object.entries(value).some(([key, entryValue]) => {
    switch (key) {
      case 'url':
      case 'href':
      case 'src':
        return isDangerousUrl(entryValue);
      default:
        return hasDangerousBlockNoteUrl(entryValue);
    }
  });
};

const validateBlocknoteFieldOrThrow = (
  value: unknown,
  fieldName: string,
): string | null => {
  const textValue = validateTextFieldOrThrow(value, fieldName);

  if (!isNonEmptyString(textValue)) {
    return textValue;
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(textValue);
  } catch {
    throw new CommonQueryRunnerException(
      `Invalid blocknote value for field "${fieldName}" - must contain valid JSON`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      { userFriendlyMessage: msg`Invalid value for rich text.` },
    );
  }

  if (!Array.isArray(parsed)) {
    throw new CommonQueryRunnerException(
      `Invalid blocknote value for field "${fieldName}" - must be a JSON array of blocks`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      { userFriendlyMessage: msg`Invalid value for rich text.` },
    );
  }

  if (hasDangerousBlockNoteUrl(parsed)) {
    throw new CommonQueryRunnerException(
      `Dangerous URL protocol in blocknote content for field "${fieldName}"`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      {
        userFriendlyMessage: msg`Content contains a URL with a dangerous protocol.`,
      },
    );
  }

  return textValue;
};

const validateTipTapFieldOrThrow = (
  value: unknown,
  fieldName: string,
): string | null => {
  const textValue = validateTextFieldOrThrow(value, fieldName);

  if (!isNonEmptyString(textValue)) {
    return textValue;
  }

  const parsedDocument = richTextDocumentSchema.safeParse(
    parseJson<unknown>(textValue),
  );

  if (!parsedDocument.success) {
    throw new CommonQueryRunnerException(
      `Invalid tiptap value for field "${fieldName}" - ${z.prettifyError(parsedDocument.error)}`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      { userFriendlyMessage: msg`Invalid value for rich text.` },
    );
  }

  return textValue;
};

export const validateRichTextFieldOrThrow = (
  value: unknown,
  fieldName: string,
): {
  blocknote?: string | null;
  markdown?: string | null;
  tiptap?: string | null;
  files?: FileInput[] | null;
} | null => {
  const expectedShapeMessage = buildExpectedCompositeShapeMessageOrThrow(
    FieldMetadataType.RICH_TEXT,
  );
  const preValidatedValue = validateRawJsonFieldOrThrow(
    value,
    fieldName,
    expectedShapeMessage,
  );

  if (isNull(preValidatedValue)) {
    return null;
  }

  for (const [subField, subFieldValue] of Object.entries(preValidatedValue)) {
    switch (subField) {
      case 'blocknote':
        validateBlocknoteFieldOrThrow(
          subFieldValue,
          `${fieldName}.${subField}`,
        );
        break;
      case 'markdown':
        validateTextFieldOrThrow(subFieldValue, `${fieldName}.${subField}`);
        break;
      case 'tiptap':
        validateTipTapFieldOrThrow(subFieldValue, `${fieldName}.${subField}`);
        break;
      case 'files':
        validateFilesFieldOrThrow(
          subFieldValue,
          `${fieldName}.${subField}`,
          null,
        );
        break;
      default:
        throw new CommonQueryRunnerException(
          `Invalid subfield ${inspect(subField)} for rich text field "${fieldName}". ${expectedShapeMessage}`,
          CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
          { userFriendlyMessage: msg`Invalid value for rich text.` },
        );
    }
  }

  return value as {
    blocknote?: string | null;
    markdown?: string | null;
    tiptap?: string | null;
    files?: FileInput[] | null;
  };
};
