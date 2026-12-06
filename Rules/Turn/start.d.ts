import { DisasterDependencies } from '../../lib/dependencies';
import Start from '@civ-clone/core-turn-based-game/Rules/Start';
import Turn from '@civ-clone/core-turn-based-game/Turn';
/**
 * v474.05's count of turns played (`turn_tick`) as a turn's `Start` rules run: they run as turn V begins, which plays
 *  count V − 1, so the count just completed is V − 2, as civ1-barbarians counts it.
 */
export declare const turnCount: (turn: Turn) => number;
/** Disasters start once more than this many turns have been played (civd `TURN.C` ~140, `if (turn_tick > 50)`). */
export declare const QUIET_TURNS = 50;
/** v474.05 keeps 128 city slots, and draws one of them (`rand_scaled(128)`). */
export declare const CITY_SLOTS = 128;
/** A struck city has at least this many citizens (`townbuf[i].size >= 5`). */
export declare const MINIMUM_SIZE = 5;
/**
 * Once every player has moved, after the barbarians' uprisings, v474.05 draws a city to strike (civd `TURN.C` ~140):
 *
 *     for (i = 0; i < 2; i++) {
 *         i = rand_scaled(128);
 *         if (!(townbuf[i].status != -1 && city_count[townbuf[i].owner] > 1 && townbuf[i].size >= 5))
 *             continue;
 *         city_disaster(i);
 *     }
 *
 * The draw overwrites the loop's own counter, so a second city is drawn only when the first draw is slot 0. The city
 *  in the slot drawn is struck if it has 5 citizens or more and its player has another city; then a roll of 0 to 9
 *  (`CITY.C` ~246) picks the disaster (`CityDisaster`). The cities fill the slots in the order they were founded, as
 *  civ1-barbarians' uprisings take them. civ-clone/web-renderer#150.
 */
export declare const strike: (dependencies?: DisasterDependencies) => void;
export declare const getRules: (dependencies?: DisasterDependencies) => Start[];
export default getRules;
