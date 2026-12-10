import { UseGuards, UsePipes } from '@nestjs/common';
import { Args, Query } from '@nestjs/graphql';

import { parseEmailDocument, parseJson } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { CompiledEmailDocumentHtmlDTO } from 'src/engine/core-modules/email/dtos/compiled-email-document-html.dto';
import { compileOutboundEmailContent } from 'src/engine/core-modules/email/utils/compile-outbound-email-content.util';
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
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: true,
      oauthClient: true,
      application: true,
    },
    requiredPermissionFlags: [],
  }),
)
@UsePipes(ResolverValidationPipe)
export class EmailDocumentResolver {
  // Variables stay as written ({{...}}), so the HTML can be edited and sent as a template.
  // The renderer's pretty print only breaks lines at existing whitespace, so the email reads the same.
  @Query(() => CompiledEmailDocumentHtmlDTO)
  async compileEmailDocumentHtml(
    @Args('body', { type: () => String }) body: string,
  ): Promise<CompiledEmailDocumentHtmlDTO> {
    const parseResult = parseEmailDocument(parseJson<unknown>(body));

    if (!parseResult.success) {
      throw new UserInputError(
        `Body is not an email document: ${parseResult.error}`,
      );
    }

    const { html } = await compileOutboundEmailContent(parseResult.document, {
      pretty: true,
    });

    return { html };
  }
}
