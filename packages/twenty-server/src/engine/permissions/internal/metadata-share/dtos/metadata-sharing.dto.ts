/* @license Enterprise */

import {
  Field,
  InputType,
  ObjectType,
  PickType,
  registerEnumType,
} from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import {
  RecordSharingGrantDTO,
  RecordSharingRoleDTO,
} from 'src/engine/permissions/internal/record-share/dtos/record-sharing.dto';

registerEnumType(ShareableMetadataName, { name: 'ShareableMetadataName' });
registerEnumType(MetadataShareAccessLevel, {
  name: 'MetadataShareAccessLevel',
});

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
]) {
  @Field(() => MetadataShareAccessLevel)
  accessLevel: MetadataShareAccessLevel;
}

@ObjectType()
export class MetadataSharingRoleDTO extends PickType(RecordSharingRoleDTO, [
  'id',
  'label',
]) {}

@ObjectType()
export class MetadataSharingDTO {
  @Field(() => [MetadataSharingRoleDTO])
  roles: MetadataSharingRoleDTO[];

  @Field(() => [MetadataShareDTO])
  shares: MetadataShareDTO[];
}
