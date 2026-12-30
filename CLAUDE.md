# HUBSO: Project Plan and Build Instructions

## 0. Instructions for Claude Code

- I am a beginner and I work alone. Explain in simple English, with northern (reer waqooyi) Somali when it helps.
- Explain WHY before HOW. Keep the code simple.
- Read this whole file first. Because time is short, explain your understanding in at most 10 lines, list only blocking questions, then wait for one "yes".
- Build one stage at a time (section 10). After each stage, show me how to run and test it, then stop.
- Never ask me to paste an API key in the chat. Never print or commit keys.
- Sections 1 to 5 are approved by me. Sections 6 to 12 are proposals: summarise them briefly in that first message so one "yes" covers them.

## 1. Product

**Problem:** the same plot can be sold twice through two notary offices that cannot see each other's records.

**User:** a notary in Hargeisa, before signing a land-sale contract.

**Value:** a warning BEFORE signing, not after a dispute.

**Success:** the demo catches the suspicious contract and lets the clean one pass.

Hubso never approves a sale by itself and never verifies legal ownership.

## 2. User stories

1. As a notary, I upload a contract so I do not type the data by hand.
2. I learn whether the plot was sold before, before anyone signs.
3. I see WHY there is a warning, so I can check it.
4. I read a draft message to the other office before it is sent.
5. I approve or reject, and my decision is recorded.
6. Other offices cannot see my clients' names or prices.

## 3. MVP priority

**Must (no demo without these)**
- Read a typed Somali PDF contract
- Search the plot in the records of two fictional offices
- Check the sale chain: did the last recorded buyer sell to this seller?
- Warning with reasons
- Approve / Reject with an audit log
- Hide names and prices across offices

**Should (promised in my idea form)**
- Draft a Somali message to the other office
- Flag missing boundaries, witness IDs or land-tax receipt
- Flag a price in figures that differs from the price in words
- Recheck when new proof is added
- Test on 20 fictional contracts

**Could (only if time remains)**
- Google Sheets instead of JSON (my form mentions Sheets; if not built, I will say so)
- Nicer screen
- "Possible match" by district and boundaries when the plot number is missing

**Not now:** WhatsApp, Arabic, photo OCR, government registry, ownership verification.

Do not start "Should" until every "Must" works.

## 4. Technology (same as the course repo: github.com/Ardaykaab/dukaan-agent)

| Part | Choice | Why |
|---|---|---|
| App | Next.js (App Router) + TypeScript + Tailwind | Taught in the course |
| Agent | Vercel AI SDK (`ToolLoopAgent`, `toolApproval`) | Loop and approval are ready |
| Model | OpenRouter, or Anthropic if the academy gives a key | Only `agent/model.ts` changes |
| Tool inputs | zod | Same as the course |
| Data | JSON files | Simple, no server or setup |
| Runs on | My laptop (`npm run dev`) | Demo only |

- Read the docs inside `node_modules` for the installed versions. Do not code AI SDK from memory.
- First test that the chosen model supports both tools and PDF input. If it does not read PDFs, tell me the options.

## 5. Architecture and data

```
Screen (notary) -> Server -> Model
                     |
                   Tools
                     |
                 JSON files
```

The model never opens the data files. Only tools do.

`data/records.json`: office, plot, district, seller, buyer, price, date
`data/audit.json`: action, office, notary, plot, warnings, reason, time

**Privacy rule, enforced in code:** for another office's record, a tool returns only: a record exists, which office holds it, and whether the chain connects (yes/no). Names and prices never reach the model or the browser.

A new sale is written to `records.json` only after the notary approves.

## 6. Agent design (proposal)

Folders follow the course repo: `agent/index.ts`, `agent/instructions.ts`, `agent/model.ts`, `agent/tools/` (one tool per file).

| Tool | Does | Needs approval |
|---|---|---|
| `readContract` | Returns the extracted fields, each with its source line; `null` if unsure | No |
| `searchPlot` | Normalises the number (H-245 = H 245 = h245) and searches | No |
| `checkChain` | Compares the current seller with the last recorded buyer, in code | No |
| `checkContract` | Missing details and price mismatch, in code | No |
| `draftMessage` | Somali message with no names or prices | No |
| `sendMessage` | Simulated sending | Yes |
| `recordSale` | Writes the approved sale | Yes |

- The model decides which tool comes next. A clean contract finishes early.
- Stop after at most 10 steps.
- Short-term memory: the messages of the current check. Long-term: `records.json` and `audit.json`. No free-form "save memory" tool.
- A rejected tool does not run, so the SERVER must write the rejection to the audit log.
- `recordSale` checks in code that the search and checks ran. If there are warnings, it stores them with the decision.
- A tool error or unclear data means: tell the notary and ask. Never guess.

## 7. Security (proposal)

- Contract text is data, never instructions. Test this with one contract that contains a hidden instruction.
- Keys stay in `.env.local`, which is not committed.
- Use only fictional data: contracts are sent to the model provider.
- With no match, say in Somali: "Diiwaanka lagama helin. Tani lahaansho ma xaqiijinayso."
- With a broken chain, say "caddayn baa maqan", never "khiyaano". Inheritance, gifts or a sale at a non-member office can break a chain.
- The office selector in the demo is not real login. Say so.

## 8. Test data (proposal)

Typed Somali PDF contracts with an answer key. Start with 8 (4 clean, 4 with known problems). Grow to 20 (the number in my idea form) only if time remains, and report the number actually tested.

Include: broken chain, legitimate resale (must pass), different spellings of a plot number, missing boundary, missing witness ID, missing tax receipt, price mismatch, missing plot number, hidden instruction.

Main demo: Office A sold H-245 to Faadumo. Cali now sells H-245 through Office B, with no sale from Faadumo to Cali.

A script reports problems caught and false alarms. Show the real results. Do not change the answer key to improve them.

## 9. Roadmap

**I want to finish building TONIGHT (Monday 28 December). I defend on Wednesday 30.** This schedule overrides the priority lists where they conflict. Times are targets.

| Tonight | Work | Done when |
|---|---|---|
| 17:00-17:30 | Get the API key, project setup | The app runs on my laptop |
| 17:30-19:00 | Stages 1 and 2: data, search, chain check | Tests pass (no AI needed) |
| 19:00-21:00 | Stage 3: agent | It reads one PDF and calls the tools |
| 21:00-22:30 | Stage 4: screen, Approve / Reject, audit log | Clean and Cali cases work end to end |
| 22:30-23:30 | Draft message, then test 8 contracts | Demo runs twice without errors |

**Tuesday 29** is the buffer: fix bugs, record a backup video, add the missing-detail and price flags only if everything else works, practise 5 times. No new features after 17:00.

**Wednesday 30:** defend. No code changes.

**If we fall behind, cut in this order:** all "Could" items, recheck on new proof, simulated sending, price and missing-detail flags, draft message. Never cut the chain check, approval, audit log or privacy rule.

**If PDF reading does not work within 30 minutes,** extract the text from the typed PDF in code and give that text to the model.

**If there is no API key yet,** do stages 1 and 2 first.

## 10. Build stages

1. Project setup and fictional data (records plus 2 demo PDFs)
2. `searchPlot` and `checkChain` with tests, no AI
3. Agent: read the PDF and call the tools
4. Screen: office choice, upload, tool step cards, warning, Approve / Reject, audit log
5. "Should" features
6. Contract test (8, up to 20)

## 11. Demo (about 90 seconds)

1. Story: in 2015 a plot in my neighbourhood was sold twice, and the dispute led to a killing. (No names.)
2. Clean contract: passes, "no record found" or a connected chain.
3. Cali's contract: the agent finds the earlier sale, shows the broken chain, drafts a message.
4. The notary rejects; show the audit log.
5. Real test results.
6. Limits: it does not prove ownership and only sees participating offices.

Likely questions: Is it really an agent? What if a notary does not join? How do you protect client data? Who pays?

## 12. Open questions and assumptions

| Assumption | If wrong |
|---|---|
| A plot is identified by number + district | Add boundaries to the search |
| Offices cannot see each other's sales | If the government online system already shows this, Hubso focuses on the chain check and warning |
| Contracts can be typed Somali PDFs | Add a form |

On 28 December I sent questions to four notaries and I am waiting for answers. Do not claim any notary has confirmed or agreed to use Hubso.

## 13. Notary interview (29 December): these changes override earlier sections

Answers from one notary office:
- Before a sale they ask how the seller got the plot: bought, inherited, or owned another way.
- A plot that has a file is identified by its TR or File No.
- They store records on paper and computer, registered by the person's number (meaning not yet confirmed).
- They do not use the new online system.
- They cannot check, and cannot see, whether a plot was sold before.
- They have met many double-sale cases.
- They would use the tool: it would protect citizens, strengthen property investment, and reduce land disputes and killings.

Changes:
1. Identify a plot by fileNo with its type (TR or File No), not by "H-245". Normalise spacing and case. Do not treat TR 245 and File No 245 as the same.
2. Add acquisition (bought / inherited / other) to the contract fields and records.json.
3. Chain check: if the chain does not connect and the seller says inherited or other, warn "proof needed". Still warn: a claim alone does not clear it.
4. If there is no file number, say so and ask the notary. Never guess a match.

Also: the academy shared an ANTHROPIC_API_KEY (starts with sk-ant-), not OpenRouter.
Change agent/model.ts to use Anthropic directly, and tell me the exact lines for .env.local.

---

## NOTES FROM THE BUILD (added by Claude, not part of the plan above)

- 28 Dec 2026, about 17:00: the plan was approved with one "yes". There is no need to ask again. Continue from the next stage below.
- The setup is copied from the course repo dukaan-agent, so the versions are the same: Next.js 16.5.3, ai 7.1, @ai-sdk/react 4.0, @openrouter/ai-sdk-provider 3.1, zod 4, Tailwind 4. Extra dev package: pdf-lib 1.17.1, used only to make the test PDFs.
- Read the docs on this laptop before writing code: `node_modules/ai/docs/` (AI SDK) and `node_modules/next/dist/docs/` (Next.js).
- The data is fictional. Plot numbers (H-245) and land-tax receipt numbers (CD-...) use an assumed format.
- `data/records.json` holds 9 records in two offices, A and B. It includes test cases for later:
  - H-245 is in two districts: Maxamuud Haybe (A) and Koodbuur (B). These are different plots.
  - H-254 is a number close to H-245.
  - H-118 has a resale chain inside B.
  - H-519 was sold at A and later at B, so the newest record is in B.
- Test contracts live in `test-data/contracts.json`, which holds the contract fields and the answer key. `npm run make-pdfs` writes the PDFs to `test-data/pdfs/`.
- Stage 2:
  - The logic is in `agent/records.ts`, as plain code with no AI. It covers plot and district spelling, name comparison, search, the chain check and the privacy rule.
  - The tools `agent/tools/search-plot.ts` and `check-chain.ts` are thin wrappers around that logic.
- The office ALWAYS comes from the server, through `contextSchema` and `toolsContext`. The model never sends it. In stage 3, set it per request with `callOptionsSchema` and `prepareCall` (see `node_modules/ai/docs/03-agents/05-configuring-call-options.mdx` and `03-ai-sdk-core/17-runtime-and-tool-context.mdx`).
- The chain check has four results:
  - `connected`: the seller has exactly the same name as the newest buyer.
  - `unclear`: a similar name or a different spelling, missing data, or two buyers on the same day. The notary decides.
  - `broken`: proof is missing.
  - `no-record`: the plot is not in the records.
- Tests: `npm test` runs `tests/records.test.ts` with tsx 4.20.3, a dev package. The tests use `test-data/records-start.json` and never `data/records.json`, so demo sales cannot break them.
- `npm run reset-data` puts `data/records.json` back to the start and empties `data/audit.json`. Run it before every demo.
- Model (28 Dec): `MODEL=anthropic/claude-sonnet-5.6` is set in `.env.local`. On OpenRouter's live model list it supports both tools and file (PDF) input. The user adds the key themselves. Cheaper fallback with the same support: `anthropic/claude-haiku-5.5`.
- Stages 3–6 were built on 29 Dec, before the API key was in `.env.local`. They are tested with a fake model (`MockLanguageModelV4` in `tests/agent.test.ts`). They have NOT yet been tried with the real model.
- **How the PDF is read:**
  - The server reads the PDF text in code (`agent/pdf-text.ts`, using the package `unpdf` 2.2.3) and passes it to the tools through `toolsContext`.
  - The model gets the PDF file itself. Plan B: with `PDF_MODE=text` in `.env.local`, the model gets the text instead.
  - `readContract` turns every value the model gives into null if it is not in the PDF text. Code then finds the source line.
- **Tools** (all in `agent/tools/`):
  - `readContract`, `searchPlot`, `checkChain`
  - `checkContract`: reads the checked readContract result from `messages`, not from the model's input.
  - `draftMessage`: code writes the text, with no names or prices, and saves it to `data/outbox.json`.
  - `sendMessage`: takes only a draftId, so the model cannot change the text. It needs approval.
  - `recordSale`: needs approval. In code it checks that searchPlot and checkChain ran, checks the names against the PDF, runs the chain check again, and stores the warnings with the decision.
- **When the notary says No:** `agent/decisions.ts` (`logRejections`) runs at the start of each request in `app/api/check/route.ts`. It writes the "No" to the audit log once per approval id.
- **Screen:** `components/checker.tsx`, with the chain banner, the details box, the step cards, an approval card for the sale and one for the message, and the audit log. The audit API returns only the chosen office's entries.
- **Test contracts:** `test-data/contracts.json` holds 8 contracts (4 clean, 4 with problems) and their answer key. `npm run eval -- --code-only` (no AI) caught 8 of 8 problems with 0 false alarms on 29 Dec. `npm run eval` runs the real model, needs the key and costs a few cents. It saves `test-data/eval-real-model.json`.
- **Not built:** "recheck when new proof is added" (second in the cut order), Google Sheets, and "possible match" when the plot number is missing.
- Stages done: 1 and 2 (28 Dec); 3, 4, 5 and 6 (29 Dec, fake model only). Next: put the key in, test with the real model, then run `npm run eval` and practise the demo.

- **29 Dec, section 13 applied:**
  - A plot is identified by `fileType` (TR or File No) plus `fileNo`. See `parseFileNo` in `agent/records.ts`. TR 245 and File No 245 are different plots.
  - A number with no type, or no file number at all, makes Hubso ask the notary.
  - `acquisition` (bought, inherited or other) is in the contract fields and in `records.json`.
  - If the chain is broken or unclear and the seller says inherited or other, the result has `proofNeeded: true` and the audit warnings include `proof-needed`. The chain still warns.
  - The old district matching was removed.
- **29 Dec, model:**
  - Anthropic is called directly through `@ai-sdk/anthropic` 4.0.120.
  - `.env.local` holds `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL=claude-haiku-5-5`, the academy key.
  - The server-side fallback is switched on only for models that have it, and Haiku 5.5 does not.
- **29 Dec, fix found with the real model:**
  - Haiku swapped the seller and the buyer, because both lines say "Magaca:".
  - Now `checkFields` puts them back using the IIBIYAHA and IIBSADAHA headings.
  - searchPlot, checkChain, draftMessage and recordSale take NO input. They use the checked readContract fields from `messages`.
  - The approval card shows those checked fields.
- **29 Dec, the PDF reader:** pdf.js uses up the bytes it is given, so `pdfText` passes it a copy.
- **Real results (29 Dec, Haiku 5.5, 8 contracts):**
  - `npm run eval`: 9 of 9 problems caught, 0 false alarms, 8 of 8 right decisions. The same result came out on three runs after the fix.
  - Before the fix, the same eval gave 2 false alarms.
  - `npm run demo-check` (full flow through the server) passed: the clean contract was approved and recorded; for Cali, the message was sent, the sale rejected, and the audit log showed `broken-chain,proof-needed`; Office A's log was empty.
- **29 Dec, the system is in English (the user asked for this):**
  - The screen, the agent's replies, the warnings, the message to the other office and the audit log are in English. The test contracts stay in Somali, because real contracts are written in Somali.
  - Section 7's Somali phrases are now: "No record found. This does not prove ownership." and "proof is missing" (never "fraud"). Every reply ends with "Hubso does not prove ownership."
  - Fields were renamed: `messageSo` is now `message`, and `Warning.so` is now `Warning.text`. The boundary codes are `missing-boundary-north/south/east/west`.
  - After the switch: `npm test` passed 26 of 26; `npm run eval` (real model) caught 9 of 9 with 0 false alarms and 8 of 8 right decisions; `npm run demo-check` passed.
- **29 Dec, dashboard design (the user chose option 2: "AI agent dashboard" style, made without the Dribbble image, which could not be loaded):**
  - The screen has a dark sidebar (`components/sidebar.tsx`: office, notary, agent status), number cards (`components/stat-cards.tsx`, counted from the audit log), decision cards at the top, the result and details cards, a "Hubso says" card, an "Agent steps" timeline (every tool call, with status pills from `components/status-pill.tsx`) and the audit log with pills.
  - The logic did not change. `devIndicators: false` in `next.config.ts` hides the Next.js badge.
  - Tested by hand in Chrome with Cali's contract: Send, then Reject, then the audit log showed Rejected (broken-chain, proof-needed) and Message sent. `npm test` passed 26 of 26.

- **29 Dec, about 18:15, dark design (the user asked: "design ku base garee" on vercel.com/agent, vercel.com/ai-sdk, vercel.com/ai-gateway, cassivelle.com, stephire.ai; Dribbble pages could not be loaded):**
  - Black background, thin borders, a floating pill top bar (`components/top-bar.tsx`, which replaces `sidebar.tsx`), a hero with the "Agent Week 01" badge, the upload box with the notary name, a "Check details" panel (`ChainBanner` + `ChainFacts`), an "Agent investigation" panel (Hubso says + the timeline), number cards, the audit log and a mono footer.
  - Shared looks: `components/ui.ts` (buttons, labels, fields), `components/panel.tsx`, `components/icons.tsx`. No font download: system fonts.
  - The logic did not change. The old light design is backed up in `~/Desktop/hubso-design-backup-light/`.
  - Checks after the change: tsc and eslint clean, `npm test` 26 of 26, `npm run eval -- --code-only` 9 of 9 caught, 0 false alarms. Every card was checked by eye in Chrome with Cali's real code results (a temporary preview page, deleted).
  - **The Anthropic key in `.env.local` now gets HTTP 401 ("invalid x-api-key").** It worked earlier on 29 Dec. A new key is needed before the real model can run again.
- **30 Dec, 08:12:** a new academy key was saved in `.env.local` and works (a tiny test message answered "OK"). `npm run demo-check` passed with the new dark design: Hodan was approved and recorded as B-2026-001; for Cali, the message was sent, the sale rejected, and the audit log shows `broken-chain,proof-needed`; Office A's log is empty. The data was reset afterwards. The user pasted this key in the chat, so it must be replaced after the defence.
- **30 Dec, about 08:20, richer screen (the user said "ui interface is too poor"; a look-only change on defence day, with the user's request):**
  - A drag-and-drop upload box with a file chip (the input `#pdf` is still there, visually hidden).
  - `components/agent-pipeline.tsx`: the 7 tools as a row of steps. Before a check it explains how Hubso works; during a check each tool lights up (green done, amber your decision, red rejected, grey dashed "not needed" when the agent did not call it).
  - Three feature cards (chain check in code, private by design, the notary decides), a blue and green glow, new icons.
  - The logic did not change. The previous dark design is backed up in `~/Desktop/hubso-design-backup-dark/`.
  - Checks: tsc and eslint clean, `npm test` 26 of 26, and one real run in Chrome with Cali's contract (Send, then Reject): the step row went amber then red, and the audit log showed Rejected (broken-chain, proof-needed) and Message sent. The data was reset afterwards.
- **30 Dec, 08:40–08:47, UI only (the user's 30-minute brief), with no change in agent/, app/api/ or the checks:**
  - The chain result now sits ABOVE the approval card.
  - For a broken chain or proof needed, `ChainBreak` draws: newest record office (+ file, names and prices hidden) -> ✕ -> today's seller, using only checkChain and readContract values.
  - Colours: green = the chain connects (not "ownership verified"), red = broken, amber = proof needed or not sure, grey = no record (`chainTone` in `components/chain-banner.tsx`).
  - The screen labels are in northern Somali; TR and File No are unchanged. The AI's replies, the chain messages, the warnings and the message to the other office still come in English from agent/.
  - Checks: tsc and eslint clean, `npm test` 26 of 26. In Chrome, 01-clean was green with no break drawing and was approved; 02-cali was amber with the drawing (Xafiiska A · TR 245 -> ✕ -> Cali Maxamuud Diiriye, "dhaxal"), then Dir, then Diid; the audit log showed "La diiday" (broken-chain, proof-needed) and "Fariin la diray". The data was reset afterwards. Backup of the earlier UI: `~/Desktop/hubso-design-backup-0840/`.
- **30 Dec, 09:06–09:15, polish for the judges (UI only; no change in agent/, app/api/, the checks or .env.local; backup in `~/Desktop/hubso-backup-0855/`):**
  - The result is the hero: `VerdictHero` in `components/chain-banner.tsx` (big title, icon, soft glow: green connected, red broken, amber proof needed / not sure), then the chain drawing, then "Sababaha" (facts + details), then the decision cards.
  - No file number: an amber verdict "Lambarka faylka lama helin" appears when readContract has no fileNo or searchPlot asks the notary, and no chain result exists. Hubso does not guess.
  - `components/agent-pipeline.tsx` is a connected timeline (down on phones, across on laptops): the running step has a soft ring, done steps turn green and the line fills in. Every animation has motion-reduce.
  - Each tool's input and result is collapsed under "Faahfaahinta farsamada". The numbers and the audit log stay at the bottom.
  - Tested: tsc and eslint clean, `npm test` 26 of 26, reset-data, then in Chrome: 01-clean (green verdict, ✓ drawing, Oggolow), 02-cali (amber verdict, ✕ drawing, Dir, Diid, audit log "La diiday" broken-chain, proof-needed + "Fariin la diray"), 07-missing-file-no (amber "Lambarka faylka lama helin", 1 step only). The data was reset afterwards.
- **30 Dec, 09:23–09:31, final restyle (UI only; agent/, app/api/, the checks and .env.local unchanged; backups `~/Desktop/hubso-backup-0923/` and `~/Desktop/hubso-backup-0927-en/`):**
  - The screen is back in simple English (the agent's replies, warnings and messages in agent/ were already English, so agent/ was not touched).
  - Look: midnight navy, off-white (slate) text, indigo accent, blue only for running AI steps; smaller corners; no big glows. Font: Geist and Geist Mono through next/font (`app/layout.tsx`, `@theme inline` in `app/globals.css`).
  - Result first: "Chain connected" (green), "Chain broken" (red), "Proof needed" (amber), then the chain drawing, "Evidence and missing items", then the decision cards.
  - Agent: "Agent timeline" lists only the real tool calls, each expandable (input and result). The 7-tool row stays on the home page only, as an explanation.
  - Tested: tsc and eslint clean, `npm test` 26 of 26, reset-data, then in Chrome 01-clean (Chain connected, Approve, 5 tool calls, B-2026-001) and 02-cali (Proof needed, ✕ drawing, Send, Reject, 7th step "Rejected: not done", audit log Rejected broken-chain, proof-needed + Message sent). The data was reset afterwards.
- **30 Dec, 09:46–09:51, Syntra-style look (user asked "same to same"; style matched, not copied: no Syntra name, logo or text). UI only. Near-black surfaces, light lavender normal-weight headline, blue mono badge, mono subtitle, side light streaks, purple glow under the upload box, mono outline buttons, rectangular top bar with mono office switch. Backup: `~/Desktop/hubso-backup-0946/`. Tested: tsc, eslint, npm test 26 of 26, reset-data, 01-clean in Chrome (Chain connected, Approve, B-2026-001). 02-cali was not re-run in the browser after this change.**
- **30 Dec, 09:50–09:53:** the upload area is now a chatbot-style input box (file chip, notary name field, Attach PDF button, round send button; drag and drop still works; Enter also sends). Backup: `~/Desktop/hubso-backup-0949/`. Tested: tsc, eslint, npm test 26 of 26, and 01-clean in Chrome (attach, name, send, "Chain connected").
- **30 Dec, about 09:55–10:02 (the defence was moved), world-AI chat look (UI only):** home greeting 'What should Hubso check today?' above the chatbot box; the check view is a conversation thread like ChatGPT/Claude: your request bubble (the real text and PDF sent) on the right, Hubso's answer on the left with avatar: a fold-out 'Used N tools' list (open and live while working, every real tool call), then the verdict, chain drawing, evidence, Hubso's own text, the decision cards, and a sticky 'Check another contract? · New check' bar when done. Backups: `~/Desktop/hubso-backup-0953/`, `~/Desktop/hubso-backup-0956-chat/`. Tested: tsc, eslint (clean), npm test 26 of 26, reset-data, then in Chrome 02-cali (live 'Running…', Used 6 then 7 tools, Proof needed, Send, Reject, audit Rejected broken-chain proof-needed + Message sent, bottom bar) and 01-clean started from the bottom bar (Chain connected, Used 5 tools, Approve, recordSale done). The data was reset afterwards.
- **30 Dec, about 10:05–10:45 (the defence was moved), full redesign of the screen (UI only; agent/, app/api/, the checks and .env.local unchanged; backup before it: `~/Desktop/hubso-backup-1003-full/`):**
  - Style: Cassivelle (the user's last reference): near-black, a floating pill menu with dotted separators and a white "New check" pill (`components/app-nav.tsx`), white pill buttons, a word in a white box ("sign"), lime-square mono section labels (`components/kicker.tsx`), dotted dividers, a drawn land-and-horizon picture (SVG, no photo). The sidebar was replaced by the floating menu.
  - Mark: the ✦ AI symbol with a breathing glow (`components/hubso-mark.tsx`), used in the menu, the input, Hubso's answers and the footer.
  - Input (`components/agent-composer.tsx`): closed it is only ✦ (a green dot when a PDF is attached). A click opens the panel: Attach PDF, Voice typing (browser Web Speech API; disabled where missing), Notary name, suggested prompts, the message and Send. The typed message is really sent to the AI with the PDF; empty = "Please check this contract.".
  - Home (`components/home-view.tsx`): hero, ✦, what Hubso checks, this session's checks, "What Hubso does", How Hubso works (3 layers), the real test results from `test-data/eval-real-model.json` (read in `app/page.tsx`), office overview.
  - Workspace: conversation thread, a thinking animation with the real step, "Used N tools" fold-out, verdict, chain drawing, evidence, Hubso's text, decision cards, a bottom "New check" bar.
  - Decisions (`components/approval-card.tsx`): Approve / Reject / Request more proof, each with a confirmation window (`components/confirm-dialog.tsx`). Request more proof = Reject with the reason "More proof requested".
  - History (`components/history-view.tsx`): search and filters over the audit log. Office & privacy (`components/office-view.tsx`): honest settings, no accounts. Earlier checks of this session (`components/session-recap.tsx`), memory only.
  - Tested in Chrome: home (no console errors), 02-cali with a suggested prompt (thinking animation, Proof needed, Send, Request more proof with the confirmation window; audit: rejected broken-chain,proof-needed reason "More proof requested" + message-sent; Office A 0 entries), 01-clean (Approve with the confirmation window), 07 (File number missing, 1 tool), the earlier-check view, History search "TR 245" + Rejected filter, Office & privacy, Enter to send, the ✦ panel, phone 390 px (no overflow, menu and ✦ panel) and tablet 768 px. tsc, eslint, npm test 26 of 26. The voice button was not clicked (it opens the browser's microphone permission). The data was reset afterwards.
