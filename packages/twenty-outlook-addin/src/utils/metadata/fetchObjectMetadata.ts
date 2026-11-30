import { isDefined } from 'twenty-shared/utils';
import { OBJECT_METADATA_QUERY } from '../../constants/AGENT_CHAT_DOCUMENTS';
import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';

const objectMetadataByIssuer = new Map<string, Promise<ObjectMetadata[]>>();

// The data model rarely changes during a session, so it is fetched once per workspace
export const fetchObjectMetadata = async (): Promise<ObjectMetadata[]> => {
  const session = await requireFreshSession();
  const cached = objectMetadataByIssuer.get(session.issuer);

  if (isDefined(cached)) {
    return cached;
  }

  const request = requestGraphql<{
    objects: { edges: { node: ObjectMetadata }[] };
  }>({ session, endpoint: 'metadata', query: OBJECT_METADATA_QUERY }).then(
    ({ objects }) => objects.edges.map(({ node }) => node),
  );

  objectMetadataByIssuer.set(session.issuer, request);
  request.catch(() => objectMetadataByIssuer.delete(session.issuer));

  return request;
};
