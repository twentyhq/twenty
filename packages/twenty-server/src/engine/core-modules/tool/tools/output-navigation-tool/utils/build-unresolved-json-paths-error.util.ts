import { EXTRACT_JSON_PATHS_MAX_ERROR_LENGTH } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/extract-json-paths-max-error-length.constant';
import { listItemsWithinLength } from 'src/engine/core-modules/tool/tools/output-navigation-tool/utils/list-items-within-length.util';

export const buildUnresolvedJsonPathsError = (
  unresolvedPaths: { path: string; error: string }[],
): string => {
  const pathErrors = unresolvedPaths.map(
    ({ path, error }) => `${path}: ${error}`,
  );
  const listedPathErrors = listItemsWithinLength({
    items: pathErrors,
    separator: ' ',
    maxLength: EXTRACT_JSON_PATHS_MAX_ERROR_LENGTH,
  });
  const omittedPathCount = pathErrors.length - listedPathErrors.length;
  const unresolvedPathsError = `Could not resolve any path. ${listedPathErrors.join(' ')}`;

  return omittedPathCount > 0
    ? `${unresolvedPathsError} ... (${omittedPathCount} more unresolved paths in results)`
    : unresolvedPathsError;
};
