import gql from 'graphql-tag';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

export const generateInboxThreadViewCountQuery = ({
  namePlural,
}: Pick<EnrichedObjectMetadataItem, 'namePlural'>) => gql`
  query InboxThreadViewCount($viewId: UUID) {
    ${namePlural}(viewId: $viewId) {
      totalCount
    }
  }
`;
