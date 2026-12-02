// Content for the landing page and the how-to-play tips. The reaction test has no levels, hints or undo.
export const config = {
  hints: 0,
  undos: 0,
  achievements: [],

  tutorial: [
        { icon: '👤', title: 'Play solo or race friends', body: 'Choose Play solo to start at once, with nothing to connect. Or choose Race friends: one player creates a room and shares the 4-letter code, and up to 7 friends join with it.' },
    { icon: '🟥', title: 'Wait on red', body: 'Each attempt starts with a red box. The wait is random, between 1.5 and 5 seconds, and the same for every player.' },
    { icon: '🟩', title: 'Tap on green', body: 'Tap, click or press Space the moment the box turns green. Your device times the reaction, so a slow connection does not slow you down.' },
    { icon: '🏁', title: 'Five attempts', body: 'After five attempts you see your average and your best time. The lowest average wins. A false start or a miss counts as 1,500 ms.' },
  ],
}
