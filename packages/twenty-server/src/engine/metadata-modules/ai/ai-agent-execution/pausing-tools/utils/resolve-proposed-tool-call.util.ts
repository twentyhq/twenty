import { isNonEmptyString } from '@sniptt/guards';
import {
  type ProposeToolCallToolInput,
  type ProposedToolCall,
} from 'twenty-shared/ai';
import {
  camelToSnakeCase,
  isDefined,
  isNonEmptyArray,
  isPlainObject,
} from 'twenty-shared/utils';

import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { buildApplicationProposal } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/build-application-proposal.util';
import { buildEmailProposal } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/build-email-proposal.util';
import { type ProposedToolCallResolution } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/proposed-tool-call-resolution.type';
import { type PausingToolCompletionContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/pausing-tool-completion-context.type';
import { readRecordFieldValues } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/read-record-field-values.util';
import { describeDeleteImpact } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/describe-delete-impact.util';
import { readRecordMutationScope } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/read-record-mutation-scope.util';

const resolveRecordProposal = async ({
  baseProposal,
  template,
  toolIndexEntry,
  executeTool,
}: {
  baseProposal: Omit<ProposedToolCall, 'template'>;
  template: 'recordCreate' | 'recordUpdate' | 'recordDelete';
  toolIndexEntry: ToolIndexEntry;
  executeTool: PausingToolCompletionContext['executeTool'];
}): Promise<ProposedToolCallResolution> => {
  const { executionRef } = toolIndexEntry;

  if (executionRef.kind !== 'database_crud') {
    return { proposal: { ...baseProposal, template: 'generic' } };
  }

  const { objectNameSingular } = executionRef;

  if (template === 'recordCreate') {
    return {
      proposal: { ...baseProposal, template, objectNameSingular },
    };
  }

  const recordId = baseProposal.arguments.id;

  if (!isNonEmptyString(recordId)) {
    return { error: 'arguments.id must be the id of the record.' };
  }

  const changedFieldNames = Object.keys(baseProposal.arguments).filter(
    (fieldName) => fieldName !== 'id',
  );

  if (template === 'recordUpdate' && changedFieldNames.length === 0) {
    return { error: 'Propose at least one field to change.' };
  }

  // a deletion has no fields to compare, so its record's last update stands for its content
  const currentRecord = await readRecordFieldValues({
    executeTool,
    objectNameSingular,
    recordId,
    fieldNames: template === 'recordUpdate' ? changedFieldNames : ['updatedAt'],
  });

  if (!currentRecord.isFound) {
    return { error: currentRecord.error };
  }

  const summary =
    template === 'recordDelete'
      ? `Soft-delete 1 ${objectNameSingular} record. ${await describeDeleteImpact(
          {
            objectName: objectNameSingular,
            ids: [recordId],
            findToolName: `find_one_${camelToSnakeCase(objectNameSingular)}`,
            executeTool,
          },
        )} ${baseProposal.summary}`
      : baseProposal.summary;

  return {
    proposal: {
      ...baseProposal,
      summary,
      template,
      objectNameSingular,
      recordId,
      currentValues: currentRecord.values,
    },
  };
};

// findTool only returns tools the proposer could call itself, so nothing outside its reach is proposed
export const resolveProposedToolCall = async ({
  input,
  findTool,
  executeTool,
}: {
  input: ProposeToolCallToolInput;
  findTool: (toolName: string) => Promise<ToolIndexEntry | undefined>;
  executeTool: PausingToolCompletionContext['executeTool'];
}): Promise<ProposedToolCallResolution> => {
  const { toolName, summary } = input;
  const toolIndexEntry = await findTool(toolName);

  if (!isDefined(toolIndexEntry)) {
    return {
      error: `Tool "${toolName}" is not available here. Propose a tool you could call yourself.`,
    };
  }

  const { template = 'generic', alternativeToolNames } =
    toolIndexEntry.approval ?? {};
  const baseProposal = {
    toolName: toolIndexEntry.name,
    toolLabel: toolIndexEntry.label,
    summary,
    arguments: input.arguments,
    ...(isNonEmptyArray(alternativeToolNames) ? { alternativeToolNames } : {}),
  };

  const { executionRef } = toolIndexEntry;

  if (
    executionRef.kind === 'database_crud' &&
    (executionRef.operation === 'delete_many' ||
      executionRef.operation === 'destroy_many' ||
      (executionRef.operation === 'merge_many' &&
        input.arguments.dryRun !== true))
  ) {
    const { objectNameSingular, operation } = executionRef;
    const snapshot = await readRecordMutationScope({
      toolName: toolIndexEntry.name,
      args: input.arguments,
      operation,
      executeTool,
    });

    if ('error' in snapshot) {
      return { error: snapshot.error };
    }

    const { ids, findToolName, scope } = snapshot;
    const targets = `${ids.length} ${objectNameSingular} records`;
    const impact =
      operation === 'merge_many'
        ? `Merge ${targets} into record ${Number(input.arguments.conflictPriorityIndex) + 1} in the list. Links will move to that record and the others will be permanently deleted.`
        : `${operation === 'destroy_many' ? 'Permanently delete' : 'Soft-delete'} ${targets}. ${await describeDeleteImpact(
            {
              objectName: objectNameSingular,
              ids,
              findToolName,
              executeTool,
            },
          )}`;

    return {
      proposal: {
        ...baseProposal,
        template: 'generic',
        objectNameSingular,
        summary: `${impact} ${summary}`,
        recordScope: scope,
      },
    };
  }

  switch (template) {
    case 'frontComponent': {
      const { draftId, checksum } = baseProposal.arguments;

      if (!isNonEmptyString(draftId) || !isNonEmptyString(checksum)) {
        return {
          error:
            'arguments.draftId and arguments.checksum must identify the component draft.',
        };
      }

      const toolOutput = await executeTool({
        toolName: 'get_front_component_draft',
        args: { draftId },
      });

      if (!toolOutput.success) {
        return { error: toolOutput.error ?? toolOutput.message };
      }

      const draft = toolOutput.result;

      if (!isPlainObject(draft) || draft.draftId !== draftId) {
        return {
          error:
            'Could not read the component draft. Use the draftId returned by preview_front_component.',
        };
      }

      if (draft.isCurrent !== true || draft.checksum !== checksum) {
        return {
          error:
            'This preview changed. Propose the draftId and checksum of the latest revision.',
        };
      }

      return { proposal: { ...baseProposal, template } };
    }
    case 'email':
      return buildEmailProposal(baseProposal);
    case 'application':
      return buildApplicationProposal({ baseProposal, executeTool });
    case 'recordCreate':
    case 'recordUpdate':
    case 'recordDelete':
      return resolveRecordProposal({
        baseProposal,
        template,
        toolIndexEntry,
        executeTool,
      });
    default:
      return {
        proposal: {
          ...baseProposal,
          template: 'generic',
          ...(toolIndexEntry.executionRef.kind === 'database_crud'
            ? {
                objectNameSingular:
                  toolIndexEntry.executionRef.objectNameSingular,
              }
            : {}),
        },
      };
  }
};
