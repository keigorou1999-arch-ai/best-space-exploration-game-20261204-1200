// The survey log: every find, trace, trade and warning, stamped with the contract day.

const LOG_LIMIT = 60;

/** Add an entry; tone is find, trace, trade or warn, and colours its marker. */
export function addLog(game, title, detail, tone = 'find') {
  game.log.unshift({ day: game.day, title, detail, tone });
  if (game.log.length > LOG_LIMIT) game.log.length = LOG_LIMIT;
}

export const formatDay = (day) => `D${day.toFixed(1).padStart(4, '0')}`;
