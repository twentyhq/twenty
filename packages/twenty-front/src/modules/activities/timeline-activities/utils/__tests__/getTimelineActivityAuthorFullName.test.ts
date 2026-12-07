import { getTimelineActivityAuthorFullName } from '@/activities/timeline-activities/utils/getTimelineActivityAuthorFullName';
import { FieldActorSource } from 'twenty-shared/types';

const CURRENT_WORKSPACE_MEMBER = { id: '123' };

describe('getTimelineActivityAuthorFullName', () => {
  it('should return "You" if the current workspace member is the author', () => {
    const result = getTimelineActivityAuthorFullName({
      event: {
        workspaceMember: {
          id: '123',
          name: { firstName: 'John', lastName: 'Doe' },
        },
      },
      currentWorkspaceMember: CURRENT_WORKSPACE_MEMBER,
    });

    expect(result).toBe('You');
  });

  it('should return the full name of the workspace member if they are not the current workspace member', () => {
    const result = getTimelineActivityAuthorFullName({
      event: {
        workspaceMember: {
          id: '456',
          name: { firstName: 'Jane', lastName: 'Smith' },
        },
      },
      currentWorkspaceMember: CURRENT_WORKSPACE_MEMBER,
    });

    expect(result).toBe('Jane Smith');
  });

  it('should return "Twenty" if the workspace member is not defined', () => {
    const result = getTimelineActivityAuthorFullName({
      event: {},
      currentWorkspaceMember: CURRENT_WORKSPACE_MEMBER,
    });

    expect(result).toBe('Twenty');
  });

  it('should return the actor name when a workflow wrote the record', () => {
    const result = getTimelineActivityAuthorFullName({
      event: {
        createdBy: {
          source: FieldActorSource.WORKFLOW,
          name: 'Enrich new companies',
          workspaceMemberId: null,
          context: { workflowId: '789' },
        },
      },
      currentWorkspaceMember: CURRENT_WORKSPACE_MEMBER,
    });

    expect(result).toBe('Enrich new companies');
  });

  it('should return "Twenty" for the default actor of older activities', () => {
    const result = getTimelineActivityAuthorFullName({
      event: {
        createdBy: {
          source: FieldActorSource.MANUAL,
          name: 'System',
          workspaceMemberId: null,
          context: {},
        },
      },
      currentWorkspaceMember: CURRENT_WORKSPACE_MEMBER,
    });

    expect(result).toBe('Twenty');
  });
});
