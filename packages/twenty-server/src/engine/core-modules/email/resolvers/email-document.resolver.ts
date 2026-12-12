import { msg } from '@lingui/core/macro';
import { UseGuards, UsePipes } from '@nestjs/common';
import { Args, Query } from '@nestjs/graphql';

import { parseEmailDocument, parseJson } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { CompiledEmailDocumentHtmlDTO } from 'src/engine/core-modules/email/dtos/compiled-email-document-html.dto';
import { compileEmailDocumentHtmlTemplate } from 'src/engine/core-modules/email/utils/compile-email-document-html-template.util';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

@MetadataResolver()
@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: false,
        workspaceAgnostic: false,
      },
      apiKey: false,
      oauthClient: false,
      application: false,
    },
    requiredPermissionFlags: [],
  }),
)
@UsePipes(ResolverValidationPipe)
export class EmailDocumentResolver {
  @Query(() => CompiledEmailDocumentHtmlDTO)
  async compileEmailDocumentHtml(
    @Args('body', { type: () => String }) body: string,
    @Args('shouldPrettify', {
      type: () => Boolean,
      nullable: true,
      defaultValue: false,
    })
    shouldPrettify: boolean,
  ): Promise<CompiledEmailDocumentHtmlDTO> {
    const parseResult = parseEmailDocument(parseJson<unknown>(body));

    if (!parseResult.success) {
      throw new UserInputError(
        `Body is not an email document: ${parseResult.error}`,
        { userFriendlyMessage: msg`This email can't be previewed.` },
      );
    }

    return {
      html: await compileEmailDocumentHtmlTemplate({
        document: parseResult.document,
        shouldPrettify,
      }),
    };
  }
}
