import { buildThreadMembersSection } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-thread-members-section.util';

const buildMembers = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    workspaceMemberId: `member-${index}`,
    name: `Member ${index}`,
  }));

describe('buildThreadMembersSection', () => {
  it('lists each member with their mention', () => {
    const section = buildThreadMembersSection({
      members: buildMembers(2),
      canMention: true,
    });

    expect(section).toContain('2 workspace members are in this conversation.');
    expect(section).toContain(
      '"mention":"[[record:workspaceMember:member-1:@Member 1]]"',
    );
    expect(section).toContain('A mention notifies that person');
    expect(section).not.toContain('more are not listed');
  });

  it('lists the first 20 and counts the rest', () => {
    const section = buildThreadMembersSection({
      members: buildMembers(27),
      canMention: true,
    });

    expect(section).toContain('"name":"Member 19"');
    expect(section).not.toContain('"name":"Member 20"');
    expect(section).toContain('7 more are not listed.');
  });

  it('lists the members without mentions when mentions are off', () => {
    const section = buildThreadMembersSection({
      members: buildMembers(2),
      canMention: false,
    });

    expect(section).toContain('"name":"Member 1"');
    expect(section).not.toContain('"mention"');
    expect(section).not.toContain('A mention notifies that person');
  });
});
