import { blogImages } from './blogImages.js'

const published = '2026-11-20'

const articleDrafts = [
  {
    slug: 'box-escape-deadlocks',
    keyword: 'Box Escape deadlocks',
    title: 'Box Escape Deadlocks: Spot Trapped Crates Before a Push',
    metaTitle: 'Box Escape Deadlocks: Avoid Trapped Crates',
    metaDescription: 'Box Escape deadlocks happen when a crate can no longer reach any target. Spot dangerous corners, wall traps and blocked routes before you push.',
    imageTopic: 'box',
    flip: true,
    tags: ['Box Escape deadlocks', 'trapped crate puzzle', 'crate pushing tips', 'warehouse puzzle guide'],
    excerpt: 'Recognize obvious and subtle crate deadlocks, then use undo or a safer approach before a level becomes unsolvable.',
    secondaryKeywords: ['Box Escape trapped crates', 'Sokoban deadlock patterns', 'crate corner puzzle', 'box puzzle undo', 'push puzzle strategy'],
    longTailKeywords: ['how to avoid deadlocks in Box Escape', 'why a crate gets stuck in a corner', 'what to do when a Box Escape level is unsolvable'],
    body: [
      'Box Escape deadlocks occur when a crate can no longer reach any target, even though the game board still has open floor. The easiest trap to recognize is a crate pushed into a corner that is not a target. More difficult deadlocks involve walls, corridors or other crates that remove the only route to a goal. Since you can push but never pull, check what a move will make impossible before you commit.',
      '@image:0',
      '## Learn the obvious corner rule',
      '### Check walls, corners and access squares',
      'A crate in a non-target corner is permanently stuck. If two walls meet and the square is not a goal, do not push a box into it. The game blocks an obvious trapping push and costs a life, but that protection does not catch every bad position. A crate can be trapped against a wall several squares from a corner if it has no target on that wall and cannot turn away.',
      'Corners that are targets are different: a crate may need to finish there. Still, reaching that corner can be tricky if the approach direction matters. Before pushing a crate onto a target near a wall, check whether it has to pass through the square beyond the target or if the level expects it to stop there. A crate that reaches a target early may block a corridor needed by another box.',
      '## Watch for wall and corridor traps',
      'A crate along a wall has fewer directions available than one in the center. If the targets are not on that wall, it may need to leave the wall later. Ask whether you can get behind it and push it back toward open floor. If the wall prevents that approach, the crate could be stuck even without being in a corner.',
      'Narrow corridors create another risk. One crate may block the only route to the far side of another crate, leaving the worker unable to change its push direction. In a room with multiple boxes, imagine both the crate movement and your own walking route. A useful destination is only useful if you can still stand where the next push requires.',
      '@image:1',
      '## Check a move before you make it',
      'Before each push, ask where the crate will end up, which directions it can leave from there, and whether a target lies along one of those routes. Then check whether your worker can reach the square needed to push it again. This quick test catches many traps that are not protected by the game’s obvious-corner rule.',
      'If a push moves a box away from a goal, that may still be correct. It could be clearing space or repositioning the crate for a better approach. The question is whether the later route remains available. A detour is safe when you know how the crate will return or where it needs to go next; otherwise, pause and test the layout mentally.',
      '## Undo, hints and restarts',
      'Undo is useful as soon as a push closes a route you expected to use. It takes back the last push so you can test another approach. A hint shows the next push in a shortest solution, which can clarify how the level expects a crate to pass through a tight spot. Study the square the hint targets, then work out why that direction is available.',
      'Some deadlocks emerge after several moves, when the level can no longer be solved even though no single crate looks trapped. If undo cannot restore a safe state or the sequence has gone too far, restart and try a different crate order. For movement, par and hint rules, see the [Box Escape guide](/blogs/box-escape-game-rules-and-controls).',
      '## Protect the worker’s route too',
      'A crate can be movable and still create a deadlock by sealing off the only path the worker needs. Before pushing a box into a doorway or corridor, check whether you can walk around it afterward. In a multi-crate level, another box may need to pass through that same opening. Think about the worker’s reachable floor squares as part of the puzzle state, not just the crates.',
      'If you are uncertain, make a quick map of the narrow passages and targets before moving the first crate. Identify which side you need to stand on for the next push. This is especially helpful when the room has a central aisle or a target against a wall. Keeping one route open gives you more ways to recover if a crate lands in an awkward but reversible position.',
      '## Make a habit of protecting the last route',
      'On multi-crate rooms, keep track of the route that lets you get around the board. A crate pushed into the only doorway can strand the worker on one side. Another box may need to pass through that same corridor, so think about the order in which you clear it. A safe level often depends on leaving one route open until the other crates are positioned.',
      'Practice the checks in [Box Escape](/play/box): identify the target, find the standing square, and consider how the crate can move afterward. The goal is not to fear every push. It is to know which pushes are reversible and which ones close a door for good.',
    ],
    faq: [
      { q: 'What is a deadlock in Box Escape?', a: 'It is a crate position or board state that makes it impossible to place every crate on a target.' },
      { q: 'Can I pull a crate out of a corner?', a: 'No. You can push crates but cannot pull them, so a non-target corner is usually permanent.' },
      { q: 'Does Box Escape block every bad push?', a: 'The game blocks obvious trapping moves, but subtle deadlocks may still require undo or a restart.' },
      { q: 'When should I use undo?', a: 'Use it when a push traps a crate, blocks a necessary route or leaves you unable to get behind the next box.' },
    ],
  },
  {
    slug: 'code-breaker-repeated-colors',
    keyword: 'Code Breaker repeated colors',
    title: 'Code Breaker Repeated Colors: Read Duplicate Peg Clues',
    metaTitle: 'Code Breaker Repeated Colors: Clue Guide',
    metaDescription: 'Code Breaker repeated colors start at level 10. Learn how duplicate pegs affect exact and misplaced clues, then narrow the remaining code logically.',
    imageTopic: 'mastermind',
    tags: ['Code Breaker repeated colors', 'Mastermind duplicate colors', 'color code puzzle', 'deduction game tips'],
    excerpt: 'Understand repeated colors from level 10 and avoid counting a guessed color more times than it appears in the secret.',
    secondaryKeywords: ['Code Breaker level 10', 'Mastermind duplicate pegs', 'color code game clues', 'right color wrong position', 'possible code deduction'],
    longTailKeywords: ['can colors repeat in Code Breaker', 'how duplicate colors affect Mastermind clues', 'how to count repeated pegs in a code puzzle'],
    body: [
      'Code Breaker repeated colors begin at level 10. Earlier codes use distinct colors, so each color can appear at most once. Later codes can contain duplicates, which changes how you read the feedback: a color may be present fewer times than you guessed. A gray peg can mean the color is absent, or that you used more copies than the hidden code contains. Counting copies carefully prevents a duplicate from misleading your next guess.',
      '@image:0',
      '## What the two clue marks tell you',
      '### One color can count more than once',
      'A filled clue dot means a guessed peg has the correct color in the correct position. A ring means the color appears in the secret but belongs in another position. The game reports the total counts without identifying which guessed positions earned them. You still need to compare each clue with earlier guesses to work out where the matches can fit.',
      'The feedback counts pegs rather than unique color names. If a guess includes a color twice and the secret contains it once, only one of those copies can match. The other copy cannot earn a second correct-color clue. This is why a row with repeated colors can produce fewer marks than you expect even though you picked the right color family.',
      '## Test how many copies can fit',
      'Suppose earlier clues show that a color is in the code, but they do not prove a second copy. Try a later guess that uses that color once in a different position. If the total number of matches stays the same, you may have only one copy. If the feedback increases, the second copy may also be present. Change as little else as possible so you can attribute the difference to the tested color.',
      'Do not treat one clue as proof that a duplicate exists unless the position feedback and the full row support it. Several colors may be competing for the remaining matches. Compare each guess against the secret patterns that are still possible, rather than counting a color in isolation.',
      '@image:1',
      '## Keep exact-position clues separate',
      'First record which positions are confirmed by filled dots. A correct-position peg stays there in the secret, so it is removed from the set of unknown positions. Then use rings to track colors that must appear elsewhere. Separating those two types of evidence keeps you from moving a color that has already been locked into place.',
      'When duplicates are allowed, a ring can refer to one copy while another copy of the same color is correctly placed. Think in terms of how many copies remain after the exact matches are accounted for. If the secret contains two copies and one position is fixed, only one copy needs to be found among the remaining slots.',
      '## Use the possible-code counter',
      'The possible-codes counter shows how many hidden rows still fit every clue you have seen. It is a useful check on your reasoning. If the count is small, compare the remaining candidate rows and choose a guess that tests a difference between them. A guess that repeats a color can be informative when the candidate set disagrees about whether that color appears twice.',
      'A guess already ruled out by a previous clue is marked red, so it cannot be the answer. Use a valid guess that gives information about the remaining possibilities. For the basic rules and other deduction habits, read the [Code Breaker rules guide](/blogs/how-to-play-mastermind); then practise duplicate handling in [Code Breaker](/play/code).',
      '## Keep a small record of each color',
      'A short table or note can prevent count errors. For each color, record whether it is absent, confirmed once, or may repeat. Then track any exact positions separately. This is especially helpful when the same color appears in multiple rows, because a ring on one guess may refer to a different copy than the filled dot in another.',
      'Update the count after every new clue rather than relying on memory. If one guess uses two copies and receives one match, the answer may have one copy, but another row might establish a second. Treat each clue as evidence that combines with earlier rows. The [possible-codes counter guide](/blogs/code-breaker-repeated-colors) shows how the remaining candidate set can verify your interpretation.',
      '## Avoid the most common duplicate-color mistake',
      'The usual error is to assume every copy of a color in your guess must be present in the code. Feedback only counts the copies the secret actually contains. A second mistake is to remove a color entirely after one guessed copy turns gray, even though a different copy may have earned a filled or ring clue. Count each color’s matches together with its position marks.',
      'Undo can refund an attempt for a guess that could not have been the secret, but its clue still counts. Use that feature when you spot an impossible row, not to remove a valid but inconvenient result. Hints reveal one position of the code, so save them for when several candidate patterns remain difficult to distinguish.',
      '## Make a controlled test, then update the board',
      'When a color count is uncertain, make one guess that tests it while preserving confirmed positions. Read the resulting feedback, update the count, then reconsider the candidate rows. With repeated colors, the exact number of copies is part of the puzzle, just like their locations. A clean record of both makes the later deductions much easier.',
      'Try a level in [Code Breaker](/play/code). Repeated colors arrive from level 10, so practise the distinct-color levels first and then track each color’s count alongside its position clues.',
    ],
    faq: [
      { q: 'When can colors repeat in Code Breaker?', a: 'Repeated colors are allowed from level 10.' },
      { q: 'What does a gray peg mean when colors repeat?', a: 'The color may be absent, or your guess may contain more copies than the secret.' },
      { q: 'Do Code Breaker clues count duplicate pegs separately?', a: 'Yes. Feedback reflects matching pegs, but a secret copy can only be counted once.' },
      { q: 'What is the possible-codes counter for?', a: 'It shows how many candidate secret rows still fit all feedback so far.' },
    ],
  },
]

const getLinks = post => {
  const text = post.body.filter(block => typeof block === 'string').join(' ')
  return [...new Set([...text.matchAll(/\[[^\]]+\]\((\/[^)]+)\)/g)].map(match => match[1]))]
}

export const seoBlogPostsMore = articleDrafts.map(({ imageTopic, flip, ...post }) => {
  const images = blogImages(imageTopic, flip)
  const body = post.body.map(block => (typeof block === 'string' && block.startsWith('@image:') ? images[Number(block.slice(7))] : block))
  const internalLinkOpportunities = getLinks({ body })
  return {
    ...post,
    date: published,
    updated: published,
    category: 'Guides',
    images,
    body,
    faq: post.faq,
    searchIntent: 'Informational, with a transactional play intent',
    internalLinkOpportunities,
    suggestedRelatedArticles: internalLinkOpportunities.filter(path => path.startsWith('/blogs/')),
    schemaRecommendations: ['BlogPosting', 'BreadcrumbList', 'FAQPage for visible questions only'],
    socialTitle: post.title,
    socialDescription: post.metaDescription,
  }
})
