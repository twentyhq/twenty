import { Field, HideField, ObjectType } from '@nestjs/graphql';

import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { type ViewFieldGroupOverrides } from 'src/engine/metadata-modules/view-field-group/entities/view-field-group.entity';
import { ViewFieldDTO } from 'src/engine/metadata-modules/view-field/dtos/view-field.dto';

@ObjectType('ViewFieldGroup')
export class ViewFieldGroupDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field({ nullable: false })
  name: string;

  @Field({ nullable: false, defaultValue: 0 })
  position: number;

  @Field({ nullable: false, defaultValue: true })
  isVisible: boolean;

  @Field({ nullable: false, defaultValue: false })
  isCollapsedByDefault: boolean;

  @Field(() => UUIDScalarType, { nullable: false })
  viewId: string;

  @Field(() => UUIDScalarType, { nullable: false })
  workspaceId: string;

  @HideField()
  applicationId: string;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;

  @Field(() => Boolean, { nullable: false })
  isActive: boolean;

  @Field(() => [ViewFieldDTO])
  viewFields?: ViewFieldDTO[];

  @Field(() => Boolean, {
    nullable: false,
    deprecationReason: 'isOverridden is deprecated',
  })
  isOverridden: boolean;

  @HideField()
  overrides?: AuthoredOverrides<ViewFieldGroupOverrides> | null;
}
