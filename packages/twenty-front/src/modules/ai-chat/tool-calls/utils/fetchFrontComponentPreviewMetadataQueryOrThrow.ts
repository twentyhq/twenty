import { t } from '@lingui/core/macro';
import { getOperationAST, OperationTypeNode, parse } from 'graphql';
import { CustomError } from 'twenty-shared/utils';
import { z } from 'zod';

import { REACT_APP_SERVER_BASE_URL } from '~/config';

const metadataQueryBody = z.object({ query: z.string() });

export const fetchFrontComponentPreviewMetadataQueryOrThrow = async ({
  body,
  getApplicationAccessToken,
}: {
  body: string;
  getApplicationAccessToken: () => Promise<string>;
}) => {
  const { query } = metadataQueryBody.parse(JSON.parse(body));

  // SDK selection names come from the worker. Check the final document before authorizing it.
  if (getOperationAST(parse(query))?.operation !== OperationTypeNode.QUERY) {
    throw new CustomError(
      t`Only Metadata API queries are available in previews.`,
      'AI_FRONT_COMPONENT_PREVIEW_METADATA_QUERY_REQUIRED',
    );
  }

  return fetch(`${REACT_APP_SERVER_BASE_URL}/metadata`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getApplicationAccessToken()}`,
    },
    credentials: 'omit',
    redirect: 'error',
    body,
  });
};
