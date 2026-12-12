# MultiLearning

Ten real-time group games for university students at English level B2 and above. No accounts, AI services or external classroom tools are required.

## Run a session

1. Give each group of 2–6 students a device per person. One player hosts. Keep private screens off the projector.
2. Filter by skill or group size. Pick a game, enter a nickname and select a subject and topic. Create a room.
3. Share the four-letter code or copy the invite link. Wait for players to appear before starting. Each group uses a separate room.
4. Play in person, on a call or via room chat. The timer is optional and allows extra time. Answers lock when sent. The next step starts when all required players have answered.
5. Use the question at the reveal to discuss the evidence. Return to the lobby to change topic or game with the same group.

| Game | Players | Main activity |
| --- | --- | --- |
| Smuggle | 3–6 | Compare three sentences with two sources and identify the invented claim. |
| Overclaim | 3–6 | Question writers and vote on which conclusion goes beyond the findings. |
| Secret Seminar | 3–6 | Try three private discussion tasks and recognise other speakers’ contributions. |
| Sabotage | 3–6 | Build a shared argument in turns and find the deliberately weak link. |
| Lexicon | 3–6 | Mix invented definitions with the real one and vote. |
| The Black Box | 2–6 | Use two sets of tests to identify a hidden function and predict its output. |
| Source Wars | 3–6 | Bid, write, challenge another argument, revise and vote. |
| The Commons | 2–6 | Agree on a fishing strategy and balance personal and group outcomes over five seasons. |
| Bias | 2–6 | Compare two versions of a decision before and after discussion. No right answer or points. |
| Diagnosis | 2–6 | Share partial clues, explain first impressions and agree on a fictional case. |

The example studies are invented for practice. Diagnosis is a simplified reasoning exercise for education only. In writing games the reveal shows players’ intentions. Ask the group to check whether the writing actually meets those intentions. Points are for play, not assessment.

## Reuse teaching material

In a compatible game lobby, select **Add a class topic**. Use a short question for Secret Seminar. Add two source extracts for Smuggle, Overclaim and Sabotage. Include three further extracts to enable Source Wars. Select a compatible game in the same lobby to keep the question. Use material you have permission to share.

Rooms, chat, scores and added topics live in one server process. A restart, a new deploy or a free instance spinning down clears them. Inactive rooms expire after three hours. A refresh in the same tab rejoins the current room, but unsent text can be lost. If the host disconnects for 15 seconds, another connected player takes over. Removing or leaving during a round resets it for the group. Anyone with the code can join an open lobby. Use nicknames and avoid personal information.

## Development

Use Node.js 22.12+ or 24. Run `npm ci`, `npm test` and `npm start`. Open http://localhost:3000 in separate browser contexts. For hosting, use a single Node web service with WebSocket support, build command `npm ci && npm test` and start command `npm start`. The server uses the provided PORT. GET /health returns 200.

- **catalog.js** holds game names, instructions, skills, timing, minimum groups and discussion prompts.
- **content/** holds shared study rows (subject, question, five sources), vocabulary rows (subject, term, definition) and subject-specific scenarios. Each Black Box rule list corresponds in order to the functions in engine.js. The first diagnosis option is the case answer. The engine shuffles it for each room.
- **mechanics.js** provides hidden missions, clue distribution, votes, peer challenges and revisions, auctions, resource simulation and prediction scoring.
- **engine.js** selects content and implements each round. Add a game by registering its metadata and pack, defining private views, active players and stage transitions. The server validates submissions against the submitting player’s current view. Keep private data out of library metadata and other players’ views.
- **server.js** handles room codes, connection recovery, host permissions and broadcasts. **public/** renders the same accessible form controls across games, plus the illustrations and responsive layouts.
- **test/** exercises real WebSocket connections, scoring and all topics at minimum and maximum group sizes. No API keys or persistent storage.

Typefaces are Outfit and DM Sans from Fontsource (SIL Open Font License). Interface icons are from Lucide. Illustrations are original SVG drawings.
