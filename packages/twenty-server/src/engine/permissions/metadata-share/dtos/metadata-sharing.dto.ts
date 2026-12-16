/* @license Enterprise */

import {
  ArgsType,
  Field,
  InputType,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';

registerEnumType(ShareableMetadataName, { name: 'ShareableMetadataName' });

@InputType()
export class ShareableMetadataInput {
  @Field(() => ShareableMetadataName)
  metadataName: ShareableMetadataName;

  @Field(() => UUIDScalarType)
  metadataId: string;
}

@ArgsType()
export class MetadataShareInput {
  @Field(() => ShareableMetadataInput)
  metadata: ShareableMetadataInput;

  @Field(() => UUIDScalarType, { nullable: true })
  sharedWithUserWorkspaceId?: string | null;

  @Field(() => UUIDScalarType, { nullable: true })
  sharedWithRoleId?: string | null;
}

@ObjectType()
export class MetadataShareDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field(() => UUIDScalarType, { nullable: true })
  sharedWithUserWorkspaceId: string | null;

  @Field(() => UUIDScalarType, { nullable: true })
  sharedWithRoleId: string | null;

  @Field(() => Date)
  createdAt: Date;
}

@ObjectType()
export class MetadataSharingDTO {
  @Field(() => [MetadataShareDTO])
  shares: MetadataShareDTO[];
}
