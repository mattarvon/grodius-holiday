// HOLIDAY GRODIUS: every player-facing string the mode adds, in one place (ui-code.md: one place per screen, so a later
// pass can extract them). Tone (Matt, 2026-12-22): "Nothing cheesy. Do it right." Played straight, the way the game's
// own copy is: dry, terse, the horror in what is not said. No puns, no "ho ho ho" punchlines. A leaf: no imports.
export const XW = {
  logo: 'GRODIUS',
  logoPre: 'HOLIDAY',
  tag: 'DERELICT MERIDIAN // NEPTUNE ORBIT // 25 DECEMBER',
  santa: {
    name: 'SAINT NICK, EXHUMED',
    runup: 'red mass on the scope. it is not under power.',
    split: 'HE IS COMING APART',
    splitSub: 'the sack is empty',
    readout: 'OFF THE LIST',
  },
  rudolph: {
    name: 'THE LEAD REINDEER',
    runup: 'one light ahead. it has been waiting.',
    split: 'THE HIDE IS SLIPPING',
    splitSub: 'it still knows the way',
    readout: 'LIGHTS OUT',
  },
  krampus: {
    taken: 'TAKEN',
    takenSub: 'he keeps the ones who were bad',
    coal: 'COAL ON THE HULL',
    coalSub: 'shoot it off',
    coalGone: 'HULL CLEAR',
  },
} as const;
