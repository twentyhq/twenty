import { Field, ObjectType } from '@nestjs/graphql';

import {
  type ConnectionProviderScope,
  type ConnectionProviderType,
} from 'twenty-shared/application';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ConnectionProviderScopeEnum } from 'src/engine/core-modules/application/connection-provider/dtos/connection-provider-scope.enum';

@ObjectType('ApplicationConnectionProviderOAuthConfig')
export class ApplicationConnectionProviderOAuthConfigDTO {
  @Field(() => [String])
  scopes: string[];

  // false when the server admin hasn't filled in the OAuth client_id /
  // client_secret on the application registration. The frontend uses it to
  // disable "Add connection" and surface a "needs server admin" hint.
  @Field()
  isClientCredentialsConfigured: boolean;
}

@ObjectType('ApplicationConnectionProvider')
export class ApplicationConnectionProviderDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field()
  applicationId: string;

  // Explicit String type because @nestjs/graphql can't infer GraphQL types
  // from TS string unions. The TS type is the source of truth for the union.
  @Field(() => String)
  type: ConnectionProviderType;

  @Field()
  name: string;

  @Field()
  displayName: string;

  @Field(() => ConnectionProviderScopeEnum)
  scope: ConnectionProviderScope;

  @Field()
  allowMultipleConnections: boolean;

  logo: string | null;

  @Field()
  hasConnectionCheck: boolean;

  @Field(() => ApplicationConnectionProviderOAuthConfigDTO, { nullable: true })
  oauth: ApplicationConnectionProviderOAuthConfigDTO | null;
}
