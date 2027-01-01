/* @license Enterprise */

import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { MetadataShareDTO } from 'src/engine/permissions/internal/metadata-share/dtos/metadata-sharing.dto';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';

@ObjectType()
export class SharedItemDTO extends MetadataShareDTO {
  @Field(() => ShareableMetadataName)
  metadataName: ShareableMetadataName;

  @Field(() => UUIDScalarType)
  metadataId: string;

  @Field(() => String, { nullable: true })
  label: string | null;

  @Field(() => UUIDScalarType, { nullable: true })
  ownerWorkspaceMemberId: string | null;
}
