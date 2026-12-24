import { Module, type OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express';
import { join, relative } from 'path';
import { isDefined } from 'twenty-shared/utils';

import { ClientConfigModule } from 'src/engine/core-modules/client-config/client-config.module';
import { WorkspaceDomainsModule } from 'src/engine/core-modules/domain/workspace-domains/workspace-domains.module';
import { DOCUMENT_CONTENT_SECURITY_POLICY_DIRECTIVES } from 'src/engine/core-modules/frontend/constants/document-content-security-policy-directives.constant';
import { FrontendService } from 'src/engine/core-modules/frontend/frontend.service';
import { isHashedFrontendAsset } from 'src/engine/core-modules/frontend/utils/is-hashed-frontend-asset.util';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [ClientConfigModule, WorkspaceDomainsModule, WorkspaceCacheModule],
  providers: [
    FrontendService,
    { provide: 'FRONTEND_PATH', useValue: join(__dirname, '../../../front') },
  ],
})
export class FrontendModule implements OnModuleInit {
  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly frontendService: FrontendService,
  ) {}

  onModuleInit() {
    const adapter = this.httpAdapterHost.httpAdapter;

    if (!this.frontendService.isEnabled || !isDefined(adapter)) {
      return;
    }

    const { frontPath } = this.frontendService;
    const serveStatic = express.static(frontPath, {
      index: false,
      redirect: false,
      setHeaders: (response, filePath) => {
        if (filePath.toLowerCase().endsWith('.html')) {
          response.setHeader('Cache-Control', 'no-store');
          response.setHeader('CDN-Cache-Control', 'no-store');
          response.setHeader('Cloudflare-CDN-Cache-Control', 'no-store');
          response.setHeader(
            'Content-Security-Policy',
            `frame-ancestors 'none'; ${DOCUMENT_CONTENT_SECURITY_POLICY_DIRECTIVES}`,
          );
          response.setHeader('X-Frame-Options', 'DENY');
        } else if (isHashedFrontendAsset(relative(frontPath, filePath))) {
          response.setHeader(
            'Cache-Control',
            'public, max-age=31536000, immutable',
          );
        }
      },
    });

    adapter.use((request: Request, response: Response, next: NextFunction) => {
      if (request.path === '/index.html') {
        next();

        return;
      }

      serveStatic(request, response, (error?: unknown) => {
        if (isDefined(error) && !response.headersSent) {
          response.setHeader('Cache-Control', 'no-store');
        }

        next(error);
      });
    });
    adapter.use(this.frontendService.serveDocument.bind(this.frontendService));
  }
}
