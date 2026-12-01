import { isNonEmptyString } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, isPlainObject, isValidUuid } from 'twenty-shared/utils';

import { GRAPHQL_NAME_PATTERN } from '../../constants/GRAPHQL_NAME_PATTERN';
import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { formatFieldValue } from '../agent-chat/formatFieldValue';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';
import { buildLabelSelection } from './buildLabelSelection';

export const fetchRecordLabel = async ({
  objectMetadata,
  recordId,
}: {
  objectMetadata: ObjectMetadata;
  recordId: string;
}): Promise<string | null> => {
  const labelSelection = buildLabelSelection(objectMetadata);

  // Both end up inside the query text, so anything unexpected is refused rather than escaped
  if (
    !isDefined(labelSelection) ||
    !isValidUuid(recordId) ||
    !GRAPHQL_NAME_PATTERN.test(objectMetadata.nameSingular)
  ) {
    return null;
  }

  const data = await requestGraphql<Record<string, unknown>>({
    session: await requireFreshSession(),
    endpoint: 'graphql',
    query: doNotTranslate(
      `query OutlookAddinRecordLabel { ${objectMetadata.nameSingular}(filter: { id: { eq: "${recordId}" } }) { id ${labelSelection} } }`,
    ),
  });

  const record = data[objectMetadata.nameSingular];

  if (!isPlainObject(record)) {
    return null;
  }

  const label = Object.entries(record)
    .filter(([key]) => key !== 'id')
    .map(([, value]) => formatFieldValue(value))
    .find(isNonEmptyString);

  return label ?? null;
};
