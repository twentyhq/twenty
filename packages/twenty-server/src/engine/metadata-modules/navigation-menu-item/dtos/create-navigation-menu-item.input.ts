import { Field, InputType, Int } from '@nestjs/graphql';

import { GraphQLJSON } from 'graphql-type-json';
import { ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import {
  BUILT_IN_SECTION_KEYS,
  type BuiltInSectionKey,
  NATIVE_PAGE_KEYS,
  type NativePageKey,
} from 'twenty-shared/types';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MAX } from 'src/engine/metadata-modules/navigation-menu-item/constants/navigation-menu-item-visible-item-limit-max.constant';
import { NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MIN } from 'src/engine/metadata-modules/navigation-menu-item/constants/navigation-menu-item-visible-item-limit-min.constant';
import { NAVIGATION_MENU_ITEM_GRAPHQL_TYPE } from 'src/engine/metadata-modules/navigation-menu-item/enums/navigation-menu-item-graphql-type.enum';

@InputType()
export class CreateNavigationMenuItemInput {
  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, { nullable: true })
  id?: string;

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

  @IsEnum(NAVIGATION_MENU_ITEM_GRAPHQL_TYPE)
  @Field(() => NAVIGATION_MENU_ITEM_GRAPHQL_TYPE)
  type: (typeof NAVIGATION_MENU_ITEM_GRAPHQL_TYPE)[keyof typeof NAVIGATION_MENU_ITEM_GRAPHQL_TYPE];

  @IsOptional()
  @IsString()
  @Field(() => String, { nullable: true })
  name?: string | null;

  @IsOptional()
  @IsString()
  @Field(() => String, { nullable: true })
  link?: string | null;

  @IsOptional()
  @IsIn(NATIVE_PAGE_KEYS)
  @Field(() => String, { nullable: true })
  nativePageKey?: NativePageKey | null;

  @IsOptional()
  @IsIn(BUILT_IN_SECTION_KEYS)
  @Field(() => String, { nullable: true })
  builtInSectionKey?: BuiltInSectionKey | null;

  @IsOptional()
  @IsInt()
  @Min(NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MIN)
  @Max(NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MAX)
  @Field(() => Int, { nullable: true })
  visibleItemLimit?: number | null;

  @IsObject()
  @IsOptional()
  @Field(() => GraphQLJSON, { nullable: true })
  conditionalAvailability?: ConditionalEvaluationNode | null;

  @IsOptional()
  @IsString()
  @Field(() => String, { nullable: true })
  icon?: string | null;

  @IsOptional()
  @IsString()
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
  @Field(() => UUIDScalarType, { nullable: true })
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
  @IsOptional()
  @Field({ nullable: true })
  position?: number;
}
