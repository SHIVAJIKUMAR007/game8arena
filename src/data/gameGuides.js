// Longer landing-page sections, shown under "Tips & strategy" on /games/:id.
// Every number here comes from the game's own code (src/games/<name>/logic.js and config.js), so when a difficulty
// curve changes, update the matching section. Shape: [{ heading, body: [paragraph, ...] }].
// Keep headings in sentence case and paragraphs plain: say what the game does, not how good it is.

export const gameGuides = {
  memory: [
    {
      heading: 'How Memory Sequence levels grow',
      body: [
        'Level 1 gives you four pads and a target of five steps. The target goes up by one with every level until it reaches 24 at level 20. The pad count grows in stages: four pads up to level 3, six pads from level 4 to level 8, and nine pads from level 9 on.',
        'Each level is a short run of rounds. The first round is the target length minus five, so level 10 opens with a 9-step sequence and finishes on 14, and every round adds one step. The game never lights the same pad three times in a row, which means a long streak of one pad will not appear.',
      ],
    },
    {
      heading: 'Speed and the pad shuffle',
      body: [
        'Playback starts at about half a second per step and gets 20 milliseconds shorter with each level, until it levels off at 190 milliseconds. Fast playback leaves no time to rehearse, so say each pad number to yourself as it lights.',
        'From level 12 the pads swap places after every round. A position you memorized one round ago is no longer reliable. Each pad keeps its own note when it moves, so the sound is the better anchor once the shuffle starts.',
      ],
    },
    {
      heading: 'Lives, hints and the daily challenge',
      body: [
        'You have 3 lives, 3 hints and 2 undos on every level. A wrong pad costs a life and replays the sequence. A hint flashes the next pad, and undo takes back your last mistake and gives the life back. Hints are most useful in the last rounds, where the sequence is longest.',
        'The daily challenge uses level 10: nine pads and a 14-step target. Everyone gets the same board on the same day.',
      ],
    },
  ],

  connect: [
    {
      heading: 'Grid sizes in Color Connect',
      body: [
        'Color Connect starts on a 5×5 grid. Boards grow to 6×6 at level 4, 7×7 at level 9, 8×8 at level 15 and 9×9 from level 23. A bigger grid lengthens every path, and because all squares must be covered, the pipes have to wind around each other to fit.',
        'The daily challenge is level 16, an 8×8 board.',
      ],
    },
    {
      heading: 'What counts as a move',
      body: [
        'Picking up a different colour counts as one move. Drawing a pipe in a single stroke is one move, so perfect play is one move per colour. Each time you go past that budget by a few moves, you lose a life.',
        'That makes the order of your strokes matter. Finish a colour before you switch, and avoid hopping between pairs to test ideas. You have 3 hints and 10 undos on each level. Undo takes back your last stroke, but the move stays on your count, so think before you draw.',
      ],
    },
    {
      heading: 'Filling every square',
      body: [
        'Joining the pairs is only half of the goal. Every square must also be covered, so a finished board is a set of paths that together tile the grid. Count the empty squares as you go. A pocket that no pipe can reach tells you that an earlier pipe took a route that was too short.',
        'Corners and single-square gaps are the best places to start. If only one colour can still reach a square, that colour has to run through it, and that often fixes a whole stretch of the path.',
      ],
    },
  ],

  pipe: [
    {
      heading: 'How Pipe Connect scales',
      body: [
        'The first two levels use a 4×4 grid. From there the grid grows to 5×5 at level 3, 6×6 at level 10, 7×7 at level 15 and 8×8 from level 21. The number of drains grows too: one drain up to level 5, two from level 6, three from level 15 and four from level 29.',
        'Bolted pieces appear from level 4. Their number is about 0.6 times the grid width, so a 5×5 board has three and an 8×8 board has five. They cannot be turned, which makes them fixed clues for the route.',
      ],
    },
    {
      heading: 'Working with the timer',
      body: [
        'The clock starts on your first turn, not when the level loads. Use that: study the board, find the tap and the drains, and trace a route in your head before you touch a pipe.',
        'If the timer runs out you lose a life and the clock refills halfway, so a slow start is recoverable. Undo takes back a turn but does not give time back. Right-click turns a pipe anticlockwise, which saves two clicks on a piece that needs a quarter turn the wrong way.',
      ],
    },
    {
      heading: 'Reading the flow',
      body: [
        'Pipes the water reaches turn blue, which shows you how far the route has come. Two pipes only connect when both of them open toward each other, so check both ends before you assume a link.',
        'Not every pipe has to carry water. Pieces away from the route are free to point anywhere. A hint turns one pipe on the route the right way and bolts it in place. You get 3 hints and 10 undos per level.',
      ],
    },
  ],

  sudoku: [
    {
      heading: 'How the puzzles get harder',
      body: [
        'Level 1 starts with 36 digits already on the grid. As levels rise, the game removes digits until the hardest puzzles show 24. Fewer given digits mean fewer easy cells, so you reach the point where scanning alone stops working sooner.',
        'Each puzzle is checked to make sure exactly one grid fits, so every cell has a single right answer and a wrong digit is always a mistake, never a matter of taste.',
      ],
    },
    {
      heading: 'Techniques worth learning',
      body: [
        'Start with the digit that appears most often on the board. For one such digit, look at the boxes where it is missing and cross out every row and column that already holds it. Often one cell is left.',
        'Then look for single candidates. A cell whose row, column and box already contain eight different digits can only take the ninth. After those two habits, scan for a digit that fits in only one cell of a row, column or box. The number pad dims a digit once all nine copies are placed, so you can skip it.',
      ],
    },
    {
      heading: 'Lives, hints and the daily puzzle',
      body: [
        'You have 3 lives, 3 hints and 3 undos on each puzzle. A wrong digit is rejected and costs a life. A hint fills in the easiest cell, so it is a good way to see which technique you missed. Stars depend on how many lives you lost.',
        'The daily challenge is a level 8 puzzle, the same for everyone that day. The Grandmaster badge is awarded for clearing level 20.',
      ],
    },
  ],

  god: [
    {
      heading: 'Board sizes and realms',
      body: [
        'The board size also sets the number of gods and realms. Levels 1 and 2 use a 5×5 board, levels 3 to 5 use 6×6, levels 6 to 9 use 7×7, levels 10 to 14 use 8×8, and from level 15 the board is 9×9. The daily challenge is an 8×8 board.',
        'Each board has a villager who needs one particular god, and which god you are asked to find changes from board to board.',
      ],
    },
    {
      heading: 'Discarding and searching',
      body: [
        'Tap a cell once to discard it, which marks it with ✕. Double-tap to search it. A wrong search costs a life, but discards are free, so mark every cell you can rule out before you search. You have 3 lives, 3 hints and 10 undos.',
        'When a god is placed, discard its row, its column, its realm and the eight cells around it. That clears a lot of the board at once.',
      ],
    },
    {
      heading: 'Deductions that solve hard boards',
      body: [
        'Look at the smallest realm first, because it has the fewest places for its god. If every remaining cell of a realm lies in the same row, no other realm can put a god in that row, so you can discard the rest of it.',
        'The same idea works for two realms. If two realms are confined to the same two rows, those rows are used up and every other cell in them can go. The no-touching rule adds another: any 2×2 block can hold at most one god. When you are stuck, a hint shows the next deduction and explains it, so you learn the pattern instead of just the answer.',
      ],
    },
  ],

  box: [
    {
      heading: 'How Box Escape levels scale',
      body: [
        'Level 1 has a single crate. Levels 2 and 3 have two crates, levels 4 to 7 have three, and from level 8 every level has four. Rooms get larger and gain more interior walls over the first dozen levels.',
        'The daily challenge uses level 9, with four crates in a larger room.',
      ],
    },
    {
      heading: 'Par and pushes',
      body: [
        'Par is the fewest pushes a level can be solved in, so every push counts toward it. A hint shows the next push on a shortest solution, which makes it a fair way to find out how close your own plan was.',
        'To give par a scale, here are the values the level generator produces for campaign levels: level 1 is a 6×6 room with one crate and a par of 3 pushes, level 3 is 7×7 with two crates and a par of 9, level 5 is 8×7 with three crates and a par of 14, and level 8 is 9×8 with four crates and a par of 21. These come from running the generator, not from a play session.',
        'You have 3 hints and 15 undos on each level. Undo is generous because a good plan often means trying a push and taking it back when the crate ends up in the wrong place.',
      ],
    },
    {
      heading: 'Spotting dead ends early',
      body: [
        'A crate in a corner is stuck for good unless that corner is a target. A crate against a wall can only slide along it, so before you push it there, check that a target lies on that wall. Two crates side by side against a wall block each other, because neither can be pushed past the other.',
        'The game blocks an obvious trap and costs a life. Subtler dead ends are not caught, so if the level can no longer be solved, undo or restart. Controls are the arrow keys or WASD, a swipe, the on-screen pad, or a tap on a floor tile to walk there.',
      ],
    },
  ],

  merge: [
    {
      heading: 'Goal tiles in the first five levels',
      body: [
        'The first five levels each have a target tile. They are 27 on level 1, then 81, 243, 729 and finally 2187 on level 5. Every target is a power of three and is three times the one before it, because three tiles of the lower value merge into one.',
        'Because merges need three matching tiles, you plan for the third tile before you slide. A pair that lines up is not a merge yet.',
      ],
    },
    {
      heading: 'When the board fills up',
      body: [
        'If the board is full and no move is left, you lose a life and the three smallest tiles are cleared so you can continue. You have 3 lives per level. Undo takes back your last move and returns the life if that move cost one.',
        'You also have 3 hints and 5 undos on each level. A hint shows a good direction to slide. It does not guarantee a merge, so it is most useful when you are choosing between two similar moves.',
      ],
    },
    {
      heading: 'Endless mode and the daily challenge',
      body: [
        'From level 6 there is no target tile and you play for the highest score you can reach. The daily challenge uses the same endless rules, and a daily run counts once it ends.',
        'In an endless run, keep your largest tiles together in one corner. A slide away from that corner scatters them, so save it for when you are about to run out of space.',
      ],
    },
  ],

  traffic: [
    {
      heading: 'How par and lives work',
      body: [
        'Sliding one car any distance counts as one move. Par is the fewest moves the level can be solved in, and the layouts come from a search, so par is a true minimum and not an estimate.',
        'You are allowed some extra moves before a life is lost. The allowance is half of par, rounded up, with a minimum of three. On a level with a par of 10, you can use 5 extra moves, and you lose a life each time your move count goes past 15, then 20, and so on. The line above the lot shows when the next one will go.',
      ],
    },
    {
      heading: 'Levels from easy to hard',
      body: [
        'The levels are drawn from a library of layouts that were found by a search program and sorted from easy to hard. Early levels are quick. Later ones fill the lot with long trucks that can only slide in one lane, and you have to clear a chain of blockers in the right order.',
        'The pars show the climb. Level 1 has a par of 3 moves, level 5 has 4, level 10 has 6, level 15 has 8 and level 20 has 10. By level 30 the lot holds 13 cars and par is 15. These figures come from the level library and the game solver, not from a play session.',
        'There are at least 50 levels, since one achievement is for clearing level 50.',
      ],
    },
    {
      heading: 'Working backward from the exit',
      body: [
        'Start at the exit. Find the cars in the red car’s row, then ask what blocks each of those. The last car in that chain is the one to move first. Trucks matter most, because they are the longest vehicles and have the fewest places to park.',
        'Sometimes the best move sends a car away from the exit to open a lane. You have 3 hints and 10 undos on each level. Undo puts the car back but the move stays on your count, so use a hint instead of testing ideas.',
      ],
    },
  ],

  ludo: [
    {
      heading: 'The rules in two minutes',
      body: [
        'The board is a ring of 52 squares with four coloured bases in the corners. Every player has four tokens that start in their base. A token leaves the base only on a 6, and it lands on your colour’s start square. After that it moves clockwise by the number on the die. A 6 also gives you another turn, so a good run of sixes can change a game quickly. So does a capture, and so does bringing a token home: send an opponent’s token back or land in the middle and you roll again. There is a catch. Three 6s in a row cancel everything those rolls did and end your turn, so a long streak is a gamble.',
        'After a full lap, your token turns off the ring into your own coloured column of five squares and then into the middle. It needs the exact number to land in the middle, so a token close to home often waits for the right roll while your other tokens use the numbers it cannot. The first player to bring all four tokens home wins the game.',
      ],
    },
    {
      heading: 'Captures and safe squares',
      body: [
        'If your token lands exactly on a square holding an opponent’s token, that token goes back to its base and its owner needs another 6 to start again. This is the heart of the game, and it is why timing matters as much as speed.',
        'Some squares are safe. Every colour’s start square and the star square eight steps after it cannot be used to capture, and a token resting there cannot be hit. Your home column is safe too, because only you can enter it. When opponents sit one to six squares behind your token, stepping onto a star or into your column is usually the best move on the board.',
      ],
    },
    {
      heading: 'Three ways to play',
      body: [
        'Against the computer you take one seat and one to three computer players take the others. The computer follows a simple order of preference. It captures when it can, then brings a token home or out of its base, then moves to a safe square or away from danger, and otherwise advances. It never cheats and never sees the dice before it rolls, so it can be beaten with careful play.',
        'Pass and play is for friends in the same room. The screen always shows the board from the point of view of the player whose turn it is, and the status line names who should roll. Online rooms work like the other multiplayer games here. One player creates a room, shares the four letter code, and friends join from their own devices. The host can add computer players to fill empty seats, and a computer also takes over any seat whose player leaves, so nobody has to abandon a game halfway.',
      ],
    },
    {
      heading: 'Playing well',
      body: [
        'Open with options. Bringing a second token out on a 6 gives you a choice on every later roll, and choices are what let you hit an opponent or escape one. Avoid leaving a lone token within six squares in front of an opponent unless it is on a star.',
        'Count the squares before you move. A capture is only possible when the roll matches the distance exactly, so check each opponent token near yours and ask what number would hit you. When you are ahead, play safe: hop from star to star and keep tokens off ordinary squares near rivals. When you are behind, hunt the leader’s token that has travelled the farthest, because sending it home costs them the most.',
      ],
    },
  ],

  reaction: [
    {
      heading: 'What the test measures',
      body: [
        'Your reaction time here is the gap between the box turning green and your tap landing. It includes seeing the change, deciding to act, and moving a finger. The decision and the movement are yours. The rest comes from your screen, your browser and your input device, which together add a few tens of milliseconds.',
        'The game gives each tap a label so a number means something: under 180 ms is exceptional, under 220 is very fast, under 270 is fast, under 330 is average, and anything slower is a sign to keep practising. These bands are for fun and are not a medical measure.',
      ],
    },
    {
      heading: 'How scoring works',
      body: [
        'Each match has five attempts. Your average counts every attempt, so a false start or a miss is not thrown away. Both add 1,500 ms to the sum. One early tap among five otherwise 250 ms taps raises your average from 250 to 500, so patience is worth more than a lucky tap.',
        'A reaction under 100 ms is treated as a false start, because nobody can see a colour change and move a finger that fast. In a race, the lowest average wins. If two averages match, the lower best tap decides, and if those match as well the players share the place.',
      ],
    },
    {
      heading: 'Fair on every connection',
      body: [
        'Each device runs the random wait itself and starts its own clock the moment the box paints green, so lag between players never decides a race. The host checks every result for sense. A tap that reached the host before the wait could have ended is a false start, even if the device said otherwise.',
        'Everyone gets the same wait on each attempt. While an attempt is live you only see a tick next to the other players, not their times, so you are not distracted by a number before your own tap. The board fills in once everyone has answered or the attempt times out.',
      ],
    },
    {
      heading: 'Getting faster',
      body: [
        'Warm up with a few solo attempts, then race. Play on the same device each time, because a touch screen, a trackpad and a mouse each have a different delay. Keep your eyes on the middle of the box and your finger already resting on it. Do not count the seconds: the wait is random from 1.5 to 5 seconds on purpose.',
        'Tired or distracted players are slower, and a short break often helps more than another ten attempts. Your best average and best single tap are saved in your browser, so you can see whether a different time of day, a different device or a rest changes your results.',
      ],
    },
  ],

  tiles: [
    {
      heading: 'How the stack and the tray work',
      body: [
        'A Tile Trio board is a small pile of tiles on up to five layers. Layers are offset by half a tile, so one upper tile can sit across two or four tiles below it. A tile is covered if any tile on a higher layer overlaps it, and only uncovered tiles can be tapped. Covered tiles are shown darker so you can tell at a glance what is available.',
        'The tray under the board has seven slots. Each tile you tap lands next to tiles of the same picture, so pairs sit together. The moment three matching tiles are in the tray they clear and the slots open up again. If the tray reaches seven tiles with nothing to clear, you lose a life, which is why the tray is the real puzzle.',
      ],
    },
    {
      heading: 'Why every level can be won',
      body: [
        'Boards are not dealt at random and hoped for the best. The game picks the layout from a seed, then works backwards: it removes tiles one at a time in a valid order and deals the pictures along that order in groups of three. Playing that order empties the board without ever overfilling the tray, so a winning path exists by construction.',
        'The game then checks the board a second time with a search that tries pick orders the way a careful player would, respecting which tiles are covered and the seven slot limit. A level only counts as valid if that search finds a win. The same seed always gives the same board, so the daily challenge is identical for everyone.',
      ],
    },
    {
      heading: 'How the levels get harder',
      body: [
        'Four things rise together and slowly. The number of different pictures goes from 3 to 10, the stack goes from 2 to 5 layers, the tile count goes from 18 to 72, and the pictures get mixed more tightly, so more different tiles are uncovered at the same time. Level 1 is a gentle warm up and no step between two levels changes much.',
        'Everything stops rising at level 50. After that you still get new boards with a new layout and a new deal, but they never get harder than the top setting. That keeps late levels demanding without turning into a wall.',
      ],
    },
    {
      heading: 'Playing well',
      body: [
        'Count the tray before every tap. With four or five slots used, only take a tile that completes or extends a pair. Prefer tiles that uncover the most others, because a bigger choice of free tiles gives you more ways to match. When two tiles of the same picture are both free, take them together before opening a new picture.',
        'A hint shows a tile that leads to a win from the current position. Undo is free of consequences, so use it to try a line and back out. Shuffle deals new pictures to the tiles that are left, and only keeps a deal that the search can still win, which makes it a fair rescue for a bad pile. Each level gives three hints, five undos and two shuffles, so use them with care.',
      ],
    },
  ],

  tictactoe: [
    {
      heading: 'Why most games end in a draw',
      body: [
        'The board has eight winning lines: three rows, three columns and two diagonals. The centre square sits on four of them, each corner sits on three, and each edge square sits on two. That is why the centre and the corners matter more than the edges.',
        'If both players make no mistakes, the game is a draw. A win comes from a slip, so your goal is to create positions where your opponent has a chance to slip.',
      ],
    },
    {
      heading: 'Openings and forks',
      body: [
        'When you play X, a corner is the strongest opening. If O answers on an edge, you can build a fork: a move that creates two threats at once, so O can only block one. If you open in the centre, O has to answer in a corner, because an edge reply loses against good play.',
        'When you play O against a corner opening, take the centre. It is the only reply that avoids a forced loss. Any other reply lets X build a fork.',
      ],
    },
    {
      heading: 'Playing a longer match',
      body: [
        'The host picks a single game or a best-of-three or best-of-five match. The marks swap every game, so both players start about equally often. A draw gives nobody a point, so a match that starts with draws is decided by the first win.',
        'Treat your starts and your replies differently. When you start, play for the fork. When you reply, aim to hold the draw and wait for a mistake. If a player leaves, the one who stays wins the match, and if the host closes the page the room ends, so keep your tab open while you play.',
      ],
    },
  ],

  code: [
    {
      heading: 'How the codes grow',
      body: [
        'Levels 1 and 2 use a 3-peg code with 4 colours and 7 attempts. Levels 3 to 5 use 4 pegs and 5 colours, and levels 6 to 9 use 6 colours, both with 8 attempts. From level 10 the same colour can appear more than once, and from level 16 the code has 5 pegs and 7 colours with 9 attempts. From level 23 there are 8 colours.',
        'Repeats change the size of the search a lot. With 6 colours and 4 pegs there are 360 codes when colours cannot repeat and 1,296 when they can.',
      ],
    },
    {
      heading: 'Reading the clues',
      body: [
        'A filled dot means one peg has the right colour in the right spot. A ring means one peg has the right colour in the wrong spot. The clue never tells you which pegs, so you have to work that out from several guesses together.',
        'Each peg of the code can be matched only once. If you guess a colour twice and the code holds it once, only one of your pegs scores. On levels where colours can repeat, that rule helps you count how many copies of a colour are in the code.',
      ],
    },
    {
      heading: 'Using the possible-codes counter',
      body: [
        'The counter shows how many codes still fit every clue so far. A good guess cuts it sharply. A guess that an earlier clue already ruled out is marked red, and a run of guesses that fit every clue builds your combo.',
        'On a level without repeats, open with a guess that uses different colours, so you learn which colours are in the code. If you run out of attempts, you lose a life and get three more. A hint reveals one spot of the code, and undo refunds the attempt for a guess that could not have been the code, though its clue still counts.',
      ],
    },
  ],

  arrow: [
    {
      heading: 'How many arrows each level has',
      body: [
        'From level 1 to level 28 the arrow count rises by two a level, from 6 arrows on level 1 to 60 on level 28. After that the count is picked from a seeded range of 30 to 100, the same for every player, so a later level can have fewer arrows than the 60-arrow wall.',
        'The average length of an arrow also grows with the level, from about 3 cells at the start to about 6 by level 30. The daily board has between 25 and 70 arrows, chosen from the date, and it never has rainbow arrows.',
      ],
    },
    {
      heading: 'How rainbow arrows work',
      body: [
        'Rainbow arrows appear from level 21. Each campaign level has one, and from level 40 each has two. A rainbow arrow follows the normal blocking rules, so it can still crash. When it leaves safely, it sends other arrows out with it: 3 on levels 21 to 30, 4 on levels 31 to 40, 5 on levels 41 to 50 and 6 from level 51.',
        'The arrows it takes along are chosen at random from plain arrows that were already free to go, so a rainbow arrow cannot free a blocked arrow by itself. It clears free arrows and opens lanes for the rest. Use it when a board has many free arrows and you want to thin it out in one tap.',
      ],
    },
    {
      heading: 'Lives, stars and the controls',
      body: [
        'You have 3 lives, 3 hints and 3 undos on every level. Clearing a level without losing a life earns 3 stars and banks an extra life. A hint highlights an arrow that is safe to launch right now.',
        'A free arrow is never a mistake, because launching it only removes an obstacle. All the risk is in arrows that are blocked, so spend your thinking time there. Hold an arrow to see its flight line, or turn on Show paths. Pinch or use the + and − controls to zoom a large board, and use Tab and Enter to play from the keyboard.',
      ],
    },
  ],

  word: [
    {
      heading: 'How Word Guess picks harder words',
      body: [
        'Every answer is given a difficulty score from four things: how familiar the word is, how rare its letters are, whether a letter repeats, and how many other answers differ from it in only one spot. The last one is what makes words like light, night and fight slow to solve even when you know four letters.',
        'Answers are ranked by that score and cut into six tiers that start at levels 1, 6, 13, 21, 31 and 43. The last tier repeats forever. Inside a tier the order is a seeded shuffle, so everyone meets the same word on the same level, and no answer comes back until the tier has been used up.',
      ],
    },
    {
      heading: 'Stars, hints and hard mode',
      body: [
        'You get six guesses per word. Solving in 3 guesses or fewer earns 3 stars. You also have 2 hints per word, and a hint shows one letter in its place but limits that word to 2 stars. There is no undo, because a scored guess cannot be taken back.',
        'Hard mode makes every green and yellow letter you have found part of your later guesses. It forces you to commit, which costs some flexibility on words with look-alikes. One achievement is for winning a word in hard mode without a hint.',
      ],
    },
    {
      heading: 'The daily word and your statistics',
      body: [
        'The daily word is separate from your level and is the same for everyone. It is drawn from tiers 2 to 4, the middle of the range, so it suits a new player and an experienced one. The game saves your level, statistics, streak and any word you have started, all in your browser.',
        'When a word has several neighbors, spend a guess on letters that separate them instead of repeating the ones you know. If the pattern is _IGHT, a guess with several different first letters tells you more than another guess with IGHT in it.',
      ],
    },
  ],

  bingo: [
    {
      heading: 'Boards and lines',
      body: [
        'Every player places the numbers 1 to 25 on a 5×5 board in any order. A board has 12 lines: five rows, five columns and two diagonals. The first player to complete five lines wins, and a line counts once all five of its numbers have been announced.',
        'Squares are not equal. The centre sits on four lines. The other eight squares on the diagonals sit on three lines each, and the remaining sixteen squares sit on two. A number on a busy square helps you complete lines faster whenever anyone announces it.',
      ],
    },
    {
      heading: 'Choosing what to announce',
      body: [
        'Players announce one unused number in clockwise order, and the number is marked on every board at once. That means every number you call helps your opponents too. The skill is picking numbers that move your lines forward while sitting on quiet squares on the other boards.',
        'At most 25 numbers can be announced, so a round has a hard limit. Check each opponent before you call. If someone has four lines and needs one more number, do not give them that number. If two players reach five lines on the same number, the player with more lines wins, and equal lines share the win.',
      ],
    },
    {
      heading: 'Turns, time limits and rooms',
      body: [
        'The host sets how long each turn lasts, or turns the limit off. If your time runs out, the game announces a random unused number for you, which may help someone else more than it helps you. A player who leaves has their turn skipped, and their board stays on screen.',
        'A room holds two to eight players. Boards lock when the host starts, so finish arranging them first. The host runs the room, so if the host closes the page or loses the connection, the room ends and someone has to create a new one.',
      ],
    },
  ],

  multiverse: [
    {
      heading: 'Fighter stats and upgrades',
      body: [
        'Each of the twelve fighters has three ratings from 1 to 10: power, health and speed. Health sets hit points, from 820 for a rating of 5 to 1,120 for a rating of 10. Power scales the damage you deal, from 1.2 times for a rating of 5 to 1.7 times for a rating of 10. Speed sets how fast you walk and how high you jump.',
        'Against the computer you can upgrade Power and Health up to level 8. The first upgrade costs 50 coins, and every level after that costs about 55 percent more. Two fighters are free from the start. The rest cost between 100 and 500 coins, and you begin with 65.',
      ],
    },
    {
      heading: 'Rounds, coins and belts',
      body: [
        'A match is won by taking two rounds. A round lasts 60 seconds and ends at a knockout or when the clock runs out. A win pays 30 coins and 30 XP, a loss pays 10 of each, and 100 XP is one level. A free daily reward of 50 coins comes back every 24 hours.',
        'Your belt changes every two levels, from white through yellow, orange, green, blue and brown to black at level 13. The computer also improves with your level. Its reaction time shrinks from about 0.43 seconds at level 1 to 0.1 seconds from level 10, so a pattern that worked early will stop working.',
      ],
    },
    {
      heading: 'Playing online',
      body: [
        'In an online room the host runs the match and the guest sends only the buttons they hold. After the first introduction, both browsers talk to each other directly. The guest may see their own attacks land a moment after pressing the button, because hits are decided on the host and sent back.',
        'Both fighters use base stats online and every fighter is open, so upgrades do not matter there. Pause is turned off in online matches. If a player drops, the other player waits up to 10 seconds, and then the match goes to the one who stayed.',
      ],
    },
  ],

  gems: [
    {
      heading: 'How Gem Cascade levels get harder',
      body: [
        'Levels 1 to 17 use four colours: red, blue, green and yellow. Purple joins at level 18 and orange at level 29. Each extra colour makes matches rarer, because any gem you need has more colours to compete with. The game gives you more moves on the level where a colour arrives, so the jump stays small.',
        'Obstacles start at level 9 with a couple of frozen gems. Stone appears from level 16. The share of the board taken by ice and stone grows slowly up to a limit of 35 percent, which is 22 of the 64 cells, and no level has more than 12 stones. Layouts are mirrored left to right.',
      ],
    },
    {
      heading: 'The three kinds of goal',
      body: [
        'Collect goals ask for one colour. They start at 12 gems and rise to 20 by level 40. Ice goals appear from level 17 and ask you to break a number of frozen gems, between 4 and 14. Stone goals start at level 20 and ask for between 3 and 12 stones. The first three levels are always collect goals.',
        'The move budget is worked out from the goal and the colours. Level 1 gives 24 moves for 12 red gems. At the top difficulty, a collect level gives around 40 moves for 20 gems with six colours, and ice and stone levels give around 30. Levels past 40 stay at that difficulty while the layout, goal and colours change with every level.',
      ],
    },
    {
      heading: 'Getting the most from specials',
      body: [
        'A special is made where you moved the gem, if the moved gem is part of the match, and in the middle of the line otherwise. That means you can choose where a blaster lands by choosing which gem you drag. A row blaster made low on the board, next to a row of ice or stone, is worth more than one made at the top.',
        'Specials chain. A blaster that sweeps through another blaster sets it off, and a colour bomb caught in a blast clears whichever colour has the most gems on the board. Cascades that follow a big blast can make new specials of their own, so it often pays to save a blaster until the board above it is full of the colour you need.',
      ],
    },
    {
      heading: 'Daily challenge and achievements',
      body: [
        'The daily challenge uses level 20, which has five colours and a mix of ice and stone. Everyone gets the same board on the same day, and finishing it on consecutive days builds your streak.',
        'There are 8 achievements. They include clearing a level without losing a drop, clearing 10 levels that way, making 15 matching swaps in a row, reaching level 18 and level 29 where new colours arrive, and clearing level 40.',
      ],
    },
  ],

  pixel: [
    {
      heading: 'How clues work, with a worked example',
      body: [
        'Take a 5 square row with the clue "3". The run of 3 can start in the first, second or third square. In all three places it covers the middle square, so that square must be filled. This is the overlap method, and it is the first thing to try on any line: slide the run as far left as it goes, then as far right, and fill the squares the two positions share.',
        'Now say the first square of that row is already filled because of its column. The run of 3 has to include that square, so it must sit in squares 1 to 3, and squares 4 and 5 are empty. This is edge logic. A filled square near a wall pins a run in place, and an ✕ near a wall pushes it away. Most levels are solved by repeating these two ideas across rows and columns until the picture appears.',
      ],
    },
    {
      heading: 'Grid sizes by level',
      body: [
        'Levels 1 to 4 are 5×5, levels 5 to 8 are 6×6, levels 9 to 12 are 7×7 and levels 13 to 15 are 8×8. The 9×9 grids run from level 16 to 18, 10×10 from 19 to 22, 11×11 from 23 to 25 and 12×12 from 26 to 28. Levels 29 to 32 are 13×13, levels 33 to 36 are 14×14, and level 37 brings the first 15×15 grid.',
        'The grid never grows by more than one row and one column between two levels. The game also counts how many sweeps of the rows and columns its own solver needs, and that adds a little to the difficulty score, but size does most of the work. After level 40 every level is 15×15 and the puzzles keep changing.',
      ],
    },
    {
      heading: 'Pictures and patterns',
      body: [
        'There are 29 hand-drawn pictures at 5×5, 7×7, 8×8, 10×10, 12×12 and 15×15. On a level of one of those sizes, up to level 40, there is an 80 percent chance you get a picture. Other levels, and other sizes, use a pattern made from the level seed. Patterns are mirrored left to right and smoothed so they look like shapes, and they are coloured from the centre out when you finish.',
        'While you solve, every filled square is drawn in the same plain colour, so the colours never give the answer away. The real palette appears only when the last square is filled, along with the name of the picture.',
      ],
    },
    {
      heading: 'Controls, lives and the daily challenge',
      body: [
        'Tap or click a square to fill it. Drag along a row or a column to fill several squares in one stroke; the stroke stays on the line you started along and stops at the first mistake. Starting a drag on an ✕ clears marks instead. On a phone, a long-press of 400 milliseconds marks a square as empty, and the Fill and Mark empty buttons under the grid switch what a plain tap does.',
        'Each level gives you 3 lives, 3 hints and 5 undos. Finish without a mistake to earn all three stars and bank an extra life. The daily challenge is level 20, a 10×10 grid that is the same for every player on the same day.',
      ],
    },
  ],

  swarm: [
    {
      heading: 'The enemies you will meet',
      body: [
        'Crawlers are round bugs with legs, slow and weak, and they make up most of the swarm on every level. Darts arrive from level 2: orange arrowheads that move about twice as fast and weave from side to side, but go down to a single early shot. Brutes appear from level 4. They are big purple blocks with 16 base health, they hit for 16 damage, and they drop a gem worth 4 XP.',
        'Spitters show up at level 7. These teal diamonds stop about 250 units away from you, circle, and fire a slow purple orb every 2.4 seconds that does 10 damage. Splitters join at level 10. They are pink stars that break into two small darts when they die, so finish them before they reach you. From level 12 some stages contain elites, which have a gold ring, more than twice the health, and drop triple XP.',
      ],
    },
    {
      heading: 'Every upgrade and its limit',
      body: [
        'Split shot adds one projectile per volley, up to four ranks. Quick trigger makes you fire 20% faster, up to five ranks. Heavy rounds raises damage for both shots and blades by 25%, up to five ranks. Piercing tips lets each shot pass through one more enemy, up to three ranks. Orbit blade adds a blade that circles you, up to four.',
        'Magnet pulls gems from 40% further away, up to three ranks. Swift boots make you 12% faster, up to three ranks. Vigor adds 25 maximum health and heals 25, up to four ranks. Regeneration heals one health every second per rank, up to three. If you max out everything, the only offer left is Patch up, which heals 40. The hero starts every stage with 100 health and 1.6 shots per second.',
      ],
    },
    {
      heading: 'How the stages get harder',
      body: [
        'Three things rise together from level to level: enemy health, enemy speed and how many enemies spawn. At level 1 enemies have about 1.1 times their base health and move at 83% speed, and roughly one new enemy appears per second. By level 25 they have about 2.2 times the health, move about 16% faster than base, and close to three arrive every second, plus the scripted waves that come in rings, clusters and streams. Within a stage, the first burst arrives after 3 seconds, and the steady flow starts at about two thirds strength and reaches full strength 70% of the way through.',
        'The rise is gentle from one level to the next, and it stops at level 25. After that, the numbers stay the same and every stage brings a different mix of enemy types plus one arena modifier: fog that limits how far you can see, a smaller arena, an elite pack, or a fast swarm that is 8% quicker but has 15% less health. To keep later stages fair, you start with free upgrade picks: one for every three levels, up to six.',
      ],
    },
    {
      heading: 'Playing on a phone',
      body: [
        'Swarm Survivor plays best with the phone turned sideways, so the arena is wide and the stick has room. Hold the phone upright and the game asks you to turn it, with a button for full screen; you can also choose to keep playing upright. The stick sits in the bottom-left corner; push it further from the centre to move faster.',
        'Upgrade cards are large enough to tap with a thumb, and on a short landscape screen they sit side by side in one row. The arena shows a red edge when you take damage instead of shaking the screen, and the game uses fewer particles if your device asks for reduced motion.',
      ],
    },
  ],

  lane: [
    {
      heading: 'How a Lane Guard level is built',
      body: [
        'Every level is a grid seven tiles wide and ten tall. The path starts on a tile in the top row and ends on a tile in the bottom row, and it is made by a seeded walk that is not allowed to touch itself. That rule leaves a free lane of open tiles between each stretch of the path, so there is always room to build. The same level number gives the same map for every player, and the daily challenge is one fixed map for the whole day.',
        'Level 1 has a path of about 31 tiles and six waves. By level 40 the path is down to about 20 tiles and there are twelve waves. A shorter path gives your towers less time on each enemy, which is why path length is part of the difficulty. After level 40 the numbers stop rising and each new level is a new path and wave mix at that same top setting.',
      ],
    },
    {
      heading: 'The enemies',
      body: [
        'Grunts are the basic enemy and appear from wave 1. Runners are fast and fragile and join from wave 3. Tanks are slow, have far more health and cost the base two lives if they leak, and they join from wave 5. Every fifth level ends with a Warlord, a boss with a great deal of health that costs the base four lives.',
        'Enemy health grows through the waves of a level and from level to level, and the number of enemies grows with it. The note above the Start wave button tells you what is coming next, so you can choose between a cannon for a crowd and arrow towers for runners before you commit your coins.',
      ],
    },
    {
      heading: 'Coins, upgrades and selling',
      body: [
        'You start with 200 coins on level 1, falling to 160 at level 40. Kills pay between 5 and 70 coins depending on the enemy, and clearing a wave pays a bonus of 15 plus 3 for each wave cleared so far. An arrow tower costs 50, a frost tower 70 and a cannon 90. Upgrading costs 80% of the tower price for tier 2 and 120% for tier 3, so a fully upgraded tower costs just over three times its base price.',
        'Selling returns 70% of everything you spent on a tower, upgrades included. That makes moving a tower cheaper than it looks: a tower you placed badly early can be sold and rebuilt on a better tile for a small loss. Upgrades are only allowed between waves. Building and selling are allowed at any time, which is how you answer a surprise during a wave.',
      ],
    },
    {
      heading: 'Lives, the base and fairness',
      body: [
        'The base has its own lives, 10 on early levels and 8 later. Those are separate from the three 💧 that every level in the game gives you. When the base runs out, you lose one 💧, the lane is cleared and the base is restored. You replay that wave with every tower and coin you had. If you lose all three 💧 the level starts again.',
        'The game does not use random numbers while you play, so the same towers in the same places always give the same result. Before a level is offered, the game checks the path, the number of build tiles and that a simple automatic defender can win it. A level that fails the check is never shown. That does not make the levels easy: the automatic defender is deliberately plain, and a thoughtful mix of towers does better.',
      ],
    },
  ],

  ladder: [
    {
      heading: 'What makes a good ladder',
      body: [
        'A word ladder is a chain of real words where each word differs from the one before by a single letter. The puzzle is finding a chain from the start word to the target. Most pairs of words can be linked in more than one way, and the game always knows the shortest chain. That length is the par you see beside your step count.',
        'The game picks pairs that really can be linked and measures the shortest route by search, so a level never asks for something impossible. It also checks that every word on its own route is a real word from its list. If you find a different route of the same length, that is just as good, and if you find a longer one it still counts, only with fewer stars.',
      ],
    },
    {
      heading: 'How the levels get harder',
      body: [
        'Three things grow together. Word length goes from three letters to four and then five. The shortest route grows from three steps up to a cap of seven. And the start and target words move from everyday words, which a young child knows, to familiar words and then to less common ones. Level 1 is three steps between everyday three letter words.',
        'The game gives every level a target difficulty on a smooth curve and builds the ladder whose own score lands closest to it, so two levels in a row never feel very different in effort. The curve reaches its top at level 45. After that each new level is a fresh ladder at that same top difficulty, so the game never runs out and never gets harder than its cap.',
      ],
    },
    {
      heading: 'Stars, lives and undo',
      body: [
        'Stars come from how many steps you take. Finish within two steps of par and you keep all three stars. Three or more extra steps cost a life, and six or more cost a second life, which leaves you one star. The game never takes your last life this way, so you can always finish a ladder, however far you wander.',
        'Typing mistakes cost nothing. A word that does not exist, or that changes two letters, just shakes and waits for you to fix it. Undo removes your last word and gives back the life that step cost, if it cost one. Steps that move you closer to the target also build a combo and add to your score, while a step that moves away resets it.',
      ],
    },
    {
      heading: 'Getting better at ladders',
      body: [
        'The best habit is to look at both ends of the ladder. Compare the start and the target letter by letter, and count how many places differ. That number is the least number of steps you can possibly need, and the real route is often a step or two longer, because a word in the middle has to exist.',
        'When you are stuck, change a vowel. Vowel swaps lead into very different families of words, and they are the usual way out of a dead end. When you cannot see the next move, use a hint. It names the next word on a shortest route from where you are, even after a wrong turn, so you can learn the pattern and need fewer hints next time. Your progress is saved in your browser.',
      ],
    },
  ],

  dots: [
    {
      heading: 'Why a simple game runs deep',
      body: [
        'The rules of dots and boxes fit in a sentence, but good play is about timing. Early on, almost every line is harmless. Each player draws safe lines that do not give anything away, and the board slowly fills with boxes that have two sides drawn. At some point there are no safe lines left, and whoever must move next has to give boxes to the other player.',
        'That moment is what the whole game is about. Because closing a box lets the same player move again, a single careless line can hand over a long run of boxes. The player who is forced to open a chain first usually loses it, so the opening is a quiet fight over who will run out of safe lines first.',
      ],
    },
    {
      heading: 'Chains, loops and control',
      body: [
        'Near the end, the open boxes join up into chains, where each box links to the next, and loops, which close back on themselves. Opening a chain lets your opponent take every box in it. Opening a short chain gives away a little. Opening a long one gives away a lot, so a forced player always opens the shortest one first.',
        'The player who takes a chain has a choice at its end. They can take every box and then be forced to open the next chain themselves. Or they can leave the last two boxes with one line at the far end, which gives away two boxes but makes the opponent open the next chain. Keeping control this way costs two boxes a time, and it pays off when the chains that remain are long. Loops cost four boxes to keep, so they favour the player who is not in control.',
        'The hard computer in Dot Duel plays exactly this way. It counts the chains and loops, decides whether control is worth the boxes, and in small endgames it searches every possible continuation to find the best line.',
      ],
    },
    {
      heading: 'How the levels grow',
      body: [
        'Three things change as you climb. The board grows from 2 by 2 boxes at level 1 up to 7 by 7 at level 30. The computer moves from easy to medium to hard, and it never switches tier on the same level that the board grows, so each step is small. And the number of lines already drawn at the start falls, from about a third of the board to a few lines on the biggest grids.',
        'Past level 30 the difficulty stays at its top setting. Every level is a 7 by 7 board against the hard computer, but the starting lines come from a fresh seed each time, so you keep meeting new positions. A level always gives the same board for the same seed, which is why the daily challenge is identical for every player on a given day. Starting lines are also checked so the player who moves first is never lost from the start.',
      ],
    },
    {
      heading: 'Getting better',
      body: [
        'Start by never drawing the third side of a box unless you have to. Then learn to count: before each line, ask how many safe lines remain and who will run out first. If the answer is not in your favour, try a line that changes the count, such as one that makes two boxes share a side, which removes several safe lines at once.',
        'In the endgame, open the smallest chain, and when you capture a long chain, ask whether leaving the last two boxes keeps you ahead. Use hints to see the strongest line, then undo and try your own to compare. A game against a friend on one device is a good way to practise, because you can talk through each choice as you make it.',
      ],
    },
  ],

  snake: [
    {
      heading: 'How a stage works',
      body: [
        'Every stage is a maze on a square grid. The snake starts three cells long, facing right, with a clear run ahead of it. An orb appears somewhere on the board. Eat it and the snake grows by one cell and the next orb appears. When the snake reaches the target length shown on the length bar, the stage ends in a win and you earn up to three stars, one for each life you still have.',
        'The stage does not start until you make your first move, so you can read the maze, spot the portals and hazards and decide on a route first. If you crash, the same maze comes back with the same orbs in the same order. That makes a hard stage learnable: you can remember where the early orbs are and plan the first few turns before the clock starts.',
      ],
    },
    {
      heading: 'Walls, portals and hazards',
      body: [
        'Blue walls and the edge of the board end a run on contact. The mazes are built so that every open cell can be reached from every other, and no corridor ends in a dead end, so there is always a way out. You will sometimes have to take the long way round, which is part of the puzzle.',
        'Portals appear from level 8 and work in pairs. You enter one ring and leave by its partner, still moving the same way. They are a shortcut across the board and a way to dodge your own tail. Hazards appear from level 6. Each one patrols a straight lane of three to five cells and turns around at the ends. They move more slowly than you, and only the snake head is hurt by them, so you can cross a lane when the hazard is far away.',
      ],
    },
    {
      heading: 'How the difficulty grows',
      body: [
        'Level 1 is an open eleven by eleven field at the slowest speed, with no walls, portals or hazards. From there four things rise together in small steps: the speed, the number of walls, the number of portals and hazards, and the target length. By level 40 the board is seventeen by seventeen, the snake moves almost twice as fast and the target is thirty cells.',
        'Nothing climbs past that point. Level 41 and every level after it is a fresh maze drawn from a seed at the same top settings, so you keep getting new puzzles without the game becoming unfair. The daily challenge uses the same rules on a level-12 maze that is the same for every player that day.',
      ],
    },
    {
      heading: 'Controls and getting better',
      body: [
        'On a phone, swipe anywhere on the board to turn, or use the stick below it. On a computer, use the arrow keys or WASD. You can queue two turns, so press the second direction a moment before you need it. You cannot reverse into your own body, which keeps a stray tap from ending a run.',
        'To improve, stay near the walls and keep open space in the middle so you always have somewhere to turn. Follow your tail rather than cutting across your body. Use a hint when you are boxed in: it shows the shortest safe route to the orb, around your body and any hazard. Hints are limited to three per stage, so save them for the crowded late game. The endless run is a good place to practise, because the speed climbs slowly and you can see how your reactions hold up.',
      ],
    },
  ],

  rooftop: [
    {
      heading: 'How the levels get harder',
      body: [
        'Three things change from level to level: running speed, gap width and the kind of rooftop stretches the course is built from. All three rise slowly together. Level 1 runs at about 7.2 metres a second over six short stretches and takes around 25 seconds. Every second level adds one more stretch, up to 20, and from level 30 the runner holds a top speed of 12 metres a second, about two thirds faster than the start.',
        'The stretches come in five tiers. The first eight levels use only the easiest tier: short gaps, single crates and coin rows. Drones and medium gaps appear from level 9. Long gaps that need the double jump and tall crate stacks come in around levels 14 and 15. The busiest stretches, with gaps back to back and crates and drones close together, start at level 20 and get harder again from level 26. After level 30 the difficulty stays at its top setting, and each new level is still a different course.',
      ],
    },
    {
      heading: 'Gaps, crates and drones',
      body: [
        'A short gap needs one jump. A medium gap needs a full single jump from near the edge. A long gap needs the double jump, and later levels stretch long gaps close to the furthest the double jump can reach. A roof that sits higher than the one you are on shortens the jump, so take off a little earlier there. Dropping to a lower roof gives you extra time in the air.',
        'Crates are about knee high and need one jump. Stacks of two crates are taller than a single jump can clear, so they need the second jump as well. Drones hover above the roof with a gap underneath and a red light that blinks. Standing up you will hit one, but sliding takes you under it. A slide lasts about two thirds of a second, which covers a drone at any speed in the game. Jumping also cancels a slide.',
      ],
    },
    {
      heading: 'Checkpoints, lives and the finish line',
      body: [
        'Every level starts at a checkpoint, and another flag stands at the start of every third stretch. It turns green as you run past. Each flag is placed with a few metres of empty roof after it, so after a crash you get a moment to find your feet. The runner flashes while protected and cannot be hurt by crates or drones during that time.',
        'At the end of each level a short hop leads onto a long empty roof with a checkered banner. Cross it and the level is cleared. Clearing a level without losing a life banks an extra life that you can use later when you run out.',
      ],
    },
    {
      heading: 'Endless runs and the daily run',
      body: [
        'Endless mode builds the city a little at a time just ahead of the runner. It starts at the easiest speed and steps up every two stretches. It reaches about 8.5 metres a second after 500 metres, about 10 after 1,000 metres, and top speed after roughly 1,900 metres. From there it keeps mixing in new stretches at full speed for as long as you last.',
        'Each 100 metres counts as a scoring step. The first step is worth 10 points and each one after it in a row is worth 10 more, up to 100 points per step, so a long run without a crash scores far more than several short ones. The daily run uses the same rules on a course seeded with that day, so every player gets the same rooftops.',
      ],
    },
  ],
}
