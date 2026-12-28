import { Field, ObjectType } from '@nestjs/graphql';

import { type ApplicationCapability } from 'twenty-shared/application';
import { type IframeMediaPermission } from 'twenty-shared/types';

import { InstalledApplicationChangeType } from 'src/engine/core-modules/application/enums/installed-application-change-type.enum';
import { IframeMediaPermissionDTO } from 'src/engine/core-modules/workspace/dtos/iframe-media-permission.dto';

@ObjectType('InstalledApplicationChange')
export class InstalledApplicationChangeDTO {
  @Field(() => InstalledApplicationChangeType)
  type: InstalledApplicationChangeType;

  @Field(() => String)
  universalIdentifier: string;

  @Field(() => String)
  name: string;

  @Field(() => String, { nullable: true })
  currentVersion: string | null;

  @Field(() => String, { nullable: true })
  targetVersion: string | null;

  @Field(() => [String])
  requestedCapabilities: ApplicationCapability[];

  @Field(() => [IframeMediaPermissionDTO])
  requestedIframeMediaPermissions: IframeMediaPermission[];
}
