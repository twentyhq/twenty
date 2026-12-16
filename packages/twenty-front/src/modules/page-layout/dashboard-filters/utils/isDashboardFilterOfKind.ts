import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const isDashboardFilterOfKind = ({
  filter,
  kind,
}: {
  filter: Pick<PageLayoutFilter, 'type' | 'targetObjectMetadataId'>;
  kind: Pick<PageLayoutFilter, 'type' | 'targetObjectMetadataId'> | undefined;
}) =>
  kind?.type === filter.type &&
  kind.targetObjectMetadataId === (filter.targetObjectMetadataId ?? null);
