# Build decisions

Decisions made during the build, with the reason. Product decisions stay in product-foundation.md.

## B1. Job queue: Inngest (M0)

CLAUDE.md asks to pick Trigger.dev or Inngest in M0. We pick **Inngest**.

- It installs from the Vercel marketplace in a few clicks and sets its own keys in Vercel, so there is no extra secret to copy by hand.
- The jobs run inside the Menab app on Vercel, so there is one codebase and one deploy.
- Each step of a job retries on its own, and a job can wait for a provider's callback (`waitForEvent`) without using server time. That fits the AI layer: hold credits, call Kie.ai, retry once, switch to fal.ai, save the file, then charge.
- Trigger.dev would also work. It is stronger for single tasks that run for many minutes on its own servers, but our long waits are for provider callbacks, which Inngest handles without that.

Inngest is installed when the AI layer is built (M1 provider test and M5), not in M0, because M0 has no AI jobs.

## B2. Invites by link, not email (M0)

Supabase's built-in email only sends to members of the Supabase organization, and is limited to a few emails an hour. So the Admin creates a one-time invite link on the Team page and sends it on WhatsApp or email. A custom sender on menab.si can be added later if Ibrahim wants invite emails.

## B3. Hosting regions (M0)

Supabase in Frankfurt (eu-central-1), approved by Ibrahim on 3 Nov 2026 for internal testing. Vercel functions run in Frankfurt too (`vercel.json`), so the app sits next to its database.

## Noted for later (from Ibrahim's M0 test, 4 Nov 2026)

- **Menu layout:** move the logo, workspace name, language switch and log out into the side menu, like Claude or ChatGPT, on the computer and on the phone, instead of the top bar. Do it when the remaining screens (login, home and projects) are designed. Not urgent; building comes first.

## B4. Dark only, compact (Ibrahim, 4 Nov 2026)

The app uses the Dark theme from `design-system/tokens.css` everywhere; the Light theme is not used for now. Text, cards and buttons are one step smaller than in the first screens (overrides at the end of `src/app/globals.css`). The side menu holds the logo, workspace, New project, the areas, and at the bottom the account, language and log out, like Claude. The orange accent rule is unchanged.

## B5. Provider test stopped, build first (Ibrahim, 4 Nov 2026)

Round 1 showed Kie.ai works end to end: jobs start, finish, files are saved to our storage and real costs are read back. Kling 3.0 made all clips. To save money, testing stops here and models are judged inside the real app as projects run. The test page stays under Settings for later rounds.

## B6. Ranked model lists (Ibrahim, 4 Nov 2026)

Each media task offers a short ranked list: 10 image models, 10 video models, 3 voice models, each with what it is good for and its starting price on Kie.ai. Number 1 is the top-rated. Lists live in `src/lib/ai/catalog.ts`; the Admin picks each task's default in Settings (`model_settings` table). Ranks start from public reputation and move with our own results.

## B7. The brain and voice briefs (M2)

- Claude (`claude-opus-5-5`, Anthropic API, structured outputs) reads the brief chat, fills the brief fields, asks at most 3 questions for required fields, suggests the path with a reason, and writes the stage 1 documents. Refusal fallback is on (`server-side-fallback-2026-07-01`, `fallbacks: "default"`).
- Voice notes are recorded in the browser, saved to our storage, and turned into text by Gemini 3.8 Flash through Kie.ai (Ibrahim's choice), then read by Claude.
- Every AI call is logged in `ai_jobs` with tokens and real cost; a failed call is logged at $0.
- Required brief fields before documents: client, goal, length, formats, language, deadline. Budget is optional.

## B8. Design revision after the M2 review (Ibrahim, 5 Nov 2026)

Replaces B4.
- **Colors:** each person picks Light, Dark or System in Settings → Appearance. Light is the default. Original sizes are back.
- **Frame:** one side menu on every screen, including inside projects. It opens and closes like Claude's (remembered per browser). Top: logo, workspace switcher (the up and down arrows icon), New project (the one orange button), the areas. Bottom: person, language, log out.
- **Stage screen:** back to the first design: stages on top, Page and Board on the top right, steps on the left with their status and a spinner while generating, the open step in the middle, the brief or the assistant on the right, approve bar at the bottom.
- **Board view:** the stage's steps as cards on the dotted canvas; clicking a card opens it in Page view. The live AI cursor comes with M4.
- **Model on the step:** the assistant panel has the ranked model picker with the price; the choice is remembered for the project (`projects.models`). Settings keeps each workspace's default, including a ranked writing model list (Claude Opus 5.5, Sonnet 5.5, Haiku 5.5).
- **Brief panel:** starts from the video (the idea in one line, the story beats, feeling, key message, must show), then delivery, production, and client and timing. Fields came from the Brief screen design and the Workflow Map, not from a real ZAH brief; to be checked against one when available.
- **Voice briefs:** Google's Gemini API on the free tier with Menab's own key (`GEMINI_API_KEY`, optional `GEMINI_MODEL`), Kie.ai as backup. Ibrahim accepted that Google may use free-tier content to improve its models.

## B9. Editing, instructions, languages, free model (Ibrahim, 5 Nov 2026)

- **Edit any document:** Edit opens the document's own fields; saving makes a new version and keeps the old one. The idea and story beats can be edited on the brief panel.
- **Tell Menab what to change:** an instruction box in the assistant panel (Page and Board view) revises the documents from one sentence, for example "make it the father rushing to the supermarket", with the cost shown first.
- **Language menu:** a globe button at the bottom of the side menu, like Google's, with the code beside each language. English and Arabic are complete. Amharic, Urdu, Hindi, Indonesian, Turkish, French, Spanish, German, Portuguese, Russian and Chinese are listed as coming soon. The MVP keeps "additional languages" for later; they are added when the interface settles, so each new screen is not translated 13 times while it is still changing.
- **Account menu:** the person's name opens Settings and Log out, to keep the side menu clear.
- **Free writing model:** Gemini 3.8 Flash on Google's free tier is in the writing list, marked "Free, daily limit". Google's free tier covers writing only; image (Nano Banana) and video (Veo) models are paid, so they cannot be offered free. One key's free limit is shared by every Menab user, and Google may use free-tier content, so it suits trying things out, not client work.
- **Smart prompts (planned for M4 and M5):** image and video prompts are not copied from a script line. Menab AI writes each shot's prompt from the whole approved concept: the treatment, visual mood, locked character and location references (with names and descriptions), wardrobe, the shot's size, lens, camera move, light and time of day, the action in order, and what must stay consistent. The person sees and can edit the prompt and the shot options before anything is generated, with the cost shown.

## B10. Backup AI, owner dashboard, quiet composer, languages (Ibrahim, 5 Nov 2026)

- **Automatic backup for writing:** every AI call is tried, retried once, then sent to the other provider: Claude falls back to Gemini 3.8 Flash, Gemini falls back to Claude Sonnet 5.5. The job log records which model answered (`ai_jobs.fallback_from`), and a notice is created (`notifications`).
- **Owner dashboard** (`/owner`, people in `platform_admins` only): AI calls, cost, failures and backups for the last 30 days, a table by model, every notice, and each workspace with its people, projects and AI cost.
- **Credits page:** each workspace sees its own AI spend by project and by model. Balance and top-up come with credits in M5.
- **Composer like Claude's:** "+" adds files (images and PDFs, sent to the model with the message and saved to our storage), and on the right the model, the microphone and a send arrow. Prices sit in the model list and the buttons' tooltips. Connectors and skills under "+" are not in the docs yet; to discuss.
- **Inline editing:** document text and the idea are edited where they are, by clicking; leaving the field saves a new version.
- **Loading:** the Menab mark's three parts light up in turn while Menab AI works; the "Menab AI" label on replies is gone.
- **Top bar:** "Spent" sits in a box, with the globe language button beside it.
- **All 13 languages now:** English and Arabic are written by hand. Amharic, Urdu, Hindi, Indonesian, Turkish, French, Spanish, German, Portuguese, Russian and Chinese are translated from English by Gemini the first time anyone picks them, stored in `translations`, and redone automatically when the English text changes. Urdu is right to left.

## B11. Writing through Kie.ai only, quieter voice, fixed reply box (Ibrahim, 5 Nov 2026)

- **No direct Anthropic account:** every writing model runs through Kie.ai (Claude through `api.kie.ai/claude/v1/messages`, Gemini through Kie's Gemini endpoint). Google's free Gemini key stays for voice and the free writing option. The list: Claude Fable 5, Claude Opus 5.5 (default), Claude Sonnet 5.5, Gemini 4 Argon, Claude Haiku 5.5, Gemini 3.8 Flash (free). Backup rule unchanged: retry once, then the other family.
- **Voice:** always Gemini, no model choice and no seconds counter. The browser records a small WAV file (Gemini does not accept the browser's default WebM), uploads it straight to our storage, and the text lands in the reply box first. The person reads it and decides to send.
- **Uploads:** files and voice notes go from the browser to storage with a one-time upload link, so their size never passes through the app server (which caps each request near 1 MB).
- **"+" menu:** Photos, Files (PDF), and Connectors marked Soon.
- **Stage screen:** one fixed height on a computer. The reply box stays at the bottom, only the messages scroll, and the steps and the right panel scroll on their own.
- **Side menu:** closed by default. On a phone a thin top bar opens it over the page.
- **Board:** the main line of each card (the idea, the summary's opening, the key message, the reason for the path) is edited on the card. "Open page" opens the full step.
- **Loading:** a single dot that grows and fades, like Claude and ChatGPT.
- **Languages:** the interface is translated in small parts, three at a time, each tried twice, so a first switch no longer fails on one long answer.

## B12. OpenAI models, live steps, reliable voice, board canvas (Ibrahim, 5 Nov 2026)

- **Writing models:** Gemini leaves the writing list; OpenAI joins through Kie.ai (`api.kie.ai/codex/v1/responses`). Strongest first: Claude Fable 5, GPT 6 Astra, Claude Opus 5.5 (default), GPT 6.1 Sol, Claude Sonnet 5.5, GPT 6.1 Terra, Claude Haiku 5.5, GPT 6 Luna. Backup: Claude falls back to GPT 6.1 Sol, GPT falls back to Claude Sonnet 5.5. A project still set to a Gemini model uses the default.
- **Answers that are slightly off** (a list sent as text, a number as words, an empty field left out) are put into shape before they are checked. The retry tells the model what was wrong.
- **Time limits:** each model call stops after 70 seconds (90 for the stage documents), so a stuck model moves on to the retry and the backup instead of hanging. The page allows 5 minutes in total.
- **Live steps:** the chat shows what Menab is doing as it happens, like Claude and ChatGPT: reading the message and files, asking the model, retrying, switching to the backup, which brief fields changed, the suggested path, saving. A dropped connection puts the message back in the box; it never breaks the page.
- **Voice:** Gemini 3.8 Flash through Kie.ai first (paid, a fraction of a cent, reliable), tried twice; Google's free tier is the last backup. The free tier answered "high demand" to every voice note.
- **Board:** a canvas. Drag empty space to move, scroll to pan, zoom with the buttons or Ctrl and the wheel.
- **Strategy and deliverables:** tone, length, ratio and platform are dropdowns with "Other…" to type your own; platforms are chips you switch on and off.

## B13. Libraries, templates, settings, workspaces, ready languages (Ibrahim, 6 Nov 2026)

- **Libraries** (information-architecture.md, system-architecture.md): brand kits (logo, colors, fonts, tone, notes), characters (photos, age, who they are, look, wardrobe, voice), locations (photos, city, real or AI, notes) and files (logos, product photos, references, music, footage, documents). Tables `brand_kits`, `characters`, `locations`, `assets`, RLS per workspace. Files go straight to the private `media` bucket under `<workspace>/library/`. Locking a copy into a project comes with M4 (Look and characters).
- **Templates** (mvp-definition.md): Commercial with three ready setups: Ramadan ad, product launch, event recap. Starting one creates a project with the brief already holding length, cutdowns, formats and objective, and an opening message from Menab AI. Document templates are listed with the stage that writes them.
- **Settings** in sections, like Claude: Account (photo, name, password), Workspace, Appearance, Language (all 13), AI models, Notifications, Usage, Get help. The menu under the person's name: Settings, Usage, Language, Get help, Log out. Profile photo in `members.avatar_path`.
- **New workspace:** owners (platform admins) add a workspace from the switcher and join it as Admin. One workspace per company stays the rule.
- **Languages ready ahead:** after each page view, two missing languages are translated in the background (Gemini through Kie.ai), so picking any language switches at once. Google's free tier had refused every translation.
- **Board zoom** scales the layout as it is; the columns no longer change.
- **Stage screen with the menu open:** the steps and the right panel get narrower and their text smaller; the middle keeps its room.
- **Voice:** transcription runs with thinking turned off, to answer faster.

## B14. Stop, steps that stay, memory, Claude streaming, live voice (Ibrahim, 6 Nov 2026)

- **Claude through Kie.ai failed every time** ("Resources are tight", "Internal error", too slow), so GPT took over. Claude now streams (Kie.ai's default mode), thinking is off for chat replies and on for the documents, and a busy answer waits 1.5 seconds before the retry.
- **Stop:** while Menab works, Send becomes Stop. Stopping ends the model call on the server, saves nothing, and puts the message back in the box. Voice notes can be stopped the same way.
- **Steps on one line:** the words change as Menab works; pressing the line shows every step. After the reply the line stays above the answer ("Worked for 9 sec with GPT 6.1 Sol") and opens the same list. Saved in `messages.steps`.
- **Memory** (Ibrahim's request; not in the original docs): Menab keeps lasting facts about a company and its team (`memories`, per workspace) and reads them on every brief turn and on the stage documents. It suggests at most two new facts per turn, shown as a step; people add their own and remove any in Settings, Memory. An Admin can turn memory off (`workspaces.memory_on`). Never IDs or private personal data.
- **Voice:** the words stream into the reply box as Gemini writes them (`/p/[id]/voice`), so they show up sooner.

## B15. Free Google voice, model health, the development loop (Ibrahim, 6 Nov 2026)

- **Voice on Google's free API only, no Kie.ai:** Gemini 3.5 Transcribe, Google's dedicated low-latency speech-to-text model, in smart mode with a short film-and-ad vocabulary; Gemini 3.5 Flash-Lite, 3.1 Flash-Lite and 3.8 Flash on the same free key as backups. The browser sends the recording straight to the voice endpoint while it saves a copy, so the note is not uploaded and downloaded before the model hears it.
- **Model health:** a model whose last two calls in the past 30 minutes failed or were taken over is skipped; its backup answers at once and the steps say so. After 30 quiet minutes it is tried again. Claude through Kie.ai keeps answering "Resources are tight", which is capacity on Kie.ai's side.
- **Owner dashboard in sections, like Settings:** Development, Overview, Models (health in the last 24 hours), Workspaces, Notices, Feedback, AI rules, Tools (language status and "prepare all", memory count).
- **The development loop:** people rate replies (thumbs, with "what went wrong") and send ideas or problems (Settings, Get help). Once a day (Vercel cron with `CRON_SECRET`, or when the owner opens the dashboard and the last report is older than a day) an AI analyst (GPT 6.1 Sol, Claude as backup) reads a week of AI calls, failures, slow models, hand edits after the AI wrote something, feedback and notices, and writes a report with up to 8 proposals. The owner accepts, finishes or dismisses each. An accepted rule joins Menab AI's instructions on every call at once (`ai_rules`); accepted fixes and features copy as one task for Claude Code. Tables `feedback`, `dev_reports`, `dev_items`, `ai_rules`; only the server reads the last three.

## B16. M3, the Creative stage (6 Nov 2026)

- **Outputs 7 to 12** (workflow-map.md): three creative directions, the creative meeting (pick one, notes typed or spoken), the AV script, the director's treatment, the visual mood, and the approval package.
- **Cost first, then the AI runs ahead:** "Write the creative directions" shows its price. Choosing a direction shows the price of the script, treatment and mood together; the script is written first, then the treatment and mood side by side, and each appears the moment it is ready.
- **Script length** (M3 done criterion): the script is asked to add up to the brief's length; if it is more than 2 seconds off, the rows are scaled to fit. The script page shows the total against the target. VO in Saudi dialect Arabic with English beside it, about 2 to 2.5 Arabic words a second.
- **Versions** (M3 done criterion): every AI write, edit and restore is a new version; any earlier version is restored from the Versions menu on each output, stage 1 included.
- **Editing:** every field of the directions, script, treatment and mood is edited in place; "Tell Menab what to change" (with a microphone) rewrites the open output and keeps the old version.
- **Approval:** output 12 lists the five outputs with their status; one Approve opens stage 3 (built in M4). Approved work is read only.
- **Fewer brief questions** (Ibrahim): the brief chat asks only for missing required fields, at most two at a time, never twice, and fills sensible defaults it states in one line. Story, feeling and style move to the Creative stage, where the person picks a direction instead of answering questions.
- **Microphone where speaking is quicker:** the change box, the meeting notes, memory and ideas, alongside the brief chat (`/api/voice`, Google's free Gemini 3.5 Transcribe).

## B17. Full check of the site (6 Nov 2026)

- **Checked:** Supabase security and performance advisors; every server action and endpoint for who may call it; every page in English and Arabic on a computer and in English on a phone (errors, broken pages, text cut off, raw placeholders); signed-out access; how each stage leads to the next.
- **Fixed:**
  - The brief chat, "Write the brief documents", the idea editor and the path could still be changed on the server after stage 1 was approved; they are now locked with the stage.
  - Pressing a write button twice ran the AI twice and charged twice (seen on 5 Nov). Outputs are now claimed while they are written; a second press is refused for 6 minutes.
  - In a Creative run, once the backup answers, the remaining pieces go straight to it.
  - The director's treatment gets 150 seconds before it is stopped (one took 106).
  - Home's "Waiting for your approval" was fixed text; it now lists real projects: approve the brief, choose a path, pick a direction, approve the creative.
  - Dates are shown in Riyadh time everywhere, and the list separator in the steps no longer differs between server and browser (a source of a page error).
  - Signed-out calls to the AI endpoints get a plain 401 instead of the login page.
- **Left as is, on purpose:** four tables with row security and no policies (only the server reads them); young indexes not used yet.
- **For Ibrahim (optional):** turn on leaked password protection in Supabase, Authentication, Passwords.

## B18. Live board, panel tabs, drafts, try again, delete (Ibrahim, 8 Nov 2026)

- **Live board** (information-architecture.md, Board view; screens/StageBoard.png): every stage up to the current one is on the canvas, earlier ones read only; waiting cards are dashed and say what they wait for; the card being written shows a shimmer and the labelled Menab AI cursor glides to it and moves while it writes; a finished card pops in and its text types in; the top bar says what Menab AI is writing. The brief chat is on the board too, in the right panel. Reduced motion shows the result without animation. Dragging cards stays for later (mvp-definition.md).
- **Right panel tabs:** Brief and Assistant (and Chat on the board) as tabs at the top; only the open tab scrolls. The brief is readable from every stage.
- **Drafts:** the unsent message, its files and voice note are kept per project in the browser, so switching to the board or another page never loses them.
- **Try again:** a Creative output that failed, or never got written, shows "Try again" with its price; it writes that output from scratch (the script also writes a missing treatment and mood). A piece stuck "Generating" for over 6 minutes shows as failed.
- **Faster treatment:** a new director's treatment is written in two halves at the same time (the film; the production), each a shorter call. On 8 Nov one took longer than the time limit.
- **Delete project:** Admins and Producers, from the ⋯ menu in the project bar, after a confirmation. Chat, documents, versions and files are removed; the AI costs stay in Credits.

## B19. Seconds on every AI step, Claude on Kie.ai, the route (Ibrahim, 8 Nov 2026)

- **Steps with seconds everywhere:** the brief chat, the brief documents (now streamed through `/p/[id]/documents`, with Stop), "Tell Menab what to change", Rewrite, every Creative run and voice notes show what Menab is doing on one line with the seconds so far; opening the line lists each step with its time. Replies keep their steps and times.
- **Claude on Kie.ai, measured 8 Nov with Menab's own key:** a two-word message with nothing else in it got through about 1 time in 8 on Opus 5.5 and Sonnet 5.5, and 0 to 1 in 5 on Fable 5, Opus 5, Sonnet 5 and Opus 4.8; every failure is Kie.ai's own "Internal error" or "Resources are tight" within about a second. Nothing in Menab's request causes it. Menab now tries Claude up to four times quickly (failed calls cost nothing) before the backup answers, skips a failing model for 30 minutes, and marks it "busy now" in the model menus.
- **The route:** Kie.ai stays the one route for writing, images and video. OpenRouter charges the official prices (Claude Opus 5.5 $4 in and $20 out per million tokens, GPT 6.1 Sol $2 and $10); Menab's own logs show Kie.ai at about a third of that for GPT and well under half for Claude. OpenRouter lists 13 image models (Nano Banana and GPT Image) and 2 video models (Gemini Omni), not Kling, Seedance or Veo. No second route is added (Ibrahim: prices must not differ).

## B20. Switch fast, GPT 6.1 Sol by default (Ibrahim, 8 Nov 2026)

- **No waiting on a model that is not answering:** no quick retries. Claude must start answering within 4 seconds (it streams); a model that is busy, errors or does not start is switched at once to the nearest model of the other family by strength and price (Fable 5 and GPT 6 Astra, Opus 5.5 and GPT 6.1 Sol, Sonnet 5.5 and GPT 6.1 Terra, Haiku 5.5 and GPT 6 Luna). A model that answered but sent something unusable gets one more try. One recent failure skips a model for 15 minutes. Measured: Claude refused, GPT 6.1 Sol took over 4 seconds later.
- **Default writing model: GPT 6.1 Sol.** Workspaces can still pick another default in Settings, AI models.

## B21. Prices shown before an action match the real cost (8 Nov 2026)

- The estimates on buttons were built on official prices and guessed token counts, so "Write the brief documents" showed about $0.07 while Kie.ai charged about $0.009. They now use the token counts and the per-token prices measured in Menab's own AI log: GPT 6.1 Sol about $0.63 in and $2.60 out per million tokens on Kie.ai.
- Measured with GPT 6.1 Sol, Kie.ai against the official (and OpenRouter) price: a brief reply $0.005 against $0.016; the brief documents $0.009 against $0.032; the whole Creative stage $0.042 against $0.14.
- Test data removed (Ibrahim's approval): the test login, the SAMPLE Second Studio workspace with its projects, the SAMPLE Dalla Ramadan ad project, and the sample job and notice. 20 voice files of the deleted sample project remain in storage (the database refuses direct deletes); they can be removed in Supabase, Storage, media.

## B22. M4, Look and characters (8 Nov 2026)

- **Six documents, three calls:** characters with wardrobe (13, 14) and locations with art direction (15, 16) are written side by side, then the shot list (18) with one storyboard frame per shot (17), which needs both. Each pair can be rewritten or changed with an instruction on its own. Characters and locations saved in Libraries are offered for reuse; a reused one keeps its library id, and its first photo guides the frames it appears in.
- **Storyboard frames:** the producer picks Sketch or Photo-real, the image model (Nano Banana 2 by default, the one tested) and the frame shape. The price on the button is the number of frames times the model's price per image. Frames are drawn on Kie.ai three at a time; each image is copied to Menab's own storage (Kie's links expire), its real cost is read back from Kie.ai and logged. A failed frame is tried once more, then on the backup model (Nano Banana 2, or Seedream 5 Pro when Nano Banana 2 failed); a frame that still fails costs nothing. A redraw keeps the earlier image as an older version.
- **Approval:** the stage approves only when every shot has a drawn frame (the M4 done criterion).
- **GPT answers are now streamed:** Kie.ai's gateway cut silent connections after about 30 seconds (HTTP 502), which the long shot list hit every time. Streaming keeps the connection alive; the last event carries the whole answer and its real cost. Measured: the shot list writes on GPT 6.1 Sol in about 75 seconds with no switch.

## B23. Video types (Ibrahim, 15 Nov 2026)

- The brief gets a video type, from the approved list in `video-types.md` (25 types in 7 groups). Menab suggests it from the conversation; the person changes it from a dropdown. The type guides the AI (script shape, length, format, path, shots) and hides the stages and documents that do not apply; nothing written is deleted when the type changes.
- Clips (needs the Edit stage), Film and Series (need a scene level, after M5) show as coming soon.
- Next: a recipe per type, then the dropdown and the hiding.

## B24. Choices, reference pictures, drawing from the bottom bar (Ibrahim, 15 Nov 2026)

- **Choices instead of typing:** shot size, angle, camera move, lens, interior or exterior, time of day, and "made as" for characters and locations are picked from standard film words, each with a small drawing, in English and Arabic (`src/lib/film-terms.ts`). "Other, type it" stays for anything unusual. The AI is told to use the same words, and common short forms (CU, MS, WS, Steadicam) are read as the standard ones.
- **A reference picture per character and location** in stage 3 (photo-real, about $0.04 each on the project's image model). The storyboard frames use them as references so faces and places stay the same, ahead of library photos. M5's reference lock starts from these same pictures.
- **Draw from the bottom bar:** once the shot list is written, the stage 3 bar offers "Draw N frames" with the price.
- **Waiting:** saving to Files and Libraries as branded PDFs or decks (Ibrahim's screenshot: a folder button next to the language button at the top) is to be decided; see the reply on 15 Nov.

## B25. Video types built; neutral default kit; order of work (Ibrahim, 15 Nov 2026)

- **Video types:** the brief has a "Video type" dropdown at the top of the brief panel. Menab picks the type from the conversation (tested: a phone-to-camera skincare ad was picked as a UGC ad) and shows "Suggested by Menab"; the person's own choice shows "Your choice" and Menab never changes it. Each type's recipe (`src/lib/video-types.ts`) goes into the AI's instructions for the brief documents, the Creative stage and stage 3. Steps a type does not need are hidden, and the stage approves without them; nothing written is deleted. Film, Series and Clips show as coming soon.
- **Default brand kit:** when a company has no brand kit, documents use a neutral Menab kit, not ZAH's, so other companies stay comfortable using Menab.
- **Order:** video types, then Files (the folder button at the top) with the first two branded documents (characters book and storyboard), then M5.

## B26. Files and the first branded documents (15 Nov 2026)

- **Files:** a folder button in the project bar, next to the language button (Ibrahim's screenshot), opens the project's Files: the branded documents, and every picture drawn so far with a download link. Treatment, CPS, PPM booklet and call sheets are listed as coming in M6.
- **Two documents:** "Characters and locations" (a cover, then one page per character with its picture, look, personality, wardrobe and plans A and B, then one page per location with its picture, description, dressing and props) and "Storyboard" (six frames to a page with size, angle, move, lens, timing, action and dialogue). 16:9 pages, English or Arabic.
- **How the PDF is made:** each document is a designed print page, saved from the browser's print window ("Save as PDF"). This keeps Arabic text, fonts and pictures exact and costs nothing to run. A server-made PDF can come later if needed.
- **Brand:** the company's first brand kit in Libraries gives the logo and accent colour (a colour too light to read is skipped); without one, the neutral Menab style (B25).
- Steps hidden by the video type are left out of the documents.

## B27. Look approval and the M5 plan for characters (Ibrahim, 15 Nov 2026)

- The look is approved in three steps: the stage 3 character and location pictures, the storyboard that follows them, and the M5 reference lock, which is final before any video.
- Added to M5: digital actors (I29), outfit pictures only when clothes change (I30), and the consent rule for real people (I31).

## B28. Music in M5 (Ibrahim, 15 Nov 2026)

- Music is generated in the Generate stage, next to Voice, as M5's last step (I25, point 2): Menab makes the track with Suno on Kie.ai from the music feeling in the Creative stage, with the price shown first, so short videos (ads, UGC, faceless) come out complete. Suno's commercial-use terms are checked while it is built, and each track is listed in the rights record. Final music licensing and the sound mix stay in the Edit stage (v2). mvp-definition.md is updated to match.

## B29. M5, first part: the Generate stage (15 Nov 2026)

- **One table for everything made in M5** (`gen_assets`): digital actor sheets, outfit pictures, keyframes, clips, voice lines and the music track. Each job's Kie.ai task id is saved the moment it starts, so a clip that takes longer than one request is collected the next time the page loads (or while it refreshes), never lost and never paid twice.
- **34 Reference lock:** each AI character gets a digital actor sheet (front, side and four expressions) made from its stage 3 picture, outfit pictures only when clothes change between scenes, a voice, plus a narrator voice and the frame shape. "Lock the references" is required before keyframes; real people's photos (library characters) need the consent box ticked first.
- **35 Keyframes:** one final picture per shot on Nano Banana Pro, from the locked sheets, outfits and location pictures.
- **36 Video shots:** one clip per shot from its keyframe; Kling 3.0 by default (std, 3 to 15 sec, no sound), Seedance 2.5 as the backup, Veo 3.1 Fast as an option; the prompt of each clip can be edited before making it again.
- **37 Voice and music:** the voiceover lines from the script in the narrator's voice (ElevenLabs Multilingual v2, 13 chosen voices), and an instrumental Suno V6 track from the music feeling (B28).
- **38 Shot review:** approve each clip or reopen it; the stage approves when the references are locked and every shot has an approved clip.
- Prices shown first: Nano Banana Pro about $0.09 a picture, Kling 3.0 $0.07 a second, ElevenLabs $0.03 per 1,000 characters, Suno about $0.06 a track; the real cost is read back from Kie.ai.
- **Still to come in M5:** talking avatars (lip-sync with Kling AI Avatar Pro or Infinitalk) for characters who speak to camera, character voices for dialogue lines, saving digital actors to Libraries, and the stage 5 board cards.

## B30. M5, second part (16 Nov 2026)

- **Dialogue in the speaker's voice:** a line a character says on screen (a shot's dialogue that is not voiceover) is made in that character's own voice from the reference lock, listed under Dialogue in Voice (37).
- **Talking avatars (lip-sync):** in Video shots (36), Kling AI Avatar Pro (about $0.04 a second) or Infinitalk (about $0.015 a second, 480p) make the person in the keyframe say the shot's dialogue line; each is the other's backup. They need the dialogue line first.
- **Save to Libraries:** each character with a picture can be saved to the company's Libraries: its digital actor sheet, stage 3 picture and outfit pictures are copied there, with its look, outfits and voice, so the same face can return in the client's next project. A character already saved under the same name is updated.
- **Board and Files:** the Generate stage shows on the board with counts and keyframe thumbnails; the Files page lists actor sheets, keyframes, clips, voice lines and the music track to download.

## B31. M6: Pre-production (16 Nov 2026)

- **Crew directory** (Team, Crew): department, role, phone, GAMR registration status and number, and the national ID or iqama number. IDs are encrypted in the database with pgcrypto, the key kept in Supabase Vault (nothing for Ibrahim to set up); the app cannot read the encrypted column; the last 4 digits show to everyone and the full number only to Admins and Coordinators through a logged database function; every set, view, clear and export is in `id_access_log` (Admins can read it). IDs are never part of an AI prompt.
- **Stage 4 documents written by AI**, three calls side by side: budget and quote (20) with the equipment list (26); crew needs (22) with the GAMR filming permit data (25); the shooting schedule (31) with one call sheet per day (32). Budget totals, contingency, fee and 15% VAT are recomputed by Menab, never trusted from the model. The producer adds the project's crew from the directory; anyone not registered with GAMR is flagged.
- **PPM booklet (27)** is assembled from the approved work in the Bogshah and NOVA order; **PPM meeting (28)** records the client attendee, date, changes and sign-off; the stage approves only after the sign-off.
- **Branded PDFs** (Files and the stage screens): PPM booklet, CPS as a Sunday to Saturday calendar, one call sheet per day (times, locations with map links, nearest hospital, emergency numbers 911, 997, 998, 999, safety checklist, crew by department, sets), and the permit sheet, where ID numbers are added only at export (full for Admins and Coordinators, masked for others, each export logged).
- **Budget template:** built from industry budget practice adapted to Saudi production, as mvp-definition.md allows; ZAH's own template can replace it when Ibrahim shares it.
- Measured on a test project: the three calls finished in about 110 seconds; one call failed on GPT 6.1 Sol and its backup once and wrote in 24 seconds on "Try again".

## B32. The website (16 Nov 2026)

- A visitor who is not signed in sees the website at menab.si; a signed-in person goes to Home. It follows the brand book's dark cinematic face: one isometric line drawing built from the folded Menab "M" as a box, hairlines with dashed hidden edges and one filled face. The hero shows the folded strip; the walkthrough draws a small production set for each of the seven stages as the visitor scrolls or presses a stage (a laptop with the brief chat and a microphone; the directions board with the Menab AI cursor; a storyboard easel with a lamp; a clapperboard and the shoot calendar; a film camera on a tripod with a light and a film strip; an edit monitor with a timeline; the delivery box with a play button), and shows that stage's screen (the designed stills for now; short clips of the real screens can replace them later). The orange accent appears once, on "Start your project". English and Arabic, with the layout mirrored. Reduced motion shows the drawings without animation.
- Public sign-up stays later (mvp-definition.md): the calls to action lead to the invitation login. "Start your project" goes on to /start after login, which opens a new project's brief chat at once (Admins and Producers; others land on their projects).

## B33. The website follows expo.dev's structure, in Menab's colours (Ibrahim, 16 Nov 2026)

- Ibrahim's direction: the structure, sizes, spacing and behaviour of expo.dev; Menab's dark colours on the page and the cards; a light, dark, auto switcher in the footer like theirs. Nothing of theirs is copied: no illustrations, icons, text or code. Our drawings, our words.
- Top bar: logo, Product (the seven stages, Edit included), Solutions (production houses, agencies, brands, creators), Templates, Pricing, Enterprise, Blog; the globe language menu from the app; Log in and Sign up. Hero: a small headline, Get started and Talk to our team, the logo tile, a "New" pill and a short paragraph. Then the big rounded card "Four moves, one film" whose four steps cycle every five seconds with a progress ring and a pause button beside the drawing; How it works as seven cards; What you get as cards per audience (production houses, agencies, brands, creators and anyone) plus three short promises; Pricing (free while we build it with you, AI at cost, shown first); a closing call to action; a full footer.
- Copy is short and human, written in English and Saudi Arabic rather than translated. Links to pages not written yet open a "coming soon" page with a contact address, so the site never has a dead link.

## B34. The website keeps its first words, and the big card shows Menab's own work (Ibrahim, 18 Nov 2026)

- Words: the first version's copy, in English and Saudi Arabic. Headline "The best video comes from the right steps, in the right order." The headline and copy wait for Ibrahim's talk with his manager before any rewrite. The "What you get" cards (production houses, agencies, brands, creators and anyone) stay, written plainly. "Built for Saudi production" is not used as a title; those four points sit under "Why Menab".
- Look: a pure black page in dark mode, cards in Menab's surface colour, the logo white in dark and black in light, small headline sizes like expo.dev.
- The big card is "Three ways to make it" (AI, shoot, hybrid), not four steps like expo.dev's. Each way plays a small animated copy of Menab's own screens, built in code (no video files): AI shows the brief, the cost, storyboard shots being made and approved, voice and music; Shoot shows the call sheet, crew with GAMR registration, the location permit and the schedule; Hybrid shows a shot list where each shot is set to AI or Shoot. The isometric drawings are removed.
- How it works is one card: the seven stages on one side, the chosen stage on the other with its two lines and the documents it makes. Each item in the Product menu, and in the footer, opens its stage there.
- The language menu is in the top bar only. The light, dark and auto switch sits at the bottom of the footer, next to menab.si.

## B35. The website uses expo.dev's measured colours, sizes and spacing (Ibrahim, 18 Nov 2026)

Measured on expo.dev in a browser on 18 Nov 2026, desktop and phone, dark and light. Only colours, sizes and spacing are taken, never their words, pictures or code. Our content is unchanged. These values live in `src/app/globals.css` under `.site` and will become the website chapter of the design system.

| Part | Dark | Light |
|---|---|---|
| Page | #111113 | #FFFFFF |
| Cards | #18191B | #F9F9FB |
| Soft button, raised panels | #212225 | #F0F0F3 |
| Borders | #363A3F | #D9D9E0 |
| Text, soft text, faint text | #EDEEF0, #B0B4BA, #696E77 | #1C2024, #60646C, #80838D |
| Main button | white with black text | black with white text |

- **Sizes:** headline 48px (closing 64px), section titles 48px, card titles 32px, steps and small card titles 24px, body 16px, top bar and buttons 14px, labels 12px mono. On a phone: section titles 32px, card titles 24px, steps 16px, step text 14px. Rubik reads heavier than Expo's font at the same weight, so headings use 500 and body text 400 to look the same.
- **Spacing:** content 1280px wide with 24px sides (16px on a phone), top bar 68px, buttons 40px high and fully round, cards rounded 40px with 40 to 64px inside, 64px between big cards, 128px between sections (80px on a phone).
- **Hero:** fills the first screen. Headline, the two buttons, the "New" pill and the paragraph sit in one column on the left. The logo tile (178px, rounded 40px) sits on the right inside a burst of fine lines and dots drawn in code. On a phone everything is centred, the tile comes first, the buttons are full width, and the top bar has a menu button that opens every link.
- The tile stays dark with a white logo in dark mode (Expo's is white). Ibrahim can choose the white tile later.

## B36. A short film in the hero introduces Menab (Ibrahim, 18 Nov 2026)

- The logo tile in the hero is replaced by a film, drawn in code like the scenes in "Three ways to make it". Six scenes of six seconds, looping: paying again for the same video (a shoot day, a reshoot, another edit round, the total); Menab takes it one step at a time (the seven stages approved one by one); you approve each step so nothing is made twice (a script approved and locked, the storyboard opens next); the price before every action (the cost on the button, the balance going down, a failed shot costs nothing); choose the model for each job and pay for what you choose (video, voice and music models changing, with the video price); and the close with the logo in its burst.
- A bar under the film shows the six scenes. Pressing one jumps to it, and a button pauses it. It does not play for people who turn motion off.
- The film has no frame, background or dots. In each scene the sentence comes first, then the card, then the last line.
- The first scene lasts 12 seconds and covers all three ways. It shows everything at once, then the word changes from "AI videos" to "shoots" to "hybrid videos", and the bills change with it: failed AI tries; a shoot day, a reshoot and another edit round; a shoot plus AI shots that do not match, then a reshoot. Without a plan, every change starts again from zero.
- The last scene is words only: "From brief to delivery, step by step. Made with AI, shot for real, or both." The film is about 42 seconds.
- The amounts in the first scene are examples, not quotes. The words can change after Ibrahim's talk with his manager.

## B37. Languages are stored with the app (Ibrahim, 18 Nov 2026)

- The 11 languages beyond English and Arabic are no longer translated by AI the first time someone picks one. Their translations are files in the app (`src/lib/i18n/locales`), so switching is instant everywhere, with no "about a minute" wait. The Kie.ai account was below zero, so the translations were written by Claude, not by Gemini.
- Done in full: French, Spanish, German. Portuguese is half done. The others (Turkish, Indonesian, Russian, Chinese, Hindi, Urdu, Amharic) and the rest of Portuguese use the last AI translation saved in the database, then English for anything newer. The owner dashboard shows how many texts each language still has in English, and `npm run i18n:check` lists them.
- New English text is not translated with each change. Ibrahim asks when to translate everything that is missing, in one go.
- The globe language menu is on every page: the website, login and set password, the coming soon page, and the app. The old two-way English and Arabic button is gone.

## B38. Reopening a stage, pictures before the storyboard, a picture model menu (Ibrahim, 18 Nov 2026)

Found while testing the Moringa cream project: the character picture in stage 3 failed with "Invalid key", stage 3 was approved anyway, the storyboard was drawn without the character, and an approved stage could not be reopened.

- **Arabic names in file names:** storage accepts Latin letters only. Pictures are saved under a safe Latin name; the Arabic name stays the label. This was why every Arabic-named character or location failed.
- **Pictures before approval:** stage 3 is approved only when every AI character and AI location has its picture. Real actors, real places and library entries (which have their own photos) are not counted.
- **The storyboard waits:** drawing frames stays off, with a line saying which pictures are missing, because frames are drawn from those pictures so faces and places stay the same.
- **Reopen this stage:** Admins and Producers can reopen any approved stage. The project goes back to it and nothing made later is deleted. Approving it again moves the project forward; if anything in it changed, every later document is marked "Before a change" with the sentence "Made before a change in [stage]. Write it again to update it." Nothing is remade on its own, because remaking costs money. The mark goes away when the document gets a new version.
- **Picture model menu:** actor sheets, outfit pictures and keyframes use the model picked in the reference lock (Nano Banana Pro by default; Seedream 5 Pro, GPT Image 2, Nano Banana 2, Flux 2 Pro offered). It can change after the lock; it applies to the next pictures.
- **Talking avatars:** Kling AI Avatar Pro and Infinitalk are in their own group in the Video shots model menu, "Talking avatars (lip-sync, needs a dialogue line in Voice)".
- **Default picture models:** Nano Banana Pro first (it gives a real Saudi look), GPT Image 2 second, by Ibrahim's choice after the test below.
- **Avatar test, 18 Nov:** the Moringa character's actor sheet with Menab's own instructions. Nano Banana Pro: $0.09, 26 seconds, sharp and clear layout, but it wrote a title on the image, so the instruction against text is now stronger. Seedream 5 Pro: $0.035, 52 seconds, very natural face and clothes, no text. Ibrahim kept Nano Banana Pro: Seedream's face did not look Saudi.

## B39. Menab's own AI cost in the owner dashboard; a picture model menu in stage 3 (Ibrahim, 18 Nov 2026)

- The daily development analysis (GPT 6.1 Sol through Kie.ai) is now recorded like every other AI call, with no workspace, as task "development". It counts in the owner dashboard's totals and under Models, has its own line "Menab development (daily analysis)" under Workspaces, and the Development section shows how many analyses ran in the last 30 days and what they cost. Workspace members never see these rows, and they never count in a client's credits. Earlier runs (5, 8 and 9 Nov, about $0.08 in all) were not recorded and cannot be added.
- Characters and Locations in stage 3 have their own picture model menu, with the price per picture on each option and on the buttons. It starts on the project's last image model.

## B40. Generate, Part 1: new order, product lock, Gemini voices, frame shape from the brief, more video models (Ibrahim, 19 Nov 2026)

- Stage 5 runs in this order: Reference lock, Voice, Keyframes, Video shots, Music and review. Music moved into the last step.
- Reference lock: picture model, frame shape (taken from the brief's formats until someone picks one), Digital actors (optional; no sheet for real people who are filmed), Product, outfits, locations and the narrator. Voices, how each one sounds, and "Speaks on camera" can still change after the lock, because they never change a picture.
- Product: a name, what it looks like, and up to 4 photos of the real thing, stored in the project's own storage. Keyframes get the photos as references, and every clip prompt that shows the product describes it.
- Keyframes use up to 6 references: the storyboard frame for the layout, the actor sheet (or outfit, or stage 3 picture) for the face, the location, and up to 2 product photos.
- Clip prompts are written in full from the frame prompt, the action, the camera, the line and the product, with a "keep everything the same as the first frame" rule. A shot whose character speaks on camera, with the line ready, is made with the talking avatar model automatically. This can be turned off.
- Voices: Gemini 3.8 Flash TTS on Kie.ai, 30 voices grouped by women and men, a suggested voice per character from its description, a dialect style per character (Najdi for Saudi Arabic), and "Hear the first line", which plays inside the app (about $0.002). ElevenLabs is the backup.
- Video models added: Kling 4.0 and 4.0 Flash, Seedance 2.5 and 2.5 Flash, Veo 3.1 Fast and Veo 3.1, Gemini Omni Flash 1.2, Wan 3.0, Grok Imagine 1.5 and PixVerse V6, besides Kling 3.0 and the two talking avatars.
- The storyboard starts on the brief's frame shape, and a frame drawn before a newer character or location picture is marked "Before a change".
- Outfit pictures are only for AI characters, and outfits that say "same" are skipped.

## B41. Talking avatar in the reference lock; dialect, age and plain voice descriptions (Ibrahim, 19 Nov 2026)

- Each character who speaks on camera has a "Talking avatar" box in the reference lock. You choose the lip-sync model there (Kling AI Avatar Pro, Infinitalk, or off), then make the talking picture and a talking test of it saying the first line in the chosen voice. Video shots no longer lists talking models; a speaking shot uses its character's avatar.
- Voices have a plain description ("Confident young woman, clear. Good for content creators and ads"), an age menu (child, teen, young adult, adult, older) and a dialect menu (Najdi, Hijazi, Eastern, Southern, Gulf, Fusha, Egyptian, Levantine, English, English with a Saudi accent, Amharic, Urdu, French). A child's voice is asked for in words, since the Gemini voices are adult.
- What Gemini reads is now short and in English, built from the age, dialect and "how it sounds". The old default pasted the Arabic character description, which made the voice sound wrong.
- When the locked frame shape differs from the brief, the reference lock says so and asks to unlock.

## B42. Avatar fix, skip, saved actors, product picture (Ibrahim, 19 Nov 2026)

- Infinitalk is removed: on Kie.ai it failed with "connection timed out" even on Kie's own example files. Kling AI Avatar Pro was tested and works (a 6.6 second clip in about 4 minutes). Its real price is $0.101 a second (1080p); Kling AI Avatar Standard (720p, $0.0505 a second) is added as its backup.
- The talking avatar box says plainly that it is two steps: a still picture, then a talking video.
- While AI work runs in stage 5, its progress also shows in the bottom bar, so it stays in view.
- The narrator voice, the product and the music can be skipped with a small "Skip" button, and added back. A skipped narrator does not hold up the Voice step.
- "Use a saved actor" on each AI character copies the actor sheet saved in Libraries and its Gemini voice. The lock then asks for consent, as with any real person's photos.
- Product picture: one button per product makes a clean studio picture from the photos, or designs the product from the description when there are no photos. Keyframes use it when there are fewer than 2 photos.

## B43. Part 2: a character that looks like a real person; voices by video type (Ibrahim, 19 Nov 2026)

- Stage 3, Characters: every AI character has "Look like a real person (optional)". You add 1 to 3 photos of the person's face and tick that you have their written consent. Only then are the photos used: as references when the character picture is drawn, and when the digital actor sheet is made in stage 5. Without consent the photos are kept but ignored. The photos stay in the project's own storage.
- Voice suggestions follow the video type: UGC, influencer and affiliate videos get casual voices; commercials and occasion campaigns warm ones; product and teaser videos lively ones; company profiles, training and explainers clear, calm ones; documentaries, tourism and testimonials sincere ones. The default "how it sounds" text and the narrator follow the same type. A character's own description (a creator, an energetic person) still comes first.

## B44. Smaller progress line, faster skip, saved actors in stage 3, visible voice suggestions (Ibrahim, 22 Nov 2026)

- In stage 5 the running AI work shows on the same line as the bottom bar message (the message moves to the right), with a small Stop button, instead of a new line above it.
- Skip shows at once and saves in the background. Saving a reference lock setting no longer refreshes the page twice, which made it take about 3 seconds.
- The talking avatar has its own Skip and Add it back.
- "Use a saved actor" moved to stage 3, Characters, where a character is first made. It sets the character's look and age from the saved actor; the saved sheet guides the character picture and, in stage 5, the actor sheet; the saved voice becomes the default voice. The lock asks for consent, as before.
- Every voice menu shows up to three suggested voices as buttons under it (marked with a star in the menu too), so the suggestion is visible even after another voice was picked.

## B45. Part 3: an assistant box on every step, with tips and files; the stage 5 assistant (Ibrahim, 22 Nov 2026)

- Every step's assistant box (stages 1 to 5) has tips for that step and video type, the mic, and "Attach photos or PDF" (up to 5). The AI reads the attached files, the same way the brief chat does. Tips are written in full for UGC, commercial, product video, company profile and real estate; other types get the general tips of each step. A tip with a "+" opens the file picker.
- Stage 5 has its own assistant. The producer asks for anything ("give Abu Faisal an older Najdi voice and skip the music", "the jar looks wrong in shot 3"); Menab answers with a list of actions from a fixed menu (voices, skip, products and their photos, remake a sheet, keyframe, video shot, voice line or the music, frame shape), each with its price. Every action can be unticked. Nothing runs until Apply (Ibrahim chose this).
- The stage 5 plan uses GPT 6.1 Terra: tested at about 13 seconds and under $0.001. GPT 6.1 Sol took 76 seconds for the same plan.
- GPT 6 Luna was removed from the writing models: Kie.ai retired it. Claude Haiku's backup is now GPT 6.1 Terra.

## B46. Cut Supabase downloads (egress) (Ibrahim, 23 Nov 2026)

Supabase warned that the free plan's download quota (5 GB a month) was passed. Stored files are only about 90 MB; the problem was the same pictures downloaded again and again.
- Stable addresses: pictures, videos and audio are shown at /media/<path>, one address per file. Only members of the file's workspace get it; they are sent on to a private link for an hour, and the browser keeps the answer for 50 minutes. Before, every page refresh made new private links, so every picture downloaded again.
- Smarter waiting: while AI work runs, the page asks /p/[id]/status every 5 seconds whether anything changed (when documents, pictures and media last changed), and reloads only when it did. Before, it reloaded the whole page every 4 seconds.
- The private links the AI models fetch (Kie.ai) are unchanged. The profile photo keeps its own link: it is one small file outside the workspace folders.
- Later: small preview copies of pictures for grids (speed pass), and the Supabase Pro plan before the ZAH team uses Menab daily.

## B47. When the database does not answer (Ibrahim, 29 Dec 2026)

On 29 Dec the Supabase project was paused ("Inactive"), so every page waited for the sign-in check and Vercel showed "504 MIDDLEWARE_INVOCATION_TIMEOUT". It was restored the same day; nothing was lost.
- The sign-in check now waits at most 6 seconds. If the database does not answer, pages show a short "Menab is not reachable right now. Your work is safe. Try again in a minute." in English and Arabic, and the AI and media addresses answer with the same message, instead of hanging until Vercel gives up.
- The public website and the login page still open.
- To avoid pauses: the free plan pauses after a week without use, and Supabase can restrict a project that passes the free quotas. Supabase Pro is needed before the ZAH team uses Menab daily.
