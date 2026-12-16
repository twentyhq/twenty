import { isNonEmptyString } from '@sniptt/guards';
import {
  applicationProposalSchema,
  type ApplicationProposal,
  type ProposedToolCall,
} from 'twenty-shared/ai';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

import { APPROVE_APPLICATION_PERMISSIONS_TOOL_NAME } from 'src/engine/core-modules/application/application-tools/tools/approve-application-permissions.tool';
import { INSTALL_APPLICATION_TOOL_NAME } from 'src/engine/core-modules/application/application-tools/tools/install-application.tool';
import { LIST_APPLICATIONS_TOOL_NAME } from 'src/engine/core-modules/application/application-tools/tools/list-applications.tool';
import { SEARCH_MARKETPLACE_TOOL_NAME } from 'src/engine/core-modules/application/application-tools/tools/search-marketplace.tool';
import { UNINSTALL_APPLICATION_TOOL_NAME } from 'src/engine/core-modules/application/application-tools/tools/uninstall-application.tool';
import { UPDATE_APPLICATION_VARIABLE_TOOL_NAME } from 'src/engine/core-modules/application/application-tools/tools/update-application-variable.tool';
import { type PausingToolCompletionContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/pausing-tool-completion-context.type';
import { type ProposedToolCallResolution } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/proposed-tool-call-resolution.type';

const ACTION_BY_TOOL_NAME: Record<string, ApplicationProposal['action']> = {
  [INSTALL_APPLICATION_TOOL_NAME]: 'install',
  [UNINSTALL_APPLICATION_TOOL_NAME]: 'uninstall',
  [UPDATE_APPLICATION_VARIABLE_TOOL_NAME]: 'updateVariable',
  [APPROVE_APPLICATION_PERMISSIONS_TOOL_NAME]: 'approvePermissions',
};

const applicationSummarySchema = applicationProposalSchema.omit({
  action: true,
  variable: true,
});

const marketplaceListingSchema = applicationSummarySchema.extend({
  isInstalled: z.boolean().optional(),
});

const installedApplicationSchema = applicationSummarySchema.extend({
  canBeUninstalled: z.boolean(),
  pendingPermissions: applicationProposalSchema.shape.role,
  variables: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      isSecret: z.boolean(),
      isPerUser: z.boolean(),
      value: z.string().optional(),
    }),
  ),
});

const readToolResult = async ({
  executeTool,
  toolName,
  toolArguments,
}: {
  executeTool: PausingToolCompletionContext['executeTool'];
  toolName: string;
  toolArguments: Record<string, unknown>;
}): Promise<{ result: Record<string, unknown> } | { error: string }> => {
  const toolOutput = await executeTool({ toolName, args: toolArguments });

  if (!toolOutput.success || !isPlainObject(toolOutput.result)) {
    return { error: toolOutput.error ?? toolOutput.message };
  }

  return { result: toolOutput.result };
};

// Read when proposed, so the person never approves a bare identifier
export const buildApplicationProposal = async ({
  baseProposal,
  executeTool,
}: {
  baseProposal: Omit<ProposedToolCall, 'template'>;
  executeTool: PausingToolCompletionContext['executeTool'];
}): Promise<ProposedToolCallResolution> => {
  const action = ACTION_BY_TOOL_NAME[baseProposal.toolName];
  const { universalIdentifier } = baseProposal.arguments;

  if (!isDefined(action)) {
    return { proposal: { ...baseProposal, template: 'generic' } };
  }

  if (!isNonEmptyString(universalIdentifier)) {
    return {
      error: 'arguments.universalIdentifier must identify the application.',
    };
  }

  if (action === 'install') {
    const read = await readToolResult({
      executeTool,
      toolName: SEARCH_MARKETPLACE_TOOL_NAME,
      toolArguments: { universalIdentifier },
    });

    if ('error' in read) {
      return read;
    }

    const [rawListing] = Array.isArray(read.result.listings)
      ? read.result.listings
      : [];
    const listing = marketplaceListingSchema.safeParse(rawListing);

    if (!listing.success) {
      return { error: 'Could not read this marketplace listing.' };
    }

    const { isInstalled, ...application } = listing.data;

    if (isInstalled) {
      return { error: 'This application is already installed.' };
    }

    return {
      proposal: {
        ...baseProposal,
        template: 'application',
        application: { ...application, action },
      },
    };
  }

  const read = await readToolResult({
    executeTool,
    toolName: LIST_APPLICATIONS_TOOL_NAME,
    toolArguments: { universalIdentifier },
  });

  if ('error' in read) {
    return read;
  }

  const [rawApplication] = Array.isArray(read.result.applications)
    ? read.result.applications
    : [];
  const installedApplication =
    installedApplicationSchema.safeParse(rawApplication);

  if (!installedApplication.success) {
    return {
      error:
        'No installed application has this identifier. Use list_applications.',
    };
  }

  const { variables, canBeUninstalled, pendingPermissions, ...application } =
    installedApplication.data;

  // the card shows only what is pending, so a recheck refuses once the request changed
  if (action === 'approvePermissions') {
    if (!isDefined(pendingPermissions)) {
      return { error: `${application.name} has no pending permissions.` };
    }

    if (baseProposal.arguments.version !== application.version) {
      return {
        error: `${application.name} is now at version ${application.version ?? 'unknown'}. Propose its current version.`,
      };
    }

    return {
      proposal: {
        ...baseProposal,
        template: 'application',
        application: { ...application, action, role: pendingPermissions },
      },
    };
  }

  if (action === 'uninstall') {
    if (!canBeUninstalled) {
      return { error: `${application.name} cannot be uninstalled.` };
    }

    return {
      proposal: {
        ...baseProposal,
        template: 'application',
        application: { ...application, action },
      },
    };
  }

  const { key, value } = baseProposal.arguments;
  const variable = variables.find(
    (applicationVariable) => applicationVariable.key === key,
  );

  if (!isDefined(variable)) {
    return { error: `${application.name} has no setting "${String(key)}".` };
  }

  // Proposing a secret would put it in the conversation the model reads back
  if (variable.isSecret || variable.isPerUser) {
    return {
      error: `${variable.label} cannot be set through the AI. Ask the user to fill it in on ${application.name}'s settings page${isDefined(application.settingsUrl) ? `: ${application.settingsUrl}` : ''}.`,
    };
  }

  if (typeof value !== 'string') {
    return { error: 'arguments.value must be a string.' };
  }

  return {
    proposal: {
      ...baseProposal,
      template: 'application',
      application: {
        ...application,
        action,
        variable: {
          key: variable.key,
          label: variable.label,
          currentValue: variable.value,
        },
      },
    },
  };
};
