/* @license Enterprise */

import {
  Field,
  InputType,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { MetadataSharePrincipalType } from 'src/engine/core-modules/metadata-share/enums/metadata-share-principal-type.enum';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';

registerEnumType(ShareableMetadataName, { name: 'ShareableMetadataName' });
registerEnumType(MetadataSharePrincipalType, {
  name: 'MetadataSharePrincipalType',
});

@InputType()
export class MetadataShareTargetInput {
  @Field(() => ShareableMetadataName)
  metadataName: ShareableMetadataName;

  @Field(() => UUIDScalarType)
  entityId: string;
}

@InputType()
export class MetadataSharePrincipalInput {
  @Field(() => MetadataSharePrincipalType)
  principalType: MetadataSharePrincipalType;

  @Field(() => UUIDScalarType)
  principalId: string;
}

@ObjectType()
export class MetadataShareDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field(() => MetadataSharePrincipalType)
  principalType: MetadataSharePrincipalType;

  @Field(() => UUIDScalarType)
  principalId: string;

  @Field(() => Date)
  createdAt: Date;
}

@ObjectType()
export class MetadataSharingDTO {
  @Field(() => [MetadataShareDTO])
  shares: MetadataShareDTO[];
}
