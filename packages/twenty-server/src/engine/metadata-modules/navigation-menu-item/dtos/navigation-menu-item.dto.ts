import { Field, HideField, Int, ObjectType } from '@nestjs/graphql';

import GraphQLJSON from 'graphql-type-json';
import { ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import {
  type BuiltInSectionKey,
  type NativePageKey,
  type NavigationMenuItemType,
} from 'twenty-shared/types';
import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsUUID,
} from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { NAVIGATION_MENU_ITEM_GRAPHQL_TYPE } from 'src/engine/metadata-modules/navigation-menu-item/enums/navigation-menu-item-graphql-type.enum';

import { RecordIdentifierDTO } from './record-identifier.dto';

@ObjectType('NavigationMenuItem')
export class NavigationMenuItemDTO {
  @IsUUID()
  @IsNotEmpty()
  @Field(() => UUIDScalarType)
  id: string;

  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, { nullable: true })
  userWorkspaceId?: string;

  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, { nullable: true })
  targetRecordId?: string | null;

  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, { nullable: true })
  targetObjectMetadataId?: string | null;

  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, { nullable: true })
  viewId?: string | null;

  @IsNotEmpty()
  @Field(() => NAVIGATION_MENU_ITEM_GRAPHQL_TYPE)
  type: NavigationMenuItemType;

  @IsOptional()
  @Field(() => String, { nullable: true })
  name?: string | null;

  @IsOptional()
  @Field(() => String, { nullable: true })
  link?: string | null;

  @IsOptional()
  @Field(() => String, { nullable: true })
  nativePageKey?: NativePageKey | null;

  @IsOptional()
  @Field(() => String, { nullable: true })
  builtInSectionKey?: BuiltInSectionKey | null;

  @IsOptional()
  @Field(() => Int, { nullable: true })
  visibleItemLimit?: number | null;

  @IsOptional()
  @Field(() => GraphQLJSON, { nullable: true })
  conditionalAvailability?: ConditionalEvaluationNode | null;

  @IsOptional()
  @Field(() => String, { nullable: true })
  icon?: string | null;

  @IsOptional()
  @Field(() => String, { nullable: true })
  color?: string | null;

  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, { nullable: true })
  parentId?: string;

  // TODO(@thomtrp): remove the deprecated folderId alias once API clients use parentId
  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, {
    nullable: true,
    deprecationReason: 'Use parentId instead.',
  })
  folderId?: string;

  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, { nullable: true })
  pageLayoutId?: string | null;

  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, { nullable: true })
  inboxChannelId?: string | null;

  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, {
    nullable: true,
    deprecationReason: 'Use inboxChannelId instead.',
  })
  agentChatChannelId?: string | null;

  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, { nullable: true })
  workflowId?: string | null;

  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, { nullable: true })
  agentId?: string | null;

  @IsNumber()
  @IsNotEmpty()
  @Field()
  position: number;

  @HideField()
  workspaceId: string;

  @Field(() => UUIDScalarType, { nullable: true })
  applicationId?: string;

  @Field(() => UUIDScalarType, { nullable: true })
  universalIdentifier?: string;

  @Field(() => Boolean, { nullable: false })
  isActive: boolean;

  @IsDateString()
  @Field()
  createdAt: Date;

  @IsDateString()
  @Field()
  updatedAt: Date;

  @Field(() => RecordIdentifierDTO, { nullable: true })
  targetRecordIdentifier?: RecordIdentifierDTO | null;
}
