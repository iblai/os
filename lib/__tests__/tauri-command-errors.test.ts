import { describe, expect, it } from 'vitest';

import { isUnsupportedCommand } from '../tauri-command-errors';

describe('isUnsupportedCommand', () => {
  it.each([
    'Command save_chat_file not found',
    'Command check_foundry_status not allowed by ACL',
    'save_chat_file not allowed. Command not found',
    'opener.open_path not allowed. Plugin not found',
  ])('matches the string %s', (message) => {
    expect(isUnsupportedCommand(message)).toBe(true);
  });

  it('matches an Error by its message', () => {
    expect(
      isUnsupportedCommand(new Error('Command precache_app not found')),
    ).toBe(true);
  });

  it.each([
    'Could not save /x/chat.txt: denied',
    new Error('File not found'),
    new Error('network error'),
    null,
    undefined,
  ])('does not match %s', (err) => {
    expect(isUnsupportedCommand(err)).toBe(false);
  });
});
