import { isNonEmptyArray } from '@sniptt/guards';

import { isDefined, isPlainObject } from '@/utils';
import { getClosestCandidates } from '@/workflow/validation/utils/get-closest-candidates.util';
import { isBaseOutputSchemaV2 } from '@/workflow/workflow-schema/guards/isBaseOutputSchemaV2';
import { collectOutputSchemaPaths } from '@/workflow/workflow-schema/utils/collect-output-schema-paths';
import { findOutputSchemaPathFailure } from '@/workflow/workflow-schema/utils/find-output-schema-path-failure';
import { collectOutputSchemaVariablePaths } from '@/workflow/workflow-schema/utils/resolve-variable-path-in-output-schema';

const containsRecordOutputSchema = (value: unknown): boolean => {
  if (!isPlainObject(value)) {
    return false;
  }

  if (value['_outputSchemaType'] === 'RECORD') {
    return true;
  }

  return Object.values(value).some(
    (entry) =>
      isPlainObject(entry) && containsRecordOutputSchema(entry['value']),
  );
};

export const getVariablePathSuggestions = ({
  schema,
  propertyPath,
  referencedStepId,
}: {
  schema: unknown;
  propertyPath: string[];
  referencedStepId: string;
}): string[] => {
  if (!isBaseOutputSchemaV2(schema) || containsRecordOutputSchema(schema)) {
    const allPaths = collectOutputSchemaVariablePaths(schema);

    return getClosestCandidates(propertyPath.join('.'), allPaths).map((path) =>
      [referencedStepId, path].join('.'),
    );
  }

  const failure = findOutputSchemaPathFailure({ schema, propertyPath });

  if (!isDefined(failure)) {
    return [];
  }

  const localMatches = getClosestCandidates(
    failure.failedSegment,
    failure.availableKeys,
  ).map((key) => [referencedStepId, ...failure.validPrefix, key].join('.'));

  if (isNonEmptyArray(localMatches)) {
    return localMatches;
  }

  const allPaths = collectOutputSchemaPaths(schema);

  return getClosestCandidates(propertyPath.join('.'), allPaths).map((path) =>
    [referencedStepId, path].join('.'),
  );
};
