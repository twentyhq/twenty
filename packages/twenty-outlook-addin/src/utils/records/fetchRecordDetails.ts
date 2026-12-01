import { isDefined, isPlainObject, isValidUuid } from 'twenty-shared/utils';

import { FORBIDDEN_ERROR_CODE } from '../../constants/FORBIDDEN_ERROR_CODE';
import { GRAPHQL_NAME_PATTERN } from '../../constants/GRAPHQL_NAME_PATTERN';
import { GraphqlRequestError } from '../../errors/GraphqlRequestError';
import { i18n } from '../../shared/i18n';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { type RecordDetails } from '../../types/RecordDetails';
import { buildLabelSelection } from '../metadata/buildLabelSelection';
import { fetchObjectMetadata } from '../metadata/fetchObjectMetadata';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';
import { buildRecordSelection } from './buildRecordSelection';
import { findObjectMetadata } from './findObjectMetadata';
import { mapRecordDetails } from './mapRecordDetails';

const queryRecord = async ({
  objectMetadata,
  recordId,
  selection,
}: {
  objectMetadata: ObjectMetadata;
  recordId: string;
  selection: string;
}): Promise<Record<string, unknown> | null> => {
  const data = await requestGraphql<Record<string, unknown>>({
    session: await requireFreshSession(),
    endpoint: 'graphql',
    query: doNotTranslate(
      `query OutlookAddinRecord { ${objectMetadata.nameSingular}(filter: { id: { eq: "${recordId}" } }) { ${selection} } }`,
    ),
  });
  const record = data[objectMetadata.nameSingular];

  return isPlainObject(record) ? record : null;
};

export const fetchRecordDetails = async ({
  objectName,
  recordId,
}: {
  objectName: string;
  recordId: string;
}): Promise<RecordDetails> => {
  const objectMetadataItems = await fetchObjectMetadata();
  const objectMetadata = findObjectMetadata({
    objectMetadataItems,
    objectName,
  });

  // Both end up inside the query text, so anything unexpected is refused rather than escaped
  if (
    !isDefined(objectMetadata) ||
    !GRAPHQL_NAME_PATTERN.test(objectName) ||
    !isValidUuid(recordId)
  ) {
    throw new Error(i18n._('This record cannot be shown here.'));
  }

  // A field the person's role cannot read fails the whole query, so retry with the name alone
  const record = await queryRecord({
    objectMetadata,
    recordId,
    selection: buildRecordSelection({ objectMetadata, objectMetadataItems }),
  }).catch((error: unknown) => {
    if (
      !(error instanceof GraphqlRequestError) ||
      error.code !== FORBIDDEN_ERROR_CODE
    ) {
      throw error;
    }

    return queryRecord({
      objectMetadata,
      recordId,
      selection: `id ${buildLabelSelection(objectMetadata) ?? ''}`,
    });
  });

  if (!isDefined(record)) {
    throw new Error(i18n._('This record no longer exists.'));
  }

  return mapRecordDetails({ objectMetadata, objectMetadataItems, record });
};
