// Node web-streams throws this when a visitor leaves an agent page mid-load; harmless (iblai/iblai-platform#3112).
export const SERVER_IGNORED_ERRORS = [
  'controller[kState].transformAlgorithm is not a function',
];
