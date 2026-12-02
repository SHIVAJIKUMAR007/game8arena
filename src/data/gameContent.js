// Landing-page copy for each game (/games/:id), keyed by game id.
// "How to play" and "Achievements" come straight from each game's config.js so they never drift from the game;
// this file holds the search-facing copy: title, description, intro, tips and FAQ.
// Keep metaTitle under ~60 characters and metaDescription under ~155 so Google doesn't truncate them.
import { config as arrow } from '../games/arrow/config'
import { config as merge } from '../games/merge/config'
import { config as god } from '../games/findGod/config'
import { config as box } from '../games/boxEscape/config'
import { config as traffic } from '../games/trafficEscape/config'
import { config as memory } from '../games/MemorySequence/config'
import { config as connect } from '../games/ColorConnect/config'
import { config as pipe } from '../games/pipeConnect/config'
import { config as code } from '../games/codeBreaker/config'
import { config as sudoku } from '../games/sudoku/config'
import { config as word } from '../games/wordGuess/config'
import { config as minesweeper } from '../games/minesweeper/config'
import { config as solitaire } from '../games/solitaire/config'
import { config as blocky } from '../games/blockyBlitz/config'
import { config as bubbles } from '../games/bubbleSurge/config'
import { config as family } from '../games/familySort/config'
import { config as hideseek } from '../games/hideSeek/config'
import { config as undercover } from '../games/undercover/config'
import { config as tictactoe } from '../games/ticTacToe/config'
import { config as tambola } from '../games/tambola/config'
import { config as bingo } from '../games/bingoRoyale/config'
import { config as stickman } from '../games/stickmanFight/config'
import { config as multiverse } from '../games/multiverseFighter/config'
import { config as gems } from '../games/gemCascade/config'
import { config as pixel } from '../games/pixelReveal/config'
import { config as swarm } from '../games/swarmSurvivor/config'
import { config as rooftop } from '../games/rooftopDash/config'
import { config as reaction } from '../games/reactionTest/config'
import { config as tiles } from '../games/tileTrio/config'
import { config as lane } from '../games/laneGuard/config'
import { config as ladder } from '../games/wordLadder/config'
import { config as dots } from '../games/dotDuel/config'
import { config as snake } from '../games/neonSerpent/config'
import { config as ludo } from '../games/fourCornersLudo/config'
import { gameGuides } from './gameGuides'

export const gameContent = {
  arrow: {
    config: arrow,
    metaTitle: 'Arrow Escape — Free Online Arrow Puzzle Game',
    metaDescription:
      'Play Arrow Escape free online: tap arrows to fire them off the board without hitting another arrow. A relaxing logic puzzle with a daily challenge. No download.',
    tagline: 'Clear the board one arrow at a time — without a single collision.',
    genres: ['Logic puzzle', 'Arrow puzzle'],
    intro: [
      'Arrow Escape is a free online logic puzzle. The board is packed with arrows, and each one can only fly in the direction its tip points. Tap an arrow to launch it: it slides along its path and flies off the edge of the board. If another arrow is in the way, it crashes and you lose a life.',
      'The trick is working out the order. Early levels take a few seconds; later boards hold dozens of tangled arrows, and from level 21 rainbow arrows launch several others at once. Long-press any arrow to preview its flight line before you commit.',
    ],
    tips: [
      'Start at the edges: arrows pointing straight out of the board with nothing in front of them are always safe.',
      'Work backwards. If an arrow is blocked, find which arrow is in its way and clear that one first.',
      'Use long-press (or “Show paths”) on crowded boards to see every flight line at once.',
      'Clear a level without losing a life to earn 3 stars and bank an extra life for harder levels.',
    ],
    faq: [
      { q: 'What are rainbow arrows?', a: 'From level 21 some arrows are rainbow-coloured. A rainbow arrow is launched like any other arrow, but when it flies out safely it sends several other arrows flying out with it, clearing big boards faster.' },
      { q: 'Can I play Arrow Escape on my phone?', a: 'Yes. It works on phones, tablets and desktop browsers. Tap to launch arrows on touch screens, or use Tab and Enter on a keyboard.' },
      { q: 'What happens if I hit another arrow?', a: 'You lose one of your three lives. Lose all three and the level restarts. Hints highlight an arrow that is safe to launch, and undo takes back a move.' },
      { q: 'Is my progress saved?', a: 'Yes. Your levels, stars and achievements are saved automatically in your browser, so you can pick up where you left off.' },
    ],
  },

  merge: {
    config: merge,
    metaTitle: 'Merge Rush — Free Number Merge Puzzle Game Online',
    metaDescription:
      'Play Merge Rush free online: slide tiles and merge three of a kind to build powers of 3. A strategic number puzzle with an endless high-score mode. No download.',
    tagline: 'Slide, line up three of a kind, and build ever-bigger powers of 3.',
    genres: ['Number puzzle', 'Merge game'],
    intro: [
      'Merge Rush is a free online number puzzle with a twist: instead of merging pairs, you merge three equal tiles. Slide the whole board in one direction and every tile moves as far as it can. Line up three 3s and they become a 9; three 9s become a 27, and so on.',
      'Each of the first five levels has a goal tile to reach, up to 2187. From level 6 there is no goal: it becomes an endless mode where you play for a high score. Hints suggest a good direction and undo takes back a move.',
    ],
    tips: [
      'Keep your biggest tiles together in one corner so they don’t get scattered.',
      'Think in threes: before sliding, check where the third matching tile will end up.',
      'Leave yourself open space. A full board with no merges costs a life.',
      'Use undo on a move that suddenly jams the board instead of losing a life.',
    ],
    faq: [
      { q: 'How is Merge Rush different from other merge games?', a: 'You merge three matching tiles instead of two, so tiles grow in powers of 3 (3, 9, 27, 81…). That makes you plan further ahead.' },
      { q: 'What happens when the board fills up?', a: 'If there are no moves left you lose a life and the three smallest tiles are cleared so you can keep going. Lose all three lives and the level restarts.' },
      { q: 'Is there an endless mode?', a: 'Yes. From level 6, and in the daily challenge, there is no target tile and you play for the highest score you can reach.' },
      { q: 'How do hints and undo work in Merge Rush?', a: 'You get 3 hints and 5 undos per level. A hint shows a good direction to slide. Undo takes back your last move, and gives back the life if that move cost one.' },
    ],
  },

  god: {
    config: god,
    metaTitle: 'Find God — Free Logic Grid Puzzle Game Online',
    metaDescription:
      'Play Find God free online: one god per row, column and coloured realm, and no two gods touch. A pure-logic grid puzzle, solvable without guessing.',
    tagline: 'One god per row, column and realm. Use pure logic to find the one you need.',
    genres: ['Logic puzzle', 'Grid puzzle'],
    intro: [
      'Find God is a free online logic grid puzzle. The board is divided into coloured realms, and exactly one god hides in every row, every column and every realm. Gods hate each other, so no two of them ever touch, not even diagonally.',
      'A villager needs one particular god. Use the rules to discard cells where no god can be, then search the cell where the god must be. Every board can be solved by deduction alone, so you never need to guess. Boards grow from small grids up to 9×9 realms.',
    ],
    tips: [
      'Start with the smallest realm: with only a few cells, it limits where its god can be.',
      'When a god is placed, discard its whole row, column, realm and the eight cells around it.',
      'If a realm’s remaining cells all sit in one row, no other realm can use that row.',
      'Stuck? A hint shows the next deduction and explains why it works.',
    ],
    faq: [
      { q: 'Do I ever have to guess in Find God?', a: 'No. Every board is built so it can be solved with logic alone. If you feel stuck, a hint explains the next logical step.' },
      { q: 'What are the rules?', a: 'There is exactly one god in every row, every column and every coloured realm, and no two gods touch, even diagonally.' },
      { q: 'What happens if I search the wrong cell?', a: 'A wrong search costs one of your three lives. Discarding cells (marking them ✕) is free, so mark everything you can rule out first.' },
      { q: 'How big do the boards get?', a: 'Boards start small and grow as you progress: you reach the 7×7 realms after level 5 and the 9×9 realms from level 15. The daily challenge is an 8×8 board.' },
    ],
  },

  box: {
    config: box,
    metaTitle: 'Box Escape — Free Box Pushing Puzzle Game Online',
    metaDescription:
      'Play Box Escape free online: push every crate onto a target in this warehouse puzzle. Crates can’t be pulled, so plan every push. Hints, undo and par scores.',
    tagline: 'Push every crate onto its target. You can push, but you can never pull.',
    genres: ['Box pushing puzzle', 'Warehouse puzzle'],
    intro: [
      'Box Escape is a free online box-pushing puzzle. You are a warehouse worker who has to push every crate onto a target. You can only push one crate at a time and you can never pull, so a crate shoved into a corner is stuck for good.',
      'Each level has a par: the fewest pushes it can be solved in. Match it for a perfect score. Levels grow from small rooms to bigger warehouses with several crates, with hints that show the next push on a shortest solution.',
    ],
    tips: [
      'Never push a crate into a corner unless that corner is a target.',
      'A crate against a wall can only move along that wall. Check there’s a target on it first.',
      'Plan where you need to stand before each push, not just where the crate goes.',
      'Undo is generous. Use it as soon as a crate looks trapped.',
    ],
    faq: [
      { q: 'Can I pull a crate in Box Escape?', a: 'No. You can only push, and only one crate at a time. That is what makes each level a puzzle.' },
      { q: 'What does “par” mean?', a: 'Par is the fewest pushes the level can be solved in. Finishing at par earns the best score.' },
      { q: 'What happens if a crate gets stuck?', a: 'A push that would obviously trap a crate is blocked and costs a life. For subtler dead ends, use undo or restart the level.' },
      { q: 'How do I play on a phone?', a: 'Swipe or use the on-screen pad to move. You can also tap a floor tile to walk there, or tap a crate next to you to push it.' },
    ],
  },

  traffic: {
    config: traffic,
    metaTitle: 'Traffic Escape — Free Sliding Block Car Puzzle',
    metaDescription:
      'Play Traffic Escape free online: slide cars and trucks to clear a path for the red car out of the parking lot. A sliding block puzzle with par scores and hints.',
    tagline: 'Slide the cars and trucks aside and get the red car out of the lot.',
    genres: ['Sliding block puzzle', 'Car parking puzzle'],
    intro: [
      'Traffic Escape is a free online sliding block puzzle. The parking lot is jammed with cars and trucks, and your job is to get the red car out through the exit. Every vehicle can only slide forwards and backwards in its own lane, never sideways.',
      'Sliding one car any distance counts as one move, and every level has a par: the fewest moves it can be solved in. Finish close to par for three stars. Later levels pack the lot with long trucks and deep chains of blockers.',
    ],
    tips: [
      'Look at what blocks the red car, then at what blocks those cars. Solve the chain from the end.',
      'Trucks are the real obstacles. Work out where each long vehicle needs to go first.',
      'Sometimes a car has to move away from the exit to free space. Don’t be afraid to back up.',
      'Hints show the next move on a shortest solution if you get stuck.',
    ],
    faq: [
      { q: 'How do I move the cars?', a: 'Drag a car to slide it along its lane. On a keyboard, press Tab to pick a car and use the arrow keys to slide it one square at a time.' },
      { q: 'What counts as a move?', a: 'Sliding one car any distance is one move. Par is the fewest moves needed to solve the level.' },
      { q: 'Can I lose a level?', a: 'Every few moves past par cost a life, shown in the line above the lot. Run out of lives and the level restarts.' },
      { q: 'Does undo give my moves back?', a: 'No. Undo puts the car back where it was, but the move still counts towards your total. Think before you slide, and use a hint if you are unsure.' },
    ],
  },

  memory: {
    config: memory,
    metaTitle: 'Memory Sequence — Free Online Memory Game',
    metaDescription:
      'Play Memory Sequence free online: watch the pads light up and play notes, then repeat the sequence. Each round adds a step. A fun brain-training memory game.',
    tagline: 'Watch, listen, repeat. Every round adds one more step.',
    genres: ['Memory game', 'Brain training'],
    intro: [
      'Memory Sequence is a free online memory game. Coloured pads light up and play a note, one after another. Repeat the sequence by tapping the pads in the same order. Get it right and the next round adds one more step.',
      'Reach the target sequence length to clear the level. As you progress you get more pads, longer sequences and faster playback, and from level 12 the pads even swap places every round. By level 20 you are remembering a 24-step sequence.',
    ],
    tips: [
      'Say the pad numbers in your head (or out loud) as they play. Words are easier to remember than colours.',
      'Group the sequence into chunks of three or four, like a phone number.',
      'Listen to the notes as well as watching: the melody is a second memory cue.',
      'On a keyboard, the pads are numbered 1–9 in reading order, which makes fast sequences easier.',
    ],
    faq: [
      { q: 'Is Memory Sequence good for brain training?', a: 'It is a classic working-memory exercise: each round asks you to hold a slightly longer sequence in mind. It is a game, not a medical tool, but it is great practice.' },
      { q: 'Can I play without sound?', a: 'Yes. The pads light up as well as play notes, and you can turn sound off in Settings.' },
      { q: 'What happens if I make a mistake?', a: 'You lose one of three lives and the sequence plays again. Undo can take back a mistake and restore the life.' },
      { q: 'Can I use the keyboard?', a: 'Yes. Press 1–9 to tap the pads, which are numbered in reading order.' },
    ],
  },

  connect: {
    config: connect,
    metaTitle: 'Color Connect — Free Connect the Dots Puzzle Online',
    metaDescription:
      'Play Color Connect free online: join each pair of matching dots with a pipe. Pipes can’t cross and every square must be filled. Relaxing levels up to 9×9.',
    tagline: 'Join every matching pair, fill every square, and never cross the pipes.',
    genres: ['Connect the dots puzzle', 'Path puzzle'],
    intro: [
      'Color Connect is a free online connect-the-dots puzzle. Draw a pipe between each pair of dots with the same colour and number. Pipes can’t cross or overlap, and the level is only cleared when every pair is joined and every square on the grid is filled.',
      'Perfect play is one stroke per colour. Grids grow from small warm-ups to 9×9 boards where the pipes have to wind around each other. Hints draw one pipe for you when you get stuck.',
    ],
    tips: [
      'Connect pairs that sit along the edge first. Their paths are usually forced.',
      'Short pairs close together are rarely the problem. Route the long ones early.',
      'If a corner square can only be reached by one colour, that pipe must go there.',
      'Leftover empty squares mean a pipe should take a longer route. Reroute instead of starting over.',
    ],
    faq: [
      { q: 'Do I have to fill every square?', a: 'Yes. The level is cleared only when every pair is connected and every square is covered by a pipe.' },
      { q: 'What happens if I draw over another pipe?', a: 'It cuts that pipe. Back up and the cut pipe is restored.' },
      { q: 'How do I play with a keyboard?', a: 'Arrow keys move the cursor. Press Space on a dot or pipe to pick up its colour, use the arrows to draw, and press Space again to put it down.' },
      { q: 'How many moves should a level take?', a: 'Picking up a different colour counts as one move, so perfect play is one move per colour. Every few moves past that cost a life, and undo doesn’t refund moves.' },
    ],
  },

  pipe: {
    config: pipe,
    metaTitle: 'Pipe Connect — Free Pipe Rotation Puzzle Game',
    metaDescription:
      'Play Pipe Connect free online: turn the pipes so water flows from the tap to every drain before the clock runs out. A timed plumbing puzzle.',
    tagline: 'Turn the pipes and get the water flowing to every drain before time runs out.',
    genres: ['Pipe puzzle', 'Plumbing puzzle'],
    intro: [
      'Pipe Connect is a free online plumbing puzzle. Water comes out of a brass tap, and you need to turn the pipe pieces so it reaches every drain. Pipes that carry water turn blue, so you can see the flow spread as you work.',
      'The clock starts on your first turn. Bolted pieces can’t be rotated, so you have to plan around them, and not every pipe has to carry water. Grids grow from small boards to 8×8 networks with more than one drain.',
    ],
    tips: [
      'Start from the tap and each drain, then work towards the middle.',
      'Bolted pieces are fixed clues. Build your route around them.',
      'Corner and edge pieces can only face a few ways. Set those first.',
      'Right-click (or Shift+Space) turns a pipe anticlockwise and saves extra clicks.',
    ],
    faq: [
      { q: 'How do I turn a pipe?', a: 'Tap or click a pipe to turn it clockwise. Right-click, or press Shift+Space, to turn it anticlockwise.' },
      { q: 'What happens when the timer runs out?', a: 'You lose a life and the clock refills halfway, so you can keep going. Fewer lives lost means more stars.' },
      { q: 'Does every pipe need water?', a: 'No. Some pieces are decoys. You only need water to reach every drain.' },
      { q: 'What are the bolted pieces?', a: 'Dark, bolted squares are fixed and can’t be turned, so plan your route around them. When you use a hint, it turns one pipe the right way and bolts it in place.' },
    ],
  },

  code: {
    config: code,
    metaTitle: 'Code Breaker — Free Colour Code Logic Game Online',
    metaDescription:
      'Play Code Breaker free online: crack the hidden colour code using clues about right and wrong positions. A classic deduction game with up to 8 colours.',
    tagline: 'Crack the hidden colour code with clues, deduction and as few guesses as possible.',
    genres: ['Code-breaking game', 'Deduction game'],
    intro: [
      'Code Breaker is a free online deduction game. A secret row of coloured pegs is hidden at the top of the board. Make a guess and you get a clue: a filled dot for each peg that is the right colour in the right spot, and a ring for each right colour in the wrong spot.',
      'The clues never say which pegs they mean, so you have to reason it out. A live counter shows how many codes still fit every clue. From level 10 colours can repeat, and later levels use up to 8 colours.',
    ],
    tips: [
      'Make every guess consistent with all the clues so far. Guesses that can’t be the code waste attempts.',
      'Watch the “possible codes” counter. A good guess cuts it sharply.',
      'Early on, use several different colours in one guess to find out which colours are in the code.',
      'From level 10 colours can repeat, so don’t rule out a colour just because it’s already placed.',
    ],
    faq: [
      { q: 'How do the clues work?', a: 'A filled dot means one peg is the right colour in the right spot. A ring means one peg is the right colour in the wrong spot. The clue doesn’t say which pegs.' },
      { q: 'What happens if I run out of attempts?', a: 'You lose a life and get three more attempts. Fewer lost lives means more stars.' },
      { q: 'Can colours repeat in the code?', a: 'From level 10 onwards, yes. A colour can appear more than once in the secret code.' },
      { q: 'What does “possible codes” mean?', a: 'It counts how many secret codes still fit every clue you have seen so far. A good guess cuts that number sharply. A guess that an earlier clue already ruled out is marked red.' },
    ],
  },

  sudoku: {
    config: sudoku,
    metaTitle: 'Sudoku — Free Online Sudoku Puzzle Game with Levels',
    metaDescription:
      'Play Sudoku free online: fill the 9×9 grid so every row, column and 3×3 box holds 1 to 9. Every puzzle has one solution, with hints, undo and a daily challenge.',
    tagline: 'Fill the grid so every row, column and 3×3 box holds 1 to 9 exactly once.',
    genres: ['Sudoku', 'Number puzzle', 'Logic puzzle'],
    intro: [
      'Sudoku is the classic number-placement puzzle. The 9×9 grid is split into nine 3×3 boxes. Fill every empty cell with a digit from 1 to 9 so that each row, each column and each box contains every digit exactly once.',
      'Every puzzle here is generated to have exactly one solution, so you never have to guess. Early levels give you plenty of starting digits; later levels give you fewer, so you need more logic. A wrong digit costs a life.',
    ],
    tips: [
      'Select a cell and look at its row, column and box: the digits already there are ruled out.',
      'Tap a placed digit to highlight every matching number on the board and spot where it can still go.',
      'Look for a digit that fits in only one cell of a row, column or box.',
      'Use the number pad: a key dims once all nine copies of that digit are on the board.',
    ],
    faq: [
      { q: 'What are the rules of Sudoku?', a: 'Put the digits 1 to 9 in every row, every column and every 3×3 box, each exactly once. The digits already shown cannot be changed.' },
      { q: 'Does every puzzle have a single solution?', a: 'Yes. Each puzzle is checked so that only one grid fits, which means you can always find the next digit by logic, without guessing.' },
      { q: 'What happens if I place a wrong digit?', a: 'The digit is rejected and you lose a life. Lose all three and the level restarts. Hints fill in the easiest cell, and undo removes your last digit.' },
      { q: 'How does the difficulty change?', a: 'Each level starts with fewer given digits than the one before, so the puzzles need more logic as you go.' },
    ],
  },

  word: {
    config: word,
    metaTitle: 'Word Guess — Free Five-Letter Word Game Online',
    metaDescription:
      'Play Word Guess free online: find the hidden five-letter word in six tries with green, yellow and grey clues. Unlimited levels, a daily word and hard mode.',
    tagline: 'Six tries to find the hidden five-letter word, with a new word on every level.',
    genres: ['Word game', 'Word puzzle', 'Vocabulary game'],
    intro: [
      'Word Guess is a free online word puzzle. You get six tries to find a hidden five-letter English word. After each guess, every letter changes colour: green means it’s in the right spot, yellow means it’s in the word but somewhere else, and grey means it isn’t in the word.',
      'You can play as many words as you like. Level 1 uses everyday words, and the words get harder as you go: rarer letters, repeated letters, and words with lots of near look-alikes. Every answer is a real word that can be found in six guesses. There’s also a daily word, the same for everyone.',
    ],
    tips: [
      'Start with a word full of common letters such as E, A, R, T, O and S.',
      'Grey letters aren’t in the word, so leave them out of later guesses.',
      'Letters can repeat. If nothing seems to fit, try a double letter.',
      'Word families like -IGHT or -ATCH can eat up guesses. In normal mode, spend one guess on a word that tests several possible first letters at once.',
    ],
    faq: [
      { q: 'What do the colours mean?', a: 'Green: the letter is in the word and in the right spot. Yellow: the letter is in the word but in another spot. Grey: the letter is not in the word, or you used it more times than it appears.' },
      { q: 'How do repeated letters work?', a: 'Each letter in the hidden word can only light up one tile. If the word has one E and you guess two, only one E is coloured; the other is grey.' },
      { q: 'What is hard mode?', a: 'In hard mode every green and yellow letter you have found must be used in your next guesses. Greens stay in their spot; yellows must appear somewhere. Turn it on from the menu before you start a word.' },
      { q: 'Can I play more than one word a day?', a: 'Yes. There’s no limit on levels, and words don’t repeat until you’ve used up every word at your difficulty. The daily word is separate and the same for everyone.' },
      { q: 'Is my progress saved?', a: 'Yes. Your level, statistics, streak and any word you are halfway through are saved in your browser, so you can close the tab and come back later.' },
    ],
  },

  minesweeper: {
    config: minesweeper,
    metaTitle: 'Minesweeper: Free Online Game with Levels and Daily Board',
    metaDescription:
      'Play Minesweeper free online. Use the numbers to find the mines and open every safe square. Levels, classic boards, a daily board and best times.',
    tagline: 'Open every safe square and use the numbers to work out where the mines are.',
    genres: ['Minesweeper', 'Logic puzzle', 'Puzzle game'],
    intro: [
      'Minesweeper is played on a grid of closed squares, and some of them hide mines. Click a square to open it. If it holds a mine, the round is over. If it is safe, it shows a number: how many of the eight squares around it have a mine. You use those numbers to decide which closed squares are safe and which are mines, and you win when every safe square is open.',
      'Levels start on a 6×6 grid with four mines and grow slowly, up to a 16×20 board with 61 mines at level 60. Each board is checked by a solver before you play it, so you can always finish it by reasoning from the numbers. Your first click is always safe. You can also play the classic Beginner, Intermediate and Expert boards, and there is a daily board that is the same for everyone.',
    ],
    tips: [
      'Open the glowing square first, or any square you like. The first click and the squares around it never hold a mine.',
      'A 1 with exactly one closed square next to it means that square is a mine. Flag it.',
      'When a number already has as many flags around it as it shows, every other closed square next to it is safe. Click the number to open them all at once.',
      'Compare neighbouring numbers. If a 1 touches squares A and B, and a 2 touches A, B and C, then C is a mine.',
      'Check your flags before you open squares next to them. A wrong flag makes the click on a number open a mine.',
    ],
    faq: [
      { q: 'Is the first click always safe?', a: 'Yes. The square you open first and the squares around it never hold a mine, so your first click always opens a patch of the board. The board is built when you make that click.' },
      { q: 'Do I ever have to guess?', a: 'Not on levels or the daily board. A solver that uses only the numbers you can see has to finish each of them before it is offered to you. The classic boards are checked the same way where it is possible. Expert is the hardest to find a guess-free layout for, and a board that could not be verified is marked “May need a guess”.' },
      { q: 'How do I place a flag?', a: 'On a computer, right-click a closed square. On a phone or tablet, press and hold it, or switch to flag mode with the button under the board and tap. Do the same again to remove the flag.' },
      { q: 'What does clicking a number do?', a: 'If you have flagged as many squares around it as the number shows, clicking it opens all the other closed squares around it. This is called chording and it saves a lot of clicks.' },
      { q: 'How does the difficulty grow?', a: 'Boards get a little bigger and a little denser with each level, and the mine density never goes above 20%. From level 7 some moves need you to compare two numbers. From level 30 a few need a longer chain of reasoning. After level 60 you keep getting new boards at that same difficulty.' },
      { q: 'How are stars and the score worked out?', a: 'A cleared level gives one star, a second if you used no hints, and a third if you finished within the par time shown on the result screen. Your score also goes up with the difficulty of the board and how fast you finish.' },
      { q: 'What do the hints do?', a: 'You get three hints per board. A hint points at one square you can be sure about, safe or a mine, and tells you which kind of reasoning finds it. It only uses the numbers on the board.' },
      { q: 'Is my progress saved?', a: 'Yes. Your level, statistics, best times and the board you are halfway through are saved in your browser, so you can close the tab and come back to the same position and time.' },
    ],
  },
  solitaire: {
    config: solitaire,
    metaTitle: 'Solitaire: Free Klondike Card Game with Levels',
    metaDescription:
      'Play Klondike Solitaire free online. Draw one or draw three, unlimited undo, hints and levels that grow harder slowly. Every deal can be won.',
    tagline: 'Build all four foundations from Ace to King, one suit at a time.',
    genres: ['Card game', 'Solitaire', 'Patience'],
    intro: [
      'Klondike is the solitaire most people know. Seven columns of cards are dealt with only the top card of each face up, and the rest of the deck sits in the stock. Your goal is to move all 52 cards up to four foundation piles, one per suit, starting with the Ace and ending with the King. In the columns you build down in alternating colours, so a red 9 goes on a black 10, and every card you move off a face-down card turns it over.',
      'Each deal is checked by a solver before you get it, so every game can be won. Level 1 is a gentle deal with plenty of moves. Later levels bury low cards deeper, give you fewer moves at the start and need longer plans, and after level 50 you keep getting new deals at that same top difficulty. Pick draw one for a relaxed game or draw three for the classic challenge.',
    ],
    tips: [
      'Turning over face-down cards matters more than anything else. When you have a choice, move cards off the column with the most face-down cards.',
      'Do not rush cards up to the foundations. A low black card may still be needed to hold a red card in a column.',
      'Keep an empty column for a King that is sitting on top of face-down cards. Moving a King into an empty column for nothing wastes the space.',
      'In draw three, the order of the stock shifts each time you play a card from it. If you are stuck, playing one waste card can bring new cards to the top on the next pass.',
      'Undo is free. If a line of play leads nowhere, go back and try the other column.',
    ],
    faq: [
      { q: 'Can every deal be won?', a: 'Yes. Before a deal is offered, a solver plays it with every card known and has to find a win. Deals it cannot win are thrown away, so you are never given a hopeless game. You can still get stuck by making the wrong moves, and then undo helps.' },
      { q: 'What is the difference between draw one and draw three?', a: 'In draw one you turn one card from the stock at a time, and you can reach every card. In draw three you turn three and can only play the top one, so many cards stay out of reach until the order shifts. Draw three is harder, and its levels are rated on their own scale.' },
      { q: 'How do I move cards?', a: 'Drag them with the mouse or your finger. Or tap a card to pick it up and tap where it should go. Tap a picked-up card again, or double-click it, to send it to the best place, usually a foundation. On a keyboard, Tab moves between cards and Enter picks up and puts down.' },
      { q: 'How does the difficulty grow?', a: 'Each deal is rated from how deeply the low cards are buried under face-down cards, how many moves you have at the start, and how much searching the solver needed to win. Level 1 starts easy, each level aims a little higher, and the rating never goes above the cap for your draw mode.' },
      { q: 'How is the score worked out?', a: 'You get 10 points for each card on a foundation, 5 for moving a waste card to a column and 5 for each card you turn over. Moving a card back down from a foundation costs 15, and turning the waste back over costs 100 in draw one and 20 in draw three. A fast win adds a time bonus.' },
      { q: 'How do stars work?', a: 'A win gives one star, a second if you used no hints and a third if you finished within the par time shown on the result screen. Undo does not cost a star.' },
      { q: 'Is my game saved?', a: 'Yes. Your level, statistics, personal bests and the game you are in the middle of are saved in your browser, so you can close the tab and continue the same deal later.' },
    ],
  },
  blocky: {
    config: blocky,
    metaTitle: 'Blocky Blitz: Free Online Block Puzzle Game',
    metaDescription:
      'Play Blocky Blitz free online. Drag blocks onto an 8x8 grid, fill rows and columns to clear them, chain combos and use the hold slot. No download, no sign-up.',
    tagline: 'Drag blocks onto the grid, fill a row or column and watch it clear.',
    genres: ['Block puzzle', 'Casual puzzle', 'Endless game'],
    intro: [
      'Blocky Blitz is a free block puzzle for your browser. You get three pieces at a time and drag each one onto an 8×8 grid. Pieces never rotate, so you have to look at the shape you are given and find the gap where it fits. Fill a whole row or column and it clears, which frees up space for the next pieces.',
      'There is no timer and no end except running out of room. Clear several lines in one move, or clear lines on back-to-back moves, for a combo bonus. Reach the score target to move up a level and earn another re-roll. Save one piece in the hold slot when it does not fit yet, and drag it out when it does.',
    ],
    tips: [
      'Keep the middle of the board open. Pieces that lean on a wall fit more often than pieces dropped in the centre.',
      'Look at all three pieces before you place any. The right order is often the one that leaves the biggest gap for the largest piece.',
      'Clear on every move you can. A streak of clears multiplies the bonus, and a gap you leave open usually gets filled by a later piece.',
      'Use the hold slot for a big piece you cannot place yet, such as a 3×3 square. Drop another piece on it to swap.',
      'Save re-rolls for a board that is nearly full. Each new set still has at least one piece that fits.',
    ],
    faq: [
      { q: 'Can I rotate the pieces?', a: 'No. Every piece keeps the orientation it is dealt in, and the game has a separate piece for each orientation of every shape. That is what makes choosing where to place them the puzzle.' },
      { q: 'How is the score worked out?', a: 'You get 1 point for every block you place. Clearing lines adds 10 × lines², so one line is 10, two lines are 40 and three are 90. Clearing on back-to-back moves multiplies that bonus by 1 + 0.5 for each move already in the streak. Emptying the whole board adds 200.' },
      { q: 'What does the hold slot do?', a: 'The rounded square next to the board stores one piece. Drag a piece from the tray into it to save it, and drag the stored piece onto the board when you want it. If the slot is full, dropping another piece on it swaps the two. Placing the held piece does not deal new pieces.' },
      { q: 'What does the swap button do?', a: 'It replaces the pieces still waiting in the tray with a new set and uses one re-roll. You start with 2 and earn one more each time you level up.' },
      { q: 'When does the game end?', a: 'When none of the pieces in the tray, and none in the hold slot, fits anywhere on the board. The game checks after every move.' },
      { q: 'Is every set of pieces playable?', a: 'Every new set of three includes at least one piece that fits on the current board. Later pieces can still run out of room if the board fills up, which is how a game ends.' },
      { q: 'How do I play with a keyboard?', a: 'Tab to a piece and press Enter to pick it up. The arrow keys move it over the board, Enter places it, H sends it to the hold slot and Escape puts it back.' },
      { q: 'Is my game saved?', a: 'Yes. The board, your pieces, the hold slot, score and level are saved in your browser after every move, so you can close the tab and carry on. Your best score is saved too and you can reset it in the settings.' },
    ],
  },
  bubbles: {
    config: bubbles,
    metaTitle: 'Bubble Surge: Free Online Bubble Shooter Game',
    metaDescription:
      'Play Bubble Surge free online. Aim a shooter in the middle of a huge bubble field, match three or more to pop them and clear each level before it creeps in.',
    tagline: 'Pop your way out from the middle of a huge bubble field.',
    genres: ['Bubble shooter', 'Casual puzzle', 'Arcade'],
    intro: [
      'Bubble Surge turns the usual bubble shooter inside out. The bubbles fill the whole screen and the shooter sits in the middle, inside a hole in the field. It turns all the way round, so you can fire in any direction. Aim with the mouse or a finger and the dotted guide shows where the bubble will go, including up to two bounces off the walls.',
      'A bubble sticks to the first bubble it touches. Join three or more of the same colour and they pop, and any bubbles left with no link to the edge of the field drop for bonus points. Clear enough of the field to finish the level. Miss too many times in a row and a new layer creeps in around the hole. If a bubble touches the ring around your shooter, the game is over.',
    ],
    tips: [
      'Aim at the edge of a clump of your colour. A bubble that lands beside two others of its colour pops all three.',
      'Look for bubbles that hold a big group to the edge. Pop the link and the whole group drops, which scores 20 points for each bubble.',
      'Use the bounce guide to reach spots you cannot hit in a straight line, such as a pocket behind a ridge.',
      'Swap bubbles with Space or by clicking the ring. Keep a colour you will need later, and use the other one now.',
      'Watch the arc on the ring. When it is nearly full, make a shot that pops, because a pop resets it.',
      'Pop on five shots to fill the meter. The next bubble becomes a bomb that clears everything within three cells.',
    ],
    faq: [
      { q: 'How do I aim and fire?', a: 'Move the mouse around the screen, or drag a finger. The shooter turns toward the pointer. Click or lift your finger to fire. With a keyboard, the left and right arrow keys turn the shooter and Enter fires.' },
      { q: 'How do I swap the bubble in the shooter?', a: 'Click the ring in the middle, tap the preview bubble in the bar at the bottom, or press Space. The current bubble and the next one trade places.' },
      { q: 'What makes bubbles drop?', a: 'After a pop, any bubble that is no longer linked to the edge of the field, either directly or through other bubbles, falls. The top, bottom, left and right edges all count as anchors.' },
      { q: 'What do the bomb and rainbow bubbles do?', a: 'Pop on five shots to fill the five-circle meter and the bubble in the shooter turns into a bomb. It pops everything within three cells of where it lands. A rainbow bubble turns up now and then and matches whatever colour it lands next to.' },
      { q: 'What is the arc around the ring?', a: 'It shows how close the field is to creeping in. Every few shots without a pop, a new layer of bubbles grows around the hole. A pop clears the warning. If a bubble reaches the ring, the game is over.' },
      { q: 'How do levels and stars work?', a: 'Each level asks you to clear a share of the field, and the share grows slowly. Later levels add yellow and purple, start with a smaller hole and creep in sooner. You earn up to three stars for finishing in few shots.' },
      { q: 'Can the game get stuck with a colour I do not have?', a: 'No. The bubbles you are dealt always use colours that are still on the field, so you can always make a match.' },
      { q: 'Is my progress saved?', a: 'Yes. Your level, score, stars and best score are saved in your browser, so you can close the tab and come back to the same level.' },
    ],
  },
  family: {
    config: family,
    metaTitle: 'Family Sort: Free Online Water Sort Puzzle',
    metaDescription:
      'Play Family Sort free online. Pour coloured liquids between glass bottles until each holds one colour. Every level is solvable. Earn coins and unlock new looks.',
    tagline: 'Pour, sort and fill every bottle with one colour.',
    genres: ['Water sort puzzle', 'Casual puzzle', 'Relaxing game'],
    intro: [
      'Family Sort is a free liquid sorting puzzle for your browser. Each glass bottle holds up to four layers of coloured liquid, and your job is to pour them around until every bottle is either empty or full of one colour. Tap a bottle to lift it, then tap the bottle you want to pour into.',
      'You can pour onto the same colour or into an empty bottle, and only the matching layers on top of the bottle move. Colours never mix. The first levels use two colours and a couple of empty bottles, and the puzzles grow slowly from there, with more colours, more bottles and more tangled layers. Every level is built so that it can be solved.',
    ],
    tips: [
      'Look at the tops of all the bottles before your first pour. The colour you can collect most easily is usually the best one to start with.',
      'Empty bottles are your workspace. Use one to move a layer out of the way, then fill it with that colour later.',
      'Try not to bury a colour you need under another one. A layer that is already on the right colour is worth leaving alone.',
      'Undo is free. If a plan goes wrong, take back a few moves and try another order.',
      'Save hints and extra bottles for the hard levels. A level cleared without hints pays a coin bonus.',
    ],
    faq: [
      { q: 'What are the rules for pouring?', a: 'You can pour from one bottle into another when the target bottle is empty or has the same colour on top, and has room. Only the top group of one colour moves, as much of it as fits. You cannot pour into the bottle you picked up.' },
      { q: 'Is every level solvable?', a: 'Yes. Each level is made by taking a sorted set of bottles and running legal pours backwards, so there is always a way to sort it again. The game also checks every level with its own solver.' },
      { q: 'What does a hint do?', a: 'A hint costs 30 coins. It works out a solution from the position on the table and glows the bottle to pour from and the bottle to pour into. If no solution is left, it tells you so, and costs nothing.' },
      { q: 'What does the extra bottle do?', a: 'It adds one empty bottle to the level for 100 coins, up to two per level. It is the way out when you have run out of moves.' },
      { q: 'How do I earn coins?', a: 'Every level you clear for the first time pays coins, and a level cleared without hints pays a bonus. Spend coins on hints and extra bottles, or on new bottle styles and backgrounds in the settings.' },
      { q: 'Can I play without telling colours apart by sight?', a: 'Yes. Turn on colour symbols in the settings and every layer shows a small shape. Each bottle is also read out in full by screen readers.' },
      { q: 'How do I play with a keyboard?', a: 'Use the left and right arrow keys to move between bottles, Enter or Space to pick one up and to pour, and Escape to put it down. U undoes, H gives a hint and R restarts the level.' },
      { q: 'Is my progress saved?', a: 'Yes. Your level, coins, unlocked styles and the level you are in the middle of are saved in your browser, so you can close the tab and carry on.' },
    ],
  },
  hideseek: {
    config: hideseek,
    metaTitle: 'Mafia Hunt: Multiplayer Hide and Seek Game',
    metaDescription:
      'Play Mafia Hunt with friends on the same Wi-Fi. One player is the mafia with a gun, everyone else hides and survives until the timer runs out.',
    tagline: 'One mafia with a gun. Everyone else hides.',
    genres: ['Multiplayer', 'Hide and seek', 'Party game'],
    intro: [
      'Mafia Hunt is a multiplayer hide and seek game for friends in the same room. One computer on your Wi-Fi hosts the game, and everyone else opens its address on a phone or laptop, joins with a four letter room code and plays together. There is no account and nothing to install on the other devices.',
      'When the round starts, one random player becomes the mafia and gets a gun. With nine players the host can choose two mafia instead. Everyone else is a villager and has 15 seconds to hide on one of five maps, from crates and houses to a maze and a forest. Villagers see a short way all around them, the mafia only see a 120 degree cone in front of them, and walls block everyone’s view and the bullets. Every 30 seconds the mafia get an arrow pointing toward one villager, and that villager hears an alarm. The mafia wins by shooting every villager before the timer runs out. If anyone is still alive at the end, the villagers win. The host chooses the map and how long a round lasts, from one to five minutes.',
    ],
    tips: [
      'As a villager, break the mafia’s line of sight. Keep a wall between you and them, and move when they look the other way.',
      'The maps are big. Use the small map in the corner to see where the walls are before you pick a hiding place.',
      'When your alarm goes off, the mafia have just been pointed at you. Move to a new hiding place before they arrive.',
      'As the mafia, you only see in front of you. Turn often, so nobody can creep up behind you.',
      'Listen for the shot. A shot lights up the line it travelled, which shows the mafia where you are not, and shows you where they are.',
      'As the mafia, check the corners of houses and sweep the edges of the map. Villagers like to hide in the corners.',
      'The gun needs a moment to reload. Do not fire at a gap, wait until you can see someone.',
    ],
    faq: [
      { q: 'How do I host a game?', a: 'Open Mafia Hunt, enter your name and choose Create a room. Your browser becomes the host, so keep that page open. Share the 4-letter code and friends join from their own browsers. Nothing to install.' },
      { q: 'How do my friends join?', a: 'They open the Wi-Fi address on their own phone or laptop, choose Mafia Hunt and type the four letter room code. They must be on the same Wi-Fi as the host.' },
      { q: 'How many people can play?', a: 'From two to nine players. Usually one is the mafia and the rest are villagers. Villagers must outnumber the mafia more than 3 to 1, so with nine players the host can choose two mafia.' },
      { q: 'Who is the mafia?', a: 'The game picks the mafia at random when the host starts it. Everyone is told who the mafia are, so the game is about hiding, not guessing.' },
      { q: 'Why is the screen dark?', a: 'Villagers can only see a circle around them, and the mafia only see a 120 degree cone in the direction they aim. The server only sends you the players you can see, so nobody can look through walls.' },
      { q: 'What is the alarm?', a: 'Every 30 seconds the mafia get a tip: an arrow pointing the way one villager is. That villager hears an alarm and sees a warning, so they know it is time to move.' },
      { q: 'How do I control it?', a: 'Move with WASD or the arrow keys, aim with the mouse, and click or press Space to shoot. On a phone use the on-screen stick to move and tap where you want to shoot.' },
      { q: 'What maps are there?', a: 'Five: Crates, Town, Maze, Plaza and Forest. The host picks one in the lobby, or leaves it on Random and the game picks for you.' },
      { q: 'How long does a round last?', a: 'The host chooses one, two, three or five minutes in the lobby. The mafia is held back for the first 15 seconds so the villagers can hide.' },
      { q: 'Why did my room close?', a: 'The host closed their page or lost their connection, so the room ended. Start a new room and share the new code. The host must keep the game page open while everyone plays.' },
    ],
  },
  undercover: {
    config: undercover,
    metaTitle: 'Undercover: Multiplayer Word Party Game',
    metaDescription:
      'Play Undercover with friends on the same Wi-Fi. Give clues about a secret word, spot who has a different one, and vote out the Undercover and Mr. White.',
    tagline: 'Everyone has a word. Someone has a different one.',
    genres: ['Multiplayer', 'Word game', 'Party game'],
    intro: [
      'Undercover is a word deduction party game for three or more players on the same Wi-Fi. One computer hosts the game, and everyone else opens its address on a phone or laptop and joins with a four letter room code. Each player secretly gets a word, and nobody knows what anyone else was given.',
      'Civilians all get the same word. The Undercover get a similar word, so they think they are civilians. Mr. White gets no word and has to bluff. Each round everyone gives a short clue in a new random order, the group talks it over for as long as the host chose, then votes one player out. If Mr. White is voted out, they get one guess at the civilians’ word, and a right guess wins the game. The host chooses how many Undercover and Mr. White there are, as long as together they are at most half of the players.',
    ],
    tips: [
      'As a civilian, give a clue that is true for your word but not too obvious. A clue that points straight at the word also helps the Undercover.',
      'As the Undercover, listen to the first clues before you give yours. Once you see the group’s word, stay close to it.',
      'As Mr. White, repeat the mood of earlier clues and stay short. If you are voted out, use the clues to guess the word.',
      'Watch for clues that fit nothing so far. A vague clue and a very specific clue can both be a bluff.',
      'Use the vote list at the end of each round. Who voted for whom tells you a lot about who is protecting whom.',
    ],
    faq: [
      { q: 'How many players do I need?', a: 'At least three. The game works with up to twenty players in one room.' },
      { q: 'How many Undercover and Mr. White can there be?', a: 'The host picks both numbers in the lobby. Together they must be at most half of the players, rounded down, and there must be at least one of them. With nine players that is up to four.' },
      { q: 'Does the Undercover know they are the Undercover?', a: 'No. They get a word that looks normal and have to work out from the clues that it is different. Mr. White knows because there is no word on the screen.' },
      { q: 'Who speaks first?', a: 'The speaking order is shuffled at the start of every round, so it is never the same person each time. Mr. White never speaks first, because they have no word to start from.' },
      { q: 'How long is the discussion?', a: 'The host picks it in the lobby: none, 30 seconds, or one to three minutes. Voting starts when the time is up, or earlier if everyone taps Ready to vote.' },
      { q: 'What happens if the vote is tied?', a: 'The tied players go to a second vote. If that is tied too, nobody is out and the next round starts.' },
      { q: 'What does Mr. White do when they are voted out?', a: 'They get one chance to type the civilians’ word. If it matches, ignoring case and spaces, Mr. White wins at once. If not, the game goes on.' },
      { q: 'When does the game end?', a: 'Civilians win when every Undercover and Mr. White is out. The infiltrators win when the civilians are no more than them, or you can switch the lobby setting so they only win when one civilian is left. Mr. White also wins by guessing the word.' },
      { q: 'Can I say my own word?', a: 'No. The game rejects a clue that contains your own word. Mr. White has no word, so there is nothing to reject.' },
      { q: 'How do I host a game?', a: 'Open Undercover, enter your name and choose Create a room. Your browser becomes the host, so keep that page open. Share the 4-letter code and friends join from their own browsers. Nothing to install.' },
    ],
  },
  tictactoe: {
    config: tictactoe,
    metaTitle: 'Tic Tac Toe Online: Play a Friend',
    metaDescription:
      'Play Tic Tac Toe online with a friend. Create a room, share the 4-letter code and play a best-of-three match in your browser. No sign-up or install.',
    tagline: 'Create a room, share the code, win the match.',
    genres: ['Multiplayer', 'Classic', 'Two player'],
    intro: [
      'Tic Tac Toe Online is the classic three-in-a-row game for two players, each on their own phone or computer. One player creates a room and shares a four letter code, and the other joins with it. There is nothing to install and no account to make.',
      'You take turns placing X and O on a three by three board. The first to line up three marks in a row, column or diagonal wins the game. The host chooses a single game or a best of three or five match, and the marks swap every game so both players get to start.',
    ],
    tips: [
      'Take the centre square when you can. It sits on four of the eight winning lines.',
      'If you start with a corner, answer a centre reply with the opposite corner to keep the pressure on.',
      'Always check for a line your opponent is one move from finishing before you make your own plan.',
      'Look for a fork: a move that makes two threats at once so your opponent can only block one.',
      'Against a strong player a draw is a good result. In a longer match, small mistakes decide the winner.',
    ],
    faq: [
      { q: 'How many players are there?', a: 'Exactly two. One player creates the room and the other joins with the code.' },
      { q: 'How do I play with a friend?', a: 'Open Tic Tac Toe, enter your name and choose Create a room. Share the 4-letter code and your friend joins from their own browser. Keep your page open while you play, because your browser is the host.' },
      { q: 'Who goes first?', a: 'The host can pick themselves, their friend or a random player for the first game. After that the marks swap each game, so the other player starts.' },
      { q: 'How is the match scored?', a: 'The host picks a single game, best of three or best of five. The first player to win most of the games takes the match. A draw gives nobody a point.' },
      { q: 'What happens if someone leaves?', a: 'The player who stays wins the match. The host can start a new match when another player joins.' },
      { q: 'Why did my room close?', a: 'The host closed their page or lost their connection, so the room ended. Start a new room and share the new code.' },
    ],
  },
  bingo: {
    config: bingo,
    metaTitle: 'Bingo Royale: Multiplayer Number Bingo',
    metaDescription:
      'Play Bingo Royale with 2 to 8 friends. Arrange 1 to 25 on your own board, take turns announcing numbers and be the first to complete 5 lines.',
    tagline: 'Your board, your numbers, first to five lines.',
    genres: ['Multiplayer', 'Party game', 'Number game'],
    intro: [
      'Bingo Royale is a multiplayer twist on Bingo for two to eight friends, each on their own phone or computer. One player creates a room and shares a four letter code, and everyone else joins with it. Nothing to install and no account to make.',
      'There is no number machine. Every player fills their own five by five board with the numbers 1 to 25 in any order, then players take turns, clockwise, to announce one number that nobody has used. An announced number is marked on every board at once. The first player to complete five lines wins, where a line is any row, column or one of the two diagonals.',
    ],
    tips: [
      'Spread your numbers out. A board where the middle numbers share many lines can complete several at once.',
      'Watch the other boards. If someone is one number from a fifth line, do not announce it.',
      'The centre square sits on four lines, so the number you put there matters most.',
      'Announce numbers that sit on lines you are close to finishing, but that are scattered on other boards.',
      'Every number is on every board, but in different places. Pick numbers that move you forward and help the others least.',
    ],
    faq: [
      { q: 'How many players can play?', a: 'Two to eight in one room. The host starts the game once everyone has confirmed their board.' },
      { q: 'How do I win?', a: 'Complete five lines on your own board. A line is a row, a column or a diagonal, and it counts once all five of its numbers have been announced. There are twelve possible lines.' },
      { q: 'Is this the same as normal Bingo?', a: 'No. Nothing is drawn at random. Players pick the numbers themselves, one at a time and in clockwise order, from the numbers that are still unused.' },
      { q: 'What if two players reach five lines on the same number?', a: 'The one with more lines wins. If they have the same number of lines, they share the win.' },
      { q: 'What if I take too long?', a: 'The host sets a time for each turn in the lobby, or turns the limit off. When time runs out a random unused number is announced for you.' },
      { q: 'What happens if a player leaves?', a: 'Their turn is skipped and their board stays on screen. If everyone else leaves, the last player wins.' },
      { q: 'Can I change my board after the game starts?', a: 'No. Boards lock when the host starts. Before that you can rearrange, shuffle or edit your board as often as you like.' },
      { q: 'Why did my room close?', a: 'The host closed their page or lost their connection, so the room ended. Start a new room and share the new code.' },
      { q: 'Is there real money or are there prizes?', a: 'No. Bingo Royale is free and just for fun. There is no real money, no betting and no prizes. Winning a round only counts in the game.' },
    ],
  },
  tambola: {
    config: tambola,
    metaTitle: 'Tambola Online: Play Housie with Friends Free',
    metaDescription:
      'Play Tambola (Housie) free online, solo or in a room with friends. Cut each called number in time or you are out. Claim Early Five, a Line or a Full House.',
    tagline: 'Cut the numbers yourself, claim the pattern, outlast the other players.',
    genres: ['Casual', 'Number', 'Multiplayer'],
    intro: [
      'Tambola, also called Housie or Indian Bingo, is a number-calling game. A caller announces numbers from 1 to 90, and you mark them on your ticket. Each ticket has 3 rows and 9 columns, with 5 numbers and 4 blanks in every row, so 15 numbers in all.',
      'You can play it two ways. Play with friends: one player makes a room and shares a four letter code, everyone gets a ticket, and the game calls a number every few seconds. You have to cut each number yourself, before its timer runs out. Miss one and you are out of the round. Or play solo against computer players, where the first levels are slow and the caller speeds up as you go.',
    ],
    tips: [
      'In a room, watch your ticket the moment a number is called. Numbers 1 to 9 are in the first column, 10 to 19 in the second, and so on, so you can find it fast.',
      'With more than one ticket, the same number can be on two of them. Cut it on every ticket that has it, or the timer will take you out.',
      'You only have to cut numbers that are on your ticket. Numbers that are not on it never cost you anything.',
      'Patterns are claimed in order: Early Five, then Line, then Full House. Press Claim as soon as your ticket completes the current pattern, or press C. A false claim locks the button for a few seconds.',
      'If you are out, you can still watch the round. Other players keep playing until the Full House is claimed or only one player is left.',
      'Playing solo, say each number to yourself, then scan its column. Only mark a number once it has been called.',
    ],
    faq: [
      { q: 'What is Tambola?', a: 'Tambola, also known as Housie or Indian Bingo, is a game where players mark numbers from 1 to 90 on a ticket as a caller announces them. The first to complete a pattern wins.' },
      { q: 'How do I play with friends?', a: 'Choose Play with friends, then Create a room and share the four letter code, or join a friend’s room with theirs. The host picks the settings and presses Start. Up to 10 players can join.' },
      { q: 'What happens if I do not cut a number in time?', a: 'You are out of the round. When a number on your ticket is called, you have a few seconds, set by the host, to tap it on every ticket that has it. If the timer runs out first, you can no longer mark or claim, but you can keep watching.' },
      { q: 'Do I have to cut numbers that are not on my ticket?', a: 'No. Only numbers that are on one of your tickets count. If a number is not on your ticket, there is nothing to do.' },
      { q: 'How does the round end?', a: 'The round ends when someone claims the Full House, when only one player is left in it, or when all 90 numbers have been called. The player with the most claimed patterns wins, and the last player standing wins if everyone else is out.' },
      { q: 'What are Early Five, Line and Full House?', a: 'Early Five is any 5 numbers marked on one ticket. A Line is all 5 numbers in one row. A Full House is all 15 numbers on a ticket. They are claimed in that order, and the first valid claim takes each pattern.' },
      { q: 'What if I claim by mistake?', a: 'A claim is checked against the numbers you actually marked. If your ticket does not complete the pattern yet, the claim does not count and the Claim button is locked for a few seconds.' },
      { q: 'Does the solo game save my progress?', a: 'Yes. Your level, stars, best score and fastest times are saved in your browser, so you carry on where you left off next time.' },
      { q: 'Is there real money or are there prizes?', a: 'No. Tambola here is free and just for fun. There is no real money, no betting and no prizes. Claiming a pattern only counts in the game.' },
    ],
  },
  stickman: {
    config: stickman,
    metaTitle: 'Stickman Fight: Free Online 2 Player Fighting Game',
    metaDescription:
      'Play Stickman Fight free online. Beat computer stickmen across 30 levels or battle a friend on one keyboard. Eight weapons, six arenas, specials, no download.',
    tagline: 'Swing, block, smash and knock them off the platform.',
    genres: ['Action', 'Fighting', '2 Player'],
    intro: [
      'Stickman Fight is a 2D platform brawler in your browser. You and an opponent stand on floating platforms with a weapon in hand. Hit them, block their hits, and knock them into the pit or the lava. Health is 100, and the first fighter to run out loses.',
      'Play alone against the computer, starting with a slow Rookie and a plain sword, and work up through 30 levels of faster, tougher opponents with new weapons and bosses on every fifth level. After level 30 the fights keep coming at full strength. Or share a keyboard with a friend: both players move, jump, block and use specials at the same time.',
    ],
    tips: [
      'Block with S when an attack is coming from the front, then hit back while your opponent recovers. Blocking does nothing against hits from behind, and a blocked hit still drains your guard.',
      'Hits knock people back further the lower their health is. Fight near the edge of a platform and a hit can end the round without damage mattering at all.',
      'Learn the special that goes with your weapon. Jump the Ground Smash, walk out of the lightning column before it lands, and use Iron Guard to take no damage for three seconds.',
      'You get a double jump. Use it to get back onto a platform when you are knocked off, but save it, because there is no third jump.',
      'Arenas have hazards: thorns, icicles, grave spikes, fire jets and moving platforms. Ice makes you slide, so stop early near an edge.',
    ],
    faq: [
      { q: 'How do I play 2 player?', a: 'Choose 2 Player on the main menu, pick weapons and colours, and press Start Fight. Player 1 uses A, D, W, S, F and G. Player 2 uses the arrow keys, K and L. Both can press keys at the same time. There is a Rematch button at the end.' },
      { q: 'Can I play on my phone?', a: 'Yes. Single player has on-screen buttons for move, jump, attack, block and special. Two player on one phone is cramped but works, with player 1 on the left and player 2 on the right.' },
      { q: 'What do coins do?', a: 'You earn coins for beating computer opponents. Spend them on weapons, skins, body colours, effects and weapon designs in the Weapon Selection and Skin Selection screens. Replaying a level pays less than the first win.' },
      { q: 'What are the eight weapons?', a: 'Sword, Dual Swords, Axe, Spear, Hammer, Bow and Arrow, Katana and Giant Sword. Each has its own damage, range, speed and special attack. The sword is free, and the rest are unlocked with coins.' },
      { q: 'What happens if I fall off the platforms?', a: 'You lose 25 health, or 35 in the lava arena, then respawn on your starting platform with a couple of seconds of protection. If that takes your last health you are out.' },
      { q: 'Does the game save my progress?', a: 'Yes. Coins, unlocked items, your level, stars and settings are saved in your browser, so you carry on where you left off. You can erase it from Settings.' },
      { q: 'Is there a time limit?', a: 'Each fight lasts two minutes. If nobody has been knocked out, the fighter with the most health left wins.' },
    ],
  },
  multiverse: {
    config: multiverse,
    metaTitle: 'Multiverse Fighter: Free Online Fighting Game',
    metaDescription:
      'Play Multiverse Fighter free online. Pick from twelve fighters, beat the computer, or battle a friend online with a five-letter room code. No download.',
    tagline: 'Twelve fighters, one arena, and a friend on the other end.',
    genres: ['Action', 'Fighting', 'Online'],
    intro: [
      'Multiverse Fighter is a one-on-one brawler in your browser. Pick a fighter, walk into the arena and win two rounds out of three. Every fighter has different power, health and speed, and its own special attack that unlocks when the cyan energy bar fills.',
      'Play the computer to earn coins and climb through belts, or open an online room and send a friend the five-letter code. Online matches use base stats for both players, so the better fighter wins, not the bigger wallet.',
    ],
    tips: [
      'Hold S to guard when an attack is coming from the front. A guarded hit does a fraction of its damage, and your opponent is stuck in recovery while you act.',
      'Heavy punches hit hard but start slowly. Use them after a block or a knockdown, not as an opener.',
      'Hitting and being hit both charge your special bar. A full bar is a threat even when you are losing a round.',
      'Learn your special. Some travel and bounce back, some hit in a column where you stand, and some only work up close.',
      'Spend early coins on Power or Health for the fighter you play most. Upgrades apply against the computer only, not online.',
    ],
    faq: [
      { q: 'How do I play online?', a: 'Choose Play, then Online. Select Create room to get a five-character code and send it to a friend, or choose Join room and type their code. Both players pick a fighter and press Ready, and the match starts.' },
      { q: 'Does online play need a server?', a: 'Players connect directly to each other. A free matchmaking service only introduces the two browsers. The room stays open for as long as the host keeps the page open.' },
      { q: 'Can I play on my phone?', a: 'Yes. There is a circular move pad on the left and four attack buttons on the right, plus a special button. You can hold several buttons at once. Turn the phone sideways for a bigger arena.' },
      { q: 'How do I unlock fighters?', a: 'Captain America and Paul Atreides are free. Win fights and claim the daily reward to earn coins, then buy the others on the Fighters screen. Online, every fighter is open.' },
      { q: 'What happens if my opponent leaves a match?', a: 'You see a message and a ten-second countdown in case they reconnect. If they do not, you win the match and get the usual reward.' },
      { q: 'Is my progress saved?', a: 'Yes. Coins, level, unlocked fighters, upgrades and your daily reward timer are saved in your browser.' },
    ],
  },
  gems: {
    config: gems,
    metaTitle: 'Gem Cascade: Free Online Match 3 Puzzle Game',
    metaDescription:
      'Play Gem Cascade free online. Swap gems to match three, chain cascades, make line blasters and colour bombs, and break ice and stone. No download needed.',
    tagline: 'Swap two gems, line up three, and let the board fall into place.',
    genres: ['Match 3', 'Casual puzzle', 'Level-based puzzle'],
    intro: [
      'Gem Cascade is a match 3 puzzle for your browser. The board is an 8×8 tray of gems in up to six colours. Swap two gems that touch, and if the swap lines up three or more of one colour, they clear. The gems above slide down to fill the gap and new gems drop in from the top. When the new gems happen to line up too, they clear on their own, and a single swap can set off a long chain.',
      'Each level gives you one goal and a fixed number of moves. Some levels ask you to collect a number of gems of one colour. Others freeze gems under ice or fill cells with stone, and you have to break a set number of them. Level 1 asks for 12 red gems in 24 moves with four colours on the board. From there the levels add colours, ice, stone and tighter move budgets a little at a time, and after level 40 every new level is built fresh at the top difficulty.',
    ],
    tips: [
      'Make your swaps near the bottom of the board when you can. Every gem that clears low down makes the whole column above it fall, which gives the board more chances to line up a free cascade.',
      'Look for four and five in a row before you settle for three. A line blaster clears a whole row or column, and a colour bomb clears every gem of one colour, which is often a third of a collect goal in one move.',
      'Point a colour bomb at the colour your goal needs. On an ice or stone level, aim it at the colour that has the most gems next to the obstacles instead.',
      'Frozen gems cannot move, so build the match around them. Bring two gems of the same colour into line with the frozen one and the ice breaks when they clear.',
      'Stone breaks when any match happens in a cell next to it. A blaster that passes through a stone breaks it too, which is the quickest way to clear a row of them.',
      'Keep an eye on the moves counter. It turns red at 3 moves left. If you are close, a hint shows the swap that does the most for your goal right now.',
    ],
    faq: [
      { q: 'How do I swap gems?', a: 'Swipe or drag a gem toward the gem next to it. You can also tap one gem and then tap a neighbour. Only swaps that line up three or more of one colour count. Any other swap slides back and does not use a move.' },
      { q: 'What do line blasters and colour bombs do?', a: 'Four in a straight line makes a line blaster. A line across makes a row blaster and a line down makes a column blaster, and when it is matched or caught in a blast it clears its whole row or column. Five in a straight line makes a colour bomb, which you use by swapping it with any gem. Every gem of that colour clears. Swap two bombs together and the whole board clears. An L or T shape of five gems makes a line blaster along its longer arm.' },
      { q: 'How do ice and stone work?', a: 'A frozen gem cannot be swapped and does not fall, but it can be part of a match. Matching it breaks the ice. Stone fills a cell with no gem. It breaks when a match clears a cell next to it, or when a line blaster passes through it. Falling gems slide past ice and stone to the next open cell below.' },
      { q: 'What happens when I run out of moves?', a: 'You lose one of your three drops and get 5 more moves to finish the goal. Lose all three and the level starts again. The stars you earn on a cleared level are the drops you still have, so finishing within the first budget gives three stars.' },
      { q: 'Can the board run out of possible swaps?', a: 'Every level starts with no matches on the board and at least one swap that works. If a cascade ever leaves the board with no possible swap, the gems reshuffle on their own. The shuffle is free and does not use a move.' },
      { q: 'How do hints and undo work?', a: 'You get 3 hints and 3 undos on every level. A hint lights up the swap that does the most for your goal on the current board. Undo takes back your last swap and gives the move back. A drop you already lost stays lost.' },
      { q: 'Is the same level the same for everyone?', a: 'Yes. Each level is built from a fixed seed, so level 12 has the same layout, goal and starting gems for every player. New gems that drop in are seeded too, so the same swaps on the same level always fall the same way. The daily challenge is level 20, rebuilt each day from that day’s seed.' },
      { q: 'Is my progress saved?', a: 'Yes. Your level, stars, high score and achievements are saved in your browser after every level, so you can close the tab and continue later on the same device.' },
    ],
  },
  pixel: {
    config: pixel,
    metaTitle: 'Pixel Reveal: Free Online Nonogram Picture Puzzle',
    metaDescription:
      'Play Pixel Reveal free online. Solve nonogram picture puzzles from 5x5 to 15x15 using row and column clues, and watch each finished grid turn into pixel art.',
    tagline: 'Read the number clues, fill the right squares, and a hidden picture appears.',
    genres: ['Nonogram', 'Picture logic puzzle', 'Logic puzzle'],
    intro: [
      'Pixel Reveal is a picture logic puzzle for your browser, the kind of puzzle also sold as nonograms, picross or griddlers. Every row and column has a list of numbers beside it. Each number is a run of filled squares in that line, in the order they appear, with at least one empty square between runs. Use the clues to work out which squares to fill. When the last filled square is in place, the grid lines fade and the hidden picture appears in colour.',
      'Level 1 is a 5×5 grid and the grids grow by one row and one column at a time until they reach 15×15. Most levels with a picture size are drawn by hand, such as a teacup, a mushroom, a frog, an owl or a castle. The others are symmetric patterns built from a seed. Every puzzle is checked before you see it: the clues alone, read one line at a time, are enough to finish the grid, so there is exactly one answer and you never have to guess.',
    ],
    tips: [
      'Start with the biggest numbers. A run of 8 in a 10 square row must cover the middle 6 squares wherever it sits, so you can fill those straight away.',
      'Look for lines whose clue adds up to the full width. "3 1 2" in an 8 square row is 3 + 1 + 2 plus two gaps, which is exactly 8, so the whole row is decided.',
      'Mark empty squares with ✕ as soon as you know them. An ✕ next to a short run often tells you which way the run has to grow.',
      'Work back and forth between rows and columns. A square you fill in a row is new information for its column, and that is how big grids open up.',
      'Use the thicker grid lines, which come every 5 squares, to count long runs without losing your place.',
      'A clue that fades is satisfied. Mark the rest of that line as empty and move on.',
    ],
    faq: [
      { q: 'What is a nonogram?', a: 'A nonogram is a grid puzzle where numbers beside each row and column tell you the lengths of the runs of filled squares in that line. Filling the grid correctly draws a picture. The same puzzle is also called picross, griddlers, paint by numbers or hanjie.' },
      { q: 'What does a clue like "3 1" mean?', a: 'That line has a run of 3 filled squares, then at least one empty square, then a run of 1. The runs appear in that order from left to right in a row, or from top to bottom in a column. A clue of 0 means the whole line is empty.' },
      { q: 'What happens if I fill the wrong square?', a: 'You lose one of your 3 lives and the square gets a red ✕, so you know it is empty. Lose all three and you retry the level. Undo takes back the stroke and gives the life back.' },
      { q: 'Do I ever have to guess?', a: 'No. Before a level is shown, the game solves it using only one row or column at a time. A puzzle is used only if that line by line logic fills the whole grid, which also proves there is a single answer.' },
      { q: 'How do I mark a square as empty?', a: 'Tap Mark empty under the grid and tap squares, long-press a square for about half a second, or right-click it with a mouse. With a keyboard, press X. Marks are only notes for you; the game never checks them or takes a life for them.' },
      { q: 'How big do the grids get?', a: 'They start at 5×5 and grow by one row and column every few levels. The first 10×10 grid is level 19 and the first 15×15 grid is level 37. From level 40 every grid is 15×15, and new puzzles keep coming at that size.' },
      { q: 'What do hints do?', a: 'You get 3 hints per level. A hint fills or marks one square that the clues prove, highlights the row or column that proves it, and says which clue to look at. Hints ignore any ✕ you placed by mistake.' },
      { q: 'Is my progress saved?', a: 'Yes. Your level, stars, best score, achievements and daily streak are saved in your browser, so you can close the tab and continue later.' },
    ],
  },
  swarm: {
    config: swarm,
    metaTitle: 'Swarm Survivor: Free Online Arena Survival Game',
    metaDescription:
      'Play Swarm Survivor free online. Steer a hero that fires on its own, collect XP gems, pick upgrades and outlast waves of enemies and bosses. No download.',
    tagline: 'Steer through the swarm. Your hero does the shooting.',
    genres: ['Arena survival', 'Top-down shooter', 'Roguelite'],
    intro: [
      'Swarm Survivor is a top-down survival game for your browser. You control where the hero walks and nothing else: the hero aims at the closest enemy and fires on its own. Enemies pour in from every side, and each one you beat drops an XP gem. Walk over gems to fill your XP bar, and every time it fills, the action stops and you choose one of three upgrades.',
      'A stage is won by staying alive until the timer runs out. Level 1 lasts 60 seconds against slow crawlers, and every level adds five seconds and a little more pressure, up to three minutes from level 25. Every fifth level ends with the Warden, a boss you have to beat. There is also an endless run on the menu with no timer, where the enemies keep getting tougher until you fall.',
    ],
    tips: [
      'Keep moving in wide loops. Most enemies walk straight at you, so a slow circle pulls them into a line behind you where your shots hit them one after another.',
      'Take a Magnet upgrade early if gems keep getting left behind. Every gem you skip is XP you never get back, and late stages need the extra upgrades.',
      'Pierce and Split shot work well together. Extra projectiles fan out, and each one that passes through an enemy can hit the next one in the line.',
      'Orbit blades protect you while you collect gems in a crowd. They cut anything that touches them, every 0.4 seconds per enemy, without slowing your normal shots.',
      'Watch the Warden before you get close. It stops for a moment before it charges, and that pause is your cue to step sideways.',
      'Stay away from walls when the screen gets busy. A corner leaves you only one way out, and the narrow arena makes that happen faster.',
    ],
    faq: [
      { q: 'How do I move and shoot?', a: 'On a computer, use WASD or the arrow keys to move. On a phone, drag the stick in the bottom-left corner. You never aim: the hero fires at the nearest enemy within range by itself, so all of your attention goes on where to stand.' },
      { q: 'How do upgrades work?', a: 'Each time the XP bar fills, the game stops and shows three upgrades. Click or tap one, or press 1, 2 or 3. Every upgrade has a maximum rank, shown as small bars on its card. Your upgrades last until the stage ends, including after you lose a life.' },
      { q: 'What happens when my health runs out?', a: 'You lose one of your three lives and get straight back up with full health and two seconds of protection. A pulse wipes out the enemies close to you and pushes the rest back. If you lose all three lives, the stage starts over.' },
      { q: 'How many stars do I get?', a: 'You earn one star for each life you have left when you clear the stage, so a stage cleared without losing a life gives three stars and banks an extra life for later.' },
      { q: 'What is the endless run?', a: 'It is a mode on the main menu with no timer. Enemies get tougher every 20 seconds until they reach the same top strength as level 25, the first boss arrives at 1:20, and another comes every 100 seconds after that. Your best score is saved as your high score.' },
      { q: 'How is the score worked out?', a: 'Every level-up and every boss you beat scores points. The amount is 10 times your current streak, up to 10 in a row, and the streak resets when you lose a life. Clearing a stage adds a bonus of 100 points per star.' },
      { q: 'Can I pause the game?', a: 'Yes. Press P or Escape, or use the Pause button under the arena. The game also pauses by itself when you switch tabs. The pause screen has buttons to resume, restart, turn the sound on or off, or go back to the menu.' },
      { q: 'Is my progress saved?', a: 'Yes. Your next level, the levels you have cleared, your stars, your high score and your achievements are saved in your browser, so you can close the tab and continue later on the same device.' },
    ],
  },
  reaction: {
    config: reaction,
    metaTitle: 'Reaction Time Test: Race Friends Online',
    metaDescription:
      'Test your reaction time free online. Wait for the red box to turn green, then tap. Play solo or race up to 7 friends. Five attempts show your average and best.',
    tagline: 'Wait for green, tap fast, and see who has the quickest reflexes.',
    genres: ['Reaction game', 'Party game', 'Speed test'],
    intro: [
      'Reaction Time Test measures how fast you can respond to something you see. A box on the screen starts red. After a random wait it turns green, and you tap, click or press Space as quickly as you can. The test runs five attempts, then shows your average and your best time in milliseconds.',
      'You can play solo, which starts at once with nothing to connect, or race friends. For a race, one player creates a room and shares a four letter code, and up to seven friends join from their own phones or computers. Everyone gets the same wait on every attempt, so the only thing that separates you is how quickly you react. Your own device times your tap, so a slow connection never adds to your score. Nothing to install and no account to make.',
    ],
    tips: [
      'Rest a finger over the box before the wait ends, and look at the middle of it. You see a colour change faster in the centre of your vision than at the edge.',
      'Do not guess. The wait changes every attempt, between 1.5 and 5 seconds, so counting does not help. A tap on red is a false start and scores 1,500 ms.',
      'Keep your hand relaxed. A tense hand is slower, and it also makes you more likely to tap early.',
      'Use the same input for all five attempts. A mouse click, a touch and the Space key have slightly different delays, so switching halfway makes your times harder to compare.',
      'If you lose focus after an early tap, take a breath. The next attempt starts after a short pause and one bad attempt is only a fifth of your average.',
      'When you race, keep your eyes on your own box. Other players see only a tick next to your name until the attempt ends, so there is nothing to learn from the board.',
    ],
    faq: [
      { q: 'How does the Reaction Time Test work?', a: 'Each attempt starts with a red box. After a random wait of 1.5 to 5 seconds it turns green, and you tap or click as fast as you can. The game measures the time from the colour change to your tap. After five attempts it shows your average and your best time.' },
      { q: 'How many players can play?', a: 'One to eight. Choose Play solo to play alone in your own browser, with no room and no connection. To race, one player creates a room and the others join with the four letter code. Every player in a room sees the same wait on every attempt.' },
      { q: 'What counts as a false start?', a: 'Tapping while the box is still red, or a reaction under 100 milliseconds, which is too fast to be a response to the colour and is more likely a guess. A false start counts as 1,500 ms in your average.' },
      { q: 'What happens if I do not tap?', a: 'If you do not tap within 1.5 seconds of the box turning green, the attempt is a miss. A miss also counts as 1,500 ms, so an early tap and a missed tap cost the same.' },
      { q: 'Who wins a race?', a: 'The player with the lowest average over the five attempts. If two averages are equal, the lower best time wins. If those match too, the players share the place.' },
      { q: 'Does my internet speed change my result?', a: 'No. Your own device runs the wait and times your tap with its own clock, then reports the result. The host checks that it is possible, for example that you did not tap before the box could have turned green, but lag does not add to your time.' },
      { q: 'Is it a medical or exact test?', a: 'No. It is a game. Your screen, your input device and your browser each add a few milliseconds, so compare your times on the same device. A phone touch screen and a mouse will not give the same number.' },
      { q: 'Is my best time saved?', a: 'Yes. Your best average and best single tap are saved in your browser, and the results screen tells you when you beat them. They stay on your device and are not sent anywhere.' },
      { q: 'Why did my room close?', a: 'The host closed their page or lost their connection, so the room ended. Start a new room and share the new code.' },
    ],
  },
  tiles: {
    config: tiles,
    metaTitle: 'Tile Trio: Free Online Triple Tile Match Game',
    metaDescription:
      'Play Tile Trio free online. Tap uncovered tiles into a seven-slot tray, match three of a kind to clear them and empty the stack. Hints, undo and shuffle.',
    tagline: 'Tap the free tiles, match three of a kind and clear the whole pile.',
    genres: ['Tile matching', 'Match three', 'Relaxing puzzle'],
    intro: [
      'Tile Trio is a relaxing clear-the-pile puzzle. Tiles lie stacked in layers, and you can only tap a tile that has nothing on top of it. Each tile you tap jumps into a tray with seven slots under the board. Whenever the tray holds three tiles with the same picture, those three clear and give their slots back. Clear every tile on the board and you win the level.',
      'The challenge is the tray. Seven slots fill up faster than you expect, so you have to decide which tiles to take now and which to leave until a pair is waiting. Early levels use three pictures and eighteen tiles in two layers. Later levels add more pictures, taller stacks and up to seventy-two tiles. Every board is made from a seed and checked by the game, so it can always be won. It runs in your browser on a phone or a computer, with nothing to install and no account.',
    ],
    tips: [
      'Look at what is covered before you tap. A tile that sits on top of several others is usually worth taking early, because it frees more of the pile.',
      'Pairs are good and loose singles are risky. Try to take a tile only when its picture already has a partner in the tray or a partner you can reach next.',
      'Keep at least two slots empty. With five slots used, one unlucky tap can leave you with no safe move.',
      'Do not start a new picture while another pair is waiting if you can finish the pair first. Finishing a trio gives all three slots back.',
      'Use a hint when the board looks stuck. It shows a tile that leads to a win, not just a legal tap.',
      'Shuffle is for a pile that has gone bad. It only keeps a new deal that can still be won, and you get two per level, so spend them when you are really stuck.',
    ],
    faq: [
      { q: 'How do you play Tile Trio?', a: 'Tap a tile that has no tile on top of it. It moves into the seven-slot tray. When the tray holds three tiles with the same picture, they clear. Clear every tile on the board to finish the level.' },
      { q: 'Which tiles can I tap?', a: 'Only uncovered tiles. A tile is covered when any tile on a higher layer overlaps it, even by half a tile. Covered tiles look darker. When you clear the tiles above them, they light up and become tappable.' },
      { q: 'What happens when the tray fills up?', a: 'If all seven slots hold tiles and none of them form a trio, you lose one life. The tiles in the tray go back onto the board where they were, and the trios you already cleared stay cleared. You have three lives per level.' },
      { q: 'Can every level be solved?', a: 'Yes. Each level is built backwards from a cleared board, so a winning order always exists, and the game checks it with a search before it counts as valid. Whether you find that order is up to you, but the level is never impossible from the start.' },
      { q: 'What do hint, undo and shuffle do?', a: 'A hint highlights the next tile on a winning path and you get three per level. Undo takes your last pick back out of the tray and you get five. Shuffle deals new pictures to the tiles still on the board, keeps the layout, and you get two.' },
      { q: 'How does the difficulty grow?', a: 'Level 1 has 3 pictures, 18 tiles and 2 layers. The number of pictures, the height of the stack, the tile count and how tightly the pictures are mixed all rise together, up to 10 pictures, 72 tiles and 5 layers. From level 50 the difficulty stays at that top setting and new boards keep coming.' },
      { q: 'Is there a daily challenge?', a: 'Yes. The daily challenge is one board that is the same for every player that day, with a streak counter for playing on consecutive days.' },
      { q: 'Can I play with a keyboard?', a: 'Yes. Press Tab to reach the board, use the arrow keys to move between uncovered tiles, and press Enter or Space to pick one. Every picture also has its own shape, so you do not need to tell colours apart.' },
      { q: 'Is my progress saved?', a: 'Yes. Your next level, the levels you have cleared, your stars, your high score and your achievements are saved in your browser on the same device.' },
    ],
  },
  lane: {
    config: lane,
    metaTitle: 'Lane Guard: Free Online Tower Defense Game',
    metaDescription:
      'Play Lane Guard free online. Build arrow, cannon and frost towers, upgrade them between waves and stop every enemy before it reaches your base.',
    tagline: 'Short tower defense levels with real choices: where to build, what to upgrade, when to call the wave.',
    genres: ['Tower defense', 'Strategy game', 'Wave defense'],
    intro: [
      'Lane Guard is a tower defense game for your phone or browser. Enemies enter at the top of a seven by ten map and walk one fixed path down to your base. You spend coins on towers placed on the open tiles beside the path, and you win a level by stopping every enemy in every wave. A level takes about two to five minutes, so it fits a short break.',
      'There are three towers. The arrow tower shoots fast, the cannon fires slow shells that splash a group, and the frost tower slows every enemy in range so your other towers get more shots. Between waves you can upgrade each tower up to tier 3, sell one for most of its cost, or save coins for something bigger. You call each wave yourself, so you can take as long as you need to plan. The game is free, has no account and saves your progress in your browser.',
    ],
    tips: [
      'Build where the path bends. A tower beside a corner or a U-turn can reach several stretches of the path at once, so its shots get more time on the enemies. The hint button points at the best open tile for the next tower.',
      'Mix your towers early. A frost tower beside a cannon is strong: slowed enemies bunch up, and a splash shell hits all of them. Two arrow towers cover the fast runners that cannons miss.',
      'Do not upgrade before you have enough towers to cover the path. A second tower on a good tile usually adds more than a tier 2 upgrade on the first. Once the path is covered, upgrades are the better use of coins.',
      'Upgrades are locked while a wave is walking, but you can build and sell at any time. If a wave is going badly, a quick new tower near the exit can stop the last few leaks.',
      'Save a few coins for the tanks. They first appear in wave 5, soak up many shots and cost the base two lives if they get through. Cannons and tier 3 arrow towers handle them best.',
      'Boss levels come every fifth level. The Warlord has a lot of health and costs four base lives if it leaks, so put your frost towers near the end of the path, where it arrives with everything else already behind it.',
    ],
    faq: [
      { q: 'How do you play Lane Guard?', a: 'Tap an open tile to choose a tower, build it with your coins, then press Start wave. Enemies walk down the path and your towers shoot them automatically. Stop every enemy in every wave to clear the level.' },
      { q: 'What do the three towers do?', a: 'The arrow tower costs 50 coins and shoots fast at the enemy furthest along the path. The cannon costs 90, fires slowly and damages every enemy near its target. The frost tower costs 70 and slows every enemy in its range, which helps all your other towers.' },
      { q: 'How do upgrades work?', a: 'Each tower has three tiers. An upgrade adds damage, a little range and faster shots, and costs more at each step. You can only upgrade between waves. Selling a tower at any time returns 70% of everything you spent on it.' },
      { q: 'What happens when enemies get through?', a: 'Each enemy that reaches the end costs the base lives: one for a grunt or runner, two for a tank and four for the boss. The base starts with 10 lives, or 8 on later levels. If it reaches zero you lose one of your three 💧, the lane is cleared, the base is restored and you replay that wave with your towers and coins kept.' },
      { q: 'How does the difficulty grow?', a: 'Level 1 has 6 waves, a long winding path and 200 starting coins. Later levels have shorter paths, up to 12 waves, more and tougher enemies and fewer starting coins. The curve stops rising at level 40. Past that, every level is a new map and wave mix at the same top difficulty.' },
      { q: 'Can every level be won?', a: 'Yes. Every level is checked before you see it: the path must connect the top and bottom edges, there must be enough open tiles beside it, and a plain computer defender that only builds on the best tiles and upgrades must be able to win it.' },
      { q: 'What does the hint do?', a: 'A hint highlights a good open tile and suggests a tower for it. You have three hints per level attempt, and it never builds anything for you.' },
      { q: 'Is there a daily challenge?', a: 'Yes. The daily challenge is one stage that is the same for every player that day. Finish it on three days in a row for an achievement.' },
      { q: 'Does it work on a phone and with a keyboard?', a: 'Yes. The map fits an upright phone and every action is a button. On a keyboard, arrow keys move the cursor, Enter opens a tile, 1, 2 and 3 build, U upgrades, S sells, N starts the next wave, F toggles double speed and P pauses.' },
      { q: 'Is my progress saved?', a: 'Yes. Your next level, the levels you have cleared, your stars, your high score and your achievements are saved in your browser, so you can close the tab and continue later on the same device.' },
    ],
  },
  ladder: {
    config: ladder,
    metaTitle: 'Word Ladder Climb: Free Online Word Puzzle',
    metaDescription:
      'Play Word Ladder Climb free online. Change one letter at a time to turn the start word into the target, like COLD to WARM. Fewer steps earn more stars.',
    tagline: 'Change one letter at a time and climb from the start word to the target.',
    genres: ['Word puzzle', 'Word ladder', 'Brain teaser'],
    intro: [
      'Word Ladder Climb is a word puzzle about small changes. You get a start word and a target word of the same length, and you move between them by changing exactly one letter at a time. Every word on the way has to be a real word. COLD, CORD, CARD, WARD, WARM is a ladder that turns cold into warm in four steps.',
      'Each level has a shortest route, shown as par. Reach the target within two steps of par for three stars, and a longer wander costs you a life but never stops you from finishing. Ladders start with three easy letters and three steps, and grow to five letter words and routes of up to seven steps. It plays in your browser on a phone, tablet or computer, with a typing keyboard on screen, and there is nothing to install and no account to make.',
    ],
    tips: [
      'Work from both ends. Look at the target word as well as the start, and ask which letters of your word have to change. Each step should fix one of them.',
      'Change vowels as well as consonants. Swapping an A for an O often opens a whole new family of words that a consonant swap cannot reach.',
      'Prefer common words. The game accepts a wide dictionary, but the shortest route usually runs through everyday words, so if you are reaching for something odd, step back.',
      'A step that does not bring you closer is not wasted if it gets you out of a dead end. You have two extra steps over par before the stars drop.',
      'Use a hint when you are stuck, not as a last resort. It names the next word on a shortest route from where you are right now, even if you have wandered off.',
      'Undo is free to use and takes back your last word. Use it to retrace a wrong turn, and it also gives back any life that step cost.',
    ],
    faq: [
      { q: 'How do you play Word Ladder Climb?', a: 'You start on one word and must reach the target word shown at the top. Type the next word and press Enter. It must be a real word that differs from your current word by exactly one letter. Keep climbing until you land on the target.' },
      { q: 'How do I earn three stars?', a: 'Reach the target within two steps of par, the length of the shortest route, which is shown beside your step count. Three or more extra steps cost a life, and six or more cost a second one. You always keep at least one life, so a long route still finishes the level.' },
      { q: 'What happens when I type a word that is not allowed?', a: 'Nothing is lost. The word shakes and a short message says why: it may not be a word, it may change more than one letter, or it may already be on your ladder. Delete it and try another.' },
      { q: 'How long can the words be?', a: 'Words grow from three letters at level 1 to five letters in the later levels, and the shortest route grows from three steps to a cap of seven steps. After the hardest level the game keeps making new ladders at that same top difficulty.' },
      { q: 'What does a hint do?', a: 'A hint shows the next word on a shortest route to the target from the word you are on now, and tells you which letter to change. You have three hints per level, and a hint never adds a step to your count.' },
      { q: 'Can I take back a step?', a: 'Yes. Undo removes your last word, and gives back the life if that step had cost one. You have five undos per level.' },
      { q: 'Is there a daily challenge?', a: 'Yes. The daily challenge is a medium difficulty ladder that is the same for every player on a given day. Finishing it keeps your daily streak going.' },
      { q: 'Is my progress saved?', a: 'Yes. Your next level, the levels you cleared, your stars, your high score and your achievements are saved in your browser, so you can close the tab and continue later on the same device.' },
    ],
  },
  dots: {
    config: dots,
    metaTitle: 'Dot Duel: Free Dots and Boxes Game vs Computer',
    metaDescription:
      'Play dots and boxes free online. Draw lines, close boxes and beat the computer on boards up to 7x7, or pass the device for a 2 player game. No sign up.',
    tagline: 'Draw a line, close a box, and out-think the computer on grids up to 7 by 7.',
    genres: ['Dots and boxes', 'Strategy game', 'Two player game'],
    intro: [
      'Dot Duel is the classic pencil and paper game of dots and boxes. A grid of dots sits on the screen. You and your opponent take turns drawing one line between two neighbouring dots. When a line closes the fourth side of a box, that box is yours, you score it, and you draw again. When every box is taken, or one player holds more than half of them, whoever has more boxes wins.',
      'You play against the computer, level by level. Level 1 is a small 2 by 2 board against an easy opponent. The board grows a little at a time up to 7 by 7, the computer gets sharper, and fewer lines are drawn for you at the start. Prefer a friend? Switch to 2 players under the board and pass the device back and forth. Nothing to install and no account needed.',
    ],
    tips: [
      'Avoid drawing the third side of any box. That hands the box to your opponent, and they get another turn as well. A line that leaves every box with two sides or fewer is a safe line.',
      'Count the safe lines left. When they run out, the player to move must open a chain and give boxes away. Try to be the one who makes the last safe line.',
      'When you have to open something, open the smallest chain. One box costs you one box. A long chain costs you the whole chain.',
      'When you take a long chain, think before you take the last two boxes. Drawing the line at the far end instead leaves both for your opponent, but they must then open the next chain for you.',
      'Take free boxes only after you have checked what you are leaving. Taking a box earns another line, and the position after your last capture is what you hand over.',
      'Use a hint when you are stuck. It points at the line the strongest player would draw and tells you why, and the hint never draws for you.',
    ],
    faq: [
      { q: 'How do you play dots and boxes?', a: 'Players take turns drawing a line between two neighbouring dots. If your line completes the fourth side of a box, you take that box and draw again. When all the boxes are taken, the player with the most boxes wins.' },
      { q: 'How do I win a level?', a: 'Take more boxes than the computer. The level ends as soon as one of you has more than half of the boxes, because the result can no longer change. A win clears the level and earns stars based on the lives you have left.' },
      { q: 'What happens if the computer wins or we draw?', a: 'If the computer wins, you lose a life and replay the same board. If you lose all three lives the level starts over. A draw can only happen on boards with an even number of boxes, and it is replayed without costing a life.' },
      { q: 'Can I play with a friend?', a: 'Yes. Choose 2 players under the board and take turns on the same device. A game between two people does not count towards your levels or stars. Online rooms are not part of this game.' },
      { q: 'How does the computer play?', a: 'The easy computer draws lines mostly at random but avoids handing you a box when it can, and now and then misses a box it could take. The medium computer always takes boxes and opens the smallest chain when it has to open one. The hard computer also counts chains, can keep control by leaving the last two boxes of a chain, and solves small endgames exactly.' },
      { q: 'What do the pre-drawn lines mean?', a: 'Each level starts with a few grey lines already on the board. They are different for each level and no box ever starts with three sides, so nobody gets a free box. Higher levels start with fewer lines, so there is more to fight over.' },
      { q: 'Is there a daily challenge?', a: 'Yes. The daily challenge is one board that is the same for every player that day. Finish it on three days in a row for an achievement.' },
      { q: 'How do I play on a keyboard?', a: 'Click the board or press Tab to focus it. Arrow keys move the cursor between lines, O switches between horizontal and vertical lines, and Space or Enter draws the line under the cursor.' },
      { q: 'Is my progress saved?', a: 'Yes. Your next level, the levels you have cleared, your stars, your high score and your achievements are saved in your browser, so you can close the tab and continue later on the same device.' },
    ],
  },
  snake: {
    config: snake,
    metaTitle: 'Neon Serpent: Free Online Snake Game With Levels',
    metaDescription:
      'Play Neon Serpent free online. Steer a glowing snake through 40 mazes with portals and moving hazards, eat orbs and grow. Swipe or use arrow keys. No download.',
    tagline: 'A classic snake game with real levels, portals and moving hazards.',
    genres: ['Snake game', 'Arcade game', 'Maze game'],
    intro: [
      'Neon Serpent is a snake game built around levels. You steer a glowing serpent around a maze, eat orbs and grow. When the snake reaches the target length at the top of the screen, the stage is cleared and the next one begins. Level 1 is an open field that asks for six cells. By level 40 you are weaving through a seventeen by seventeen maze of walls, portals and patrolling hazards at nearly twice the speed, and the target is thirty cells.',
      'Hitting a wall, the edge of the board, a hazard or your own body costs a life and restarts the stage. The stage waits for your first turn, so you are never caught out by the clock. On a phone you can swipe on the board or use the stick below it, and on a computer you use the arrow keys or WASD. Turns are queued, so two quick presses make two corners. Every maze is drawn from a seed, so level 12 is the same for everyone, and an endless run is there when you just want to see how long you can get.',
    ],
    tips: [
      'Plan one corner ahead. Press your next turn a moment early: it is held in a short queue and happens on the next step, which is how you take tight corners cleanly.',
      'Keep to the edges of open space and leave the middle free for turning. A snake that runs along a wall has room to loop back, while one that cuts through the centre often boxes itself in.',
      'Your tail tip moves out of the way as you move, so following it closely is safe. Turning into the middle of your body is not.',
      'Look at a portal pair before you use it. You leave the partner ring moving the same way, so check there is open space beyond the exit and no wall right after it.',
      'Hazards walk a short lane back and forth and move more slowly than you. Watch one full patrol, then cross its lane when it is at the far end.',
      'Use a hint when the board is crowded. It lights the shortest safe route to the orb, around your body and any hazard, for a few seconds.',
    ],
    faq: [
      { q: 'How do I play Neon Serpent?', a: 'Steer the snake to eat the glowing orbs. Each orb adds one cell, and when you reach the target length for the level the stage is cleared. Swipe on the board or use the on-screen stick on a phone, or press the arrow keys or WASD on a computer. The stage starts with your first turn.' },
      { q: 'What ends a run?', a: 'Hitting a wall, the edge of the board, a moving hazard or your own body. Each crash costs one of your three lives and restarts the stage from the beginning with the same maze and the same orbs. Lose all three and you can retry the level, use a banked extra life, or return to the menu.' },
      { q: 'How do portals work?', a: 'Portals are glowing rings that come in pairs. When the snake enters one it appears at the partner ring and keeps moving in the same direction. They first appear on level 8 and later levels have two pairs.' },
      { q: 'How do the hazards move?', a: 'A hazard walks back and forth along a short straight lane and turns around at each end. It moves once every two or three snake steps, so it is slower than you. Touching one with the snake head ends the run. They first appear on level 6.' },
      { q: 'Can I turn around instantly?', a: 'No. You cannot turn straight back into your own body. You can queue two turns, so pressing two directions in quick succession gives you two corners on consecutive steps.' },
      { q: 'Does the game get harder?', a: 'Yes, gradually. Each level raises the speed, the number of walls, the number of portals and hazards and the target length by a small step, up to level 40. Every level after that is a new maze at the same top settings, so the difficulty never climbs beyond it.' },
      { q: 'What is the endless run?', a: 'A run with no target length. You play on a mid-difficulty maze and the snake speeds up every few orbs, up to the same top speed as level 40. The run ends when you are out of lives, and your best score is saved.' },
      { q: 'Can I pause?', a: 'Yes. Press P or Escape, or use the Pause button. The game also pauses by itself when you switch tabs, so nothing happens while you are away.' },
      { q: 'Is my progress saved?', a: 'Yes. Your next level, your stars, your high score and your achievements are saved in your browser, so you can close the tab and continue later on the same device.' },
    ],
  },
  ludo: {
    config: ludo,
    metaTitle: 'Ludo Online: Free Game vs Computer or Friends',
    metaDescription:
      'Play Ludo free online. Roll a 6, race four tokens home and send rivals back to base. Play the computer, share one screen, or open a room for 2 to 4 players.',
    tagline: 'Roll the die, race four tokens home and send your rivals back to base.',
    genres: ['Ludo', 'Board game', 'Dice game', 'Race game'],
    intro: [
      'Four Corners Ludo is the classic dice and race board game for two to four players. Each player owns four tokens in a coloured base. Roll a 6 to bring a token out, move it around the ring by the number on the die, climb your own home column and land in the middle with the exact roll. The first player to bring all four tokens home wins.',
      'There are three ways to play. Choose the computer and face one to three opponents straight away. Choose pass and play and share one phone, tablet or computer between friends, with the board turning to whoever holds the turn. Or open an online room, share the four letter code, and let friends join from their own devices. Empty seats in a room can be filled with computer players, so a game never waits for a fourth person. Nothing to install and no account to make.',
    ],
    tips: [
      'Bring tokens out early. Every 6 is worth the most when it opens a new token, because a single token alone can only move as far as one die at a time.',
      'Stand on stars. The star squares and every start square are safe, so a token resting there cannot be captured. Hop between stars when opponents are close behind.',
      'Look behind you before you look ahead. An opponent token one to six squares behind yours can hit you with one roll, and the glow on your tokens already tells you which moves are legal, so use the extra thought on which of them is safe.',
      'Capture when it also helps you. Sending a far travelled token home costs your opponent the most, so a capture of a token deep into its lap is usually worth more than a few extra squares of your own.',
      'Save your closest tokens for the exact roll. A token near home needs the precise number, so keep a second token in play that can use the other rolls.',
      'In an online room, keep an eye on the clock. If you take more than 30 seconds the game plays your turn for you, and if you leave, a computer takes your seat.',
    ],
    faq: [
      { q: 'How do you play Ludo?', a: 'Each player has four tokens in a base. Roll a 6 to bring one onto your start square, then move tokens around the ring by the number you roll. Land exactly on an opponent to send that token back to its base. After a full lap a token enters its own coloured column and needs the exact roll to reach the middle. The first player with all four tokens home wins.' },
      { q: 'How many players can play?', a: 'Two to four seats. Each seat is a person or a computer. Against the computer you play with one to three opponents, pass and play takes two to four people on one device, and an online room holds up to four seats in total, counting any computer players.' },
      { q: 'Can I play Ludo alone?', a: 'Yes. Choose Play the computer, pick one to three opponents and start at once. The computer prefers captures, then getting tokens home or out of its base, then safe squares, then plain progress.' },
      { q: 'When do I get another turn?', a: 'After a 6, after you capture an opponent’s token, and after one of your tokens reaches the middle. A 6 is also the only roll that brings a token out of the base. After you move you roll again, and if nothing can move with your roll, the turn passes on its own.' },
      { q: 'What happens if I roll three 6s in a row?', a: 'The third 6 cancels the streak. Every move made by the first two 6s is undone, including any captures, the board goes back to how it was before your first 6, and your turn passes. A roll between the sixes, even a bonus turn, starts the count again.' },
      { q: 'Which squares are safe?', a: 'The star squares and each colour’s start square. A token standing on one cannot be captured, and a token landing there does not capture anyone. A token inside its own home column can never be captured either.' },
      { q: 'Do I need an exact roll to finish?', a: 'Yes. A token in your home column can only move if the roll does not take it past the middle. A token that cannot use the roll stays where it is, and you can move another token instead.' },
      { q: 'How do online rooms with computer players work?', a: 'One player creates a room and shares the four letter code. The host chooses how many computer players to add, and friends take seats before the computers do. If a friend leaves during the game, a computer takes over their seat so the game keeps going.' },
      { q: 'What happens if a player stops responding online?', a: 'Each turn has a 30 second timer. When it runs out the game rolls or moves for that player, and after two idle turns in a row it plays their turns after only five seconds until they act again.' },
      { q: 'Is the dice roll fair?', a: 'Yes. The dice are rolled by the game, not by the players, and each face has the same chance. In an online room the host’s game rolls them, and every player sees the same result.' },
    ],
  },
  rooftop: {
    config: rooftop,
    metaTitle: 'Rooftop Dash: Free Online Endless Runner Game',
    metaDescription:
      'Play Rooftop Dash free online. Jump gaps between city rooftops, double jump long ones, slide under drones, reach the finish line or set an endless run record.',
    tagline: 'Jump the gaps, slide under the drones and keep running across the city.',
    genres: ['Endless runner', 'Platformer', 'Arcade'],
    intro: [
      'Rooftop Dash is a side-scrolling runner you play in your browser. Your runner sprints across the roofs of a city on their own, and you control two things: when to jump and when to slide. Tap to jump the gap to the next building, tap again in the air for a double jump, and swipe down to slide under a drone. Coins sit along the roofs and in arcs over the gaps, and the run ends at a checkered finish line.',
      'Each level is built from short hand-made stretches of rooftop, stitched together from a seed, so level 12 is the same course for every player. Level 1 is slow and short, with small gaps and single crates. Later levels run faster, open wider gaps and bring in drones and tall stacks of crates. You can also leave the levels behind and play an endless run that keeps speeding up until you run out of lives, or try the daily run, which is the same endless course for everyone that day.',
    ],
    tips: [
      'Jump late. Take off close to the edge of the roof and you have the whole jump to cross the gap. Jumping early is the most common way to fall short.',
      'Save the second jump. Tap it at the top of the first jump, when the runner stops rising, and it carries you furthest. Tapping it straight away wastes most of its height.',
      'Look at the yellow and black stripes. Anything with a striped top is a crate to jump. Anything with a red light hovers at head height and is a drone to slide under.',
      'If you are falling toward a drone, swipe down in the air. The runner drops fast and slides as soon as their feet touch the roof.',
      'Watch the green flags. Each one is a checkpoint, and a crash sends you back to the last flag you passed, so the stretch after a flag is safe to learn.',
      'In an endless run, a crash also breaks your scoring streak. A steady run that never crashes scores more than a fast one that keeps restarting.',
    ],
    faq: [
      { q: 'How do I play Rooftop Dash on my phone?', a: 'Tap anywhere on the game to jump and tap again in the air to double jump. Swipe down to slide, or press the round slide button in the bottom right corner. The game works with the phone upright or sideways. Sideways shows more of the road ahead.' },
      { q: 'What are the keyboard controls?', a: 'Space, the Up arrow or W jumps, and pressing it again in the air double jumps. The Down arrow or S slides. P or Escape pauses the game. You can also click the mouse to jump.' },
      { q: 'How many lives do I get?', a: 'Three for each level or run. Falling between two buildings or running into a crate or drone costs one, and you start again from the last green checkpoint flag with a moment of protection. Lose all three and you can retry the level.' },
      { q: 'How do stars and score work?', a: 'You earn one star for every life you still have at the finish line, so a run with no crashes gets three stars. Passing a checkpoint scores points, and so does every tenth coin. The points grow while you keep a streak going without crashing.' },
      { q: 'What is the endless run?', a: 'Choose Endless run on the main menu. There is no finish line. The city keeps going, the speed rises as you cover distance, and every 100 metres adds to your score. Your best score is saved as your high score. Each endless run starts on a new course.' },
      { q: 'What is the daily run?', a: 'The daily challenge is an endless run on a course chosen for that day. Everyone who plays it that day gets the same rooftops in the same order, so you can compare scores with friends. Finish it on consecutive days to build a streak.' },
      { q: 'Is every gap possible to cross?', a: 'Yes. The game checks every course with the same jump physics the runner uses. Every gap has to fit well inside the longest possible jump at that speed, every crate inside the longest time you can stay above it, and there has to be room to land after each one.' },
      { q: 'Is my progress saved?', a: 'Yes. Your level, stars, high score, achievements and settings are saved in your browser, so you can close the tab and carry on later from the level you reached.' },
    ],
  },
}

// Longer sections for the games that have one (see gameGuides.js).
for (const [id, guide] of Object.entries(gameGuides)) gameContent[id].guide = guide

// Shared selling points shown on every landing page.
export const commonFeatures = [
  { icon: '🆓', title: 'Free, no sign-up', body: 'Play instantly in your browser. No download, no account needed.' },
  { icon: '📱', title: 'Phone & desktop', body: 'Touch, mouse and keyboard controls. You can add it to your home screen from your browser menu. Multiplayer games need an internet connection.' },
  { icon: '📅', title: 'Daily challenge', body: 'Three games, one level each, picked fresh every day for everyone. Keep your streak alive.' },
  { icon: '💾', title: 'Progress saved', body: 'Levels, stars and achievements are saved automatically on your device.' },
]
