// Language support is optional and never reveals the correct answer.
const starters = {
  smuggle: 'The source mentions …, but the writer has added …',
  overclaim: 'The figures suggest …, although we cannot say that …',
  seminar: 'Could I build on that point? In my experience, …',
  sabotage: 'This step assumes … A more precise claim would be …',
  lexicon: 'In this field, the term describes a type of … that …',
  box: 'If the rule were …, an input of … would produce …',
  auction: 'Source … supports my claim because … A limitation is …',
  commons: 'If each of us takes …, how many fish will be left after growth?',
  bias: 'I focused on … Did your version emphasise something different?',
  diagnosis: 'Both options explain …, but the clue that separates them is …',
}
// Public library metadata. The server adds safe topic titles from the packs.
export const games = {
  smuggle: [
    'Smuggle',
    'Writing',
    'Hide an invented claim in your writing. Can your classmates spot it?',
    3,
    8,
    '#357169',
    [
      'Write three sentences using two sources. Invent one detail and mark it in private.',
      'Find the invention in each text. Explain one choice. Then check a reader’s reason against your own sources.',
      'Score 2 per correct choice, 1 per reader fooled and 1 for a correct choice with an accepted reason.',
    ],
    'Which words made a claim seem reliable?',
  ],
  overclaim: [
    'Overclaim',
    'Writing',
    'One writer goes too far with the evidence. Find out who.',
    3,
    7,
    '#9a6335',
    [
      'One secret writer gets a tactic for making a claim too strong. Everyone else writes a careful conclusion.',
      'Ask a writer for evidence and defend your own conclusion. Vote for the secret writer and their tactic.',
      'Find the writer for 2 points. Add 1 for the right tactic. The writer gets 1 per missed vote.',
    ],
    'What would you change to make this conclusion more accurate?',
  ],
  seminar: [
    'Secret Seminar',
    'Speaking',
    'Complete secret speaking tasks in a group discussion.',
    3,
    10,
    '#556ca1',
    [
      'Share a starting view. Carry out three private speaking tasks aloud or in chat. Mark each task you complete.',
      'Summarise the discussion. Identify one task per classmate and vote for a summary.',
      'Earn 1 point for each completed task you recognise, each of your tasks others confirm and each summary vote.',
    ],
    'Which phrase helped another speaker join in?',
  ],
  sabotage: [
    'Sabotage',
    'Critical thinking',
    'Build an argument together and catch the player trying to weaken it.',
    3,
    10,
    '#895769',
    [
      'Take turns building an argument. A secret player adds a weak link. Vote for the weak sentence.',
      'Everyone replaces the weak sentence. Choose the most convincing repair.',
      'Earn 2 for finding the player. They get 1 per person fooled. Everyone earns 1 per repair vote.',
    ],
    'Which repair made the argument stronger, and why?',
  ],
  lexicon: [
    'Lexicon',
    'Vocabulary',
    'Invent a convincing definition and find the real one.',
    3,
    6,
    '#427464',
    [
      'One player sees the true definition and writes an example. Others invent meanings to win votes.',
      'Pick the real meaning. The expert predicts a successful bluff. Then apply the word to a new situation.',
      'Get 2 for finding the truth and 1 per vote received. Earn 1 for a correct example and 1 for a successful expert prediction.',
    ],
    'Can you use the real meaning in a sentence?',
  ],
  box: [
    'The Black Box',
    'Problem solving',
    'Test numbers, compare clues and work out a hidden maths rule.',
    2,
    7,
    '#455e80',
    [
      'The keeper chooses a secret rule. Run two experiments. Earn 1 per correct output prediction. The keeper gets 1 per experiment for predicting a chosen input.',
      'Choose the rule and predict the final output for 2 points each.',
      'The keeper gets 1 per correct final output from the group and 1 per player who picks the expected wrong rule.',
    ],
    'Which test helped you separate two possible rules?',
  ],
  auction: [
    'Source Wars',
    'Critical thinking',
    'Bid for sources, then use your winnings to make the best case.',
    3,
    12,
    '#8a693e',
    [
      'Start with 10 credits and one source. Bid in four auctions. Use one +2 boost. Only the winner pays their actual bid. Ties are random.',
      'Use your sources to write an argument. Question a classmate’s draft and revise your own.',
      'Vote for the best evidence and the biggest improvement. Earn 2 per evidence vote and 1 per improvement vote.',
    ],
    'Was the most expensive source the most useful one?',
  ],
  commons: [
    'The Commons',
    'Problem solving',
    'Share a lake for five seasons. Can you earn a living and keep fish in it?',
    2,
    8,
    '#377582',
    [
      'Propose a catch limit. Choose privately for five seasons. If requests exceed supply, catches are shared in proportion to requests.',
      'The lake grows after each catch. Expect a change in season three. Negotiate a new agreement before fishing again.',
      'Each fish earns 1 point. Keep 80 of the original 100 fish by the end for 10 extra points each. An empty lake ends the round.',
    ],
    'Did your group keep its promises? What would make the agreement fairer?',
  ],
  bias: [
    'Bias',
    'Critical thinking',
    'Make a quick decision. Discover how different wording affects the group.',
    2,
    6,
    '#775991',
    [
      'Make a private choice. Predict the number of Yes answers. Discuss your reasons without showing your screen and choose again.',
      'Compare the wording. Identify the effect, rewrite the information fairly and vote.',
      'Your opinion is never scored. Get 1 for an exact prediction, 2 for the effect and 1 per rewrite vote.',
    ],
    'What else could explain the differences in a group this small?',
  ],
  diagnosis: [
    'Diagnosis',
    'Problem solving',
    'Share patient clues and agree on a diagnosis for a fictional case.',
    2,
    9,
    '#9a594a',
    [
      'Compare private clues about a fictional patient. Request a clue and choose a first diagnosis.',
      'Coordinate which files to open. Select the most useful evidence. The team leader sends the group’s final answer.',
      'Earn 1 for a correct first answer, 1 for the key clue and 2 for a correct team answer. For study only.',
    ],
    'Which clue best helped you rule out another possibility?',
  ],
}
const examples = {
  smuggle:
    'If 50 students took part, “50 students completed the course” adds a result the source never gave.',
  overclaim:
    'Two classes had different marks. “The teacher caused the difference” ignores other possible reasons.',
  seminar:
    'Try connecting two views with “You both agree on the cost, but you disagree about who should pay.”',
  sabotage:
    '“One student liked the change, so everyone will” is a weak link. A repair could explain what a larger survey would show.',
  lexicon:
    'For a definition of “hypothesis”, try naming the category first. It is an explanation that someone can test.',
  box: 'Adding 2 and doubling both turn 2 into 4. Testing 3 separates the rules because the answers are 5 and 6.',
  auction: 'Bid 3 with your boost and your offer counts as 5. If you win, you still have 7 credits.',
  commons: 'If four players each take 5 fish, 80 remain. At 25% growth, the lake returns to 100.',
  bias: '“Save £10” and “pay £40 instead of £50” describe the same price. A fair version states the old and new prices.',
  diagnosis:
    'Try saying “Both conditions could explain tiredness. What extra detail helps us tell them apart?”',
}
export function meta(id) {
  const [name, category, description, min, time, color, steps, discuss] = games[id]
  return {
    id,
    starter: starters[id],
    example: examples[id],
    name,
    category,
    description,
    min,
    time,
    color,
    steps,
    discuss,
  }
}
