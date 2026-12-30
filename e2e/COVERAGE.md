# MentorAI E2E Coverage — User Journey Checklist

> Last updated: 2026-12-30 | 1536 checkpoints (1277 covered, 215 pending/fixme, 16 not-reproducible in default env, 28 deprecated) | 154 journeys (152 active, 2 deprecated) | 100% covered | Auth: admin + non-admin storageState

## How This Works

Each **checkpoint** maps to a concrete user action or verification within a spec file.
Coverage = `covered_checkpoints / total_checkpoints * 100`.

When adding a new page or modifying an existing user flow:

1. Add checkpoints to the relevant journey below (or create a new journey)
2. Write Playwright tests for each checkpoint
3. Mark the checkpoint `[x]` once the test is in the suite and passing
4. The pre-push hook and CI workflow will block pushes with uncovered routes

**LLM pin (issue #2534):** every mentor created via `CreateMentorPage.createWithName()` / `openAndCreate()` is pinned to `ibl.ai Fast` (`llm_provider: iblai`, `llm_name: iblai-fast`) right after creation, instead of the backend's `iblai-pro` default. Pro routes each message to whatever provider it judges best, which made chat-driving tests depend on shared third-party provider quota (see journey 52's prior OpenAI pins). Specs that chat on a tenant's pre-existing default mentor rather than a test-created one are not covered by this pin; where the flow can't create its own mentor (anonymous/non-admin sessions, a freshly-provisioned signup tenant), see that journey's own notes below.

---

## Journey 1: Authentication (4 checkpoints) — `journeys/01-authentication.spec.ts`

**Source files:** `app/sso-login/page.tsx`, `app/sso-login-complete/page.tsx`

- [x] Unauthenticated user can sign up with email and password via the auth service signup form _(uses mailnesia.com for email)_
- [x] Newly signed-up non-admin can log in and is redirected to the mentor platform
- [x] Non-admin can reset password via the forgot password flow _(uses mailnesia.com for email verification)_
- [x] Unauthenticated user with invalid credentials sees an error message

---

## Journey 2: First-Time User Chat & Navigation (10 checkpoints) — `journeys/02-first-time-user-chat-and-navigation.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/page.tsx`, `components/chat/sdk-chat.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`

- [x] Newly created user can send a message and receive an AI response
- [x] Newly created user can start a new chat session after chatting
- [x] Newly created user can navigate to the Explore page via sidebar
- [x] Newly created user can log out via the profile dropdown
- [x] Sidebar can be toggled open and closed
- [x] Help button opens the docs/help link in a new tab when the tenant's own metadata (observed from the app's own org-metadata GET, no `DM_URL` required) shows `show_help !== false`; the menu item is correctly absent when a tenant explicitly sets `show_help: false` (#uat-9)
- [x] Suggested prompts authored with Markdown render via the Markdown component (issue #1179, fixme until a seeded mentor fixture is available)
- [x] NAV-08: Clicking "New Chat" once fires exactly ONE create-session POST (issue #1002 regression guard — activated and verified against the SDK Chat, issue #2586)
- [x] NAV-09: A freshly created mentor's session lifecycle stays at exactly ONE session through its first message and through navigating away (Explore) and back (issue #2586) — covers the mount-time auto-create path, complementing NAV-08's "New Chat" button coverage

---

## Journey 3: New User UI & Profile Dropdown (7 checkpoints) — `journeys/03-new-user-ui-and-profile-dropdown.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`, `components/modals/settings-modal.tsx`

- [x] Mentor dropdown shows "New chat" item; non-admin sees at most 2 items
- [x] "My Mentors" button is NOT present in the header (removed in feat-1431); mentor dropdown still shows New Chat item
- [x] Fresh signup (unauthenticated context, real `/account/create` registration) lands on the main tenant and the profile dropdown shows exactly Profile, Organizations, Help and Log Out, plus Channels where the deployment has agent channels on
- [x] Sidebar admin-only buttons (e.g. New Project) show upgrade/auth dialog for non-admins when visible
- [x] Non-admin in the main OR an advertising tenant sees full admin sidebar (New Agent, Workflows, Analytics, Invites, Management, Secrets, API, Monetization, Memory, Advanced) and clicking any trial-gated entry opens the upgrade/pricing dialog; gracefully skips when paywall is off
- [x] Profile dropdown shows the current organization as a label with no in-place picker, and its "Organizations" entry opens the auth app chooser in its own tab (`/me?action=switch-tenant&popup=1` with a return address), leaving this tab untouched; closing that tab means no switch. Skips when the account belongs to a single organization
- [x] With the organization list failing to load, the profile menu still offers Organizations and it opens the chooser, also after a reload (#1927)

---

## Journey 3b: Profile Menu Tenant Row Cursor (1 checkpoint) — `journeys/03b-profile-menu-tenant-row-cursor.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`

- [x] CUR-01: Admin opens the profile menu and the organization row (the menu item that opens organization settings) shows `cursor: pointer` over the row, its padding, its icon and its name (iblai-platform#2853; passes once the pinned `@iblai/iblai-js` contains the SDK fix)

---

## Journey 4: User Profile Management (17 checkpoints) — `journeys/04-user-profile-management.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`, `components/modals/edit-mentor-modal/tabs/settings-tab.tsx`

- [x] Profile modal opens from the user dropdown
- [x] Profile modal closes when clicking the close button
- [x] All profile tabs (Basic, Social, Education, Experience, Resume, Security) are navigable
- [x] Basic tab: Full Name and Email fields are pre-populated
- [x] Basic tab: Title and About fields are editable and save successfully
- [x] Basic tab: Language selector is present
- [x] Social tab: All fields have URL prefixes and are editable
- [x] Education tab: Add education dialog opens with all required fields; "I currently study here" disables end date
- [x] Education tab: Add Institution sub-dialog opens, has form fields, and can be cancelled
- [x] Experience tab: Add experience dialog opens with all required fields; "I currently work here" disables end date
- [x] Resume tab: Upload resume or Add resume button is visible
- [x] Security tab: Send Password Reset Link button is visible; no Save button present
- [x] Profile modal has proper ARIA attributes (tablist, tabpanel, aria-selected, aria-controls)
- [x] User avatar with initials and Admin badge (for admins) are visible
- [x] History tab on the user's own profile loads (rows or the "No conversations found" empty state) and never shows the 403 permission notice
- [x] Tenant admin opens another user's profile via the sidebar Management row (the organization Account dialog, "Organization settings", with Management current in its rail) → Users → "View profile for …": preview mode (no Security tab) still offers the History tab, which loads that user's history instead of the permission notice (skips without PLAYWRIGHT_NONADMIN_USERNAME or the RBAC-gated Management entry)
- [x] History tab on the user's own profile: every conversation row on the first page shows its title and first-AI-reply preview as plain text (LaTeX converted to readable text, markdown stripped), with no raw `\(`, `\)`, `\[`, `\]`, `\text{`, `\textbf{` or `**`

---

## Journey 5: Mentor Discovery — Explore Page (19 checkpoints) — `journeys/05-mentor-discovery-explore-page.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/explore/page.tsx`, `app/platform/[tenantKey]/[mentorId]/explore/_components/explore-page-content.tsx`, `app/platform/[tenantKey]/[mentorId]/explore/_components/search-section.tsx`, `app/platform/[tenantKey]/[mentorId]/explore/_components/mentor-categories.tsx`, `app/platform/[tenantKey]/[mentorId]/explore/_components/section.tsx`, `app/platform/[tenantKey]/[mentorId]/explore/_components/mentor-card-with-star.tsx`, `app/platform/[tenantKey]/[mentorId]/explore/_components/custom-mentors-section.tsx`, `app/platform/[tenantKey]/[mentorId]/explore/_components/default-mentors-section.tsx`, `app/platform/[tenantKey]/[mentorId]/explore/_components/featured-mentors-section.tsx`, `app/platform/[tenantKey]/[mentorId]/explore/_components/starred-mentors-section.tsx`, `app/platform/[tenantKey]/[mentorId]/explore/_components/empty-state.tsx`

- [x] Explore page title ("Explore Agents") and description are visible
- [x] Mentor cards display correct information
- [x] Search input filters the mentor list
- [x] "See More" button loads additional mentors
- [x] Featured section is displayed when configured
- [x] Filter by LLM Provider narrows results
- [x] Filter by Subject narrows results
- [x] Filter by Type narrows results
- [x] Filter by "Created by Me" narrows results
- [x] Filter by "Created by Community" narrows results
- [x] Clicking a mentor card navigates to that mentor and allows chatting
- [x] Custom mentor creation button is visible for admins
- [x] Star/unstar a mentor updates the Favorites section
- [x] Setting a mentor as the user's default marks that card and no other
- [x] Clicking the control on the default mentor clears it, leaving no default
- [x] A user with no default sees no card marked as one
- [x] Header "Create Agent" button opens the create dialog for admins
- [x] Clear search button empties the search box
- [x] "Featured" filter toggles on and off with a single click

---

## Journey 6: Mentor Management — Admin (24 checkpoints) — `journeys/06-mentor-management-admin.spec.ts`

**Source files:** `components/modals/create-mentor-modal.tsx`, `components/modals/edit-mentor-modal/index.tsx`, `hooks/use-mentor-segments.ts`, `components/modals/edit-mentor-modal/tabs/settings-tab.tsx`, `components/modals/edit-mentor-modal/llm-tab.tsx`, `components/modals/edit-mentor-modal/tabs/prompts-tab.tsx`, `components/modals/settings-modal.tsx`, `hooks/use-mentors.ts`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`, `lib/utils.ts`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`

_Note: the LLM tab is served by the SDK's `AgentLLMTab`; `components/modals/edit-mentor-modal/llm-tab.tsx` is the thin wrapper over it, and resolves the model label the nav-bar badge shows (see also Journey 28)._

- [x] Admin can update mentor profile (name, description, category, visibility), save, and close
- [x] Non-admin does not see the Settings or Tools menu items
- [x] Admin can change LLM provider and select a model
- [x] Admin sees the Agent Capabilities switches in Settings > Capabilities _(light smoke check only, on the shared account mentor — real toggle-on/off and reload-persistence coverage is Journey 108 on a disposable agent, to avoid mutating the capability flags of a mentor other tests/suites share)_
- [x] Admin can apply custom CSS via the Advanced CSS editor (embed preview reflects change)
- [x] Admin can reset custom CSS back to default
- [x] Admin can apply valid custom JavaScript; invalid JS shows warnings
- [x] Admin can edit the system prompt in the Prompts tab
- [x] Admin can send a message to a newly created mentor and receive a response
- [x] Admin can delete a mentor from the Settings tab
- [x] Edit Agent opened from sidebar My Agents renders a working multi-tab segment sidebar (more than the Privacy-only bug signature) and the first available tab activates; Settings+LLM additionally asserted when the picked sibling mentor grants rbacResource access (the first row is arbitrary and may carry partial rights)
- [ ] _(not-reproducible — RBAC off in default env)_ My Agents list scoped to `created_by=username` for non-admins via `useMentorsWithPagination({ createdBy })`; admin still sees full list — unit-covered in `settings-modal.test.tsx`
- [ ] _(not-reproducible — RBAC off in default env)_ Student with `/mentors/#create` RBAC permission (`studentCanCreateMentors`) sees New Agent + My Agents in sidebar and can click a row to open Edit Agent dialog — unit-covered
- [ ] _(not-reproducible — RBAC off in default env)_ Analytics shown to student mentor-creator only when `created_by===username` or holding per-mentor `/mentors/{id}/#view_analytics` permission — unit-covered
- [x] Issue #2318: LLM tab provider grid renders usable (`canAccessProvider`) providers before unusable ones, each group alphabetical by display label (`data-testid=llm-provider-card`, `data-disabled`) — asserts the ordering invariants rather than a hard-coded provider list
- [x] Issue #2318: ibl.ai provider card (`data-provider=iblai`) shows the ibl.ai label from the backend registry display_name instead of falling through to a generic default (the original bug — a missing frontend map entry; logos are backend data and may be null per environment); skips gracefully if the tenant's LLM list omits ibl.ai
- [x] Issue #2318: a grayed (no-credential) provider card stays clickable and opens the LLM Selection model picker; skips gracefully if every provider in the tenant is usable
- [x] Issue #2318: LLM Selection model picker rows render a non-blank human-readable label (`display_name || llm_name`) and searching a substring of that label finds the row
- [x] `getLLMModelDisplayName` navbar rewrite: after selecting the ibl.ai provider/model (wire key `iblai-pro`) on the LLM tab, the navbar badge renders the display name `ibl.ai` exactly — never the raw wire key; skips gracefully if the tenant's LLM list omits ibl.ai
- [x] Issue #2502: LLM tab provider card labels and logos are backend-owned — captures the live `mentor-llms` GET response (via a direct `page.request` fetch, bypassing RTK Query cache) and asserts every rendered card's label equals `display_name ?? name`, and its logo `<img src>` embeds the backend logo URL (via Next.js's `/_next/image` optimizer) or the `llm-provider-logo-placeholder` testid renders when logo is null
- [x] Issue #2502: LLM Selection model picker rows render the backend's `chat_models[].display_name` (falling back to `llm_name`), verified against the same live catalogue response
- [x] Issue #2502: no network requests are made for the 15 deleted static `/llm-*-provider.*` images while opening the LLM tab and its model picker
- [x] Issue #2638: LLM model availability is decided per model from route-mocked `mentor-llms` (`availability` wins over `has_credentials`; legacy shape falls back to provider flags) — provider card `data-disabled` only when every model is unavailable (synthetic never-active provider, since the SDK never greys the active card); unavailable rows are disabled with `data-availability-status` and the backend message as a `title` tooltip only (no inline text) and sort after available ones; `byok_main_fallback` model is selectable
- [x] Edit Agent at desktop width shows exactly four category tabs in its "Agent settings categories" tablist — Setup, Policies, Integrations, Activity, in that order — all on one row, each visible with its title shown in full (`scrollWidth <= clientWidth`; equal quarters of the 320px sidebar cut "Integrations" off, so each pill takes its title's width)

---

## Journey 7: Mentor Settings Tab — Unique ID (16 checkpoints; 2 deprecated) — `journeys/07-mentor-settings-tab-unique-id.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/settings-tab.tsx`

- [x] Unique ID field is read-only and cannot be edited
- [x] Copy button for unique ID is visible
- [x] Copy button copies unique ID to clipboard
- [x] Visual feedback is shown after successful copy
- [x] Tooltip info icons have `type="button"` and do not submit the settings form
- [x] Settings > Capabilities no longer shows the Enhanced Document Retrieval or Smart Document Retrieval rows (they moved to the Datasets and Voice tabs)
- [x] ~~Enhanced RAG tooltip contains wording about multiple search queries~~ _(deprecated in #2838; Enhanced Document Retrieval is the Datasets tab card, covered by agc-11 in Journey 108)_
- [x] ~~Enhanced RAG toggle persists ON and OFF across save/reopen cycles~~ _(deprecated in #2838; covered by agc-11 in Journey 108)_
- [ ] _(not-reproducible — RBAC off in default env)_ Read-only settings fields (e.g. `mentor_visibility`) are gated in the UI and omitted from the settings PUT payload when the user lacks write access — unit-covered in `settings-tab.test.tsx` and `hoc/utils/__tests__/index.test.ts`

**Journey 7B — Category Combobox (`iblai-platform#2289`):** the Basic-tab Category combobox rendered its options but was not hit-testable (inherited `pointer-events:none` from a duplicated `@radix-ui/react-dismissable-layer`). The `PopoverContent portalled={false}` fix landed and is reliable here — all 7 checkpoints below pass (2/2 full runs), including type-to-filter-by-name: the bundled SDK source still shows `CommandItem value={category.id.toString()}` (which would predict name search can't match), but it filters correctly in practice. Not specific to copied mentors — reproduced here on a plain, never-copied mentor, which is why the coverage lives in this journey rather than the copy one. Known gap: selecting an option, reopening the popover and then typing detaches the search input (the in-place content is unmounted by the re-render the selection triggers). That sequence is not covered below and needs a follow-up SDK fix.

- [x] Clicking a Category option (real click, never `{ force: true }`) updates the trigger label to that category
- [ ] Typing a substring of a category name narrows the list to the matching option _(fixme — known failing on `@iblai/web-containers@1.16.1`: cmdk scores the typed query against `CommandItem value`, which is still `category.id.toString()`, so typing a name renders "No Category found.". This is #2289's second bug, still live. Needs `value={category.name}` in the SDK; remove the `.fixme` when that ships)_
- [x] Typing a non-matching query shows the "No Category found." empty state
- [x] Keystrokes typed into the Category search box land in the input's value
- [x] A selected Category persists after Save + close/reopen (numeric id round-trips to the correct name)
- [x] Reopening the popover after Save shows the selected option's check mark
- [x] _(clipping guard)_ The Category popover remains interactive at a small (390x640) viewport

---

## Journey 8: Chat File Upload (9 checkpoints) — `journeys/08-chat-file-upload.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

- [x] Image, PDF, and text files can be uploaded via the upload button
- [x] File input `accept` attribute correctly includes supported and excludes unsupported types
- [x] Uploaded file can be removed from the attachments list
- [x] Drag overlay appears on dragover and disappears on dragleave
- [x] Accepted files (image, PDF, text) can be dropped onto the chat area
- [x] Rejected file types (JSON, XML, EXE) show a rejection toast and are not added
- [x] Mixed valid/invalid drop shows partial rejection toast with correct singular/plural grammar
- [x] Multiple files can be selected and uploaded simultaneously via the button
- [x] Send button is enabled when a file is attached with no text typed

---

## Journey 9: Voice Chat (7 checkpoints) — `journeys/09-voice-chat.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

- [x] Voice call dialog opens with heading, mute button, and end-call button (Chromium)
- [x] Voice call dialog opens correctly on Firefox and WebKit
- [x] Voice call button is hidden when "Voice Calls" is toggled off in settings
- [x] Voice call button reappears after re-enabling the toggle
- [x] Full voice call flow: user speaks and receives an AI audio response _(mocked: page.route() intercepts call-credentials + STT APIs — Chromium only)_
- [x] Full voice call with real LiveKit _(skipped — requires real LiveKit server, audio device, and STT pipeline)_
- [x] VC-07: Admin creates a new mentor and completes a real LiveKit voice-call round-trip with `--use-file-for-fake-audio-capture=speech.wav` injected as fake mic — `/create-call-credentials/` + `room.connect` + `setMicrophoneEnabled` succeed against the real backend, and end-call cleanup closes the dialog. Regression cover for [iblai-platform#1657](https://github.com/iblai/iblai-platform/issues/1657)

---

## Journey 10: Canvas — AI Document Editor (30 checkpoints; 4 not-reproducible; 14 pending) — `journeys/10-canvas-ai-document-editor.spec.ts`

**Source files:** `lib/canvas-markdown-engine.ts` (the canvas itself — `CanvasView`, `CanvasComponent`, the rich-text editor, controls, export handlers, the binary viewer and `binary-artifact-utils` — lives in the SDK at `packages/web-containers/src/components/canvas/` and is imported from `@iblai/iblai-js/web-containers`; this app hands it the chat's markdown engine), `components/chat/chat-messages/canvas-message-preview.tsx`, `components/chat/chat-messages/message-preview.tsx`, `components/chat/chat-messages/types.ts`, `components/chat/sdk-chat.tsx`, `hooks/use-shared-chat-messages.ts` (passes a shared chat's file links through to the chat), `app/api/html-preview/route.ts` (the page the file viewer frames to run an html file, answered with a policy of its own), `lib/html-preview-frame.ts` (tells the SDK where that page is)

Binary artifacts (pdf, xlsx, zip, …) are a read-only variant of the canvas artifact: the backend marks them with `is_binary`/`mime_type` and serves the file through a `binary_url` link (a presigned storage link or a signed `/media/` link that needs no sign-in); the inline base64 `binary_content` is a deprecated fallback. A shared-session payload carries the link too, since a viewer who is not the owner cannot read the artifact detail endpoint. The chat message chip always shows "Open Canvas" (disabled with a tooltip while the binary is still generating) — there is no separate "Download" chip variant; the binary canvas (the SDK's `binary-canvas-component.tsx`) is view + a single header Export — no editing, formatting toolbar, AI controls, version menu, or rename — previews pdf, images (svg included, shown from a `data:` address), video, audio, Word (.docx) and Excel (.xlsx) inline — a pdf whose bytes the viewer can read is drawn in the app with pdf.js (`binary-canvas-pdf-pages`, its web links opening in a new tab, no script in the file run) and framed (`binary-canvas-pdf`) only where the bytes cannot be read or pdf.js cannot start — runs an html file (a text artifact titled by its file name, such as `calculator.html`) as a page inside the app's own preview page (`/api/html-preview`), with WebRTC switched off in it and in any frame it makes, its keyboard taken back when it takes it while the person is not using it, and stopped but shown again with its scripts off (one line and Run Again above it) when it floods the app with messages or takes the keyboard twice — except in the desktop or mobile app, in a chat framed inside them (the Assistant column), in a chat embedded in another site, or offline, where it shows the no-preview message with Export, and with a Retry panel (`data-testid="binary-canvas-page-error"`) and Export when the preview page has not taken the file within 20 s — shows friendly no-preview / malformed-file messages for everything else, and is never pinned to outgoing chat messages the way the text/code canvas is. **Journey 71** (`71-vm-sandbox-txt-file-canvas.spec.ts`) exercises the VM-sandbox file-sharing pipeline end-to-end against a live LLM — deliberately with a **.txt** file (reliable to produce in the VM with plain shell tooling), which is a TEXT artifact: it verifies the chip + text-canvas path and that text/binary routing picks the text path. The binary-specific surfaces (binary chip gating, pdf/image/video/audio/Word/Excel preview, non-previewable fallback, the html page's no-preview and Retry panels, malformed-file preview-error, stream-end binary auto-open/takeover, no-pin behavior) stay unit-only apart from the pending checkpoints below (the SDK's `binary-artifact-utils.test.ts`, `binary-canvas-component.test.tsx`, `html-preview.test.tsx`, `html-preview-messages.test.ts`, `html-preview-page-prelude.test.ts`, `pdf-preview.test.tsx`, `docx-preview.test.tsx`, `xlsx-preview.test.tsx` and `canvas-view.test.tsx`; this app's `canvas-message-preview.test.tsx` and `message-preview.test.tsx`); Journey 111 (vmf-01..vmf-07) reaches the pdf, Word, Excel, html and Python-file views live, with files a real agent shares from its Ephemeral Virtual Machine. The pending checkpoints drive the viewer without an agent (window events plus a stubbed bucket for a file with a link, for a file followed by a document in one reply and for a pdf the bucket lets the app read, a mocked shared session for an earlier version, and window events alone for html files, text files, a markdown document and a file's versions, whose text comes with the end event) and need the SDK release that carries iblai/iblai-platform#3000.

- [x] Canvas mode can be enabled and disabled via the toggle button
- [x] AI can generate a business report document in the canvas
- [x] AI can generate technical API documentation in the canvas
- [x] Bold, italic, and heading formatting can be applied; undo/redo works correctly
- [x] Version history menu opens and user can navigate between document versions
- [x] "Back to latest version" button returns to the most recent version
- [x] Text selection shows highlight popup; partial update and Escape to close work
- [x] Canvas controls panel expands on hover; "Polish" action updates the document
- [x] Export dropdown shows PDF and Markdown options and triggers download
- [x] Canvas panel can be closed; artifact card remains in chat and reopens canvas
- [x] Follow-up chat message referencing canvas modifies the document content
- [x] Opening the canvas for an agent artifact never sends a session update without `tools` — the canvas panel used to re-send `{ enable_artifacts: true }` alone, wiping the session's active tools (mcp, grading, …); canvas opened via the `artifact-stream-start` window event, no live LLM turn
- [ ] _(not-reproducible)_ Chat message chip always offers "Open Canvas" for binaries (never "Download"), disabled with a 'hang tight' tooltip while generating — unit-covered in `canvas-message-preview.test.tsx` / `message-preview.test.tsx`; Journey 111 reaches the chip live with real files from the agent's Ephemeral Virtual Machine, but the disabled state lasts only while the file is written, so no journey can assert it deterministically
- [ ] _(not-reproducible)_ Read-only binary canvas renders the pdf preview with no editing affordances — the pdf drawn in the app with pdf.js whenever its bytes can be read (`binary-canvas-pdf-pages`, a group named "Page N of M" per page; the pending pdf-link checkpoint below drives it), framed from its link or a `blob:` of its bytes (`binary-canvas-pdf`) only where they cannot be read or the pdf reader cannot start — and never the malformed-file preview-error state for a well-formed file — unit-covered in `binary-canvas-component.test.tsx` / `pdf-preview.test.tsx` / `canvas-view.test.tsx` / `binary-artifact-utils.test.ts`; Journey 111 reaches the pdf preview live (drawn or framed) and asserts no preview error or no-preview message and no text editor; the missing formatting toolbar, AI controls and rename stay unit-only (the versions menu, shown only for a file with two or more versions, is cvs-24 / cvs-25)
- [ ] _(not-reproducible)_ Binary-artifact stream/open orchestration in the SDK chat container (`packages/web-containers/src/components/chat/index.tsx`): a file that arrives with a link opens at stream start (the pending link checkpoint below), one without a link never auto-opens mid-stream, every new binary type (displayable or not) opens at stream end, taking the canvas from whatever is open — a text canvas that opened mid-stream for the same artifact (binary content wins, extension re-resolved from the filename-style title) or another artifact's canvas — while an update to a file that is not open leaves the open canvas alone, a document the same reply writes afterwards does not take the viewer from the file (the pending file-then-document checkpoint below), and a file is never pinned to outgoing messages; unit-only in the SDK: the chat container's own tests (`packages/web-containers/src/components/chat/__tests__/index.test.tsx`, "file viewer for binary artifacts"), plus the open/skip rule it calls (`getBinaryStreamBehavior` / `resolveEffectiveFileExtension` in `binary-artifact-utils.test.ts`). Journey 71 exercises the TEXT stream path (chip + text-canvas auto-open) live, and Journey 111 the plain binary path live (a file from the agent's Ephemeral Virtual Machine opens in the file viewer by itself, never in the text editor, with one card for the reply: vmf-05)
- [ ] _(not-reproducible)_ Binary canvas preview paths beyond pdf: image/svg inline preview (an svg shown from a `data:` address), video and audio players (straight from a storage link, from the file's bytes for a link on the DM), Word (.docx) and Excel (.xlsx) drawn from the file's bytes, the non-previewable-type fallback message (zip, pptx, doc, …, and a Word or Excel file whose bytes cannot be read from storage — Export stays enabled), a pdf framed instead of drawn where its bytes cannot be read (a bucket without CORS, any storage link in the desktop app) or the pdf reader cannot start, and in a drawn pdf a link to another page scrolling to it, other kinds of link (Launch, JavaScript, named actions, `tel:`, …) and the file's own scripts doing nothing, and a web link going to the system browser in the desktop app, the file's code with Copy in its place for an html file whose page is not run here (the desktop or mobile app, a chat framed inside them (the Assistant column), a chat embedded in another site, offline, or no preview page set up) and for an svg that cannot be drawn, the Retry panel under the Preview tab (`data-testid="binary-canvas-page-error"`, with Export) for an html file the preview page has not taken within 20 s, the malformed-file preview-error state (with its own sentence for a Word or Excel file too large to draw, and for a pdf that cannot be drawn, damaged or locked with a password), the stopped line without a page under it where the host's preview page is older and cannot show a page with its scripts off, and loading/error/retry — unit-covered in `binary-canvas-component.test.tsx` / `html-preview.test.tsx` / `html-preview-messages.test.ts` / `html-preview-page-prelude.test.ts` / `pdf-preview.test.tsx` / `code-view.test.tsx` / `docx-preview.test.tsx` / `xlsx-preview.test.tsx` / `office-file-limits.test.ts` / `canvas-view.test.tsx` / `binary-artifact-utils.test.ts`; Journey 111 reaches only well-formed Word, Excel and html files live; a preview page with the wrong policy is cvs-26, WebRTC in a page cvs-27, the cover and a page that takes the keyboard cvs-28, a page that floods the app cvs-29, a drawn pdf with a web link cvs-30
- [ ] _(pending)_ A file shared with a link opens the file viewer straight away; the stubbed bucket lets no other site read the file (its read answer names another site in `Access-Control-Allow-Origin`), so the viewer cannot read the bytes and frames the pdf (`binary-canvas-pdf`) from that link, with no drawn pages (the drawn pdf is cvs-30), no request to the artifact detail endpoint and no Authorization header on any file request — needs the SDK release that carries iblai/iblai-platform#3000
- [ ] _(pending)_ Opening an earlier version of a shared file shows the not-available message and no pdf, neither framed nor drawn — needs the SDK release that carries iblai/iblai-platform#3000
- [ ] _(pending)_ A reply that shares a file and then writes a document in the canvas keeps the file in the file viewer; the reply's single card going to the file whichever arrived first, and a document opening again once the reply ends or the file is closed, are unit-covered in the SDK (`message-preview.test.tsx`, `chat/__tests__/index.test.tsx`) — needs the SDK release that carries iblai/iblai-platform#3000
- [ ] _(pending)_ An html file an agent shares runs as a page in the file viewer (`artifact-stream-start` and `artifact-stream-end` window events for a text artifact titled `calculator.html`, the end event carrying the page's text): the app's preview page (`GET /api/html-preview`) answers with a policy of its own that lets the file's scripts run and has `default-src 'none'`, `connect-src 'none'` (no fetch, XHR or WebSocket), `frame-src 'none'` and `frame-ancestors 'self'`, with no nonce or `strict-dynamic`, no Report-Only policy, and `Cache-Control: no-store` (repeated in `next.config.ts`, whose app-wide cache rule would otherwise win); the viewer's frame (`data-testid="binary-canvas-html"`) loads that page at its own address (`?preview=` and 16 hex characters) and never `srcdoc`; and the file's own page, one frame further in, runs its inline script and its button's inline handler, has no origin, gets a working storage of its own and cannot fetch the app's `/api/health`; no request goes to the artifact detail endpoint, and Export is enabled — needs the SDK release that carries iblai/iblai-platform#3000
- [ ] _(pending)_ A text file opens in the file view, not the editor (`artifact-stream-start` and `artifact-stream-end` window events for `dynamic_line_chart.py`, a py artifact with `isBinary` false): the file view shows its name as the title, the code view holds the text exactly, no rich-text editor or contenteditable is on screen, and Export downloads `dynamic_line_chart.py` with the exact text (cvs-21) — needs the SDK release that carries iblai/iblai-platform#3000
- [ ] _(pending)_ A file named `Dockerfile` that arrives with the extension `txt` opens in the file view under its own name, with the exact text, no editor, and Export downloads a file named `Dockerfile` (cvs-22) — needs that SDK release
- [ ] _(pending)_ A markdown document (`Meeting Notes`, `md`) still opens in the rich-text editor and not in the file view (cvs-23) — needs that SDK release
- [ ] _(pending)_ Versions of a file: with the versions list answered with three versions, the versions menu button beside the file's name is named "Version 3 of 3"; Previous Version in the versions menu shows version 2's text and the bar "You are viewing a previous version"; Back to latest version returns to version 3's text and the bar goes (cvs-24) — needs that SDK release
- [ ] _(pending)_ Restoring an earlier version of a file: Previous Version, then Restore this version posts version 2's id to the set-current endpoint once; the bar goes, the menu reads "Version 2 of 3" and the code view keeps version 2's text (cvs-25) — needs that SDK release
- [ ] _(pending)_ An html file whose preview page answers with a policy that is not the page's own (stubbed `sandbox allow-scripts allow-same-origin`, as a host whose headers replaced it would serve) is never run: no viewer frame and no Preview / Code tabs, the file's code shown exactly, Export enabled (cvs-26) — needs that SDK release
- [ ] _(pending)_ An html page cannot use WebRTC, neither itself nor in a frame it makes (`e2e-webrtc.html`): the page's own `new RTCPeerConnection` fails and it writes "WebRTC off"; a `srcdoc` frame it makes reports "WebRTC off" or, as frames inside a previewed page show without their scripts, nothing ("no script"), never "WebRTC on"; the network side and the other ways of making a frame are measured in the SDK's browser harness and unit-covered in `html-preview-page-prelude.test.ts` (cvs-27) — needs that SDK release
- [ ] _(pending)_ A running html page keeps the keyboard only when the person put it there, with nothing shown over the page (the keyboard arriving while the person types or presses in the app, or as the page appears, is given back): clicking an honest page's field lets typing reach it, and clicking the composer gives the composer the typing without stopping the page; a page that keeps taking the keyboard is stopped as soon as the person clicks the composer — the line (`binary-canvas-html-stopped`) says "This page tried to take over your keyboard, so it was stopped. It now only shows how it looks.", the composer has the keyboard back and takes every character, the page shows again with its scripts off (`data-scripts="off"`), and Run Again (`binary-canvas-html-run-again`) runs it again; the stop part runs in Chromium-based browsers only, where it was measured (cvs-28) — needs that SDK release
- [ ] _(pending)_ An html page that floods the app with messages (3000 to the app's window on every timer round) is stopped but kept on screen: the line says "This page was slowing down the app, so it was stopped. It now only shows how it looks." with Run Again, the frame shows again with its scripts off (`data-scripts="off"`, the page's static text and not the text its script writes), the Preview tab stays selected with no code view, and the composer still takes typing; a loop that never lets the page's thread go still freezes the tab in browsers that run the page on the app's thread (known limit) (cvs-29) — needs that SDK release
- [ ] _(pending)_ A pdf whose bytes the viewer can read is drawn in the app and its web link opens in a new tab (stubbed bucket that sends `Access-Control-Allow-Origin`, a hand-made one-page pdf with a URI link): the drawn pages (`binary-canvas-pdf-pages`) show a page named "Page 1 of 1" and no pdf frame; the link has `target="_blank"` and `rel="noopener noreferrer"`, and clicking it opens a new tab at its address with no opener while the app's tab keeps its address (cvs-30) — needs that SDK release

---

## Journey 11: Canvas — Embed (1 checkpoint) — `journeys/11-canvas-embed.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/embed-tab.tsx`, `lib/canvas-markdown-engine.ts` (the canvas itself — `CanvasView`, `CanvasComponent`, the rich-text editor, controls, export handlers, the binary viewer and `binary-artifact-utils` — lives in the SDK at `packages/web-containers/src/components/canvas/` and is imported from `@iblai/iblai-js/web-containers`; this app hands it the chat's markdown engine)

- [x] Canvas embed within an external site displays correctly and allows chatting _(env-gated: requires CANVAS_URL, CANVAS_EMAIL, CANVAS_PASSWORD)_

---

## Journey 12: Chat Sharing (10 checkpoints) — `journeys/12-chat-sharing.spec.ts`

**Source files:** `app/share/chat/[sessionId]/page.tsx`, `app/share/chat/[sessionId]/[tenantKey]/[mentorId]/page.tsx`, `components/chat/ai-message-share.tsx`, `hooks/use-shared-chat-messages.ts`, `components/chat/ai-message-download.tsx`, `components/chat/chat-transcript.ts`

- [x] Shared chat URL is created and matches the `/share/chat/{uuid}` pattern
- [x] Unauthenticated user can access shared chat and sees the chat history
- [x] Authenticated user accessing a shared chat URL is redirected to the platform
- [x] Shared chat page loads correctly and displays the chat interface
- [x] "Sign up for Free" button on shared chat redirects to the auth host
- [x] Chat textarea is not shown (or is disabled) for unauthenticated users on shared chat

The **download-chat** checkpoints (sh-07 … sh-10, issue #2464) cover the "Download this chat" control that sits beside share in the AI message toolbar (`ai-message-download.tsx`, same `!showingSharedChat && !chatPrivacyActive` render gate). Each downloads a real file via `page.waitForEvent('download')` and asserts on the file's actual content, not just its name.

- [x] sh-07: Download dialog opens with "Entire chat" preselected and both option descriptions visible
- [x] sh-08: Default "Entire chat" download produces a `chat-*.txt` file whose content contains both conversation turns
- [x] sh-09: Selecting "This message only" produces a `message-*.txt` file whose content contains the AI reply but not the earlier user message
- [x] sh-10: Pressing Escape dismisses the download dialog without triggering a download

---

## Journey 13: Shareable Links & Embed Integration (24 checkpoints; 1 deprecated) — `journeys/13-shareable-links-and-embed-integration.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/embed-tab.tsx`, `components/modals/edit-mentor-modal/hooks/useEmbedTab.ts`, `components/modals/edit-mentor-modal/utils.ts`, `components/logo.tsx`, `hooks/use-mentors/use-mentor-settings.ts`, `hooks/use-embed-mode.ts`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`, `components/chat/sdk-chat.tsx`

- [x] ~~Non-anonymous embed with voice call, voice record, and attachment buttons renders correctly~~ _(deprecated in #2476 — the Embed tab's Show Attachment / Show Voice Record / Show Voice Call toggles were removed entirely; each is now set per surface elsewhere: File Attachments in Settings -> Capabilities (File Uploads group), voice calls and dictation on the Voice tab)_
- [x] Authenticated flow in embed: user can send a message and receive an AI response _(runs against a real `EMBED_URL` when configured, otherwise against the local second-origin embed harness — issue #2586 — with the chat WebSocket mocked)_
- [x] Advanced anonymous embed (Anyone visibility, no context awareness) renders and allows chatting
- [x] Advanced anonymous embed with context awareness sends message with injected context
- [x] WCAG 2.4.3: pressing Escape inside embedded iframe closes the widget via postMessage
- [x] Show Catalogue toggle in the embed tab flips _(issue #2476 removed the sibling Voice Call / Voice Record / Attachment toggles this checkpoint used to also assert were unaffected)_
- [x] Embed view sidebar logo is not clickable when Show Catalogue is disabled (configured via the embed UI on a fresh mentor, verified at the embed URL)
- [x] Embed view sidebar logo is clickable when Show Catalogue is enabled (configured via the embed UI on a fresh mentor, verified at the embed URL)
- [x] Embed mode renders a minimal sidebar: New Chat present (and Chats when the user is logged in); Agents (New Agent), Workflows, Analytics, Projects, and Support/docs footer link all absent — holds for both expanded and rail-collapsed layouts regardless of user role
- [x] Optimize Page Context Tokens toggle: visible label present, tooltip ('Strips HTML tags from page context') reachable on hover, and the setting flips (default-off, on a dedicated per-test mentor) and persists after submit + modal reopen via GET /settings/ round-trip
- [x] Issue #2153: toggling the Shareable Link switch ON for a non-anonymous mentor with an empty Website URL does not surface the "Please specify a valid Website URL" error and still creates the shareable link (success toast)
- [x] Issue #2153: clicking the regenerate (refresh) icon next to Shareable Link does not surface the Website URL validation error
- [x] Issue #2153: toggling the Shareable Link switch OFF does not surface the Website URL validation error
- [x] Issue #2153 contrast case: toggling Shareable Link ON for an anonymous mentor (Website URL section not rendered at all) remains error-free
- [x] Issue #789: a custom embed icon (Icon Selection = Custom, uploaded via the Icon Editor's Content tab) persists after a full page reload as a real uploaded URL, not the local data: preview
- [x] Issue #789: "Remove Image" persists immediately (own PUT, independent of Create Embed) with a "Custom icon removed" toast, Icon Selection reverting to Default, and the removal surviving a reload (guards the RTK cache invalidation behind the fix)
- [x] Embed tab footer contains only the "Create Embed" button (the standalone footer Save button was removed); Advanced CSS / Advanced JavaScript panels elsewhere in the tab keep their own working Save buttons
- [x] Issue #2476 regression guard: saving the Embed tab's own form does not overwrite mentor_visibility set via Settings -> Discovery — the two tabs used to write the same backend field from independent forms, so an Embed save could silently revert a Settings change
- [x] Issue #2665: Embed tab Allow Full Screen switch is present and off by default; Create Embed adds `allow-fullscreen=true` plus the host handler only when it is on, and leaves the snippet unchanged when off
- [x] Issue #2665: inside an iframe host built from the real generated snippet, the embedded chat's maximize button makes the host widget fill the window and hides the bubble; a second click restores the small widget and bubble
- [x] Issue #2665: closing the embedded chat while full screen restores normal size, so it reopens small with the button back to "Full screen"
- [x] Issue #2665: an embedded chat generated without allow-fullscreen renders no full screen button
- [x] iblai-platform#2949: on a fresh (non-anonymous) agent, typing an approved website under Website URL shows "Users can sign in to this agent on this website." _(the approved answer is stubbed, since no staging host is known to stay on the list; only the host is sent to DM's `GET /api/core/domains/whitelist/`)_
- [x] iblai-platform#2949: typing a website on no list under Website URL gets a live 404 from DM and shows "Users can't sign in to this agent on this website yet. Contact support to approve it.", whose "Contact support to approve it." is a `mailto:` link

---

## Journey 14: Anonymous / Public Access (7 checkpoints; 1 deprecated) — `journeys/14-anonymous-public-access.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/page.tsx`, `components/login-required-banner.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/app-sidebar-footer.tsx`

- [x] Anonymous user sees "Log in" button on a public mentor page
- [x] Clicking "Log in" redirects to the auth host login page
- [x] Anonymous user can navigate to the Explore page via the sidebar
- [x] Anonymous user can chat with a mentor configured for "Anyone" and start a new chat
- [x] Collapsed sidebar admin buttons redirect anonymous user to the auth host
- [x] Memory button is hidden in the chat input for unauthenticated users
- [x] ~~Anonymous user can open My Mentors modal; "Create" button is not visible~~ _(deprecated in #1431 — MyMentorsModal removed)_

---

## Journey 15: Mentor Switching (6 checkpoints; 3 deprecated) — `journeys/15-mentor-switching.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/explore/page.tsx`, `hooks/use-mentors.ts`

- [x] User can switch mentor by clicking a card on the Explore Mentors page
- [x] Switch between mentors via Explore page (dedicated spec)
- [x] Switch between mentors via home page Explore section
- [x] ~~User can switch mentor via My Mentors modal and continue chatting~~ _(deprecated in #1431 — covered by Explore via exp-11)_
- [x] ~~User can switch mentor via My Mentors modal (alternate path)~~ _(deprecated in #1431 — covered by Explore via exp-11)_
- [x] ~~Switch between mentors via My Mentors modal (dedicated spec)~~ _(deprecated in #1431 — covered by Explore via exp-11)_

---

## Journey 16: My Mentors Modal (3 checkpoints; deprecated in #1431) — `journeys/16-my-mentors-modal.spec.ts`

> **Deprecated in #1431.** The MyMentorsModal feature was removed and agent discovery was consolidated into the Explore sidebar. The spec file is a stub (`test.describe.skip`) that exists only to satisfy `validateSpecFiles` in the journey-coverage script. The checkpoints below are kept in the ledger to preserve the pre-push regression baseline.

**Source files:** `components/modals/my-mentors-modal.tsx` _(deleted)_

- [x] ~~User can access a mentor through the My Mentors dropdown~~ _(deprecated in #1431)_
- [x] ~~"Next" pagination button in My Mentors modal navigates to the next page~~ _(deprecated in #1431)_
- [x] ~~Admin can invite a user from the My Mentors modal~~ _(deprecated in #1431)_

---

## Journey 17: Notifications (7 checkpoints) — `journeys/17-notifications.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/notifications/page.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`

- [x] Notification page is reachable from the notification bell in the sidebar
- [x] Notification page is reachable and shows a dropdown from the navbar bell
- [x] Admin can create a new notification
- [x] "Mark all as read" button is visible on the notifications page
- [x] Alerts tab exposes proactive fields with proper accessible ARIA attributes
- [x] Alerts tab auto-opens when inbox is empty
- [x] notif-07: Navbar drops the chat-only chrome (LLM Model Selector, on-device model badge, privacy chip) on the notifications inbox — tenant-scoped, per-agent and single-notification routes alike; an inbox is not a chat surface

---

## Journey 18: Analytics Dashboard (6 checkpoints) — `journeys/18-analytics-dashboard.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/analytics/page.tsx`, `app/platform/[tenantKey]/[mentorId]/analytics/users/page.tsx`, `app/platform/[tenantKey]/[mentorId]/analytics/topics/page.tsx`, `app/platform/[tenantKey]/[mentorId]/analytics/transcripts/page.tsx`, `app/platform/[tenantKey]/[mentorId]/analytics/financial/page.tsx`, `app/platform/[tenantKey]/[mentorId]/analytics/memory/page.tsx`

- [x] Overview tab loads with mini-cards (Messages, Active Users, Topics, Conversations), charts, and working time filters
- [x] Users tab loads with user metric cards and charts (Active Users, Access Times, User Details)
- [x] Topics tab loads with topic/conversation/message cards and rating/topics charts
- [x] Transcripts tab loads with average message, cost, and rating cards
- [x] Financial tab loads with cost cards and charts (per Day, by Provider, by LLM, per User)
- [x] Memory sub-item in the Analytics sidebar (rendered after Transcripts, gated by the SDK's `getVisibleAnalyticsTabs`) navigates to the memory analytics page

---

## Journey 19: Data Reports (18 checkpoints) — `journeys/19-data-reports.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/analytics/reports/page.tsx`, `app/reports/[tenantKey]/[reportName]/page.tsx`

- [x] Navigate to Data Reports tab from the Analytics page _(skips gracefully when no report data exists in env)_
- [x] All report cards display with download buttons _(skips gracefully when no report data exists in env)_
- [x] CSV editor dialog opens when clicking download on the User Report _(skips gracefully when no report data exists in env)_
- [x] CSV data is displayed in an editable table format _(skips gracefully when no report data exists in env)_
- [x] Cell values can be edited in the CSV editor _(skips gracefully when no report data exists in env)_
- [x] New row can be added in the CSV editor _(skips gracefully when no report data exists in env)_
- [x] Edited CSV saves successfully and triggers a file download _(skips gracefully when no report data exists in env)_
- [x] CSV editor closes without saving when Cancel is clicked _(skips gracefully when no report data exists in env)_
- [x] CSV editor closes when clicking the Close button _(skips gracefully when no report data exists in env)_
- [x] CSV editor has proper ARIA labels and roles _(skips gracefully when no report data exists in env)_
- [x] CSV editor opens for the User Metadata Report _(skips gracefully when no report data exists in env)_
- [x] Chat History report downloads directly without opening the CSV editor _(skips gracefully when no report data exists in env)_
- [x] Other download buttons are disabled while a report is generating _(skips gracefully when no report data exists in env)_
- [x] Report download page shows the preparing phase
- [x] Full report download flow completes end-to-end
- [x] Download Again button works after a completed download
- [x] Back Home button navigates to root
- [x] Error phase is shown for an invalid report name

---

## Journey 20: Dataset Management (30 checkpoints) — `journeys/20-dataset-management.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/datasets-tab/agent-datasets-tab.tsx`, `app/platform/[tenantKey]/workflows/[mentorId]/[id]/page.tsx`, `hooks/user-navigate.ts`, `lib/constants.ts`, `lib/config.ts`, `lib/utils.ts`. The Datasets tab and its Add Resources / Train-or-Delete / Retrain Schedule modals now come from the `@iblai/iblai-js` SDK (`@iblai/web-containers`, linked locally via yalc); `agent-datasets-tab.tsx` is the OS host wrapper around the SDK's `AgentDatasetsTab`. The workflow builder's File Search node renders the same SDK `AgentDatasetsTab` in picker mode inside the SDK `WorkflowEditor`; the OS workflow page only hands it the disabled resource types and max upload size. That picker has no e2e coverage while File Search is a planned step the builder hides (Journey 34's wf-16 was deprecated in iblai/iblai-platform#2827).

- [x] Datasets tab header and description display correctly (TC01)
- [x] Search input is visible and filters the dataset list (TC02–TC03)
- [x] "Add Resource" button opens the modal showing all resource types (TC04–TC05)
- [x] Table headers and dataset list (or empty state) render correctly (TC06–TC07)
- [x] Pagination controls work when datasets exist (TC08)
- [x] Visibility toggle and training status switch function correctly (TC09–TC10)
- [x] Schedule Retrain button opens the retrain modal (TC11)
- [x] In Progress badge displays during training; dataset link is clickable; dialog closes properly (TC14–TC16)
- [x] Loading states, token count format, and button tooltips are correct (TC17–TC19)
- [x] State (search input) is preserved after modal close and reopen (TC20)
- [x] PDF file can be uploaded successfully — exercised for real in journey 75's du-09 on a fresh mentor (TC21)
- [x] File upload cancellation (Escape from the resource dialog) is handled gracefully (TC28)
- [x] Markdown resource type is available in the Add Resources modal (TC30, issue #1117)
- [x] Markdown (.md) file can be uploaded and appears in the dataset list (TC31, issue #1117)

**Deterministic row actions (self-seeded mentor)** — TC10/13/24/25/26/27 used to scan whatever datasets happened to already exist on the shared tenant for "the first untrained switch" / "the first enabled schedule button", silently `return`ing when the tenant didn't happen to have a dataset in the right state. Rewritten so each test creates its own mentor and seeds exactly the row it needs through the real Add Resource UI (same pattern as journey 75), then hard-asserts the outcome. There is no dedicated per-row delete button any more — the training switch is the delete entry point: an untrained row's switch opens `TrainOrDeleteModal` ("What Would You Like to Do?"); a trained row's switch untrains immediately (no choice) and auto-opens `DeleteDatasetModal` ("Delete Dataset"). TC22 (image upload, never asserted the row) and TC23 (TXT upload, never asserted the row) were vestigial soft checks with no unique assertion — removed, since journey 75's du-07/du-04 already hard-assert both file types' rows.

- [x] Admin deletes a dataset by untraining a trained row and confirming Delete (TC10, rewritten)
- [x] Train-or-Delete modal shows the Train/Delete choice, description, and (for an uploaded file) no User-Agent field, for an untrained dataset (TC13, rewritten)
- [x] Admin trains an untrained dataset by clicking Train in the modal (TC24, rewritten)
- [x] Admin deletes an untrained dataset by clicking Delete in the modal (TC25, rewritten)
- [x] Admin untrains then deletes a trained dataset — verified via the underlying untrain PUT request firing before the delete confirmation (TC26, rewritten)
- [x] Retrain schedule interval is set via Weekly, persists across closing/reopening the modal, and is cleared back to no schedule (TC27, rewritten; needs a crawlable URL dataset — retrain scheduling is disabled for every uploaded-file type)
- [x] Train-or-Delete modal's User-Agent field is present for a web-crawler dataset and absent for an uploaded-file dataset (same self-seeded mentor)

**URL query-string sync** — the Datasets tab syncs its page/search state to `datasetsPage`/`datasetsSearch` query params (`agent-datasets-tab.tsx` + `hooks/user-navigate.ts`). Setting a search always implies a page reset, so page and search are never both non-default at once — the reload/deep-link checkpoints test each in isolation rather than a combined state the app can't produce. The pagination checkpoints (TC36–TC39) need more than one page of results (5 items/page), so each one **seeds its own fixture at runtime**: create a mentor, POST 12 tiny documents to the training API (3 pages — TC37 pages forward twice and TC38 searches from page 3), then delete the mentor in `afterAll` via `MentorTracker`. Seeding goes through `utils/dataset-seeding.ts` rather than the Add Resource UI, which costs ~20s per file. Nothing environment-specific is hard-coded: the tenant key, username and `dm_token` are read from `localStorage` at runtime and the mentor is the one the test just created. An earlier revision pointed these tests at a hand-seeded mentor identified by tenant key + id — that only resolved on the environment it was seeded on and sent every other admin to `/error/403`, so the tests timed out on navigation instead of running.

- [x] Typing in the datasets search debounces into the `datasetsSearch` URL query param, using `router.replace` so it doesn't stack history entries (TC32)
- [x] `datasetsSearch`/`datasetsPage` URL params clear when the edit mentor modal closes (TC33)
- [x] `datasetsSearch`/`datasetsPage` URL params clear when switching from Datasets to another tab (TC34)
- [x] Reloading the page after searching restores `datasetsSearch` and the search input from the URL (TC35)
- [x] Clicking a pagination page number pushes `datasetsPage` into the URL via `router.push` (TC36, self-seeded multi-page mentor)
- [x] Browser Back/Forward walk the visited `datasetsPage` values after paging forward twice (TC37, self-seeded multi-page mentor)
- [x] Searching while on page 3 drops `datasetsPage` (reset to page 1) and sets `datasetsSearch` (TC38, self-seeded multi-page mentor)
- [x] Reloading the page while paginated restores `datasetsPage` and the active pagination link from the URL (TC39, self-seeded multi-page mentor)

---

## Journey 21: Billing & Subscription (25 checkpoints) — `journeys/21-billing-and-subscription.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/subscription-wrapper/index.tsx`, `components/modals/modal-container.tsx`, `providers/index.tsx`, `lib/config.ts`

Billing is credits-only (SDK `@iblai/iblai-js` ≥ 2.73.0). An account is on the free trial (main tenant, badge "Trial", one "Upgrade" action that opens the "Choose Your Plan" picker) or on a plan (badge names it: Starter / Pro / Max / Ultra, the $0 plan reading "Starter" from `@iblai/iblai-js` 4.1.0; "Add Credits" always, "Manage Usage" + inline Auto Recharge with a card on file, "Change Plan" beside the badge once the backend names the plan — it opens the same picker in change mode, "Change Your Plan", with the current plan marked and "Upgrade to" / "Downgrade to" the others plus an "Add One-Time Credits" shortcut). Driven by the shared paywall helpers in `@iblai/iblai-js/playwright` plus `e2e/utils/plan-picker.ts` (both picker modes). The admin account's state depends on the environment, so each test reads it from the UI and asserts what that state must show; nothing charges a card or changes a plan. All tests skip gracefully when `current_tenant.show_paywall=false`.

**A. CreditBalance dropdown (nav-bar)**

- [x] CreditBalance trigger visibility matches `current_tenant.show_paywall`
- [x] CreditBalance trigger exposes accessible aria-label with credits info _(paywall-gated)_
- [x] Dropdown shows the plan badge (Trial, Starter or the plan name) _(paywall-gated)_
- [x] Dropdown footer matches the billing state via `expectCreditBalanceForCurrentPlan` (Upgrade on the trial; Add Credits on a plan, plus Manage Usage with a card) _(paywall-gated)_
- [x] On a plan with a card: Manage Usage, Add Credits, the inline Auto Recharge section and its Enabled/Disabled pill _(paywall-gated; skips on the trial or without a card)_
- [x] Dropdown shows the Remaining credits row with a numeric value _(paywall-gated)_
- [x] Manage Usage opens the Manage Usage (auto recharge) dialog _(card-gated)_
- [x] Add Credits opens the Add Credits dialog _(on a plan, with or without a card)_
- [x] Escape closes the dropdown
- [x] The Billing row offers Change Plan beside the badge on a known plan, and Upgrade (no Change Plan / Add Credits / Manage Usage) on the trial
- [x] Change Plan opens "Change Your Plan" (current plan marked with a disabled "Current Plan" button, "Upgrade to" / "Downgrade to" the others, Add One-Time Credits box, "contact our team" link); Upgrade opens "Choose Your Plan" ("Choose <name>" each, Pro "Most Popular"); Close closes it
- [x] Add One-Time Credits in the change-plan picker closes it and opens the Add Credits dialog
- [x] The Add Credits dialog offers $20 / $50 / $100, Other amount reveals "Amount (USD)", the submit reads "Add Credits" (card) or "Continue" (no card), and an empty amount is refused with "Please choose an amount"

**B. Billing tab (User Profile dialog)**

- [x] Billing tab opens via `?profileTab=billing` and the Credits card mounts _(paywall-gated)_
- [x] Credits / Auto Recharge cards match the billing state via `expectBillingTabForCurrentPlan` _(paywall-gated)_
- [x] Auto Recharge card is hidden on the trial and shown on a plan with a card on file _(paywall-gated)_
- [x] Manage Usage opens the Manage Usage dialog with toggle, threshold, amount, Cancel, Save Settings _(card-gated)_
- [x] Auto Recharge toggle inverts on click and restores on a second click _(card-gated)_
- [x] Auto Recharge threshold and amount inputs accept values _(card-gated)_
- [x] Add Credits button opens the Add Credits dialog _(on a plan, with or without a card)_
- [x] Plan label is consistent between the CreditBalance dropdown and the Billing tab _(paywall-gated)_
- [x] Credits card actions and sentence match the state: Upgrade + "You're on a free trial…" on the trial; Change Plan (when the plan is known) + Add Credits + "You're on the <plan> plan. Add credits whenever you need more." on a plan
- [x] Change Plan / Upgrade opens the plan picker in the matching mode (change / choose); Close returns to the tab

**C. Non-admin**

- [x] A gated action never opens the admin billing path: New Agent runs, opens the "Choose Your Plan" picker (a free-trial user) or the "Your organization has run out of credits" dialog with Contact Now; never the Add Credits dialog or `?profileTab=billing`
- [x] A non-admin who is not on the free trial has no credit balance trigger in the nav bar

---

## Journey 22: Disclaimers & User Agreement (19 checkpoints) — `journeys/22-disclaimers-and-user-agreement.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/disclaimers-tab/index.tsx`, `components/modals/edit-mentor-modal/tabs/disclaimers-tab/edit-user-agreement-modal.tsx`, `components/modals/edit-mentor-modal/tabs/disclaimers-tab/edit-disclaimer-modal.tsx`, `components/modals/edit-mentor-modal/tabs/disclaimers-tab/agreements-modal.tsx`, `constants/disclaimer.ts`

- [x] Admin enables User Agreement toggle and sees Active status _(creates fresh mentor; skips if non-admin)_
- [x] Admin disables User Agreement toggle and sees Inactive status _(creates fresh mentor; skips if non-admin)_
- [x] Admin edits User Agreement content and saves _(creates fresh mentor; skips if non-admin)_
- [x] Admin edits Advisory content and saves _(creates fresh mentor; skips if non-admin)_
- [x] Admin cancels User Agreement edit without saving — preview content unchanged _(creates fresh mentor; skips if non-admin)_
- [x] Save button is disabled when User Agreement content is empty _(creates fresh mentor; skips if non-admin)_
- [x] Admin copies User Agreement content to clipboard _(creates fresh mentor; skips if non-admin)_
- [x] Admin copies Advisory content to clipboard _(creates fresh mentor; skips if non-admin)_
- [x] Admin enables user agreement and non-admin must accept it before chatting _(creates fresh mentor; uses non-admin browser context)_
- [x] Admin disables user agreement and non-admin sends message without seeing agreement modal _(creates fresh mentor; uses non-admin browser context)_
- [x] Non-admin accepts user agreement and subsequent messages do not trigger modal again _(creates fresh mentor; uses non-admin browser context)_
- [x] Disclaimers tab shows both User Agreement and Advisory sections with correct controls _(creates fresh mentor; skips if non-admin)_
- [x] Advisory Edit modal opens with correct title, textarea, and Cancel/Save buttons _(creates fresh mentor; skips if non-admin)_
- [x] User Agreement Edit modal opens with correct title, textarea, and Cancel/Save buttons _(creates fresh mentor; skips if non-admin)_
- [x] View Agreements button appears/disappears in step with the User Agreement switch, in both directions _(#2507; creates fresh mentor; skips if non-admin)_
- [x] Agreements dialog shows a 0-count empty state when nobody has agreed yet; Escape closes only the agreements dialog, not the Edit Agent modal _(#2507; creates fresh mentor; skips if non-admin)_
- [x] Agreements dialog lists the non-admin who accepted the User Agreement, with a hoverable agreed-at tooltip showing the absolute time _(#2507; creates fresh mentor; uses non-admin browser context)_
- [x] Agreements dialog search filters by exact username, including the "no users match" state _(#2507; creates fresh mentor; uses non-admin browser context)_
- [x] Non-admin has no menu path to the Edit Agent modal at all, so never sees the View Agreements button _(#2507; uses non-admin browser context)_

---

## Journey 23: Mentor History Tab (9 checkpoints) — `journeys/23-mentor-history-tab.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/history-tab.tsx`, `hooks/use-history.ts`, `hooks/use-history/use-export-chat-history.ts`

- [x] History dialog is accessible (no WCAG violations)
- [x] Chat history list loads with conversations and supports pagination
- [x] Sentiment and topic filters narrow the conversation list
- [x] Individual conversation can be expanded to view the full transcript
- [x] Export button triggers a file download
- [x] Every row labels its owner (a real full name first, else email → username → "Anonymous"); a linked owner opens the shared Profile viewer without selecting the row
- [x] "Documents · N" / "Tools · N" chips and the per-turn "Show Details" panel appear only where the conversation carries extended data; a Documents chip opens the chat's "Retrieved Documents" dialog
- [x] A conversation that produced a canvas shows the chat's own "Open Canvas" card in the preview (none otherwise); the card opens the chat's canvas read-only in a dialog — title and Export only, no formatting toolbar, rename, version switch or editable content — which closes on Escape
- [x] Every conversation row on the first page shows its title and first-AI-reply preview as plain text (LaTeX converted to readable text, markdown stripped), with no raw `\(`, `\)`, `\[`, `\]`, `\text{`, `\textbf{` or `**`

---

## Journey 24: Mentor Memory Tab (6 checkpoints) — `journeys/24-mentor-memory-tab.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/memory-tab/index.tsx`, `components/modals/edit-mentor-modal/tabs/memory-tab/manage-memories.tsx`, `components/modals/edit-mentor-modal/tabs/memory-tab/learners-memories.tsx`, `components/modals/edit-mentor-modal/capability-gate.tsx`, `hooks/use-mentor-segments.ts`

The "Remember past conversations" (`enable_memory_component`) master toggle moved off Settings → Capabilities into an in-tab `CapabilityGate` at the top of the Memory tab itself (feat/2040). It auto-saves on click via `useEditMentorMutation` (optimistic local state) — no footer Save button involved. The Memory tab itself is now always mounted regardless of the toggle's value.

- [x] CP-24.1: Memory tab is visible in Edit Mentor modal
- [x] CP-24.2: In-tab "Remember past conversations" capability toggle can be enabled and disabled (auto-saves `enable_memory_component`, no footer Save button)
- [x] CP-24.3: Admin completes the full memory CRUD lifecycle in one flow: add a memory, edit its content, then delete it
- [x] CP-24.4: Admin manages memory categories (create, rename, delete)
- [x] CP-24.5: Memory button visibility in chat input reflects the Memory tab's in-tab capability toggle
- [ ] _(not-reproducible — RBAC off in default env)_ Memory capability toggle (`enable_memory_component`) is disabled when the user only has read access — unit-covered in `memory-tab.test.tsx`

---

## Journey 25: MCP (Model Context Protocol) Tab (4 checkpoints) — `journeys/25-mentor-mcp-tab.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/mcp-tab/index.tsx`, `components/modals/edit-mentor-modal/tabs/mcp-tab/connector-management-content.tsx`, `components/modals/edit-mentor-modal/tabs/mcp-tab/connector-dialogs.tsx`

- [x] MCP tab is visible in the Edit Mentor modal
- [x] MCP tab shows connector list or empty state
- [x] A new MCP connector can be added and appears in the list
- [x] An MCP connector can be deleted

---

## Journey 26: Projects (18 checkpoints) — `journeys/26-projects.spec.ts`

**Source files:** `app/platform/[tenantKey]/projects/page.tsx`, `app/platform/[tenantKey]/projects/[projectId]/[mentorId]/page.tsx`, `hooks/user-navigate.ts`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`, `components/chat/sdk-chat.tsx`, `components/modals/no-mentor-selected-modal.tsx`

- [x] A new project can be created from the sidebar
- [x] Project landing page shows the assigned mentor list and action buttons
- [x] A mentor can be added to a project
- [x] Project instructions (system prompt) can be set and saved
- [x] Project files modal opens cleanly (no crash) with Add Files button and either empty-state "No files found" or a populated table
- [x] Chatting within a project creates a session
- [x] A project can be renamed
- [x] A project can be deleted
- [x] Projects index page renders with h1 "Projects", subtitle, "Search projects..." input, and gradient "New Project" button when reached via the sidebar "Projects" nav button (no redirect back to chat) _(feat-1821)_
- [x] Projects index shows either project cards (name + agent count) or the empty-state "No projects found" / "Create your first project" _(feat-1821)_
- [x] "New Project" button on the index page opens the create-project modal _(feat-1821)_
- [x] Project cards show the project name and agent count; intentionally NO description and NO "Updated …" timestamp; kebab button aria-label="Project actions" shows Rename and Delete items _(feat-1821)_
- [x] Clicking a project card navigates to the project chat route /platform/\<tenantKey\>/projects/\<projectId\>/\<mentorId\> _(feat-1821)_
- [x] Kebab Rename flow on index page: modal accepts new name and card updates _(feat-1821)_
- [x] Kebab Delete flow on index page: confirmation dialog removes the card _(feat-1821)_
- [x] "LLM Model Selector" navbar button is visible on a mentor chat page but hidden on the projects index (isProjectsIndexPage guard) _(feat-1821)_
- [x] On projects index with no mentorId, clicking "New Chat" shows "No Agent Selected" modal; "Explore Agents" button navigates to /explore _(feat-1821)_
- [x] Clicking a project with no agents, on the Projects page or in the sidebar, shows a message and does not open it (#1984)

---

## Journey 27: User Invitations & Default Mentor (7 checkpoints; 2 pending) — `journeys/27-user-invitations-and-default-mentor.spec.ts`

**Source files:** `components/modals/settings-modal.tsx`, `app/platform/[tenantKey]/[mentorId]/page.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`

- [x] Admin can invite a user via email from the Settings modal
- [x] Invited user can sign up via the invite link (clean session)
- [x] Accepted invite is reflected correctly for the admin
- [x] Admin can set a default mentor in Advanced settings
- [x] Newly invited and registered user lands on the configured default mentor
- [ ] Invites in the sidebar opens the settings dialog on its own Invites tab, below Management in the menu: the "Organization settings" dialog opens with Invites current in its menu, directly below Management, the content shows the "Invites" heading, the email field and Send Invite with no "Invite Users" title of its own, and the small "Invite Users" dialog does not open on top _(pending: fails until the app moves to the `@iblai/iblai-js` release that adds the Invites tab to the Organization settings menu (`PlatformAccountSheet` tab `invites`); flip to covered once journey 27 runs green)_
- [ ] Organization settings lists Onboarding as its own tab below Invites, and Management has no Onboarding tab: the menu reads Management, Invites, Onboarding in that order, opening Onboarding shows the "Onboarding" heading and the agent search box, and Management keeps Applications with no Onboarding tab beside it _(pending: fails until the app moves to the `@iblai/iblai-js` release that moves Onboarding out of Management into its own tab of the Organization settings menu (`PlatformAccountSheet` tab `onboarding`); flip to covered once journey 27 runs green)_

---

## Journey 28: App Overview & Navigation UI (15 checkpoints) — `journeys/28-app-overview-and-navigation-ui.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`, `components/modals/llm-provider-selection-modal.tsx`

- [x] Header renders all expected components
- [x] Current mentor dropdown responds to clicks
- [x] User profile dropdown buttons function correctly
- [x] Sidebar renders all expected components including Vector document button
- [x] Vector document button is visible in the sidebar
- [x] LLM provider modal opened from the navbar hides the configuration header _(ov-06 — uses a loose regex locator wrapped in an `isVisible().catch()` conditional around the whole test body; superseded by the stronger ov-13 below, kept for now)_
- [ ] LLM provider modal inside Edit Mentor retains the configuration header _(ov-07 — currently a vacuous assertion, `expect(typeof headerVisible).toBe('boolean')`, which passes regardless of whether the header is shown; flagged for a follow-up fix, not corrected in this change)_
- [x] Admin: LLM name span on desktop has `overflow:hidden`, `text-overflow:ellipsis`, `whitespace:nowrap` _(navbar overflow fix: ov-08)_
- [x] Admin: nav element does not overflow the viewport width on desktop _(navbar overflow fix: ov-09)_
- [x] Admin: LLM name span `max-width` is at most 150 px on desktop _(navbar overflow fix: ov-10)_
- [x] Admin: nav does not overflow on mobile (Pixel 5); with credit balance visible the LLM name span shrinks to ≤100 px _(navbar overflow fix: ov-11)_
- [x] Admin: nav does not overflow on mobile when credit balance is hidden; LLM name span stays ≤150 px _(navbar overflow fix: ov-12)_
- [x] Admin opens the navbar LLM selector modal (`navbarPage.openLlmProviderModal`, dialog name "LLM Providers") and the "LLM Configuration" heading/description are absent — proves the OS wrapper's `showConfigurationHeader={false}` prop reaches the SDK `AgentLLMTab` component _(ov-13)_
- [x] Admin sidebar footer mirrors the SDK tenant-settings (`Account`) rail: a "Memory" entry sits with Secrets, API and Advanced (admin-only — no dedicated RBAC permission, so a non-admin never gets it via RBAC alone; hidden when an admin flips to learner mode) and clicking it opens the SDK's whole organization Account dialog ("Organization settings", the `PlatformAccountSheet` the LMS sidebar opens) landed on its Memory tab — the Memory heading ("Manage user global memories and agent memories.") above the SDK `MemoryAdminTab` (Global / Agent sub-tabs, or the memsearch-disabled notice; the Agent sub-tab renders the agents section) with the tab rail beside it, Memory marked current and Management, API, Secrets and Advanced one click away; Escape closes the dialog _(ov-14)_
- [x] Each admin footer row the admin sees (Management and Monetization when allowed; API, Secrets, Memory and Advanced always) opens the same organization Account dialog ("Organization settings", the SDK `PlatformAccountSheet`) with that tab's heading shown and its rail entry marked current; every footer tab is also in the rail, and clicking Secrets in the rail from Advanced switches the page and the current entry without closing the dialog; Escape closes it _(ov-15)_

---

## Journey 29: Accessibility — WCAG 2.1 AA (28 checkpoints; 4 deprecated, 1 pending) — `journeys/29-accessibility-wcag.spec.ts`

**Source files:** `components/accessibility/accessibility-toolbar.tsx`, `components/accessibility/floating-accessibility-button.tsx`, `components/chat/ai-message-copy.tsx`, `components/chat/sdk-chat.tsx`, all major modals and dialogs

- [x] Homepage has no accessibility violations
- [x] Mentors catalog (Explore page) has no accessibility violations
- [x] Create Mentor modal meets accessibility guidelines
- [ ] Invites screen meets accessibility guidelines: Invites in the sidebar opens the "Organization settings" dialog on its own Invites tab, and the dialog (menu, "Invites" heading, invite form and list) has no violations _(pending: fails until the app moves to the `@iblai/iblai-js` release that adds the Invites tab to the Organization settings menu (`PlatformAccountSheet` tab `invites`); flip to covered once journey 29 runs green)_
- [x] Settings modal meets accessibility guidelines
- [x] Embed dialog is accessible
- [x] Dataset dialog is accessible
- [x] Mentor Settings dialog is accessible
- [x] LLM provider dialog is accessible
- [x] Prompts dialog is accessible
- [x] Agent Capabilities (Settings > Capabilities) dialog is accessible
- [x] Add Resources dialog is accessible
- [x] History dialog is accessible
- [x] Safety dialog is accessible
- [x] API key dialog is accessible
- [x] While streaming, textarea stays focused and stop-streaming button is NOT focused (issue #576 updated by #1904)
- [x] After streaming ends, textarea stays focused and copy button is NOT focused (issue #576 updated by #1904)
- [x] Keyboard Tab onto the copy button still opens the tooltip via `:focus-visible` (issue #576, fixme pending Radix :focus-visible CI verification)
- [x] ~~My Mentors dialog meets accessibility guidelines~~ _(deprecated in #1431 — MyMentorsModal removed)_
- [x] Plus / Microphone / Send composer buttons expose accessible names via `aria-label` (WCAG 4.1.2, issue #1596)
- [x] ~~Chat composer stays visible at 640 px viewport width when canvas is open — WCAG 1.4.10 Reflow (issue #1596)~~ _(deprecated — reflow refactor reverted as out-of-scope; WCAG 1.4.10 tracked separately)_
- [x] ~~Exactly one `#chat-input-textarea` exists in the DOM when canvas is open at 640 px — no duplicate mobile composer (issue #1596)~~ _(deprecated — reverted with the reflow refactor)_
- [x] ~~Skip-link keyboard journey: Tab makes "Skip to chat input" link visible, Enter moves focus to `#chat-input-textarea` — WCAG 2.4.1 (issue #1596)~~ _(deprecated — skip-link reverted as out-of-scope; WCAG 2.4.1 tracked separately)_
- [x] Chat textarea has focus on mount when the composer is enabled and not in embed mode (issue #1904)
- [x] Press Enter to send — textarea retains focus during streaming; stop button is NOT focused (issue #1904)
- [x] Click Send button — textarea retains focus; `onMouseDown` `preventDefault` prevents focus theft (issue #1904)
- [x] After streaming ends, textarea retains focus and copy button is NOT focused (issue #1904)
- [x] Stop-streaming button is NOT focused while streaming is active (issue #1904)

---

## Journey 30: Advanced CSS / JS Customization (8 checkpoints) — `journeys/30-advanced-css-js-customization.spec.ts`

**Source files:** `components/modals/advanced-settings-modal.tsx`

- [x] Advanced CSS section is displayed in the Advanced settings tab
- [x] Advanced CSS section can be expanded and collapsed
- [x] Save button is disabled when no CSS changes have been made
- [x] Save and Discard buttons become enabled when CSS is modified
- [x] Discarding CSS changes restores the previous value
- [x] Valid CSS shows a success validation status
- [x] Invalid CSS shows a validation error message
- [x] Advanced CSS section has proper accessibility attributes

---

## Journey 31: Mobile View (9 checkpoints) — `journeys/31-mobile-view.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/page.tsx`, `app/platform/[tenantKey]/[mentorId]/explore/page.tsx`, `components/modals/edit-mentor-modal/tabs/datasets-tab/agent-datasets-tab.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/learner-mode-switch.tsx`

- [x] Sidebar navigation displays correct menu items on mobile (Pixel 5 viewport)
- [x] Mentor dropdown works correctly in mobile view
- [x] User profile button works correctly in mobile view
- [x] Navbar components render correctly in mobile view
- [x] Explore page title, description, and tabs display correctly on mobile
- [x] Search and mentor cards work correctly on mobile
- [ ] ~~Dataset upload and untrain/delete flow works on mobile~~ _(deprecated: a normal user gets no Add Resource, see Journey 144)_
- [x] Admin on mobile opens the account sheet and sees Admin/User labels (not Instructor/Learner) in its User or Admin group, and the pressed side flips when toggled (#2592, #2765)
- [x] Issue #121: on an iPhone 14 viewport the chat page's html and body have `overscroll-behavior: none` (computed), so swiping up cannot scroll the app shell and leave a blank gap

---

## Journey 32: Multi-Tenancy, Advertising & Auth Customization (15 checkpoints; 1 deprecated) — `journeys/32-multi-tenancy-advertising-and-auth-customization.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/page.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`, `components/modals/create-mentor-modal.tsx`, `app/sso-login/page.tsx`

- [x] Enterprise tenant: new mentor can be created from the sidebar dialog
- [x] Enterprise tenant: new mentor can be created from the Settings dialog
- [x] Enterprise tenant: sidebar open/close behavior works correctly
- [x] Enterprise tenant: platform logo navigates home
- [x] Enterprise tenant: New Chat navigation and sidebar items function correctly
- [x] Advertising tenant: anonymous user can access a public mentor without logging in
- [x] Admin can customize authentication SPA branding; unauthenticated user sees customization
- [x] Advertising tenant: user can log in to the advertising tenant mentor _(env-gated: set ENABLE_ADVERTISING_LOGIN_TEST=true after the session_id UUID bug is fixed in new-user onboarding)_
- [x] Help Center toggle controls dropdown and embed visibility _(serial mode added to prevent parallel browser interference)_
- [x] Help Center URL updates correctly in the dropdown and embed menu _(serial mode added)_
- [x] ~~Enterprise tenant: new mentor can be created from the My Mentors dialog~~ _(deprecated in #1431 — MyMentorsModal removed; covered by sidebar dialog flow above)_
- [x] Direct-URL redirect invariant: an unauthenticated visit to a mentor URL lands on that exact tenant+mentor after logging in, not the default tenant _(env-gated: set SECOND_TENANT_MENTOR_URL; locks in the `resolveSsoRedirectPath` fix in `lib/sso-redirect.ts`)_
- [x] Direct-URL redirect invariant: visiting a second tenant's mentor URL while signed into a different tenant lands on that exact tenant+mentor _(env-gated: SECOND_TENANT_MENTOR_URL)_
- [x] Direct-URL redirect invariant: visiting a mentor URL while already signed into that same tenant lands there directly with no auth/tenant-switch detour
- [x] Direct-URL redirect invariant: a user with no access to the visited tenant is denied (routed to `/error/403`), not silently redirected to the default or visited tenant _(env-gated: set NO_ACCESS_TENANT_MENTOR_URL to a tenant with self-join disabled; see the discovery notes in the spec — there is no 409 "no access" page in the current codebase)_

---

## Journey 33: UI Render Console Errors (2 checkpoints) — `journeys/33-ui-render-console-errors.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/page.tsx`, `lib/register-sw.ts`

- [x] Non-admin goes to the platform URL and sees no render failures or console errors
- [x] ui-err-02: With `sw.js` blocked (`context.route` abort; `page.route` does not see service-worker script fetches) the app still loads and the failed registration logs a `[SW Registration]` `console.warn`, never a `console.error` (iblai-platform#3106). Uses the admin `page`, since the check is role-independent.

---

## Journey 34: Workflows (73 checkpoints; 1 deprecated) — `journeys/34-workflows.spec.ts`

**Source files:** `app/platform/[tenantKey]/workflows/[mentorId]/page.tsx`, `app/platform/[tenantKey]/workflows/[mentorId]/[id]/page.tsx`. The workflow builder itself — `WorkflowsList`, `WorkflowEditor`, `WorkflowCanvas`, `NodeConfigPanel`, `ClassifierPanel`, `WorkflowPreviewChat` and the definition helpers — lives in the SDK at `packages/web-containers/src/components/workflows/` and is imported from `@iblai/iblai-js/web-containers/next`; the two OS pages are thin route wrappers that pass the route ids, user identity, socket URL, RBAC / free-trial gate and dataset upload config, and turn its callbacks into navigation (back, the list after a delete, the edit-agent modal for an Agent step).

- [x] Workflows page displays heading, description, and Create Workflow button
- [x] Search input is visible on the workflows list page
- [x] Search filters the workflows list by name
- [x] A new workflow can be created and shows the canvas with a Start node
- [x] An existing workflow can be opened from the list
- [x] A workflow can be deleted and no longer appears in the list
- [x] Workflow editor displays Save, Publish, and Preview buttons in the toolbar
- [x] New workflow shows Active status badge
- [x] Workflow name can be renamed inline via the pencil button
- [x] Workflow can be saved without errors
- [x] Default nodes (Start, Agent and End) are visible with two connections between them (Start to Agent, Agent to End)
- [x] The editor header offers Activate / Deactivate and Delete: as buttons while the header has room, otherwise in More workflow options
- [x] Preview mode can be entered and exited; Close preview, New Chat, and Publish are visible
- [x] Canvas and chat panel are visible in preview mode
- [x] Publishing: a new workflow (Start, Agent, End) is published as created (200, with a `published_at`), Workflow published shows and the status is Active; once its End step is deleted the backend refuses it (400, the error Add an End step...); a published workflow can be deactivated back to Draft
- [x] ~~File Search node's dataset picker dialog (the SDK Datasets tab in picker mode, page/search kept in its own state): opening/searching/paging never touch the `datasetsPage`/`datasetsSearch` URL params; picking a row closes the dialog and shows the dataset name with a Change button; reopening highlights the previously selected row (self-seeded mentor)~~ _(deprecated in iblai/iblai-platform#2827 — File Search can't run in a workflow yet, so the step list no longer offers it)_
- [x] Hovering a step and clicking its trash button removes it from the canvas and the saved workflow
- [x] Step panel header Delete button removes the step and closes the panel
- [x] The Agent step's trash button removes it along with both its connections (to Start and to End) from the canvas and the saved workflow, and End stays
- [x] Selecting a connection and clicking Delete Connection removes it
- [x] Pressing Delete with a connection selected removes only that connection
- [x] Start step: Number and Boolean state variables are listed and saved with typed defaults
- [x] Start step: Remove {name} asks to confirm in the Delete Variable dialog (Cancel keeps it, Delete removes it); an invalid or taken name keeps Save disabled
- [x] Set State: To Variable lists Start variables (never Variable 1); New creates and selects a variable
- [x] Set State: connected into the run, it saves data.assignments and the validate response has no message about the step's own settings (the step is first connected Start → step → End, since the backend only checks a step a path from Start reaches)
- [x] Transform: connected into the run, it saves data.expressions and the validate response has no message about the step's own settings (the step is first connected Start → step → End, since the backend only checks a step a path from Start reaches)
- [x] While: an invalid Max Iterations (0) shows the whole-number error; connected into the run (Loop and Done to End), a valid Condition and Max Iterations are saved, and the validate response has no message about the step's own settings (the step is first connected Start → step → End, since the backend only checks a step a path from Start reaches)
- [x] While Loop and Done handles save edges with sourceHandle continue and done
- [x] If / Else: connected into the run (condition and Else to End), it saves data.conditions[0].expression, and the validate response has no message about the step's own settings (the step is first connected Start → step → End, since the backend only checks a step a path from Start reaches)
- [x] If / Else condition-0 and else handles save edges
- [x] Legacy field names (including a two-way If / Else) open marked Unsaved with no auto-save; Save stores the new names and condition-0/else edges and clears Unsaved
- [x] If / Else: rewiring the If output to a second step leaves a single connection from that output
- [x] Start variable in use by a Set State step: Remove opens Variable In Use listing the step; Cancel keeps the variable
- [x] Adding a Note: the validate response after its save has no error, warning or notice and none about the Note, and no banner shows (the banner never opens by itself while building)
- [x] Once the backend's node types are on screen, the step list offers Classifier and leaves out every node type the backend marks planned (today File Search, Guardrails, MCP and User Approval)
- [x] Classifier: a new one is saved with `answer_type` `choice`, model `iblai` and categories `category_1`/`category_2`; renaming Category 1 to Billing saves its id as `billing`; connecting its Fallback to an End saves an edge with sourceHandle `fallback`
- [x] Agent step added from the step list is saved with no `mentor_id` and shows no Agent Settings button (it has no agent yet); once connected into the run, publishing it is refused (400) and the banner opens with an error line linked to the step (`data-step-id`) that says No agent selected; clicking its card opens its panel like any other step, with an empty Instructions box, and its Output Variable is saved as `output_variable`
- [x] If / Else: a new one is saved right away with one empty condition (`conditions [{caseName: '', expression: ''}]`)
- [x] While: Loop and Done show Not connected until each is connected
- [x] Classifier Try (`classifier-test` mocked): the instructions are saved (by Try or the auto-save) before the answer shows; Try sends the step and the Sample Message, and shows the answer (Billing (0.90))
- [x] Preview: the Preview chat input is usable for the signed-in editor (never "You don't have permission to chat"), the whole message box stays on screen below the app's top bar even when the chat is taller than the page (checked in a 360px-tall window), and a message sent from it goes out on the socket with `preview: true`
- [x] Unpublished changes shows beside the status only while a published copy exists: with the workflow GET mocked to `published_at` set and `has_unpublished_changes` true it shows; after a save refetches it with `published_at` null it is gone
- [x] A step with a result (here a Transform) has a Copy button just before Delete, on its card and in its settings header (Copy, Delete, Close, checked by position); both copy `{{steps.<id>}}`, the form an Agent's Instructions take, and the card's button copies without opening the step (Chromium only: the other browsers don't let a test read the clipboard)
- [x] Cmd+S (Ctrl+S off a Mac) while typing in a step's field saves the workflow (the PATCH carries the new Key and the Workflow saved toast shows) and the keydown is default-prevented, so the browser's Save Page dialog never opens
- [x] At 1600px every editor header action (Delete, Deactivate, Preview, Save, Publish) is a 36px button with no More workflow options menu; at 900px Delete has moved into that menu and Publish is still a button (they move in that order: Delete, Activate / Deactivate, Preview, Save, Publish)
- [x] Phone (393x852, touch; the phone checkpoints skip Firefox, which has no isMobile; the two that drag through CDP and the tap check run in Chromium only): a workflow created at phone size opens with its default steps fitted into view (the whole Start, Agent and End steps on screen); the step list is in the page but hidden beside the canvas, and the canvas's Add Step button opens a sheet (dialog named Add Step) listing the steps; tapping Transform there closes the sheet and the new step lands fully on screen
- [x] Phone: a one-finger drag on bare canvas pans it (the step layer's transform changes) and a two-finger pinch outwards raises the zoom percentage in the canvas toolbar (touch sent through CDP `Input.dispatchTouchEvent`, since Playwright's touchscreen only taps, so Chromium only)
- [x] Phone: every canvas toolbar button (Pan, Select, Undo, Redo, Zoom Out, Zoom In) is fully on screen, and tapping the Start step opens its settings panel fully inside the 393px screen
- [x] Phone: pressing a While step's Done connection dot and dragging one finger onto the Agent step connects them (the auto-save carries an edge to `mentor-1` with sourceHandle `done`) and Done's Not connected note goes away (the drag goes through CDP, so Chromium only)
- [x] Phone Preview: the canvas is hidden and the chat takes the whole width; its message box is editable, fully on screen and as wide as the screen apart from the chat's padding
- [x] Phone: tapping the middle of the Start-to-Agent connection selects it (Delete Connection shows where the finger is) without deleting it, and tapping the top-right corner of the unselected Agent step on the outer part of the spot where its Delete button shows once the press selects the step (past the card, since a tap inside it goes to the Agent Settings button nearby), deletes neither the step nor the connection
- [x] Cmd+Z (Ctrl+Z off a Mac) right after adding a Transform removes it (the auto-save no longer has it), Cmd+Shift+Z (Ctrl+Shift+Z) brings it back, and Delete after clicking the step, with its panel open, removes it
- [x] Clicking the default Agent step opens its step settings panel (Instructions), like any other step; its gear, named Agent Settings, opens that agent's Edit Agent dialog and no step panel
- [x] The validation banner has a header named Warnings and Errors followed by its counts (e.g. 1 error, 1 step not connected), matching the listed lines; shown here by a refused publish of a workflow with its End deleted and an unconnected Transform added; the header carries no alert icon, and every listed line has the icon of its kind (`data-problem-kind` error, warning or notice)
- [x] Insert Variable or Step: the icon button on a Transform's Value opens a searchable picker; choosing the Start variable `counter` inserts `variables['counter']` at the caret (in front of the typed ` + 1`), returns focus to the field with the caret right after it, and the auto-save carries the expression; on the Agent step's Instructions the same picker inserts `{{variables.counter}}` at the caret and the auto-save carries it
- [x] Copy and paste steps: with a Transform selected, Cmd+C then Cmd+V (Ctrl off a Mac) adds a copy with a new id that the next auto-save carries, and Cmd+Z (Ctrl+Z) removes the copy again
- [x] Wheel over bare canvas: a plain wheel pans it (the step layer's transform changes, the zoom percentage does not), and the wheel with Cmd (Ctrl off a Mac) held, as a trackpad pinch arrives, raises the zoom percentage
- [x] Canvas toolbar tooltips show the keyboard shortcut in brackets: hovering Undo (once there is a change) shows Undo (⌘Z) on a Mac and Undo (Ctrl+Z) elsewhere (the test decides Mac with the editor's own check of the browser's reported platform, so WebKit, whose Desktop Safari user agent claims a Mac, expects ⌘Z); its accessible name stays Undo and it carries `aria-keyshortcuts`
- [x] Validation lines link to their step: after an unconnected Transform is added and saved and the workflow is published (200, banner collapsed, opened from its header), the notice line marked with that step's id (`data-step-id`, so a backend rewording of the message changes nothing) shows the tooltip Show Transform on hover, and clicking it opens that step's settings panel (Delete Transform) with the step on screen
- [x] Undo in a text field is the field's own: in the Agent Instructions (resizable up and down) Cmd+Z or Ctrl+Z takes back a run of typing in one step and Cmd/Ctrl+Shift+Z brings it back, an insert from Insert Variable or Step is taken back in one step, and the keys never reach the canvas: a Transform added before stays, even after Cmd+Z in the still-empty field
- [x] Add buttons sit with their rows: in the settings of a Transform, a Set State and an If / Else the Add button comes right under the rows it adds to, above the expression hint and the Step IDs list
- [x] A refused publish lists what to fix: publishing a workflow whose End step was deleted gets a 400, the toast Workflow has validation issues (never Failed to publish workflow) and the banner, absent until then, opens with the missing End step error line (`data-problem-kind` error)
- [x] Choosing an agent: an Agent step's Select opens the Select Agent dialog, where searching for the last word of the workflow's name returns the workflow's own agent (named after the workflow) from the backend, yet the dialog lists no agents; picking the first agent closes the dialog, the auto-save carries its `mentor_id` and the card gets its Agent Settings gear
- [x] Classifier answer types and chat history: choosing Answer Type Yes or No saves `answer_type` `noul` and shows true, false and fallback outputs (no category ones); under Advanced, turning on Include Chat History saves `include_history.enabled` true, and the switch shows on in the admin Users blue (Tailwind blue-500)
- [x] Running a workflow in Preview: built in the editor as Start → If / Else (condition `'refund' in input`) → a Transform on each branch setting `output` to `'Refund path'` or `'General path'` → the default End, with the Agent step deleted, the saved workflow has no validation errors; in Preview, "I want a refund" gets exactly Refund path and then "hello" gets exactly General path (no model involved: End replies with the Transform's output)
- [x] Running an Agent step in Preview: in a workflow of a freshly created agent (its virtual machine turned off, so it answers without starting one), the default Agent step, already connected to the default End, keeps that agent's `mentor_id` and saves with no validation errors; a message sent in Preview gets the agent's own reply, neither empty nor the workflow's "went wrong" apology
- [x] A published workflow answers its own agent's chat: the If / Else workflow above publishes (200, returning the `entry_mentor_id` of the agent created with the workflow), and in a second tab that agent's normal chat answers "I want a refund" with exactly Refund path
- [x] A new workflow opens with no Warnings and Errors banner: the validation the editor makes on open comes back with no errors or warnings
- [x] Building shows no banner: adding an unconnected Agent step and waiting for its auto-save (and the check after it) shows no Warnings and Errors header or list
- [x] The banner's X hides it: a refused publish (End deleted) opens it, the X in its header closes it, and the next refused publish shows it again
- [x] A step no path from Start reaches gets a grey notice: publishing a workflow with an unconnected Transform succeeds (200) and shows the banner collapsed, titled Not Connected with 1 step; opened, it holds a grey notice line (`data-problem-kind` notice, info icon) linked to the Transform by `data-step-id`, with no error line
- [x] End has only an input connection point on the canvas: the Agent step has one output dot and End has none, only its input dot
- [x] Spare steps left unconnected do not stop a run: with an Agent step that has no agent and an empty Transform added beside the If / Else workflow of wf-65 and not connected, the validate response after their auto-save has no errors and a notice for each, Preview replies Refund path and General path exactly as in wf-65, and no banner opens

---

## Journey 35: Tenant Explore Page (9 checkpoints) — `journeys/35-tenant-explore-page.spec.ts`

**Source files:** `app/platform/[tenantKey]/explore/page.tsx`, `app/platform/[tenantKey]/notifications/layout.tsx`, `hooks/user-navigate.ts`

- [x] Tenant explore page renders with sidebar and navbar visible
- [x] Mentor cards render on tenant explore page
- [x] Mentors button stays on explore page
- [x] Clicking a mentor card navigates to that mentor from tenant explore page
- [x] New Chat button shows "No Agent Selected" modal on tenant explore page (admin)
- [x] Workflows button shows "No Agent Selected" modal on tenant explore page (admin)
- [x] "Explore Agents" button in No Agent Selected modal navigates to explore
- [x] Notifications button navigates to notifications page with sidebar and navbar
- [x] No 404 API calls for mentor public settings when mentorId is undefined

---

## Journey 36: Copy Mentor (13 checkpoints) — `journeys/36-copy-mentor.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/settings-tab.tsx`

- [x] Copies toggle shows Copy button when enabled and hides it when disabled
- [x] Copy Mentor modal opens with correct defaults (pre-filled name, training data toggle, Cancel/Copy buttons)
- [x] Copy Mentor modal closes via Escape key
- [x] Mentor can be copied with default name and user navigates to the new mentor
- [x] Mentor can be copied with a custom name
- [x] Copy button is disabled when mentor name is empty
- [x] Mentor can be copied without including training data
- [x] Mentor copied with training data has datasets on the copy
- [x] Mentor copied without training data has no datasets on the copy
- [x] Mentor can be copied to a different tenant _(env-gated: requires user with multiple admin tenants)_
- [ ] _(not-reproducible — RBAC off in default env)_ Allow Copies toggle (`forkable`) is disabled and omitted from the settings PUT payload when the user only has read access — unit-covered in `settings-tab.test.tsx`

---

## Journey 37: Voice Call and Screen Share in Canvas (9 checkpoints) — `journeys/37-voice-call-and-screen-share-in-canvas.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

- [x] Non-admin screen share button has `type="button"` and does not submit the chat form
- [x] Non-admin clicking screen share activates screen sharing, not form submit
- [x] Non-admin voice call button has `type="button"`
- [x] Admin screen share button has `type="button"` and does not submit the chat form
- [x] Admin clicking screen share activates screen sharing, not form submit
- [x] Admin voice call button has `type="button"`
- [x] Admin creates mentor, enables tools, opens canvas; voice call opens dialog
- [x] Admin creates mentor, enables tools, opens canvas; screen share activates
- [x] Admin creates mentor, enables tools, opens canvas; screen share does not submit form

---

## Journey 38: Tenant Memory System Toggle (1 checkpoint) — `journeys/38-tenant-memory-system-toggle.spec.ts`

**Source files:** `components/modals/settings-modal.tsx`

- [x] TMS-38.1: Admin toggles Memory System in Advanced tab and the chat Memory button reflects it

---

## Journey 39: Audit Log (9 checkpoints) — `journeys/39-audit-log.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/analytics/audit/page.tsx`, `app/platform/[tenantKey]/[mentorId]/analytics/layout.tsx`, `components/modals/edit-mentor-modal/tabs/audit-log-tab.tsx`, `hooks/use-mentor-segments.ts`

- [x] AL-39.1: Admin opens Analytics and navigates to Audit tab, sees audit content or empty state
- [x] AL-39.2: Admin opens Edit Mentor and selects Audit tab, sees audit content or empty state
- [x] AL-39.3: Admin opens Audit Log tab from navbar mentor dropdown
- [x] AL-39.4: Audit tab header shows correct title and description in Edit Mentor
- [x] AL-39.5: Admin can navigate between Audit and other tabs in Edit Mentor
- [x] AL-39.6: Audit Log analytics page is accessible via direct URL navigation
- [x] AL-39.7: Non-admin user does not see Audit tab in the mentor dropdown
- [x] AL-39.8: Non-admin user does not see Audit tab in the Analytics tab bar (view_audit_logs RBAC)
- [x] AL-39.9: Non-admin user visiting audit page directly does not see audit content (view_audit_logs RBAC)

---

## Journey 40: AI Message Read Aloud (3 checkpoints) — `journeys/40-ai-message-read-aloud.spec.ts`

**Source files:** `components/chat/ai-message-bubble.tsx`, `components/chat/ai-message-speak.tsx`, `components/chat/chat-messages/index.tsx`

- [x] SPEAK-40.1: Read Aloud button is visible on an AI response with `aria-pressed="false"`
- [x] SPEAK-40.2: Clicking Read Aloud toggles label to Stop Reading Aloud with `aria-pressed="true"` and triggers `speechSynthesis.speak`
- [x] SPEAK-40.3: Clicking Stop Reading Aloud resets to Read Aloud with `aria-pressed="false"` and calls `speechSynthesis.cancel`

---

## Journey 41: Mentor Access Tab (10 checkpoints) — `journeys/41-mentor-access-tab.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/access-tab/index.tsx`, `components/modals/edit-mentor-modal/tabs/access-tab/add-access.tsx`, `components/modals/edit-mentor-modal/tabs/access-tab/update-access.tsx`, `components/modals/edit-mentor-modal/tabs/access-tab/shared.ts`

- [x] AC-41.1: Access tab label is visible in the Edit Mentor modal sidebar
- [x] AC-41.2: Access Control heading and description render correctly
- [x] AC-41.3: Access tab shows roles table or empty state — never a blank crash screen
- [x] AC-41.4: Each policy row shows role name, user count badge, and edit button
- [x] AC-41.5: Create Role Access dialog opens with role selector and can be cancelled
- [x] AC-41.6: Pencil edit button opens "Manage \<Role\> Access" dialog with RoleAccessPanel
- [x] AC-41.7: Selecting a role in Create dialog enables the Create button
- [x] AC-41.8: Manage access dialog shows assigned users section or no-users placeholder
- [x] AC-41.9: Error state Try Again button is present when the error banner renders
- [x] AC-41.10: Closing the manage dialog via Escape or click-outside clears editing state

---

## Journey 42: Suggested Prompts (12 checkpoints) — `journeys/42-suggested-prompts.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/prompts-tab.tsx`, `components/modals/edit-mentor-modal/tabs/prompts-tab/copy-button.tsx`

- [x] Admin opens the Prompts tab and sees the Suggested Prompts section
- [x] Admin adds a new suggested prompt from the Prompts tab
- [x] Admin edits a suggested prompt from the Prompts tab
- [x] Admin sees Run buttons on suggested prompts in the Prompts tab
- [x] Admin runs a suggested prompt and the chat input is populated
- [x] Admin sees the See More button when more than the page size of prompts exist
- [x] Admin sees Delete buttons on suggested prompts in the Prompts tab
- [x] Admin deletes a suggested prompt from the Prompts tab
- [x] Admin opens the Prompt Gallery from the chat area
- [x] Admin sees prompt cards with Delete buttons in the Prompt Gallery
- [x] Admin deletes a prompt from the Prompt Gallery in the chat area
- [x] Admin in user mode can see and run admin-created prompts but cannot edit, delete, or add

---

## Journey 43: Persistent Chat Input Label — WCAG 3.3.2 (10 checkpoints) — `journeys/43-persistent-chat-input-label.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

Requires `DM_URL` env var. Tests are skipped when `DM_URL` is unset.

- [x] PCIL-43.1: Label has `sr-only` class when `persistent_chat_input_label` flag is `false`
- [x] PCIL-43.2: Textarea placeholder is `"Ask anything"` when flag is `false`
- [x] PCIL-43.3: `aria-labelledby` wires textarea to label element when flag is `false`
- [x] PCIL-43.4: User can send a message when flag is `false`
- [x] PCIL-43.5: Label is visually visible (`block`, not `sr-only`) when flag is `true`
- [x] PCIL-43.6: Textarea placeholder is empty string when flag is `true`
- [x] PCIL-43.7: `aria-labelledby` and label text are intact when flag is `true`
- [x] PCIL-43.8: User can send a message when flag is `true`
- [x] PCIL-43.9: `setTenantMetadataFlag` helper reads `dm_token` from localStorage and PATCHes the DM API
- [x] PCIL-43.10: Flag is restored to its original value in `afterEach` to avoid contaminating subsequent runs

---

## Journey 44: CLAW Advanced Sandbox (14 checkpoints) — `journeys/44-claw-advanced-sandbox.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/sandbox-tab.tsx`, `components/modals/edit-mentor-modal/tabs/prompts-tab.tsx`, `hooks/use-mentor-segments.ts`

The Sandbox tab used to wrap the SDK's `SandboxConfig` component in an app-level `CapabilityGate` around a single "Dedicated sandbox" (`enable_claw`) master toggle. That gate is gone — the tab now renders only a header and `SandboxConfig` (from `@iblai/iblai-js/web-containers`) directly, and the SDK component owns kind selection itself. `SandboxConfig` always renders a "Sandbox Type" card with three switches (`sandbox-kind-computational-runtime`, `sandbox-kind-virtual-machine`, `sandbox-kind-claw`). The three kinds are **mutually exclusive AND AT LEAST ONE IS ALWAYS ACTIVE** — "Only one sandbox type can be enabled at a time" per the card's own subheading: kinds change ONLY by selecting a different kind, which atomically deactivates whichever kind was previously active in the same PATCH. There is no "disable" operation — toggling the currently-active kind's own switch off (leaving none active) is not a supported flow, so this journey never asserts an all-off state. No kind switch ever gets a persistent disabled state — each is only briefly disabled while its own save is in flight, regardless of which kind is active. The claw connected/not-connected sections (instance table, connect, auto-push, push config) render **only** while Claw is enabled — not merely grayed out, absent from the DOM entirely. The Sandbox top-level tab remains **always mounted** for admins regardless of any kind's state — `hooks/use-mentor-segments.ts` doesn't gate the segment (unaffected by this SDK rewrite, predates it from feat/2040). The instance table's per-row **Connect** action is a dedicated button (`data-testid="connect-instance-<id>"`) next to the "Actions" three-dot menu (Run Checks / Edit / Delete) — no longer a dropdown menu item. Agent Skills is fully independent of the sandbox and is covered **exclusively** by Journey 67 — this journey carries no skills assertions.

- [x] Admin opens the Sandbox tab and the three sandbox-kind switches (Calculator / Ephemeral Virtual Machine / Permanent Virtual Machine) are visible
- [x] Computational-runtime and virtual-machine switches are interactable for admins while claw is off
- [x] Selecting a sandbox kind auto-saves instantly; the three kinds are mutually exclusive and at least one is always active, so selecting one kind turns off whichever kind was previously active (no "disable" operation), and selection never affects Sandbox tab visibility — the tab is unconditionally mounted
- [x] Selecting claw turns off whichever kind (computational-runtime or virtual-machine) was previously active in the same PATCH (mutual exclusivity); Sandbox follows MCP
- [x] Sandbox follows MCP in the Integrations category unconditionally (the sidebar is grouped into Setup / Policies / Integrations / Activity)
- [x] Switching to computational-runtime while claw is active deactivates claw and hides its instance section, leaving computational-runtime as the sole active kind — never an all-off state — while all three switches remain interactable and the Sandbox tab stays visible
- [x] Admin navigates to Sandbox tab: the sandbox-kind card always renders; the claw connected/not-connected instance sections render only while claw is enabled
- [x] Admin selects claw then switches away from it (to the mentor's original kind) in one session, and the claw connected/not-connected instance sections mount and unmount accordingly both times
- [x] Admin adds a new sandbox instance via the Add Instance dialog (claw kind selected first) and the new row appears in the instance table
- [x] Admin edits an existing sandbox instance name via the Edit Instance dialog and the updated name is reflected in the table
- [x] Admin connects a sandbox instance via the dedicated per-row Connect button (no longer a dropdown item) and the Connected Instance heading appears
- [x] Admin edits an Agent Configuration field in the Prompts tab: edit modal closes and the new value is persisted
- [ ] _(not-reproducible — RBAC off in default env)_ Claw kind switch (`enable_claw`) is disabled when the user only has read access — unit-covered in `sandbox-tab.test.tsx`
- [x] Issue #2502: picking a provider in the agent's "Select Provider" picker opens the "LLM Selection" model picker ON TOP while the provider picker stays MOUNTED underneath (the PR's stated fix). The provider dialog is marked `aria-hidden` by Radix while the model picker is on top, so the checkpoint asserts `toBeAttached()` via an `includeHidden: true` locator rather than plain visibility; Escape on the model picker reveals the still-mounted provider picker (visible again), and a second Escape closes it.

---

## Journey 45: Mentor Privacy Tab (16 checkpoints) — `journeys/45-mentor-privacy-tab.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/privacy-tab.tsx`, `components/modals/edit-mentor-modal/tabs/index.ts`, `components/modals/edit-mentor-modal/index.tsx`, `hooks/use-mentor-segments.ts`, `lib/constants.ts`

The Privacy tab is a thin wrapper around the SDK's `AgentPrivacyTab` (`@iblai/iblai-js/web-containers/next`), which forwards `rbacPermissions` so the Privacy Log button is RBAC-gated. Filtering is two accordion cards (`privacy-{pii,phi}-card`), each with its own switch (`privacy-filter-{pii,phi}-toggle`), one open at a time; there is no master toggle or PII sub-tab any more. Saves are not optimistic (PUT `/mentors/<id>/settings/` + refetch). Tests that change settings create their own agent (deterministic all-off start) and delete it in `finally`; the Privacy Log test only reads and mocks `**/privacy-flags/**`.

- [x] PR-01: Privacy tab label is visible in the Edit Agent modal sidebar
- [x] PR-02: Privacy tab heading and description render correctly
- [x] PR-03: Removed `privacy-capability-toggle` / `privacy-sub-tab-pii` no longer exist; no unneeded sub-tab strip
- [x] PR-04: New agent shows both cards off (aria-checked, title, accessible names, summary saying the details reach the AI as typed); an open off card shows only its off hint
- [x] PR-05: Turning PII on saves, opens its card, leaves PHI off; summary starts "On."
- [x] PR-06: PII action dropdown lists Allow, Redact, Mask, Block in order
- [x] PR-07: Block Message shown/editable only while action is Block
- [x] PR-08: PII entity chips flip; "none selected = all" hint and "(N kind)" summary track them
- [x] PR-09: PII settings persist across modal close/reopen; last kind off returns to the off summary
- [x] PR-10: PHI shows 12 entity chips, a summary of all health details by default, "(2 kinds)" + the Block sentence after configuring
- [x] PR-11: One card open at a time (PII on opens PII/closes PHI; chevron swaps back)
- [x] PR-12: "Also Filter AI Responses" switch named exactly that, toggles on/off
- [x] PR-13: Turning one kind off leaves the other on; the last off switches filtering off
- [x] PR-14: Admin sees the Privacy Log row/button; opens the audit-log modal with (mocked) rows
- [x] PR-15: Privacy Log rail filter narrows the list
- [x] PR-16: Privacy Log row action opens the flag detail

---

## Journey 49: Mentor Tasks Tab (9 checkpoints) — `journeys/49-mentor-tasks-tab.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/tasks-tab.tsx`, `components/modals/edit-mentor-modal/tabs/index.ts`, `components/modals/edit-mentor-modal/index.tsx`, `hooks/use-mentor-segments.ts`, `lib/constants.ts`

The Tasks tab is a thin wrapper around the SDK's `AgentTasksTab` (`@iblai/iblai-js/web-containers/next`). Unlike most tabs, `AgentTasksTab` has no tenant/mentor/username props — it reads them from the nearest `AgentSettingsProvider` and throws when rendered without one, so the wrapper wraps it in `AgentSettingsProvider` (identity from URL params + navigate hook, `enableRBAC` from `config`).

The spec drives the tab through the semantic Tasks helpers from `@iblai/iblai-js/playwright` (`scheduleTask`, `searchTasks`, `deleteTask`, `expectTaskInList`, …) — resolving elements by accessible name/placeholder/role rather than CSS classes. The lifecycle checkpoints (TA-06..TA-08) each create a uniquely-named periodic agent and delete it in a `finally` block, so every spec is independent, retry-safe and leaves no orphaned task behind.

- [x] TA-01: Tasks tab label is visible in the Edit Mentor modal sidebar
- [x] TA-02: Tasks tab heading and description render correctly
- [x] TA-03: Toolbar exposes the task search input and the Schedule Task button
- [x] TA-04: Total Tasks, Completed and Failed metric cards render
- [x] TA-05: Schedule Task dialog opens with the name/prompt fields and Cancel dismisses it without persisting
- [x] TA-06: Admin schedules a new daily periodic task and it appears in the task list
- [x] TA-07: Searching the task list — a matching query keeps the task visible, and clearing the search leaves it visible
- [x] TA-08: Admin deletes a task and its row is removed from the list
- [x] TA-09: Phone view (375x812, touch): the Edit Agent dialog fills the viewport, the header info button opens and closes the About This Tab sheet, a task shows as a card, tapping it opens the full-screen Task Logs screen and Back returns, the Select Date icon opens the calendar sheet and the backdrop closes it, delete works from the Task Logs screen, and the page never scrolls sideways

---

## Journey 63: Mentor Evaluation Tab (25 checkpoints) — `journeys/63-mentor-evaluation-tab.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/evaluation-tab/index.tsx`, `hooks/use-mentor-segments.ts`

Wraps the packaged `AgentEvaluationTab` from `@iblai/iblai-js/web-containers/next` with `AgentSettingsProvider`, `getLLMProviderDetails`, and `IblPagination`. All interactions go through the dedicated eval-tab Playwright helpers exported from `@iblai/iblai-js/playwright` (via the `EvaluationTab` page object — mirrors the `VoiceTab`/`TasksTab` thin-delegation pattern from journeys 47/49). Eval datasets ("benchmarks") are tenant-scoped, so the whole file runs serially against one dedicated mentor (created once in `beforeAll`, mirroring journey 14) and two throwaway benchmarks, both created in the two-step New Benchmark dialog (Details, Next, Q&A, Create): the shared one, which EVAL-03 creates together with its first Q&A pair and every later checkpoint reuses, and a second one that EVAL-19 creates with a name alone, since Q&A is optional there. EVAL-21 walks the dialog's steps and cancels, and EVAL-23 is refused on a name that is taken, so neither creates one. A benchmark with no Q&A cannot be evaluated; EVAL-19, EVAL-20 and EVAL-22 walk that state on the second benchmark (created empty, given Q&A from the tab, emptied again), so the shared one keeps its Q&A. Names are unique per run and per worker (clock, parallel index and a random part), because a name that is taken is now refused.

What a run leaves behind: benchmarks cannot be deleted or renamed, so both stay in the organization, which is why there are only two. The primary evaluation run is deleted by EVAL-13 and by nothing else, so it stays when a checkpoint between EVAL-08 and EVAL-13 fails. The dedicated mentor is left to the mentor sweeper (globalTeardown, once it is 30 minutes old). The Manage Benchmarks list shows 10 benchmarks per page, newest first, and its search box filters only the page showing, so every lookup in it relies on the benchmark still being among the organization's 10 newest; EVAL-14 sits right after EVAL-04 for that reason.

A run completes on the real api.iblai.org backend in its own time. EVAL-11 asks with Check Status for up to 3 minutes and then skips with the outcome as the reason; EVAL-12 skips unless the run has completed by then. No test in this journey fails because a run did not complete.

The journey needs `@iblai/iblai-js` 3.9.0 or later: the page object imports helpers and labels that release added.

- [x] EVAL-01: Evals tab heading, description, and the info box (`data-testid=evaluation-info-box`) all render when the modal is opened on the Evals tab
- [x] EVAL-02: Benchmark combobox and both toolbar actions (New Evaluation, Manage Benchmarks) render; New Evaluation is on exactly when the auto-selected benchmark can be evaluated — off with the New Benchmark empty state when the organization has no benchmarks, off with the Add Q&A prompt when the selected benchmark has no Q&A, on otherwise
- [x] EVAL-03: Admin creates a benchmark together with its first Q&A pair in the New Benchmark dialog (Manage Benchmarks → New Benchmark: Name and Description on the Details step, Next, a Manual row on the Q&A step, Create), the toast says it was created with 1 Q&A pair, it is listed, and the Evals tab selects it by itself with New Evaluation on; a backend that cannot create the benchmark fails the checkpoint
- [x] EVAL-04: The benchmark's Q&A dialog (Manage Benchmarks → View Q&A) lists the pair saved at creation with its answer, under the QUESTION / ANSWER / ACTIONS headers and the count "1 Q&A pair", and admin adds another pair there via Add Q&A (Manual sub-tab) which is listed next to the first and raises the count to "2 Q&A pairs"
- [x] EVAL-05: With a fresh (zero-run) benchmark selected, the tab shows only the benchmark-specific empty state, with no runs table or headers
- [x] EVAL-06: New Evaluation dialog shows the benchmark readback and name input, and Cancel dismisses it without creating a run
- [x] EVAL-07: New Evaluation dialog can be dismissed via Escape without creating a run
- [x] EVAL-08: Admin starts a new evaluation, the toast names it ("Evaluation started: <name>"), and it appears in the runs table, under all five column headers (EVALUATION, STATUS, INITIATED BY, CREATED, ACTIONS), with a valid status
- [x] EVAL-09: A run's actions menu, with its items matched by their exact Title Case names (View Results, New Review, Check Status, Export CSV, Delete), reflects its live status — Check Status/Delete always enabled; View Results/New Review/Export CSV enabled once completed, otherwise disabled with the reason as their accessible description (`failedHint` for a failed run, `notReadyHint` for one still queued or running)
- [x] EVAL-10: Check Status triggers a fresh fetch and surfaces an outcome toast (pending, completed, or failed)
- [x] EVAL-11: Once a run has completed, admin can open View Results, close it with its Close button, and Export CSV _(asks with Check Status for up to 3 minutes for the run to complete; skips, naming the outcome, when it is still running by then or has failed)_
- [x] EVAL-12: Once a run has completed, the New Review (LLM-judge) dialog, titled New Review, keeps Start Review disabled until criteria, score name and an LLM are provided _(skips when the run has not completed after the wait in EVAL-11)_
- [x] EVAL-13: Admin can cancel a delete confirmation, which asks about the run by name (row stays), and then delete a run for real (row is removed)
- [x] EVAL-14: Manage Benchmarks, titled Manage Benchmarks, lists the created benchmark, and searching for its name filters down to it
- [x] EVAL-15: Evals tab has no axe-core accessibility violations on visible dialogs
- [x] EVAL-16: Admin can leave the Evals tab and return without errors (wrapper re-mounts cleanly)
- [x] EVAL-17: Non-admin does not see Evals in the agent dropdown, which lists every Edit Agent tab they may open, nor, when the dropdown offers them Settings, in the Edit Agent dialog (ADMIN-only segment in `use-mentor-segments.ts`)
- [x] EVAL-18: Phone view (375x812, touch): the Edit Agent dialog fills the viewport, the info sheet opens and closes, a run shows as a card, tapping it opens the action sheet (Status plus View Results, New Review, Check Status, Export CSV, Delete, with the reason written under each of the three options that are off until the run completes) that the backdrop closes, the benchmark picker opens as a sheet titled Select a Benchmark listing the benchmark and closes, and the page never scrolls sideways
- [x] EVAL-19: Q&A is optional in the New Benchmark dialog, but a benchmark with none cannot be evaluated: admin creates a second benchmark with a name alone (Details, Next, Create on a blank Q&A step), the toast says to add Q&A before running an evaluation, the Evals tab selects it and says why with one Add Q&A button, and New Evaluation is disabled with the same sentence as its hover text
- [x] EVAL-20: Add Q&A on the Evals tab opens the Add Q&A dialog for the selected benchmark (the one created without Q&A); saving a pair there removes the no-Q&A prompt, turns New Evaluation on and brings back the benchmark's regular empty state
- [x] EVAL-21: The New Benchmark dialog is two steps with Details and Q&A tabs: on Details the Q&A tab and Next are disabled until Name has text, and Next refuses a name with a slash under Name and stays on Details; Next moves to the Q&A step with the cursor in the first Question, where a note on screen says Q&A can be added later and that an evaluation needs at least one question, and Create is enabled without any Q&A; on the CSV Upload tab a file whose first row has no "input" column is refused under CSV File and Create is disabled; the Details tab goes back with the name kept; Cancel closes the dialog and no benchmark is created
- [x] EVAL-22: Deleting a benchmark's only Q&A pair in Manage Benchmarks → View Q&A (the dialog then loses its "1 Q&A pair" count, says the benchmark has no Q&A yet and offers Add Q&A) puts it back in the no-Q&A state: the Evals tab offers Add Q&A again and New Evaluation is disabled
- [x] EVAL-23: The New Benchmark dialog refuses a name another benchmark already has: with the existing benchmark's name and a question typed on the Q&A step, Create goes back to Details with "A benchmark with this name already exists. Enter a different name." under Name, Name marked invalid and holding the cursor; after Cancel the existing benchmark's Q&A does not contain the typed question
- [x] EVAL-24: Phone view (375x812, touch) of the benchmark surfaces: with a benchmark without Q&A selected the tab says why with an Add Q&A button and New Evaluation is disabled; a benchmark's Q&A dialog (Manage Benchmarks → View Q&A) shows each answer under its question with the ANSWER column hidden; and the page never scrolls sideways
- [ ] EVAL-25: The pencil on a Q&A pair's row (Manage Benchmarks → View Q&A) opens Edit Q&A on that pair with its question and answer filled in and Save disabled; Cancel closes it; admin then changes both and saves, and the table shows the new question with its new answer in place of the old one, still "2 Q&A pairs" _(pending: in `@iblai/iblai-js` 3.9.0, which the app now uses; flip to covered once journey 63 runs green)_

---

## Journey 65: Mentor Human Support Tab (11 checkpoints) — `journeys/65-mentor-human-support-tab.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/human-support-tab.tsx`, `components/modals/edit-mentor-modal/tabs/index.ts`, `components/modals/edit-mentor-modal/index.tsx`, `hooks/use-mentor-segments.ts`

The Support tab (Activity category) wraps the SDK's `AgentHumanSupportTab`: an admin-only support-ticket inbox with a user and status filter, a ticket list, and a ticket detail with a status select and reply composer. Tickets are filed by the agent during chat through its support tool, so the lifecycle checkpoints chat with a dedicated agent per test (created fresh, deleted by the residue teardown). This file shares the number 65 with Journey 65: Analytics Navbar Parity above. Checkpoints support-03..support-09 sit in one chat-driven lifecycle test and skip when the Support switch is not shown (the platform has no Human Support capability) or is locked (the agent's model cannot use it).

- [x] support-01: Admin opens the Support tab and the ticket surface renders (heading, description, and either the ticket list or the empty state)
- [x] support-02: Admin round-trips the status filter (Open, In Progress, Closed, All) and the surface keeps rendering a valid state after every change
- [x] support-03: The Support availability toggle is turned on and the setting persists across a reload (skips when the switch is not shown, or is locked because the agent's model cannot use Human Support)
- [x] support-04: Admin asks the agent in chat to open a ticket and it appears in the Support list as Open
- [x] support-05: Admin opens the ticket and its agent-authored description renders
- [x] support-06: Admin replies from the ticket detail and the reply appears in the conversation
- [x] support-07: Admin moves the ticket to In Progress and the list status updates
- [x] support-08: Admin closes the ticket, the closed notice replaces the composer and the list status reflects Closed
- [x] support-09: Phone view (375x812, touch) of a ticket: it shows as a card, tapping it opens the full-screen Support Ticket screen with the reply composer, Back returns to the list, the status filter sheet hides it under Closed and brings it back under All Statuses, and the page never scrolls sideways
- [x] support-10: Phone view (375x812, touch) of an agent with no tickets: the Edit Agent dialog fills the viewport, the info sheet opens and closes, the Human Support row shows, the status filter sheet lists its options, closes on the backdrop and applies a picked option, and the page never scrolls sideways
- [ ] A normal user raises a ticket, the admin replies from the Support tab, the user reads the reply and has no Support tab (#99); fails: the support tool returns no replies

---

## Journey 9b: Voice-to-Text Dictation (4 checkpoints) — `journeys/09b-voice-to-text.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

Chromium-only. Uses `--use-fake-device-for-media-stream` plus `--use-file-for-fake-audio-capture=e2e/files/testing_folder/speech.wav` to inject real audio, then exercises the real `/audio-to-text/` backend round-trip. Regression cover for [iblai-platform#1657](https://github.com/iblai/iblai-platform/issues/1657).

- [x] VTT-01: Admin creates a new mentor and records via injected fake audio — the placeholder timer (`Listening... mm:ss`) counts seconds upward, and after stop, the real STT round-trip lands a non-empty transcript in the textarea
- [x] VTT-02: Microphone permission denied — with the fake-UI auto-accept flag dropped and context permissions cleared, `getUserMedia` rejects with `NotAllowedError`, a "Microphone access" toast appears, the button returns to the idle `Voice input` label and stays enabled, and no `/audio-to-text/` request is made
- [x] VTT-03: Dictation appends to the composer instead of replacing it — text typed before recording survives the round-trip and the transcript lands after it
- [x] VTT-04: A recording stopped under the 500ms minimum is rejected client-side — a "That recording was too short" toast appears, the button returns to idle without parking on `Processing`, and zero `/audio-to-text/` requests are made

VTT-02, VTT-03 and VTT-04 are regression cover for [iblai-platform#2402](https://github.com/iblai/iblai-platform/issues/2402): a sub-second recording uploaded an empty blob, the backend rejected it with a 400, and the data layer retried five times with exponential backoff — holding the voice UI for ~37s.

---

## Journey: Chat URL ?prompt= Auto-Injection (10 checkpoints) — `journeys/chat-url-prompt-injection.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

Covers the feature introduced in [iblai/iblai-platform#1722](https://github.com/iblai/iblai-platform/issues/1722). When a mentor chat page loads with `?prompt=<text>` in the URL, the `useAdvancedChat` hook (from `@iblai/iblai-js`) reads `searchParams.get('prompt')?.trim()` and auto-submits that text as a user message exactly once per mount.

Also covers the prompt sanitization added in [iblai-platform#2164](https://github.com/iblai/iblai-platform/issues/2164): `sanitizePromptParam()` in `lib/utils.ts` strips control chars (preserving `\n`/`\t`), zero-width/invisible chars, and the Unicode Tag block, trims, and caps length at `MAX_PROMPT_PARAM_LENGTH` (4000) before the value is auto-submitted. HTML is intentionally NOT escaped — the render layer already renders user turns as plain React text (no `dangerouslySetInnerHTML`), so an HTML/script-ish payload must render as inert literal text.

**Contracts verified:**

- `location.search` retains `?prompt=...` after submission (no `router.replace` is called).
- The dedup guard scans back for the last user message; if content matches the trimmed prompt, the hook no-ops so no second bubble appears.
- A new session is NOT created on a dedup reload — `localStorage.session_id[mentorId]` is unchanged.
- `searchParams.get('prompt')` decodes percent-encoded characters natively (`%20` → space).
- `sanitizePromptParam()` strips invisible/control chars but leaves visible text (including HTML-ish text) untouched; a value that cleans to empty is treated as absent (no auto-submit).

- [x] UPI-01: Fresh session + `?prompt=<text>` — user-message bubble appears automatically, AI responds, `location.search` still contains `prompt=` after response settles
- [x] UPI-02: Dedup — reloading the same `?prompt=` URL on a cached session produces exactly one user bubble (count === 1) and `localStorage.session_id[mentorId]` is unchanged
- [x] UPI-03: Cached session + different `?prompt=` — original user/assistant messages remain visible, new prompt text appears as a new user bubble, AI responds again, session id is unchanged
- [x] UPI-04: No `?prompt=` — welcome state shown, no user-message bubbles appear, idle confirmed over 3 seconds, URL has no `prompt=` param
- [x] UPI-05: URL-encoded prompt (`%20` → space) — bubble renders decoded text, not percent-encoded form
- [x] UPI-06: Clean `?prompt=` (no special chars) — sanitization is a no-op, bubble renders text verbatim
- [x] UPI-07: `?prompt=` with a zero-width space, NUL control char, and Unicode Tag-block char interleaved with visible text — all stripped, bubble text equals exactly the cleaned visible-only string
- [x] UPI-08: `?prompt=` of whitespace + zero-width chars only (`%20%E2%80%8B%20`) — cleans to empty, `sanitizePromptParam()` returns `undefined`, no auto-submit occurs (welcome state, chat input visible, 0 user bubbles held over a 3s settle)
- [x] UPI-09: `?prompt=<img src=x onerror=alert(1)>` — renders as inert literal text (bubble `textContent` equals the literal payload); no real `<img>` element is inserted (`'.chat-user-message-query img'` count is 0); no `dialog` event ever fires (`onerror` never executes)
- [ ] _(deferred to unit tests)_ UPI-10: oversized `?prompt=` (>4000 chars) is truncated to `MAX_PROMPT_PARAM_LENGTH` then re-trimmed — unit-covered in `lib/__tests__/sanitize-prompt-param.test.ts`; not added at the E2E level to avoid flake risk from very long query strings (URL length limits, `page.goto`/render cost)

---

## Journey 46: Chat Upload — Camera Option & Image Display (10 checkpoints) — `journeys/46-chat-upload-camera-and-image-display.spec.ts`

**Source files:** `components/chat/chat-messages/image-message.tsx`, `components/chat/chat-messages/user-message-bubble.tsx`, `features/image-previews/image-previews-slice.ts`, `components/chat/sdk-chat.tsx`

Covers the two user-facing features added in [iblai-platform#1902](https://github.com/iblai/iblai-platform/issues/1902): the **Camera** option in the chat composer upload menu, and uploaded images rendering as `<img>` elements (not FileCard icons) in sent message bubbles.

**Camera dialog (CAM-04) is Chromium-only** — uses `--use-fake-device-for-media-stream` / `--use-fake-ui-for-media-stream` to stub `navigator.mediaDevices.getUserMedia` with a black-frame fake video track. All other checkpoints are cross-browser.

- [x] CAM-01: Upload menu shows both "Upload File" and "Camera" items when `show_attachment` is enabled on the mentor
- [x] CAM-02: Disabling "Enable File Attachments" hides the entire `+` (Attach file) button (UploadMenu returns null)
- [x] CAM-03: Hidden native camera `<input type="file" accept="image/*" capture="environment">` is present in the DOM (mobile-OS branch path in the composer)
- [x] CAM-04: Clicking "Camera" opens the `CameraCaptureDialog` ("Take a photo" title, `[data-testid="camera-video"]`, "Capture" button visible; Retake/Use Photo absent before capture) — Chromium-only
- [x] CAM-05: Drag-dropping a PNG onto the chat area places the file in the pending attachments list by filename
- [x] CAM-06: Sending a message with an image attachment renders the image as `<img class="cursor-pointer ...">` in the sent message bubble (not a FileCard icon); local object-URL preview from `image-previews-slice` is used
- [x] CAM-07: Clicking the `<img>` in the sent bubble triggers `onPreviewImage` without crashing the page
- [x] CAM-08: ([#2886](https://github.com/iblai/iblai-platform/issues/2886)) Attachments off: no Upload File item, no drop overlay on dragenter/dragover, drop attaches no chip and sends no `upload-url` request
- [x] CAM-09: (#2886) Attachments off: pasting a file or over-limit text attaches no chip and sends no `upload-url` request
- [x] CAM-10: (#2886) Control: attachments on: drop overlay shows, drop yields a chip and exactly one `upload-url` POST

CAM-08/09 fail on pre-fix code: the drop/paste handlers were gated only on `features.fileUpload`, so the overlay, chip and upload request still appeared with the setting off. Embed (`embed_show_attachment`) is not covered here (needs an embed iframe on an embed-enabled agent).

---

## Journey 47: Mentor Voice Tab (18 checkpoints) — `journeys/47-mentor-voice-tab.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/voice-tab.tsx`, `components/modals/edit-mentor-modal/tabs/settings-tab.tsx`, `components/modals/edit-mentor-modal/tabs/index.ts`, `components/modals/edit-mentor-modal/index.tsx`, `hooks/use-mentor-segments.ts`, `lib/constants.ts`

The Voice tab is a thin wrapper around the SDK's `AgentVoiceTab` (`@iblai/web-containers/next`). The wrapper forwards `tenantKey` / `mentorId` / `username` from URL params + the navigate hook so the SDK's `useGetMentorSettingsQuery`, `useEditMentorMutation`, and the new `useGet/Create/UpdateCallConfigurationMutation` hooks resolve correctly. Selectors come from the SDK's official Playwright helpers (`@iblai/iblai-js/playwright`) — never patch a selector in the spec; if labels are overridden via the `labels` prop, update the helper imports in the page object.

The Voice call sub-tab carries the Smart Document Retrieval switch (`use_function_calling_for_rag`), saved by that section's own Save button through the `/call-configurations/` endpoint (it moved out of Settings > Capabilities in #2838). The Voice tab owns all four voice switches (`show_voice_call`, `embed_show_voice_call`, `show_voice_record`, `embed_show_voice_record`); Settings > Capabilities keeps only File Attachments. The tab is always mounted and has three always-usable sub-tabs under an info box: "Voice" (voice source, no switch), "Calls" and "Dictation". The last two each start with an In-App Chat and an Embed Widget switch that save on click, and their content is grayed + inert (`capability-gate-content`) only while both of that sub-tab's switches are off. ("Enable screen sharing" moved off Settings too — it now lives on the Screen tab's own capability toggle, see journey 48.)

- [x] VO-01: Voice tab label is visible in the Edit Mentor modal sidebar (always mounted)
- [x] VO-02: Voice tab heading renders correctly
- [x] VO-03: The Voice, Calls and Dictation sub-tab pills are all visible
- [x] VO-04: All three provider cards (Browser, OpenAI, Google) render on the Voice sub-tab
- [x] VO-05: Selecting the OpenAI provider marks the card active and reveals the voice picker trigger
- [x] VO-06: Selecting the Browser provider hides the voice picker trigger
- [x] VO-07: Switching to the Voice call sub-tab renders the call configuration form
- [x] VO-08: Switching between Realtime and Step-by-step call modes keeps the Voice call configuration form rendered (SDK no longer surfaces standalone TTS/STT selects)
- [x] VO-09: The Voice call sub-tab shows the Smart Document Retrieval switch
- [x] VO-10: Flipping the Smart Document Retrieval switch in the Voice call settings and clicking that section's Save shows the "Voice call settings saved" toast
- [x] VO-11: Voice Calls In-App Chat switch turns off and on and saves on click; the call settings gray out (`data-enabled="false"`) only when both the In-App Chat and Embed Widget switches are off
- [x] VO-12: Turning either Voice Calls switch (In-App Chat or Embed Widget) back on ungates the call settings
- [ ] VO-13: Smart Document Retrieval is absent from Settings > Capabilities and its state persists in the Voice call settings after Save and reopen _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 47 runs green)_
- [ ] VO-14: The Voice sub-tab and the pills stay usable while Voice Calls is off for both surfaces _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 47 runs green)_
- [ ] VO-15: Dictation In-App Chat switch saves on click and keeps its state after a reload _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 47 runs green)_
- [ ] VO-16: Voice Calls Embed Widget switch saves on click and keeps its state after a reload, independently of the In-App Chat switch _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 47 runs green)_
- [ ] VO-17: Settings > Capabilities shows the File Attachments row and no voice rows _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 47 runs green)_
- [ ] VO-18: Voice tab shows the info box and the Voice, Calls and Dictation pills _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 47 runs green)_

---

## Journey 48: Mentor Screen Tab (screen sharing) (3 checkpoints) — `journeys/48-mentor-screenshare-tab.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/screenshare-tab.tsx`, `components/modals/edit-mentor-modal/tabs/index.ts`, `components/modals/edit-mentor-modal/index.tsx`, `hooks/use-mentor-segments.ts`, `lib/constants.ts`

Standalone top-level tab rendered by the SDK's `AgentScreenShareTab` (`@iblai/web-containers/next`). Edits the two screensharing prompts on the mentor's CallConfiguration. The "Enable screen sharing" (`enable_video`) master toggle moved off the Settings tab into an in-tab `CapabilityGate` at the top of this tab (feat/2040) and auto-saves on click (optimistic local state) — no footer Save button involved for the toggle (the prompts themselves are still Save-button-driven). The tab is now always mounted — `hooks/use-mentor-segments.ts` no longer gates it on `call_configuration.enable_video` — and the prompt cards render inside a grayed + inert `capability-gate-content` wrapper while the toggle is off. The host labels the tab "Screen" via `MENTOR_SEGMENTS` (matching the SDK's own renamed header), so the page object resolves the sidebar trigger from the host label directly rather than the SDK's `switchToScreenShareTab` helper.

- [x] SS-01: Screen tab stays visible (always mounted) and its content grays (`data-enabled="false"`) when the in-tab "Enable screen sharing" capability toggle is off
- [x] SS-02: Enabling the in-tab capability toggle ungates the screensharing prompt cards and hides the CapabilityGate off-hint
- [x] SS-03: Switching to the Screen tab renders the SDK heading, body and capability toggle regardless of capability state

---

## Journey 50: Chat Privacy (32 checkpoints) — `journeys/50-chat-privacy.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`, `components/modals/edit-mentor-modal/tabs/settings-tab.tsx`, `components/modals/edit-mentor-modal/tabs/privacy-tab.tsx`

Covers all four user-facing surfaces of the chat-privacy feature and verifies the precedence chain (highest → lowest): **mentor > tenant > session > user > default**. All SDK surface assertions use `@iblai/iblai-js/playwright` helpers (`getChatPrivacyToggle`, `expectChatPrivacyState`, `expectChatPrivacySource`, `expectChatPrivacyLocked`, `setTenantChatPrivacyEnabled`, `selectPrivateMode`, etc.) driven by `data-state` / `data-source` / `aria-pressed` / `aria-disabled`. The in-repo agent control is the Incognito sub-tab of the Privacy tab — three radio cards (`privacy-incognito-{users|always|never}`, `aria-pressed`); the tab saves on change.

The **agent Incognito policy** tests (cp-agent-03, Always Incognito) are the regression anchor for the `invalidateTags(['ChatPrivacyEffective'])` wiring that now lives in the SDK Privacy tab (originally feat/mentor/1797 in `settings-tab.tsx`): after saving, the header toggle reflects mentor-locked state **without a page refresh**.

The **Never Incognito** tests (cp-lock-\*) cover the other per-mentor flag, `disable_privacy_mode` (backend iblai-dm-pro #3087): the third card saves `disable_privacy_mode: true` and takes Incognito away from every user of the mentor (the Privacy tab also invalidates `mentorPublicSettings`, which is where the header reads that lock). One three-card choice replaces the former pair of Capabilities switches so "always" and "never" cannot both be set. The SDK's `useChatPrivacy` reads the flag from the mentor's public settings — not from `chat-privacy-effective`, whose `is_locked` is only set for a user the mentor actually clamped — so `ChatPrivacyToggle` renders nothing on a locked mentor, live after Save (the mentor PUT invalidates `mentorPublicSettings`) and on a fresh load. The 403 the backend returns to a private-session start or a `disable-chathistory` flip on a locked mentor (reachable only in the race where an admin locks the mentor while a chat is open) is unit-tested in the SDK (`chat-privacy-toggle.test.tsx`, `use-chat-privacy.test.ts`) rather than driven here.

The **private chat round-trip** tests (cp-chat-\*) cover the end-to-end happy path: enable incognito via the header toggle on a fresh chat, send a message, and confirm the assistant still replies — once as the admin and once as a non-admin (separate browser context). Seven additional feature-interaction checkpoints (cp-chat-04 … cp-chat-10) exercise prompts, voice/screen, multi-turn context, file attachments, the memory button, and the AI-bubble share/download buttons while incognito is active. cp-chat-08 (memory button), cp-chat-09 (share button), and cp-chat-10 (download button) have their in-repo gates implemented; cp-chat-04/05/06 are **live regression gates** expected to be red until the backend fixes land.

### Tenant gate (cp-tenant-\*)

- [x] cp-tenant-01: Admin sees the "Allow users to control chat privacy" switch in Account Settings → Advanced tab
- [x] cp-tenant-02: Disabling the tenant gate hides the header Incognito toggle across the app
- [x] cp-tenant-03: Enabling the tenant gate shows the header Incognito toggle
- [x] cp-tenant-04: Incognito profile tab visibility tracks the tenant gate: hidden when off, visible when on

### Agent Incognito policy — Always Incognito (cp-agent-\*)

- [x] cp-agent-01: The Incognito sub-tab with its three radio cards (Users Decide / Always Incognito / Never Incognito) is visible in Edit Mentor → Privacy for admins
- [x] cp-agent-02: Saving "Always Incognito" persists across modal close and re-open
- [x] cp-agent-03: Saving "Always Incognito" locks the header toggle to `data-state="on"` / `data-source="mentor"` without a page refresh _(regression for `chatPrivacyApiSlice.util.invalidateTags` wiring)_
- [x] cp-agent-04: Saving back to "Users Decide" removes the mentor lock; `data-source` is no longer `"mentor"`

### Agent Incognito policy — Never Incognito (cp-lock-\*)

- [x] cp-lock-01: The Incognito sub-tab offers Users Decide, Always Incognito and Never Incognito, with Users Decide selected by default
- [x] cp-lock-02: Saving "Never Incognito" hides the header Incognito toggle without a page refresh and across a reload; "Users Decide" brings the toggle back unlocked

### Header toggle — unlocked mentor (cp-header-\*)

- [x] cp-header-01: Fresh chat starts with the header toggle in the `off` state
- [x] cp-header-02: Clicking the toggle with no user messages starts a private session (`data-state="on"`, `data-source="session"`)
- [x] cp-header-03: Clicking an `on` toggle with no messages returns to normal mode (`data-state="off"`)
- [x] cp-header-04: Clicking the toggle after sending a message opens the confirm dialog; cancelling leaves state `off`
- [x] cp-header-05: Confirming the mid-session dialog turns Incognito on for the same conversation (`data-state="on"`, `data-source="session"`); the pill is not locked (no `aria-disabled`) — the flip is reversible (see cp-header-07)
- [x] cp-header-06: Private session state persists as `data-state="on"` across a page refresh (localStorage cache + SDK hydration)
- [x] cp-header-07: Turning Incognito off mid-conversation (chat switched on via the dialog) takes one click with no dialog, answers 200, keeps the same session id and settles to `data-state="off"` with `data-source` no longer `"session"` — history resumes on the same conversation _(two-way `disable-chathistory`, iblai-dm-pro #3093)_
- [x] cp-header-08: A chat started in Incognito stays locked on (`data-state="on"`, `aria-disabled`) after a message is sent — the backend creates it without an owner, so it can never resume history

### User profile "Privacy" tab (cp-profile-\*)

- [x] cp-profile-01: "Privacy" tab is visible in `UserProfileModal` when the tenant gate is on; all three cards render
- [x] cp-profile-02: "Privacy" tab is hidden in `UserProfileModal` when the tenant gate is off
- [x] cp-profile-03: All three radio cards (Normal / Anonymized / Incognito) render after switching to the tab
- [x] cp-profile-04: Selecting the "Incognito" card (mode `disabled`) propagates to the header toggle as `data-source="user"` on a fresh unlocked chat _(user-tier precedence)_
- [x] cp-profile-05: Selecting "Normal" reverts the header toggle to `data-state="off"` on a fresh chat while `data-source` stays `"user"` _(Normal is an explicit user choice; only `mode="disabled"` reads as private)_

### Private chat round-trip (cp-chat-\*)

- [x] cp-chat-01: Admin enables incognito via the header toggle on a fresh chat (`data-state="on"`, `data-source="session"`), sends a message, and still receives an assistant reply; incognito stays on across the round-trip
- [x] cp-chat-02: Non-admin (separate browser context) enables incognito via the header toggle on a fresh chat, sends a message, and receives an assistant reply; incognito stays on across the round-trip
- [ ] cp-chat-04: Prompt Gallery (admin-curated, mentor-keyed) still opens and renders cards in incognito; AI guided/suggested prompts row (`chat-guided-suggested-prompts`) is visible after the AI replies _(pending: guided-prompts assertion awaits backend generating prompts for private sessions; Prompt Gallery assertion passes today)_
- [ ] cp-chat-05: Voice call dialog opens in incognito (empty-chat path, Chromium fake-media) and does NOT show `"Failed to initiate call"` error toast _(pending: backend must mint LiveKit credentials for `disable_chathistory` sessions)_
- [ ] cp-chat-06: Multi-turn context retained in one private session — cached session id is stable across two sends (passes today); AI echoes back the code word from turn 1 _(skipped as flaky pending backend fix — tracked by [iblai/iblai-platform#2186](https://github.com/iblai/iblai-platform/issues/2186); backend must retain ephemeral in-session context for private sessions)_
- [ ] cp-chat-07: File attachment (drag-drop) works in incognito — chip appears, message sends, assistant replies; pins that `selectSessionId` follows the private session id _(pending: expected to pass today; included as regression gate)_
- [x] cp-chat-08: Memory button is hidden while `data-state="on"` and reappears when incognito is off _(frontend gate lives in the SDK composer, which reads `useChatPrivacy` and drops Memory from the "+" menu; this e2e is the coverage for it from this repo's side)_
- [x] cp-chat-09: "Share this chat" button in the AI message bubble is hidden in incognito (temporary chat — no durable session to share) and visible in normal mode _(frontend gate implemented — `ai-message-bubble.tsx` gates `<AIMessageShare>` on `!chatPrivacyActive`; unit-tested in `ai-message-bubble.test.tsx`)_
- [x] cp-chat-10: "Download this chat" button in the AI message bubble is hidden in incognito (same gate as cp-chat-09 — a private session has no durable record to export) and visible in normal mode _(frontend gate implemented — `ai-message-bubble.tsx` gates `<AIMessageDownload>` on `!chatPrivacyActive`, right after `<AIMessageShare>`)_

## Journey 51: Prompt Caching Toggle (3 checkpoints) — `journeys/51-prompt-caching-toggle.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/settings-tab.tsx`

Covers the "Enable Prompt Caching" toggle added to the Capabilities sub-tab of the Settings panel ([iblai-platform#1608](https://github.com/iblai/iblai-platform/issues/1608)). The switch maps to `enable_prompt_caching` in the mentor settings API (`PUT .../settings/`); it defaults to `false`. Each test creates a fresh mentor via `createMentorPage.openAndCreate()` to guarantee an isolated default state.

- [x] PC-01: Fresh mentor → Settings → Capabilities — "Enable Prompt Caching" switch is visible with `aria-checked=false` (default off) and the tooltip trigger is present
- [x] PC-02: Toggle ON → Save — switch reflects ON, "Agent updated successfully" toast appears, and switch stays ON in the same open dialog after save (persistence across close/reopen not asserted — `enable_prompt_caching` not yet in SDK type)
- [x] PC-03: Toggle ON → click OFF → `aria-checked=false` immediately in UI → Save → success toast (verifies toggle interaction and API round-trip; persistence of `false` via multipart is a pre-existing backend limitation shared with `enable_multi_query_rag`)

---

## Journey 52: Tool Call Indicator & Reasoning Section (8 checkpoints) — `journeys/52-tool-call-indicator-and-reasoning.spec.ts`

**Source files:** `components/chat/tool-call-item.tsx`, `components/chat/reasoning-section.tsx`, `components/chat/ai-message-bubble.tsx`, `components/chat/chat-messages/index.tsx`, `components/chat/sdk-chat.tsx`, `hooks/use-mentors/use-mentor-settings.ts`

- [x] Web Search tool pill appears during streaming with tool name and pulse animation
- [x] Tool call pill is expandable and shows query detail
- [x] Web Search button is not visible when tool is disabled on mentor
- [x] Tool call indicator does not appear when Web Search is enabled but not activated in session
- [x] Reasoning section renders for a reasoning model and auto-collapses to Thought after streaming
- [x] Reasoning section does not appear for non-reasoning model
- [x] Tool call indicator and reasoning section both render in correct order in same message
- [x] Tool call indicator and reasoning section are gated by the Enable Verbose Reasoning setting — hidden when the toggle is off, shown when on

---

## Journey 53: Recent Chats Refresh (4 checkpoints; 1 pending) — `journeys/53-recent-chats-refresh.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`, `components/chat/sdk-chat.tsx`

Regression guard for the `SidebarChatsSection` `useEffect` that calls `refetchRecent()` once streaming finishes on a brand-new chat (exactly 2 messages: user + first assistant reply). On `main` the effect was orphaned in an unrendered component; on `fix/1982` it lives inside the rendered `SidebarChatsSection`.

- [x] rcr-01: New chat appears in the sidebar Recent list immediately after the first AI response finishes streaming — no page reload _(regression guard for issue #1982)_
- [x] rcr-02: Clicking an existing Recent chat row loads the conversation in the chat panel _(regression guard for issue #1881: `handleSelectRow` must write `cachedSessionId[mentorId]` to localStorage so the message loader re-fires)_
- [ ] rcr-03: Reopening a Recent chat restores that session's own options — a chat that had Canvas enabled shows the Canvas toggle active again after switching to a new chat with Canvas off and back; the chat no longer sends a session update turning canvas off on the chat being opened _(pending: needs an SDK build that includes the `useMentorTools` session restore)_
- [x] The pinned list request carries no session id, is not reloaded by switching chats or New Chat, and pinning/unpinning reorders it (#2608)

---

## Journey 54: Chat Paste-to-Attachment (4 checkpoints) — `journeys/54-chat-paste-to-attachment.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

Covers the `handlePaste` → `extractFilesFromClipboard` → `processFiles` path added in issue #1993. When a user pastes into the chat composer, the app inspects the clipboard: file items are immediately routed through the existing upload flow; plain text over `NEXT_PUBLIC_MAXIMUM_CHARACTER_SIZE_TO_COPY` (default 2000 chars) is converted to a `pasted-<timestamp>.txt` File and uploaded the same way; text under the limit goes into the textarea as a normal paste. Validation (size limits) triggers a sonner toast and blocks the chip. Each test creates its own mentor via `createMentorPage.openAndCreate()`. Paste is simulated by dispatching a `ClipboardEvent` with a constructed `DataTransfer` on the focused `#chat-input-textarea`, which hits the exact `onPaste` → `e.clipboardData` → `extractFilesFromClipboard` path. The 2100-char over-limit string is hardcoded above the 2000-char default threshold.

- [x] pta-01: Pasting plain text over the `NEXT_PUBLIC_MAXIMUM_CHARACTER_SIZE_TO_COPY` threshold converts it to a `pasted-*.txt` attachment chip and leaves the textarea empty
- [x] pta-02: Pasting plain text under the threshold is not converted into an attachment chip
- [x] pta-03: Pasting an image file via the clipboard produces an attachment chip and the textarea remains empty
- [x] pta-04: Pasting an oversized file triggers a sonner validation error toast AND a rejected attachment chip (`data-status="too-large"`) — updated for issue #2586's file-card redesign, which added the too-large chip state alongside the toast (see journey 79's cr-06)

---

## Journey 55: Free Credits Checkout Onboarding (5 checkpoints) — `journeys/55-free-credits-checkout-onboarding.spec.ts`

**Source files:** `app/sso-login-complete/page.tsx`, `app/platform/[tenantKey]/[mentorId]/page.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`

End-to-end onboarding of a brand-new user via the `ECOMMERCE_CHECKOUT_URL` "free credits" Stripe checkout. The endpoint 302-redirects to a Stripe-hosted page exposing a single email field (`input#email`) and a Subscribe button (`[data-testid="hosted-payment-submit-button"]` — a $0 subscription, no card required). Submitting `test+<timestamp>@ibleducation.com` provisions a new account and runs the auth SSO redirect chain (`auth.iblai.org/login` → `/login/complete` → `sso-login-complete` → platform), landing authenticated on the mentor SPA. The base URL is dictated by the checkout session's redirect target (production `mentorai.iblai.org`), independent of `MENTOR_NEXTJS_HOST`, so the test follows the redirect rather than re-invoking `navigateToMentorApp`'s fresh `goto`, and asserts the URL _shape_ (each run is assigned a fresh tenant/mentor). The new workspace is on the Starter plan with no card on file: the credit dropdown shows a "Starter" badge, one "Add Credits" button and a "Change Plan" link. Change Plan opens the "Change Your Plan" picker (Starter marked "Current Plan", Pro / Max / Ultra as "Upgrade to …", Add One-Time Credits box); "Upgrade to Pro" has no card to charge, so it leaves the same tab for a Stripe-hosted checkout (`store.ibl.ai`) requiring credit-card input — the test stops there without entering a card. Runs in a clean, unauthenticated context. Skips when `ECOMMERCE_CHECKOUT_URL` is unset. Uses the `@iblai/iblai-js/playwright` credit helpers and `e2e/utils/plan-picker.ts`.

- [x] fcc-01: `ECOMMERCE_CHECKOUT_URL` redirects to the Stripe-hosted checkout page exposing the email field and Subscribe submit button
- [x] fcc-02: Submitting the email completes checkout and lands authenticated on the mentor SPA at `<base-url>/platform/<platform-key>/<mentor-id>`
- [x] fcc-03: The credit-balance dropdown shows a positive remaining credit balance, a "Starter" plan pill and Add Credits alone (no Upgrade, Manage Usage or Auto Recharge: no card on file yet)
- [x] fcc-04: The dropdown's Billing row offers Change Plan; it opens "Change Your Plan" with Starter marked Current Plan, Pro / Max / Ultra as upgrades and the Add One-Time Credits box
- [x] fcc-05: "Upgrade to Pro" with no card on file leaves for a Stripe-hosted checkout page (`store.ibl.ai`) requiring credit-card input (secure Stripe Elements card iframe + pay button)

---

## Journey 56: Navbar User Mode Dropdown Visibility (4 checkpoints) — `journeys/56-navbar-user-mode-dropdown-visibility.spec.ts`

**Source files:** `hooks/use-user-type.ts`, `hooks/use-mentor-segments.ts`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`

Covers issue #2048 — "Hide Settings In the Dropdown list In User Mode". When an admin flips the navbar User/Admin switch to User (student) mode, the admin-only segments in the "Selected agent" dropdown (Settings, LLM, Prompts, Tools, ...) must disappear, leaving only "New Chat". Flipping back to Admin mode must restore the full list. This is a regression guard for a memoization bug: `hooks/use-mentor-segments.ts`'s `filterContext` `useMemo` did not list `userType` as a dependency, so toggling the switch didn't recompute the segment list and admin items stayed visible in User mode. The fix adds `userType` to the deps array and makes `use-user-type.ts`'s `isUserTypeAllowed` early-return `false` for `UserType.STUDENT` unless a segment's `userTypes` explicitly includes STUDENT (none currently do). The dropdown does not live-update while open, so each checkpoint closes it, toggles the switch, then re-opens it before asserting.

- [x] nmv-01: Admin (default Admin/instructor mode) sees the full admin segment list in the Selected agent dropdown: New Chat, Settings, LLM, Prompts, Tools
- [x] nmv-02: Toggling to User mode and re-opening the dropdown collapses the list to exactly New Chat — Settings, LLM, Prompts, Tools, and the Modify/fork footer action are all hidden
- [x] nmv-03: Regression guard — toggling back to Admin mode and re-opening the dropdown restores the full admin segment list, proving the list recomputes on every toggle instead of staying stale
- [x] nmv-04: Toggling to User mode a second time collapses the dropdown back down to exactly New Chat, confirming the fix holds across repeated toggles

---

## Journey 57: Chat History Export Toggle (5 checkpoints) — `journeys/57-chat-history-export-toggle.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`

Covers issue #2068: a new tenant Advanced setting, `enable_chat_history_export` (org metadata boolean, default ON, rendered by the SDK's generic `AdvancedTab` metadata-switch list, label "Chat History Export"), gates the "Export" item in the sidebar Chats three-dot menu (`aria-label="Chat actions"`) COMBINED with the acting user's role: `canExport = !userIsStudent || metadata?.enable_chat_history_export !== false`. Non-students (admin/instructor) always see Export regardless of the setting; students only see it when the setting is ON or absent. "Student" is toggled via the same admin session using the nav-bar User/Admin `LearnerModeSwitch` (`aria-label` starting with "User mode") — the same technique already used by journey 42's "Non-Admin" describe block — rather than a separately-authenticated account, so the seeded chat stays visible to the acting session. Each test creates its own mentor via `createMentorPage.openAndCreate()` and restores both the tenant setting and the learner-mode toggle in a `finally` block so tests remain order-independent.

- [x] chexp-01: Tenant Advanced tab renders a "Chat History Export" switch, ON by default
- [x] chexp-02: Toggling the switch OFF persists across closing and reopening the Advanced tab (PATCH org metadata round trip)
- [x] chexp-03: Setting OFF + student (admin in User/Learner mode) — Export is hidden from the chat row menu; Pin and Delete remain visible
- [x] chexp-04: Setting ON + student — Export, Pin, and Delete are all visible in the chat row menu
- [x] chexp-05: Setting OFF + non-student (admin/instructor mode) — Export is still visible (role wins over the tenant setting)

---

## Journey 58: Embed Mode Chat Selection Sidebar Guard (4 checkpoints) — `journeys/58-embed-mode-chat-selection-sidebar-guard.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`, `hooks/use-embed-mode.ts`

Regression guard for issue #2067 (LAIA-684): selecting a chat from the sidebar history inside the embed widget leaked the full admin sidebar (Agents, Workflows, Projects, Analytics, Management, Notifications, Support) to students. Root cause: `SidebarChatsSection.handleSelectRow` unconditionally called `router.push('/platform/<tenant>/<mentor>?session=<id>')` on every row click; `useEmbedMode` derives embed state purely from the URL, so the push silently stripped `?embed=true` and flipped the app out of embed mode mid-session. The fix (commit 67e74db2) navigates only when the current pathname is not already the mentor's own chat page — always false inside the embed widget — and otherwise selects the session via Redux + the `session_id` localStorage cache, repainting in place with no navigation at all. The test seeds two chats (so the click is a genuine cross-session selection, not a no-op on the already-active row), reloads into embed mode via a real navigation to the mentor's own URL with `?embed=true` appended (mirroring journey 13's `embedUrlFor()` pattern), then opens Chats and clicks the older row — asserting both that the panel repaints with that session's messages and that the URL/sidebar guard holds before and after the click.

- [x] embchat-01: Embed mode (`?embed=true`) sidebar shows only New Chat and Chats before any chat-history row is clicked (minimal-sidebar baseline)
- [x] embchat-02: Clicking a chat-history row in embed mode repaints the chat panel with that session's messages without a client-side navigation
- [x] embchat-03: REGRESSION GUARD — after selecting a chat from history in embed mode, the URL still carries `embed=true` and never gains a `?session=` param (pre-fix: the row click pushed a URL that stripped `embed=true`)
- [x] embchat-04: REGRESSION GUARD — after selecting a chat from history in embed mode, Agents, Workflows, Projects, Analytics, Management, Notifications, and the Support footer link all remain absent from the sidebar

---

## Journey 59: Ecommerce Credits & Upgrade (17 checkpoints) — `journeys/59-ecommerce-credits-and-upgrade.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`, `components/modals/modal-container.tsx`, `providers/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/subscription-wrapper/index.tsx`

Full-lifecycle regression guard for the credits-only ecommerce flow, run as a single serial test with `test.step()` per flow (state — platform id, mentor id, app origin, credit balances — carries across the whole run). A brand-new account signs up via the auth service's `/account/create` form and lands on the "main" tenant as a free-trial user: the credit dropdown (`@iblai/iblai-js/playwright` helpers) shows a "Trial" badge and "Upgrade" as its one action, the profile dropdown shows exactly Profile/Organizations/Help/Log Out (plus Channels where the deployment has agent channels on), the collapsed sidebar's top-level items are visible, and every gated sidebar entry point opens the shared `UpgradePackageModal` plan picker ("Choose Your Plan": Starter / Pro / Max / Ultra cards with "Choose <name>", Pro marked "Most Popular"; `e2e/utils/plan-picker.ts` verifies it in full on the first entry; `components/modals/modal-container.tsx` renders it from the SDK's `subscription` slice). The DM service's admin credit-cleanup endpoint (`${DM_URL}/api/service/credits/cleanup/`, authenticated with the `dm_token` written to localStorage) deterministically drains the balance to 0 rather than waiting on organic credit burn — this is what makes the "zero credits" checkpoints reproducible. Before each cleanup, the test holds three long agent conversations and asserts every turn deducts credits: the credit dropdown renders `parseInt(available_credits)`, which hides sub-credit charges, so the check reads the exact `available_credits` from the `GET <DM>/api/billing/account/` refetch fired on each dropdown open (polling, since charges land after the reply streams) and confirms the dropdown shows the same balance. On the "main" tenant, zero credits blocks chat submission with the trial 402 toast ("You've run out of your free trial credits. Pick a plan to continue.") and the same picker; "Choose Starter" redirects to a zero-cost Stripe-hosted checkout (`hosted-payment-submit-button`) whose SSO redirect chain lands back on the app under a REAL (non-"main") platform id on the Starter plan (badge "Starter", Add Credits alone, Change Plan offered). From there, the profile dropdown's "Account" item opens the "User Profile" dialog, whose Billing tab (`?profileTab=billing`) shows the Starter plan sentence, Change Plan + Add Credits and no Auto Recharge card (`billing-credits-section` / `billing-auto-recharge-section` test ids). A second credit-cleanup + reload triggers the admin 402 path (toast "You've run out of credits. Add credits to continue.") which auto-opens the Billing tab directly showing 0 credits. With no card on file, Add Credits → "Continue" redirects to the Stripe customer portal (payment-method flow; saving the card there is not automated, so the journey returns to the workspace). The card arrives through a plan change instead: Change Plan opens "Change Your Plan" (Starter marked "Current Plan"), "Upgrade to Pro" leaves for a real Stripe test-mode checkout, the test fills the `4242 4242 4242 4242` test card with a Uruguay billing country (removes the postal-code field) and submits, and the SSO chain lands back on the same platform on the Pro plan with the card on file (Manage Usage + Add Credits + Auto Recharge) and Pro credits. From Pro, "Upgrade to Max" is applied in place (toast "You're now on the Max plan.", badge Max) and the Max allowance lands once the upgrade invoice is paid against the saved card (iblai-dm-pro#3206 grants it on `invoice.paid` / the subscription webhook); Add Credits with a card on file charges $1 at once ("Credits added successfully") and raises the balance; "Downgrade to Pro" is scheduled for the end of the period ("Your current plan ends…") while the badge stays Max; and chat keeps working. All Stripe-page assertions are written locale-proof (the hosted checkout renders in the browser locale — validated in French) using stable `data-testid`s, element ids, and currency/credit regexes rather than button text. Runs in a clean, unauthenticated context (`browser.newContext()`, no storageState). Skips when `DM_URL` or `ECOMMERCE_CREDIT_CLEANUP_TOKEN` are unset, or `ECOMMERCE_E2E` is not `1`.

- [x] ecu-01: New user signs up via `/account/create` and lands authenticated on `<base-url>/platform/main/<mentor-id>` with the mentor dropdown ready
- [x] ecu-02: Credit balance dropdown on the main tenant shows a "Trial" badge, a positive remaining balance and Upgrade as the one action (no Add Credits, Manage Usage or Change Plan)
- [x] ecu-03: Profile dropdown shows exactly Profile / Organizations / Help / Log Out, plus Channels where the deployment has agent channels on, on a brand-new free-trial account
- [x] ecu-04: Every gated sidebar entry (Agents > New Agent/My Agents, Workflows > My Workflows, Projects > New Project, Analytics > Overview, Invites, Management, Secrets, API, Monetization, Memory, Advanced) opens the "Choose Your Plan" picker; the first is verified in full (Starter / Pro / Max / Ultra cards with "Choose <name>", Pro "Most Popular", no current-plan card)
- [x] ecu-05: Zero credits (via the DM service credit-cleanup admin endpoint) blocks chat submission on the main tenant: the trial 402 toast and the same plan picker appear instead of an AI response
- [x] ecu-06: "Choose Starter" redirects to a zero-cost Stripe-hosted checkout; submitting it completes the SSO redirect chain onto a real (non-"main") platform id with a "Starter" badge, a fresh balance, Add Credits alone (no card) plus Change Plan, and working chat
- [x] ecu-07: The profile dropdown's Account item opens the User Profile dialog; its Billing tab (`?profileTab=billing`) shows the Starter plan sentence, Change Plan + Add Credits, no Auto Recharge card, and a positive credit balance
- [x] ecu-08: Zero credits on the upgraded (non-"main") tenant shows the admin 402 toast and auto-opens the User Profile dialog on the Billing tab showing 0 credits, instead of the plan picker used on the main tenant
- [x] ecu-09: Add Credits with no card on file: the dialog's "Continue" (not "Add Credits") redirects to the Stripe customer portal payment-method flow; the journey returns to the workspace still without a card
- [x] ecu-10: Change Plan opens "Change Your Plan" with Starter marked Current Plan and Pro as an upgrade; with no card on file "Upgrade to Pro" leaves for a real Stripe test-mode checkout, and the 4242 test card, expiry, CVC, name and Uruguay billing country complete payment
- [x] ecu-11: Post-payment the SSO chain lands back on the same platform: the badge names the Pro plan, Manage Usage + Add Credits + Change Plan and the Auto Recharge section show (card on file), and the Pro credits are positive
- [x] ecu-12: "Upgrade to Max" is applied in place (no checkout): toast "You're now on the Max plan.", badge Max, and the balance rises once the upgrade invoice is paid against the saved card (iblai-dm-pro#3206)
- [x] ecu-13: Add Credits with a card on file: "Other amount" $1 and "Add Credits" charge at once, "Credits added successfully" shows, and the balance rises
- [x] ecu-14: "Downgrade to Pro" is scheduled for the end of the period ("Your current plan ends…") and the badge stays Max
- [x] ecu-15: Chat works with the paid balance
- [x] ecu-16: Before the first credit exhaustion (main tenant), three long agent conversations each deduct credits: after every reply the exact `available_credits` from the credit dropdown's `/api/billing/account/` refetch drops below its pre-turn value, and the dropdown renders that balance
- [x] ecu-17: Before the second credit exhaustion (upgraded non-"main" tenant), three long agent conversations each deduct credits, asserted the same way per turn

---

## Journey 60: Mentor LTI Tab (18 checkpoints, 3 pending) — `journeys/60-mentor-lti-tab.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/lti-tab.tsx`, `hooks/use-mentor-segments.ts`

Covers the LTI top-level tab in the Edit Mentor (Agent) modal, rendered by the SDK's `AgentLtiTab` (`@iblai/iblai-js/web-containers/next`). As of feat/1853 the tab is **always visible to admins** regardless of the `is_lti_accessible` toggle — the `enabledThroughConfig` gate that previously hid the tab when `is_lti_accessible` was `false` was removed from `hooks/use-mentor-segments.ts`. The "Enable LTI launches" toggle (renamed from "Allow LTI launches" for consistency with sibling "Enable …" toggles) still controls whether the backend allows LTI launches but no longer gates the sidebar tab. As of feat/2040 the toggle itself also moved — off Settings → Capabilities and into an in-tab `CapabilityGate` at the top of the LTI tab (`data-testid="lti-capability-toggle"`), auto-saving on click (optimistic local state via `useEditMentorMutation`) with no footer Save button involved.

The LTI segment lives under the **Integrations** sidebar category. Tests are parallel-safe via two strategies: a worker-scoped `ltiMentorUrl` fixture (one LTI-enabled mentor per worker, deleted on teardown) shared by read-only and mutation tests; and self-contained tests that create and delete their own mentor in a `finally` block.

Sub-resource tests (Links / Keys / Tools) still require `is_lti_accessible=true` on the backend because auto-enable-on-link-creation (`lti-sdk-01`) is not yet implemented in the SDK.

### Visibility (lti-01, lti-03, lti-04)

- [x] lti-01: Admin sees the LTI tab visible by default on a fresh mentor without enabling the "Enable LTI launches" toggle (`is_lti_accessible=false`) — the `enabledThroughConfig` gate was removed in feat/1853
- [x] lti-03: Admin disables "Enable LTI launches" via the LTI tab's own in-tab capability toggle and `capability-gate-content`'s `data-enabled` flips to `false` (the tab is unconditionally mounted for admins — tab visibility is no longer asserted)
- [x] lti-04: Non-admin user does not see the LTI tab in the Edit Mentor modal (LTI segment remains admin-only)

### Tab header + sub-tabs (lti-05)

- [x] lti-05: Admin opens the LTI tab on an LTI-enabled mentor and sees the header and all four sub-tabs (Agent Links, Keys, Tools, Tool Endpoints)

### Links sub-tab (lti-06..lti-08)

- [x] lti-06: Admin opens the LTI Links sub-tab on a fresh mentor and sees the empty state when no links exist
- [x] lti-07: Admin creates an LTI link and it appears in the links list
- [x] lti-08: Admin edits (renames) an LTI link and the new name appears in the list while the old name is gone _(self-contained mentor: the backend allows a single LTI link per mentor and there is no delete-link helper, so a second create on the shared worker mentor after lti-07 would fail)_

### Keys sub-tab (lti-10..lti-12)

- [x] lti-10: Admin creates an LTI key and the key detail shows non-empty public key and JWK fields
- [x] lti-11: Admin renames an LTI key and the new name appears in the list while the old name is gone
- [x] lti-12: Admin deletes an LTI key and the key is no longer in the list

### Tools sub-tab (lti-13..lti-14)

- [x] lti-13: Admin opens the LTI Tools sub-tab and the platform-wide tools surface renders — the create button plus either the empty state or the existing tools list _(LTI tools are tenant-scoped, not mentor-scoped: a fresh mentor still lists every tool on the tenant, lti-14 residue persists with no delete-tool helper, and parallel workers can create tools at any moment, so a guaranteed-empty state is unreachable)_
- [x] lti-14: Admin creates an LTI tool with a JWKS URL signing config and it appears in the tools list _(keys/tools are platform-wide and server-paginated at 10/page; the `LtiTab` page object walks pages to reveal a freshly-created row, and the worker fixture reaps stale e2e-named residue >2h old via `e2e/utils/lti-residue.ts` to keep the lists small)_ _(the raw-JWKS-JSON variant is intentionally uncovered for now: the SDK ToolModal sent `key_set` as a parsed object while the backend requires a JSON string — fixed on SDK branch feat/web-containers/1853; re-add the checkpoint once mentorai bumps to a release containing it)_

### Whether users can open the agent from the LMS (lti-19..lti-20)

- [x] lti-19: In the Create LTI Tool popup, an Issuer that is the LMS site itself is checked as typed: an approved one shows "Users can open this agent from this LMS." (`data-state=approved`; stubbed, since no staging LMS is known to stay on the list), one on no list gets a live 404 from DM's `GET /api/core/domains/whitelist/` and shows "Users can't open this agent from this LMS yet, so this tool can't be saved. Contact support to approve it.", whose "Contact support to approve it." is a `mailto:` link (new tab) naming that host; no LMS Website field
- [x] lti-20: With the shared cloud Canvas Issuer (`https://canvas.instructure.com`) the popup shows no approval line under the Issuer but the note "Other schools use this same Issuer, so enter your LMS Website below to check it." and asks for the LMS Website instead; the school's address typed there is checked (only its host is sent) and `canvas.instructure.com` is never checked; the popup is cancelled, nothing is saved

### Tool Endpoints sub-tab (lti-16..lti-18)

- [x] lti-16: Admin opens the Tool Endpoints sub-tab and all four endpoint URLs (redirect URI, login, deep linking, JWKS) are rendered non-empty
- [x] lti-17: Admin copies the redirect URI endpoint URL and the copy button label flips to "Copied"
- [x] lti-18: Admin opens the Tool Endpoints sub-tab and every endpoint URL is an absolute `https` URL on the `/lti/` path sharing one origin (built from `NEXT_PUBLIC_LEGACY_LMS_URL`)

### SDK-pending (lti-sdk-01)

- [ ] lti-sdk-01: PENDING (SDK dependency) — When an admin creates the first LTI link, `is_lti_accessible` is auto-enabled via the API without requiring the "Enable LTI launches" toggle to be turned on manually. Not yet implemented: `AgentLtiTab` exposes no post-create callback hook and there are no public LTI data-layer hooks in `@iblai/iblai-js`.

---

## Journey 61: LaTeX / Math Rendering (8 checkpoints) — `journeys/61-latex-math-rendering.spec.ts`

**Source files:** `lib/utils.ts`, `components/markdown.tsx`, `lib/remark-latex-islands.ts`, `lib/remark-latex-line-breaks.ts`, `lib/latex-aware-blocks.ts`, `lib/rehype-verb-code.ts`, `lib/rehype-aligned-math.ts`, `lib/markdown-math-error-reporter.ts`

Covers the behaviour first fixed for GitHub issue #2109 ("Improve latex compatibility for rendering chat messages and artifacts"): currency such as "I have $5" must stay literal text, while backslash-free / digit-leading inline math like `$3x + 5$`and`$x = 4$`must still render, and a leading currency amount must not swallow the opening`$` of a real math span later on the same line. Issue #2441 replaced the hand-rolled `preprocessLaTeX` string rewriter that originally implemented this with a maintained tokenizer: `@ziloen/remark-math` (patched) decides `$...$` at the micromark level using Pandoc's `tex_math_dollars` rule — an opening `$`must be followed by a non-space, a closing`$` preceded by a non-space and not followed by a digit. Currency therefore never opens a math span at all, so the escape-and-rewind machinery the original fix needed is gone. The user-visible contract these checkpoints assert is unchanged.

A second class of #2109 breakage: LLMs wrap prose in a `$...$` / `$$...$$` span using a text-mode command — `$\textbf{Custom AI Agents}$`, `$\text{ibl.ai}$` — to mean _formatting_, not math. Under the Pandoc rule those are valid inline math, so KaTeX rendered them as collapsed math italics. Under #2441 a rehype pass unwraps a math node whose entire body is prose in a text-styling command (`\text`, `\textbf`, `\textit`, …) into ordinary markdown, while genuine math that merely _contains_ `\text{...}` (e.g. `$0.075 \text{ L} \times \frac{a}{b}$`) stays math. This class is covered by unit tests in `lib/__tests__/utils.test.ts` and `components/__tests__/markdown.test.tsx`; a Journey 61 checkpoint for it is pending.

**Deterministic seam:** live chat streams over a raw WebSocket (`useChat` in `@iblai/web-utils`), which has no practical Playwright route-mocking seam without reimplementing the wire protocol. Instead this journey drives the public "shared chat" page (`app/share/chat/[sessionId]/[tenantKey]/[mentorId]/page.tsx`), which fetches message history over a plain REST GET (`.../sessions/{sessionId}/shared/`) and renders it through the exact same `ChatMessages` → `AIMessageBubble` → `MessagePreview` → `<Markdown>` component tree as live chat. `ChatPage.mockSharedChatSession` intercepts that GET with `page.route` and injects a FIXED assistant markdown message, so every assertion is against real KaTeX/react-markdown rendering of known-in-advance content — no LLM in the loop, no flakiness from varying model output.

Note: `remark-math` only classifies a `$$...$$` span as block/display math when its delimiters each sit alone on their own line (confirmed by direct probing against this build) — a single-line `$$3x + 5$$` renders as inline `.katex` inside a `<p>`. The block-math checkpoint (latex-02) uses the "own-line fence" form, which is also how LLMs naturally emit standalone equations.

- [x] latex-01: Inline LaTeX math (`$3x + 5$`, `$x = 4$`, `$2x + 6$`, `$3(4) + 5$`) renders as KaTeX with no raw dollar signs or escape backslashes leaking into the visible text
- [x] latex-02: Block LaTeX math (`$$...$$` on its own fenced lines) renders as KaTeX display blocks (`.katex-display`), including a `\text{}`/`\frac{}` expression
- [x] latex-03: Currency amounts ("I have $5 and $10, it costs $5, and the total is $3.50.") stay literal text with no KaTeX rendering and no visible escape backslash
- [x] latex-04: Money then math on the same line ("the kit costs $12, and the formula $3x + 5$ gives the price.") keeps `$12` literal while `$3x + 5$` renders as KaTeX
- [x] latex-05: Math then money on the same line ("since $2x = 8$, each unit is $8 and the pair is $16.") renders `$2x = 8$`as KaTeX while`$8`and`$16` stay literal
- [ ] LATEX-06: Chat-bubble typography after the Streamdown migration (#2441) — h1–h6 render at the bubble’s scale (h1 20px against 14px body, decreasing monotonically through h6) and `**bold**` renders as a real `<strong>` at weight 700 so the `[&_strong]` utilities in `ai-message-bubble.tsx` and `reasoning-section.tsx` still bind _(pending — unit-covered in `components/__tests__/markdown.test.tsx`; Playwright checkpoint to follow)_
- [ ] LATEX-07: Markdown images clamp to `max-h-96` and fall back to the “Image unavailable” placeholder on load error, with no Streamdown hover download control _(pending — unit-covered in `components/markdown/__tests__/markdown-image-component.test.tsx`)_
- [ ] LATEX-08: Code-block chrome is identical across every fence origin (declared language, no language, indented, `\begin{verbatim}`, and `\verb`-in-`aligned` recovered fences) and tables expose no fullscreen control _(pending — unit-covered in `components/__tests__/markdown.test.tsx`)_

---

## Journey 62: Chat Search Dialog (6 checkpoints) — `journeys/62-chat-search-dialog.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/chats/chat-search-dialog.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/chats/use-recent-chats.ts`

Covers the `ChatSearchDialog` (issue #2053) opened from the sidebar's "Search chats" entry point — an expanded text-label button and a collapsed "rail" icon-only button, both sharing the accessible name "Search chats". The dialog has a search input header (debounced 300ms into a server-side `search` query param), a "New Chat" row, results grouped by recency (`group-chats-by-recency.ts`), and a load-more spinner driven by an `IntersectionObserver` sentinel. Each test creates its own mentor via `createMentorPage.openAndCreate()` and seeds 3 distinct chat sessions by sending a distinguishing message and starting a new chat between each send. Infinite scroll/pagination and the "Previous 30 Days"/"Older" recency buckets are NOT covered here (not reproducible via real UI sends within a reasonable test budget) — see the spec file's top-of-file comment and the `use-recent-chats`/`groupChatRowsByRecency` unit tests instead.

- [x] csd-01: Clicking "Search chats" in the expanded sidebar opens the dialog with the searchbox focused; pressing Escape closes it
- [x] csd-02: The dialog lists the mentor's seeded chats grouped under "Previous 7 Days", each row showing its first human message as a single line with no embedded newline
- [x] csd-03: Typing in the searchbox filters the list (server-side, debounced) to only the matching session; clearing the search restores all seeded rows
- [x] csd-04: Clicking "New Chat" inside the dialog closes it and starts a fresh, empty chat distinct from the previously-active seeded session
- [x] csd-05: Selecting a chat result closes the dialog and loads that session's conversation into the chat panel
- [x] csd-06: Collapsing the sidebar and clicking the "Search chats" rail icon opens the same dialog

---

## Journey 64: Shareable Link RBAC Bypass (3 checkpoints) — `journeys/64-shareable-link-rbac-bypass.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

Issue #2155 — a shareable-link `?token=` must bypass the RBAC `#chat` gate once the
backend has accepted it and returned a session (`hasChatPermission =
(hasShareableToken && !!sessionId) || <rbac check>`), without regressing the
no-token denial or letting token _presence alone_ grant free access. Each test
provisions its own Administrators-only / Authenticated-Users-chat mentor live
against the running backend (Journey 14's isolation pattern), configured through
Settings -> Discovery's real "Who Can View? / Who Can Chat?" selects (moved off
the Embed tab entirely by issue #2476) and a real "Generate Shareable Link" token
on the Embed tab — no `page.route` mocking. All three checkpoints were run
and verified passing against a live `pnpm build && pnpm start` server.

There is deliberately no anonymous-visitor checkpoint: `@iblai/web-utils`'s
`MentorProvider` only loads the `rbacPermissions` Redux data (what the
composer reads) when the visitor `isLoggedIn`. For a never-
authenticated visitor `rbacPermissions` is always `{}`, so the RBAC gate this fix
touches structurally never applies — verified empirically: an anonymous visitor on
an Administrators-only mentor got full enabled chat access with **no token at
all**. An anonymous "token bypass" case would pass identically pre-fix and prove
nothing about #2155; Journey 14 already covers the anonymous/public-access happy
path.

- [x] shl-01: Non-admin user denied RBAC #chat permission opens the mentor chat with a VALID shareable-link token — the textarea is enabled (no RBAC denial placeholder), and the user can send a message and receive a response
- [x] shl-02: Safety-boundary guard — the same non-admin user opens the same mentor chat with an INVALID/never-issued shareable-link token — the backend never creates a session, so the textarea stays disabled exactly as with no token (token presence alone must not unlock chat)
- [x] shl-03: Regression guard — the same non-admin user opens the same mentor chat with NO token — the textarea stays disabled and the RBAC denial placeholder ("Sorry about that! You don't have permission to chat.") is shown

---

## Journey 65: Analytics Navbar Parity (6 checkpoints) — `journeys/65-analytics-navbar-parity.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`

Issue #2248 — there is only ONE navbar component (`app/platform/_components/app-layout.tsx`
renders `<NavBar />` for every `/platform/<tenant>/<mentor>/**` route, including
`/analytics`). Before the fix, two path predicates in `nav-bar/index.tsx`
special-cased `/analytics` the same way as `/prompt-gallery`: the mentor name
rendered as static text instead of the "Selected agent" dropdown trigger, the
admin-only LLM Model Selector and the Incognito chip were both hidden, and
the dropdown's "New Chat" action silently no-op'd (`RemoteEvents.newChat` has
no listener off the chat route). The fix renames `isPromptGalleryOrAnalytics`
to `isPromptGalleryPage` (dropping `/analytics`) and stops `isOnChatPage` from
excluding `/analytics`, giving the analytics route full navbar parity with the
regular chat page.

Chosen home: a new journey rather than reviving Journey 18
(`18-analytics-dashboard.spec.ts`, whose four tests are pre-existing `//
fixme` breakage unrelated to this fix) or extending Journey 56 (scoped
tightly to the User/Admin dropdown-visibility regression, issue #2048).

`anp-02`'s parity check captures the LLM Model Selector and Incognito chip
visibility on the regular chat page first, then asserts the SAME state on
`/analytics` — this proves parity without the journey mutating the tenant's
shared chat-privacy gate (which Journey 50 owns) and without a vacuous pass if
that gate were ever off.

There is deliberately no `/prompt-gallery` regression-guard checkpoint
(anp-06, `not-reproducible`): it is not a reachable route anywhere in this
codebase — no `page.tsx` exists for it, and no `Link`/`router.push` in the app
ever targets it (the prompt gallery is a client-state modal that never
touches the URL). Verified live: navigating directly to
`.../prompt-gallery` renders the app's genuine root `not-found.tsx`, and the
`<nav>` element does not render at all, so `isPromptGalleryPage` never runs
against real DOM. That predicate is covered at the unit level instead, in
`nav-bar/__tests__/index.test.tsx`.

- [x] anp-01: Admin on the analytics page sees the mentor dropdown trigger (not static Avatar+name text), and it opens the categorized menu with New Chat and Settings items
- [x] anp-02: Full navbar parity — LLM Model Selector and Incognito chip are both visible on `/analytics`, matching the regular chat page baseline captured in the same test
- [x] anp-03: REGRESSION GUARD — clicking New Chat from the analytics navbar dropdown routes back to the bare chat route (no `/analytics` suffix) and starts a fresh, empty session
- [x] anp-04: Fix holds on nested analytics routes — `/analytics/users` still shows the mentor dropdown and LLM Model Selector
- [x] anp-05: Admin flipped to User (student) mode does not see the LLM Model Selector on the analytics page
- [ ] anp-06 _(not-reproducible)_: `/prompt-gallery` regression guard — no reachable route exists to exercise it E2E; unit-covered in `nav-bar/__tests__/index.test.tsx` instead

---

## Journey 66: Mentor Grader Tab (15 checkpoints) — `journeys/66-mentor-grader-tab.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/grader-tab.tsx`, `components/modals/edit-mentor-modal/tabs/index.ts`, `components/modals/edit-mentor-modal/index.tsx`, `hooks/use-mentor-segments.ts`, `lib/constants.ts`

New top-level "Setup" segment (`grader`) rendered by the SDK's `AgentGraderTab` (`@iblai/iblai-js/web-containers/next`), wrapped locally in `grader-tab.tsx`. Its in-tab "Grading" master toggle (shared `CapabilityGate` component, same pattern as Voice/Screen/Memory/Privacy/LTI) attaches/detaches the tenant's "Grading" TOOL on the mentor (`tool_slugs` / `can_use_tools` via `editMentor`) rather than flipping a plain settings field, and is OPTIMISTIC (flips instantly, rolls back on mutation failure). Once on, the gated content splits into THREE sub-tabs: "Grading setup" (mode selects + instructions, Save-button-driven), "Rubric" (criteria table with modal-based add/edit/delete behind each row's three-dots menu, plus a running points total), and "Results" (grade-results table with email/username/status/override-status/date-range filters and a per-row Override affordance that PATCHes a grade override back to the LMS). A single misconfigured-warning banner surfaces whichever of "no config yet" / "rubric is empty" applies. Turning the capability off never deletes the saved config or rubric — both survive a disable/re-enable cycle — and the last remaining criterion cannot be deleted (its row menu's Delete item is `aria-disabled` with an explanatory hint) since the backend requires the rubric to keep at least one row.

The tab's RBAC is real: the backend exposes grader permissions as flat actions on the mentor resource (`/mentors/{id}/#read_grader_config`, `#write_grader_config`, `#create_grader_config`, `#view_grader_criteria`, `#create_grader_criteria`, `#write_grader_criteria`, `#delete_grader_criteria`, `#view_grade_results`, `#override_grade_results`) — the same `/mentors/{id}/` RBAC entry every other mentor-scoped check already fetches, checked with a graceful fallback (enforcement only kicks in once the RBAC permission tree actually contains an entry for that mentor). Denied `read_grader_config` (or every view action denied at once) renders the tab's own denied empty state and drops that sub-tab's trigger; denied write/create/delete/override actions omit the matching affordance rather than erroring. The host additionally gates the whole segment on `read_grader_config` with the standard `[FREE_TRIAL, ADMIN]` userTypes set. The e2e admin's permissions on this suite's real tenant are NOT uniform: `read_grader_config`/`view_grader_criteria` are granted (grd-03), but `view_grade_results` is not (grd-04 skips gracefully) — confirmed live. The remaining denied paths have no fixture in this environment to seed — see grd-14/grd-15.

All interactions go through the `GraderTab` page object, which delegates to the official Grader-tab Playwright helpers exported from `@iblai/iblai-js/playwright` (`GRADER_LABELS`, `isGraderTabVisible`, `switchToGraderSubTab`, `isGradingEnabled`, `setGradingEnabled`, `saveGraderConfig`, `addGraderCriterion`, `editGraderCriterion`, `deleteGraderCriterion`, `expectLastCriterionDeleteDisabled`, `expectGraderMisconfiguredWarning`, `expectGraderTotalPoints`, `filterGradeResultsByEmail`, `expectGradeResultRow`, `overrideGradeResult`, `clearGradeResultOverride`) — mirrors the Voice/Evals tab pattern.

Because the toggle mutates the mentor's attached tools — the same fields Journey 6's "Admin can toggle tools on/off" (mgmt-04) exercises — this journey mirrors Journey 47's Voice tab isolation: the whole file runs serially in one worker and every test gets its own freshly-created, disposable mentor (tracked and deleted via `MentorTracker` in `afterAll`). Checkpoints that require the capability ON attempt the toggle via `GraderTab.tryEnableGrading` and skip gracefully (not a failure) when the agent's model cannot grade (the switch is locked, or the save is refused) — an environment gap, not an app bug.

- [x] grd-01: Grader tab is visible in the Edit Mentor modal sidebar (Setup category, always mounted for an admin with standard mentor-owner permissions)
- [x] grd-02: Grader tab renders heading, description, and tab body without getting stuck on the loading spinner
- [x] grd-03: Grading Setup and Rubric sub-tabs stay usable while Grading is off — both consistently visible for the e2e admin — and switching between them renders the matching section (`grader-setup-section` / `grader-criteria-section`); the Results pill is checked separately in grd-04 since it's RBAC-gated (`view_grade_results`) and not granted to the e2e admin on the real tenant
- [x] grd-04: The Results sub-tab renders its own grade-results table and shows the zero-filters empty state ("No grades yet…") on a mentor with no graded submissions yet; independent of a saved config or rubric. Gracefully skips when the Results pill isn't granted — confirmed live that the e2e admin lacks `view_grade_results` on the real tenant
- [x] grd-05: On a freshly created mentor, the Grading capability toggle defaults OFF and the gated config/rubric/results content is grayed (`capability-gate-content` `data-enabled="false"`) with the off-hint shown
- [x] grd-06: Admin saves the Grading setup and adds a rubric criterion, then enables the Grading capability toggle and sees no misconfigured warning; gracefully skips if the agent's model cannot grade
- [x] grd-07: Admin saves the Grading setup form; the Grading switch stays locked with "Add at least one rubric criterion first, then turn Grading on." until a criterion exists
- [x] grd-08: Admin adds a rubric criterion via the Add-criterion modal (name, criteria, points) — it appears in the criteria list, the running total reflects its points, and the Grading switch can then be turned on with no warning
- [x] grd-09: Admin edits an existing criterion's name and points via the row's three-dots menu → Edit modal, and the row + running total reflect the update
- [x] grd-10: With two criteria present, admin cancels a delete confirmation modal (row untouched) then deletes a non-last criterion for real via the row menu → confirm modal
- [x] grd-11: Deleting the last remaining criterion is refused — the row menu's Delete item is `aria-disabled` with an explanatory hint shown, rather than allowing the request to fail
- [x] grd-12: Disabling then re-enabling the Grading capability preserves the saved config and rubric (no delete endpoint for either — detaching the tool only grays the content)
- [x] grd-13: Non-admin does not see the Grader tab / cannot reach the Edit Agent Settings menu item at all
- [ ] grd-14 _(not-reproducible)_: the grader tab's fine-grained RBAC gating is real (flat actions on the mentor resource, checked via `/mentors/{id}/#<action>` with a graceful fallback) — denied `read_grader_config` hides the tab and shows its denied state; denied write/create/delete/override actions omit the matching affordance. Not e2e-reproducible without seeding a restricted RBAC permission object for the e2e admin account, which this environment has no fixture for
- [ ] grd-15 _(not-reproducible)_: the Results sub-tab's grade-override flow (override/clear a learner's grade, which PATCHes back to the LMS) requires a real graded submission produced by a live LMS-connected grading run — not reproducible in this e2e environment, which has no fixture to produce one on demand (grd-04 covers the reachable empty-table state)

---

## Journey 67: Agent Skills (29 checkpoints, 1 pending) — `journeys/67-agent-skills.spec.ts`

**Source files:** `hooks/use-mentor-segments.ts`, `components/modals/edit-mentor-modal/tabs/skills-tab.tsx`

Issue feat/2215 — ALL Agent Skills coverage lives here (Agent Skills is fully
independent of the sandbox, so the sandbox journey carries none). Three
surfaces:

1. The Edit Mentor "Skills" tab is gated on mentor type: mounted only when
   the mentor resolves to "Base Agent" (`resolveIsBaseAgentMentor` in
   `hooks/use-mentor-segments.ts`, mirroring the SDK's `isBaseAgentMentor` /
   `BASE_AGENT_TEMPLATE_SLUGS`), failing OPEN when the type can't be
   determined from the mentor-settings response. `CreateMentorPage`'s UI has
   no agent-type picker and only ever produces Base Agent mentors, so the
   gating checkpoints mock the mentor-settings GET for a real, freshly-created
   mentor (`route.fetch()` + mutate `mentor_slug`/`template_mentor` +
   `route.fulfill()` — every other field stays authentic). The tab SEGMENT is
   plainly ADMIN-ONLY via the userTypes filter — no RBAC resource on the
   segment itself; the chat `/` picker, by contrast, is available to
   students too.
2. The skills SECTION (the SDK's `AgentSkills` component: Agent Skills /
   Available Skills sub-tabs, enable toggles, New/Edit/Delete Skill dialogs)
   is driven exclusively through the dedicated helpers in
   `@iblai/iblai-js/playwright` (`verifySkillsTabVisible`,
   `switchToAgentSkillsSubTab`, `createSkill`, `editSkill`, `deleteSkill`,
   …). Management checkpoints run SERIAL with a dedicated mentor per test —
   skill create/edit/delete mutates the platform-wide catalog. The section
   is RBAC-GATED per grant against the mentor permission check
   (`/mentors/{dbId}/` — the host passes `mentorDbId` from mentor-settings):
   `view_skill_assignments` gates the assignment fetches,
   `create_skill_assignment` the whole Available Skills sub-tab + New Skill
   button, `write_skill_assignment` the enable Switch,
   `delete_skill_assignment` the row Remove button. Because the backend's
   grant rollout is environment/profile-dependent, every checkpoint that
   asserts the FULL admin view (ags-01, ags-04, ags-05) first forces all
   four grants via `SkillsTab.mockSkillAssignmentGrants` (permission-check
   response mutated in place, mirroring `ChatPage.grantSkillAssignmentsRead`;
   registered before the modal opens since the modal fires the check on
   open) — and ags-07 forces the deny side the same way. Per-grant ROW
   affordances (Switch disabled without write, Remove hidden without delete)
   are covered by the SDK's own `agent-skills.test.tsx` unit suite, not
   duplicated here.
3. The chat composer's `/` skill picker (`SlashSkillPicker` /
   `useSlashSkillPicker` from `@iblai/iblai-js/web-containers`, wired in
   the SDK composer)
   opens when the composer holds a single `/`-prefixed token and the
   mentor's effective skills — resolved client-side from its ONLY skill
   source, the skill assignments (`GET .../agents/{uuid}/skills/`; the
   platform-wide `/agent-skills/` catalog is never fetched from chat) — are
   non-empty. These checkpoints mock that endpoint via
   `ChatPage.mockEffectiveSkills` for full determinism — the composer fetches
   eagerly on mount, so the mock must be registered before navigation.

- [x] ags-01: Admin sees the Skills tab on a freshly-created (Base Agent) mentor, with its "Skills" heading and the "type /" hint (wording not pinned — differs between OS host and SDK wrapper); Skills sits right after Prompts in the Setup category — full RBAC grant set forced via `SkillsTab.grantAllSkillAssignmentPerms` so the both-sub-tabs assert is rollout-independent
- [x] ags-02: Skills tab is hidden when the mentor resolves to a non-base-agent type (`mentor_slug` is not a base-agent alias and `template_mentor` does not resolve to one either)
- [x] ags-03: Skills tab stays visible when the mentor type cannot be determined (`template_mentor` is a numeric PK the frontend cannot read a slug from) — the gate fails OPEN rather than hiding the tab
- [x] ags-04: Admin creates a platform skill, attaches it from the Available Skills sub-tab (`addSkillToAgent` — assignment created ENABLED), and its enable Switch round-trips off/on on the Agent Skills sub-tab (`aria-checked`); detach + delete on cleanup — dedicated mentor per test
- [x] ags-05: Admin creates a new platform skill, locates it on the server-paged Available Skills sub-tab (paging until found — catalog ordering not guaranteed), edits its description, and deletes it (row disappears) — via the SDK's `createSkill`/`editSkill`/`deleteSkill` helpers, serial (platform-wide catalog)
- [x] ags-06: NON-ADMIN — the Skills tab is absent from the Edit Mentor modal (the segment is ADMIN-only via userTypes in `MENTOR_SEGMENTS`)
- [x] ags-07: View-only RBAC (`view_skill_assignments` granted, create/write/delete denied via the same permission-check mock) — the Agent Skills sub-tab renders with its empty state, while the Available Skills sub-tab and the New Skill button are absent from the DOM
- [x] ags-08: Fresh agent with full RBAC grants — Agent Skills sub-tab shows the empty state, Available Skills sub-tab offers New Skill, switching back keeps the empty state
- [x] ags-09: Persistence — a skill attached then disabled is still listed and still disabled after closing and reopening the Edit Agent modal
- [x] slash-01: Mentor with no effective skills — chat composer stays a plain textbox (no combobox role) and typing "/" opens nothing
- [x] slash-02: Mentor with skills — composer gets `role=combobox` wiring and "/" opens the picker listing only enabled skills by NAME ONLY (no `/slug` line, no "Skills" header) in a compact (~300px) left-aligned popover ABOVE the composer (picker bottom <= composer top; geometry-asserted), no descriptions (assignment rows carry none; the platform-wide agent-skills catalog is never fetched from chat)
- [x] slash-02b: A long skill name wraps onto multiple lines within the compact picker width — never clipped or ellipsized
- [x] slash-02c: Mobile (390px) — the "/" picker opens above the bottom-pinned composer without covering the input and fits the viewport
- [x] slash-02d: Conversation state (mocked chat socket) — the "/" picker opens fully visible (not clipped by the chat's scrolling composer wrapper) above the bottom-pinned composer
- [x] slash-03: Typing after "/" filters the picker by both skill name and slug (slug still matches though rows show only the name) as the query narrows; no match closes the picker
- [x] slash-04: ArrowDown/ArrowUp cycle the active picker option and the composer's `aria-activedescendant` follows the active option's id
- [x] slash-05: Enter completes the active option IN PLACE — `/<slug> ` lands at the typed token's index and the backdrop layer (`skill-token-highlight`) paints an active-pill background behind it; nothing is submitted
- [x] slash-06: Clicking a picker option (mousedown) completes that skill's token in place with the same highlight
- [x] slash-07: Escape dismisses the picker until the slash token is cleared (stays dismissed while the token persists), then a fresh "/" re-arms and reopens it
- [x] slash-08: Multi-word text starting with "/" (e.g. "/hello world") never opens the picker
- [x] slash-09: One Backspace at the token's end (or Delete at its start) removes the whole `/slug ` token atomically
- [x] slash-10: Backspace after plain text deletes characters normally — the highlighted token stays intact
- [x] slash-11: A mid-sentence token is removed atomically and the seam space collapses ("say /web-research please" → "say please")
- [x] slash-12: Multiple skill invocations in one message are each highlighted; unknown or disabled slugs never highlight
- [x] slash-13: Typing "/" while the assignments fetch (the composer's only skill source) is still in flight shows the "Loading skills…" popover (`slash-skill-loading`, `role=status`), which yields to the picker once the list resolves
- [x] slash-16: Skills row inside the composer's "+" menu lists enabled skills as name stacked over `/slug` (column layout — full name, never truncated; geometry-asserted); selecting inserts the token AT THE CARET with context-aware spacing — no separate skill chip exists in the #2586 redesign, so the armed state shows only as the composer token, a checked row in the Skills menu, and a count badge on the menu trigger; removing (re-selecting the skill, or deleting its token text) clears all three; arming another replaces (single selection); `/`-picker arming marks the same skill checked in the Skills menu — one composer-text source of truth
- [ ] slash-17: On a phone-width composer (360px) the Skills button collapses into the ••• menu like the other tool pills; its ••• entry expands the skills list in place (scrolling, inside the viewport), and picking a skill arms its `/slug` token _(pending: no route renders a Skills button that could collapse — every route renders the SDK composer, where Skills sits inside the "+" menu at every width. The OS composer that had a collapsing tool row no longer exists in this repo, so there is nothing here to cover; the behaviour belongs to the SDK)_
- [x] slash-15: NON-ADMIN — with the assignments endpoint readable (mocked granted state; a 403 degrades to an inactive picker) the "/" picker offers skills; selecting completes the token and the sent invocation message receives a live AI reply — skips when the environment denies the non-admin CHAT permission entirely (composer disabled with a "you don't have permission to chat" placeholder): the picker rides on top of chat access
- [x] slash-14: A "/" token typed after existing text (caret-adjacent, preceded by whitespace) opens the picker; selecting completes the invocation at that index keeping the sentence. A "/" glued inside a word (and/or, URLs) never triggers

---

## Journey 68: Agent Task List (11 checkpoints) — `journeys/68-agent-todo-list.spec.ts`

**Source files:** `components/chat/agent-todo-list.tsx`, `components/chat/ai-message-bubble.tsx`, `app/globals.css`

Issue #2216 — a Base Agent plans multi-step work with the deep-agent `write_todos`
tool. Every call streams a FULL REPLACEMENT todo list, rendered as a collapsible
task list (`AgentTodoList`) on the assistant turn, gated on the mentor's
`show_reasoning` setting (default `false`) — the same gate as the reasoning
section and the generic tool-call indicator.

Two independent, deterministic seams are used, since neither one alone covers
the whole feature:

- **REST history seam** (Tier 1, tests 1–4): drives the LIVE, authenticated
  chat page (not the public shared-chat page — that page never passes
  `showReasoning`, and its `transformChatMessage` normalizer drops tool calls
  entirely). Patches the mentor-settings GET (`show_reasoning: true`, via
  `route.fetch()` so every other field stays real) and mocks the session
  chat-history GET (`GET /api/ai-mentor/orgs/{org}/users/{user_id}/sessions/{sessionId}/`)
  to inject a `write_todos` tool call onto a historical AI message. This is
  the first real fixture-backed validation of the SDK's history-parsing
  contract (`toolCallFromHistoryEntry` in `@iblai/web-utils`), which accepts
  two shapes that had no prior fixture in either repo: LangChain
  (`{id, name, args}`) and OpenAI
  (`{id, type: 'function', function: {name, arguments}}`), plus a malformed
  entry that must be dropped without throwing.
- **`page.routeWebSocket()`** (Tier 2, test 5): mocks the live chat socket
  (`wss://.../ws/langflow/`) to script a real streaming turn end-to-end —
  a `generation_id` start frame, two `write_todos` `tool_call`/`tool_call.end`
  pairs with different ids (proving wholesale replacement, not a merge), and
  `eos`. This is what a static history fixture cannot cover: the
  expanded-while-streaming → auto-collapse-on-completion transition, the
  shimmer on the live in-progress row, and the throttled screen-reader
  announcer. `page.routeWebSocket` was previously assumed impractical for
  this app's chat socket (see Journey 61's comment) without knowing the exact
  frame shapes; those shapes are now confirmed and the mock works.

A lone leading `assistant`-role history message is special-cased by
`components/chat/index.tsx` as a "welcome message" (rendered via
`WelcomeChatNew`, never through `AIMessageBubble`) — every Tier 1 history
fixture therefore includes a preceding human message so the AI message with
tool calls actually mounts `AgentTodoList`.

- [x] atl-01: The task list renders as a real `<ol>` with one `<li>` per todo; status via `data-status` + a sr-only status word + a distinct icon per status — no visible status text on the row itself; once the turn is over, an in_progress step reads as To do with the pending icon (`data-status` keeps `in_progress`)
- [x] atl-02: The panel header shows an "N of M done" progress summary, visible even while the row list underneath is collapsed
- [x] atl-03: The panel is expanded by default while the turn is streaming, auto-collapses once the turn completes, and clicking the trigger re-expands it (collapsed-by-default also verified for historical/reload-recovered turns)
- [x] atl-04: A second `write_todos` call within the same streaming turn replaces the list wholesale — never merges or appends onto the previous call's rows
- [x] atl-05: An unrecognized todo status (e.g. "blocked") renders as pending rather than being dropped
- [x] atl-06: A turn that never emits `write_todos` shows no affordance at all — no panel, no header, no skeleton
- [x] atl-07: `write_todos` never appears in the generic "Used N tools" indicator or as its own raw tool card, even with a companion tool call present on the same turn
- [x] atl-08: While the turn streams, the in-progress row reads "In progress" and its text carries the `.todo-shimmer` left-to-right sweep class; once the turn has ended (history), an unfinished row reads "To do" and stops shimmering
- [x] atl-09: The sr-only `aria-live` announcer carries only the throttled "Step N of M complete" summary, never any todo row text
- [x] atl-10: The task list survives a page reload, recovered from chat history
- [x] atl-11: First fixture-backed validation of the LangChain-shape and OpenAI-shape `write_todos` history parsing, plus a malformed entry dropped without throwing

## Journey 69: LLM Spend Limits (Billing) — Agent & Tenant Settings (21 checkpoints) — `journeys/69-spend-limits.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/spend-caps-tab.tsx`, `components/modals/edit-mentor-modal/index.tsx`, `hooks/use-mentor-segments.ts`, `lib/constants.ts`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`

Covers BOTH surfaces the SDK's spend-limits UI touches, as three
clearly-separated `test.describe` blocks in one file: **Agent settings**
(the Edit Mentor "Billing" tab) and **Tenant settings** (the tenant Billing
tab's "Spend Limits" + "Agent Limits" tabs, and its "User Limits" tab as a
block of its own). The file is configured `mode: 'default'`, which under the
suite's `fullyParallel` means each `describe` block's tests run in
declaration order in one worker (a failure skips nothing), while the three
blocks may run in parallel with each other — safe because no block reads
state another block writes (see the isolation notes below), and every test
creates and removes its own state.

**REWRITE (feat/2286):** the prior version of the agent block targeted a
three-sub-tab UI (This agent / Per user / Workspace) via hand-rolled
locators (`e2e/page-objects/edit-mentor/spend-caps.tab.ts`, now deleted).
The current SDK UI drops the "Workspace" sub-tab — the tenant-wide limit
moved to the tenant block. Every interaction in both blocks is driven
through the dedicated helpers in `@iblai/iblai-js/playwright` (its "Spend
limits (Billing) helpers" doc block) rather than hand-rolled locators.

### Agent settings (Billing tab)

Covers the "Billing" (LLM spend limits) top-level tab in the Edit Mentor
(Agent) modal, rendered by the SDK's `AgentSpendCapsTab`
(`@iblai/iblai-js/web-containers/next`). Unlike the feat/2040 `CapabilityGate`
tabs (Sandbox/Voice/Screen Share/Privacy/Memory/LTI), Billing has no master
on/off toggle — it is gated purely by `userTypes: [ADMIN]` in
`hooks/use-mentor-segments.ts` and is always mounted for admins. It lives in
the **Policies** sidebar category, immediately after **Access**. For an
admin it opens on a section strip — **Costs** (selected), **Limits**, and
**Monetization** only where the organization sells — and the limits UI lives
under Limits. Limits has exactly two sub-tabs — **"This Agent"** and
**"Per User"** — and the per-user flow is a proper **"Add User Limit" modal**
with an email-based user picker (replacing the old inline
username-text-input draft card).

**RBAC guard:** the backend gates each scope ("This Agent" / "Per User")
independently and the SDK renders a `data-testid="spend-caps-denied"` panel
per scope on a 403 instead of erroring. Every checkpoint races that panel
against the scope's real content right after switching and skips with a
reason (not a `test.fixme`) when this admin/tenant hasn't been granted that
RBAC resource in a given environment — mirroring the `hasCanvasEnv` /
`HumanSupportTab.hasToggle()` skip-with-reason convention used elsewhere in
this suite. A 404 (endpoint not yet deployed) is NOT guarded against and is
expected to fail the test loudly — this project prefers red-until-fixed live
gates over `test.fixme` for app/backend-level blockers.

**Isolation:** every test gets its own freshly-created mentor
(`MentorTracker`, deleted in `afterAll`); no test here touches tenant-wide
state (the Workspace cap moved to the tenant block below).

- [x] sc-01: Admin sees the "Billing" tab in the Policies category, positioned immediately after "Access" (no Cost or Monetization tabs); it opens on its Costs section (strip: Costs, Limits, and Monetization only where the organization sells), and Limits opens on the "This Agent" sub-tab with "Per User" also present
- [x] sc-02: Admin creates an agent spend limit (limit, interval, alert-only enforcement, thresholds, enabled) via `setAgentSpendLimit` and the values persist after closing and reopening the Billing tab
- [x] sc-03: An invalid/zero spend limit shows the "Enter an amount greater than 0" validation error and disables Save
- [x] sc-04: Admin removes the agent spend limit via the confirm dialog and the "no limit configured" hint reappears
- [x] sc-05: Admin adds a per-user spend limit through the "Add User Limit" modal's EMAIL-based user picker and sees it listed in the per-user table, keyed by username
- [x] sc-06: Admin edits an existing per-user spend limit via the row's three-dots menu (Edit)
- [x] sc-07: Admin flips a per-user spend limit's Status toggle off and back on and it saves immediately (datasets-table pattern)
- [x] sc-08: Admin deletes a per-user spend limit via the row's three-dots menu (Delete) and its row disappears
- [x] sc-09: Non-admin users do not see the Billing tab in the Edit Mentor modal

### Tenant settings (Spend Limits + Agent Limits)

Covers the two NEW tabs added to the tenant settings "Billing" surface — the
SAME `BillingTab` component journey 21-B already exercises for Plan &
Credits (`billingPage.openBillingTab()` / `?profileTab=billing`), now with
an internal "Billing sections" tablist: **Plan & Credits** (default,
journey 21's coverage) / **Spend Limits** / **Agent Limits**:

- **Spend Limits** — the tenant-wide (workspace) LLM spend limit,
  `SpendLimitsSection` inside `BillingTab`. ONE cap for the whole tenant;
  mutating it affects every mentor and every user.
- **Agent Limits** — every agent spend cap configured tenant-wide,
  `AgentLimitsSection` inside `BillingTab`: an autocomplete filter, a direct
  Status toggle per row, and a "manage" action that opens the SAME
  agent-scoped Billing editor the agent block above covers
  (`AgentSpendCapsTab`) in a POPUP stacked on top of the tenant settings
  dialog.

`AgentLimitsSection`'s table reads `useListAgentSpendCapsQuery` — the
DB-backed caps list, which (verified in the SDK source) lists every
configured cap tenant-wide the instant no filter is applied. The
autocomplete FILTER, by contrast, is backed by a search index
(`GET /api/search/orgs/{org}/users/{username}/mentors/`) that lags behind
mentor creation — a known product limitation, not a test bug, reported
upstream separately. So only ONE checkpoint (`tal-01`) needs the filter at
all: every other `tal-*` test creates its cap through the Edit Agent
dialog's Billing tab (the agent block's own proven `setAgentSpendLimit`
flow, which addresses the mentor directly by id) and then drives the tenant
Agent Limits table directly via `agentLimitsRow(mentorUniqueId)` and the
`*FromTenantBilling` composites (`setAgentSpendLimitFromTenantBilling`,
`addUserSpendLimitFromTenantBilling` — neither touches the filter
internally). Those composites and `openAgentLimitsManage` internally
open/close the manage popup and resolve every nested query FROM it — the
nested-dialog stacking (tenant settings dialog → manage popup → user-cap
modal → delete confirm) is handled entirely inside the SDK, never via a bare
page-wide query. Deletes (`sc-04` in the agent block and `tal-05` here) use
a local `deleteAgentCapAndAwaitResponse` helper instead of the SDK's own
delete helpers — the SDK's hardcoded internal wait for the "no cap
configured" hint to reappear intermittently timed out under load even
though the DELETE itself succeeds (204) and the refetch is correct (404)
within ~300ms; the local helper gates on the DELETE response directly.

**RBAC guard:** RBAC is enforced at TAB level by the host (an admin without
the spend-caps grant never sees the Billing tab at all), so there is no
in-scope denied-panel probing here — a backend 403/404 fails the SDK
helpers' own waits loudly (red-until-fixed, no skip for app/backend-level
blockers).

**Isolation:** the whole FILE runs in `default` mode (declaration order, no
skip-on-failure cascade) and every test is self-contained with its own
freshly-created mentor (`MentorTracker`, deleted in `afterAll`) — no test
depends on another's mutation. The workspace Spend Limits cap is
TENANT-WIDE — `twl-02` ALWAYS saves with `enforcement: 'alert_only'` (never
`'block'`) and removes it in a `finally` block unconditionally, so a
leftover cap can only ever surface a near-limit notification, never block a
chat request for another journey sharing this tenant. `tal-01` — the sole
filter-dependent checkpoint — is declared LAST in the block so every other
test's runtime gives the search index maximum time to catch up, though it no
longer relies on that timing: it searches broadly and samples up to 5
already-indexed candidates rather than waiting on its own freshly-created
mentor (see the checkpoint description below for why).

- [x] twl-01: The tenant settings Billing tab exposes a "Billing sections" tablist with Plan & Credits (default), Spend Limits, Agent Limits, and User Limits, and each tab switches to its section (User Limits renders both of its cards)
- [x] twl-02: Admin configures the workspace-wide (tenant) spend limit with alert-only enforcement via `setWorkspaceSpendLimit`, the presence-level usage stats render, the values persist after reopening the tab, and the limit is removed again in the test's own `finally`-block cleanup so no other journey sharing this tenant inherits it
- [x] tal-02: Admin edits the agent spend limit — created via the Edit Agent dialog's Billing tab (no search-index dependency) — through the Agent Limits row's manage popup stacked on the tenant settings dialog (`setAgentSpendLimitFromTenantBilling`), and the row reflects the updated limit
- [x] tal-03: Admin flips the agent's Status toggle directly in the Agent Limits table row (saves immediately) off and back on
- [x] tal-04: Admin adds a per-user spend limit through the Agent Limits manage popup's nested "Per User" sub-tab / user-cap modal (`addUserSpendLimitFromTenantBilling`); reopening the popup confirms the user's row persisted server-side
- [x] tal-05: Admin deletes the agent spend limit through the manage popup's confirm dialog (local `deleteAgentCapAndAwaitResponse` helper, network-response-gated — see the isolation note above); the tenant-wide unfiltered list only holds configured caps, so the row disappears entirely
- [x] tal-01: Admin filters Agent Limits to an ALREADY-INDEXED mentor (broad query "E2E Mentor" against the search-index-backed autocomplete, sampling up to 5 results for the first capless one) — the ONE checkpoint that depends on that index, which lags mentor creation by DAYS on this backend (a known product limitation, not a test bug, reported upstream separately — a freshly-created mentor is never searchable in time, so this borrows a mentor from a past run instead of retrying its own) — sees the "Set Spend Limit" empty state, creates that mentor's spend limit (alert-only) from the popup, the row lists it, and the cap is removed again in an unconditional `finally` block so the borrowed (shared-tenant) mentor is left exactly as found; if every sampled candidate already has a cap, verifies the filter → row-visible path on the first one instead (annotated, never a failure)

### Tenant settings (User Limits)

Covers the 4th tab of that same "Billing sections" tablist — **User
Limits** — two cards in this order:

- **User Limits** — every USER-scoped spend cap in the workspace (one
  user's spend across ALL agents, backend `spend-caps/users/`),
  `UserLimitsSection` inside `BillingTab`: the Agent Limits layout with an
  email-only user autocomplete filter (also the only entry point for a user
  who has none yet — the filtered empty state's "Set Spend Limit" button
  opens the SAME `user-cap-modal` the per-agent flow uses, straight on the
  form with the filtered user pre-picked), a direct Status switch per row,
  and edit/delete icons beside it.
- **Default for New Users** — the spend limit each member gets when they
  JOIN (backend `spend-caps/users/default/`, a config TEMPLATE, not a cap:
  GET never 404s, `enabled: false` is "off", PUT is a full replace, applies
  to future joins only — never to existing members), `NewUserDefaultSection`
  inside `BillingTab`: a `CapabilityGate` switch whose fields are inert
  while off, the same fields as a cap, Save — no usage strip, no Delete.

Every interaction goes through the SDK's `*TenantUserSpendLimit` /
`*NewUserSpendLimitDefault` helpers in `@iblai/iblai-js/playwright`.

**Isolation:** no mentor at all — user-tier caps are keyed by USERNAME, not
by agent, so every checkpoint acts on the acting admin's own account
(`getCurrentAdminIdentity`, the same identity source the agent block's
per-user checkpoints use: always a real member of the tenant, which the
user-tier PUT requires). Both cards hold TENANT-WIDE state — a user cap
applies to that user across every agent, and the new-user default attaches
a cap to EVERY future signup in this tenant — so every mutation is
`enforcement: 'alert_only'` (never `'block'`) and every test removes what it
created in an unconditional `finally` (the local `removeTenantUserCapIfPresent`
→ `deleteTenantUserSpendLimit`, or the default switched back OFF), the same
contract as `twl-02`. The three row checkpoints also start by calling
`removeTenantUserCapIfPresent` so a cap left over by a crashed earlier run can
never hide the "Set Spend Limit" empty state they create from. Like
`twl-02`'s singleton workspace cap, this identity-keyed state is shared
across browser projects running the same admin in parallel — per-browser
admin credentials (`PLAYWRIGHT_USERNAME_<BROWSER>`) keep the rows apart.

No non-admin checkpoint here: neither this block nor journey 21 has an
established non-admin pattern for the tenant Billing surface (journey 21-C's
non-admin test covers the Stripe pricing modal on mentor creation, not the
Billing tab), and `sc-09` already pins the admin-only gate at the Edit Mentor
level.

- [x] tul-01: The tenant Billing "User Limits" tab (4th tab of the "Billing sections" tablist, active once switched to) shows both cards: the user caps table (email-only user autocomplete filter, User | Limit | Spent | Remaining | Status columns) and the "Default for New Users" card with its visible future-joins note ("Only people who join after this is turned on get it. To limit someone already here, set their limit above."), its switch and its Save button
- [x] tul-02: Admin creates a tenant-level (all-agents) user spend limit for the acting admin's own account via the filter → "Set Spend Limit" empty state → user-cap modal opened straight on the form with the filtered user pre-picked (`addTenantUserSpendLimit`, ALWAYS alert-only), the row lists it with the formatted limit ("$7.00 / Month") and its Status on, the row persists after switching tabs away (Plan & Credits) and back, and the cap is removed again in an unconditional `finally` block so the shared tenant is left capless; a cap left over by a crashed earlier run is removed up front so the empty state is always reachable
- [x] tul-03: Admin edits an existing tenant-level user limit (created in the test's own setup) through the row's edit icon → the same user-cap modal in edit mode (`editTenantUserSpendLimit`) and the row reflects the new limit ("$12.00 / Week"); removed again in `finally`
- [x] tul-04: Admin flips a tenant-level user limit's Status switch directly in the User Limits row (saves immediately, "Spend limit saved" toast) off and back on (`setUserLimitsRowEnabled`, idempotent); created in the test's own setup and removed again in `finally`
- [x] tul-05: Admin turns on the "Default for New Users" template with an alert-only amount (`setNewUserSpendLimitDefault` — enabled first, since the `CapabilityGate` keeps the fields inert while off; gated on the "Default for new users saved" toast), the switch, amount and enforcement persist after switching tabs away and back (`expectNewUserSpendLimitDefault` — the amount rehydrates as `String(Number(max_cost_usd))`), and the default is switched back OFF in an unconditional `finally` block because a tenant default left on would attach a cap to every future test signup in this tenant

---

## Journey 70: Embed Tab Preview Must Not Leak Embed Mode Into The App (4 checkpoints) — `journeys/70-embed-preview-must-not-leak-embed-mode.spec.ts`

**Source files:** `lib/embed-context.ts`, `hooks/use-embed-mode.ts`, `providers/index.tsx`, `components/modals/edit-mentor-modal/tabs/embed-tab.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`, `lib/constants.ts`

The inverse of journey 58. Journey 58 guards that the FULL sidebar never leaks
into a genuine embed; this one guards that the EMBED shell never leaks into the
full app. A fix that over-corrects either way breaks the other, so both assert
through the same `SidebarPage` helpers.

The bug: `sessionStorage` is scoped to the tab, not the browsing context, so
the Embed tab's same-origin `?embed=true&internalPreview=true` preview iframe
mirrored `ibl:embed-context` into the HOST tab's store. `useEmbedMode` falls
back to that stored copy when the URL has no embed param, so after visiting the
Embed tab the next re-render — clicking "New Chat" — collapsed the whole admin
app into the 3-icon embed rail on a query-less URL, and stayed that way for the
lifetime of the tab. Real customer embeds are cross-origin and were never
affected; only the internal preview could reach our storage.

- [x] epl-01: Opening Edit Agent → Embed mounts the same-origin `?embed=true&internalPreview=true` preview iframe WITHOUT writing `ibl:embed-context` into the host tab's sessionStorage (guard 1: `persistEmbedContextFromUrl` no-ops for the internal preview) — polled, not read once, since the old write happened in an effect several seconds after the tab rendered
- [x] epl-02: After visiting the Embed tab and closing the dialog, clicking "New Chat" keeps the FULL admin sidebar (Agents, Workflows, Projects, Analytics, and Support at whichever visibility the tenant's own `show_help` metadata dictates, observed live and NOT hardcoded — #uat-9) instead of collapsing to the embed rail, and does not append `embed=true` to the app URL (a poisoned tab also fed `embedContextQuery()`, writing the corruption into its own navigations)
- [x] epl-03: The full app survives a reload after the Embed tab was visited — the old bug was sticky for the lifetime of the tab because sessionStorage outlived the navigation
- [x] epl-04: A top-level (non-iframed) tab ignores an `ibl:embed-context` entry it did not get from its own URL, across both a re-render (New Chat) and a reload (guard 2: `readStoredEmbedContext` requires `isInIframe`) — planted directly, so the read-side guard is covered even if some future same-origin iframe starts writing the key again

---

## Journey 71: VM Sandbox File Artifact — Canvas Preview (2 checkpoints) — `journeys/71-vm-sandbox-txt-file-canvas.spec.ts`

**Source files:** `lib/canvas-markdown-engine.ts` (the canvas itself — `CanvasView`, `CanvasComponent`, the rich-text editor, controls, export handlers, the binary viewer and `binary-artifact-utils` — lives in the SDK at `packages/web-containers/src/components/canvas/` and is imported from `@iblai/iblai-js/web-containers`; this app hands it the chat's markdown engine), `components/chat/chat-messages/canvas-message-preview.tsx`, `components/chat/chat-messages/message-preview.tsx`, `components/chat/sdk-chat.tsx`, `components/modals/edit-mentor-modal/tabs/sandbox-tab.tsx`

LIVE-LLM coverage of the VM-sandbox file-sharing pipeline that Journey 10 (Canvas) and Journey 44 (CLAW Advanced Sandbox) can only reach at the unit-test / settings-toggle level. On a dedicated per-test mentor (selecting a sandbox kind is a destructive settings mutation — never run against the shared admin mentor, per the project's shared-mentor-isolation convention), this journey selects the "Ephemeral Virtual Machine" sandbox kind via `SandboxTab.selectKind('virtual-machine')` (mutually exclusive with the other two kinds, and at least one kind is always active — see Journey 44), asks the agent over a real chat turn to create and share **hello.txt** with a known marker line, and verifies the agent replies with the file: the chat chip appears and the canvas shows the file's content. A .txt file was chosen deliberately over a binary format (pdf/xlsx) — the VM produces it reliably with plain shell tooling, so the journey verifies the sandbox→share_files→artifact pipeline without gambling on the LLM assembling valid binary bytes; since .txt is a TEXT artifact, the expected surface is the text canvas and the binary canvas is asserted absent (text/binary routing). The whole file runs in `test.describe.configure({ mode: 'serial' })` and uses `MentorTracker` + `afterAll` to delete its mentor, mirroring Journey 44's pattern. `test.slow()` accounts for VM boot + real generation time; the chip wait carries a multi-minute budget while unrelated assertions keep normal timeouts.

Real pdf, Word, Excel and html files from the virtual machine are Journey 111. The other binary-artifact surfaces (binary chip gating, image/video/audio preview, fallback and preview-error panels, the rest of the binary stream orchestration) remain unit-covered only — see Journey 10's `cvs-12`/`cvs-13`/`cvs-14`/`cvs-15` for the exact gap wording.

- [x] vmc-01: Admin selects the Ephemeral Virtual Machine sandbox kind on a dedicated mentor, enables the composer's Canvas tool (the artifact pipeline is inert without it), and asks the agent (live LLM) to create and share hello.txt with a known marker line (.txt chosen over pdf/xlsx so the VM produces it reliably with shell tooling); the agent replies with the file as an artifact and the chat chip (`canvas-message-preview`) appears with Open Canvas
- [x] vmc-02: The canvas shows the shared file's content — the .txt artifact takes the TEXT canvas path (tolerant of auto-open at stream start vs. clicking `canvas-open-button`): the editable editor renders containing the marker line, and the binary canvas (`binary-canvas`) is asserted absent (text/binary routing picks the text path for text files)

## Journey 72: Sidebar Support Link & Help Center Resolution (#uat-9) (7 checkpoints; 4 deprecated) — `journeys/72-sidebar-support-link-and-help-center.spec.ts`

**Source files:** `hooks/use-help-center.ts`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`, `lib/config.ts`

UAT bug: the sidebar footer's "Support" link and the nav-bar "More options →
Help" menu item were hardcoded to `https://ibl.ai/docs` regardless of tenant
configuration. `hooks/use-help-center.ts` now resolves both destinations from
tenant metadata (`documentation_url`, `support_url`, `help_center_url`,
`show_help`), each passed through `addProtocolToUrl` so a scheme-less tenant
value is prefixed with `https://`. The label stayed "Support" — only the
href and show/hide behavior changed.

Root cause of the original bug: the e2e helper guarding this surface
(`SidebarPage.isSupportLinkVisible`) only ever asserted VISIBILITY, never the
link's DESTINATION, so a hardcoded wrong-domain href passed CI unnoticed for
months. `SidebarPage.getSupportLinkHref()` (added alongside this journey)
closes that gap.

**READ-ONLY by design (redesigned in #uat-9):** this journey used to mutate
the SAME org-scoped tenant metadata on the shared live `conradtesttenant`
backend, guarded by `describe.serial` + a captured "original" snapshot
restored in `afterAll`. That was not actually safe: `describe.serial` only
serialises tests inside this one file (other journeys in other parallel
workers, and other PRs' CI jobs, hit the same live tenant concurrently), and
`afterAll` never runs on a killed process. A crashed run left
`show_help: false` PERMANENTLY on the live tenant, and the next run's
`beforeAll` captured that `false` as "original" and restored it forever —
silently breaking an unrelated team's PR (os-222). No in-suite cleanup can
fix a cross-job race; only not writing does. Every checkpoint now READS the
SAME tenant metadata the app itself uses — the persisted tenants list
(`/api/core/users/platforms/` embeds each tenant's metadata), joined to the
active `current_tenant` by key — via `navigateAndObserveTenantMetadata`
(`e2e/utils/tenant-metadata-observed.ts`), computes the SAME expected value
the app/SDK would compute from that exact reading, and asserts the live UI
matches it — there is no shared mutable
state left to race, and no DM API call of the journey's own. The
tenant-override PRECEDENCE logic previously proven by mutating the live
tenant (`documentation_url` with/without a scheme, `show_help` gating in
both layouts, `help_center_url` fallback) needed no live tenant at all — it
is pure prop-in/render-out logic already covered with zero gap by
`hooks/__tests__/use-help-center.test.ts` and
`app-sidebar/__tests__/index.test.tsx` (the "AppSidebar — Support footer
link" describe block and its rail-mode counterpart); those four checkpoints
are marked `deprecated` below (checkpoint count preserved, not deleted —
same pattern as journeys 15/16).

**Zero-configuration (fixed in #uat-9):** this journey used to call the DM
API directly (`getTenantMetadata`, `e2e/utils/tenant-metadata.ts`) gated on
the `DM_URL` env var, which is exported only in CI and never in
`e2e/.env.local` — so every checkpoint silently SKIPPED on any local or
non-CI environment, a green run that tested nothing. It now observes traffic
the app makes unconditionally on any environment, so it needs no `DM_URL`,
no DM API credentials, and no per-environment setup — and it never skips: if
the org-metadata response cannot be observed, the checkpoint FAILS loudly
instead.

- [x] shc-01: READ-ONLY — sidebar footer Support link's href in the EXPANDED layout matches `documentation_url || default` computed from a live GET of tenant metadata, or the link is absent when `show_help` is false
- [x] shc-02: Same live-resolution check for the RAIL-COLLAPSED sidebar layout (`SidebarCollapsedLabelFlyout`, `aria-label="Support"`)
- [x] ~~shc-03: A tenant `documentation_url` override WITH a scheme is used verbatim as the sidebar Support link's href~~ _(deprecated in #uat-9 — covered by hooks/**tests**/use-help-center.test.ts + app-sidebar/**tests**/index.test.tsx)_
- [x] ~~shc-04: A tenant `documentation_url` override WITHOUT a scheme is prefixed with `https://` by `addProtocolToUrl`~~ _(deprecated in #uat-9 — same unit coverage as shc-03)_
- [x] ~~shc-05: Tenant `show_help: false` hides the sidebar Support link in BOTH expanded and rail-collapsed layouts; removing the override brings it back~~ _(deprecated in #uat-9 — covered by app-sidebar/**tests**/index.test.tsx in both layouts)_
- [x] shc-06: READ-ONLY — the nav-bar "More options → Help" dropdown item resolves `support_url || help_center_url || default` computed from a live GET of tenant metadata, or is absent when `show_help` is false
- [x] ~~shc-07: The nav-bar "More options → Help" dropdown item falls back to tenant `help_center_url` when `support_url` is absent~~ _(deprecated in #uat-9 — same precedence chain proven by hooks/**tests**/use-help-center.test.ts; shc-06 still verifies the support_url-present path live)_

## Journey 73: Agent Working Indicator (11 checkpoints) — `journeys/73-agent-working-indicator.spec.ts`

**Source files:** `components/chat/working-indicator.tsx`, `components/chat/ai-message-frame.tsx`, `components/chat/ai-message-bubble.tsx`, `components/chat/chat-messages/index.tsx`, `components/chat/sdk-chat.tsx`, `components/chat/reasoning-section.tsx`, `lib/constants.ts`, `app/globals.css`, `components/markdown.tsx`, `components/chat/chat-messages/message-preview.tsx`

Issue #2217 — a persistent "agent is working" indicator in chat, replacing a
placeholder that used to vanish for good the instant any token rendered.
During a long agentic turn (tool calls, reasoning, workflow steps) that
disappearance made it impossible to tell whether the agent was working or the
app had hung. Driven by the SDK's `ChatPhase` discriminated union
(`@iblai/iblai-js/web-utils`, surfaced via `useAdvancedChat`'s `chatPhase`):
`idle | thinking | tool | writing | workflow | file | media`.

`WorkingIndicator` renders a shimmering `role="status"` line
(`data-testid="chat-working-indicator"`) mounted either standalone
(`AIWorkingMessage`, `data-testid="chat-working-message"`, before the
streaming bubble has anything to show) or embedded at the foot of the real
streaming bubble (`AIMessageBubble`) once it does — the two are mutually
exclusive by construction, so exactly one agent message frame is ever on
screen per turn (checkpoint 9). Reuses Journey 68's
(`68-agent-todo-list.spec.ts`) `page.routeWebSocket()` technique
(`ChatPage.mockChatWebSocket()`) to script deterministic phase transitions —
chat is a raw WebSocket, not REST, so frames cannot be `page.route`-mocked —
extended with two frame shapes journey 68 never needed:

- A bare `{error, status_code}` frame with **no** `eos` (checkpoint 7, the
  highest-value case): real error frames are never followed by `eos`, the
  socket just closes right after — this was the original hang bug.
- An `eos` frame carrying a `session_id` that does not match the session
  currently in view (checkpoint 8): the SDK ignores it outright, so a
  background turn finishing must not clear the indicator for the visible
  session.

The "verbose reasoning" (`show_reasoning`) mentor setting is toggled via
`ChatPage.mockShowReasoning()` (a REST route patch), not by mutating the
shared default mentor's real settings — unlike Journey 52, this spec creates
no mentor and therefore needs no `MentorTracker`/cleanup.

Checkpoints 10-11 cover [iblai-platform#2400](https://github.com/iblai/iblai-platform/issues/2400)
("OS / SDK | Missing Spaces in LLM Texts"): when a tool call interrupts a
reply, the backend streams the step text as separate `data` frames around the
`tool_call`/`tool_call.end` pair with no whitespace at the boundary. Before
the fix, `@iblai/web-utils`'s `use-chat-v2.ts` appended the chunks raw, so
the bubble rendered the steps glued together (e.g.
`"...jaden@ibleducation.com.The compose window..."`) and the GFM email
autolinker (`components/markdown.tsx`, Streamdown/remark-gfm) swallowed the
glued `.The` into the mailto link. The fix inserts a `"\n\n"` separator
before the next non-empty answer chunk whenever a `tool_call` frame was seen
since the last chunk and neither side already has whitespace, reusing this
journey's `mockChatWebSocket()` infrastructure to script the exact frame
sequence from the reporter's real trace.

- [x] awi-01: The working indicator appears on send and survives the first answer token — proven by catching a >15s stall mid-stream and watching the reassurance line reappear (an unmounted component could not do that)
- [x] awi-02: With verbose reasoning off, no disclosure rows render at all — the shimmer alone carries the whole turn through thinking, a tool call, and into writing
- [x] awi-03: With verbose reasoning on, the reasoning and tool-call rows take over liveness via their own bouncing dots (`isActive`) and the shimmer stands down for exactly the phase a visible row already states — exactly one element conveys progress at any instant
- [x] awi-04: The shimmer hides while answer text is visibly streaming and returns with "Still working — longer tasks can take a few minutes." once the stream stalls past `STALLED_STREAM_DELAY_MS`; a fresh token stands it down again immediately
- [x] awi-05: Only one Stop control is ever on screen — the composer's; the working indicator itself renders no button
- [x] awi-06: `prefers-reduced-motion: reduce` swaps the shimmer for flat muted text (no `.ibl-text-shimmer` class) and freezes the disclosure rows' bouncing dots (`animationName: none`) rather than merely hiding them
- [x] awi-07: An error frame with no `eos` clears the working indicator — the original hang bug
- [x] awi-08: An `eos` frame for a different `session_id` than the session in view is ignored and does not clear the indicator (background-session scoping)
- [x] awi-09: Exactly one avatar/name/timestamp agent message frame is ever on screen per turn, including across a `write_todos` turn where `AgentTodoList` also renders
- [x] awi-10: Issue #2400 — a reply interrupted by tool calls renders each step as its own paragraph (no glued `com.The`/`yet.The`) and the email autolinker stops at the domain instead of swallowing the following sentence into the mailto link; the tool-call chip still counts unique tool names
- [x] awi-11: Issue #2400 control — the same text chunks joined with no `tool_call` frame between them concatenate byte-for-byte (no inserted paragraph break), proving the fix is scoped to tool-call boundaries only

---

## Journey 74: Dataset Cloud Pickers (3 checkpoints) — `journeys/74-dataset-cloud-pickers.spec.ts`

**Source files:** `app/platform/[tenantKey]/workflows/[mentorId]/[id]/page.tsx`, `components/modals/edit-mentor-modal/tabs/datasets-tab/agent-datasets-tab.tsx` — the cloud-picker hooks and Add Resources modal now live in the `@iblai/iblai-js` SDK (`@iblai/web-containers`, linked locally via yalc), not in OS source; the workflow builder's File Search picker (SDK `WorkflowEditor`) reaches the same modal with the upload config the workflow page passes, though no journey reaches it while File Search is a planned step the builder hides.

Verifies the Google Drive, Microsoft OneDrive, and Dropbox buttons in the Add Resources modal. Each test creates a fresh mentor (matching journey 36 / 75 pattern), opens the Datasets tab → Add Resources modal, and asserts the behaviour the **tenant's own configuration** selects.

A cloud picker only works when the tenant has OAuth credentials for that provider, looked up on modal mount via `GET .../orgs/<org>/integration-credential/?name=<provider>`. `e2e/utils/integration-credentials.ts` observes that live response and each checkpoint asserts the matching branch:

- **credential present** — clicking opens the provider popup, asserted to reach `accounts.google.com`, `login.microsoftonline.com`, or `www.dropbox.com/chooser`
- **credential absent** — the button is `disabled` and labelled "Not configured for this tenant"

Both are real assertions about shipped behaviour, so the journey never silently skips and is meaningful on either kind of tenant. The disabled state shipped with this journey: the buttons previously rendered enabled and did nothing at all when clicked (the SDK was handed an empty client id), which read as a broken button — that is why all three checkpoints failed on `spa-tests-chrome-two`, the CI tenant, which has none of the three configured. Covers [iblai-platform#1677](https://github.com/iblai/iblai-platform/issues/1677).

- [x] DSCP-74.1: Admin clicks Google Drive — popup at `accounts.google.com` when a `drive` credential exists, otherwise the button is disabled and labelled
- [x] DSCP-74.2: Admin clicks Microsoft OneDrive — popup at `login.microsoftonline.com` when an `onedrive` credential exists, otherwise the button is disabled and labelled
- [x] DSCP-74.3: Admin clicks Dropbox — popup at `www.dropbox.com/chooser` when a `dropbox` credential exists, otherwise the button is disabled and labelled

---

## Journey 75: Dataset Upload Types (16 checkpoints) — `journeys/75-dataset-upload-types.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/datasets-tab/agent-datasets-tab.tsx`, `e2e/utils/dataset-resource-gating.ts`

Uploads a real fixture file (or submits a real link/crawl) for every resource type in the Add Resources modal. **Each test first creates a fresh mentor via `createMentorPage.openAndCreate()`** (matching the journey 36 / Copy Mentor pattern) so the action is made against a clean dataset list — pre-existing rows from other tests can't mask a missing row. A failed action results in no row and an immediate hard-fail assertion. Covers the file-upload surface of [iblai-platform#1677](https://github.com/iblai/iblai-platform/issues/1677).

- [x] DU-75.1: Admin uploads a PowerPoint (`.pptx`) file — `Title Lorem Ipsum.pptx` row appears in dataset list
- [x] DU-75.2: Admin uploads a DOCX file — `audrey.docx` row appears in dataset list
- [x] DU-75.3: Admin uploads a CSV file — `test-data.csv` row appears in dataset list
- [x] DU-75.4: Admin uploads a TXT file — `outerHTML.txt` row appears in dataset list
- [x] DU-75.5: Admin uploads an Audio file (`.mp3`) — `Fally_Ipupa` row appears in dataset list
- [x] DU-75.6: Admin uploads a Video file (`.mp4`) — `IMG_4019` row appears in dataset list
- [x] DU-75.7: Admin uploads an Image file (`.png`) — `acessibility png` row appears in dataset list
- [x] DU-75.8: Admin uploads an Excel (`.xlsx`) file — `test-data.xlsx` row appears in dataset list
- [x] DU-75.9: Admin uploads a PDF file — the pdf fixture's row appears in dataset list
- [x] DU-75.10: Admin submits a URL resource (`https://example.com`) — the row appears in dataset list
- [x] DU-75.11: Admin submits a YouTube resource — the row appears in dataset list
- [x] DU-75.12: Admin submits a GitHub repo resource (URL + first branch) — the row appears in dataset list
- [x] DU-75.13: Admin submits a Web Crawler resource with a User-Agent filled in — the create request carries `crawler_extra_headers` with the value
- [x] DU-75.14: Admin submits a Web Crawler resource with no User-Agent — the create request omits `crawler_extra_headers`
- [x] DU-75.15: ZIP resource button's enabled/disabled state matches `NEXT_PUBLIC_DISABLED_DATASETS` as resolved from the running build's env files (default: disabled); the full upload flow runs only when enabled
- [x] DU-75.16: Course resource button's enabled/disabled state matches `NEXT_PUBLIC_DISABLED_DATASETS` as resolved from the running build's env files (default: disabled); the full upload flow runs only when enabled — Course is a generic file-upload dialog (`LocalFileUploadModal`, `type: 'local'`), not a course browser, per the SDK's resource-types definition

**Resource-type gating (ZIP/Course):** the expected enabled/disabled state is determined independently of the button under test, via `e2e/utils/dataset-resource-gating.ts`'s `expectedResourceEnabled()` — it reads `window.__ENV__.NEXT_PUBLIC_DISABLED_DATASETS` (runtime `env.js` templating) first, then falls back to Next.js's own build-time env-file precedence for `NODE_ENV=production` (`.env.production.local` > `.env.local` > `.env.production` > `.env`, all at the repo root — never `e2e/.env.local`, which is Playwright's own config), then to `lib/config.ts`'s hardcoded `'zip|courses'` default. It throws rather than guessing if it can't determine a value at all. Every gated test asserts `toBeEnabled()`/`toBeDisabled()` against that expectation and only runs the full flow on the enabled branch — never a soft `isVisible().catch()` skip.

---

## Journey 76: Tenant-wide Analytics (11 checkpoints) — `journeys/76-tenant-analytics.spec.ts`

**Source files:** `app/platform/[tenantKey]/analytics/page.tsx`, `app/platform/[tenantKey]/analytics/users/page.tsx`, `app/platform/[tenantKey]/analytics/topics/page.tsx`, `app/platform/[tenantKey]/analytics/transcripts/page.tsx`, `app/platform/[tenantKey]/analytics/memory/page.tsx`, `app/platform/[tenantKey]/analytics/financial/page.tsx`, `app/platform/[tenantKey]/analytics/audit/page.tsx`, `app/platform/[tenantKey]/analytics/reports/page.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`

The Journey 18 section mounted directly under the tenant — no agent in the URL,
so the containers report on the whole tenant (they drop the `mentor_unique_id`
filter when the mentor id is empty). The sidebar already links here whenever no
agent is selected; the tests deep-link, since the fixtures start on an agent
route.

- [x] tanl-01: Tenant-wide overview (`/platform/{tenantKey}/analytics`) renders the tab strip inside the platform shell — the sidebar proves the layout supplies the shell itself
- [x] tanl-02: Clicking a tab from the tenant-wide overview routes to `/platform/{tenantKey}/analytics/{tab}` and never reintroduces an agent id
- [x] tanl-03: Tenant-wide Users, Topics, Transcripts and Costs tabs are reachable by direct URL
- [x] tanl-04: Tenant-wide Memory page loads with no agent scope (the tab opens on global / all-agent memories)
- [x] tanl-05: Tenant-wide Data Reports page loads and shows the Data Reports tab
- [x] tanl-06: Tenant-wide Audit page loads — with no agent to check `view_audit_logs` against, the API is the authority and the container renders its own no-permission card on a 403
- [x] tanl-07: Sidebar Analytics entry opens the tenant-wide section whether or not an agent is in the URL — the per-agent section is reached from the navbar agent dropdown instead
- [x] tanl-08: Navbar on the tenant-wide section drops the chat-only chrome (LLM Model Selector, agent dropdown, privacy chip) and shows the "Analytics" section title instead; the per-agent analytics page keeps full parity (Journey 65)
- [x] tanl-usage-502 / tanl-usage-429 / tanl-usage-503: With `**/analytics/llm-usage/**` fulfilled with 502, 429 or 503, Costs > Usage & latency shows the amber "Token and latency data is temporarily unavailable." notice and "Data temporarily unavailable" in the charts, with no page error (iblai-platform#3106: these statuses log as warnings and 503/504 count as unavailable)

---

## Journey 76: Show Additional Agents Toggle (7 checkpoints) — `journeys/76-show-additional-agents-toggle.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/settings-tab.tsx`, `components/chat/sdk-chat.tsx`, `hooks/use-mentors/use-mentor-settings.ts`

Covers issue #2544: a new `show_explore_mentors` mentor setting, exposed as a "Show Additional Agents" switch (`data-testid="settings-show-explore-mentors-switch"`) in the Edit Agent modal's Settings tab → Capabilities sub-tab → Advanced section. It gates the OS-specific "Explore Agents" section that renders on an agent's own (non-project) welcome screen. Note: the issue asks for the backend default to be `false` for new agents; as of this writing the backend actually defaults it to `true` in this environment, so every checkpoint below explicitly drives the toggle to a known state first rather than asserting a specific out-of-the-box default. sem-05 is a regression guard for a real bug found in manual QA: `use-mentor-settings.ts` used to read `effectiveSettings?.show_explore_mentors ?? effectivePublicSettings?.show_explore_mentors ?? false`, but field-level RBAC returns an unreadable field as `""` (not `null`/`undefined`) for a logged-in non-owner's `/settings/` GET — `"" ?? x` short-circuits to `""`, so non-owner viewers never saw the section even when the owner had it ON; the fix (`asBoolean`) only treats a real boolean as present. The project landing page's own "mentors in this project" list is a separate, SDK-owned feature that hard-codes its own `showExploreMentors` prop and never reads this setting — confirmed by reading `components/welcome-chat-new.tsx`'s `projectId` branch directly, so it is documented here rather than covered by a browser test. Journey 15's sw-06 checkpoint (home-page Explore section) was also fixed alongside this journey: it used to silently no-op ("not in explore-mentors state") whenever the ambient default mentor happened to have the section off; it now seeds its own throw-away mentor with the toggle explicitly ON so the checkpoint is deterministic.

- [x] sem-01: Admin sees the "Show Additional Agents" switch under Settings > Capabilities > Advanced, with the right label, data-testid, and tooltip info button
- [x] sem-02: Toggling the switch ON and saving PUTs `show_explore_mentors=true`; the value persists across closing and reopening the Edit Agent dialog
- [x] sem-03: Toggling the switch OFF and saving PUTs `show_explore_mentors=false`; the value persists across closing and reopening the Edit Agent dialog
- [x] sem-04: With the setting ON, the admin's own welcome screen shows the "Explore Agents" section
- [x] sem-05: With the setting ON, a non-admin non-owner viewer of the same agent also sees the "Explore Agents" section (RBAC-redaction regression guard)
- [x] sem-06: With the setting OFF, the welcome screen hides the "Explore Agents" section
- [x] sem-07: With the setting ON, the "Explore Agents" section sits below the first screen in two columns, and the "Explore Agents" hint scrolls it into view
- [x] sem-08: The "Explore Agents" button scrolls to the section and back to the top, and its chevron flips up/down on clicks and on manual scrolling
- [x] sem-09: At phone width the "Explore Agents" button is not shown

---

## Journey 77: SDK Chat Migration — Stage 1 (9 checkpoints) — `journeys/77-sdk-chat-migration-stage-1.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`, `app/platform/[tenantKey]/[mentorId]/mentor-page-content.tsx`

Covers issue #2586 Stage 1: the chat surface now renders the SDK `Chat` component (`@iblai/iblai-js/web-containers/next`) via `components/chat/sdk-chat.tsx`, instead of OS's own `components/chat/index.tsx` (since removed) + `components/chat-input-form/*`. Live model replies are unavailable in this environment (the shared ibl.ai free-tier model new e2e agents use returns `TooManyRequestsResponseError: Rate limit exceeded`), so every test scripts the chat WebSocket via `ChatPage.mockChatWebSocket()` / the new `mockStopGenerationWebSocket()` rather than depending on a real reply — the same technique journeys 68/70/73 established. Frame shapes and endpoints were confirmed by reading `@iblai/web-utils`'s `use-chat-v2.ts` and `use-mentor-tools.ts` directly (source, not the bundled `dist/`): the outgoing WS frame is `{flow, session_id, token, prompt, file_references?, ...}` — session tools are NOT resent per message (session-scoped, read server-side from the `PUT .../sessions/{id}/` `{tools}` body instead); Stop opens a SEPARATE `wss://.../ws/langflow-stop-generation/` socket and only re-enables the composer once THAT socket replies; a mid-stream WS close (no eos/error frame) is handled the same way a real backend error surfaces, and does not require any `test.fixme`/skip to reproduce.

Excludes issue #2536's session-recovery checkpoints — that fix has not yet been ported into the SDK Chat. Needed once it lands: (1) a dropped/expired session on reload falls back to a fresh session rather than showing a permanently broken composer; (2) an explicit "session expired" affordance (if any) is shown and actionable; (3) resuming after recovery does not resend or duplicate the last user message; (4) recovery does not clobber an unrelated, still-valid session for a different mentor tab.

- [x] scm-01: The composer's Attach-file dropdown exposes the Upload File and Camera options
- [x] scm-02: Enabling/disabling the Web Search session tool flips the chip's `aria-pressed` state and PUTs the tools array to the session-update REST endpoint
- [x] scm-02b: A single click of the redesigned Tools-submenu checkbox item fires exactly ONE session-tools PUT with the correct tools array (issue #2586 follow-up guard against the classic chip's nested-button double-PUT hazard — confirmed not to reproduce in the redesigned `menuitemcheckbox`/`switch` row)
- [x] scm-03: Attaching a file and sending carries the prompt, session id, and a `file_references` entry (file_id/file_key/file_name/content_type/file_size) in the outgoing WebSocket frame
- [x] scm-04: An attached file's chip visibly transitions from uploading (spinner) to done (no retry affordance, Remove enabled)
- [x] scm-05: A failed upload (mocked 500 on the presigned-URL request) drives the file chip to its error/retry affordance
- [x] scm-06: Clicking Stop mid-stream opens the dedicated stop-generation socket with the matching `generation_id`; once it replies, streaming ends and the composer re-enables, and a frame arriving on the paused main socket right after Stop never renders
- [x] scm-07: The server closing the WebSocket mid-stream leaves the streaming state and re-enables the composer, and the user can send again on a freshly (re)opened socket
- [x] scm-08 (regression, issue #2586 fix): toggling a tool immediately after "New Chat", before that chat's create-session POST resolves, queues the toggle (chip renders optimistically, zero PUTs) and PUTs it exactly once to the NEW session id once the session exists — never to the previous session, never lost

---

## Journey 78: Embed Second-Origin Harness (2 checkpoints) — `journeys/78-embed-second-origin-harness.spec.ts`

**Source files:** `hooks/use-embed-mode.ts`, `components/chat/sdk-chat.tsx`

Covers issue #2586's test infrastructure: `e2e/utils/embed-harness-server.mjs`, a static page served on `127.0.0.1:4599` (a genuinely different origin than the mentor app) that iframes any URL passed via `?src=`, wired as a Playwright `webServer` entry. Built to un-skip journey 13's `EMBED_URL`-gated tests without depending on an external, personally-owned demo site — `EMBED_URL` is now optional and empty by default; when unset, embed specs fall back to this harness. Kept deliberately generic so issue #2590's origin-allowlist security work can reuse it unchanged.

- [x] ehh-01: The harness serves a visible placeholder page when no `?src=` is given
- [x] ehh-02: The harness, loaded from a genuinely different origin than the mentor app, renders the embedded mentor chat inside its iframe

---

## Journey 79: Composer Redesign (17 checkpoints, 1 pending, 1 not-reproducible) — `journeys/79-composer-redesign.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

Covers issue #2586's composer rebuild: the classic UploadMenu + always-visible InsideButtons/OutsideButtons rows are replaced by a single "+" menu (Upload File, Camera, Tools ›, Skills ›, Prompts, Memory), a desktop Radix dropdown or a phone bottom sheet depending on viewport. Active tools/skills render as removable chips in the composer toolbar, with 4+ active collapsing the overflow into a "+N" button that opens an active list ("Clear all" included). Complements journey 77 (attach menu / session-tools REST contract / WS file references) and journey 67 (the `/` skill picker, updated in place for the new menu location).

- [x] cr-01: The empty-state chat screen renders name, welcome text, disclaimer and the composer directly below it, in that DOM order
- [x] cr-02: On a phone-width viewport the empty-state composer is pinned to the bottom of the screen instead of centred with the name/welcome block
- [x] cr-03: The composer's single "+" menu opens and exposes Upload File, Camera and (when the mentor has tools enabled) a Tools submenu trigger
- [x] cr-04: Escape closes the "+" menu and returns focus to its trigger
- [x] cr-05: Toggling tools from the "+" menu's Tools submenu renders each as a chip, and one click on a chip turns that tool off
- [x] cr-06: The composer's file card renders every upload state — uploading, done, failed (with Retry) and too-large — via mocked upload responses
- [x] cr-07: Screen share, dictate, voice call and Send remain independent composer controls, never nested inside the "+" menu
- [x] cr-08: Guided prompts on the main chat stay visible while the user types, including a "/" skill command
- [x] cr-09: On a phone-width viewport the floating accessibility button does not overlap the composer's Send button or the suggested-prompt rows
- [x] cr-11: The Canvas pill matches the active tool chips: when on it is the same pale-blue pill (#F5F8FF fill, #D0E0FF border, 32px) with a "Turn off Canvas" × that turns Canvas off; when off it is a plain one-click toggle with no ×
- [x] cr-12 (regression, issue #2586): Clicking Canvas on a brand-new chat before its create-session POST resolves shows the pill on with its × at once (zero PUTs), then PUTs `enable_artifacts: true` exactly once to the NEW session id — never to `sessions//` or the previous session — and the choice survives the new session's default
- [x] cr-13 (issue #2586): On a phone-width viewport the main chat's guided prompts are at most four full-width rows stacked above the composer, matching its edges with no sideways scrolling, and stay visible while typing; desktop keeps the wrapped chips
- [x] cr-14 (mobile, issue #2586): The composer's "+" menu opens as a bottom sheet with Upload/Camera tiles and Tools/Skills/Prompts/Memory rows; drilling into Tools toggles an available tool to an active chip, and the sheet closes via Escape and via a backdrop click
- [x] cr-15 (issue #2586): The Memory row in the "+" menu never shows a trailing chevron (unlike Tools and Skills, both of which open a sub-page/submenu) on desktop or mobile, and clicking it opens the Memory panel ("Your Memory")
- [x] cr-16 (issue #2586): The composer in CONVERSATION state (after a mocked reply) still shows an active tool chip, the Canvas "Turn off Canvas" × pill, and the "/" skill picker positioned above the composer; a 320-390px viewport in that state has no horizontal overflow with Send visible
- [ ] cr-17: Below 520px the composer's tool pills keep one line: Canvas off shows only its icon (its name kept as the accessible name), Canvas on alone shows its name and its "Turn off Canvas" ×; from 520px up the name shows on or off _(pending: `test.fixme`, never run — needs an authenticated session (PLAYWRIGHT_USERNAME / PLAYWRIGHT_PASSWORD), which no env it has run in had; the pinned SDK (web-containers 1.48.0) has the tool row it tests, and the SDK measures the row rather than the window, so its 390px step still needs checking on the first run; the two-pills-on case needs the desktop app's Code or Cowork pill. Covered meanwhile by the SDK's `composer-tool-row` and `chat-input-form` "tool pills on phone widths" Vitest cases and the OS `coding-mode-button` "in the SDK composer's tool row" cases)_
- [ ] _(not-reproducible)_ cr-18: With four or more active tools the composer keeps two chips and collapses the rest into a "+N" button that opens the active list ("Clear all" included) — unit-covered in the SDK's `composer-tool-chips.test.tsx`; not e2e-reproducible since #2838: the overflow needs four active tools and the agent's capability switches turn on at most three composer tools (Web Search, Code, Image); the Google tools open a sign-in popup instead

---

## Journey 80: Embed Header + LTI Redesign (14 checkpoints) — `journeys/80-embed-and-lti-redesign.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`, `hooks/use-embed-mode.ts`, `hooks/use-is-lti-launch.ts`, `lib/embed-context.ts`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/embed-nav-bar.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/accessibility-fab/index.tsx`, `hooks/use-show-user-profile.ts`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`

Covers issue #2586's embed surface redesign: a new OS header (`EmbedNavBar` — avatar/name, a dedicated "New chat" icon button, a menu/help trigger and Close) and up to four suggested prompts stacked as full-width rows that, unlike the main chat's guided prompts (journey 79's cr-08), stay visible while the user types. An LTI launch (`?embed=true&lti=true`) additionally drops the Close button and makes Escape a no-op, and that `lti` flag persists across in-app navigation via the embed-context localStorage cache. Uses the same genuinely-cross-origin embed harness as journey 78 rather than a same-origin `?embed=true` navigation, since that is the shape a real customer site presents. The emb-prof checkpoints cover the opt-in profile avatar menu a host gets with `show-user-profile=true` (the Chrome extension sets it): no Log Out or mode switch, and a tenant switch handed to the host page.

- [x] emb-hdr-01: The embed header shows the agent's avatar and name as plain text (not a button), a dedicated New chat button, the ? menu trigger and Close, on a genuinely cross-origin embed harness
- [x] emb-hdr-02: The embed composer's "+" menu never offers Prompts or Memory, even for an authenticated (admin) embed session where they would otherwise render
- [x] emb-hdr-03: The embed's stacked suggested-prompt rows stay visible while typing, like the main chat's guided prompts (cr-08)
- [x] emb-lti-01: An LTI launch (`?lti=true`) hides the embed's Close button and Escape becomes a no-op
- [x] emb-lti-02: The LTI embed composer is capped at 680px wide even as its iframe widens
- [x] emb-lti-03 (regression, issue #2586): In a 320px LTI frame the composer stays inside the frame: the Canvas pill (on, with its ×) gives way, the toolbar never overflows, and every action button including Send is fully visible
- [x] emb-hdr-04 (regression, issue #2586): The embed's suggested prompts are at most four full-width rows stacked above the composer, each matching the composer's left/right edges, with no horizontal overflow at 320px and still shown while typing
- [x] emb-lti-04 (regression, issue #2586): In a 300px LTI frame the composer placeholder stays on one line and ellipsizes instead of wrapping into a clipped second line; typed text still wraps
- [x] emb-prof-01: The embed header shows the user's profile avatar ("More options") only when the host sets `show-user-profile=true`; without it there is no avatar
- [x] emb-prof-02: The embed profile menu offers Profile, the current organization as a label, Organizations and Help, and leaves out the in-place picker, Log Out and the Admin/User mode switch (the host owns auth)
- [x] emb-prof-03: Profile in the embed profile menu opens the User Profile dialog inside the frame on the Basic tab, and Cancel closes it without saving
- [x] emb-prof-04: The embed hands the organization chooser to the host — `{ tenantSwitch: true, chooserUrl }`, with no tenant since nobody has picked one — instead of redirecting the frame, which stays on the chat
- [x] emb-prof-05 (issue #2758): With `show-user-profile=true` the header order is New chat, ? menu, full screen, profile avatar, Close — profile directly before Close
- [x] emb-prof-06 (issue #2758): With Close hidden the profile avatar is the right-most header control

---

## Journey 81: Project Page Redesign (5 checkpoints) — `journeys/81-project-page-redesign.spec.ts`

**Source files:** `app/platform/[tenantKey]/projects/[projectId]/[mentorId]/page.tsx`, `components/chat/sdk-chat.tsx`

Covers issue #2586's project landing page redesign (SDK `ProjectLandingPage`, rendered by OS's `WelcomeChatNew` for the project chat route): the same composer as the main chat plus a redesigned header/context section — a small label with the project name above the gradient agent name (the main chat's heading), Files/Instructions cards with count badges (hidden for students), a "Project agents" list with a count badge, "Add agent", click-to-switch agent cards, a per-agent "…" menu with "Remove from project", and a "Cannot Remove Agent" guard when only one agent remains. Journey 26 already covers the Files/Instructions modal entry points and basic chat send; this journey covers the new layout and the agent-list interactions specifically. Uses the `testProject` fixture (a project created fresh per test with exactly one attached agent, via `ProjectPage.createFromSidebar`, which now skips any leftover "Test Workflow" mentor when picking the agent card).

- [x] pjr-01: The redesigned project landing page renders a small label with the PROJECT name (title tooltip), the gradient AGENT-name h1 like the main chat (project name as its accessible description), the composer, and the Files/Instructions context cards in that order; both card subtitles wrap to a 2-line clamp and the cards share a row at equal height
- [x] pjr-02: "Project agents" shows a count badge, an "Add agent" button, and the currently selected agent marked `aria-current`
- [x] pjr-03: Removing the last remaining agent from a project is blocked by a "Cannot Remove Agent" guard dialog, with no mutation performed
- [x] pjr-04 (mobile, issue #2586): At 390px the project-name label / agent-name heading order holds, the composer is pinned to the viewport bottom instead of flowing after the context cards, and the Files/Instructions cards stack as one bordered list sharing the same 2-line subtitle clamp as desktop's 2-up grid
- [x] pjr-05 (mobile, issue #2586): At 390px the per-agent "More actions" trigger opens a bottom actions sheet (instead of the desktop dropdown) showing the agent name and "Remove from project"; removing the last remaining agent through it is still blocked by the "Cannot Remove Agent" guard

---

## Journey 82: Embed Mode Redesign — Conversation & Controls (13 checkpoints) — `journeys/82-embed-redesign-conversation-and-controls.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/hooks/useEmbedTab.ts`, `components/modals/edit-mentor-modal/tabs/embed-tab.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/embed-nav-bar.tsx`, `hooks/use-is-lti-launch.ts`, `e2e/utils/embed-harness-server.mjs`, `e2e/utils/embed-harness-client.ts`

Journeys 78/80 cover the second-origin harness infrastructure and the embed header/LTI CSS-shape regressions. This journey drives full INTERACTIONS inside the redesigned embed (issue #2586): a REAL generated customer-site snippet (not just a bare `?src=` iframe) served by a new `/real-snippet` route on the embed harness, a scripted conversation (mocked chat WebSocket), the "+" menu/tool chips/skills picker/file cards, header controls (New chat, menu, private mode, minimal sidebar), an unauthenticated visitor, screen share/voice, and LTI persistence across in-app navigation. Journey 13 still owns embed-tab CONFIGURATION; this journey owns the embed RUNTIME. Every mentor created is pinned to the cheap ibl.ai model and cleaned up automatically (`resource-tracker.ts`).

- [x] er-01: The REAL generated embed snippet (`getEmbedCode()`, dropped into a fake customer page) behaves like a real launcher: the bubble never overlaps the host page's own composer-shaped content, clicking it opens the panel with the chat, the embed header's Close button hides the widget via its `closeEmbed` postMessage, and reopening the bubble restores the SAME widget rather than recreating it
- [x] er-02: A scripted embed conversation (mocked chat WebSocket): sending a message renders the user bubble and the AI reply, the suggested-prompt rows disappear once the conversation has started, and the disclaimer (when present) stays directly above the composer mid-conversation
- [x] er-03: Clicking a suggested-prompt row in the embed sends it immediately (`EmbedStarterPrompts` wires `onPromptSelect` straight to `handleSubmit`), not just filling the composer
- [x] er-04: The embed composer's "+" menu offers Upload/Camera/Tools/Skills but never Prompts/Memory; toggling a tool renders an active "Turn off {name}" chip, and turning Canvas on shows the matching "Turn off Canvas" × pill
- [x] er-05: The embed composer's "/" skill picker opens ABOVE the composer and, in the redesign variant, shows only the skill name — never the /slug line
- [x] er-06: Mocked file-card states inside the embed — uploading, done, failed (with Retry) and too-large — render the same as the main chat (journey 79 cr-06)
- [x] er-07: A 390px full-screen embed has no horizontal overflow and keeps Send fully visible, including with a widened toolbar (Canvas on)
- [x] er-08: Embed header controls: borderless on the empty chat and a hairline once a reply lands; New chat clears the conversation back to the empty state; the ? menu lists Incognito (when offered) then Help/Support, and its Incognito row turns an empty chat Incognito (header shows "Incognito chat") and back off; the hamburger (mobile) opens the minimal sidebar
- [x] er-09: A logged-out visitor on an anonymous (publicly chattable) mentor gets the embed chat and can send (mocked), but sees no "+" menu, Screen Sharing, Voice input (dictation) or Voice call controls
- [x] er-10: For an agent with the Screen Sharing capability enabled, a logged-in embed user sees the Screen Sharing button and clicking it opens the in-panel LiveKit modal path; `selectEnableChatActionsPopup` has no dispatch call site anywhere in the OS/web-containers/web-utils source in this build, so the parent-postMessage chat-action-popup path is documented as unreachable rather than tested
- [x] er-11: For the same Screen-Sharing-enabled agent, the Voice call button is present for a logged-in embed user
- [x] er-12: An LTI embed (`?embed=true&lti=true`) keeps the Close button absent and Escape a no-op after New chat and after opening a prior chat from history
- [x] er-13: The Embed tab's own live preview iframe (Edit Agent -> Embed) renders the redesigned embed's empty-state gradient agent-name heading

## Journey 83: Settings Welcome Screen Sub-Tab (15 checkpoints) — `journeys/83-settings-welcome-screen.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/settings-tab.tsx`, `e2e/page-objects/edit-mentor/settings.tab.ts` (UI lives in the SDK `AgentSettingsTab` → `WelcomeScreenSubTab`)

The Welcome screen sub-tab (#2586) saves heading style, starter-prompt source and guided-prompt count with the agent (iblai/iblai-platform#2626) and drives a live preview built from the chat's own prompt chips/rows. wss-01..06 run on the tenant's default agent and never save to it (wss-06 aborts its save); wss-07..09 save Personal Greeting on a throw-away agent and check the chat's new-chat heading (`data-testid="welcome-heading"`, SDK `WelcomeHeading` + `greetingFirstName`), mocking the profile's full name for the `#` cases.

- [x] wss-01: The Settings tab shows a fourth Welcome screen sub-tab after Basic, Discovery and Capabilities; it opens on the main-app live preview with the agent's name as the heading
- [x] wss-02: The Number of Guided Prompts control shows only when Guided Prompts is picked; Suggested hides it and Off also empties the preview's prompts
- [x] wss-03: Picking 10 guided prompts shows the first 4 plus View More (6); View More expands to all 10 and Show Less folds back to 4
- [x] wss-04: The Embed and Mobile previews show the prompts as stacked full-width rows, with the same View More expansion
- [x] wss-05: Picking Personal Greeting switches the preview heading to a time-of-day greeting, and Preview as a Logged-Out Visitor shows Hi there
- [x] wss-06: Save sends the Welcome screen choices (welcome_heading_style, guided_prompts_count) now that the backend stores them (iblai-platform#2626); on the tenant's default agent the save request is intercepted and aborted so the real agent is untouched
- [x] wss-07: On a throw-away agent, Save sends welcome_heading_style=personal_greeting, Settings reopens on Personal Greeting, and the new-chat heading greets the signed-in user by first name ("Good morning|afternoon|evening, <First name>")
- [x] wss-08: The embed view of an agent with Personal Greeting shows the same first-name greeting as its new-chat heading
- [x] wss-09: A full name that fails the first-name rule ("#12345", "user_8812") gets the nameless greeting, and "john#4821 Doe" is greeted as "John"; the heading never shows a # tag
- [x] wss-10: Every Welcome screen control changes the preview: heading Personal Greeting then back to the agent name, guided count 1/3/4/5/10 shows min(count,4) chips with a "View More (count-4)" button only above 4, Off removes every chip and Guided brings 4 back
- [x] wss-11: On a throw-away agent, Save sends guided_prompts_count=3 with Agent Name + Guided Prompts; after a reload the three controls still show them and the preview has 3 chips (needs the #2626 SDK rebuild)
- [x] wss-12: With Agent Name + 3 guided prompts saved, both the admin's and a student's new chat show the agent name (no greeting) and at most 3 prompt chips (needs the #2626 SDK rebuild)
- [x] wss-13: Admin saves Personal Greeting + Off: both persist after a reload, then the new chat greets by first name, shows no prompt chips and fires no guided-prompts request (needs the #2626 SDK rebuild)
- [x] wss-14: A student opening the same agent sees the admin's Personal Greeting with the student's own first name and no prompt chips (needs the #2626 SDK rebuild)
- [x] wss-15: Admin saves Suggested Prompts (Yours) with Agent Name: both persist after a reload and the guided-prompt count select is hidden (needs the #2626 SDK rebuild)

## Journey 84: In-chat Model Picker (14 checkpoints) — `journeys/84-in-chat-model-picker.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/settings-tab.tsx`, `e2e/page-objects/chat.page.ts`, `e2e/page-objects/edit-mentor/llm.tab.ts` (UI lives in the SDK composer "+" menu → Model, `useComposerModels`, and the web-utils chat socket payload)

iblai/iblai-platform#2633: with the agent's `enable_in_chat_llm_change` on, a user picks a model for the current chat only. Runs on its own throw-away agent on the cheap ibl.ai model and only ever picks ibl.ai models.

- [x] icm-01: An admin turns on "Allow In-Chat Model Change" at the top of the LLM tab; the immediate save sends enable_in_chat_llm_change=true and it reads back on after reopening
- [x] icm-02: With the setting on, a user picks a model via + > Model > provider > model: the Model row names the model in use, later turns carry llm_provider/llm_name on the chat socket, and a chip plus a "Switched to X for this chat" notice show it
- [x] icm-03: The chip's x goes back to the agent's model, sent explicitly on the next turn (the backend keeps a session's last pick); a new chat drops the chip and the notices and sends no model fields
- [x] icm-04: On a phone the + sheet goes Model > provider page (with Back) > model, closes, and shows the model chip
- [x] icm-05: With the setting off (the LLM tab switch saves enable_in_chat_llm_change=false), the + menu has no Model row
- [x] icm-06: Per-model credentials (iblai-platform#2638): a model whose availability requires a key is disabled in + > Model > provider and shows the backend's reason; clicking it picks nothing, while a usable model in the same provider stays enabled
- [x] icm-07: A tenant with a single usable provider: + > Model lists that provider's models straight away, with no provider step
- [x] icm-08: Per-model credentials (iblai-platform#2638): a provider whose every model requires a key is left out of the + > Model provider list
- [x] icm-09: When the chat socket rejects the picked model (400 "The selected model is not available."), the error shows, the chip goes away, the picker is back on the agent's model and the message text is back in the composer
- [x] icm-10: A student (non-admin) opens + > Model through the UI and picks the first model they can use (no model name hard-coded; skips the one the chat is already on): the chip names it, turns carry llm_provider/llm_name on the chat socket with no "not available" error, and the chip's x ("Back to ibl.ai Fast", the agent model) sends the agent's model again
- [x] icm-11: A student's pick is per chat: a new chat drops the chip and sends no model fields, and the admin's chat on the same agent never shows the student's pick
- [x] icm-12: On a phone a student picks the first usable model through the + sheet, the chip shows it and the next turn carries it
- [x] icm-13: With the setting off, a student's composer has no model picker
- [x] icm-14: A student whose model catalogue has a single provider sees + > Model list its models straight away with no provider step, picks the first usable one, the chip shows it and the turn carries it

---

## Journey 85: Stale Session Id Self-Heal (10 checkpoints) — `journeys/85-stale-session-id-self-heal.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`, `lib/utils.ts`, `hooks/user-navigate.ts`, `lib/logger.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/chats/use-recent-chats.ts`, `app/share/chat/[sessionId]/share-chat-redirect-content.tsx`, `e2e/page-objects/chat.page.ts` (the self-heal lives in the SDK Chat and `@iblai/web-utils` / `@iblai/data-layer`)

Regression guard for [iblai-platform#2536](https://github.com/iblai/iblai-platform/issues/2536): a dead `session_id` in localStorage (purged, or minted under another tenant) left the chat spinning, never minted a new session, and failed every send with a "Session not found" toast; embeds have no New chat to recover with. The cache key is now `${tenantKey}:${mentorId}`. Retries are unchanged (1 + 3); only after the last 404 is it returned as `{ error }`, and that 404 or a WS "Session not found" frame calls `onSessionNotFound`, which drops the dead id so a fresh session is minted, with no toast. Uses the tenant's default agent; nothing to clean up.

- [x] sess-01: A dead session id seeded into the tenant-scoped `session_id` cache is fetched exactly 4 times (1 initial + 3 retries, retries unchanged), all before the POST .../sessions/ that mints the replacement and never after it; no "Session not found" toast; the chat stays usable (real send + reply)
- [x] sess-02: A legacy cache entry keyed by the bare mentorId is never looked up; the app mints and uses a session under the `${tenantKey}:${mentorId}` key
- [x] sess-03: A WS "Session not found: <id>" frame mid-chat self-heals with no error toast: the working indicator clears, a fresh session replaces the dead id, and a follow-up message on it succeeds
- [x] sess-04: In embed mode (`?embed=true`) a dead session id self-heals with no manual New chat, fetching the dead id exactly 4 times, all before the mint
- [x] sess-05: A 403 `{error: "You do not have permission to chat with this agent."}` on the create-session POST (iblai-platform#2712) toasts exactly that sentence, with no raw JSON, `status`, `[object Object]` or "Failed to start new chat"; the logout redirect is held pending so the toast stays
- [x] sess-06: A start-chat failure with no readable message (400 `{}`) toasts the fallback "We couldn't start a new chat. Please try again."
- [x] sess-07: Embed (`?embed=true`): a WS 403 `{error: "Invalid session"}` frame (iblai-platform#2918: a stored login expired, the anonymous user reused the owned session id) mints exactly one new session, resends the same message once on the new session id, renders the reply, shows no toast, leaves one user bubble, and stores the new id in `session_id`; the chat socket is mocked
- [x] sess-08: After that recovery a second message goes out on the new session with no further POST .../sessions/
- [x] sess-09: Loop guard: when the resent message also gets 403 "Invalid session" there is no second mint and no second resend (two sends total) and the error toast shows once
- [x] sess-10: Regular (non-embed) app: the same 403 "Invalid session" self-heal and single resend as sess-07

---

## Journey 86: Draggable Accessibility Button (13 checkpoints) — `journeys/86-accessibility-fab-draggable.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/accessibility-fab/index.tsx` (wraps the SDK `AccessibilityFab` from `@iblai/iblai-js/web-containers/next`)

Issue #2611. The floating accessibility button can be dragged (mouse + touch), nudged with the arrow keys, sent to a corner from the menu and reset; it snaps to the nearest edge and persists in `localStorage` (`accessibility-fab-position:v2` => `{side, bottom}`). The tenant-metadata GET is route-mocked to force `accessibility_menu: true`; `reducedMotion: 'reduce'` makes snaps instant except in fab-05. Touch drags use CDP `Input.dispatchTouchEvent` (Chromium only; mobile tests skip elsewhere). Page object: `page-objects/accessibility-fab.page.ts`.

- [x] fab-01: User clicks the accessibility button to open the menu; a drag past 5px does not open it; a click right after a drag still opens it
- [x] fab-02: Mouse drag left of centre snaps the button to the left edge and right of centre to the right edge, keeping its vertical position; the spot persists across reload (localStorage accessibility-fab-position:v2)
- [x] fab-03: Regression: during a mouse drag no dragstart/dragenter/dragover events fire and the chat file-drop overlay never appears (native <img> drag used to fire pointercancel and trigger the drop zone)
- [x] fab-04: Keyboard: ArrowUp/ArrowDown move the focused button 16px (Shift 64px), ArrowLeft/ArrowRight switch sides, and the live region announces 'Accessibility button moved to the {side} edge, N pixels from the bottom.'
- [x] fab-05: With normal motion the inline transition contains cubic-bezier(0.34, 1.56, 0.64, 1) after release and is empty mid-drag
- [x] fab-06: Button stays on screen on its side after the viewport shrinks and returns to its stored spot when it grows back
- [x] fab-07: An off-screen stored position is pulled back on screen on load
- [x] fab-08: Move-to-corner buttons in the menu place the button in each of the four corners (8px margin) and announce the move
- [x] fab-09: Reset Button Position is hidden until the button has been moved, and clicking it restores the default spot and clears storage
- [x] fab-10: Reset All Accessibility Settings also clears the stored button position
- [x] fab-11: Mobile (390x844, touch): tap opens the menu; a touch drag does not open it and a following tap does
- [x] fab-12: Mobile (touch, CDP): touch drag snaps to the nearest edge, keeps height, and persists across reload
- [x] fab-13: Mobile: default button position does not overlap the composer Send button

---

## Journey 77: Mentor Tools Tab (7 checkpoints; deprecated in #2838) — `journeys/77-mentor-tools-tab.spec.ts`

> **Deprecated in #2838.** The Tools tab was removed; each tool is now a capability switch (see Journey 108). The spec file is a stub (`test.describe.skip`) that exists only to satisfy `validateSpecFiles` in the journey-coverage script. The checkpoints below are kept in the ledger to preserve the pre-push regression baseline.

**Source files:** `components/modals/edit-mentor-modal/tabs/tools-tab.tsx` _(deleted)_

- [x] ~~tools-01: Admin opens the Tools tab and sees the header, description, and the `tools-info-box` copy~~ _(deprecated in #2838)_
- [x] ~~tools-02: Admin toggles a tool on and it persists across a close + full page reload + reopen; toggling it back off persists the same way~~ _(deprecated in #2838)_
- [x] ~~tools-03: A tool's info icon exposes `aria-label="More info about {name}"` and its tooltip shows the description on hover and keyboard focus~~ _(deprecated in #2838; replaced by agc-09 in Journey 108)_
- [x] ~~tools-04: A tool switch's accessible name flips between `"{name} disabled"` and `"{name} enabled"` as it is toggled~~ _(deprecated in #2838; replaced by agc-09 in Journey 108)_
- [x] ~~tools-05: Non-admin does not see the Tools tab in the Edit Mentor modal~~ _(deprecated in #2838)_
- [x] ~~Read-only `mentor_tools` field permission disables every tool switch~~ _(deprecated in #2838)_
- [x] ~~Tools tab copy renders correctly in a non-English locale~~ _(deprecated in #2838)_

---

## Journey 78: Mentor API Tab (10 checkpoints) — `journeys/78-mentor-api-tab.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/api-tab.tsx`

The API tab is rendered by the SDK's `AgentApiTab` (`@iblai/iblai-js/web-containers/next`) via OS's thin wrapper, passing no `labels` override — all copy (header, `data-testid="api-info-box"` info box + disclaimers, table columns, Create/Delete/reveal dialogs) comes straight from the SDK's i18n catalog. Top priority for this journey: the expiration date picker (calendar) had a real, user-visible bug where opening the popover and clicking a day fell through to the Create dialog's own overlay and closed the whole dialog instead of picking the date — fixed in the SDK's `ui/popover.tsx` via `pointer-events-auto`. `ApiTab.pickAnyEnabledDay()` asserts the Create dialog is still open immediately after the click, so a regression here fails loudly. API keys are TENANT-scoped (`platform_key`), not agent-scoped — deleting the disposable mentor each test creates never removes them, so every test explicitly tracks and deletes the exact key name(s) it creates (UI or API-seeded via `ApiTab.uniqueName()`, prefix `e2e-apikey-`), and a worker-scoped fixture (`apiKeyResidueReaped`, `utils/api-key-residue.ts`) reaps any stale residue older than 2h — mirrors `lti-residue.ts`'s tenant-scoped pattern. The tenant already carries real, foreign API keys (a few real ones plus ~20 manually created `pagination-test-*` keys); nothing here ever touches a key it didn't create itself. Because every test mutates the same tenant-wide key list, the file runs serially in one worker (mirrors Journeys 47/66/77), and every test still creates its own fresh, disposable mentor via `createMentorPage.openAndCreate()` (auto-tracked + auto-pinned to the cheap ibl.ai model — no manual `MentorTracker` needed) to keep the isolation story uniform with the rest of the Edit Agent modal journeys, even though the keys under test aren't mentor-scoped.

- [x] api-01: Admin opens the API tab and sees the header, description, info box (with disclaimer text), and Add API Key button
- [x] api-02 _(calendar regression guard — top priority)_: Admin opens Create, opens the expiration date calendar, navigates to the next month, and picks a day — the Create dialog stays open and the trigger shows the picked PPP date; submitting shows the success toast + reveal dialog, and the new row's Expires cell shows that exact date
- [x] api-03: Creating an API key without picking an expiration date leaves its Expires cell showing "N/A"
- [x] api-04: Create dialog validates the API key name (required / letters-numbers-hyphens-underscores only) and keeps Add API Key disabled until the name is valid
- [x] api-05: The reveal ("API Key") dialog's copy button flips its accessible name from "Copy API key" to "Copied" once clicked
- [x] api-06: Pagination appears once more than 10 keys exist (bulk-seeded via the API), page 2's rows differ from page 1's, and creating a key through the UI returns the view to page 1
- [x] api-07 _(mocked dataset)_: Deleting the only remaining row on a paginated page (page > 1) steps the view back a page and the pagination control disappears once everything fits on one page — exercised against a mocked (`page.route`) dataset, since the real tenant's true last page is always foreign, protected data (verified live: the backend ignores any client-supplied `created` timestamp and always server-stamps "now", so a test-created key can never sort to the tail without deleting real data)
- [x] api-08: Admin deletes an API key via the UI — the confirmation dialog names the key by name, and confirming removes its row
- [x] api-09: Non-admin does not see the API tab in the Edit Mentor modal
- [x] api-10: Admin opens API from the organization settings rail's Integrations group — the banner says an ibl.ai API key lets their own behind-the-scenes systems connect without signing in each time, Add API Key makes a key, its row shows "Never" under Expires, and the delete dialog says what stops working before removing the row

---

## Journey 79: Virtual Machine Network Policies & Secrets (18 checkpoints) — `journeys/79-virtual-machine-network-and-secrets.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/sandbox-tab.tsx`

An agent with Ephemeral Virtual Machine turned on runs code in an isolated Linux VM. This journey covers the UI that lets an org admin decide what that VM can reach and which credentials it can use. Both surfaces are SDK-owned and reached through existing app entry points: the SDK `Account` rail of the User Profile dialog (More options → platform name, the route journey 38 takes to Advanced) lists an admin-only "Network" entry in its Integrations group, hosting the SDK `VirtualMachineAdminTab` (the policies table with its dialogs and the keyboard-driven chip input), the sidebar's Secrets footer row opens the SDK `SecretsTab` (one sub-tab per kind of key — LLMs, Services, Environment Variables — each with its own sentence, Add button and table, where Add LLM and Add Service start on a type-to-search box) and, inside Edit Agent → Sandbox while the Ephemeral Virtual Machine kind is active, the SDK `VirtualMachineNetworkSection` (egress-profile radio group, policy picker, Environment Variables group, billing notice) which mirrors every backend rule before saving. Policies and secrets are org-level records that the run-level residue teardown does not reap, so every record the file creates carries a per-run stamp and is deleted again through the API in `afterEach` (`e2e/utils/virtual-machine-api.ts`); the agent-side flows use a dedicated mentor, and every test is self-contained, so the file is not serial.

- [x] vmn-01: Admin reaches Network through the User Profile dialog (More options → platform name → the admin-only "Network" entry in the SDK Account rail's Integrations group), which holds the info box and the policies table with its Add Network button and no sub-tabs; the group lists API, Secrets and Network Policies in that order and there is no Security group; the sidebar's Secrets footer row opens the Secrets page on its LLMs, Services and Environment Variables tabs, the last with Add Environment Variable
- [x] vmn-02: Admin adds a network policy through the SDK dialog, whose title and save button read Add Network — hosts are entered with the keyboard-driven chip input (Enter commits, Backspace removes the last chip, every chip has a labelled Remove button, a pasted URL becomes its host) and the client-side check refuses a malformed entry and a reserved host inline via the `aria-live` line; saving shows "Network added" and the row lists the host without the standard port
- [x] vmn-03: Admin edits the policy — adding a host and removing the original shows the removed-hosts warning; saving shows "Network updated" and the row reflects the replaced host list
- [x] vmn-04: Admin adds an environment variable on the Secrets page's Environment Variables tab — Add Environment Variable opens straight on its form, with no search box, and asks Name, Key (password box, "Paste the key"), Allowed Hosts (an IP literal refused inline) and a Variable Name worked out from the name; the hidden copy of a key is refused before any request; saving shows "{name} added. Choose it on an agent's Sandbox tab to let that agent use it." and the row shows the name, the Variable Name and the Allowed Hosts, never the key
- [x] vmn-05: Edit Environment Variable has the Variable Name locked, the Allowed Hosts listed and the Key box blank with the "Leave blank to keep the current key" hint, showing no masked value; Delete Environment Variable confirms every agent using it loses it, shows "Environment variable deleted" and removes the row
- [x] vmn-06: Admin deletes a network policy they just created (bound to no agent) — the row is found on whichever page of the org-wide table it landed, the confirmation names the policy, Cancel keeps it, and confirming shows "Network deleted" and leaves no page listing it
- [x] vmn-07: With the Ephemeral Virtual Machine kind selected, the Sandbox tab renders the Network Access section with the billing notice ($1 per 10 minutes by default) and a labelled "Egress Profile" radio group of the four options; an agent set to No Network through the API shows it selected, with the policy picker hidden and Save disabled
- [x] vmn-08: The Environment Variables group renders under all four profiles with its Add Environment Variable button: under No Network and Package Registries its boxes are disabled with a line saying they need network access, under Public they can be ticked; adding one under No Network opens straight on its form, shows "Environment variable added" and leaves it unticked; the policy picker renders only under Custom
- [x] vmn-09: Custom requires a policy — required message, Save disabled until one is chosen, the "Add Network" shortcut opens the SDK policy dialog in place, and picking a policy lists the hosts it allows
- [x] vmn-10: Ticking an environment variable whose host the policy lacks lists the gap ("{name} is sent to {host}, which {policy} doesn't allow."), keeps Save disabled, and "Add Hosts to {policy} and Save" patches the policy and saves the settings in one go
- [x] vmn-11: The saved configuration (Custom, the policy, the ticked environment variable) persists across closing and reopening the Edit Agent dialog
- [x] vmn-12: Narrowing to No Network with an environment variable ticked opens the "Remove Environment Variables?" confirmation naming how many; confirming saves with them removed
- [x] vmn-13: A non-admin never reaches Network Policies — the platform entry is missing from More options, does nothing when clicked, or the tenant settings dialog it opens lists no Network Policies entry (the SDK Account rail filters it on `isAdmin`)
- [x] vmn-14 _(mocked dataset)_: Admin adds a Stripe key with Add Service on the Services tab: typing the name and clicking the suggestion shows the sentence saying agents can use it once it is chosen on their Sandbox tab, Key alone does not save ("Enter the Publishable Key."), and with both typed both go out; the table (Name, Key, Actions) gets a row with the masked prefix under Key; on an agent's Sandbox tab its box is disabled under No Network and, under Public, ticking it opens "Let Agents Use Stripe" with api.stripe.com filled in; saving makes its row open "Edit Service" with STRIPE_KEY and api.stripe.com, and the same key is listed on Environment Variables, where it opens "Edit Environment Variable"
- [x] vmn-15 _(mocked dataset)_: AI providers' keys are rows on the LLMs tab: Azure OpenAI shows its model count and a named chevron opening per-model rows whose masked keys line up under Key; Add LLM, then typing OpenAI and clicking the suggestion, says agents answer with the key, asks one Key box and no hosts, refuses the hidden copy of a key, and saving shows "OpenAI added." and a row with the masked key, which its bin deletes through Delete LLM
- [x] vmn-16 _(mocked dataset)_: The Secrets page has LLMs, Services and Environment Variables tabs, each with its own sentence, Add button (Add LLM, Add Service, Add Environment Variable) and table: LLMs and Services have the columns Name, Key and Actions, Environment Variables has Name, Variable Name, Allowed Hosts and Actions; Add Service's box is labelled Service and reads "Type a name, like Stripe", a name that matches nothing shows "Not listed? Add its key on the Environment Variables tab.", and a clicked suggestion becomes a row with Change, which brings the box back
- [x] vmn-17 _(mocked dataset)_: When the list of LLM keys answers an error, Add LLM shows "Some choices could not be loaded, so yours may be missing." with Try Again and no Name or Key box, and an LLM reads "Not loaded" and cannot be picked; Try Again reads the lists again, the sentence goes and OpenAI can be picked
- [x] vmn-18 _(mocked dataset)_: With no keys at all, each tab shows its own sentence ("No LLM keys found", "No services found", "No environment variables found") as one row inside its table, spanning its columns under their headings

---

## Journey 79: First-Visit Product Tour (9 checkpoints) — `journeys/79-product-tour.spec.ts`

**Source files:** `components/product-tour/product-tour.tsx`, `components/product-tour/tour-steps.ts`, `components/product-tour/tour-targets.ts`, `components/product-tour/tour-tooltip.tsx`, `components/product-tour/tour-runner.tsx`, `components/product-tour/use-tour-completion.ts`

The tour auto-starts once per user on the agent chat page; whether it was seen is `public_metadata["os-product-tour"]` on the user metadata. Both auth setups (`auth.setup.ts`, `auth-nonadmin.setup.ts`) mark it seen via `utils/product-tour.ts` so its overlay never blocks other journeys; fresh-signup flows (`signUpNewUserOnMain`, Journeys 55 and 59) dismiss it with `dismissProductTourIfShown`. Every checkpoint here replays it with `?tour=1`, and `afterEach` rewrites the record to a seen state.

- [x] tour-01: Admin opens the chat page with `?tour=1` and the tour starts on the prompt input step, with no Back button and with Next, Skip tour and Close tour
- [x] tour-02: Admin clicks Next and Back and the tour moves between steps (prompt-input, then profile, then the next) with matching "n of N" progress text
- [x] tour-03: Admin walks every step in order and the account step comes last, with Done instead of Skip tour
- [x] tour-04: Non-admin walks every step and never sees the account step
- [x] tour-05: Admin finishes the tour with Done, a 2xx metadata POST carries status `finished` (version 1), and the tour does not auto-start on the next visit without `?tour=1`
- [x] tour-06: Admin closes the tour with the X and the `skipped` outcome is POSTed to the user metadata
- [x] tour-07: Admin clicks Skip tour and the `skipped` outcome is POSTed to the user metadata
- [x] tour-08: Admin presses Escape and the tour is skipped (`skipped` outcome POSTed)
- [x] tour-09: Admin opens the chat page with `?tour=1&embed=true` and no tour is shown

---

## Journey 87: Camera Dialog Leaves Page Clickable (3 checkpoints) — `journeys/87-camera-dialog-pointer-events.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx` (SDK composer "+" menu / `CameraCaptureDialog`)

Regression: the camera dialog opened from the "+" menu item left `<body style="pointer-events: none">`, freezing all clicks. Chromium-only fake camera (`--use-fake-device-for-media-stream`, `camera` permission) scoped to this spec via `test.use`; upload outcome is never asserted. Page object: `page-objects/camera-capture.page.ts`.

- [x] camera-01: Composer + -> Camera -> Capture -> Use photo: live feed shows, then body pointer-events is not 'none', the composer accepts typing and + reopens its menu (regression: separate Radix DismissableLayer copies froze the page)
- [x] camera-02: Composer + -> Camera -> Capture -> Escape closes the dialog and leaves the page clickable (same regression)
- [x] camera-03: Camera -> Capture -> Retake -> Capture -> Use photo leaves the page clickable and a message can still be sent

---

## Journey 88: Create Agent Category Wheel Scroll (5 checkpoints) — `journeys/88-create-agent-category-wheel-scroll.spec.ts`

**Source files:** `components/modals/create-mentor-modal.tsx`

Regression: the Category popover is portaled outside the Create Agent dialog, whose scroll lock swallowed wheel events. Page object: `page-objects/create-mentor.page.ts` (`categoryList`). Also covers the Save button on the prompt popups of the wizard's Prompts step (issue #2758; `openPromptPopupAndType`, `promptContent` on the wizard page object).

- [x] promptsave-01 (issue #2758): The System Prompt popup's Save then Close leaves the wizard step showing the typed text
- [x] promptsave-02 (issue #2758): Save in the Proactive popup keeps the text in the step
- [x] promptsave-03 (issue #2758): Escape in the System Prompt popup closes it and keeps the wizard open
- [x] catscroll-01: Admin opens Create Agent, opens the Category picker and wheels the list: scrollTop increases and a lower category can be selected
- [x] catscroll-02: Admin types a category name in the Category picker: the list narrows to matching categories at the same height, clearing the search brings back every category, and picking one closes the list and fills the field

---

## Journey 89: agent-ai Launcher Chat Download (2 checkpoints) — `journeys/89-agent-ai-launcher-chat-download.spec.ts`

**Source files:** `e2e/fixtures/agent-ai.umd.js`, `e2e/utils/embed-harness-server.mjs`

Regression guard for [iblai-platform#2680](https://github.com/iblai/iblai-platform/issues/2680): Chrome silently blocks a download from a sandboxed iframe lacking `allow-downloads`, and the `<agent-ai>` web component rendered its chat iframe without it, so chat export did nothing in launcher embeds. The spec loads the VENDORED bundle through the harness's `/agent-ai` page (second origin, session taken from the host page's localStorage via `authrelyonhost`) with a mocked chat WebSocket on the tenant's default agent; nothing is created. The harness serves `e2e/fixtures/agent-ai.umd.js`, a copy pinned to the vendored file by `scripts/agent-ai-vendor-copy.test.ts`, because the CI e2e image carries only `e2e/`.

- [x] aa-01: The launcher's chat iframe sandbox includes `allow-downloads`, and "Download this chat" > Download inside the frame yields a `chat-*.txt` containing both conversation turns
- [x] aa-02: Negative control: reloading the iframe under the pre-fix sandbox (no `allow-downloads`) yields no download within 5s, so aa-01 detects the bug

---

## Journey 90: Reopen Last Conversation (10 checkpoints) — `journeys/90-reopen-last-conversation.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/settings-tab.tsx`, `components/chat/sdk-chat.tsx`, `messages/en.json`, `e2e/page-objects/edit-mentor/settings.tab.ts` (the reopen lookup lives in the SDK Chat and `@iblai/web-utils` / `@iblai/data-layer`)

Per-agent `show_last_conversation` ([iblai-platform#2629](https://github.com/iblai/iblai-platform/issues/2629)): with the setting on and no session held in memory, opening the agent's chat reads the first row of the sidebar's own `GET .../recent-messages/?limit=10&offset=0&mentor=<id>` query (no dedicated `limit=1` request) and reopens that session instead of minting one. Two throw-away agents (cheap ibl.ai model, tracked and deleted); two real messages in total. rlc-08..10 protect the main chat: default-off agents, shared links and session-id links never reopen the last conversation (proved by behavior: fresh chat or the linked conversation, no wrong session shown, and no `limit=1` request).

- [x] rlc-01: Admin turns on "Reopen last conversation" under Settings › Capabilities on a new agent; Save sends show_last_conversation=true, the save succeeds and the toggle is still on after reopening the dialog
- [x] rlc-02: With no session held (device cache cleared) and the setting on, reopening the agent uses the first row of the offset-0 recent-messages request (no limit=1 request) and shows the previous conversation without a POST .../sessions/
- [x] rlc-03: "New Chat" starts a fresh chat: welcome screen, no old message, composer ready
- [x] rlc-04: With two conversations, the newest one reopens and the older one's message is not shown
- [x] rlc-05: Turning the setting off keeps the chat that is open; after clearing the device cache the next open is fresh and mints a session (no limit=1 request)
- [x] rlc-06: An agent with the setting on and no history opens the welcome screen with no error toast (the offset-0 request runs and finds nothing)
- [x] rlc-07: A member (non-admin) can read the agent's public settings but PUT settings is refused with 403
- [x] rlc-08: Main-chat guard: an agent whose setting was never touched (default null) makes no limit=1 request, shows no previous conversation, mints a new session as before, and the composer is usable
- [x] rlc-09: With the setting on, opening a shared chat link (mocked shared transcript) shows the shared conversation, not the last one, and mints no session, with no limit=1 request
- [x] rlc-10: With the setting on, a link carrying chat-action and session-id opens that conversation (cached session = the URL's), not the latest, and mints no session, with no limit=1 request

---

## Journey 91: Read Aloud Across Voice Sources (3 checkpoints, 1 pending) — `journeys/91-read-aloud-voice-sources.spec.ts`

**Source files:** `components/chat/ai-message-speak.tsx`, `hooks/use-speech.ts`, `components/modals/edit-mentor-modal/tabs/voice-tab.tsx`

Unlike Journey 40, nothing is stubbed: playback is detected by wrapping `HTMLMediaElement.prototype.play` (server voices stream from the chat-message `/tts/` endpoint into a detached `Audio` element) and counting speechSynthesis utterance `start` events (Browser). The CI image has no speech engine, so headless Chromium reports no voices and never fires `start`; there the Browser leg checks only that the reply reached `speechSynthesis.speak()` and records a `no-speech-voices` annotation. The voice sources are read from the rendered provider cards, so a new source is exercised without a spec change. Assertions are soft, so one failing source doesn't hide the rest, and each failure names the outcome (HTTP status, `net::ERR_FAILED`, or still pending at the deadline). Server voices get 7s from the click — the same budget past which `useSpeech` reports a `TtsSlowFirstAudioError` to Sentry — and Browser gets 30s. Runs on a fresh mentor, so the admin account's tenant must hold the voice provider keys (Google / ibl.ai / OpenAI). rav-02 stays pending: on 2026-10-12 ibl.ai and OpenAI passed while Google TTS returned 502 after 60s at the API itself.

- [x] rav-01: Admin switches the agent's voice source from Browser to each other source in Settings → Voice and saves it ("Voice saved")
- [ ] rav-02: For each server voice source, clicking Read Aloud on a fresh reply fetches the chat-message `/tts/` audio (2xx, `audio/*`) and audio starts playing within 7s _(pending: Google TTS 502s at the API; ibl.ai and OpenAI pass)_
- [x] rav-03: After switching back to Browser, clicking Read Aloud on a fresh reply hands the reply to speechSynthesis and, where the browser has voices, starts speaking within 30s

---

## Journey 92: User Models (19 checkpoints) — `journeys/92-users-models.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/llm-tab.tsx`

Tenant admins choose which models users may use ([iblai-platform#2675](https://github.com/iblai/iblai-platform/issues/2675)) from the LLM tab's User Models button, which shows (tenant admins only) once the agent's "Allow In-Chat Model Change" switch is on; the switch itself moved from Settings > Capabilities to the top of the LLM tab. The agent-settings route is mocked too so the real agent's switch is never touched; every tick auto-saves the full list. Both `rbac/llm-access` routes are mocked in every test (the tenant is real) and POST bodies are asserted; nothing is created and the agent's model is never changed.

- [x] um-01: Admin sees the User Models button on the LLM tab; it opens the dialog with provider cards showing "All allowed" under a saved llms/ (llm-access routes mocked, no POST)
- [x] um-02: Ticking models auto-saves the full replaced list on every tick (captured POST bodies); unticking the last model asks to confirm (Cancel sends nothing, Save anyway posts [])
- [x] um-03: "Allow all" saves llms/<provider>/ and the card shows "All allowed"
- [x] um-04: A partial selection shows "N of M allowed" on the card and the saved list shows again on reopen
- [x] um-05: Rapid ticks are saved one at a time (first POST delayed) and the last state wins
- [x] um-06: A 400 reverts the tick and shows the rejected-entry notice with "Remove it"
- [x] um-07: A 403 on save reverts the tick and toasts the admins-only message
- [x] um-08: A 500 on save reverts the tick and toasts the could-not-save message
- [x] um-09: A 403 loading the saved list shows the forbidden notice instead of cards
- [x] um-10: A 404 loading the saved list shows the unavailable notice instead of cards
- [x] um-11: A 500 loading the saved list shows the load-error notice instead of cards
- [x] um-12: Escape closes the dialog; the LLM tab outside it has no counts or checkboxes
- [x] um-13: A non-admin opening the agent LLM tab sees no User Models button
- [x] um-14: The in-chat model change switch is at the top of the LLM tab and is no longer under Settings > Capabilities
- [x] um-15: Switch off: no Models Users Can Pick box or User Models button; flipping on saves enable_in_chat_llm_change=true (mocked PUT) and shows the box with "All models allowed for users" and the button; flipping off saves false and hides it
- [x] um-16: The box counts the models allowed for users ("0 models allowed for users")
- [x] um-17: Real (unmocked): the admin allows two models through the User Models dialog, and a non-admin opening chat with that agent sees exactly those models in the in-chat model picker (not another model of the same provider, not the previously allowed one)
- [x] um-18: Real (unmocked): after the admin unticks a model in User Models, the non-admin no longer sees it in the in-chat model picker while the other allowed model stays
- [x] A user's whole model list equals the allowed list (#2675)

---

## Journey 93: Cowork in the Extension Panel (9 checkpoints) — `journeys/93-cowork-extension-panel.spec.ts`

**Source files:** `hooks/use-in-extension-panel.ts`, `lib/embed-context.ts`, `lib/cowork-approvals.ts`, `components/chat/sdk-chat.tsx`, `messages/en.json`, `e2e/utils/embed-harness-client.ts`, `e2e/utils/embed-harness-server.mjs`

The app half of the Chrome extension's Cowork mode, without loading the extension: the panel declares itself with `enable-cowork=true` on the app's iframe URL (`<agent-ai enablecowork>`) and everything else goes over `postMessage`, so the harness's second-origin `/agent-ai` page (journey 89's) stands in for it — opened with that attribute, with an init script that records each frame it is sent and posts worker frames back into the iframe the way `extensions/chrome/src/browse-bridge.ts` does; an extension older than the flag still gets the `MENTOR:BROWSE_HELLO`/`MENTOR:BROWSE_READY` handshake. The agent's Show reasoning setting is patched on, since the action list renders only then. Chrome-only. The service worker's own behaviour — the snapshot (focusable elements, on-screen ones first under the cap, masked secret fields, text that leaves out what a modal covers), the picture with numbered badges and the clicks and typing at a point of it, real clicks and double clicks through `chrome.debugger`, refused calls as rows, the agent's silence until its answer, several actions in one step, the retries of a failed page read, model call or malformed tool call, the time limit's wording, and the overlay it puts on the driven tab (the brand ring, the bar naming each action with a Stop in it, the ring on the element about to be touched, its closed shadow root and the watchdog that clears it if the worker dies, the tab-strip group, and the sweep that takes that group back when a worker was killed mid-run) — is unit-tested under `extensions/chrome/src/__tests__` and is not reproducible here: the harness loads no extension, so nothing on the `chrome.*` side of the panel exists in it. The skill recorder is the same story from both ends — the watcher, the coalescing rules and the worker's recording path are unit-tested there, and the review screen that opens on Stop (`components/chat/skill-review.tsx`) is unit-tested in the app, because the harness has no way to put the app into "a recording is waiting" without the worker that produces one.

- [x] cw-01: Declared the panel by `enable-cowork=true` on its iframe URL, the app shows the Cowork pill pressed; its popover holds the switch on, the disclosure note mentioning the picture of the tab, and Approvals = Automatic; it sends no `MENTOR:BROWSE_HELLO`
- [x] cw-02: A panel turn carries the worker's own tools to the platform agent: the app asks the panel what it can run and the turn's socket payload declares exactly that in `client_tools`, alongside the rich-UI tools that ride along on every surface
- [x] cw-03: One `client_tool_call` frame, end to end on the app's side: relayed to the panel as a `MENTOR:TOOL_RUN` carrying the call's own id and arguments, and the worker's answer POSTed to `/v1/chat/tool-results` with that generation and call id rather than sent back over the socket
- [x] cw-04: An agent with Enable Cowork switched off (patched onto the real public-settings response) leaves the Cowork switch locked with the reason, and the pill reading off but still opening its popover — Approvals and Record a skill are behind it and need nothing Cowork needs; in the panel Cowork is the turn's client tools, so that one setting is what it reports
- [x] cw-07: Stop reaches the extension: with a `client_tool_call` relayed to the panel, pressing Stop in the chat posts `MENTOR:BROWSE_STOP`, because the calls are in the extension and settling the chat's own promises tells the agent and nothing else
- [x] cw-11: The Cowork pill is on for an agent with Enable Cowork on and `can_use_tools` off — the flag has no switch of its own, so gating on it locked agents out while their settings read on
- [ ] cw-08: A confirmation the worker raises (Approvals = Ask Me) is shown as the chat's own in-thread permission card, and Allow posts `MENTOR:BROWSE_CONFIRM` with that confirmation's id and `ok: true`
- [ ] cw-05: An agent with client tools on can draw in the chat: ui_chart renders a chart under that turn's message, ui_table a scrollable table, ui_metrics a tile row, and ui_form a form whose submission is sent back to the agent and which then reads read-only
- [ ] cw-06: A ui_form left unanswered when the user starts a new chat is settled rather than stranded: the panels clear and the agent is told it was dismissed

---

## Journey 94: Chat Download as Excel + Sidebar Export (8 checkpoints) — `journeys/94-chat-download-excel-and-export.spec.ts`

**Source files:** `components/chat/ai-message-download.tsx`, `components/chat/sdk-chat.tsx`, `app-sidebar/chats/chats-section.tsx`, `app-sidebar/chats/use-recent-chats.ts`, `messages/en.json`, `e2e/utils/xlsx.ts`

[iblai-platform#2713](https://github.com/iblai/iblai-platform/issues/2713): one shared SDK dialog (`data-testid="chat-download-dialog"`) serves the reply's Download button and the sidebar row's Export. It reads the whole saved session when it opens, so the old first-message-only `messages.xlsx` export is covered by a real 3-turn chat. Serial; one throw-away agent (cheap ibl.ai model, tracked and deleted). The .xlsx is parsed by a small zip reader (`e2e/utils/xlsx.ts`, no new dependency). The canExport rule stays covered by chexp-03/04 (journey 57).

- [x] dl-01: Download dialog (SDK ChatDownloadDialog) opens on Entire chat + File type "Text (.txt)" with its description; the File type dropdown lists Text and Excel each with a description, choosing Excel swaps the shown description, and reopening the dialog resets scope to Entire chat and file type to Text (iblai-platform#2713)
- [x] dl-02: Download as Text saves chat-<agent>-<date>.txt holding every turn; This message only saves message-<agent>-<date>.txt without the earlier turns
- [x] dl-03: Download as Excel saves chat-<agent>-<date>.xlsx whose first sheet has the header Time / From / Message and one row per message (From = "You" / agent name, Message = the text); This message only saves message-<agent>-<date>.xlsx with header + one row
- [x] dl-04: While the session history request is held, the dialog footer shows "Getting the whole chat…" with a spinner and Download is disabled; after release the status clears and Download enables
- [x] dl-05: When the session history request fails (500), the footer shows the "You can still download this message" error, Entire chat is disabled, This message only is selected and still downloads message-<agent>-<date>.txt
- [x] ex-01: Sidebar row menu > Export opens "Export Chat" (same dialog) with only the File type dropdown (no scope radios), the "Getting the whole chat…" status and a disabled Export button until the history arrives
- [x] ex-02: Sidebar Export as Excel of a 3-turn chat saves chat-<agent>-<date>.xlsx (not messages.xlsx) containing EVERY message (6 rows) with From = "You" / agent name — regression for the first-message-only export
- [x] ex-03: Sidebar Export as Text saves chat-<agent>-<date>.txt containing every turn

---

## Journey 95: Admin Visibility Confirmation (4 checkpoints) — `journeys/95-admin-visibility-confirmation.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/settings-tab.tsx`, `messages/en.json`

Issue #2731. Settings → Discovery → "Who Can Use This Agent?": the help line says only admins can use it while Admins Only is picked, and saving a change from All Members to Admins Only asks "Limit this Agent to Administrators?" first. One throwaway agent (auto-deleted) is walked through the states by the serial checkpoints. The existing specs that pick Admins Only then save (journeys 13 and 64) confirm the prompt through `saveConfirmingAdminVisibility()`.

- [x] avs-01: Picking Admins Only on an All Members agent shows the "only admins" help line, and Save opens the "Limit this Agent to Administrators?" confirmation instead of saving
- [x] avs-02: Cancel on the confirmation closes it, sends no visibility save, keeps Admins Only in the form, and the server still holds All Members
- [x] avs-03: "Limit to Administrators" saves mentor_visibility=viewable_by_tenant_admins with the success toast; reopening shows Admins Only
- [x] avs-04: Switching away from Admins Only saves without a prompt, and All Members to the public catalog also saves without a prompt

---

## Journey 96: Allowed File Types (17 checkpoints) — `journeys/96-allowed-file-types.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/settings-tab.tsx`, `messages/en.json`

Issue #2528. Settings → Capabilities ends with a File Uploads group whose Allowed File Types dialog sets the agent's `allowed_file_upload_extensions`; chat then limits the composer's file input and refuses other files with a toast. One throwaway agent (auto-deleted) is shared by the serial checkpoints. Only the S3 upload leg (and the 400 in aft-06) is mocked. The server's `file_error` WebSocket frame is not covered.

- [x] aft-01: Admin opens Settings > Capabilities on a fresh agent: the last group is File Uploads (after Context Limits) with the "File Types Users Can Attach" row, its info tooltip and the Allowed File Types button, no count text
- [x] aft-02: The Allowed File Types dialog lists the 12 common types and a footer count; typing .JPEG adds jpeg under "Added by You"; a duplicate shows "jpeg is already in the list.", js-on shows "Use letters and numbers only, like json."; Clear All unticks everything
- [x] aft-03: Done then Save sends one JSON PUT with allowed_file_upload_extensions [pdf, docx, png, jpeg]; saving an unrelated setting does not resend it; reload and reopen shows the saved list
- [x] aft-04: In chat the composer's file input accept is .pdf,.docx,.png,.jpeg; report.exe and the extension-less README are refused with the toasts ".exe files aren't accepted by this agent." and "README has no file type, so this agent can't accept it." and not attached; report.pdf attaches (S3 leg mocked)
- [x] aft-05: Clear All + Save sends an empty list (everything allowed) and a csv then attaches with no refusal toast
- [x] aft-06: Upload-URL 400 {"error":"This file type is not allowed for this mentor."} (mocked): the chip shows Retry and the toast says "<name> can't be used with this agent"
- [x] aft-07: Refusing report.exe toasts with a "See allowed types" link; clicking it dismisses the toast and opens "File Types This Agent Accepts" listing pdf, docx, png, jpeg with the count of 4; searching .png filters to png, "exe" shows ".exe isn't one of them.", Got It closes it; report.exe + notes.zip in one pick give one "2 files can't be added: report.exe and notes.zip." toast
- [x] aft-08: On a model that reads files (iblai-fast), md and mp3 are `aria-disabled` with the tooltip "This agent's model can't read .md files. Choose a model that reads them in the LLM tab, then allow them here." and pdf is enabled; typing mp3 shows the same sentence in `allowed-file-types-error` and adds no chip (#3139)
- [x] aft-09: Grandfather rule: a seeded saved md stays ticked and enabled with the once-removed tooltip and the row note "...can't read some of the allowed file types, so users can't attach them: .md."; untick/re-tick works before Save; untick + Save locks md after reopen (#3139)
- [x] aft-10: Chat with md saved: accept excludes .md, notes.md toasts "Your agent's model can't read .md files." with no upload-url request, pack.zip keeps the allow-list refusal, report.pdf attaches (#3139)
- [x] aft-11: Empty allow-list: the file input's accept has neither .md nor .mp3 (#3139)
- [x] aft-12: Model that reads no files (deepseek-v3.2): `allowed-file-types-model-note` says users can't attach any; a saved pdf stays removable, other types are locked; chat shows no plus button (#3139)
- [x] aft-13: Real backend 400 (notes.txt declared as text/markdown, passes the browser check by extension): the toast reads "notes.txt can't be attached. This file type is not supported by the selected AI model.", never developer_error text, and the failed card offers Retry (#3139, SDK #2344)
- [x] aft-14: Signed in, a pasted image uploads exactly once: one upload-url request with the username in the path and one chip (#3139, SDK #2344)
- [x] aft-15: Signed in, a whole-chat drag-and-drop image uploads exactly once: one upload-url request with the username in the path and one chip (#3139, SDK #2344)
- [x] aft-16: Signed out on a guest-chat agent, a pasted image makes no upload-url request, shows no chip and no toast (#3139, SDK #2344)
- [x] aft-17: Signed out on a guest-chat agent, a dropped image makes no upload-url request, shows no chip and no toast (#3139, SDK #2344)

---

## Journey 97: Shareable-link chat frame token (3 checkpoints) — `journeys/97-shareable-link-chat-frame-token.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/mentor-page-content.tsx`, `components/chat/sdk-chat.tsx`

Issue iblai-platform#2743. A `?token=<share token>` link now rides in the chat frame's `shareable_link_token` while `token` stays the user's own credential (empty for anonymous) and `token_type` is no longer sent. One throwaway public agent with a real shareable link (auto-deleted) is shared by the serial checkpoints; only the chat WebSocket is mocked.

- [x] slf-01: Signed-in user on the share-link URL: frame shareable_link_token equals the URL token, token is the user's DM token, token_type is not "link"
- [x] slf-02: Anonymous visitor on the share-link URL: shareable_link_token set, token empty, no token_type "link", mocked reply renders
- [x] slf-03: Signed-in user without ?token: no shareable_link_token key, token is the DM token, mocked reply renders

---

## Journey 98: Chat MCP Servers (17 checkpoints, 2 pending) — `journeys/98-chat-mcp-servers.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`, `app/google-oauth-callback/page.tsx`

Issue iblai-platform#2625, with the per-chat switch from #2725. The composer's "+" menu gains an MCP row after Memory with a count of the servers on for this chat; the row exists only while the agent uses at least one server, so an agent with none has no row at all. On desktop the row opens the MCP panel beside the menu, on phones as a page of the "+" bottom sheet. The panel lists only the servers the agent uses and gives each one switch, its on/off for this chat (the user's session preference; a server the organization requires shows a locked one). A per-user OAuth server the person has not signed in to shows its switch off, and turning it on opens the sign-in window, the first time after explaining whose account the sign-in becomes. Every admin test runs on its own fresh agent, creates a server and attaches it through the API (`ChatMcpMenuPage.createServer` / `attachServers`), and the `mcp` fixture deletes every server it created. The non-admin tests mock the server list and the agent's attachments, since a non-admin can neither create nor attach a server and a real sign-in cannot be completed here. The phone layout is the SDK's `max-width: 767px` media query, exercised with `page.setViewportSize`. chat-mcp-04 and chat-mcp-17 stay pending until the stg1 rerun after PR os#616 is green.

- [x] chat-mcp-01: Admin, on a fresh agent with one server created and attached by API, opens the composer's "+" menu and sees the MCP row (data-testid chat-mcp-button, accessible name exactly "MCP 1 on" with its badge, last after Memory, no trailing chevron like Memory); choosing it opens the MCP panel beside the menu (heading "MCP", the sentence "Switches here apply to this chat only, from your next message.", a Close icon button), and Close closes the panel and hands focus back to "+"
- [x] chat-mcp-02: Admin, on a fresh agent that uses no server, reloads behind the agent-settings and server-list answers, opens the "+" menu and finds no MCP row among its items (`expectRowAbsent`: the row is offered only while the agent has a connector on); after a server is created and attached by API and the app reloads, the row is there, last, named "MCP 1 on"
- [x] chat-mcp-03: Admin, on a fresh agent with two servers created by API and only one attached through the agent settings API (mcp_servers plus the mcp tool, as the MCP tab's switch sends): after a reload the panel lists exactly the attached server (mcp-server-row-{id}, its name, its switch for this chat on) and the unattached one is absent
- [ ] chat-mcp-04: The "+" menu's MCP row carries a count badge (composer-count-badge) of the servers on for this chat: "1" with one attached server on, gone (the row itself stays) once the admin switches it off for this chat from the panel, "1" again once it is switched back on _(pending: fixed after the stg1 run of 2026-10-31 in PR os#616; flip to covered once the rerun is green)_
- [x] chat-mcp-05: Admin switches an attached server off and back on for this chat from the panel; each switch saves the user's session preference (PUT mcp-servers/{id}/session-preference/ naming the open conversation) and its state survives a page reload and reopening the panel; switched off again, a new chat (New Chat) counts the server as on: its "+" row shows the badge "1" and the panel lists it
- [x] chat-mcp-06: A server created with user_can_disable false and attached to a fresh agent shows a lock (mcp-server-required-{id}) beside a disabled switch that stays checked, named "{name} is required by your organization"
- [x] chat-mcp-07: Non-admin, with no grant beyond chatting and the agent's use of one server mocked (server list and settings GET patched, with the attachments flagged readable, since a non-admin can neither create nor attach one), sees the MCP row in the "+" menu and opens the panel: the sentence, Close and that server's row, then Close
- [x] chat-mcp-08: Admin, on a fresh agent with one attached server: on desktop the MCP panel beside the "+" menu fits inside the viewport and is 448px (28rem) wide; on a phone viewport the "+" menu is a bottom sheet whose MCP row opens the same panel as a page of the sheet, with the heading and the sentence, which fits inside the viewport at 375x667 and 320x568, and whose Close returns to the sheet
- [x] chat-mcp-09: Keyboard only, on a fresh agent with one attached server: Enter on the composer's "+" opens its menu, End then Enter on the MCP row (the last one) closes the menu and moves focus onto the MCP panel, Tab reaches its Close button, and Escape closes the panel and puts focus back on "+"
- [x] chat-mcp-10: Non-admin, with the server list mocked to one per-user (auth_scope "user") OAuth server the agent uses (settings GET patched) and no connection or connected service: the "+" row is named exactly "MCP" with no badge (a server waiting for a sign-in is not counted); its switch shows off and enabled, named "{name} off: turn on to sign in"; turning it on the first time opens the "Sign in to {name}" explainer saying their own account will be used and "If no window opens, allow pop-ups for this site and try again.", and Continue opens a popup at the sign-in URL the connected-services start endpoint returned (mocked) while the switch shows on and locked; Escape and Close leave the panel open while that window is up; closing the window without signing in gives the switch back, off and enabled, within 30s; turning it on again opens the sign-in at once, with no explainer
- [x] chat-mcp-11: Non-admin, with the server list and connections mocked to one per-user OAuth server they have signed in to (connected services mocked empty): the "+" row's badge reads "1", and the server's switch is on for this chat and enabled, named "{name} on for this chat", with no sign-in prompt
- [x] chat-mcp-12: Non-admin, with the connected-services start endpoint mocked to answer 400 (no sign-in app for the organization): turning the server's switch on and pressing the explainer's Continue shows the notice "{name} isn't set up for sign-in yet. Ask your administrator." and the switch is back off and enabled
- [x] chat-mcp-13: On a fresh agent with one attached server (served as a settings row too, since the MCP row needs the attachment to resolve without the list): when the MCP-server list request fails the panel shows the alert "Failed to load connectors" with a Retry button; once the API recovers, Retry loads the list with that server's row and the alert goes away
- [x] chat-mcp-14: Non-admin opens the OAuth callback page with the connected-services callback mocked to answer 404 "Invalid state" (a used or unknown sign-in): the tab shows the alert "This sign-in link has expired or was already used. Close this tab and try again." and "You can close this tab.", not the raw "Invalid state" (that the tab no longer closes itself is unit-tested in app/google-oauth-callback/**tests**/page.test.tsx)
- [x] chat-mcp-15: Non-admin, with a per-user OAuth server mocked with no sign-in yet, turns its switch on: the sign-in window (the provider page answers with a redirect to the app's /google-oauth-callback/ page, whose callback request is mocked as a finished sign-in) posts back to the chat, the app stores the connection (POST mcp-server-connections/, mocked 201, after which the connections list and connected services carry it), the window closes itself, the toast "{name} connected successfully" shows, the switch is on for this chat, enabled and named "{name} on for this chat", and the "+" row's badge reads "1"
- [x] chat-mcp-16: Non-admin, with the server list mocked to an OAuth server whose auth_scope is "mentor" (a shared agent account) and no connection: its switch shows the plain per-chat state, on and enabled, named "{name} on for this chat", and no sign-in explainer is offered (shared sign-ins are made in agent settings)
- [ ] chat-mcp-17: Student (non-admin), with the server list, connections and connected services mocked to one signed-in per-user OAuth server the agent uses, and that mocked server's session-preference PUT answered as the backend would: switches it off for this chat (the save names the open conversation), closes the panel and sends a message, which goes out in that same conversation (its request carries the session id), shows as the user's message and gets the agent's reply (or its User Agreement); the "+" row then has no badge, and switching the server back on for this chat brings the badge "1" back _(pending: fixed after the stg1 run of 2026-10-31 in PR os#616; flip to covered once the rerun is green)_

---

## Journey 99: Discovery Audience and Public Catalog (4 checkpoints) — `journeys/99-discovery-audience-and-catalog.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/settings-tab.tsx`, `messages/en.json`

Issue #2788. Settings → Discovery: "Who Can Use This Agent?" (All Members / Admins Only), "List in Public Catalog" and "Allow Chat Without Signing In" map onto `mentor_visibility` and `allow_anonymous`. One throwaway agent (auto-deleted) is shared by the serial checkpoints.

- [x] dac-01: All six audience / List in Public Catalog / Allow Chat Without Signing In combinations save the mapped mentor_visibility and allow_anonymous, show the matching summary, and a reload restores the controls and summary
- [x] dac-02: Admins Only disables and clears List in Public Catalog; switching back to All Members lands with the catalog off
- [x] dac-03: Narrowing a publicly listed agent to Admins Only opens the "Limit this Agent to Administrators?" confirmation, and Cancel saves nothing
- [x] dac-04: The Discovery sub-tab never shows the tenant name or key

---

## Journey 100: Sidebar Logo Refresh After Upload (4 checkpoints) — `journeys/100-org-logo-refresh.spec.ts`

**Source files:** `components/logo.tsx`

Issue #2809. After a successful light logo upload the SDK stores `tenant_logo_version:<tenant>` in localStorage and the sidebar logo appends `?v=<version>` to `/api/core/orgs/<tenant>/logo/`, so it refreshes without a reload. The upload POST and the logo image are mocked (no tenant is changed); next/image's `/_next/image?url=` wrapper is decoded before asserting.

- [x] logo-01: With no stored logo version the sidebar logo requests the bare /api/core/orgs/<tenant>/logo/ URL with no ?v=
- [x] logo-02: A successful light logo upload (POST mocked) adds ?v=<stored version> to the sidebar logo URL with no reload, a second already-open tab updates too, and the version survives a reload
- [x] logo-03: A failed light logo upload leaves the sidebar logo on the bare URL and stores no version
- [x] logo-04: A dark logo upload leaves the sidebar logo on the bare URL and stores no version

---

## Journey 101: Create Agent Field Permissions (4 checkpoints) — `journeys/101-create-agent-field-permissions.spec.ts`

**Source files:** `components/modals/create-mentor-modal.tsx`

Issue iblai-platform#2766. Opening Create Agent asks the DM backend which fields of the form the caller may write (`GET <DM base>/v1/agents/settings/field-permissions`, header `iblai-org` = tenant key, answer `{ "<field>": { "write": boolean } }`). A field answered `write: false` is not rendered and not sent, a hidden field no longer counts toward the Next / Save gating, and a form with no writable prompt drops the Prompts tab and saves from the Settings tab. While the answer is unknown (403, 404, network error) every field is writable. The agent name is always shown and sent. cafp-01 runs against the real backend; cafp-02..04 mock only the field-permissions answer (the real one grants an admin everything) with `page.route`, registered before the dialog opens and removed in a `finally`, and every mocked absence is checked only after the name input is enabled, i.e. once the permissions settled. cafp-02 and cafp-03 each create one throwaway agent (registered by the page object for the run-level residue teardown, tracked with `MentorTracker`); they are not pinned to the default LLM since nothing chats with them. The create request is read through `CreateMentorPage.createRequestFields` (multipart part names).

- [x] cafp-01: Real backend: opening Create Agent issues the field-permissions GET at the DM root (not under /api/ai-mentor/) with `iblai-org` equal to the tenant key; the answer is 200 with a `{write: boolean}` entry per field; with the admin's default roles wizard step 1 shows the name, description and category and no Visibility field (a new agent is Admins Only, iblai-platform#2853)
- [x] cafp-02: Answer mocked with `mentor_visibility` write:false: step 1 shows name, description and category and no Visibility field; Next creates the agent and the `mentor-with-settings` POST has name and template parts but no `mentor_visibility` part
- [x] cafp-03: Answer mocked with `system_prompt`, `proactive_prompt` and `guided_prompt_instructions` write:false: step 1 still shows its fields, Next creates the agent and the POST has none of the three prompt parts
- [x] cafp-04: Answer mocked as 404 (older backend): the wizard fails open and shows every step 1 field and Next

---

## Journey 102: Retrieved Documents Preview (3 checkpoints) — `journeys/102-retrieved-documents-preview.spec.ts`

**Source files:** `middleware.ts`

Issue iblai-platform#2855. After an answer the chat lists its sources under "Retrieved Documents". The sources come from `GET **/clean-vector-results/**`, which the backend may answer empty for a throwaway agent, so every test creates its own agent and mocks that one request with `page.route` (`ChatPage.mockRetrievedDocuments`). A dataset file's DM media link 302s to an S3 presigned URL and CSP checks every redirect hop, so the OS `frame-src` must allow `https://*.s3.amazonaws.com`. The browser applies CSP before the request leaves, so rdp-01 frames a bucket URL whose response is stubbed (a real upload would wait on the backend's training queue); run it against a build with CSP enforced. It fails on the pre-fix `middleware.ts`. rdp-02 and rdp-03 check the SDK preview rules without depending on the external sites.

- [x] rdp-01: A dataset file on an `*.s3.amazonaws.com` URL opens in the preview dialog's frame, the frame shows the file's text, and no `frame-src` `securitypolicyviolation` fires
- [x] rdp-02: A web-page source's row shows an Open Page link (`href` = the page plus a text fragment, `target=_blank`, `rel` with noopener and noreferrer) and no preview toggle
- [x] rdp-03: A YouTube source's preview shows an iframe on `youtube-nocookie.com/embed/<id>` with `referrerpolicy=strict-origin-when-cross-origin` and no Open Page link

---

## Journey 103: Flagged Prompts for All Users (8 checkpoints) — `journeys/103-flagged-prompts-all-users.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/safety-tab.tsx`, `components/modals/edit-mentor-modal/tabs/safety-tab/flagged-prompts/*`

Issue iblai-platform#2885. Safety › View Flagged Prompts used to send `username=<admin>` as an exact filter, used `users/undefined/` in its path and never read `safety-logs`, so an admin only saw their own Moderation blocks. The Type select now has exactly Moderation (default) and Safety, one list at a time with plain server paging. The Moderation checkpoints use REAL blocks on iblai.org: the admin creates an agent (pinned to the cheap ibl.ai model) with a codeword Moderation prompt, then a second user and a guest chat with prompts that trip them, and the admin finds them in the dialog. iblai.org never writes Safety logs, so the Safety rows (fp-04, fp-06, fp-07) are `page.route` stubs of `GET safety-logs/`. Serial: one agent is shared by every test.

- [x] fp-01: Issue #2885: admin creates an agent, sets Who Can View to all members and guest chat on, then writes a codeword Moderation prompt and turns Moderation and Safety on
- [x] fp-02: Issue #2885: a second user and a guest (no sign-in) each send a codeword prompt on the admin's agent and get the blocked reply (real Moderation blocks)
- [x] fp-03: Issue #2885: View Flagged Prompts opens on Moderation and lists the other user's row and the guest's row ("Unknown User") from moderation-logs only (`page=1&page_size=5`); the Type select offers exactly Moderation and Safety; no request carries `username=` or `users/undefined`
- [x] fp-04: Issue #2885: (Safety list stubbed) switching Type to Safety requests only safety-logs and shows only the Safety row, changing the type clears the open detail, and switching back to Moderation shows only Moderation rows
- [x] fp-05: Issue #2885: after closing the dialog and a new block by another user, reopening it shows the new row with no wait (refetch on every open)
- [x] fp-06: Issue #2885: deleting a Safety row sends `DELETE .../safety-logs/<id>/` and the row disappears
- [x] fp-07: Issue #2885 (Safety list stubbed): paging within one type shows 5 rows then the rest, and page 2 requests `page=2&page_size=5` from that list only
- [x] fp-08: Issue #2885: deleting a real Moderation row sends `DELETE .../moderation-logs/<id>/` and the row disappears

---

## Journey 104: Blocked Message Shows a Block Notice (9 checkpoints) — `journeys/104-blocked-message-shows-saved-response.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/tabs/safety-tab.tsx`, `components/modals/edit-prompt-modal.tsx`, `components/chat/sdk-chat.tsx`

Issues iblai-platform#2883 and #3068. When moderation, the safety system or the privacy / health-information filters block a turn, the server sends one websocket error frame (`error`, `kind`, `target_system`, `reason`, `status_code` 400, no `eos`) and closes the socket. The chat shows a distinct notice row (`[data-testid="chat-block-notice"][data-blocked-by=moderation|safety|privacy|phi]`, `role="status"`) with the `error` text: no agent bubble, no toast, no model revert, the user's message stays, `reason` is never visible. A saved reply with `additional_kwargs.withheld_by: "safety_system"` reloads as the safety notice; `output_controls` stays an ordinary reply. Only the chat websocket (`chatPage.mockChatWebSocket()`, frames via `chatBlockFrame()`) and the session-history GET (`chatPage.mockSessionHistory()`) are mocked; sfr-01 saves the responses through the real Safety tab on a throwaway agent (tracked with `MentorTracker`) in its own group, so sfr-02 to sfr-09 run even when it fails. Needs the SDK `@iblai/web-utils` fix.

- [x] sfr-01: Admin saves a Moderation Response and a Safety Response on a new agent and the Safety tab shows both
- [x] sfr-02: A moderation block shows the Message Blocked by Safety Settings notice with the frame text; no agent bubble, toast or reason; the user's message stays
- [x] sfr-03: A safety block (list-wrapped error) shows the Reply Blocked by Safety Settings notice; no agent bubble, toast or reason
- [x] sfr-04: After a block the next message goes out on a new socket and is answered normally
- [x] sfr-05: A safety block arriving mid-stream removes the partial reply and shows the notice
- [x] sfr-06: A privacy block shows the Personal Information Detected notice; model kept, message stays, composer empty, no toast
- [x] sfr-07: A PHI block shows the Health Information Detected notice; model kept, message stays, composer empty, no toast
- [x] sfr-08: Two blocks in a row show two notices; the internal reason is never on the page
- [x] sfr-09: After a reload, a reply withheld_by safety_system shows as the safety notice and one withheld_by output_controls stays an ordinary agent reply

---

## Journey 105: Create Agent Wizard (7 checkpoints) — `journeys/105-create-agent-wizard.spec.ts`

**Source files:** `components/modals/create-agent-wizard-dialog.tsx`, `components/modals/create-mentor-modal.tsx`

Issue iblai-platform#2853. Create Agent is a wizard (the only create flow); Finish opens the new agent, there is no summary screen. Page objects: `page-objects/create-agent-wizard.page.ts` and `page-objects/create-mentor.page.ts`, whose `createWithName` / `openAndCreate` fill step 1, click Next and close the wizard so the new agent's chat is open. Agents are registered for the run-level residue teardown by id (`registerMentor(page, name, mentorId)`) and tracked for `afterAll`.

- [x] caw-01: Wizard happy path: Next gating, create stays on the page agent, skip LLM, save a prompt, skip Skills, Datasets and MCP, Finish opens the new agent whose Prompts tab holds the saved prompt
- [x] caw-02: A wizard-created agent is Admins Only with the public catalog, guest chat and featured switches off (Edit Agent > Settings > Discovery)
- [x] caw-03: Regression: the wizard's tabs edit the NEW agent (prompt saved there), not the agent the page is on
- [x] caw-04: Close on step 1 creates nothing and does not navigate; close after step 1 opens the new agent's chat
- [x] caw-05: Skip on every step, including the last, opens the new agent's chat
- [x] caw-06: No Back on step 2, Back from step 3 on, and Back returns to the previous step
- [x] caw-07: The Skills step (between Prompts and Datasets) shows the agent and available skills tabs and the last step says Finish; the step count follows the tabs the admin may use

## Journey 106: Assistant (14 checkpoints) — `journeys/106-master-agent.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`, `lib/constants.ts`, `app/platform/[tenantKey]/layout.tsx`, `app/platform/_components/app-layout.tsx`

A Bot button in the header (`Assistant`) opens the organization's main agent (its Default Agent, else the user's starred agent, else their most recently used one) in a column docked beside the page content, flush to the window's right edge under the nav bar; its left edge is a resize handle (width remembered in `ibl-master-agent-width`). The panel holds the existing `<agent-ai>` embed, pointed at this app's own embed route. Inside the embed, Full screen turns the panel into a centered popup over a dimmed page and Close chat hides it. The component ships in the SDK (`@iblai/iblai-js` 2.85.0). The Assistant is a frame on the app's own origin and shares the page's localStorage, so its chat saves its session under `session_id:framed`; ma-07 and ma-08 chat for real and pin that an agent embedded on another website (a different-origin parent) keeps `session_id` and that the panel never changes the page's saved conversation. ma-01..06 create nothing; ma-07 and ma-08 each create an agent pinned to ibl.ai Fast (the test account's starred agent can take minutes to start), reaped by the run's sweeper. ma-09..14 open the Assistant from every other page that shows the header and get a real reply there, one test per page (22 in all), sharing one ibl.ai Fast agent per worker made the Default Agent; pages that need an existing record (a notification, project or workflow) and the unlinked Job Scout and Profile pages are left out.

- [x] ma-01: The header shows an Assistant button (`aria-expanded` false)
- [x] ma-02: Tapping it opens the side panel, docked beside the page content (next sibling of main, flush right, under the nav bar, main ending where the panel starts), with the embed on `/platform/<tenant>/...` (`embed`, `show-close-button` and `allow-fullscreen` true); the embed's Full screen and Close chat buttons load
- [x] ma-03: Full screen turns the panel into a popup with the dimmed backdrop; Exit full screen returns to the side view and removes the backdrop
- [x] ma-04: Close chat hides the panel; tapping the header button shows it again in the side view with the embed frame present
- [x] ma-05: Tapping the header button while the panel is open hides it (`aria-expanded` false)
- [x] ma-06: Dragging the Resize Assistant separator 120px left widens the docked panel and narrows the page content by about 120px; the width is kept after closing and reopening
- [x] ma-07: On a new agent embedded on another website (the harness's `<agent-ai>` page, a different origin), a message gets a real reply; the chat is saved under `session_id` (no `session_id:framed`) and the conversation comes back after a reload
- [x] ma-08: With a new agent as the Default Agent, the page and the Assistant each get a real reply; the page keeps `session_id` and the Assistant `session_id:framed` after New chat, neither shows the other's message, and both conversations come back after a reload
- [x] ma-09: From Explore (the organization's and an agent's), the Assistant opens on the Default Agent and a message gets a real reply, without leaving the page
- [x] ma-10: From every organization Analytics tab (Overview, Users, Topics, Transcripts, Financial, Reports, Audit, Memory), the Assistant opens and a message gets a real reply, without leaving the page
- [x] ma-11: From every Analytics tab of an agent (same eight tabs), the Assistant opens and a message gets a real reply, without leaving the page
- [x] ma-12: From Notifications (the organization's and an agent's), the Assistant opens and a message gets a real reply, without leaving the page
- [x] ma-13: From Projects, the Assistant opens and a message gets a real reply, without leaving the page
- [x] ma-14: From Workflows, the Assistant opens and a message gets a real reply, without leaving the page

---

## Journey 107: Retry Only On The Newest Answer (1 checkpoints) — `journeys/107-retry-latest-answer.spec.ts`

**Source files:** `components/chat/index.tsx`

Issue iblai-platform#2975. "Retry for a new response" used to render on every answer; on an earlier one it re-asked the newest question and appended the reply at the end. It now renders only on the latest answer and re-sends the question that answer replied to as a new pair at the bottom (SDK `@iblai/iblai-js` 2.87.1). Real chat on a throwaway ibl.ai Fast agent, tracked with `MentorTracker`.

- [x] rla-01: With two Q/A pairs only one Retry button exists (on the newest answer); clicking it adds a new copy of the newest question and a new answer at the bottom, the first question is not re-asked, and only the newest answer then has Retry

---

## Journey 108: Agent Capabilities (11 checkpoints, 11 pending) — `journeys/108-agent-capabilities.spec.ts`

**Source files:** `components/modals/edit-mentor-modal/index.tsx`, `components/modals/edit-mentor-modal/tabs/datasets-tab/agent-datasets-tab.tsx`, `components/modals/edit-mentor-modal/tabs/grader-tab.tsx`, `components/modals/edit-mentor-modal/tabs/human-support-tab.tsx`, `components/modals/edit-mentor-modal/tabs/mcp-tab/index.tsx`, `components/modals/edit-mentor-modal/tabs/screenshare-tab.tsx`, `hooks/use-mentor-segments.ts`

Issue iblai-platform#2838. The Tools tab is gone; what an agent can do is a set of switches that each save one `capability_*` flag on the click: Settings > Capabilities > Agent Capabilities, the Grader tab (Grading and Lesson Completion), the Support tab, the Screen tab and the MCP tab's header switch (the connector list is inert while it is off). Runs serially on one agent the first test creates. Page objects: `page-objects/edit-mentor/capabilities.section.ts`, plus the Lesson Completion row on `grader.tab.ts` and the Advanced Document Search card on `datasets.tab.ts`.

- [ ] agc-01: A new agent's Edit Agent dialog has no Tools tab, in Setup or in Integrations _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 108 runs green)_
- [ ] agc-02: Settings > Capabilities opens on an Agent Capabilities block that is one flat list of five switches (Web Search, Image Generation, Video Generation, Code Interpreter, Plan, in that order) with no group headings and no Enhanced Document Retrieval _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 108 runs green)_
- [ ] agc-03: Turning Web Search on saves `capability_web_search` true in the settings PUT with a "Web Search turned on" toast; the state survives a reload; turning it off saves false and also survives a reload _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 108 runs green)_
- [ ] agc-04: Plan turns on and off from the same block, each saving `capability_subagents` _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 108 runs green)_
- [ ] agc-05: The Grader tab's Lesson Completion row saves `capability_lesson_completion` while Grading is off, and the Grading switch saves `capability_grading`; both survive a reload _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 108 runs green)_
- [ ] agc-06: The Support tab switch saves `capability_human_support` and survives a reload _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 108 runs green)_
- [ ] agc-07: The Screen tab switch saves `capability_screen_share` and survives a reload _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 108 runs green)_
- [ ] agc-08 (regression): An old link that opens Edit Agent on the removed Tools tab (`?modal=[{"name":"edit_mentor","tab":"tools"}]`) lands on the Settings tab, active with its panel shown, instead of a blank panel _(pending: not run yet; flip to covered once journey 108 runs green)_
- [ ] agc-09: A capability row's "More info about {name}" button shows its tooltip on hover (Web Search) and on keyboard focus (Plan), and the switch's accessible name is the capability label ("Web Search") — replaces tools-03 and tools-04 of the removed Tools tab _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 108 runs green)_
- [ ] agc-10: The MCP tab's header switch (`mcp-capability-toggle`, named "MCP") is off on a new agent with the connector list greyed; turning it on saves `tool_slugs` containing `mcp` with the toast "MCP turned on" and the list becomes usable; turning it off saves without `mcp` ("MCP turned off") and greys the list again _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 108 runs green)_
- [ ] agc-11: The Datasets tab shows an Enhanced Document Retrieval switch in a box under the info box and above the search row, named "Enhanced Document Retrieval"; turning it on saves `capability_advanced_document_search` and `enable_multi_query_rag` true in the same request with the toast "Enhanced Document Retrieval turned on", turning it off saves both false _(pending: in `@iblai/iblai-js` 3.0.0, which the app now uses; flip to covered once journey 108 runs green)_

---

## Journey 109: Your Activity (8 checkpoints) — `journeys/109-your-activity.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`

Issue iblai-platform#2765. A trophy button in the header, left of Incognito, opens the user's activity: their current chat streak in a ring beside their best one, and three numbers for the last 30 days (SDK `YourActivityButton`). Days come from llm-usage (`trace_name=chat`, one row per day); Messages and Tokens load on first open from every my-chat-history page and llm-usage (`total_tokens`). All requests are mocked so the streak and numbers are exact.

- [x] ya-01: Trophy button sits immediately left of Incognito, 40×40, 8px from it, top-aligned
- [x] ya-02: Trophy is named "Your Activity" and shows that tooltip on hover
- [x] ya-03: Opening it shows Current Streak ("16 Days", "Today Is Counted", marked Best with its tooltip) and Last 30 Days: Active Days "N / 30", Messages, Tokens, never a cost
- [x] ya-04: The 30-day numbers (my-chat-history pages, tokens) load only on first open with placeholders, and are instant on reopen
- [x] ya-05: A streak under the best shows "Best Streak N Days" beside it; with no streak running only the best shows, never "0 Days"
- [x] ya-06: Escape closes the panel and returns focus to the trophy; a click outside closes it
- [x] ya-07: No trophy when the user has no chat in the last 30 days
- [x] ya-08: Every visible button in the header row is the same distance from its neighbour

---

## Journey 110: Phone header and Account sheet (12 checkpoints) — `journeys/110-phone-header-account-sheet.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`

Issue iblai-platform#2765. Below 768px the header keeps only the sidebar button, model selector, agent picker and account picture; credits, Assistant and the bell moved into the Account bottom sheet. Counts that move daily are never asserted; pas-07, pas-08 and pas-09 skip (with a reason) on tenants without the Assistant, Admin switch or Credits row.

- [x] pas-01: At 390px the header holds Open sidebar, LLM Model Selector, the agent picker and the account picture, with no sideways scroll
- [x] pas-02: On a phone the notification bell, credit balance and Assistant buttons are gone from the header
- [x] pas-03: The picture opens the Account sheet (dialog named Account, no dropdown); Close and Escape close it
- [x] pas-04: View Profile closes the sheet and opens the profile modal
- [x] pas-05: Your Activity row opens the activity numbers inside the sheet; Back returns to Account
- [x] pas-06: Notifications row closes the sheet and opens the notifications page
- [x] pas-07: Assistant row closes the sheet and opens the Assistant panel (where the tenant shows it)
- [x] pas-08: User | Admin group switches both directions with aria-pressed, the sheet stays open, and the Credits row and model selector follow
- [x] pas-09: Credits row closes the sheet and opens a second sheet named Credits (paywalled tenants)
- [x] pas-10: Organizations, Help (new-tab link, absent when the organization hides it) and Log Out are in the sheet, Log Out last
- [x] pas-11: After every sheet or modal closes, body has no pointer-events none and no data-scroll-locked (asserted in pas-03 to pas-10)
- [x] pas-12: At 834px the picture opens the old dropdown (role menu) and there is no account-sheet

---

## Journey 111: Files from the Ephemeral Virtual Machine — Preview (7 checkpoints, 7 pending) — `journeys/111-vm-shared-file-previews.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`, `components/modals/edit-mentor-modal/tabs/sandbox-tab.tsx`, `app/api/html-preview/route.ts`, `lib/html-preview-frame.ts`, `lib/save-file.ts`, `middleware.ts` (the file viewer itself lives in the SDK, `packages/web-containers/src/components/canvas/`)

Issue iblai-platform#3000, live. Each test creates its own agent, selects the Ephemeral Virtual Machine in its Sandbox tab (read back after reopening the tab), allows package registries by API so the machine can install the Python package a file needs, switches the composer's Canvas tool off, and asks over a real chat turn for one file that the agent makes and shares from the machine: files the virtual machine shares reach the chat without the Canvas tool. Each prompt names the Python package that writes the file, because the backend stores a shared file whose bytes read as UTF-8 as a text artifact, and a pdf written by hand in plain text would open in the text editor. The Word and Excel previews read the file's bytes from storage, so they also need CORS on the media bucket. Page objects: the file viewer locators and `exportFromFileViewer()` on `page-objects/chat.page.ts`, `page-objects/edit-mentor/sandbox.tab.ts`.

- [ ] vmf-01: A one-page pdf (`e2e-report.pdf`, reportlab) opens in the file viewer with its name in the header and shows: drawn in the app (`binary-canvas-pdf-pages`, a page named "Page 1 of 1") when the media bucket lets the app read its bytes, framed (`binary-canvas-pdf`) from a storage link or a `blob:` of its bytes when it does not, with no preview error or no-preview message, and Export is enabled _(pending: needs the `@iblai/iblai-js` release that carries iblai/iblai-platform#3000; flip to covered once journey 111 runs green)_
- [ ] vmf-02: A Word document (`e2e-notes.docx`, python-docx) is drawn in the file viewer (`binary-canvas-docx`) showing its one paragraph, with no preview error or no-preview message; Export downloads `e2e-notes.docx` whose bytes start with `PK` _(pending: needs that SDK release and CORS on the media bucket; flip to covered once journey 111 runs green)_
- [ ] vmf-03: An Excel workbook (`e2e-fruit.xlsx`, openpyxl) shows its table (`binary-canvas-xlsx`) with a Fruit column header and an Apples cell, with no preview error or no-preview message; Export downloads `e2e-fruit.xlsx` whose bytes start with `PK` _(pending: needs that SDK release and CORS on the media bucket; flip to covered once journey 111 runs green)_
- [ ] vmf-04: An html file (`e2e-page.html`, given content) runs as a page: the viewer's frame (`binary-canvas-html`) loads the app's `/api/html-preview` page, and in the file's own page one frame further in the button's script changes the text from off to on; no preview error or no-preview message, and Export downloads `e2e-page.html` with the page's markup _(pending: needs that SDK release; flip to covered once journey 111 runs green)_
- [ ] vmf-05 (regression, user-reported): In each reply above the file viewer opens by itself with the shared file, never the text editor (the bug showed the file as a text document until the person closed and reopened the canvas), the reply has exactly one card (`canvas-message-preview`), all with the Canvas tool switched off before the message is sent _(pending: needs that SDK release; flip to covered once journey 111 runs green)_
- [ ] vmf-06: A Python file (`e2e-script.py`, given content) opens by itself in the code view (`binary-canvas-code`), not the editor, showing the comment line with its `#`, the indented line and the `__main__` line, with line numbers and no preview problem; the reply's card says "Python file"; Export downloads `e2e-script.py` with the script as written _(pending: needs that SDK release; flip to covered once journey 111 runs green)_
- [ ] vmf-07: The html file of vmf-04 shows Preview and Code tabs: Preview is selected first and the page runs; Code shows the page's source with a Copy button; Preview again shows the same running page, its text still on after the click _(pending: needs that SDK release; flip to covered once journey 111 runs green)_

---

## Journey 112: Certificate Pages (3 checkpoints) — `journeys/112-certificate-pages.spec.ts`

**Source files:** `app/certificates/[credential_id]/page.tsx`, `app/certificates/[credential_id]/opengraph-image.tsx`, `app/certificates/[credential_id]/twitter-image.tsx`, `app/credentials/[credential_id]/page.tsx`, `app/credentials/[credential_id]/opengraph-image.tsx`, `app/credentials/[credential_id]/twitter-image.tsx`, `app/platform/[tenantKey]/credentials/layout.tsx`, `app/platform/[tenantKey]/credentials/[credential_id]/page.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`, `components/certificates/public-certificate.tsx`, `components/certificates/public-certificate-page.tsx`, `lib/certificates.ts`, `lib/seo-certificate.ts`, `lib/certificate-social-image.tsx`, `providers/index.tsx`, `lib/config.ts`

A certificate earned on the platform has a page anyone with the link can open and verify, `/certificates/<id>` (alias `/credentials/<id>`), rendered by the SDK's `PublicCertificate` (`@iblai/iblai-js` web-containers) with the organisation logo, the course, signatories, a verify line and share links, plus Open Graph/Twitter metadata, a generated social image and JSON-LD for crawlers. The profile's Education > Credentials cards link to it; someone signed in here is taken to the same certificate inside the app, `/platform/<tenant>/credentials/<id>`, where Add to LinkedIn Profile is offered. Needs a certificate issued to the test account; without one the journey skips.

- [x] cpg-01: A profile Credentials card links to the certificate's page (/certificates/<id>); someone signed in who opens it is taken to the same certificate inside the app (/platform/<tenant>/credentials/<id>) with the Verified certificate badge, the tenant's platform name as "Issued by" and on the certificate (not when it is a generated 32-character key), an Add to LinkedIn Profile link and the app's navbar around it
- [x] cpg-02: A visitor gets the certificate as a page of its own (also at the /credentials/<id> alias, which keeps its own path): Verified certificate, the organisation logo on the certificate, Share on LinkedIn/Facebook/X links but no LinkedIn profile button, the verify line without its protocol, the course linked to its LMS (SkillsAI) page in a new tab, a canonical link to /certificates/<id>, an og:title naming the achievement and a 1200x630 PNG opengraph-image
- [x] cpg-03: An unknown or revoked certificate shows Certificate not found and carries a noindex robots tag

---

## Journey 120: Canvas Export in Embedded Frames (3 checkpoints) — `journeys/120-canvas-export-in-embedded-frames.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`, `app/platform/[tenantKey]/[mentorId]/mentor-page-content.tsx` (the export itself lives in the SDK: `beginFileSave` in web-containers `lib/file-save.ts`, used by the canvas exports)

Issue iblai-platform#2680. A frame whose `sandbox` lacks `allow-downloads` drops every download silently, so canvas Export said "Document exported" and no file arrived. The embedding page is served by `page.route` on the app's own origin with each sandbox, so the framed app keeps the test's sign-in; the document is put in the canvas with the chat's own artifact events. Each test accepts the file from the page or from a window it opened, since Chrome saves in a frame that allows downloads and Firefox and Safari use the window.

- [x] fde-01: Our launcher's sandbox (allow-downloads): Export as Markdown downloads the file with its text and says it was exported
- [x] fde-02: Without allow-downloads (our launcher before October 2026): PDF, Word and Markdown each download through a small window that closes on its own
- [x] fde-03: New windows stay sandboxed: nothing downloads and the app says downloads are (or may be) blocked, never "exported"

---

## Journey 116: Chat on Channels (14 checkpoints, 14 pending) — `journeys/116-chat-on-channels.spec.ts`

**Source files:** `lib/config.ts`, `components/chat/sdk-chat.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`

Issue iblai-platform#3072. The "Channels" row at the end of the composer's "+" menu (SDK `ComposerPlusMenu`, a submenu on a computer and a page of the bottom sheet on a phone): one app per channel where the signed-in user can also chat with the agent, from `GET /v1/agents/{agentId}/channels/links`. The old "Chat on" row under the welcome message is gone. A linked app opens the chat at once; any other opens the "Chat on {channel}" popup first, whose Channels link opens Profile on that tab. Absent while loading, on any error, without a usable link, in embed, on a project and for visitors who are not signed in; the links are asked for as the composer mounts, so every chat has it. Behind `NEXT_PUBLIC_ENABLE_AGENT_CHANNELS`. No real bot can be verified on staging, so only con-01 reads the real list (on a fresh agent it deletes); the rest answer it from `channels-mock`, built from the mocked agent channels as the backend builds it. `window.open` is recorded instead of opening a tab, and Open is never pressed for an `sms:` or `slack:` link. con-11 creates one agent that anyone can chat with and deletes it in afterAll. A real bot cannot be driven in CI, so the end-to-end pass stays with the #3077 manual steps 4 and 8.

- [ ] con-01: Flag on, real backend: a new agent with no channels asks for its links and its "+" menu has no Channels row _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_
- [ ] con-02 _(mocked dataset)_: Flag off: no Channels row and no links request, though the agent has a channel; turning the flag on shows it _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_
- [ ] con-03 _(mocked dataset)_: Channels is the last row of the "+" menu; a linked Telegram app shows its logo and name and opens the chat in a new tab with no popup, and the welcome screen has no Chat on row _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_
- [ ] con-04 _(mocked dataset)_: An app not yet linked opens the popup that says what to do after the menu closes; Cancel opens nothing and returns focus to "+", and Open in Telegram opens the chat _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_
- [ ] con-05 _(mocked dataset)_: The Channels link in the popup opens Profile on the Channels tab, and closing Profile or switching to another tab clears it from the address _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_
- [ ] con-06 _(mocked dataset)_: A channel without a chat link has no app in Channels, and the Channels row is gone when no channel has one _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_
- [ ] con-07 _(mocked dataset)_: A refused (403) or unknown agent (404) answer hides the Channels row with no toast _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_
- [ ] con-08 _(mocked dataset)_: SMS on a computer shows the number to text and only Close _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_
- [ ] con-09 _(mocked dataset)_: A `slack://` link says it opens the Slack app before opening, even when linked _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_
- [ ] con-10 _(mocked dataset)_: A non-admin user sees the Channels row and a linked app opens the chat the same way _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_
- [ ] con-11 _(mocked dataset)_: A visitor who is not signed in, on an agent anyone can chat with: no Channels row and no links request _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_
- [ ] con-12 _(mocked dataset)_: Embed: no Channels row and no links request _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_
- [ ] con-13 _(mocked dataset)_: Phone: the "+" sheet's Channels page lists the apps in order within the screen with nothing scrolling sideways, and SMS shows the number to text and offers Open in Messages _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_
- [ ] con-14 _(mocked dataset)_: Linking on Channels turns the app into a one-click link _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 116 runs green on it)_

---

## Journey 117: Spend-Limit Status and Expired Sign-In (4 checkpoints, 3 pending) — `journeys/117-spend-cap-status-sign-in.spec.ts`

**Source files:** `components/sign-in-again-prompt.tsx`, `lib/sign-in-again.ts`, `lib/host-session-refresh.ts`, `lib/handlers.ts`, `lib/utils.ts`, `lib/auth-recovery-lock.ts`, `lib/chat-auth-recovery.ts`, `providers/index.tsx`, `app/layout.tsx` (the status read itself lives in the SDK: `useSpendCapStatus` in web-containers, `getSpendCapStatus` in data-layer)

Issue iblai-platform#3074. The chat read the spend-limit status every 60 seconds; with a refused sign-in every read failed forever, and an embedded chat whose page never answered its request for new tokens left the user stuck with no way to sign in again. `page.clock` runs the minutes forward; the embedding page is served by `page.route` on the app's own origin.

- [ ] scs-01: Opening a chat reads the spend-limit status once; three minutes on the page clock read nothing more; a finished reply reads it once more _(pending: runs on @iblai/iblai-js 4.2.2, which carries iblai-platform#3074; flip to covered once journey 117 runs green)_
- [ ] scs-02: Embedded, with the status read refused (401) and a page that never answers: one status read, one request to the page for new tokens, then a "Sign In Again" dialog with one Sign In button after 10 seconds; three more minutes read nothing _(pending: runs on @iblai/iblai-js 4.2.2, which carries iblai-platform#3074; flip to covered once journey 117 runs green)_
- [ ] scs-03: With the status read failing as a 502, opening a chat reads it once and three minutes on the page clock make no retry _(pending: runs on @iblai/iblai-js 4.2.2, which carries iblai-platform#3074; flip to covered once journey 117 runs green)_
- [x] scs-04: After a minute on the page clock, hiding and showing the tab while offline reads no spend-limit status (not after the 3 second wait either); coming back online reads it exactly once, successfully, with no error logged _(issue iblai-platform#3147)_

---

## Journey 118: Chat maths while a reply streams (10 checkpoints) — `journeys/118-chat-math-streaming-telemetry.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

While an AI reply streams, a formula is cut at any character (`\df`, `\dfr`). The SDK's chat Markdown no longer reports those partial tokens to Sentry (`MarkdownLatexResidueError` / `MarkdownMathRenderError`), reasoning text never reports, and common model slips (double-escaped `\\(...\\)`, a `$` price inside a formula) are repaired and render as maths. The chat socket is mocked (no model quota) and Sentry envelope requests are intercepted locally.

- [x] cmst-01: A reply streamed in small chunks, cut inside `\[\displaystyle\dfrac{a}{b}\]` and `\(v=\dfrac{d}{t}\)` and with reasoning text streaming too, ends with both formulas rendered as maths (no KaTeX error, no raw LaTeX) and no Sentry report of MarkdownLatexResidueError or MarkdownMathRenderError, during or after the stream
- [x] cmst-02: A finished reply with a dollar price inside a formula (`\($1,080 \times 2\)`) and a double-escaped formula (`\\(\\dfrac{1}{2}\\)`) renders both as maths, the price shows $1,080 with no gap after the comma, no KaTeX error, and nothing is reported to Sentry
- [x] cmst-03: A finished reply with maths written without markers (`90^\circ`, `\uparrow` / `\downarrow`, `\lambda \approx`, `\left( … \right)`, commands in table cells) renders every formula as maths, shows no raw backslash command, and reports nothing to Sentry
- [x] cmst-04: Brackets that lost their backslash, `( \theta = 90^\circ )` and `[ \text{Revenue} = 5 \times 3 ]`, each render as one formula with no leftover brackets and no Sentry report
- [x] cmst-05: `#` and `\cdot` / `^\circ` inside `\text{}` render without a KaTeX error or Sentry report, and a lone `\text{Revenue}` in prose shows just its words
- [x] cmst-06: A code span (`\approx`), a Windows path (`C:\Users\to\file`) and ordinary parentheses `( page 4 )` stay literal with no formula and no Sentry report
- [x] cmst-07: An unknown command (`\notarealcommand`) stays as written, is not turned into a formula, and is still reported to Sentry
- [x] cmst-08: `$$` formulas written over several lines (closer followed by a full stop or words, closer on the formula's last line, prose before the opener) each render as maths with no raw `$$` and no Sentry report
- [x] A formula wider than the bubble scrolls inside it (desktop and 390px) and list markers show, also after a reload (#403)
- [x] LaTeX headings, lists, tables, code lines and dollar signs render with no raw code in one reply (#2441)

---

## Journey 114: Profile Channels (16 checkpoints, 16 pending) — `journeys/114-connected-apps.spec.ts`

**Source files:** `lib/config.ts`, `lib/mentor-segments.ts`, `components/modals/edit-mentor-modal/tabs/channels-tab.tsx`, `components/modals/edit-mentor-modal/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`

Issue iblai-platform#3010. The user page for linking a chat-app account to the platform account with the code an agent sent, and for unlinking; reached from the Channels item in the user menu (a row of the Account sheet on a phone) or through Profile. Behind `NEXT_PUBLIC_ENABLE_AGENT_CHANNELS`. The code endpoints are rate limited and never called for real, so every checkpoint that sends a code or shows linked accounts is mocked. capp-03 is red on staging until the RBAC seed gives members ChannelIdentities/list.

- [ ] capp-01: Flag on: the user menu lists Channels under Profile and opens it, in the Profile rail with the banner, the Link Account button and the real list _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-02: Flag off: no menu item and no Profile rail entry _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-03: A non-admin user reaches the page through Profile too _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-04 _(mocked dataset)_: In the Link Account dialog, Continue with an empty box says to enter the code and sends nothing _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-05 _(mocked dataset)_: A typed code shows in capitals and is sent without its spaces or the full stop copied after it _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-06 _(mocked dataset)_: A good code names channel, account and agent and Cancel links nothing _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-07 _(mocked dataset)_: Link Account links, toasts, closes the code dialog and shows the new row _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-08 _(mocked dataset)_: A refused code and too many tries show their sentences _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-09 _(mocked dataset)_: A refusal at redeem closes the confirm dialog and reopens the code dialog with the sentence under the field _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-10 _(mocked dataset)_: Linked accounts show as table rows with the app's logo and name, whole account ID, how long ago each was linked and the automatic-link sentence _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-11 _(mocked dataset)_: Unlink asks, deletes, drops the row and toasts _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-12 _(mocked dataset)_: A failed unlink says so inside the dialog and keeps the row _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-13 _(mocked dataset)_: A failed list shows the failed state, Try Again recovers and the Link Account dialog still works _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-14: Phone: the Account sheet's Channels row opens the page _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-15: Phone, flag off: no Channels pill in Profile and no row in the Account sheet _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_
- [ ] capp-16 _(mocked dataset)_: Closing the Link Account dialog clears what was typed _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 114 runs green on it)_

---

## Journey 115: Chat Approvals — Paused Turns and Approvals Tab (15 checkpoints, 15 pending) — `journeys/115-chat-approvals.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`, `components/modals/edit-mentor-modal/tabs/approvals-tab.tsx`, `hooks/use-mentor-segments.ts`, `lib/constants.ts` (the approval cards, the composer's Approvals control and the Approvals tab themselves live in the SDK)

Issue iblai-platform#3062 (backend iblai-dm-pro#3298, DM 6.6.0). A turn can pause for a tool approval or a question; the user answers in cards in the conversation and the turn resumes. Block A (hitl-01..03) is the agent's Approvals tab and needs no organization flag; each change is read back by API. Block B (hitl-04) patches the settings responses to show the composer's Approvals control gate. Block C (hitl-05..15) is live: each test creates its own agent with the Ephemeral Virtual Machine, puts it in Ask Me (Automatic allowed) by API and chats on ibl.ai Pro. The command prints a new random id (`cat /proc/sys/kernel/random/uuid`), so an id in the reply proves the command ran and a changed id proves it ran again; the turn is followed until it really ends, answering any further request the model makes. Besides Allow, Always Allow, Deny, a question, Stop, a reload and a draft, it sends messages in each mode: a chat switched to Automatic, an Automatic agent with a chat switched to Ask Me, a command pattern added in the tab, and an agent that locks Automatic; they run only where the organization has `ENABLE_CHAT_HUMAN_IN_THE_LOOP` on (off by default, agents on the graph runtime) and skip with that reason otherwise. Page objects: `page-objects/chat-approvals.page.ts`, `page-objects/edit-mentor/approvals.tab.ts`, `utils/chat-approvals-api.ts`.

- [ ] hitl-01: Issue iblai-platform#3062: on a new agent, the admin opens the Approvals tab (Policies) in the Edit Agent modal: the grey info box (data-testid="approvals-info-box") and the Approvals select (data-testid="approvals-mode-select") show Automatic; choosing Ask Me saves at once (the agent's settings read `tool_permission_mode` manual by API) and the tab shows Ask Me after the modal is closed and reopened _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_
- [ ] hitl-02: The Let Users Choose Automatic switch (data-testid="approvals-allow-user-change") is off on a new agent; after choosing Ask Me the help line under the mode says users can't switch a chat to Automatic; turning the switch on saves at once (`allow_user_tool_permission_change` true by API) and the help line then says they can _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_
- [ ] hitl-03: Allowed Without Asking: with the agent's Virtual Machine turned on by API, Add Action picks Save a File from the Action list and adds a `write_file` row that applies to "Any Use"; Add Action picks Run a Command with the command pattern `pytest *` and adds an `execute` row showing the pattern; both are saved in `tool_permission_rules` and nothing is added to `tool_permission_exempt_tools`; deleting the Save a File row (bin button named Delete) opens a Delete Action confirmation (`approvals-delete-modal`), and confirming (`approvals-delete-confirm`) removes it from the table and from the rules while the Run a Command row stays _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_
- [ ] hitl-04: Chat: the composer's Approvals control (data-testid="chat-approvals-button") is absent when the agent's settings report `human_in_the_loop_enabled` false and shown when they report true (the settings responses are patched, so no backend flag is needed), and choosing Ask Me then Automatic updates its accessible name (Approvals: Ask Me / Approvals: Automatic) _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_
- [ ] hitl-05: Live: on a new agent in Ask Me with the Ephemeral Virtual Machine and the composer's Approvals control reading Ask Me, asking for a command that prints a new random id (`cat /proc/sys/kernel/random/uuid`) pauses the turn with an approval card (data-testid="interrupt-cards") headed "needs your permission" that shows the exact command and an Always Allow this Command button; Allow lets it run (any further request in the turn is allowed too) and the reply holds a random id, which the agent can only know by running the command _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_
- [ ] hitl-06: Live: Always Allow this Command on the approval card lets the command run (the reply holds a random id); asking for the same command again in the same chat runs it without a card and the reply holds a different id, so it really ran again _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_
- [ ] hitl-07: Live: Deny on the approval card opens a message field (data-testid="interrupt-deny-message"); with a message typed, the confirm button (data-testid="interrupt-deny-confirm") sends the denial, the cards go away (any further request is denied too), and the turn ends with a reply that holds no random id, so the command never ran _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_
- [ ] hitl-08: Live: asking the agent to use `ask_user` for a colour (Teal, Amber or Violet) shows a question card (data-testid starting interrupt-question-); Send (data-testid="interrupt-send") is disabled until an option is picked, then sends the answer, the turn ends without another card and the reply names the picked colour and neither of the others _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_
- [ ] hitl-09: Live: while a command waits for approval the composer says the agent is waiting for an answer (data-testid="composer-awaiting-input"); the stop button cancels the waiting turn: the cards and that line go away and the composer can send again _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_
- [ ] hitl-10: Live: reloading the page while a command waits for approval brings the approval card back with the same command and the composer's waiting line, and Allow then finishes the turn with a reply that holds a random id _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; red on iblai.org until the backend fixes `GET /v1/sessions/<id>/interrupts`, which answers 500 for every session)_
- [ ] hitl-11: Live: while a command waits for approval, text typed in the composer stays (the draft is kept), Enter does not send it and the approval card stays _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_
- [ ] hitl-12: Live: on an Ask Me agent that lets users choose Automatic, the user switches the chat's Approvals control to Automatic before the first message; the command then runs without any card and the reply holds a random id _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_
- [ ] hitl-13: Live: on an Automatic agent that does not let users choose Automatic, the chat's control reads Automatic and the command runs without any card (the reply holds a random id); after the user switches the chat to Ask Me (always allowed, since it is stricter), the same command pauses with an approval card, and Allow runs it again with a different id _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_
- [ ] hitl-14: Live: on an Ask Me agent, the admin adds Run a Command with the pattern `cat /proc/sys/kernel/random/*` in the Approvals tab (saved in `tool_permission_rules`); in the chat the matching command runs without any card (the reply holds a random id), while a different command (`echo <marker>`) still pauses with an approval card _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_
- [ ] hitl-15: Live: on an Ask Me agent that does not let users choose Automatic, the chat's Automatic option (data-testid="chat-approvals-option-auto") is locked (aria-disabled) with the reason This agent always asks first, picking it leaves the chat on Ask Me, and the approval card offers no Always Allow button _(pending: runs on @iblai/iblai-js 4.3.0, the release that carries iblai/iblai-platform#3062, and needs DM 6.6.0; flip to covered once journey 115 runs green)_

---

## Journey 119: Chat Connection Drop (3 checkpoints) — `journeys/119-chat-connection-drop.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/page.tsx`

Issue iblai-platform#3106 (SDK `use-chat-v2.ts`, `@iblai/iblai-js` 4.3.2). The chat socket is mocked with `ChatPage.mockChatWebSocket()` (`page.routeWebSocket`); `close({code: 1011})` and `connectionCount()` drive and observe the drops. A mocked server close reaches the page as a `close` event only, so the SDK's `[ws-error]` warning (logged from the socket `error` event) cannot be provoked here; ccd-03 asserts the absence of errors and of the toast instead. The reconnect on `visibilitychange` / `online` and the offline / zero-count time-tracking skip are not covered (the latter needs an anonymous embed).

- [x] ccd-01: A drop while an answer streams keeps the partial answer and shows the "Connection lost. Send your message again." toast
- [x] ccd-02: After that drop the composer is free; the next message opens a new socket and its answer renders (not refused as busy)
- [x] ccd-03: An idle drop shows no toast and logs no `[ws-error]` / `[ws-close]` console error; the next send opens a new socket and its answer renders
- [x] ccd-04: A chat message the server fails on is never written to the console log, which goes to Sentry (iblai-platform#3075, `@iblai/iblai-js` 4.4.0)

**Desktop-only, not reachable from web e2e:** `lib/tauri-command-errors.ts` (`isUnsupportedCommand`, used by save-file, use-model-download, use-tauri-offline, use-opencode-learner and coding-mode-button) only runs inside the Tauri desktop app. It is covered by its vitest unit tests; the Tauri suite (`e2e-tauri/`) is the place for an end-to-end checkpoint.

---

## Journey 113: Chat Error Logs Never Carry The Conversation (1 checkpoints, 1 pending) — `journeys/113-chat-error-logs-never-leak-conversation.spec.ts`

**Source files:** `lib/handlers.ts`, `providers/index.tsx`

The app forwards `console.error` to Sentry, and the SDK's chat socket used to log the last message it sent, so a user's message and the host page's HTML reached the error tracker on every chat error (iblai-platform#3075). The SDK now logs only a summary (ids, lengths). Runs over the mocked chat socket, so no chat quota is spent.

- [ ] cel-01: A chat turn that streams a reply, then errors and closes (mocked socket, prompt and host page content on the wire) logs error messages to the console, and none of them hold the user's message, the reply or the host page's content (iblai-platform#3075) _(pending: flip to covered once journey 113 runs green)_

---

## Journey 121: Agent Monetization (18 checkpoints, 18 pending) — `journeys/121-agent-monetization.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/_components/monetization-wrapper/index.tsx`, `app/platform/_components/app-layout.tsx`, `hooks/monetization/access-gate.ts`, `hooks/monetization/use-monetization-check.ts`, `providers/index.tsx`, `components/modals/edit-mentor-modal/tabs/spend-caps-tab.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/index.tsx` (the plans dialog, Purchases and Monetization views live in the SDK: `packages/web-containers/src/components/modals/paywall-modal.tsx`, `profile/purchases/` and `profile/monetization/`)

Selling an agent, from both sides, all against mocks from `e2e/utils/monetization-mock.ts`. The local app talks to the production backend, so every test first registers `guardBillingWrites`, which aborts any billing or Stripe Connect request other than a GET; the access check, checkout, Stripe Connect status and onboarding, the agent's paywall and prices, the paywalled items and the buyer's subscriptions are answered from per-test state, and Stripe Checkout is a stub page. The seller tests use the agent the account lands on and never create one. The purchase-return tests use only the signed-in user's own email and abort and count any sign-out request. Skips: the whole journey unless the tenant sells (`enable_monetization` from `current_tenant`, else the tenant's `tenants` entry; off on the CI tenant); the Edit Agent tests without admin access, a Billing tab or the `#can_sell_items` permission; the Account tests when Account has no Monetization tab.

- [ ] mon-01: An agent sold at one price (access check mocked as a 402 with that price) opens its plans dialog on load, named after the price (E2E Starter) and described as "Get access to" and the agent's name, showing $12.50/month, Secure checkout and an enabled Pay button _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-02: An agent sold at two prices opens "Choose your plan" with a card per price (its name, $12.50/month or $120.50/year, and the first card's "This includes:" feature) and a Pay button on each _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-03: Closing the plans dialog (Escape) leaves a banner across the top, "Get access to start chatting with" and the agent's name (after the credits banner, when it shows, is closed), whose Purchase Now reopens the dialog _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-04: Pay shows a disabled Redirecting... while checkout answers, posts the price id to the agent's checkout endpoint (`/api/billing/platforms/<tenant>/items/mentor/<agent>/checkout/`) with this agent page as both `success_url` and `cancel_url`, and leaves for the Stripe Checkout URL it answers (a stub page) _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-05: A checkout that fails (500) shows the toast "Couldn't start checkout. Try again.", keeps the dialog open on the agent page and Pay enabled again _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-06: A checkout refused because the user already has access (400 naming the subscription) shows "You already have access to this agent." instead of the generic error, with Pay enabled again _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-07: An agent the user may use (access check 200, `has_access` true) shows no plans dialog, no banner and no Purchase Now _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-08: A refusal with nothing to buy (402 with no prices) shows no paywall either _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-09: Back from buying (`?email=<own email>&platform_key=<tenant>&subscription_id=sub_e2e`, access granted) the toast says "You now have access to" and the agent's name, the three params leave the address, the page stays on the agent, no sign-out request is made (any is aborted and counted) and the user is still signed in _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-10: A link with the user's own email but no `subscription_id` only takes the params out of the address: no purchase toast, no sign-out request, still signed in _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-11: Profile > Purchases (`my-subscriptions` mocked) lists the bought agent (1 purchase): its name, Agent, Active, "E2E Starter — $12.50/month", renewal and start dates; opening it shows its details (price, Renews On, Subscribed Since, Cancel Subscription) and Back returns to the list _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-12: Admin who owns the organization's Stripe, not connected: Edit Agent > Billing > Monetization shows the connect card (`item-monetization-connect-stripe`) with Sell Access to this Agent, the connect-first line, Not Configured and an enabled Configure Stripe (not clicked), and no selling controls _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-13: Admin who does not own it is told "Stripe isn't connected for this organization yet. Ask your organization's owner to connect it.", with no Configure Stripe and no selling controls _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-14: Configure Stripe (onboarding mocked to send the browser straight back to its `return_url`, status switched to ready) reloads on Edit Agent > Billing > Monetization with the toast "Stripe is connected. Set a price to start selling.", `stripe_return` gone from the address and the selling controls shown; the onboarding request sends this page plus `stripe_return=1` as `return_url` and `refresh_url`, and `business_type` company _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-15: First price: Sell Access is locked ("Add a price to start selling.") until a price exists; the Add Price form (Monthly, default name Monthly plan, a note that adding turns Sell Access on) creates E2E Starter at $12.50/month, toasts Selling is on and Price created, turns Sell Access on and shows the checkout link ending `/buy/<paywall id>` with Copy Checkout Link; turning Sell Access off toasts Selling is off; the writes are PUT paywall (`is_enabled` true), POST price, PUT paywall (`is_enabled` false) _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-16: Deleting the last price of an agent on sale turns Sell Access off and locks it, shows the Add Price form and says "Sell Access was turned off because there's no price left. Add a price to sell again." (no Price deleted toast); the writes are DELETE price, then PUT paywall with `is_enabled` false _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-17: Account > Monetization through `?profileTab=monetization` (the link Stripe returns to) opens on Monetization; with Stripe ready it shows Configured, the charges and payouts line, Stripe Dashboard (not clicked) and Configured Items listing the agent (1 price, Active); opening it shows Sell Access on and the checkout link, and Back returns to the list _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_
- [ ] mon-18: Account > Monetization without Stripe shows Not Configured, "Connect a Stripe account to enable monetization features.", an enabled Configure Stripe (not clicked) and "Connect Stripe first to configure paywalls.", with no Configured Items _(pending: written against @iblai/iblai-js 4.7.0; flip to covered once journey 121 runs green on a tenant that sells)_

---

## Journey 122: Agent Panels (12 checkpoints) — `journeys/122-agent-panels.spec.ts`

**Source files:** `lib/agent-panels.ts`, `hooks/use-agent-panels.ts`, `hooks/use-agent-directory.ts`, `components/chat/agent-panels.tsx`, `components/chat/agent-panel.tsx`, `components/chat/agent-avatar.tsx`, `components/chat/agent-panel-dock.tsx`, `components/chat/agent-panel-picker.tsx`, `app/platform/[tenantKey]/[mentorId]/mentor-page-content.tsx`, `providers/index.tsx`, `messages/en.json`

More than one agent on screen at once. The agent in the URL is the main window — leftmost, never closed, and the only one the address bar names; other agents open beside it as panels. A panel is the app's own chat embedded rather than a second `<Chat>`, because the SDK chat reads its session from one place in the store. That frame reads a different session map from its host (`session_id:framed` vs `session_id`), which is why maximizing has to carry each agent's conversation across — pn-05 pins it.

- [x] pn-01: The chat offers to open another agent beside the one in the URL, from the dock
- [x] pn-02: The picker leaves out the agent already in the URL — its conversation is keyed by agent, so a second view would be one thread twice
- [x] pn-03: An opened agent appears beside the main window as the app's own chat embedded, and is still there after a reload
- [x] pn-04: Minimizing parks an agent in the dock with its frame still loaded, and restoring brings it back; only Close ends a conversation
- [x] pn-05: Maximizing a panel gives it the URL, demotes the old main window into its slot, and carries each conversation into the session map its new home reads
- [x] pn-06: Closing an agent removes its panel and forgets it
- [x] pn-07: A phone-width window shows the main window alone and parks the rest in the dock; widening brings them back
- [x] pn-08: On a window with no row at all — a phone — a parked agent takes the main window; where there is a row it is restored into it, raised above the others
- [x] pn-09: A panel's address says it is one, and the app skips the agent's own CSS and JavaScript there — an embed runs them because it is a host page's frame, while a panel is this page's own, signed in as this person
- [x] pn-10: An agent displaced from a full row keeps its place rather than being parked, so widening the window brings it back
- [x] pn-11: An agent demoted by a maximize on a phone keeps a slot as soon as the window is wide enough for a row
- [x] pn-12: A refused agent list says it could not load rather than that there are no agents to open

## Journey 123: Time tracking offline and on failure (2 checkpoints) — `journeys/123-time-tracking-offline.spec.ts`

**Source files:** `hooks/use-mentor-time-tracking.tsx`, `providers/index.tsx` (the tracker itself lives in the SDK)

Issue iblai-platform#3119. The app sends time spent on a page every 30 seconds. Offline nothing is sent: the time waits in localStorage (`time_tracking_pending:<user>`) and one request carries the sum with the original timestamp when the browser is back online. A refused send (502) keeps the time and the retry carries it. Real 30-second intervals are waited out (faking the page clock would freeze the app's own timers); the endpoint is answered locally.

- [x] tto-01: Offline for two 30-second tracking intervals: no time update request is sent and the time is kept in localStorage; back online, exactly one request carries the summed count and the original timestamp
- [x] tto-02: A time update answered with a 502 keeps the time (still pending) and the next send carries it with the original timestamp, after which nothing is left pending

---

## Journey 124: Modal Link Access (19 checkpoints, 19 covered) — `journeys/124-modal-link-access.spec.ts`

**Source files:** `hooks/use-modal-link-access.ts`, `hooks/use-admin-entry-access.ts`, `hooks/user-navigate.ts`, `features/rbac/rbac-slice.ts`, `providers/index.tsx`, `hooks/use-mentor-segments.ts`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`

A `?modal=` link opens a window only when the check that shows its normal entry point passes (iblai-platform#3133). Refused entries leave the URL (other params kept) with no toast. An admin in User view counts as non-admin; the switch is Redux-only, so those links are opened in-app (history.pushState + popstate) and the switch is restored in a `finally`. mla-11 holds the platform permissions request open with page.route (needs RBAC on, otherwise no such request exists and the premise assertion fails); mla-12..15 run on the non-admin's default agent with its mentor settings and mentor-scoped permissions responses mocked (LLM and Prompts grants, or view_analytics only), so they do not depend on any account's real grants; mla-16/17 stay client-side because a reload resets User view.

- [x] mla-01: A non-admin opening a link for each of invite_user, create_mentor, settings, edit_mentor and add_prompt sees no window, `modal` is removed from the URL, other query params stay and no error toast shows (iblai-platform#3133)
- [x] mla-02: A non-admin opening edit_mentor links for the settings, prompts and llm tabs sees no Edit Agent window and `modal` is removed from the URL
- [x] mla-03: A non-admin opening a stack of no_mentor_selected and invite_user gets the No Agent Selected window, no invite window, only no_mentor_selected left in the URL and other params kept
- [x] mla-04: After a refused link is rewritten, browser Back returns to the page before it and Forward to the clean URL, and neither reopens a window
- [x] mla-05: An admin opening invite_user, create_mentor and settings links gets each link's own window with its content (Invite Users, Create Agent with the name field, the My Agents list), with the link and other params kept in the URL
- [x] mla-06: An admin opening edit_mentor links for the settings, prompts and llm tabs gets Edit Agent open on that tab's panel
- [x] mla-07: An admin opening a stack of an unknown name and create_mentor gets the Create Agent window and only the unknown entry leaves the URL, other params kept
- [x] mla-08: An admin in User view opening the four links in-app gets no window and `modal` leaves the URL (other params kept); back in Admin view the same four links open
- [x] mla-09: An admin clicking New Agent, My Agents and Invites in the sidebar still opens each window, with its own entry in the URL (windows the app opens itself are not re-checked)
- [x] mla-10: A link with an unknown modal name opens nothing and `modal` leaves the URL, other params kept, for a non-admin and an admin
- [x] mla-11: A non-admin whose platform permissions are still pending (RBAC on, request held) opening a stack of no_mentor_selected and invite_user sees no window and keeps both entries in the URL; once the permissions arrive the No Agent Selected window opens, no invite window shows and only no_mentor_selected is left. On a tenant whose metadata says it has an active mentor domain (tenants list rewritten), where the provider never asks, the app sends the platform permissions request itself: an answer granting can_invite opens the Invites window, an answer without it or an HTTP 500 refuses invite_user (leaves the URL, other params kept, no hang); each asserts the app sent the request (needs RBAC enabled)
- [x] mla-12: A non-admin opening an edit_mentor link for the llm tab, on an agent whose Edit Agent menu shows LLM, gets Edit Agent open on the LLM panel with other params kept
- [x] mla-13: A non-admin opening an edit_mentor link for a tab their Edit Agent menu does not show (audit_log, api) on an agent where other tabs show sees no window and `modal` leaves the URL
- [x] mla-14: A non-admin opening add_prompt on an agent whose menu shows Prompts keeps add_prompt in the URL (the unknown entry of the stack leaves) and gets the Add New Prompt window in a stack with the Prompts tab
- [x] mla-15: A non-admin whose only agent grant is view_analytics (mentor-scoped RBAC response rewritten) opening edit_mentor with no tab or with tab=analytics sees no Edit Agent window and `modal` leaves the URL
- [x] mla-16: An admin who opens New Agent from the sidebar, closes it and switches the header to User view (no reload) gets no window and no `modal` in the URL on browser Back or Forward; Admin view is restored afterwards
- [x] mla-17: An admin who switches to User view and back to Admin view can still open New Agent from the sidebar, with create_mentor in the URL
- [x] mla-18: A non-admin granted Prompts but without write access to suggested prompts opening add_prompt (beside the Prompts tab) gets no Add New Prompt window and add_prompt leaves the URL while Edit Agent opens
- [x] mla-19: A non-admin granted LLM and Prompts but not Settings opening edit_mentor with no tab, or a tab name that no longer exists (tools), gets no Edit Agent window and `modal` leaves the URL; granted Settings too, the tools link opens Edit Agent on the Settings panel and stays in the URL

---

## Journey 125: Organization Channel Accounts (26 checkpoints, 26 pending) — `journeys/125-organization-channel-bots.spec.ts`

**Source files:** `lib/config.ts`, `lib/mentor-segments.ts`, `components/modals/edit-mentor-modal/tabs/channels-tab.tsx`, `components/modals/edit-mentor-modal/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`

Issue iblai-platform#3007. Admins add, rename and delete the channel accounts (the chat app accounts on Microsoft Teams, Telegram, WhatsApp, Slack and Twilio SMS that users message to reach an agent), in Organization settings > Integrations > Channels (SDK `ChannelsTab`). Behind `NEXT_PUBLIC_ENABLE_AGENT_CHANNELS`, which every test turns on or off for its own page. Real backend saves made-up values as Not Verified; every Verified state is a mocked dataset. Each test removes its own stamped channel accounts through the API. Microsoft Teams, WhatsApp, Slack and Twilio SMS accounts are also added for real (chb-19, chb-20, chb-23, chb-24); chb-23 and chb-24 delete theirs through the page.

- [ ] chb-01: Admin sees Channels right after Network in Integrations, with its description, the banner and Add Channel Account _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-02: Admin sees no Channels entry while the feature is off _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-03: Admin adds a Telegram account from the catalog and it is kept Not Verified _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-04: Admin gets a sentence under the field and no request for a bad form _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-05: Admin renames a Not Verified channel account and only the name and an empty value are sent _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-06: Admin cannot add a second channel account with the same name on the same channel _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-07: Admin deletes a channel account after confirming and the row goes _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-08 _(mocked dataset)_: Admin sees the channel of each channel account with its logo, Verified and Not Verified, and pages past ten channel accounts _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-09 _(mocked dataset)_: Admin sees the empty state when there are no channel accounts _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-10 _(mocked dataset)_: Admin recovers a failed list with Try Again _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-11 _(mocked dataset)_: Admin without permission sees only the permission sentence _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-12 _(mocked dataset)_: The catalog decides which channels and fields the form offers _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-13 _(mocked dataset)_: Admin saves a Verified WhatsApp account and copies its webhook URL and verify token _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-14 _(mocked dataset)_: Admin saves a Verified channel account and it is checked again: unchanged it sends an empty value, renamed the name and an empty value _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-15 _(mocked dataset)_: Admin changes one field of a Verified channel account and only that field is sent _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-16 _(mocked dataset)_: Admin refused the hidden values loses Copy and sees one permission sentence _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-17 _(mocked dataset)_: Admin is told an agent still uses the channel account when delete is refused _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-18: Non-admin has no way to Channels while the feature is on _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-19: Admin adds a Microsoft Teams account with the fields the catalog lists and it is kept Not Verified _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-20: Admin adds a WhatsApp account with our steps and its Edit Channel Account form shows the webhook URL the save returned _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-21 _(mocked dataset)_: Admin reveals a saved secret with its eye, and a refused read removes the eye with one sentence _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-22 _(mocked dataset)_: Admin choosing Telegram sees Access Token and our steps, and Bot Token nowhere in the form _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-23: Admin adds a Slack account with our steps for the fields the catalog lists, it is kept Not Verified with its Webhook URL, and deletes it _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-24: Admin adds a Twilio SMS account with our steps for the fields the catalog lists, it is kept Not Verified with its Webhook URL, and deletes it _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-25 _(mocked dataset)_: Admin turns channels off for all agents after confirming, and back on without a question _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_
- [ ] chb-26 _(mocked dataset)_: A user the setting refuses sees no Channels for All Agents switch in the banner _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 125 runs green on it)_

---

## Journey 126: Agent Channels Tab (47 checkpoints, 47 pending) — `journeys/126-agent-channels-tab.spec.ts`

**Source files:** `lib/config.ts`, `lib/mentor-segments.ts`, `hooks/use-hydrate-mentor-rbac.ts`, `components/modals/edit-mentor-modal/tabs/channels-tab.tsx`, `components/modals/edit-mentor-modal/index.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/nav-bar/user-profile.tsx`, `app/platform/[tenantKey]/[mentorId]/_components/app-sidebar/index.tsx`

Issues iblai-platform#3008 and #3009. Edit Agent > Integrations > Channels: a table with one row per available channel (Channel, Channel Account, Who Can Message), a switch that connects in the same click, a gear for "Configure {channel}" (channel account, address, who can message, Connection, and tabs for Allowed Users and Link Requests), and Manage Channel Accounts for people who may list the organization's channel accounts. ach-32 to ach-35 show what the agent's owner who is not an admin sees (locked switches, no Manage Channel Accounts, a form that keeps the channel account locked and does not offer Anyone) from the admin session, with RBAC forced on and the owner's permission answers mocked: they cover the tab's content, not how an owner reaches it. ach-36 runs in the real non-admin session, with the owner's permission answers mocked, and proves the app's own gate lets that person in through the `/mentors/{id}/channels/` grant. Behind `NEXT_PUBLIC_ENABLE_AGENT_CHANNELS`. Real checkpoints use one fresh agent and one made-up Not Verified Telegram account per worker, removed in afterAll (channel disconnected first); the rest run on a mocked dataset, which also answers the lookup that turns the usernames in Allowed Users and the Linked view into a name (ach-25, ach-38) and what the profile viewer reads when a name is clicked (ach-39), so no made-up username reaches the backend. ach-08 runs in the real non-admin session too, with the agent's settings and grants mocked so that Edit Agent opens on LLM: the link to Channels is refused for the missing grant alone.

- [ ] ach-01: Admin opens Edit Agent Integrations, sees Channels with its description, and one row per available channel with its logo, every switch off and Manage Channel Accounts _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-02: With the flag off, Edit Agent has no Channels tab and a link to it opens Settings _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-03: Turning Telegram on while its only channel account is Not Verified opens Edit Channel Account for it in place and sends nothing _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-04: A connected channel whose channel account is Not Verified reads off with the red line, and turning it on opens Edit Channel Account with no request _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-05: Configure with Only Users You Allow sends only `dm_policy`, stays open on Allowed Users; the dropdown lists Anyone as selectable _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-06: Admin adds a Telegram user id, sees it listed, is told a repeat is already on the list and a malformed id is wrong, then removes it _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-07: Admin disconnects Telegram through the Connection row and the row is Not Set Up again without a gear _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-08: With the flag on, a non-admin without the channels grant has no Channels tab in Edit Agent, and a link to it opens no window _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-10 _(mocked dataset)_: With one ready channel account the switch connects in the same click and the row says which channel account and who can message _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-11 _(mocked dataset)_: Switching a connected channel off then on sends PATCH enabled false then true with their toasts _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-12 _(mocked dataset)_: With no channel account the switch opens Add Channel Account in place with the channel locked and the agent name prefilled, and a Verified save connects the channel _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-13 _(mocked dataset)_: WhatsApp opens Connect with its Phone Number ID label, a blank one shows its sentence, and the typed address is sent _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-14 _(mocked dataset)_: WhatsApp shows the address sentence when the server refuses the address _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-15 _(mocked dataset)_: When the only channel account is used by another agent the switch opens Add Channel Account with the notice naming that channel account _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-16 _(mocked dataset)_: The Connect form lists only the channel accounts of its own channel with no address field, shows the sentence and Add Channel Account for a taken one, and choosing a free one connects _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-17 _(mocked dataset)_: The Who Can Message cell follows the saved policy: pairing, allowlist and anyone _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-18 _(mocked dataset)_: A channel saved as Anyone that now behaves as link-first says so in its row and in its form _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-19 _(mocked dataset)_: A Not Verified channel account shows the red line and reads off, and turning an off channel on opens Edit Channel Account with no PATCH _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-20 _(mocked dataset)_: Link Requests lists waiting users with Expires and Dismiss, an expired one reads Expired without them, and Dismiss removes the row _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-21 _(mocked dataset)_: Dismissing a request that was already used shows that it was already used or has expired _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-22 _(mocked dataset)_: The status box asks for each status and shows Nothing here yet when a status has no rows _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-23 _(mocked dataset)_: There is no tab strip, Link Requests or Allowed Users while the saved policy is Anyone _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-24 _(mocked dataset)_: Allowed Users is absent while the saved policy is link-first and is selected, with its box focused, once Only Users You Allow is saved _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-25 _(mocked dataset)_: Allowed Users rows show how each user got on the list, naming whoever added or linked them, by username when their name cannot be read _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-26 _(mocked dataset)_: Allowed Users shows ten users a page and moves to the next page _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-27 _(mocked dataset)_: When the tab cannot load it says so and Try Again brings the table back _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-28 _(mocked dataset)_: A 403 on the tab reads that the admin may not manage this agent channels _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-29 _(mocked dataset)_: When no channel is available the tab says so _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-30 _(mocked dataset)_: When the server refuses Anyone on an agent whose settings allow guests, the confirm opens instead of an error, and Cancel leaves the form as it was _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-31 _(mocked dataset)_: Manage Channel Accounts opens the Channel Accounts dialog with the organization channel accounts and no Channels for All Agents switch, and one this agent uses cannot be deleted from it _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-32 _(mocked dataset)_: An agent owner without the routing permission sees every channel, locked switches say why, there is no Manage Channel Accounts and no channel account is read _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-33 _(mocked dataset)_: An agent owner turning a connected channel off is asked first, and it then stays locked off _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-34 _(mocked dataset)_: An agent owner has the channel account locked in the form, is not offered Anyone, and can still choose who may message _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-35 _(mocked dataset)_: An agent owner disconnecting a channel is told that only an organization admin can connect it again, and the row is then locked _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-36: A non-admin who owns the agent opens Edit Agent and reaches Channels through the `/mentors/{id}/channels/` grant, sees locked off switches and no Manage Channel Accounts (mocked dataset) _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it.)_
- [ ] ach-37 _(mocked dataset)_: Saving Anyone on an agent that does not allow chat without signing in asks first, Cancel changes nothing, and Continue turns the setting on and then saves the channel _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-38 _(mocked dataset)_: The Linked view of Link Requests leads with a User column that names who linked, as a link and looked up only in that view, and shows a dash when the allow list has no pairing entry _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-39 _(mocked dataset)_: The name of a linked user opens their profile on top of the form, and closing the profile leaves the form on Link Requests with Linked still selected _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-40 _(mocked dataset)_: Twilio SMS opens Connect with the Phone Number box and its country code line, a number refused for its format says so, and the typed number is sent _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-41 _(mocked dataset)_: Slack connects in the same click, and its Configure form has no address box _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-42 _(mocked dataset)_: Slack Allowed Users asks for the workspace ID and member ID, refuses a member ID alone, and lists a lower-case pair in capitals _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-43 _(mocked dataset)_: All Channels in the description turns every channel of the agent off and on with no question, graying out the table while off _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-44 _(mocked dataset)_: With channels off for the organization the tab says so once above the table, and an on channel says it is not answering _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-45 _(mocked dataset)_: With channels off on the platform the tab says so, and an on channel says it is not answering _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-46 _(mocked dataset)_: All Channels is locked, saying why, for a user who may read it but not change it _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-47 _(mocked dataset)_: A saved Anyone that fell back offers to allow it again, and Save asks, turns guest chat on and reads the channel back without saving it _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_
- [ ] ach-48 _(mocked dataset)_: A user who may not read All Channels gets no switch, the plain description box instead, and a usable table _(pending: Not yet run on @iblai/iblai-js 4.11.0, the first release with agent channels; flip to covered once journey 126 runs green on it)_

---

## Journey 127: Canvas Replies After Reload (2 checkpoints, 1 pending) — `journeys/127-canvas-replies-after-reload.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

- [x] A saved canvas opens with formulas as maths and prices as text (#2441)
- [ ] A canvas-only reply shows just its card after a reload (#2526); fails: SDK prints the "[Artifact: ...]" line

---

## Journey 128: Maths and Money in Saved Chats (2 checkpoints) — `journeys/128-history-transcripts-maths-money.spec.ts`

**Source files:** `components/markdown.tsx`

- [x] Edit Agent History shows formulas as maths and every amount in full (#154)
- [x] Analytics Transcripts shows the same (#154)

---

## Journey 129: Shared Chat Page (1 checkpoints) — `journeys/129-shared-page-matches-live-chat.spec.ts`

**Source files:** `components/markdown.tsx`

- [x] Formulas, lists, a table and a file look the same on the shared page as in live chat (#1641)

---

## Journey 130: Rating a Reply (4 checkpoints, 2 pending) — `journeys/130-reply-ratings.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

- [x] Thumbs up then down on a normal reply shows the choice with no error (#2526)
- [x] Thumbs up then down on a canvas-only reply shows the choice with no error (#2526)
- [ ] The rating carries the message id and is still shown after a reload, normal reply (#2527); fails: SDK
- [ ] Same on a canvas-only reply (#2527); fails: SDK

---

## Journey 131: Tall Formulas (2 checkpoints) — `journeys/131-tall-formulas.spec.ts`

**Source files:** `app/globals.css`

- [x] An integral with limits is fully visible in a reply on desktop
- [x] Same at 390px

---

## Journey 132: Embed Switches Persist (1 checkpoints) — `journeys/132-embed-switches-persist.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

- [x] Context Aware and Open By Default stay on after save and reload, then off (#2592)

---

## Journey 133: Embed Agent Selection (3 checkpoints) — `journeys/133-embed-agent-selection.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

- [x] The option is added to the embed code and a signed-in person switches agents keeping settings, without New Agent or My Agents (#2659)
- [x] With the option off there is no Agents button (#2659)
- [x] A signed-out person sees no Agents button (#2659)

---

## Journey 134: Chat Readiness and Mid-Chat Changes (3 checkpoints) — `journeys/134-mid-chat-changes-and-composer-readiness.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

- [x] Composer and Send stay off until the new session arrives and Enter sends nothing (#810)
- [x] Changing name, instructions, model, tool and audience mid-chat keeps the chat answering, with and without reload (#122)
- [x] Another agent's session is refused by the server and the chat recovers (#122)

---

## Journey 135: A Sign-In That Goes Bad (2 checkpoints, 2 pending) — `journeys/135-embed-dead-sign-in.spec.ts`

**Source files:** `lib/handlers.ts`

- [ ] A host repeating a dead sign-in gets Sign In Again, no reload loop, typed text stays (#3079); failing, not diagnosed
- [ ] Outside an embed the person is sent to sign in once (#3079); failing, not diagnosed

---

## Journey 136: Messages From Untrusted Websites (2 checkpoints, 2 pending) — `journeys/136-embed-untrusted-messages.spec.ts`

**Source files:** `lib/handlers.ts`

- [ ] A page on another address cannot sign the chat in or restyle it (#2590); failing, not diagnosed
- [ ] The real host still works and no sign-in token reaches the console (#2590); failing, not diagnosed

---

## Journey 137: Dictation and Public Agents (2 checkpoints, 2 pending) — `journeys/137-dictation-agent-and-public-reopen.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

- [ ] The recording sent to the server names the agent (#2413); fails: SDK
- [ ] Reopen Last Conversation works for a signed-in person on an anyone-visible agent (#2629); fails: SDK

---

## Journey 138: Help Center Default (1 checkpoints) — `journeys/138-help-center-default.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

- [x] With nothing saved, Help Center is on, shows ibl.ai/support and Help opens it (#2610)

---

## Journey 139: Role Change Row Lock (2 checkpoints) — `journeys/139-user-role-change-row-lock.spec.ts`

**Source files:** `app/platform/[tenantKey]/layout.tsx`

- [x] A held role save locks only that row, sends one save and stays locked until the new list arrives (#2384)
- [x] A failed save shows a message, restores the role and unlocks (#2384)

---

## Journey 140: Grader First Save (1 checkpoints, 1 pending) — `journeys/140-grader-add-criterion-after-first-save.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

- [ ] Add Criterion works right after the first grading save on a new agent (#1413); fails: SDK

---

## Journey 141: Deleted Project Link (1 checkpoints) — `journeys/141-deleted-project-link.spec.ts`

**Source files:** `app/platform/[tenantKey]/projects/[projectId]/[mentorId]/page.tsx`

- [x] Opening the link of a deleted project shows a message and returns to Projects (#1984)

---

## Journey 142: Organization List Failure (1 checkpoints, 1 pending) — `journeys/142-organization-list-failure.spec.ts`

**Source files:** `providers/index.tsx`

- [ ] When the organization list fails on open, a message appears within seconds and the person lands on their agent; fails: SDK

---

## Journey 143: Explore Search, Card Hover and See More (3 checkpoints) — `journeys/143-explore-search-hover-see-more.spec.ts`

**Source files:** `app/platform/[tenantKey]/[mentorId]/explore/_components/default-mentors-section.tsx`, `app/platform/[tenantKey]/[mentorId]/explore/_components/mentor-card-with-star.tsx`

- [x] A held search never says no agents match and results belong to what was typed (#3375)
- [x] The mouse on the bottom edge of a card leaves it still and a click opens the agent
- [x] With more than 100 agents, See more keeps loading until all are listed

---

## Journey 144: What a Normal User May Do on an Agent (2 checkpoints) — `journeys/144-non-admin-permissions.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

- [x] A Viewer sees the datasets list and never Add Resource, also while loading (#972)
- [x] A non-admin allowed to use API keys creates and deletes one and cannot delete another's (#1539)

---

## Journey 145: Normal User on a Share Link (2 checkpoints, 2 pending) — `journeys/145-share-link-and-refusal-as-user.spec.ts`

**Source files:** `components/chat/sdk-chat.tsx`

- [ ] A user without access has upload, voice, call and tools on a share link and a suggested prompt gets a reply (#14); fails: SDK disables prompts
- [ ] A signed-in user without permission sees the message and stays signed in (#2154); fails: SDK signs them out

---
