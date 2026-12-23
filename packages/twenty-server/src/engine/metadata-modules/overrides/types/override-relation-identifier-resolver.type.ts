import { type AllMetadataName } from 'twenty-shared/metadata';

export type OverrideRelationIdentifierResolver = (args: {
  relatedMetadataName: AllMetadataName;
  identifier: string;
}) => string | undefined;
