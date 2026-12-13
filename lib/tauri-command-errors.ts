// The WebView runs the deployed web app, so it can face a desktop build that
// lacks a command or does not grant it. Release builds report
// "Command X not found" / "Command X not allowed by ACL"; debug builds report
// "X not allowed. Command not found" (or "Plugin not found").
const UNSUPPORTED =
  /Command \S+ (?:not found|not allowed by ACL)|\S+ not allowed\. (?:Command|Plugin) not found/;

export function isUnsupportedCommand(err: unknown): boolean {
  if (err == null) return false;
  const text = err instanceof Error ? err.message : String(err);
  return UNSUPPORTED.test(text);
}
