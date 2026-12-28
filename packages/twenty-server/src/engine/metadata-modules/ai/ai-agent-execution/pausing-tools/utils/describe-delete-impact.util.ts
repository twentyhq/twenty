import { isNonEmptyString } from '@sniptt/guards';
import { RelationType } from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';

import { type PausingToolCompletionContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/pausing-tool-completion-context.type';

const UNKNOWN_IMPACT =
  'Linked records may lose their connection. The impact on related records is unknown.';
const SAMPLE_SIZE = 5;

export const describeDeleteImpact = async ({
  objectName,
  executeTool,
  findToolName,
  ids,
}: {
  objectName: string;
  executeTool: PausingToolCompletionContext['executeTool'];
  findToolName: string;
  ids: string[];
}): Promise<string> => {
  const metadata = await executeTool({
    toolName: 'list_fields',
    args: { objectName, includeFullSystemFields: true },
  });

  if (
    !metadata.success ||
    !isPlainObject(metadata.result) ||
    !Array.isArray(metadata.result.fields)
  ) {
    return UNKNOWN_IMPACT;
  }

  const select = metadata.result.fields
    .flatMap((field: unknown) =>
      isPlainObject(field) &&
      isPlainObject(field.settings) &&
      field.settings.relationType === RelationType.ONE_TO_MANY &&
      isNonEmptyString(field.name)
        ? [field.name]
        : [],
    )
    .slice(0, SAMPLE_SIZE);

  if (select.length === 0) {
    return UNKNOWN_IMPACT;
  }

  // Only report links actually returned by the permission-filtered record read.
  const targets = await executeTool({
    toolName: findToolName,
    args: findToolName.startsWith('find_one_')
      ? { id: ids[0], select }
      : {
          filter: { id: { in: ids.slice(0, SAMPLE_SIZE) } },
          limit: SAMPLE_SIZE,
          select,
        },
  });

  if (
    !targets.success ||
    !isPlainObject(targets.result) ||
    !Array.isArray(targets.result.records)
  ) {
    return UNKNOWN_IMPACT;
  }

  const records = targets.result.records.filter(isPlainObject);
  const observedLinks = select.flatMap((field) => {
    const count = records.reduce(
      (total, record) =>
        total + (Array.isArray(record[field]) ? record[field].length : 0),
      0,
    );

    return count > 0 ? [`${field} (${count})`] : [];
  });

  return observedLinks.length > 0
    ? `Visible links at risk include ${observedLinks.join(', ')}. Other links may also be affected.`
    : UNKNOWN_IMPACT;
};
