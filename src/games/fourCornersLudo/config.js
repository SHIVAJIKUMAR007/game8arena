// Content for the landing page and the how-to-play tips. Ludo has no levels, lives, hints or undo.
export const config = {
  hints: 0,
  undos: 0,
  achievements: [],

  tutorial: [
    { icon: '🎮', title: 'Pick how to play', body: 'Play the computer (one to three opponents), pass one device between friends, or open an online room. In a room, empty seats can be filled with computer players.' },
    { icon: '🎲', title: 'Roll a 6 to start', body: 'Every player has four tokens waiting in their base. A 6 brings one out onto your start square. Any other number moves a token already on the board.' },
    { icon: '🔁', title: 'Bonus turns', body: 'You roll again after a 6, after sending an opponent’s token home, and after getting one of your own tokens into the middle. If no token can move with your roll, the turn passes on its own.' },
    { icon: '⚠️', title: 'Three 6s cancel out', body: 'Roll three 6s in a row and the third one backfires: every move those 6s made, captures included, is undone, and your turn passes. Take the sixes, but do not count on a third.' },
    { icon: '💥', title: 'Send rivals home', body: 'Land exactly on an opponent’s token to send it back to its base. Tokens on a star square, and on any start square (marked with a white star), are safe and cannot be captured.' },
    { icon: '🏠', title: 'Home needs the exact roll', body: 'After a full lap your token turns into your coloured home column. It needs the exact number to land in the middle. The first player with all four tokens home wins.' },
    { icon: '👆', title: 'Tap the glowing token', body: 'After you roll, the tokens that can move glow. Tap one, or press its number 1 to 4. Press R or tap the die to roll.' },
  ],
}
