/* @license Enterprise */

import {
  Field,
  InputType,
  ObjectType,
  PickType,
  registerEnumType,
} from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import { RecordSharingGrantDTO } from 'src/engine/permissions/internal/record-share/dtos/record-sharing.dto';

registerEnumType(ShareableMetadataName, { name: 'ShareableMetadataName' });

@InputType()
export class ShareableMetadataInput {
  @Field(() => ShareableMetadataName)
  metadataName: ShareableMetadataName;

  @Field(() => UUIDScalarType)
  metadataId: string;
}

@ObjectType()
export class MetadataShareDTO extends PickType(RecordSharingGrantDTO, [
  'id',
  'principalType',
  'principalId',
  'accessLevel',
]) {}

@ObjectType()
export class MetadataSharingDTO {
  @Field(() => [MetadataShareDTO])
  shares: MetadataShareDTO[];
}
