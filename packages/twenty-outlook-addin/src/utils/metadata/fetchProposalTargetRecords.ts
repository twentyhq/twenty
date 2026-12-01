import { isNonEmptyArray } from '@sniptt/guards';
import { isDefined, isPlainObject, pascalCase } from 'twenty-shared/utils';

import { GRAPHQL_NAME_PATTERN } from '../../constants/GRAPHQL_NAME_PATTERN';
import { TARGET_RECORDS_PREVIEW_LIMIT } from '../../constants/TARGET_RECORDS_PREVIEW_LIMIT';
import { i18n } from '../../shared/i18n';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { type ProposalTarget } from '../../types/ProposalTarget';
import { type ProposalTargetRecords } from '../../types/ProposalTargetRecords';
import { getRecordLabel } from '../records/getRecordLabel';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';
import { buildLabelSelection } from './buildLabelSelection';

// Runs the proposal's own filter, so the person sees what an approval would actually touch
export const fetchProposalTargetRecords = async ({
  objectMetadata,
  target,
}: {
  objectMetadata: ObjectMetadata;
  target: ProposalTarget;
}): Promise<ProposalTargetRecords> => {
  const { nameSingular, namePlural } = objectMetadata;
  const labelSelection = buildLabelSelection(objectMetadata);

  if (
    !isDefined(labelSelection) ||
    !GRAPHQL_NAME_PATTERN.test(nameSingular) ||
    !GRAPHQL_NAME_PATTERN.test(namePlural)
  ) {
    throw new Error(i18n._('These records cannot be shown here.'));
  }

  const filter =
    target.type === 'ids' ? { id: { in: target.ids } } : target.filter;

  const data = await requestGraphql<Record<string, unknown>>({
    session: await requireFreshSession(),
    endpoint: 'graphql',
    query: doNotTranslate(
      `query OutlookAddinTargetRecords($filter: ${pascalCase(nameSingular)}FilterInput) { ${namePlural}(filter: $filter, first: ${TARGET_RECORDS_PREVIEW_LIMIT}) { totalCount edges { node { id ${labelSelection} } } } }`,
    ),
    variables: { filter },
  });

  const connection = data[namePlural];
  const edges =
    isPlainObject(connection) && isNonEmptyArray(connection.edges)
      ? connection.edges
      : [];
  const labels = edges
    .map((edge) =>
      isPlainObject(edge) && isPlainObject(edge.node)
        ? getRecordLabel({ objectMetadata, record: edge.node })
        : null,
    )
    .filter(isDefined);

  if (!isPlainObject(connection) || typeof connection.totalCount !== 'number') {
    throw new Error(
      i18n._('Twenty did not say how many records this affects.'),
    );
  }

  return { labels, totalCount: connection.totalCount };
};
