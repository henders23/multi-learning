# MultiLearning

One laptop library for 12 activities, six guided lessons, an Analytica workspace and five economics tools. Each card starts a group session or a separate test room. The collections support live classroom work and follow-up study. Use nicknames and non-sensitive material.

[Open MultiLearning](https://multi-learning.onrender.com/) · [Read the student walkthrough](STUDENT-REVIEW.md)

## From an activity to ongoing study

- [Activities](https://multi-learning.onrender.com/?activities) includes [Imposter](https://multi-learning.onrender.com/imposter/) and [Upgrade](https://multi-learning.onrender.com/upgrade/). Both writing activities have 30 law concepts and support 2–8 players. After the reveal, students can open their own writing for review in Analytica.
- [Lessons](https://multi-learning.onrender.com/?lessons) includes Circles and five interactive prototypes. After saving a summary, the host can use **Continue in Analytica**. This copies only the title and shared summary into a new tab. Check the draft and return to its reading collection before starting a workspace.
- [Workspaces](https://multi-learning.onrender.com/?workspaces) opens [Analytica](https://multi-learning.onrender.com/analytica/). Pick **Host or reopen a workspace**. Use the sample or prepare a reading. **Start workspace** opens shared discussion immediately. **Live lesson** begins with individual thinking. Share the code, highlight text and reply in the margins. Reveal makes the comments read-only.
- The homepage accepts four-letter codes from all rooms on this service. The separately hosted sites keep independent codes and sessions.

### Economics

[Open Economics](https://multi-learning.onrender.com/economics/). Each **Test room** gives one person 3–20 simulated seats. Switch roles with **View as**, complete your own task and use **Fill other seats**, or choose **Fill all remaining**. Advance in the group panel. Reset to change the case or number of seats.

| Tool | Shared task |
| --- | --- |
| [The Market](https://multi-learning.onrender.com/economics/?test=market) | Trade in three rounds. Compare bargaining, a demand shock and a seller tax against a competitive benchmark. |
| [Central Bank](https://multi-learning.onrender.com/economics/?test=bank) | Pool five briefs and explain a rate decision using a simplified economic model. |
| [Graph Lab](https://multi-learning.onrender.com/economics/?test=graph) | Annotate a wage floor or rent ceiling. Compare outcomes under two assumptions. |
| [Economics Circles](https://multi-learning.onrender.com/economics/?test=econ-circles) | Use five roles to evaluate evidence about rents, road charges or training. |
| [Economic Observatory](https://multi-learning.onrender.com/economics/?test=observatory) | Publish a bulletin using five fictional releases or up to 24 releases from student-supplied data. |

For a live session, select **Open**. **Play with my group** counts the host as one of 3–20 players. **Tutor with groups** takes 3–200 students in addition to the tutor. Pick a maximum group size and share one code. Wait for everyone before starting. The roster locks and students are randomly distributed into balanced groups. Each group has its own lead, discussion and work. The tutor can see progress, advance groups and download statements.

Everyone contributes, responds to a peer, votes and answers an individual check. Agree on a joint statement for the lead to publish. A lead or tutor can explicitly advance with missing responses after three submissions. The Observatory requires all five indicators. If a participant loses connection, they should reopen the same tab. Live rooms expire after three hours of inactivity or a server restart. Download records before leaving. For the Observatory, choose **Save series for next time**, then load the JSON file in a new session of the same case. A new class starts every group with that same initial series.

Run `node scripts/economics-load.js` to exercise each activity locally with a tutor and 200 simulated student connections, including group isolation and room capacity. This test does not measure the hosted service.

### Workspace storage

The original host browser holds a private host key, reading collections and recovery copies for up to 90 days from the last save. Anyone using that browser profile has access. Use a personal profile. When the host is connected, updates replace its local backup. If the free instance sleeps or restarts, the host must reopen the workspace in the original browser before others can return. Changes made while the host was offline can be lost. The free service has no durable central database. Automatic recovery is limited to approximately 1 MB per workspace and available browser storage. Download comments regularly. Ending a session removes its recovery copy. Codes grant student access, so keep them within the group.

**apps/** adapts the original henders23 projects (Imposter e367f6d, Upgrade 775cecb, Analytica 8f30c8e), their content and their tests. The shared server mounts them on the same origin. Tutor access belongs to the creating browser per workspace. No global tutor password or separate servers are needed.

## Run a collaborative lesson

Use one laptop per person and one room for each group of up to five. Choose an activity to see the steps. Start with a nickname and use the Room button to copy the invite link. You can explore alone. Peer tasks, including reconstructing another person's lecture, need classmates.

| Workspace | What to do |
| --- | --- |
| [Circles](https://multi-learning.onrender.com/?lesson=circles) | Read independently, reveal five roles on a shared canvas, present, discuss, synthesise and reflect. |
| [SlideLab](https://multi-learning.onrender.com/?lesson=slides) | Pin questions and predictions to three slides about urban heat. Compare activity by slide. |
| [Argument Atlas](https://multi-learning.onrender.com/?lesson=atlas) | Link evidence to a claim, then trace connections on the argument map. |
| [Data Detective](https://multi-learning.onrender.com/?lesson=data) | Annotate an interactive bar chart and examine how survey location affects interpretation. |
| [The Missing Lecture](https://multi-learning.onrender.com/?lesson=missing) | Explain complementary sections to a partner, rebuild gaps and compare with the original. |
| [Research Review](https://multi-learning.onrender.com/?lesson=review) | Review an invented study and vote on the editorial board. |

Circles takes a sample, pasted text, TXT or a PDF with selectable text. PDF.js extracts text from up to 30 pages in the browser. Only the approved text and title are sent. Check the reading order and paragraph breaks before sharing. Limit the extract to 40,000 characters and 160 paragraphs. File import accepts up to 12 MB. Layout, figures, scans and PowerPoint files are outside this text workflow. The five other lessons use fixed fictional materials.

1. Select words in one paragraph or press + beside its heading. Add a note, then mark yourself ready. The host sees readiness and decides when to move the group forward.
2. In Circles each person starts with a different role. Switch to another free role during preparation if needed. The host's reveal shares saved notes and closes the room to new members. Each author retains editing rights. Other lessons share notes immediately.
3. Use the second tab to compare contributions. Open a note to follow its source, agree, extend, question or challenge. Present your own note to bring the group to the same passage. The Leader and host can also present others' notes.
4. In Summary, explain a peer's note and share the writing. Saved sections are visible to everyone. Concurrent changes to the same section require a review before resubmitting. Reflections in Circles are private.
5. Download an offline HTML record on each laptop before leaving. It contains the visible reading, notes, replies, explanations, summary and your saved reflection. Keep it private if appropriate. Rooms live in memory, close when everyone explicitly leaves and expire after three hours of inactivity. Restarts and free service sleep clear all rooms. Only use material you have permission to share. Do not use personal or confidential data.

The shared engine in **annotations.js** checks authorship, visibility, role membership, text ranges, stage changes, links, replies and summary revisions on the server. The shared client in **public/seminar.js** renders its view for each participant. **public/lessons.js** defines the activity and role instructions. **content/readings.js** stays on the server to preserve the Missing Lecture information gap.

## Test any room on your own

Open [/test](https://multi-learning.onrender.com/test), or choose **Test room** on any card. Test mode runs a real room with a host seat and up to five student seats side by side in one browser window. Each screen is the full client, so you see exactly what each person sees at every stage.

- **Fill in** answers for one seat, or use **Fill in for everyone waiting** to move on in one click. These answers demonstrate the mechanics. They are not model answers.
- **Focus** on one seat to play it yourself, then use **Fill in for the others** to complete the step.
- **Start game** and **Start round** act for the host. The stage strip shows where the room is.
- In games the host also plays, so the host seat shows the tutor’s screen when the tutor runs the room.

To edit locally, run `npm run dev`. Client files in `public/` are read on each request, so reload the page to see a change. The server restarts when server code changes, which closes open rooms; press **Start test room** again.

## Run a game

1. Use one laptop per person in groups of 2–6. The board requires a browser window at least 980 CSS pixels wide. Mobile browsers see a laptop notice. Desktop browsers also work because they cannot reliably be distinguished from laptops. One player hosts. Keep private screens off the projector.
2. Filter by skill or group size. Pick a game, enter a nickname and select a subject and topic. Create a room.
3. Share the four-letter code or copy the invite link. Wait for players to appear before starting. Each group uses a separate room. Choose a match of one, three or five rounds. Three is the default. The first topic sets the initial list, prioritising the same subject. Use the round menus to change later topics. Choosing an existing topic swaps the two rounds.
4. Play in person, on a call or via room chat. The timer is optional and allows extra time. Answers lock when sent. The next step starts when all required players have answered.
5. Use the question at the reveal to discuss the evidence. Review the score breakdown and advance to the next topic. After the final standings, play a fresh match or return to the lobby. Match scores reset when returning to the lobby. Public roles rotate, while hidden opponents are chosen independently to keep the final round unpredictable.

| Game | Players | Main activity |
| --- | --- | --- |
| Smuggle | 3–6 | Compare three sentences with two sources and identify the invented claim. |
| Overclaim | 3–6 | Question writers and vote on which conclusion goes beyond the findings. |
| Secret Seminar | 3–6 | Try three private discussion tasks and recognise other speakers’ contributions. |
| Sabotage | 3–6 | Build a shared argument in turns and find the deliberately weak link. |
| Lexicon | 3–6 | Mix invented definitions with the real one, vote and choose a correct example. |
| The Black Box | 2–6 | Use two sets of tests to identify a hidden function and predict its output. |
| Source Wars | 3–6 | Bid, write, challenge another argument, revise and vote. |
| The Commons | 2–6 | Agree on a fishing strategy and balance personal and group outcomes over five seasons. |
| Bias | 2–6 | Compare decisions, identify the effect and vote for a neutral rewrite. Opinions do not score. |
| Diagnosis | 2–6 | Share partial clues, open follow-up files, review evidence and agree on a fictional diagnosis. |

The example studies are invented for practice. Diagnosis is a simplified reasoning exercise for education only. In writing games the reveal shows players’ intentions. Ask the group to check whether the writing actually meets those intentions. Points are for play, not assessment.

## Reuse teaching material

In a compatible game lobby, select **Add a class topic**. Use a short question for Secret Seminar. Add two source extracts for Smuggle, Overclaim and Sabotage. Include three further extracts to enable Source Wars. Select a compatible game in the same lobby to keep the question. Use material you have permission to share.

Rooms, chat, scores and added topics live in one server process. A restart, a new deploy or a free instance spinning down clears them. Inactive rooms expire after three hours. A refresh in the same tab rejoins the current room, and in-progress game answers are saved in tab storage until submitted or the step changes. If the host disconnects for 15 seconds, another connected player takes over. Removing or leaving during a round resets it for the group. Anyone with the code can join an open lobby. Use nicknames and avoid personal information.

## Development

Use Node.js 22.13+ or 24. Run `npm ci`, `npm test` and `npm start`. Open http://localhost:3000 in separate browser contexts. For hosting, use a single Node web service with WebSocket support, build command `npm ci && npm test` and start command `npm start`. The server uses the provided PORT. GET /health returns 200.

- **catalog.js** holds game names, instructions, skills, timing, minimum groups and discussion prompts.
- **content/** holds shared study rows (subject, question, five sources), vocabulary rows (subject, term, definition) and subject-specific scenarios. Each Black Box rule list corresponds in order to the functions in engine.js. The first diagnosis option is the case answer. The engine shuffles it for each room.
- **mechanics.js** provides hidden missions, clue distribution, votes, peer challenges and revisions, auctions, resource simulation and prediction scoring.
- **match.js** manages topic choices, role rotation, rematches and totals. **engine.js** selects content and implements each round. Add a game by registering its metadata and pack, defining private views, active players and stage transitions. The server validates submissions against the submitting player’s current view. Keep private data out of library metadata and other players’ views.
- **server.js** handles room codes, connection recovery, host permissions and broadcasts. **public/** renders the same accessible form controls across games, plus the illustrations and laptop layouts in **public/boards.js** and **public/style.css**.
- **test/** exercises real WebSocket connections, scoring and all topics at minimum and maximum group sizes. No API keys or persistent storage.

Typefaces are Fraunces and Inter from Fontsource (SIL Open Font License). Interface icons are from Lucide. Illustrations are original SVG drawings.
