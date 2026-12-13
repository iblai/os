'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { Code2, Folder, Info, Loader2, X } from 'lucide-react';
import { getAuthItem } from '@/lib/auth-storage';
import { localModelDisplayName } from '@iblai/iblai-js/web-containers';
import { useComposerToolPill } from '@iblai/iblai-js/web-containers/next';
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useMentorSettings } from '@/hooks/use-mentors/use-mentor-settings';
import { isTauriOfflineMode } from '@/hooks/use-tauri-offline';
import { config } from '@/lib/config';
import { coworkEnabled } from '@/lib/cowork-approvals';
import {
  LOCAL_LLM_ENABLED_KEY,
  LOCAL_LLM_MODEL_KEY,
} from '@/lib/local-llm-flags';
import { isUnsupportedCommand } from '@/lib/tauri-command-errors';
import { getUserOS } from '@/lib/utils';
import { isTauriMobile } from '@/types/tauri';
import type { OpencodeSkillSync } from '@/hooks/use-opencode-skill-sync';
import {
  AGENTS,
  AGENT_KEY,
  AGENT_LABELS,
  ENABLED_KEY,
  isAgent,
  readAgent,
  type CodeAgent,
} from './code-agents';
import {
  CodeApprovalsButton,
  PERMISSION_MODES,
  PERMISSION_MODE_ICONS,
  loadApprovalMode,
  seedApprovalMode,
  useApprovalMode,
  useOfferApprovals,
} from './code-approvals-button';
import { useApprovalModeChoice } from './use-approval-mode-choice';

const MODEL_KEY = 'ibl_coding_mode_model';
const FOLDER_CHOSEN_KEY = 'ibl_coding_mode_folder_chosen';
/** Mentor the composer is bound to — written by useOpencodeSkillSync. */
const MENTOR_KEY = 'ibl_coding_mode_mentor';
/** `check_code_agent_status`; `signed_in` null = the probe couldn't tell. */
interface CodeAgentStatus {
  installed: boolean;
  supported: boolean;
  signed_in?: boolean | null;
  account?: string | null;
  reason?: string | null;
  /** An install is in flight (the desktop's own at launch, or Install); the choice is refused meanwhile. */
  installing?: boolean;
  /** Why the last install failed, shown with Install to retry. */
  error?: string | null;
}

/**
 * On-device when Local Models is on with a model picked (what the nav bar shows
 * as in use, and what online chat routes on), or whenever the app is offline.
 */
function readLocalMode(): boolean {
  if (typeof window === 'undefined') return false;
  if (isTauriOfflineMode()) return true;
  return (
    localStorage.getItem(LOCAL_LLM_ENABLED_KEY) === 'true' &&
    !!localStorage.getItem(LOCAL_LLM_MODEL_KEY)
  );
}

interface LocalModelCheck {
  runtime: 'ollama' | 'foundry' | 'cloud';
  /** Prefixed spec to persist as the Code model, e.g. "ollama/qwen3:latest". */
  spec: string;
  model: string;
  running: boolean;
  /** null = unknown (Foundry publishes no capability metadata). */
  tools_supported: boolean | null;
  reason: string;
}

// Shared so concurrent callers await ONE dynamic import. Concurrent imports of the
// same module must not race: under vitest's module mocking, the loser can resolve to
// the unmocked alias and reject every call it carries.
let tauriCore: Promise<typeof import('@tauri-apps/api/core')> | undefined;

async function callTauri<T = unknown>(
  cmd: string,
  args?: Record<string, unknown>,
): Promise<T> {
  const { invoke } = await (tauriCore ??= import('@tauri-apps/api/core'));
  return invoke<T>(cmd, args);
}

/**
 * Resolve the cloud model Code should use — EXACTLY the top-left mentor LLM
 * (`<provider>/<name>`), with a `matched` flag from validating it against the
 * tenant's compat `/v1/models`. There is NO substitution: an unprovisioned model is
 * returned as-is (Code turns will fail on it), so a broken selection fails loudly
 * rather than silently running a different model.
 */
async function resolveCodingModel(
  provider: string,
  name: string,
): Promise<{ model: string; matched: boolean }> {
  const model = `${provider}/${name}`;
  try {
    const tenant = getAuthItem('tenant') || '';
    const token = getAuthItem('dm_token') || '';
    if (!tenant || !token) return { model, matched: false };
    const res = await fetch(
      `${config.dmUrl()}/api/ai-mentor/orgs/${tenant}/v1/models`,
      { headers: { Authorization: `Token ${token}` } },
    );
    if (!res.ok) return { model, matched: false };
    const json = await res.json();
    const ids: string[] = Array.isArray(json?.data)
      ? json.data.map((m: { id?: string }) => m?.id).filter(Boolean)
      : [];
    return { model, matched: ids.includes(model) };
  } catch {
    return { model, matched: false };
  }
}

/**
 * Code (agentic coding via opencode, Codex or Claude Code — the model key's
 * value picks the agent) control — the on/off toggle plus, on desktop, the
 * agent choice, the workspace folder selector and the phone-access host, and,
 * on Tauri mobile, the pairing form for connecting to that host. The SDK chat
 * transport reads `ibl_coding_mode_enabled` / `ibl_coding_mode_model` (and, on
 * mobile, `ibl_remote_code_ready`) from localStorage.
 *
 * The workspace is **per chat**: `sessionId` keys it, the Rust side generates a folder
 * on first use, and the picker overrides it for this chat only. A chat with no session
 * id yet has no workspace to show, which is why the commands are skipped below.
 */
export function CodingModeButton({
  sessionId,
  skillSync,
  approvalsSlot,
  compact = false,
}: {
  sessionId?: string;
  /** Skill sync state from useOpencodeSkillSync (mounted by the composer). */
  skillSync?: OpencodeSkillSync;
  /**
   * The spot first in the composer's right-hand action group, where the
   * approvals button renders; null renders none here.
   */
  approvalsSlot: HTMLElement | null;
  /** The composer row is too narrow for the pill's label (`useOverflowFit`). */
  compact?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [enabled, setEnabled] = useState(
    () =>
      typeof window !== 'undefined' &&
      localStorage.getItem(ENABLED_KEY) === 'true',
  );
  const [workspace, setWorkspace] = useState('');
  const [resolvedModel, setResolvedModel] = useState('');
  const [modelMatched, setModelMatched] = useState(false);
  // null = unknown (status not fetched yet); true = Code can't run here at all —
  // the sandboxed MAS build or an unsupported platform (Windows) — so it's hidden.
  const [sandboxed, setSandboxed] = useState<boolean | null>(null);
  // false = this Linux host has no bubblewrap (the child sandbox): Code stays
  // visible but disabled, with a hint, until bwrap is installed.
  const [sandboxReady, setSandboxReady] = useState(true);
  // Linux: name of the app that actually opens folders (the inode/directory
  // default, probed by the backend); null → generic "Open Folder" label.
  const [fileManager, setFileManager] = useState<string | null>(null);
  // Cowork's pill writes its key without an event, so read it as the popover opens.
  const [coworkOn, setCoworkOn] = useState(false);
  useEffect(() => {
    if (isOpen) setCoworkOn(coworkEnabled());
  }, [isOpen]);
  const permissionMode = useApprovalMode();
  // Tauri mobile: Code runs against a paired desktop's opencode server. The
  // pairing state gates everything; the SDK reads the mirrored localStorage
  // flag (ibl_remote_code_ready) at send time.
  const [mobile, setMobile] = useState(false);
  const [remoteHost, setRemoteHost] = useState<{
    configured: boolean;
    connected: boolean;
    url?: string;
    directory?: string;
  } | null>(null);
  const [hostUrl, setHostUrl] = useState('');
  const [hostPassword, setHostPassword] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState('');
  // iOS Local Network permission, which every socket to the desktop needs.
  // 'denied' replaces the pairing UI with the way to Settings; 'checking'
  // means the host is asking (the system prompt may be up right now).
  const [localNetwork, setLocalNetwork] = useState<
    'unknown' | 'checking' | 'granted' | 'denied' | 'undetermined'
  >('unknown');
  // Fullscreen QR scanner overlay (mobile). While true, the barcode-scanner
  // plugin shows the camera behind a transparent webview and the overlay
  // below renders the only visible UI — including the close button that was
  // missing (there was no way to leave the scanner without scanning).
  const [scanning, setScanning] = useState(false);
  // Desktop: the phone-access server (opencode serve) pairing info.
  const [phoneAccess, setPhoneAccess] = useState<{
    running: boolean;
    urls: string[];
    password?: string | null;
  } | null>(null);
  const [phoneAccessBusy, setPhoneAccessBusy] = useState(false);
  const [pairingQr, setPairingQr] = useState('');
  // null = picker closed; [] = open but empty/loading.
  const [folderList, setFolderList] = useState<
    { name: string; path: string }[] | null
  >(null);
  const [folderBusy, setFolderBusy] = useState(false);

  const t = useTranslations('chatInputFormCodingModeButton');
  const tCommon = useTranslations('common');

  const tenantKey =
    typeof window === 'undefined' ? '' : getAuthItem('tenant') || '';
  const mentorUniqueId =
    typeof window === 'undefined' ? '' : localStorage.getItem(MENTOR_KEY) || '';

  const { chooseMode, profileCodeMode } = useApprovalModeChoice();

  const { data: mentorSettings } = useMentorSettings();
  const llmProvider = mentorSettings?.llmProvider;
  const llmName = mentorSettings?.llmName;

  // Which agent runs Code turns. `agentStatus` stays empty until the backend
  // answers `check_code_agent_status`: the WebView runs the deployed web app,
  // so an older desktop binary without the agent commands must simply never
  // show the choice (the same rule Phone Access uses).
  const [agent, setAgent] = useState<CodeAgent>(readAgent);
  const [agentStatus, setAgentStatus] = useState<
    Partial<Record<CodeAgent, CodeAgentStatus>>
  >({});
  // One install or sign-in at a time (they share the managed runtime).
  const [agentBusy, setAgentBusy] = useState<CodeAgent | null>(null);
  // The installer's last line per agent — the launch-time install streams
  // too, and the user can switch selection while two run back to back.
  const [agentLog, setAgentLog] = useState<Partial<Record<CodeAgent, string>>>(
    {},
  );

  // An on-device model is active. Code supports these via Ollama / Foundry Local, but
  // only when the model can actually call tools. Kept in state and re-read on storage
  // changes — the user can flip Local Models while the app is open. Codex and
  // Claude Code bring their own model, so the on-device path is off while one
  // of them is chosen.
  const [localMode, setLocalMode] = useState(readLocalMode);
  const isLocal = localMode && agent === 'opencode';
  const [local, setLocal] = useState<LocalModelCheck | null>(null);
  const [localModelId, setLocalModelId] = useState(() =>
    typeof window === 'undefined'
      ? ''
      : localStorage.getItem(LOCAL_LLM_MODEL_KEY) || '',
  );
  // Named the way the model list shows it ("Qwen 3"), not by its raw id.
  const localModelName = localModelDisplayName(local?.model || localModelId);

  useEffect(() => {
    const sync = () => {
      setLocalMode(readLocalMode());
      setLocalModelId(localStorage.getItem(LOCAL_LLM_MODEL_KEY) || '');
      // The canvas split mounts a pill per composer: one left on after the
      // other switched Code off would keep offering the approvals button.
      setEnabled(localStorage.getItem(ENABLED_KEY) === 'true');
    };
    sync();
    window.addEventListener('storage', sync);
    // The app's useLocalStorage fans out same-tab writes on this custom event.
    window.addEventListener('local-storage', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('local-storage', sync);
    };
  }, [isOpen]);

  // opencode is agentic: without tool calling it can't edit files or run commands, so
  // it would look broken. Block on a definitive "no" (Ollama reports capabilities);
  // allow-with-warning when unknown (Foundry reports nothing).
  //
  // `unresolved` (the check hasn't answered yet) disables the switch but must NOT be
  // treated as a negative — clearing the persisted flag on a pending check would turn
  // Code off on every load in local mode.
  const localVerdictBad =
    isLocal && !!local && (!local.running || local.tools_supported === false);
  // On mobile the on-device model never drives Code (remote turns are
  // cloud-only), so the local-model verdict must not gate the switch there —
  // and the probe that produces it is a desktop-only command anyway.
  const blocked =
    !sandboxReady ||
    (isLocal && !mobile ? !local || localVerdictBad : false) ||
    (mobile && !remoteHost?.connected);

  /** Refresh the phone↔desktop pairing state and mirror it for the SDK. */
  const refreshRemoteHost = async () => {
    try {
      const h = await callTauri<{
        configured: boolean;
        connected: boolean;
        url?: string;
        directory?: string;
      }>('remote_code_get_host');
      setRemoteHost(h);
      const ready = !!h?.configured && !!h?.connected;
      localStorage.setItem('ibl_remote_code_ready', ready ? 'true' : 'false');
      window.dispatchEvent(new Event('local-storage'));
      // NOTE: deliberately no setWorkspace(h.directory) here — that's the
      // SERVER default (the shared phone project) and this probe resolves
      // late, clobbering the per-chat folder that refresh() just displayed.
    } catch {
      /* best-effort */
    }
  };

  useEffect(() => {
    if (!mobile) return;
    void refreshRemoteHost();
  }, [mobile, isOpen]);

  /**
   * Ask the host whether Local Network access is granted — raising the
   * system prompt when it was never answered. Asked afresh on every panel
   * open and every return to the app: the switch in Settings changes it
   * live in both directions. A host without the command (older build,
   * Android) counts as no verdict.
   */
  const checkLocalNetwork = async () => {
    setLocalNetwork((current) =>
      current === 'granted' ? current : 'checking',
    );
    try {
      const verdict = await callTauri<'granted' | 'denied' | 'undetermined'>(
        'local_network_status',
      );
      setLocalNetwork(verdict);
    } catch {
      setLocalNetwork('undetermined');
    }
  };

  useEffect(() => {
    if (!mobile || !isOpen) return;
    void checkLocalNetwork();
    // Back from the Settings app (where the switch lives): ask again, and
    // re-probe the desktop — access switched off makes it unreachable,
    // switched on makes it reachable again.
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      void checkLocalNetwork();
      void refreshRemoteHost();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [mobile, isOpen]);

  const openAppSettings = async () => {
    try {
      await callTauri('open_app_settings');
    } catch {
      /* best-effort */
    }
  };

  /**
   * Pair with the desktop. ONE host call carrying every candidate address:
   * the host probes them all at once and keeps probing for a while (iOS
   * fails the first local-network sockets while its permission prompt is
   * up), so a per-address loop here would only multiply that wait.
   * `urls` also lets the phone remember EVERY address this desktop
   * advertises and fail over when one stops answering.
   */
  const pairWith = async (
    urls: string[],
    password: string,
    mgmt?: string[],
  ) => {
    setConnecting(true);
    setConnectError('');
    try {
      // Callers never pass an empty list (the scan and manual paths both
      // guard), but if one did, '' makes the host answer "no address to
      // connect to" instead of failing on a missing argument.
      await callTauri('remote_code_set_host', {
        url: urls[0] ?? '',
        password,
        mgmt,
        urls,
      });
      setHostPassword('');
      await refreshRemoteHost();
    } catch (e) {
      setConnectError(e instanceof Error ? e.message : String(e));
    } finally {
      setConnecting(false);
    }
  };

  const connectToDesktop = () =>
    pairWith([hostUrl.trim()], hostPassword.trim());

  /** User closed the scanner — suppresses the scan() rejection that follows. */
  const scanCancelledRef = useRef(false);

  /** Scan the desktop's pairing QR (payload: `iblcode1:{"urls":[…],"password":…}`). */
  const scanPairingQr = async () => {
    setConnectError('');
    try {
      const scanner = await import('@tauri-apps/plugin-barcode-scanner');
      const perm = await scanner.checkPermissions();
      if (perm !== 'granted') {
        const asked = await scanner.requestPermissions();
        if (asked !== 'granted') {
          setConnectError(t('cameraDenied'));
          return;
        }
      }
      scanCancelledRef.current = false;
      setScanning(true);
      // The camera renders BEHIND the webview: this class blanks the page to
      // transparent and hides everything but the overlay (see globals.css).
      document.documentElement.classList.add('qr-scan-active');
      let content = '';
      try {
        // windowed: the webview stays up (transparent), so the overlay's
        // close button is usable — `windowed: false` hides the webview and
        // with it any way out of the scanner.
        const result = await scanner.scan({
          windowed: true,
          formats: [scanner.Format.QRCode],
        });
        content = result?.content ?? '';
      } finally {
        document.documentElement.classList.remove('qr-scan-active');
        setScanning(false);
      }
      if (!content.startsWith('iblcode1:')) {
        setConnectError(t('notAPairingCode'));
        return;
      }
      const payload = JSON.parse(content.slice('iblcode1:'.length)) as {
        urls?: string[];
        password?: string;
        mgmt?: string[];
      };
      const urls = (payload.urls ?? []).filter(Boolean);
      if (!urls.length || !payload.password) {
        setConnectError(t('notAPairingCode'));
        return;
      }
      await pairWith(urls, payload.password, payload.mgmt);
    } catch (e) {
      document.documentElement.classList.remove('qr-scan-active');
      setScanning(false);
      // Closing the scanner rejects the scan() promise — that is the user's
      // own action, not an error to surface.
      if (scanCancelledRef.current) return;
      // A dismissed scanner rejects too — show it small, not as a failure toast.
      setConnectError(e instanceof Error ? e.message : String(e));
    }
  };

  const cancelScan = async () => {
    scanCancelledRef.current = true;
    try {
      const scanner = await import('@tauri-apps/plugin-barcode-scanner');
      await scanner.cancel();
    } catch {
      /* the scan() promise settles either way */
    }
    document.documentElement.classList.remove('qr-scan-active');
    setScanning(false);
  };

  const openFolderPicker = async () => {
    setFolderBusy(true);
    try {
      const res = await callTauri<{
        workspaces?: { name: string; path: string }[];
      }>('remote_code_list_workspaces');
      setFolderList(res?.workspaces ?? []);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setFolderBusy(false);
    }
  };

  const chooseRemoteFolder = async (path: string) => {
    if (!sessionId) return;
    setFolderBusy(true);
    try {
      await callTauri('set_opencode_workspace', {
        sessionId,
        path,
        tenant: tenantKey || undefined,
        mentor: mentorUniqueId || undefined,
      });
      setWorkspace(path);
      setFolderList(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setFolderBusy(false);
    }
  };

  const newRemoteFolder = async () => {
    if (!sessionId) return;
    setFolderBusy(true);
    try {
      const dir = await callTauri<string>('new_opencode_workspace', {
        sessionId,
        tenant: tenantKey || undefined,
        mentor: mentorUniqueId || undefined,
      });
      if (dir) setWorkspace(dir);
      setFolderList(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setFolderBusy(false);
    }
  };

  const disconnectFromDesktop = async () => {
    try {
      await callTauri('remote_code_clear_host');
    } catch {
      /* best-effort */
    }
    await refreshRemoteHost();
  };

  // Desktop: phone access that was ON before the app restarted comes back up
  // by itself — otherwise every desktop restart silently bricks the paired
  // phones (their stored password stops matching a server that isn't there).
  // The enable needs the signed-in tenant + token; when they are not in
  // storage yet (auth still landing at launch) the restore WAITS for the
  // storage write instead of firing once, failing, and never retrying.
  const [authTick, setAuthTick] = useState(0);
  useEffect(() => {
    const bump = () => setAuthTick((t) => t + 1);
    window.addEventListener('local-storage', bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener('local-storage', bump);
      window.removeEventListener('storage', bump);
    };
  }, []);
  const phoneAccessRestoredRef = useRef(false);
  const pillTriggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (mobile || sandboxed !== false || phoneAccessRestoredRef.current) return;
    const tenant = localStorage.getItem('tenant') || '';
    const token = localStorage.getItem('dm_token') || '';
    if (!tenant || !token) return;
    let cancelled = false;
    void (async () => {
      try {
        const st = await callTauri<{ running: boolean; auto_enable?: boolean }>(
          'remote_code_status',
        );
        if (cancelled || !st?.auto_enable) return;
        await callTauri('remote_code_enable', { tenant, token });
        phoneAccessRestoredRef.current = true;
      } catch (e) {
        // Not silent: paired phones are down until this succeeds or the
        // user opens the popover and enables by hand.
        console.warn('[Code] phone access auto-restore failed:', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mobile, sandboxed, authTick]);

  // Desktop: load the phone-access server state whenever the popover opens.
  useEffect(() => {
    if (!isOpen || mobile || sandboxed !== false) return;
    let cancelled = false;
    void (async () => {
      try {
        const st = await callTauri<{
          running: boolean;
          urls: string[];
          password?: string | null;
        }>('remote_code_status');
        // Guard against a backend without the command (returns nothing).
        if (!cancelled && st && typeof st.running === 'boolean') {
          setPhoneAccess(st);
          if (st.running) {
            // Idempotent re-enable = refresh the held sign-in token. It
            // expires, and a stale one leaves phone turns silently retrying.
            void callTauri('remote_code_enable', {
              tenant: localStorage.getItem('tenant') || '',
              token: localStorage.getItem('dm_token') || '',
            }).catch(() => {});
          }
        }
      } catch {
        /* older backend: leave the section hidden */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, mobile, sandboxed]);

  // The pairing QR follows the server state: fetch when running, drop when not.
  useEffect(() => {
    if (mobile || !phoneAccess?.running) {
      setPairingQr('');
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const svg = await callTauri<string>('remote_code_pairing_qr');
        if (!cancelled && svg) setPairingQr(svg);
      } catch {
        /* QR is sugar; the address+password stay visible */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mobile, phoneAccess?.running]);

  const togglePhoneAccess = async () => {
    setPhoneAccessBusy(true);
    try {
      if (phoneAccess?.running) {
        await callTauri('remote_code_disable');
        setPhoneAccess({ running: false, urls: [] });
      } else {
        const st = await callTauri<{
          running: boolean;
          urls: string[];
          password?: string | null;
        }>('remote_code_enable', {
          tenant: localStorage.getItem('tenant') || '',
          token: localStorage.getItem('dm_token') || '',
        });
        setPhoneAccess(st);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setPhoneAccessBusy(false);
    }
  };

  const refresh = async () => {
    // Mobile mints/records folders keyed by mentor, so even an unsaved chat
    // (no session id yet) can show its real folder; desktop still needs the
    // id (its workspace map is chat-keyed).
    if (!sessionId && !mobile) return;
    try {
      const ws = await callTauri<string>('get_opencode_workspace', {
        sessionId: sessionId ?? '',
        tenant: tenantKey || undefined,
        mentor: mentorUniqueId || undefined,
      });
      setWorkspace(ws || '');
    } catch {
      /* best-effort */
    }
  };

  // `mobile` and the pairing state matter too: on a phone the folder is only
  // knowable once paired, and a QR pair while the popover is open must show
  // the folder Select/New act on rather than an empty line until reopen.
  const remoteConnected = !!remoteHost?.connected;
  useEffect(() => {
    if (isOpen) void refresh();
  }, [isOpen, sessionId, tenantKey, mentorUniqueId, mobile, remoteConnected]);

  useEffect(() => {
    void loadApprovalMode(() =>
      callTauri<string | null>('get_opencode_permission_mode'),
    );
  }, []);

  // Once: the PATCH in chooseMode refetches the profile, and seeding from that
  // copy again would only repeat what this machine already holds.
  const seededFromProfile = useRef(false);
  useEffect(() => {
    if (seededFromProfile.current || !profileCodeMode) return;
    seededFromProfile.current = true;
    const mode = profileCodeMode.permission_mode;
    if (mode !== 'auto' && mode !== 'manual') return;
    void seedApprovalMode(() =>
      callTauri('seed_opencode_permission_mode', { mode }),
    );
  }, [profileCodeMode]);

  // Force Code off whenever it can't run (runtime down, an on-device model with no
  // tool calling or none picked, or a Linux host missing bubblewrap) — the send
  // path (SDK) reads this flag, so clearing it routes back to normal chat instead
  // of failing every turn.
  useEffect(() => {
    // On mobile, an un-paired (or unreachable) desktop also forces Code off:
    // sends would fail every turn otherwise.
    const mobileDisconnected =
      mobile && remoteHost !== null && !remoteHost.connected;
    const noLocalModel =
      isLocal &&
      sandboxed === false &&
      !mobile &&
      !(localModelId || localStorage.getItem(LOCAL_LLM_MODEL_KEY));
    if (
      (localVerdictBad ||
        !sandboxReady ||
        mobileDisconnected ||
        noLocalModel) &&
      localStorage.getItem(ENABLED_KEY) === 'true'
    ) {
      localStorage.setItem(ENABLED_KEY, 'false');
      window.dispatchEvent(new Event('local-storage'));
      setEnabled(false);
    }
  }, [
    localVerdictBad,
    sandboxReady,
    mobile,
    remoteHost,
    isLocal,
    sandboxed,
    localModelId,
  ]);

  // On-device: ask the backend which runtime serves the selected local model and
  // whether it can drive Code. Rust auto-detects Ollama vs Foundry Local.
  useEffect(() => {
    if (!isLocal || sandboxed !== false || mobile) return;
    const model =
      localModelId || localStorage.getItem(LOCAL_LLM_MODEL_KEY) || '';
    // Nothing to check: the popover asks for a model instead.
    if (!model) {
      setLocal(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await callTauri<LocalModelCheck>('check_code_local_model', {
          model,
        });
        if (cancelled || !res) return;
        setLocal(res);
        // The prefixed spec is what routes the spawn to the local runtime.
        if (res.running && res.tools_supported !== false && res.spec) {
          localStorage.setItem(MODEL_KEY, res.spec);
          setResolvedModel(res.spec);
          setModelMatched(true);
        }
      } catch {
        /* best-effort */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLocal, sandboxed, enabled, isOpen, localModelId]);

  // Cloud: keep Code's model matched to the top-left mentor LLM (validated) whenever
  // it changes, while Code is on or the popover is open.
  useEffect(() => {
    if (
      isLocal ||
      agent !== 'opencode' ||
      (!enabled && !isOpen) ||
      !llmProvider ||
      !llmName
    )
      return;
    let cancelled = false;
    void (async () => {
      const { model, matched } = await resolveCodingModel(llmProvider, llmName);
      if (cancelled) return;
      localStorage.setItem(MODEL_KEY, model);
      setResolvedModel(model);
      setModelMatched(matched);
    })();
    return () => {
      cancelled = true;
    };
  }, [isLocal, agent, enabled, isOpen, llmProvider, llmName]);

  // Detect environments where Code can't run, once. The sandboxed (Mac App Store)
  // build and unsupported platforms (Windows) hide it entirely; a Linux host
  // missing bubblewrap keeps it visible but disabled until bwrap is installed.
  // Absent fields (an older backend) read as supported/ready.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (await isTauriMobile()) {
        // Mobile Code is real now — it runs on a paired desktop. Show the
        // control; the pairing state (below) gates whether it can turn on.
        if (!cancelled) {
          setMobile(true);
          setSandboxed(false);
        }
        return;
      }
      try {
        const st = await callTauri<{
          sandboxed?: boolean;
          supported?: boolean;
          sandbox_ready?: boolean;
          file_manager?: string | null;
        }>('check_opencode_status');
        if (cancelled) return;
        setSandboxed(!!st?.sandboxed || st?.supported === false);
        setSandboxReady(st?.sandbox_ready !== false);
        setFileManager(st?.file_manager ?? null);
      } catch {
        if (!cancelled) setSandboxed(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Default Code ON for logged-in desktop users (once). Respects an explicit prior
  // choice, skips the sandboxed build + on-device-model (blocked) case, and does NOT
  // prompt for a folder — the default workspace is used until the user changes it.
  useEffect(() => {
    // Mobile is opt-in: Code turns on only after the user pairs and flips it.
    if (sandboxed !== false || blocked || mobile) return;
    if (localStorage.getItem(ENABLED_KEY) !== null) return;
    const loggedIn = !!getAuthItem('tenant') && !!getAuthItem('dm_token');
    if (!loggedIn) return;
    localStorage.setItem(ENABLED_KEY, 'true');
    window.dispatchEvent(new Event('local-storage'));
    setEnabled(true);
    seedModel(agent);
    // Prep opencode in the background so the first turn is ready (best-effort),
    // and mint the platform key now rather than at first spawn.
    callTauri('install_opencode').catch(() => {});
    prewarmPlatformKey();
  }, [
    sandboxed,
    blocked,
    mobile,
    isLocal,
    agent,
    local?.spec,
    llmProvider,
    llmName,
  ]);

  // Native folder picker → persist via set_opencode_workspace (which mkdir -p's +
  // git init's the folder).
  const pickFolder = async () => {
    try {
      const { open } = await import('@tauri-apps/plugin-dialog');
      const selected = await open({
        directory: true,
        multiple: false,
        defaultPath: workspace || undefined,
        title: t('chooseFolderTitle'),
      });
      const path = typeof selected === 'string' ? selected : null;
      if (path && sessionId) {
        const saved = await callTauri<string>('set_opencode_workspace', {
          sessionId,
          path,
          tenant: tenantKey || undefined,
          mentor: mentorUniqueId || undefined,
        });
        setWorkspace(saved || path);
        localStorage.setItem(FOLDER_CHOSEN_KEY, 'true');
      }
    } catch (e) {
      console.error('[coding-mode] folder pick failed', e);
      toast.error(t('pickFolderFailed'));
    }
  };

  /**
   * Start this mentor over in an empty folder. The previous one stays on disk,
   * so this is undoable by pointing the picker back at it — no confirmation.
   */
  const startNewWorkspace = async () => {
    if (!sessionId) return;
    try {
      const created = await callTauri<string>('new_opencode_workspace', {
        sessionId,
        tenant: tenantKey || undefined,
        mentor: mentorUniqueId || undefined,
      });
      if (created) {
        setWorkspace(created);
        // A deliberate choice, so first-enable must not re-prompt for a folder.
        localStorage.setItem(FOLDER_CHOSEN_KEY, 'true');
      }
    } catch (e) {
      console.error('[coding-mode] new workspace failed', e);
      toast.error(t('newWorkspaceFailed'));
    }
  };

  /** Open the workspace itself in the system file manager. */
  const openWorkspace = async () => {
    if (!workspace) return;
    try {
      const { openPath } = await import('@tauri-apps/plugin-opener');
      await openPath(workspace);
    } catch (e) {
      // A denial here is a capability-scope problem (see the pinned entry in
      // src-tauri/capabilities/default.json) — surface it, don't shrug.
      console.error('[coding-mode] could not open workspace', e);
      toast.error(t('openFolderFailed'));
    }
  };

  // Mint (or reuse from settings.json) the platform API key the moment Code is
  // on — a child's env is fixed at spawn, so a key minted only at first-turn
  // time was routinely missing from the very session that needed it.
  // Best-effort: a learner who can't mint simply proceeds without it.
  const prewarmPlatformKey = () => {
    const tenant = getAuthItem('tenant');
    const token = getAuthItem('dm_token');
    if (!tenant || !token) return;
    callTauri('ensure_opencode_platform_key', { tenant, token }).catch((e) => {
      if (!isUnsupportedCommand(e)) {
        console.error('[coding-mode] platform key prewarm failed', e);
      }
    });
  };

  const openFolderLabel = () => {
    switch (typeof navigator === 'undefined' ? '' : getUserOS()) {
      case 'macOS':
        return t('openInFinder');
      case 'Windows':
        return t('openInExplorer');
      default:
        // Linux: name the probed inode/directory handler — that's what will
        // actually open. No default handler known → the generic label.
        return fileManager
          ? t('openInApp', { app: fileManager })
          : t('openFolder');
    }
  };

  /**
   * Seed the model key with what the choice implies: an agent's own default,
   * else the EXACT on-device spec / mentor LLM (no substitution, so the send
   * path never runs a model nobody picked).
   */
  const seedModel = (a: CodeAgent) => {
    const spec =
      a !== 'opencode'
        ? `${a}/default`
        : localMode
          ? local?.spec
          : llmProvider && llmName
            ? `${llmProvider}/${llmName}`
            : '';
    if (spec) localStorage.setItem(MODEL_KEY, spec);
  };

  const chooseAgent = (next: CodeAgent) => {
    setAgent(next);
    localStorage.setItem(AGENT_KEY, next);
    // Never leave turns on an agent while the platform model is still
    // unknown: clear first, then seed what is known right now.
    localStorage.removeItem(MODEL_KEY);
    seedModel(next);
    window.dispatchEvent(new Event('local-storage'));
  };

  const checkAgent = async (a: CodeAgent) => {
    try {
      const st = await callTauri<CodeAgentStatus>('check_code_agent_status', {
        backend: a,
      });
      if (st) setAgentStatus((prev) => ({ ...prev, [a]: st }));
    } catch {
      /* older desktop build: the choice stays hidden */
    }
  };

  // Both agents on every open (cheap local checks; the sign-in probe runs
  // only when installed). No polling: while the popover is open the desktop
  // pushes what changes — installer progress lines (the launch-time install
  // included) and one `code-agent:changed` per finished install, which
  // re-reads that agent; install, sign-in and Check Again re-read their own.
  useEffect(() => {
    if (!isOpen || mobile || sandboxed !== false) return;
    void checkAgent('codex');
    void checkAgent('claude');
    let disposed = false;
    const unlisten: Array<() => void> = [];
    void (async () => {
      const { listen } = await import('@tauri-apps/api/event');
      const offLog = await listen<{
        message?: string;
        source?: string;
        backend?: string;
      }>('model:installation-log', (e) => {
        const b = e.payload?.backend;
        if (e.payload?.source !== 'code-agent' || !isAgent(b)) return;
        setAgentLog((prev) => ({ ...prev, [b]: e.payload.message ?? '' }));
      });
      const offChanged = await listen<{ backend?: string }>(
        'code-agent:changed',
        (e) => {
          const b = e.payload?.backend;
          if (!isAgent(b)) return;
          setAgentLog((prev) => ({ ...prev, [b]: '' }));
          void checkAgent(b);
        },
      );
      if (disposed) {
        offLog();
        offChanged();
        return;
      }
      unlisten.push(offLog, offChanged);
    })();
    return () => {
      disposed = true;
      unlisten.forEach((off) => off());
    };
  }, [isOpen, mobile, sandboxed]);

  /**
   * Install the managed runtime + adapter — the retry after a failed
   * launch-time install. Progress arrives through the popover's own listener
   * above.
   */
  const installAgent = async () => {
    const a = agent;
    setAgentBusy(a);
    try {
      await callTauri('install_code_agent', { backend: a });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setAgentLog((prev) => ({ ...prev, [a]: '' }));
      setAgentBusy(null);
      void checkAgent(a);
    }
  };

  const toggle = async (next: boolean) => {
    if (blocked) return; // can't enable Code while a local model is active
    setEnabled(next);
    localStorage.setItem(ENABLED_KEY, next ? 'true' : 'false');
    // Plain setItem doesn't notify the same tab — fan out on the app's custom
    // event so the skill-sync hook starts (or idles) the moment Code flips.
    window.dispatchEvent(new Event('local-storage'));
    if (!next) return;
    // Seed the model with the EXACT current selection (no default) so the send path
    // never substitutes; the resolve effects then flag whether it's actually usable.
    seedModel(agent);
    // Mobile: the workspace, the opencode install, and the platform key all
    // live on the paired desktop — none of the desktop prep below applies
    // (the folder picker in particular would just fail on a phone).
    if (mobile) {
      void refresh();
      return;
    }
    // First enable → force a deliberate folder choice immediately.
    if (!localStorage.getItem(FOLDER_CHOSEN_KEY)) {
      await pickFolder();
    }
    // Prep the coding agent (download + config + git-init the workspace), best-effort,
    // and mint the platform key now rather than at first spawn.
    prewarmPlatformKey();
    try {
      await callTauri('install_opencode');
    } catch (e) {
      console.error('[coding-mode] install failed', e);
    }
    void refresh();
  };

  const active = enabled || isOpen;
  // The pill's spinner covers SKILLS loading (mentor sync + vibe fetch), never
  // the opencode binary install — skills are what the next turn would miss.
  const skillsLoading = enabled && skillSync?.state === 'syncing';

  // The selected agent's status line. `undefined` for ibl.ai (no line), else
  // what the agent still needs: install, its own sign-in (Codex in the ChatGPT
  // app, Claude Code in a terminal — the app has none of its own), the reason
  // the desktop couldn't check the sign-in (with Check Again — never "Ready"
  // on a probe that crashed), or nothing (ready).
  const agentSt = agentStatus[agent];
  // ibl.ai always; an agent this computer can't run (macOS below Node's floor) is left out.
  const shownAgents = AGENTS.filter(
    (a) => a === 'opencode' || agentStatus[a]?.supported !== false,
  );
  const agentWorking = agentBusy === agent || !!agentSt?.installing;
  const signInUnknown =
    !!agentSt?.installed && agentSt.signed_in == null && !!agentSt.reason;
  const agentNext =
    !agentSt?.supported ||
    (agentSt.installed && agentSt.signed_in !== false && !signInUnknown)
      ? null
      : !agentSt.installed
        ? {
            text: agentWorking
              ? agentLog[agent] || t('agentInstalling')
              : agentSt.error || t('agentNotInstalled'),
            // Nothing to click while the desktop installs it by itself: the
            // line just follows the progress. Install is the retry.
            label: agentSt.installing ? null : t('agentInstall'),
            run: installAgent,
          }
        : {
            text: signInUnknown
              ? agentSt.reason
              : t.rich(
                  agent === 'claude'
                    ? 'agentSignedOutClaude'
                    : 'agentSignedOutCodex',
                  {
                    code: (chunks) => (
                      <code className="font-mono">{chunks}</code>
                    ),
                  },
                ),
            label: t('agentCheckAgain'),
            run: () => checkAgent(agent),
          };

  const codeOn = !sandboxed && enabled && !blocked;
  useOfferApprovals(codeOn);
  const { showName } = useComposerToolPill(codeOn);

  const showX = codeOn || isOpen;
  // With the popover closed the x waits for a hover (or keyboard focus), so
  // at rest the pill reads like Cowork's; touch screens can't hover, so
  // there it stays.
  const xOnHover = !isOpen;
  const revealX =
    'group-hover:flex group-focus-within:flex [@media(hover:none)]:flex';
  const dismissFromX = (e: MouseEvent<HTMLButtonElement>) => {
    if (codeOn) void toggle(false);
    setIsOpen(false);
    // From the keyboard only (a click with no pointer): the x goes away with
    // this, and focus would fall back to the page. A tap must not, or the
    // pill's tooltip opens on focus and, on a touch screen, stays up.
    if (e.detail === 0) pillTriggerRef.current?.focus();
  };

  // Hidden where opencode can never be spawned: the sandboxed Mac App Store build
  // and unsupported platforms (Windows). (Desktop-only gating happens in the parent,
  // which won't mount this outside Tauri.)
  if (sandboxed) return null;

  return (
    <>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        {/* The x is the pill's sibling, not its child: the shared Button sets
            pointer-events: none on every svg inside it, so a tap on an x
            inside the pill reached the pill and opened the popover. */}
        <PopoverAnchor asChild>
          <span
            data-testid="code-pill"
            // The hover colours the ghost Button gave the whole pill before
            // the x moved out of it.
            className={`group hover:text-accent-foreground dark:hover:bg-accent/50 flex h-8 items-center rounded-lg text-sm transition-all duration-200 ${
              active
                ? 'hover:bg-accent border border-[#D0E0FF] bg-[#F5F8FF] text-[#38A1E5]'
                : 'text-gray-600 hover:border hover:border-[#D0E0FF] hover:bg-[#F5F8FF]'
            }`}
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <Button
                    ref={pillTriggerRef}
                    variant="ghost"
                    size="sm"
                    type="button"
                    aria-busy={skillsLoading}
                    // Only from a closed popover: switching Code off in it and then
                    // tapping the pill to put it away must not turn Code back on.
                    // Only once the platform is known, too: until then a phone
                    // would take the desktop's folder choice.
                    onClick={() => {
                      if (!isOpen && !codeOn && sandboxed === false) {
                        void toggle(true);
                      }
                    }}
                    className={`flex h-full items-center gap-1.5 rounded-lg bg-transparent pl-2 text-sm text-inherit hover:bg-transparent hover:text-inherit dark:hover:bg-transparent ${
                      !showX
                        ? 'pr-2'
                        : xOnHover
                          ? 'pr-2 group-focus-within:pr-0 group-hover:pr-0 [@media(hover:none)]:pr-0'
                          : 'pr-0'
                    }`}
                  >
                    <span
                      className={active ? 'text-[#38A1E5]' : 'text-gray-600'}
                    >
                      {skillsLoading ? (
                        <Loader2
                          data-testid="code-skills-loading"
                          className="h-4 w-4 animate-spin"
                        />
                      ) : (
                        <Code2 className="h-4 w-4" />
                      )}
                    </span>
                    {/* Icon-only while off on narrow rows, so the pill never
                        pushes Send off-screen; an open popover always names it. */}
                    <span
                      className={
                        compact
                          ? 'hidden'
                          : !showName && !isOpen
                            ? 'sr-only'
                            : active
                              ? undefined
                              : 'max-[520px]:hidden'
                      }
                    >
                      {t('code')}
                    </span>
                  </Button>
                </PopoverTrigger>
              </TooltipTrigger>
              {!isOpen && (
                <TooltipContent className="ibl-tooltip-content">
                  {t('tooltip')}
                </TooltipContent>
              )}
            </Tooltip>
            {showX && (
              <button
                type="button"
                aria-label={codeOn ? t('turnOffCode') : tCommon('close')}
                data-testid="code-pill-x"
                className={`focus-visible:ring-ring/50 h-full cursor-pointer items-center rounded-r-lg pr-2 pl-1.5 outline-none focus-visible:ring-[3px] ${
                  xOnHover ? `hidden ${revealX}` : 'flex'
                }`}
                // A tap must not focus the x; the keyboard still reaches it.
                onMouseDown={(e) => e.preventDefault()}
                onClick={dismissFromX}
              >
                <X className="h-3 w-3 shrink-0" aria-hidden="true" />
              </button>
            )}
          </span>
        </PopoverAnchor>
        <PopoverContent
          align="start"
          collisionPadding={8}
          // Capped to the room Radix reports on its side; only the body
          // scrolls, so the Code switch stays in view.
          className="flex max-h-[var(--radix-popover-content-available-height)] w-96 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-lg border border-gray-200 bg-white p-0 shadow-xl"
        >
          <div
            data-testid="code-popover-header"
            className="flex shrink-0 items-center justify-between px-4 pt-4"
          >
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-[#38A1E5]" />
              <span className="text-sm font-medium text-gray-900">
                {t('code')}
              </span>
            </div>
            <Switch
              checked={enabled && !blocked}
              disabled={blocked}
              onCheckedChange={toggle}
            />
          </div>
          <div
            data-testid="code-popover-body"
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4"
          >
            <p className="mt-1 text-xs text-gray-500">{t('description')}</p>

            {/* Only the states that need acting on. Which model Code uses is already the
            mentor LLM shown in the top-left, so repeating it here was noise — but a
            model that will FAIL every turn still has to say so. A missing bwrap
            outranks the model states: nothing can spawn until it's installed. */}
            {!sandboxReady ? (
              <div
                data-testid="code-sandbox-missing"
                className="mt-2 flex items-start gap-1.5 text-[11px] text-gray-400"
              >
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{t('sandboxMissing')}</span>
              </div>
            ) : isLocal && blocked ? (
              <div
                data-testid="code-local-model-warning"
                className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-700"
              >
                {!localModelId ? (
                  t('pickLocalModel')
                ) : local?.tools_supported === false ? (
                  <>
                    {t('localModelCantEdit', { model: localModelName })}
                    {t('tryToolCapableModel')}
                  </>
                ) : (
                  local?.reason || t('checkingLocalModel')
                )}
              </div>
            ) : isLocal ? (
              <div className="mt-2 text-[11px] text-gray-400">
                <div>{t('firstRunSlow')}</div>
                {local?.tools_supported === null && (
                  <div className="mt-1 text-amber-600">
                    {t('localModelUnknown', { model: localModelName })}
                  </div>
                )}
              </div>
            ) : agent === 'opencode' && resolvedModel && !modelMatched ? (
              <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-700">
                <span className="font-mono">{resolvedModel}</span>{' '}
                {t('modelUnavailable')}
              </div>
            ) : null}

            {/* Approvals. A quiet segmented pair rather than a second Switch: the
            two modes have names worth showing, and this row must not compete
            with the on/off control above it. */}
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-gray-600">
                {t('permissionModeLabel')}
              </span>
              <div
                role="radiogroup"
                aria-label={t('permissionModeLabel')}
                className="flex items-center gap-0.5 rounded-md border border-gray-200 p-0.5"
              >
                {PERMISSION_MODES.map((mode) => {
                  const ModeIcon = PERMISSION_MODE_ICONS[mode];
                  return (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={permissionMode === mode}
                      onClick={() => void chooseMode(mode)}
                      className={`flex h-6 items-center gap-1 rounded px-2 text-[11px] transition-colors ${
                        permissionMode === mode
                          ? 'bg-gray-100 text-gray-900'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      <ModeIcon className="h-3 w-3" aria-hidden="true" />
                      {mode === 'manual'
                        ? t('permissionModeManual')
                        : t('permissionModeAuto')}
                    </button>
                  );
                })}
              </div>
            </div>
            <p
              data-testid={
                permissionMode === 'auto'
                  ? 'code-auto-mode-hint'
                  : 'code-manual-mode-hint'
              }
              className="mt-1 text-[11px] text-gray-400"
            >
              {permissionMode === 'auto'
                ? t('permissionModeAutoHint')
                : t('permissionModeManualHint')}
              {permissionMode === 'auto' && coworkOn && (
                <> {t('permissionModeAutoCoworkHint')}</>
              )}
            </p>

            {/* Agent: the same quiet segmented control as Approvals, and only
            once the backend has answered for at least one agent this computer
            can run (never on phones, never on a desktop build without the
            commands, never below the agents' macOS). */}
            {shownAgents.some((a) => a !== 'opencode' && agentStatus[a]) && (
              <>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-600">
                    {t('agentLabel')}
                  </span>
                  <div
                    role="radiogroup"
                    aria-label={t('agentLabel')}
                    className="flex items-center gap-0.5 rounded-md border border-gray-200 p-0.5"
                  >
                    {/* An agent the desktop is still installing (it does that
                      by itself at launch) spins and can't be chosen; ibl.ai
                      and any finished agent stay selectable. */}
                    {shownAgents.map((a) => (
                      <button
                        key={a}
                        type="button"
                        role="radio"
                        aria-checked={agent === a}
                        aria-busy={agentStatus[a]?.installing || undefined}
                        disabled={agentStatus[a]?.installing}
                        onClick={() => chooseAgent(a)}
                        className={`inline-flex h-6 items-center gap-1 rounded px-2 text-[11px] transition-colors disabled:cursor-default ${
                          agent === a
                            ? 'bg-gray-100 text-gray-900'
                            : 'text-gray-500 hover:text-gray-700'
                        }`}
                      >
                        {agentStatus[a]?.installing && (
                          <Loader2
                            aria-hidden
                            className="h-3 w-3 shrink-0 animate-spin"
                          />
                        )}
                        {AGENT_LABELS[a]}
                      </button>
                    ))}
                  </div>
                </div>
                {agentSt && (
                  <div
                    data-testid="code-agent-status"
                    className="mt-1 flex items-center justify-between gap-2 text-[11px] text-gray-400"
                  >
                    {!agentSt.supported ? (
                      <span>{agentSt.reason || t('agentUnsupported')}</span>
                    ) : agentNext ? (
                      <>
                        <span className="min-w-0">{agentNext.text}</span>
                        {agentNext.label && (
                          <Button
                            variant="outline"
                            size="sm"
                            type="button"
                            className="h-6 shrink-0 px-2 text-[11px]"
                            disabled={agentBusy !== null}
                            onClick={() => void agentNext.run()}
                          >
                            {agentNext.label}
                          </Button>
                        )}
                      </>
                    ) : (
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span
                          aria-hidden
                          className="h-1.5 w-1.5 shrink-0 rounded-full bg-gray-300"
                        />
                        <span className="truncate">
                          {agentSt.account || t('agentReady')}
                        </span>
                      </span>
                    )}
                  </div>
                )}
              </>
            )}

            {mobile ? (
              /* Phone: Code runs on a paired desktop. This section IS the
              workspace story here — connect, see the folder, disconnect. */
              <div
                data-testid="code-remote-host"
                className="mt-3 rounded-md border border-gray-200 p-3"
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-600">
                  <Folder className="h-3.5 w-3.5" />
                  {t('connectTitle')}
                </div>
                {remoteHost?.configured && remoteHost.connected ? (
                  <>
                    <div className="mt-2 text-xs text-gray-600">
                      {t('connectedTo')}
                    </div>
                    <div className="mt-1 font-mono text-xs break-all text-gray-800">
                      {remoteHost.url}
                    </div>
                    <div className="mt-2 text-xs text-gray-600">
                      {t('workspace')}
                    </div>
                    <div
                      data-testid="code-remote-workspace"
                      className="mt-1 font-mono text-[11px] break-all text-gray-800"
                    >
                      {workspace || '—'}
                    </div>
                    {folderList !== null && (
                      <div
                        data-testid="code-remote-folder-list"
                        className="mt-2 max-h-40 overflow-y-auto rounded-md border border-gray-200"
                      >
                        {folderList.length === 0 ? (
                          <div className="p-2 text-[11px] text-gray-400">—</div>
                        ) : (
                          folderList.map((f) => (
                            <button
                              key={f.path}
                              type="button"
                              className="block w-full truncate px-2 py-1.5 text-left font-mono text-[11px] text-gray-700 hover:bg-gray-50"
                              disabled={folderBusy}
                              onClick={() => void chooseRemoteFolder(f.path)}
                            >
                              {f.name}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                    <div className="mt-3 flex flex-col gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        type="button"
                        data-testid="code-remote-select-folder"
                        className="h-7 w-full text-xs"
                        disabled={folderBusy || !sessionId}
                        onClick={() =>
                          folderList === null
                            ? void openFolderPicker()
                            : setFolderList(null)
                        }
                      >
                        {t('selectWorkspace')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        type="button"
                        data-testid="code-remote-new-folder"
                        className="h-7 w-full text-xs"
                        disabled={folderBusy || !sessionId}
                        onClick={() => void newRemoteFolder()}
                      >
                        {t('newWorkspace')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        type="button"
                        className="h-7 w-full text-xs"
                        onClick={() => void disconnectFromDesktop()}
                      >
                        {t('disconnect')}
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-[11px] text-gray-500">
                      {t('connectHint')}
                    </p>
                    {remoteHost?.configured &&
                      !remoteHost.connected &&
                      localNetwork !== 'denied' && (
                        <p
                          data-testid="code-remote-unreachable"
                          className="mt-1 text-[11px] text-amber-600"
                        >
                          {t('desktopUnreachable')}
                        </p>
                      )}
                    {localNetwork === 'denied' ? (
                      // No pairing can work without Local Network access, so
                      // the scan and the fields are pointless: say why, and
                      // put the one useful action in their place.
                      <>
                        <p
                          data-testid="code-local-network-denied"
                          className="mt-1 text-[11px] text-amber-600"
                        >
                          {t('localNetworkDenied')}
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          type="button"
                          data-testid="code-open-app-settings"
                          className="mt-2 h-8 w-full text-xs"
                          onClick={() => void openAppSettings()}
                        >
                          {t('openSettings')}
                        </Button>
                      </>
                    ) : (
                      <>
                        {localNetwork === 'checking' && (
                          <p
                            data-testid="code-local-network-checking"
                            className="mt-1 text-[11px] text-gray-500"
                          >
                            {t('localNetworkChecking')}
                          </p>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          type="button"
                          data-testid="code-remote-scan"
                          className="mt-2 h-8 w-full text-xs"
                          disabled={connecting || localNetwork === 'checking'}
                          onClick={() => void scanPairingQr()}
                        >
                          {t('scanQr')}
                        </Button>
                        <p className="mt-2 text-center text-[10px] text-gray-400">
                          {t('orTypeManually')}
                        </p>
                        <input
                          data-testid="code-remote-url"
                          className="mt-2 h-8 w-full rounded-md border border-gray-200 px-2 font-mono text-xs"
                          placeholder="http://192.168.0.10:4096"
                          value={hostUrl}
                          onChange={(e) => setHostUrl(e.target.value)}
                          autoCapitalize="none"
                          autoCorrect="off"
                        />
                        <input
                          data-testid="code-remote-password"
                          className="mt-2 h-8 w-full rounded-md border border-gray-200 px-2 font-mono text-xs"
                          placeholder={t('hostPasswordLabel')}
                          type="password"
                          value={hostPassword}
                          onChange={(e) => setHostPassword(e.target.value)}
                        />
                        {connectError && (
                          <p className="mt-1 text-[11px] break-all text-red-600">
                            {connectError}
                          </p>
                        )}
                        {connecting && (
                          <p
                            data-testid="code-remote-connecting-hint"
                            className="mt-1 text-[11px] text-gray-500"
                          >
                            {t('localNetworkHint')}
                          </p>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          type="button"
                          className="mt-2 h-7 w-full text-xs"
                          disabled={
                            connecting ||
                            localNetwork === 'checking' ||
                            !hostUrl.trim() ||
                            !hostPassword
                          }
                          onClick={() => void connectToDesktop()}
                        >
                          {connecting ? t('connecting') : t('connect')}
                        </Button>
                      </>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="mt-3 rounded-md border border-gray-200 p-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-600">
                  <Folder className="h-3.5 w-3.5" />
                  {t('workspace')}
                </div>
                <div className="mt-2 font-mono text-xs break-all text-gray-800">
                  {workspace || '—'}
                </div>
                {/* Stacked full-width so all three stay the same size in every
              locale — the es/fr labels don't fit equal columns in one row. */}
                <div className="mt-3 flex flex-col gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    type="button"
                    className="h-7 w-full text-xs"
                    disabled={!workspace}
                    onClick={openWorkspace}
                  >
                    {openFolderLabel()}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    type="button"
                    className="h-7 w-full text-xs"
                    onClick={pickFolder}
                  >
                    {t('selectWorkspace')}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    type="button"
                    className="h-7 w-full text-xs"
                    disabled={!sessionId}
                    onClick={startNewWorkspace}
                  >
                    {t('newWorkspace')}
                  </Button>
                </div>
              </div>
            )}

            {/* Desktop: let a phone pair with this machine. Hidden until the
            backend answers (older backends don't have the commands). */}
            {!mobile && phoneAccess !== null && (
              <div
                data-testid="code-phone-access"
                className="mt-3 rounded-md border border-gray-200 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-600">
                    {t('phoneAccess')}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    type="button"
                    className="h-6 px-2 text-[11px]"
                    disabled={phoneAccessBusy}
                    onClick={() => void togglePhoneAccess()}
                  >
                    {phoneAccess.running
                      ? t('phoneAccessDisable')
                      : t('phoneAccessEnable')}
                  </Button>
                </div>
                {phoneAccess.running ? (
                  <div className="mt-2 space-y-1">
                    {pairingQr && (
                      <div className="flex justify-center py-1">
                        <img
                          data-testid="code-pairing-qr"
                          alt={t('phoneAccess')}
                          className="h-40 w-40 rounded bg-white"
                          src={`data:image/svg+xml;utf8,${encodeURIComponent(pairingQr)}`}
                        />
                      </div>
                    )}
                    <div className="text-[11px] text-gray-500">
                      {t('phoneAccessAddress')}
                    </div>
                    <div className="font-mono text-xs break-all text-gray-800">
                      {phoneAccess.urls[0] || '—'}
                    </div>
                    <div className="text-[11px] text-gray-500">
                      {t('hostPasswordLabel')}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs break-all text-gray-800">
                        {phoneAccess.password || '—'}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400">
                      {t('phoneAccessHint')}
                    </p>
                  </div>
                ) : (
                  <p className="mt-1 text-[11px] text-gray-400">
                    {t('phoneAccessOffHint')}
                  </p>
                )}
              </div>
            )}

            {/* Error-only surface: the happy path adds no UI, but a failed skill
            sync (skills catalog 403s for some users, network, vibe missing
            with no cache) must not leave the agent silently skill-less. */}
            {enabled && skillSync?.state === 'error' && (
              <div
                data-testid="code-skills-sync"
                className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-700"
              >
                {t('skillsSyncFailed')}
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
      {codeOn &&
        approvalsSlot &&
        createPortal(
          <CodeApprovalsButton
            mode={permissionMode}
            onChange={(mode) => void chooseMode(mode)}
          />,
          approvalsSlot,
        )}
      {/* Fullscreen QR-scanner overlay — portaled to <body> so it survives
          the globals.css rule that hides every other body child while the
          camera renders behind the transparent webview. The close button
          sits below the status bar via the host-injected safe-area vars. */}
      {scanning &&
        createPortal(
          <div
            data-testid="qr-scan-overlay"
            className="qr-scan-overlay fixed inset-0 z-[9999]"
          >
            {/* Top gradient keeps the close button legible over any camera
                image without darkening the scan area itself. */}
            <div
              className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/60 to-transparent"
              style={{ height: 'calc(var(--sat, 0px) + 72px)' }}
            />
            <button
              type="button"
              data-testid="qr-scan-close"
              aria-label={t('closeScanner')}
              onClick={() => void cancelScan()}
              className="absolute right-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white"
              style={{ top: 'calc(var(--sat, 0px) + 12px)' }}
            >
              <X className="h-5 w-5" />
            </button>
            {/* Centered framing corners so it reads as a scanner, not a
                broken screen. */}
            <div className="pointer-events-none absolute top-1/2 left-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2">
              <div className="absolute top-0 left-0 h-8 w-8 rounded-tl-lg border-t-4 border-l-4 border-white/90" />
              <div className="absolute top-0 right-0 h-8 w-8 rounded-tr-lg border-t-4 border-r-4 border-white/90" />
              <div className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-4 border-l-4 border-white/90" />
              <div className="absolute right-0 bottom-0 h-8 w-8 rounded-br-lg border-r-4 border-b-4 border-white/90" />
            </div>
            <p
              className="absolute inset-x-6 text-center text-sm text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"
              style={{ bottom: 'calc(var(--sab, 0px) + 40px)' }}
            >
              {t('scanHint')}
            </p>
          </div>,
          document.body,
        )}
    </>
  );
}
