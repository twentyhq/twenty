import { Injectable, Logger } from '@nestjs/common';

import {
  type ReadResourceResult,
  type Resource,
  ResourceNotFoundError,
} from '@modelcontextprotocol/server';
import {
  type Skill,
  skillEntry,
} from '@modelcontextprotocol/server/ext/skills';
import { isDefined } from 'twenty-shared/utils';

import { MCP_SKILL_RESOURCE_URI_PREFIX } from 'src/engine/api/mcp/constants/mcp-skill-resource-uri-prefix.constant';
import { buildSkillMarkdown } from 'src/engine/api/mcp/utils/build-skill-markdown.util';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';
import { SkillService } from 'src/engine/metadata-modules/skill/skill.service';

const SKILL_MARKDOWN_FILE_NAME = 'SKILL.md';
const SKILL_MARKDOWN_MIME_TYPE = 'text/markdown';

type PublishableSkill = Pick<
  FlatSkill,
  'id' | 'name' | 'label' | 'description' | 'content'
>;

type PublishedSkill = {
  entry: Skill;
  markdown: string;
};

@Injectable()
export class McpSkillService {
  private readonly logger = new Logger(McpSkillService.name);

  constructor(private readonly skillService: SkillService) {}

  async listSkills(workspaceId: string): Promise<Skill[]> {
    const publishedSkills = await this.findPublishedSkills(workspaceId);

    return publishedSkills.map(({ entry }) => entry);
  }

  async findSkill({
    uri,
    workspaceId,
  }: {
    uri: string;
    workspaceId: string;
  }): Promise<Skill | undefined> {
    const publishedSkill = await this.findPublishedSkill({ uri, workspaceId });

    return publishedSkill?.entry;
  }

  async listSkillResources(workspaceId: string): Promise<Resource[]> {
    const publishedSkills = await this.findPublishedSkills(workspaceId);

    return publishedSkills.map(({ entry, markdown }) => ({
      uri: entry.uri,
      name: entry.frontmatter.name,
      description: entry.frontmatter.description,
      mimeType: SKILL_MARKDOWN_MIME_TYPE,
      size: Buffer.byteLength(markdown),
    }));
  }

  async readSkillFile({
    uri,
    workspaceId,
  }: {
    uri: string;
    workspaceId: string;
  }): Promise<ReadResourceResult> {
    const publishedSkill = await this.findPublishedSkill({ uri, workspaceId });

    if (!isDefined(publishedSkill)) {
      throw new ResourceNotFoundError(uri);
    }

    return {
      contents: [
        {
          uri: publishedSkill.entry.uri,
          mimeType: SKILL_MARKDOWN_MIME_TYPE,
          text: publishedSkill.markdown,
        },
      ],
    };
  }

  private async findPublishedSkill({
    uri,
    workspaceId,
  }: {
    uri: string;
    workspaceId: string;
  }): Promise<PublishedSkill | undefined> {
    const skillMarkdownSuffix = `/${SKILL_MARKDOWN_FILE_NAME}`;

    if (
      !uri.startsWith(MCP_SKILL_RESOURCE_URI_PREFIX) ||
      !uri.endsWith(skillMarkdownSuffix)
    ) {
      return undefined;
    }

    const [flatSkill] = await this.skillService.findFlatSkillsByNames(
      [
        uri.slice(
          MCP_SKILL_RESOURCE_URI_PREFIX.length,
          -skillMarkdownSuffix.length,
        ),
      ],
      workspaceId,
    );

    if (!isDefined(flatSkill)) {
      return undefined;
    }

    const publishedSkill = await this.publishSkill({ flatSkill, workspaceId });

    return publishedSkill?.entry.uri === uri ? publishedSkill : undefined;
  }

  private async findPublishedSkills(
    workspaceId: string,
  ): Promise<PublishedSkill[]> {
    const flatSkills = await this.skillService.findAllFlatSkills(workspaceId);

    const publishedSkills = await Promise.all(
      flatSkills.map((flatSkill) =>
        this.publishSkill({ flatSkill, workspaceId }),
      ),
    );

    return publishedSkills.filter(isDefined);
  }

  // The extension only accepts lowercase hyphenated names, which skills created in Twenty are not held to
  private async publishSkill({
    flatSkill,
    workspaceId,
  }: {
    flatSkill: PublishableSkill;
    workspaceId: string;
  }): Promise<PublishedSkill | undefined> {
    const markdown = buildSkillMarkdown(flatSkill);

    try {
      const entry = await skillEntry(flatSkill.name, {
        [SKILL_MARKDOWN_FILE_NAME]: markdown,
      });

      return { entry, markdown };
    } catch (error) {
      this.logger.warn(
        `Skill ${flatSkill.id} in workspace ${workspaceId} is not served over MCP: ${error instanceof Error ? error.message : String(error)}`,
      );

      return undefined;
    }
  }
}
