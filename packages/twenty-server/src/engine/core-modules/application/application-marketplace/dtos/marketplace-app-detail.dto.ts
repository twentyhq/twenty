import { Field, Int, ObjectType } from '@nestjs/graphql';

import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { GraphQLJSON } from 'graphql-type-json';
import {
  type ApplicationCapability,
  type Manifest,
  type RoleManifest,
} from 'twenty-shared/application';
import { type IframeMediaPermission } from 'twenty-shared/types';

import { ApplicationContentDTO } from 'src/engine/core-modules/application/application-content/dtos/application-content.dto';
import { RoleManifestScalarType } from 'src/engine/core-modules/application/application-manifest/scalars/role-manifest.scalar';
import { MarketplaceAppObjectDTO } from 'src/engine/core-modules/application/application-marketplace/dtos/marketplace-app-object.dto';
import { MarketplaceAppRoleDTO } from 'src/engine/core-modules/application/application-marketplace/dtos/marketplace-app-role.dto';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { ApplicationBillingPriceDTO } from 'src/engine/core-modules/application/dtos/application-billing-price.dto';
import { ApplicationPlanPriceInclusionDTO } from 'src/engine/core-modules/application/dtos/application-plan-price-inclusion.dto';
import { IframeMediaPermissionDTO } from 'src/engine/core-modules/workspace/dtos/iframe-media-permission.dto';

@ObjectType('MarketplaceAppDetail')
export class MarketplaceAppDetailDTO {
  @IsString()
  @IsNotEmpty()
  @Field()
  universalIdentifier: string;

  @IsString()
  @IsNotEmpty()
  @Field()
  id: string;

  @IsString()
  @IsNotEmpty()
  @Field()
  name: string;

  @Field(() => ApplicationRegistrationSourceType)
  sourceType: ApplicationRegistrationSourceType;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  sourcePackage?: string;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  latestAvailableVersion?: string;

  @IsBoolean()
  @Field(() => Boolean)
  isListed: boolean;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  description?: string;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  author?: string;

  @IsOptional()
  @IsString()
  @Field({
    nullable: true,
    deprecationReason: 'Use categories instead',
  })
  category?: string;

  @IsString({ each: true })
  @Field(() => [String])
  categories: string[];

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  logoUrl?: string;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  websiteUrl?: string;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  connectUrl?: string;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  aboutDescription?: string;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  pricingDescription?: string;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  termsUrl?: string;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  emailSupport?: string;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  issueReportUrl?: string;

  @Field(() => [String], {
    deprecationReason: 'Use galleryImages instead',
  })
  screenshots: string[];

  @Field(() => [String])
  galleryImages: string[];

  @IsInt()
  @Field(() => Int)
  installCount: number;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  defaultRoleUniversalIdentifier?: string;

  @IsOptional()
  @Field(() => RoleManifestScalarType, { nullable: true })
  defaultRole?: RoleManifest;

  @IsOptional()
  @Field(() => [MarketplaceAppRoleDTO], {
    nullable: true,
    deprecationReason: 'Use defaultRole instead',
  })
  roles?: MarketplaceAppRoleDTO[];

  @IsOptional()
  @Field(() => [MarketplaceAppObjectDTO], { nullable: true })
  objects?: MarketplaceAppObjectDTO[];

  @Field(() => [String])
  requestedCapabilities: ApplicationCapability[];

  @Field(() => [IframeMediaPermissionDTO])
  requestedIframeMediaPermissions: IframeMediaPermission[];

  @Field(() => Boolean)
  billsCredits: boolean;

  @Field(() => [ApplicationBillingPriceDTO])
  billingPrices: ApplicationBillingPriceDTO[];

  // Depends on the workspace, so the public marketplace leaves it out
  @IsOptional()
  @Field(() => [ApplicationPlanPriceInclusionDTO], { nullable: true })
  planPriceInclusions?: ApplicationPlanPriceInclusionDTO[];

  @IsOptional()
  @Field(() => ApplicationContentDTO, { nullable: true })
  content?: ApplicationContentDTO;

  @Field(() => GraphQLJSON, {
    nullable: true,
    deprecationReason:
      'Use the explicit MarketplaceAppDetail fields (description, author, defaultRole, ...) instead',
  })
  manifest?: Manifest;
}
