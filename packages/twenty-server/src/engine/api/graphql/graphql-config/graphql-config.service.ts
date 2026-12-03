import { Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { type GqlOptionsFactory } from '@nestjs/graphql';

import {
  type YogaDriverConfig,
  type YogaDriverServerContext,
} from '@graphql-yoga/nestjs';
import * as Sentry from '@sentry/node';
import GraphQLJSON from 'graphql-type-json';
import { ApiPath } from 'twenty-shared/types';

import { GRAPHQL_FIELD_RESOLVER_ENHANCERS } from 'src/engine/api/graphql/graphql-config/constants/graphql-field-resolver-enhancers.constant';
import { NodeEnvironment } from 'src/engine/core-modules/twenty-config/interfaces/node-environment.interface';

import { DirectExecutionService } from 'src/engine/api/graphql/direct-execution/direct-execution.service';
import { getWorkspaceGraphqlQueryComplexityLimits } from 'src/engine/api/graphql/graphql-config/utils/get-workspace-graphql-query-complexity-limits.util';
import { useDirectExecution } from 'src/engine/api/graphql/direct-execution/hooks/use-direct-execution.hook';
import { type FlatAuthContextUser } from 'src/engine/core-modules/auth/types/flat-auth-context-user.type';
import { CoreEngineModule } from 'src/engine/core-modules/core-engine.module';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { useSentryTracing } from 'src/engine/core-modules/exception-handler/hooks/use-sentry-tracing';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { useGraphQLErrorHandlerHook } from 'src/engine/core-modules/graphql/hooks/use-graphql-error-handler.hook';
import { useValidateGraphqlQueryComplexity } from 'src/engine/core-modules/graphql/hooks/use-validate-graphql-query-complexity.hook';
import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { DataloaderService } from 'src/engine/dataloaders/dataloader.service';
import { renderApolloPlayground } from 'src/engine/utils/render-apollo-playground.util';
import { ModulesModule } from 'src/modules/modules.module';

export interface GraphQLContext extends YogaDriverServerContext<'express'> {
  user?: FlatAuthContextUser;
  workspace?: FlatWorkspace;
}

@Injectable()
export class GraphQLConfigService implements GqlOptionsFactory<
  YogaDriverConfig<'express'>
> {
  constructor(
    private readonly exceptionHandlerService: ExceptionHandlerService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly moduleRef: ModuleRef,
    private readonly metricsService: MetricsService,
    private readonly dataloaderService: DataloaderService,
    private readonly i18nService: I18nService,
    private readonly directExecutionService: DirectExecutionService,
    private readonly featureFlagService: FeatureFlagService,
  ) {}

  createGqlOptions(): YogaDriverConfig {
    const isDebugMode =
      this.twentyConfigService.get('NODE_ENV') === NodeEnvironment.DEVELOPMENT;
    const plugins = [
      useDirectExecution({
        directExecutionService: this.directExecutionService,
        featureFlagService: this.featureFlagService,
        isProductionEnvironment:
          this.twentyConfigService.get('NODE_ENV') ===
          NodeEnvironment.PRODUCTION,
      }),
      useGraphQLErrorHandlerHook({
        metricsService: this.metricsService,
        exceptionHandlerService: this.exceptionHandlerService,
        i18nService: this.i18nService,
        twentyConfigService: this.twentyConfigService,
      }),
      useValidateGraphqlQueryComplexity(
        getWorkspaceGraphqlQueryComplexityLimits({
          maximumAllowedFields:
            this.twentyConfigService.get('GRAPHQL_MAX_FIELDS'),
          maximumAllowedRootResolvers: this.twentyConfigService.get(
            'GRAPHQL_MAX_ROOT_RESOLVERS',
          ),
        }),
      ),
    ];

    if (Sentry.isInitialized()) {
      plugins.push(useSentryTracing());
    }

    const config: YogaDriverConfig = {
      autoSchemaFile: true,
      include: [CoreEngineModule, ModulesModule],
      resolverSchemaScope: 'core',
      fieldResolverEnhancers: GRAPHQL_FIELD_RESOLVER_ENHANCERS,
      buildSchemaOptions: {},
      resolvers: { JSON: GraphQLJSON },
      plugins: plugins,
      path: `/${ApiPath.GraphQL}`,
      context: () => ({
        loaders: this.dataloaderService.createLoaders(),
      }),
    };

    if (isDebugMode) {
      config.renderGraphiQL = () => {
        return renderApolloPlayground();
      };
    }

    return config;
  }
}
