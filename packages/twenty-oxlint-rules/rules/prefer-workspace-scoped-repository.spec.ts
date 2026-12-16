import { RuleTester } from 'oxlint/plugins-dev';

import { rule, RULE_NAME } from './prefer-workspace-scoped-repository';

const ruleTester = new RuleTester();

ruleTester.run(RULE_NAME, rule, {
  valid: [
    {
      // Entity not on the blacklist — raw @InjectRepository is fine.
      code: `
        class WorkspaceService {
          constructor(
            @InjectRepository(WorkspaceEntity)
            private readonly workspaceRepository: Repository<WorkspaceEntity>,
          ) {}
        }
      `,
      filename: 'workspace.service.ts',
    },
    {
      // Blacklisted entity injected through the scoped wrapper.
      code: `
        class AgentTurnGraderService {
          constructor(
            @InjectWorkspaceScopedRepository(AgentTurnEntity)
            private readonly turnRepository: WorkspaceScopedRepository<AgentTurnEntity>,
          ) {}
        }
      `,
      filename: 'agent-turn-grader.service.ts',
    },
    {
      // Non-constructor methods with decorators must be ignored.
      code: `
        class Service {
          @SomeDecorator()
          doStuff() {}
        }
      `,
      filename: 'something.service.ts',
    },
  ],
  invalid: [
    {
      code: `
        class InboxService {
          constructor(
            @InjectRepository(InboxThreadEntity)
            private readonly threadRepository: Repository<InboxThreadEntity>,
          ) {}
        }
      `,
      filename: 'inbox.service.ts',
      errors: [
        {
          messageId: 'preferWorkspaceScopedRepository',
          data: { entityName: 'InboxThreadEntity' },
        },
      ],
    },
    {
      // Multiple blacklisted entities → multiple errors.
      code: `
        class InboxService {
          constructor(
            @InjectRepository(AgentTurnEntity)
            private readonly turnRepository: Repository<AgentTurnEntity>,
            @InjectRepository(InboxMessageEntity)
            private readonly messageRepository: Repository<InboxMessageEntity>,
          ) {}
        }
      `,
      filename: 'inbox.service.ts',
      errors: [
        {
          messageId: 'preferWorkspaceScopedRepository',
          data: { entityName: 'AgentTurnEntity' },
        },
        {
          messageId: 'preferWorkspaceScopedRepository',
          data: { entityName: 'InboxMessageEntity' },
        },
      ],
    },
    {
      // Application variables carry secrets per workspace: a raw repository
      // once let a caller overwrite another workspace's variable by id.
      code: `
        class ApplicationVariableEntityService {
          constructor(
            @InjectRepository(ApplicationVariableEntity)
            private readonly applicationVariableRepository: Repository<ApplicationVariableEntity>,
          ) {}
        }
      `,
      filename: 'application-variable.service.ts',
      errors: [
        {
          messageId: 'preferWorkspaceScopedRepository',
          data: { entityName: 'ApplicationVariableEntity' },
        },
      ],
    },
    {
      // Plain (non-parameter-property) constructor parameter with an
      // explicit assignment in the body. Must still be caught — the
      // rule should not depend on the TSParameterProperty shorthand.
      code: `
        class InboxService {
          private readonly threadRepository: Repository<InboxThreadEntity>;
          constructor(
            @InjectRepository(InboxThreadEntity)
            threadRepository: Repository<InboxThreadEntity>,
          ) {
            this.threadRepository = threadRepository;
          }
        }
      `,
      filename: 'inbox.service.ts',
      errors: [
        {
          messageId: 'preferWorkspaceScopedRepository',
          data: { entityName: 'InboxThreadEntity' },
        },
      ],
    },
  ],
});
