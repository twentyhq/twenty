import { isNonEmptyString, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { MAX_SELECTION_DEPTH } from 'src/engine/api/common/common-select-fields/constants/max-selection-depth.constant';
import { type RelationIncludeTree } from 'src/engine/api/common/common-select-fields/types/relation-include-tree.type';
import {
  RestInputRequestParserException,
  RestInputRequestParserExceptionCode,
} from 'src/engine/api/rest/input-request-parsers/rest-input-request-parser.exception';
import { type AuthenticatedRequest } from 'src/engine/api/rest/types/authenticated-request.type';

const RELATION_FIELD_NAME_PATTERN = /^[a-zA-Z][a-zA-Z0-9]*$/;

const addRelationPathToIncludeTree = ({
  includeTree,
  relationFieldNames: [relationFieldName, ...nestedRelationFieldNames],
}: {
  includeTree: RelationIncludeTree;
  relationFieldNames: string[];
}): RelationIncludeTree => {
  // Own-property check, since names like 'constructor' pass the name pattern
  const existingNestedIncludeTree = Object.prototype.hasOwnProperty.call(
    includeTree,
    relationFieldName,
  )
    ? includeTree[relationFieldName]
    : {};

  return {
    ...includeTree,
    [relationFieldName]:
      nestedRelationFieldNames.length === 0
        ? existingNestedIncludeTree
        : addRelationPathToIncludeTree({
            includeTree: existingNestedIncludeTree,
            relationFieldNames: nestedRelationFieldNames,
          }),
  };
};

export const parseIncludeRestRequest = (
  request: Pick<AuthenticatedRequest, 'query'>,
): RelationIncludeTree => {
  const rawInclude = request.query.include;

  if (!isDefined(rawInclude)) {
    return {};
  }

  const rawIncludeValues = Array.isArray(rawInclude)
    ? rawInclude
    : [rawInclude];

  if (!rawIncludeValues.every(isString)) {
    throw new RestInputRequestParserException(
      `'include' parameter invalid. Expected a comma-separated list of relation paths, e.g. include=company.people,pointOfContact`,
      RestInputRequestParserExceptionCode.INVALID_INCLUDE_QUERY_PARAM,
    );
  }

  const relationPaths = rawIncludeValues
    .flatMap((rawIncludeValue) => rawIncludeValue.split(','))
    .map((relationPath) => relationPath.trim())
    .filter(isNonEmptyString)
    .map((relationPath) => relationPath.split('.'));

  const invalidRelationPath = relationPaths.find(
    (relationFieldNames) =>
      relationFieldNames.length > MAX_SELECTION_DEPTH ||
      !relationFieldNames.every((relationFieldName) =>
        RELATION_FIELD_NAME_PATTERN.test(relationFieldName),
      ),
  );

  if (isDefined(invalidRelationPath) || relationPaths.length === 0) {
    throw new RestInputRequestParserException(
      `'include' parameter invalid. Each relation path must contain 1 to ${MAX_SELECTION_DEPTH} relation names separated by dots, e.g. include=company.people,pointOfContact`,
      RestInputRequestParserExceptionCode.INVALID_INCLUDE_QUERY_PARAM,
    );
  }

  return relationPaths.reduce<RelationIncludeTree>(
    (includeTree, relationFieldNames) =>
      addRelationPathToIncludeTree({ includeTree, relationFieldNames }),
    {},
  );
};
