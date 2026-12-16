import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const query = vi.fn();
vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetMentorsQuery: (args: unknown, opts: unknown) => query(args, opts),
}));
vi.mock('next/navigation', () => ({
  useParams: () => ({ tenantKey: 'acme', mentorId: 'main' }),
}));
vi.mock('@/hooks/use-user', () => ({ useUsername: () => 'alice' }));

import { useAgentDirectory } from '@/hooks/use-agent-directory';

const listed = [
  { unique_id: 'a', name: 'Research', profile_image: 'https://img.test/a.png' },
];

const enrich = (enabled = true) =>
  renderHook(() => useAgentDirectory(enabled)).result.current;

describe('useAgentDirectory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    query.mockReturnValue({ data: { results: listed } });
  });

  it('fills in a name and picture the panel never stored', () => {
    expect(enrich()({ mentorId: 'a', minimized: false })).toStrictEqual({
      mentorId: 'a',
      name: 'Research',
      image: 'https://img.test/a.png',
      minimized: false,
    });
  });

  // What the panel stored wins, so it is never blank while this is in flight.
  it('keeps what the panel already knows', () => {
    const panel = {
      mentorId: 'a',
      name: 'My name',
      image: 'https://img.test/mine.png',
      minimized: false,
    };
    expect(enrich()(panel)).toStrictEqual(panel);
  });

  it('fills only the half that is missing', () => {
    expect(
      enrich()({ mentorId: 'a', name: 'My name', minimized: false }),
    ).toStrictEqual({
      mentorId: 'a',
      name: 'My name',
      image: 'https://img.test/a.png',
      minimized: false,
    });
  });

  it('leaves an agent the list does not have alone', () => {
    const panel = { mentorId: 'nope', minimized: false };
    expect(enrich()(panel)).toStrictEqual(panel);
  });

  it('leaves panels alone before the list arrives', () => {
    query.mockReturnValue({ data: undefined });
    const panel = { mentorId: 'a', minimized: false };
    expect(enrich()(panel)).toStrictEqual(panel);
  });

  // A chat with nothing open must not ask the platform for anything.
  it('asks for nothing until an agent is open', () => {
    enrich(false);
    expect(query).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ skip: true }),
    );
  });

  it('asks once an agent is open', () => {
    enrich(true);
    expect(query).toHaveBeenCalledWith(
      expect.objectContaining({ org: 'acme', username: 'alice' }),
      expect.objectContaining({ skip: false }),
    );
  });
});
