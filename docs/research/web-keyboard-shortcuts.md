# Keyboard shortcuts in web apps: research for Lunal's defaults

Researched 2026-12-18. Primary sources only: vendor docs, release notes, in-app shortcut lists, shipped app code, and browser source. Every row has a link. **Unconfirmed** means no primary source was found. The note next to it says what was tried.

Notation: `Mod` is ⌘ on Mac and Ctrl on Windows/Linux. "G then S" means press G, then press S.

---

## 1. Summary: shared conventions

| Convention | Most common key | Apps that use it | Notes |
|---|---|---|---|
| **Show the shortcut list** | `Mod+/` | ChatGPT web (1), Claude.ai (14), ChatGPT desktop (2), Gemini (3), Claude desktop Code tab (4), Claude Docs (5) | GitHub (6) and Claude Docs (5) also use `?`. T3 Chat gives `Mod+/` to the model picker instead (7). |
| **Command palette / search** | `Mod+K` | ChatGPT web ("switch chat") (1), Claude.ai ("quick chat or search") (14), T3 Chat (7), ChatGPT desktop (also `Mod+Shift+P`) (2), Replit (8), GitHub (9) | Gemini puts "search chats" on `Mod+Shift+K` (3). Code editors use `Mod+Shift+P` / `F1` (10, 11). |
| **New chat** | `Mod+Shift+O` | ChatGPT web (1), Claude.ai (14), Gemini (3), T3 Chat (7), ChatGPT desktop (also `Mod+N`) (2) | Every web chat app checked agrees. Claude desktop uses `Cmd+N` for a new session (4). Browsers reserve `Mod+N`, so web apps can't use it (§4). |
| **Toggle sidebar** | `Mod+B` | `Mod+B`: Claude.ai (14), T3 Chat (7), ChatGPT desktop (also `Mod+Shift+S`) (2), VS Code (10), StackBlitz (11). `Mod+Shift+S`: ChatGPT web (1). `Mod+\`: Gemini (3) | Claude desktop uses `Cmd+\` to close the focused pane (4). |
| **Focus the message box** | `Shift+Esc` | ChatGPT web (1), Gemini (3). T3 Chat: any letter or digit typed outside an input moves focus to the composer (7). GitHub: `/` or `S` focuses search (6) | |
| **Stop generating** | `Esc` | Claude.ai (Esc, then Esc) (14), Gemini (3), Claude desktop (4) | ChatGPT Mac app: `Cmd+.` (12). |
| **Copy last response or code block** | `Mod+Shift+;` (last code block) | ChatGPT web (1) | No other app documents one. ChatGPT has no copy-last-response key. |
| **Attach files** | `Mod+U` | ChatGPT web (1), Claude.ai (14) | |
| **Queue / send in background** | `Mod+Enter` | ChatGPT web ("send in background") (1), Claude.ai ("queue for later") (14) | |
| **Previous / next chat** | No shared key | T3 Chat `Alt+Mod+↑/↓` (7). ChatGPT web and Claude.ai have none. ChatGPT desktop `Ctrl+Tab`, `Mod+Shift+[ / ]` (2). Claude desktop `Ctrl+Tab`, `Cmd+Shift+[ / ]` (4) | The desktop keys are browser-reserved in a web page (§4). |
| **Toggle terminal** | ``Ctrl+` `` (Ctrl on Mac too) | VS Code (10), StackBlitz (11), ChatGPT desktop/Codex (2), Claude desktop (4) | This is the most consistent key across every coding tool here. |
| **Go to file** | `Mod+P` | VS Code (10), StackBlitz (11), Replit (13), ChatGPT desktop/Codex (2) | GitHub uses `t` (6). |
| **Explorer / search / source control** | `Mod+Shift+E` / `Mod+Shift+F` / `Ctrl+Shift+G` | VS Code (10), StackBlitz (E, F) (11), ChatGPT desktop/Codex (`Mod+Shift+E`, `⌃⇧G`) (2) | **On Mac, VS Code and Codex use Ctrl (⌃⇧G) for source control, not ⌘⇧G.** |
| **Settings** | `Mod+,` | VS Code (10), StackBlitz (11), ChatGPT desktop (2). Claude.ai uses `Mod+Shift+,` (14) | GitHub-style "G then …" sequences cover navigation (6). |

Footnotes: (1) [ChatGPT release notes, 3 Aug 2023](https://help.openai.com/en/articles/6825453-chatgpt-how-to-use-chatgpt) · (2) [ChatGPT desktop commands](https://learn.chatgpt.com/docs/app/commands) · (3) Gemini in-app list (§2.4) · (4) [Claude desktop docs](https://code.claude.com/docs/en/desktop#keyboard-shortcuts) · (5) [Claude Docs shortcuts](https://support.claude.com/en/articles/17458093-claude-docs-keyboard-shortcuts) · (6) [GitHub keyboard shortcuts](https://docs.github.com/en/get-started/accessibility/keyboard-shortcuts) · (7) [T3 Chat production bundle](https://t3.chat/assets/index-DJwZhjlk.js) · (8) [Replit CLUI](https://docs.replit.com/additional-resources/clui-graphical-cli) · (9) [GitHub Command Palette](https://docs.github.com/en/get-started/accessibility/github-command-palette) · (10) [VS Code default keybindings](https://code.visualstudio.com/docs/reference/default-keybindings) · (11) [StackBlitz shortcuts](https://developer.stackblitz.com/guides/user-guide/keyboard-shortcuts) · (12) [ChatGPT macOS release notes](https://help.openai.com/en/articles/9703738) · (13) [Replit blog, May 2023](https://frontier.replit.com/configurable-keybindings-for-the-workspace/) · (14) Claude.ai in-app list (§2.3)

Takeaways:
- Web chat apps settled on **`Mod+Shift+O` for a new chat** because `Mod+N` and `Mod+T` belong to the browser.
- **`Mod+K` opens search or the palette**, and **`Mod+/` lists the shortcuts**.
- Coding tools copy **VS Code**. ``Ctrl+` `` toggles the terminal, `Mod+P` goes to a file, `Mod+Shift+E/F` open the explorer and search, and Ctrl+Shift+G opens source control.

---

## 2. Per-app tables

### 2.1 ChatGPT (chatgpt.com, web)

Source: the **in-app "Keyboard" dialog** (⌘/ at https://chatgpt.com/), read signed in through the user's Ardia browser on macOS on 2026-12-18. Windows/Linux keys weren't observed: they're probably Ctrl in place of ⌘, but that is **unconfirmed**. Users can rebind them ("Open keyboard shortcut settings"). Also [release notes, 3 Aug 2023](https://help.openai.com/en/articles/6825453-chatgpt-how-to-use-chatgpt) for ⌘⇧; and ⌘/.

| Action | Mac (observed) |
|---|---|
| Show keyboard shortcuts | ⌘/ |
| New chat | ⇧⌘O |
| Switch chat (search chats) | ⌘K |
| Toggle sidebar | ⇧⌘S |
| Focus main chat composer | ⇧Esc |
| Full view | ⇧⌘F |
| Send message | Enter (configurable) |
| Send message in background | ⌘⏎ |
| Attach files and folders | ⌘U |
| Copy last code block | ⇧⌘; |
| Delete chat | ⇧⌘⌫ / ⇧⌘Delete |
| Select effort | ⌃⇧M |
| Open recent models | ⌃⌘M |
| Open project picker | ⌥⇧⌘O |
| Approve / decline the agent's request | Enter / Esc |
| Toggle dictation | ⌃⇧D |
| Toggle navigation panel / code viewer's file tree (Coding) | ⇧⌘E |
| Open your "dot" | ⌘. |
| Unassigned by default | Branch chat, queue prompt, steer prompt, clear prompt, cycle/increase/decrease effort, cycle speed, toggle plan mode, create branch, create draft PR, merge PR, environment actions 1–9 |

Not in the list: **copy last response (⌘⇧C)**, which third-party sites claim. There's no "stop generating" key in it.

### 2.2 ChatGPT desktop app (incl. Codex)

This is a desktop app, not the web app. It's included because it's OpenAI's current shortcut design for an agent app with a terminal, file tree, review tab and browser, which is close to Lunal. Source for every row: [learn.chatgpt.com/docs/app/commands](https://learn.chatgpt.com/docs/app/commands).

| Action | Mac | Windows | Scope |
|---|---|---|---|
| Command menu | ⌘⇧P or ⌘K | Ctrl+Shift+P or Ctrl+K | All |
| Settings | ⌘, | Ctrl+, | All |
| Keyboard shortcuts | ⌘/ | Ctrl+/ | All |
| Toggle sidebar | ⌘B or ⌘⇧S | Ctrl+B or Ctrl+Shift+S | All |
| Toggle bottom panel | ⌘J | Ctrl+J | Codex |
| Toggle terminal | ⌃` | Ctrl+` | Codex |
| New chat | ⌘N or ⌘⇧O | Ctrl+N or Ctrl+Shift+O | All |
| New standalone chat | ⌘⌥O | Ctrl+Alt+O | Codex |
| Open side chat | ⌘⌥S | Ctrl+Alt+S | Codex |
| Previous chat/tab | ⌃⇧Tab, ⌘⇧[, ⌘⌥← | Ctrl+Shift+Tab, Ctrl+Shift+[, Ctrl+PgUp | All |
| Next chat/tab | ⌃Tab, ⌘⇧], ⌘⌥→ | Ctrl+Tab, Ctrl+Shift+], Ctrl+PgDn | All |
| Go to chat 1–9 | ⌘1–9 | Ctrl+1–9 | All |
| Search files | ⌘P | Ctrl+P | Codex |
| Toggle file tree | ⌘⇧E | Ctrl+Shift+E | Codex |
| Open review tab | ⌃⇧G | Ctrl+Shift+G | Codex |
| Switch between chat and tabs | ⌘⌥B | Ctrl+Alt+B | All |
| Cycle workspace layout | ⌘⇧B | Ctrl+Shift+B | All |
| Open browser tab | ⌘T | Ctrl+T | All |
| Decline request | Esc | Esc | All |
| Restore previous prompt (empty composer) | ↑ | ↑ | All |

The ChatGPT macOS app also uses **⌘. to stop a streaming response** ([macOS release notes](https://help.openai.com/en/articles/9703738)).

### 2.3 Claude.ai (web chat)

Source: the **in-app "Keyboard shortcuts" dialog** (⌘/ at https://claude.ai/new), read signed in through the user's Ardia browser on macOS on 2026-12-18. Windows/Linux keys weren't observed (**unconfirmed**; probably Ctrl in place of ⌘). support.claude.com has no article for these.

| Action | Mac (observed) |
|---|---|
| Quick chat or search | ⌘K |
| Search | ⇧⌘K |
| Incognito | ⇧⌘I |
| Toggle sidebar | ⌘B |
| New session | ⇧⌘O |
| Keyboard shortcuts | ⌘/ |
| Settings | ⇧⌘, |
| Focus next / previous page area | F6 / ⇧F6 |
| Send message / new line | Enter / ⇧Enter |
| Queue for later; send a queued message now (from an empty box) | ⌘⏎ |
| Toggle thinking | ⇧⌘E |
| Open model menu | ⇧⌘. |
| Add files or photos | ⌘U |
| Finish / stop dictation | Enter / Esc |
| Use voice mode | ⌃⌘I |
| Microphone on or off | ⌃⌘U |
| Stop Claude's response | Esc, then Esc |
| Find / next / previous | ⌘F / ⌘G / ⇧⌘G |

Other Claude surfaces, from support.claude.com:
- **Claude Docs:** `Cmd+/` or `?` shows the shortcut list. `/` inserts a block. ([source](https://support.claude.com/en/articles/17458093-claude-docs-keyboard-shortcuts))
- **Artifacts:** `Tab` enters an artifact, and `Esc` steps back out. `F6` / `Mod+F6` moves between areas in the Slides and Design editors. ([source](https://support.claude.com/en/articles/17457950-use-artifacts-with-a-keyboard-or-screen-reader))

claude.ai needs sign-in, so its in-app list couldn't be opened. Third-party sites disagree with each other about Claude's chat shortcuts, so none are listed here.

**Claude desktop, Code tab** ([docs](https://code.claude.com/docs/en/desktop#keyboard-shortcuts)). This is the closest Anthropic analogue to Lunal. The docs give Mac keys and a rule for converting them: `Cmd`→`Ctrl`, `Cmd+Option`→`Alt`, `Cmd+Ctrl`→`Ctrl+Alt`. The Windows column below applies that rule.

| Action | Mac | Windows/Linux |
|---|---|---|
| Show keyboard shortcuts | ⌘/ | Ctrl+/ |
| New session | ⌘N | Ctrl+N |
| Close session | ⌘W | Ctrl+W |
| Switch sessions | ⌃Tab / ⌃⇧Tab | same |
| Next / previous session | ⌘⇧] / ⌘⇧[ | Ctrl+Shift+] / [ |
| Stop Claude's response | Esc | Esc |
| Toggle diff pane | ⌘⇧D | Ctrl+Shift+D |
| Toggle browser pane | ⌘⇧B | Ctrl+Shift+B |
| Toggle terminal pane | ⌃` | Ctrl+` |
| Close focused pane | ⌘\ | Ctrl+\ |
| Open side chat | ⌘; | Ctrl+; |
| Model menu | ⌘⇧I | Ctrl+Shift+I |

### 2.4 Gemini (gemini.google.com)

Source: the **in-app "Keyboard shortcuts" dialog**, opened with ⌘/ at https://gemini.google.com/app on Chrome for macOS, signed out, on 2026-12-18. No Google Help page lists these. The only one that mentions a key is a user forum thread. The Windows keys weren't observed. They're probably Ctrl in place of ⌘, but that is **unconfirmed**.

| Action | Mac (observed) |
|---|---|
| New chat | ⇧⌘O |
| Search chats | ⇧⌘K |
| Open or close sidebar | ⌘\ |
| Go to prompt box | ⇧Esc |
| Start or stop dictation | ⇧⌘D |
| Switch model | ⇧⌘M |
| Switch between Chat and Task | ⌘. |
| Show keyboard shortcuts | ⌘/ |
| Send message / new line | Enter / ⇧Enter |
| Stop responding | Esc |

### 2.5 T3 Chat (t3.chat)

**Confirmed in-app:** the Keyboard Shortcuts settings page (https://t3.chat/settings/shortcuts), read signed in through the user's Ardia browser on macOS on 2026-12-18, shows exactly the table below, all rebindable: Search ⌘K, Toggle sidebar ⌘B, Open model picker ⌘/, Delete current chat ⌘⇧⌫, New chat ⌘⇧O, Previous thread ⌘⌥↑, Next thread ⌘⌥↓. It has no list dialog: ⌘/ and `?` don't open one.

The source isn't public: the `pingdotgg` GitHub org has `t3code` but no T3 Chat repo. The defaults below come from the production bundle the vendor ships, [`https://t3.chat/assets/index-DJwZhjlk.js`](https://t3.chat/assets/index-DJwZhjlk.js), fetched 2026-12-18. The bundle's hash will change with later deploys. It holds a table of `defaultHotkey` values and lets users rebind them at `/settings/shortcuts`. `Mod` there means ⌘ on Mac and Ctrl elsewhere.

| Action | Default | Shown in summary list |
|---|---|---|
| Search (opens command menu) | Mod+K | yes |
| New chat | Mod+Shift+O | yes |
| Toggle sidebar | Mod+B | yes |
| Open model picker | Mod+/ | yes |
| Delete current chat | Mod+Shift+Backspace | yes |
| Previous thread | Alt+Mod+↑ | advanced |
| Next thread | Alt+Mod+↓ | advanced |

Behaviours found in `chat-Dyl92HeQ.js` from the same deploy:
- A letter or digit typed outside an input moves focus to the composer.
- On Mac, Ctrl+C clears the composer. On other platforms Alt+C does.

### 2.6 StackBlitz and Bolt.new

"Blitz" most likely means StackBlitz or its Bolt.new product. Blitz.js is a React framework with no online editor, so it isn't relevant here.

**StackBlitz** ([official list](https://developer.stackblitz.com/guides/user-guide/keyboard-shortcuts); fixed, not customizable; the Linux table matches the Windows one):

| Action | Mac | Windows/Linux |
|---|---|---|
| Save project | ⌘S | Ctrl+S |
| Go to file | ⌘P | Ctrl+P |
| Toggle sidebar | ⌘B | Ctrl+B |
| Toggle terminal | ⌃` | Ctrl+` |
| Toggle preview | ⌘J | Ctrl+J |
| Show file explorer | ⌘⇧E | Ctrl+Shift+E |
| Find in files | ⌘⇧F | Ctrl+Shift+F |
| Settings | ⌘, | Ctrl+, |
| **Show all commands** | **(fn) F1** | **F1** |
| Focus editor tab 1–7 | ⌘1–7 | Ctrl+1–7 |

StackBlitz lists **F1, not Mod+Shift+P**, for the command palette. Firefox reserves Ctrl/⌘+Shift+P (§4), which may explain the choice, but the docs give no reason.

**Bolt.new.** There is no single shortcut list. Scattered official docs give:

| Action | Mac | Windows | Source |
|---|---|---|---|
| Dictation (hold) | Ctrl+Shift+D | Ctrl+Shift+D | [Chat tools](https://support.bolt.new/building/chat-tools) |
| Save file in Code view | ⌘S | Ctrl+S | [Code view](https://support.bolt.new/building/using-bolt/code-view) |
| Cancel create/paste/selection | Esc | Esc | same |
| Stop a terminal command | Ctrl+C | Ctrl+C | same |

### 2.7 Replit

Replit's [keyboard shortcuts page](https://docs.replit.com/replit-workspace/keyboard-shortcuts) explains how to view and rebind shortcuts under User Settings → Keyboard shortcuts, but it doesn't list the defaults. Confirmed defaults:

| Action | Mac | Windows/Linux | Source |
|---|---|---|---|
| Command bar (CLUI: files, code search, tools) | ⌘K | Ctrl+K | [CLUI docs](https://docs.replit.com/additional-resources/clui-graphical-cli) |
| Find a file by name | ⌘P | Ctrl+P (inferred) | [Replit blog, 30 May 2023](https://frontier.replit.com/configurable-keybindings-for-the-workspace/) |
| Run | Ctrl+Enter | Ctrl+Enter | same blog post (may be outdated) |
| Cycle Agent model tiers | ⌘⇧I | Ctrl+Shift+I | [Agent modes](https://docs.replit.com/features/agent/agent-modes) |
| Leave editor/console/shell focus (they capture Tab) | Esc, then Tab | Esc, then Tab | [Keyboard shortcuts](https://docs.replit.com/replit-workspace/keyboard-shortcuts) |

The same blog post says that Ctrl+T, Ctrl+W and Ctrl+Shift+T "are unable to be overridden by websites within a browser".

### 2.8 VS Code for the Web (vscode.dev / github.dev): the baseline

The defaults come from the [default keybindings reference](https://code.visualstudio.com/docs/reference/default-keybindings) and the [vscode.dev macOS cheat sheet (PDF)](https://code.visualstudio.com/shortcuts/keyboard-shortcuts-macos-vscode-dev.pdf). Rows marked "src" are taken from the source code.

| Action | Mac | Windows/Linux | Source |
|---|---|---|---|
| Command palette | ⇧⌘P, F1 | Ctrl+Shift+P, F1 | docs |
| Go to file (Quick Open) | ⌘P | Ctrl+P | docs |
| Toggle primary sidebar | ⌘B | Ctrl+B | docs; [layoutActions.ts](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/actions/layoutActions.ts) |
| Toggle secondary sidebar | ⌥⌘B | Ctrl+Alt+B | src: [auxiliaryBarActions.ts](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/parts/auxiliarybar/auxiliaryBarActions.ts) |
| Toggle panel | ⌘J | Ctrl+J | src: [panelActions.ts](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/parts/panel/panelActions.ts) |
| Toggle terminal | ⌃` | Ctrl+` | docs |
| Explorer / Search / Source control | ⇧⌘E / ⇧⌘F / **⌃⇧G** | Ctrl+Shift+E / F / G | docs |
| Settings / Keyboard shortcuts | ⌘, / ⌘K ⌘S | Ctrl+, / Ctrl+K Ctrl+S | docs |
| Open Chat view | ⌃⌘I | Ctrl+Alt+I | docs |
| Next / previous editor | ⌥⌘→ / ⌥⌘← | Ctrl+PgDn / Ctrl+PgUp | src: [editorActions.ts](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/parts/editor/editorActions.ts) |
| Go back / forward | ⌃- / ⌃⇧- | Win Alt+← / →, Linux Ctrl+Alt+- / Ctrl+Shift+- | docs |

**Keys that change in the browser** ([VS Code for the Web → Limitations → Keyboard shortcuts](https://code.visualstudio.com/docs/remote/vscode-web)):

| Desktop key | Problem in the browser | Web replacement |
|---|---|---|
| ⇧⌘P / Ctrl+Shift+P | "reserved in Firefox" | F1 |
| ⌘N / Ctrl+N (new file) | Opens a new browser window | ⌥⌘N / Ctrl+Alt+N on Mac/Linux, Ctrl+K N on Windows (src: [fileCommands.ts](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/contrib/files/browser/fileCommands.ts) uses `isWeb ? …`) |
| ⇧⌘N / Ctrl+Shift+N (new window) | Browser's own incognito/new window | Ctrl+Alt+Shift+N on Mac/Linux, Ctrl+K Shift+N on Windows (src: [windowActions.ts](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/actions/windowActions.ts)) |
| ⌘W / Ctrl+W (close editor) | Closes the browser tab | The docs suggest "Ctrl+Shift+Alt+N", but the source has no web-specific close key: [editorCommands.ts](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/parts/editor/editorCommands.ts) binds only ⌘W / Ctrl+F4. The docs row looks like a copy error. |
| ⇧⌘B / Ctrl+Shift+B | VS Code takes it (Build), so the browser favourites bar no longer toggles | none |
| Alt+← / Alt+→ | Outside the editor, these trigger browser history | none |

### 2.9 GitHub (github.com): a well-documented web pattern

Sources: [GitHub keyboard shortcuts](https://docs.github.com/en/get-started/accessibility/keyboard-shortcuts) and [Command Palette](https://docs.github.com/en/get-started/accessibility/github-command-palette).

| Action | Mac | Windows/Linux |
|---|---|---|
| Show shortcuts for this page | ? | ? |
| Focus search | S or / | S or / |
| Command palette | ⌘K or ⌘⌥K (⌘⌥K inside Markdown editors) | Ctrl+K or Ctrl+Alt+K |
| Command palette, command mode | ⌘⇧K | Ctrl+Shift+K |
| Go to notifications / Code / Issues / PRs | G then N / C / I / P | same |
| File finder | t | t |
| Jump to line / blame | l / b | l / b |

GitHub lets users **turn off single-letter shortcuts** while keeping the modifier ones (Accessibility settings). Its docs also warn that the palette keys "may conflict with your default OS and browser keyboard shortcuts".

### 2.10 Not covered

Perplexity has no web shortcut list in its help center; only its Comet browser and CLI are documented ([Comet shortcuts](https://www.perplexity.ai/help-center/en/articles/11897890-comet-shortcuts)). Cursor web agents, v0 and CodeSandbox were not researched, to keep the scope down.

---

## 3. Cross-app comparison by action

Cells show the Mac key (⌘ → Ctrl on Windows/Linux unless noted). "—" means none is documented. "?" means unconfirmed. "(D)" means a desktop app, not a web page.

| Action | ChatGPT web | ChatGPT desktop (D) | Claude desktop (D) | Gemini | T3 Chat | VS Code web | StackBlitz | Replit | GitHub | **Lunal today** |
|---|---|---|---|---|---|---|---|---|---|---|
| Palette / search | ⌘K (switch chat) | ⌘K, ⇧⌘P | — | ⇧⌘K (chats) | ⌘K | ⇧⌘P, F1 | F1 | ⌘K | ⌘K | ⌘K |
| Shortcut list | ⌘/ | ⌘/ | ⌘/ | ⌘/ | (palette item) | ⌘K ⌘S | — | settings | `?` key | `?` key |
| New chat / task | ⇧⌘O | ⌘N, ⇧⌘O | ⌘N | ⇧⌘O | ⇧⌘O | — | — | — | — | ⇧⌘O |
| Toggle sidebar | ⇧⌘S | ⌘B, ⇧⌘S | — | ⌘\ | ⌘B | ⌘B | ⌘B | — | — | ⌘\ |
| Toggle side panel / secondary bar | — | ⌥⌘B (chat↔tabs) | ⇧⌘D (diff) | — | — | ⌥⌘B | — | — | — | ⌥⌘B |
| Focus message box | ⇧Esc | — | — | ⇧Esc | type any key | — | — | — | / (search) | / |
| Stop generating | — | ⌘. (Mac app) | Esc | Esc | ? | — | — | — | — | Esc (in box) |
| Copy last code block | ⇧⌘; | — | — | — | — | — | — | — | — | — |
| Prev / next chat | — | ⌃⇧Tab/⌃Tab, ⇧⌘[ ] | ⌃Tab, ⇧⌘[ ] | — | ⌥⌘↑ / ⌥⌘↓ | ⌥⌘← → (editors) | — | — | — | ⌥↑ / ⌥↓ (tasks); [ ] (chats) |
| Go to file | — | ⌘P | — | — | — | ⌘P | ⌘P | ⌘P | t | ⌘P, t |
| Toggle terminal | — | ⌃` | ⌃` | — | — | ⌃` | ⌃` | — | — | ⌃` |
| Files / search / changes | — | ⇧⌘E / — / ⌃⇧G | ⇧⌘D (diff) | — | — | ⇧⌘E / ⇧⌘F / ⌃⇧G | ⇧⌘E / ⇧⌘F / — | — | — | ⇧⌘E / ⇧⌘F / **⇧⌘G** |
| Settings | — | ⌘, | — | — | — | ⌘, | ⌘, | — | — | G then S |
| Editor command palette | — | — | — | — | — | ⇧⌘P, F1 | F1 | — | — | ⇧⌘P, F1 |

**Claude.ai** (web, §2.3), not a column above: ⌘K quick chat or search, ⌘/ shortcut list, ⇧⌘O new session, ⌘B sidebar, ⇧⌘, settings, Esc then Esc stops the response, ⌘U attach, ⌘⏎ queue, ⇧⌘. model menu, F6 / ⇧F6 page areas, ⇧⌘G find previous.

---

## 4. Browser-reserved keys

### 4.1 Never reaches the page (normal browser tab)

**Chrome / Chromium.** `BrowserCommandController::IsReservedCommandOrKey` ([browser_command_controller.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/browser_command_controller.cc)) defers to `IsReservedCommand`, which checks the `kReservedCommandIds` list in [accelerator_table.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/accelerator_table.cc). These are the commands that list reserves, with the keys they map to:

| Command | Windows/Linux key | Mac key |
|---|---|---|
| Close tab | Ctrl+W, Ctrl+F4 | ⌘W |
| Close window | Ctrl+Shift+W, Alt+F4 (Windows only) | ⇧⌘W |
| New tab | Ctrl+T | ⌘T |
| New window | Ctrl+N | ⌘N |
| New incognito window | Ctrl+Shift+N | ⇧⌘N |
| Reopen closed tab | Ctrl+Shift+T | ⇧⌘T |
| Next / previous tab | Ctrl+Tab / Ctrl+Shift+Tab, Ctrl+PgDn / Ctrl+PgUp | ⌃Tab / ⌃⇧Tab, ⌃PgDn / ⌃PgUp, ⇧⌘] / ⇧⌘[, ⌥⌘→ / ⌥⌘← |
| Quit | — (no Ctrl+Q accelerator on Windows or Linux desktop) | ⌘Q |

Mac key sources: [accelerators_cocoa.mm](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/cocoa/accelerators_cocoa.mm) and [global_keyboard_shortcuts_mac.mm](https://github.com/chromium/chromium/blob/main/chrome/browser/global_keyboard_shortcuts_mac.mm). [browser_native_widget_mac.mm](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/views/frame/browser_native_widget_mac.mm) applies the same `IsReservedCommandOrKey` check before the page sees the key.

Exceptions in the same function:
- **Installed web apps (PWA windows, `TYPE_APP`): "no keys are reserved".** A Lunal PWA window would receive Ctrl+W, Ctrl+T and the rest.
- **Fullscreen:** everything except exiting fullscreen is delivered to the page. On Mac this holds only while the toolbar is hidden.
- **Linux:** a key the user has mapped to a text-editing command is not reserved.

**Firefox.** `<key reserved="true">` in [browser-sets.inc.xhtml](https://github.com/mozilla-firefox/firefox/blob/main/browser/base/content/browser-sets.inc.xhtml). The key letters come from [browserSets.ftl](https://github.com/mozilla-firefox/firefox/blob/main/browser/locales/en-US/browser/browserSets.ftl), and the check is in [GlobalKeyListener.cpp](https://github.com/mozilla-firefox/firefox/blob/main/dom/events/GlobalKeyListener.cpp):

| Key (`accel` = ⌘ / Ctrl) | Command |
|---|---|
| accel+N | New window |
| accel+T | New tab |
| accel+W | Close tab |
| accel+Shift+W | Close window |
| **accel+Shift+P** | **New private window**. This is why VS Code says Ctrl+Shift+P is "reserved in Firefox". |
| accel+Q (Windows: Ctrl+Shift+Q) | Quit |
| ⌘⌥W (Mac only) | Close all windows |
| Fullscreen exit keys | Always reserved |

Other Firefox shortcuts (attribute unset, so `reserved="pref"`) go to the page first. The exception is a site whose "Override keyboard shortcuts" permission is set to Block (`nsContentUtils::ShouldBlockReservedKeys`, [nsContentUtils.cpp](https://github.com/mozilla-firefox/firefox/blob/main/dom/base/nsContentUtils.cpp)). Firefox's Ctrl+Shift+T and Ctrl+Shift+N are **not** marked reserved. Firefox's handling of Ctrl+Tab and Ctrl+PgUp/PgDn is **unconfirmed**: those keys aren't in `mainKeyset`, and the tab-strip code wasn't traced.

**Safari / WebKit (Mac).** `WebViewImpl::performKeyEquivalent` ([WebViewImpl.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/mac/WebViewImpl.mm)) sends ⌘-key combinations through WebCore first: "This lets webpages have a crack at intercepting key-modified keypresses." Safari's own app-level reservations (⌘W, ⌘T, ⌘N, ⌘Q and others) are closed source. Which keys Safari keeps is **unconfirmed**. Treat the Chrome list as the safe minimum for Safari as well.

**The OS.** Some keys never reach any browser:
- **Mac:** ⌘Tab, ⌘Space, ⌘H, ⌘M.
- **Windows:** Win-key combinations, Alt+Tab.
- **Linux (GNOME):** **Ctrl+Alt+↑/↓/←/→ switch workspaces** by default ([GNOME wm keybindings schema](https://gitlab.gnome.org/GNOME/gsettings-desktop-schemas/-/raw/master/schemas/org.gnome.desktop.wm.keybindings.gschema.xml.in)).

The Mac and Windows examples are common knowledge rather than researched here; only the GNOME one comes from a cited source.

### 4.2 The page can override, but users expect the browser's behaviour

These keys reach the page first, so `preventDefault()` wins. Taking them breaks a habit.

| Key | Browser action | Platform | Who overrides it anyway |
|---|---|---|---|
| Mod+P | Print | all (Chrome, Firefox) | VS Code, StackBlitz, Replit, Codex: "go to file" |
| Mod+S | Save page | all | StackBlitz, Bolt: save |
| Mod+F, Mod+G, Mod+Shift+G | Find, find next, find previous | all (⌘G/⇧⌘G on Mac; Ctrl+G/Ctrl+Shift+G in Chrome Win/Linux) | Monaco, while the editor has focus |
| Mod+L, Alt+D, F6 | Focus the address bar | all / Win+Linux | — |
| Mod+K, Ctrl+E | Focus the search box | Chrome Win/Linux ([accelerator_table.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/accelerator_table.cc)) | GitHub, Replit, T3 Chat, ChatGPT desktop |
| Mod+D | Bookmark the tab | all | Monaco (add next match) |
| **Ctrl+Shift+O** | **Bookmark manager** | Chrome Win/Linux | ChatGPT, Gemini, T3 Chat (new chat) |
| ⌥⌘B | Bookmark manager | Chrome Mac ([accelerators_cocoa.mm](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/cocoa/accelerators_cocoa.mm)) | VS Code (secondary sidebar), Codex |
| Mod+Shift+B | Bookmarks bar | all | VS Code (Build), Claude desktop |
| ⇧⌘F | Always show the toolbar in fullscreen | Chrome Mac | VS Code, StackBlitz (search) |
| ⇧⌘A / Ctrl+Shift+A | Tab search | Chrome | — |
| ⇧⌘L / Ctrl+Shift+L | Collapse vertical tabs (new) | Chrome | Monaco (select all occurrences) |
| Mod+H, Mod+Y, Mod+J | History (Ctrl+H Win, ⌘Y Mac), downloads (Ctrl+J Win/Linux, ⇧⌘J Mac) | Chrome | VS Code (Ctrl+J panel) |
| ⌘, | Chrome settings | Chrome Mac | VS Code, StackBlitz, Codex |
| ⌘[ / ⌘] , Alt+← / Alt+→ | Back / forward | Mac / Win+Linux | Monaco (⌘[ ⌘] indent) |
| ⌘. , Esc | Stop loading | Mac / all | Gemini, Claude (Esc stops generating); ChatGPT Mac app (⌘.) |
| Shift+Esc | Chrome Task Manager | Chrome Win/Linux | Gemini (focus prompt) |
| Ctrl+Shift+I/J/C, F12 | DevTools | Chrome Win/Linux | Replit (⌘⇧I cycles model tiers). **Unconfirmed** whether DevTools keys can be overridden: they aren't in `kReservedCommandIds`, but this wasn't tested. |
| Mod+1…9 | Go to tab N | all | StackBlitz, Codex |
| Alt+1…9 | Go to tab N | Chrome Linux | — |
| F1 | Help page | Chrome Win/Linux | VS Code, StackBlitz (command palette) |
| ⌥↑ / ⌥↓ in a text field | Move to the start or end of the paragraph | Mac text system (`StandardKeyBinding.dict`: `~↑ = moveBackward:, moveToBeginningOfParagraph:`) | — |

---

## 5. Recommendations for Lunal

What shipped is in `design.md` (Keyboard shortcuts) and `web/src/lib/shortcuts/commands.ts`; the verdicts below are the reasoning.

Lunal already scopes keys sensibly: palette, new task and task switching are off in the editor and terminal, and single keys don't fire while typing. Its `BROWSER_KEYS` list in `web/src/lib/shortcuts/keys.ts` matches Chrome's reserved set. One gap: it lacks Firefox's **Mod+Shift+P**.

### What Monaco and xterm.js take

- **Monaco** (standalone keybindings in VS Code source):
  - `Mod+K` starts many chords (comment, fold).
  - `Mod+Shift+O` is Go to Symbol ([standaloneGotoSymbolQuickAccess.ts](https://github.com/microsoft/vscode/blob/main/src/vs/editor/standalone/browser/quickAccess/standaloneGotoSymbolQuickAccess.ts)).
  - **F1** is the command palette. Standalone Monaco has no `Mod+Shift+P` ([standaloneCommandsQuickAccess.ts](https://github.com/microsoft/vscode/blob/main/src/vs/editor/standalone/browser/quickAccess/standaloneCommandsQuickAccess.ts)).
  - `Alt+↑/↓` moves lines ([linesOperations.ts](https://github.com/microsoft/vscode/blob/main/src/vs/editor/contrib/linesOperations/browser/linesOperations.ts)).
  - `Mod+/` toggles a comment ([comment.ts](https://github.com/microsoft/vscode/blob/main/src/vs/editor/contrib/comment/browser/comment.ts)).
  - `⌘⇧G` (Mac) finds the previous match ([findController.ts](https://github.com/microsoft/vscode/blob/main/src/vs/editor/contrib/find/browser/findController.ts)).
  - `Mod+Alt+↑/↓` adds a cursor (Linux: Shift+Alt) ([multicursor.ts](https://github.com/microsoft/vscode/blob/main/src/vs/editor/contrib/multicursor/browser/multicursor.ts)).
  - `Mod+Shift+\` jumps to the matching bracket. `Mod+[ / ]` outdents and indents.
- **xterm.js** ([Keyboard.ts](https://github.com/xtermjs/xterm.js/blob/master/src/common/input/Keyboard.ts)):
  - On **Windows/Linux, every Ctrl+letter goes to the shell** as a control character: Ctrl+K, Ctrl+P, Ctrl+B, and so on. `Ctrl+[` sends ESC, `Ctrl+\` sends FS (SIGQUIT), `Ctrl+]` sends GS, `Ctrl+/` sends US, and `Esc` sends ESC. Alt+arrows go out as modified cursor sequences.
  - **Ctrl+`** maps to nothing, so it is free inside the terminal.
  - Ctrl+Shift+letter is free except `-`, `2` and `6`.
  - On Mac, xterm sends no ⌘ keys (⌘A selects all). This leaves ⌘ shortcuts free in the terminal on Mac.
  - `attachCustomKeyEventHandler` ([xterm.d.ts](https://github.com/xtermjs/xterm.js/blob/master/typings/xterm.d.ts)) lets the app claim a key before the shell sees it.

### Per-default verdicts

| Lunal default | Verdict | Proposed key | Why (evidence) |
|---|---|---|---|
| Command palette `mod+k` | **Keep** | mod+k | Same as T3 Chat, Replit, GitHub, ChatGPT desktop (§2). Keep it off in the editor (Monaco ⌘K chords) and in the terminal on Windows/Linux (Ctrl+K kills the line). On Mac the terminal could allow it, because xterm doesn't send ⌘. |
| Shortcuts page `?` | **Keep, add `mod+/`** | ?, mod+/ | `Mod+/` is the shortcut-list key in ChatGPT web, the ChatGPT desktop app, Gemini, Claude desktop and Claude Docs (§1). `?` matches GitHub. Keep `mod+/` off in the editor (comment toggle) and in the terminal on Windows/Linux (sends US). |
| Settings `g s` | **Remove** | none | Opened from the command palette (⌘K). VS Code, StackBlitz and ChatGPT desktop use `Mod+,`, but on the web it takes Chrome's own ⌘, (settings). Users can still add a key. |
| Toggle sidebar `mod+\` | **Change: `mod+b` first, keep `mod+\`** (updated after the in-app check) | mod+b, mod+\ | Claude.ai and T3 Chat (both confirmed in-app), ChatGPT desktop, VS Code and StackBlitz all use `Mod+B`; only Gemini uses `Mod+\` and ChatGPT web `Mod+Shift+S`. Keep `mod+b` off in the terminal on Windows/Linux (Ctrl+B is tmux's prefix). Earlier verdict was keep `mod+\`: same as Gemini. `Mod+B` is more common (T3, VS Code, StackBlitz, ChatGPT desktop), but in VS Code it toggles the *file* sidebar, which is Lunal's side panel. Monaco doesn't bind `Mod+\` in standalone mode. Keep it off in the terminal: Ctrl+\ is SIGQUIT on Windows/Linux. |
| New task `mod+shift+o` | **Keep** | mod+shift+o | The new-chat key in Gemini, T3 Chat and ChatGPT desktop (§2). It replaces Chrome's bookmark manager on Windows/Linux, as those apps do. Keep it off in the editor (Monaco Go to Symbol), as now. |
| Previous / next task `alt+↑ / alt+↓` | **Keep, but don't fire in text fields on Mac** | alt+arrowup / alt+arrowdown | On Mac, ⌥↑/⌥↓ move the caret to the start or end of the paragraph in the message box (`StandardKeyBinding.dict`). Today the command only skips the editor and terminal. The editor skip matters too, because Monaco uses Alt+↑/↓ to move lines. T3 Chat's `Alt+Mod+↑/↓` is worse for Lunal: GNOME takes Ctrl+Alt+↑/↓ for workspaces, and Monaco takes ⌥⌘↑/↓ for adding cursors. |
| Views `g c / g e / g b / g d` | **Keep** | — | GitHub-style "G then …" sequences (§2.9). Let users turn off single-key shortcuts, as GitHub does. |
| Go to file `mod+p`, `t` | **Keep** | mod+p, t | Same as VS Code, StackBlitz, Replit, Codex, and GitHub (`t`). This replaces Print, as those apps do. Keep it off in the terminal (Ctrl+P is previous history). |
| Toggle side panel `mod+alt+b` | **Keep** | mod+alt+b | VS Code's secondary sidebar key (src). It replaces Chrome Mac's bookmark manager (⌥⌘B), which VS Code also does. |
| Files / search panel `mod+shift+e / f` | **Keep** | mod+shift+e, mod+shift+f | VS Code, StackBlitz, Codex. |
| **Changes panel `mod+shift+g`** | **Change on Mac** | **ctrl+shift+g** (⌃⇧G on Mac, Ctrl+Shift+G elsewhere) | VS Code ([docs](https://code.visualstudio.com/docs/reference/default-keybindings)) and Codex ([commands](https://learn.chatgpt.com/docs/app/commands)) both use ⌃⇧G on Mac. ⌘⇧G is "find previous" in Chrome Mac ([accelerators_cocoa.mm](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/cocoa/accelerators_cocoa.mm)) and in Monaco on Mac ([findController.ts](https://github.com/microsoft/vscode/blob/main/src/vs/editor/contrib/find/browser/findController.ts)). Lunal also has a file search panel, where ⌘⇧G as "previous match" is the expected meaning. |
| Toggle terminal ``ctrl+` `` | **Keep** | ctrl+` | Used by every coding tool here (§1). xterm sends nothing for Ctrl+`, so it also works with the terminal focused. |
| Focus message box `/` | **Keep, add `shift+escape`** (updated after the in-app check) | /, shift+escape | ChatGPT web (confirmed in-app) and Gemini both use ⇧Esc. Also: GitHub uses `/` for search. Optional: T3 Chat's "start typing to focus the composer", or Gemini's Shift+Esc. Shift+Esc replaces Chrome's Task Manager on Windows/Linux. |
| Stop the agent: Escape in the box | **Keep** | escape | Same as Gemini and Claude desktop. An optional extra is `mod+.` (ChatGPT Mac app). It replaces Chrome Mac's "stop loading", which is harmless in an SPA, and it would work outside the box. |
| New chat tab in a task (none) | **Add** | mod+alt+o | It pairs with mod+shift+o (new task). ChatGPT desktop uses ⌘⌥O for "new standalone chat". Neither Chrome nor Monaco binds ⌘⌥O / Ctrl+Alt+O. Keep it off in the terminal on Windows/Linux, where xterm sends ESC+^O. *Judgement call; no app has exactly this action.* |
| Previous / next chat tab `[` / `]` | **Keep** | [ , ] | The desktop apps' `Mod+Shift+[ / ]` and `Ctrl+Tab` are browser-reserved (§4.1). Single keys only fire when not typing, so they're safe. |
| Editor command palette `mod+shift+p`, `f1` | **Keep both** | mod+shift+p, f1 | VS Code's keys. Firefox reserves Mod+Shift+P (private window), so F1 is needed there, which is VS Code's own documented workaround ([docs](https://code.visualstudio.com/docs/remote/vscode-web)). Standalone Monaco itself only has F1. Add `mod+shift+p` to `BROWSER_KEYS`, or show a "Firefox: use F1" hint. |
| Attach files (none) | **Add** (after the in-app check) | mod+u | ChatGPT web and Claude.ai both use ⌘U (§2.1, §2.3). It replaces Chrome's view-source, which those apps also do. Only in the message box's page; off in the editor and terminal. |
| Copy last response / code block (none) | **Optional** | mod+shift+; (last code block) | ChatGPT web's documented key ([release notes](https://help.openai.com/en/articles/6825453-chatgpt-how-to-use-chatgpt)). Avoid Mod+Shift+C: it's DevTools Inspect in Chrome on Windows/Linux. |

### Other notes for Lunal

- **Desktop view.** Browser-reserved keys (⌘W, Ctrl+Tab and the rest) can't reach the remote desktop in a normal tab. Chrome does pass them in fullscreen ([`IsReservedCommandOrKey`](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/browser_command_controller.cc)), and Firefox forwards reserved keys when fullscreen keyboard lock is on ([GlobalKeyListener.cpp](https://github.com/mozilla-firefox/firefox/blob/main/dom/events/GlobalKeyListener.cpp)). Fullscreen plus the Keyboard Lock API (`navigator.keyboard.lock()`) is the way to send them to the remote machine.
- **Installed PWA.** Chrome reserves no keys in an installed web-app window, so Mod+W, Mod+T and Mod+N would all reach Lunal there.

---

## 6. Unconfirmed and what was tried

- **ChatGPT web and Claude.ai:** now confirmed from their in-app lists, read signed in (§2.1, §2.3). Only the Mac keys were observed; Windows/Linux keys remain **unconfirmed**. ChatGPT's "copy last response ⌘⇧C" from third-party sites isn't in its list.
- **Gemini on Windows/Linux:** only the Mac dialog was observed.
- **T3 Chat:**
  - The defaults come from a minified production bundle, not readable source, and the file hash will change.
  - What Escape does in the composer wasn't determined.
- **Perplexity, Cursor web agents, v0, CodeSandbox:** not documented in primary sources, or not researched.
- **Replit defaults:** no current default list is published. ⌘P and Ctrl+Enter come from a 2023 blog post. The in-app check wasn't possible: replit.com redirected to sign-in in the user's browser.
- **Bolt.new:** ⌘/ and `?` open no shortcut list (checked signed in on 2026-12-18).
- **Safari's reserved keys:** Safari is closed source. WebKit lets pages see ⌘-keys first.
- **Firefox Ctrl+Tab / Ctrl+PgUp/PgDn:** whether they're reserved wasn't traced.
- **Chrome DevTools keys** (F12, Ctrl+Shift+I/J/C): whether a page can override them wasn't tested.
- **VS Code docs** list "Ctrl+Shift+Alt+N" as the web workaround for closing an editor. The source has no such binding.
