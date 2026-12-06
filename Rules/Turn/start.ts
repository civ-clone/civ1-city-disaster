import { DisasterDependencies, withDefaults } from '../../lib/dependencies';
import City from '@civ-clone/core-city/City';
import CityDisaster from '../CityDisaster';
import Criterion from '@civ-clone/core-rule/Criterion';
import { DISASTER_RULE } from '../../RuleIds';
import Effect from '@civ-clone/core-rule/Effect';
import Start from '@civ-clone/core-turn-based-game/Rules/Start';
import Turn from '@civ-clone/core-turn-based-game/Turn';

/**
 * v474.05's count of turns played (`turn_tick`) as a turn's `Start` rules run: they run as turn V begins, which plays
 *  count V − 1, so the count just completed is V − 2, as civ1-barbarians counts it.
 */
export const turnCount = (turn: Turn): number => turn.value() - 2;

/** Disasters start once more than this many turns have been played (civd `TURN.C` ~140, `if (turn_tick > 50)`). */
export const QUIET_TURNS = 50;

/** v474.05 keeps 128 city slots, and draws one of them (`rand_scaled(128)`). */
export const CITY_SLOTS = 128;

/** A struck city has at least this many citizens (`townbuf[i].size >= 5`). */
export const MINIMUM_SIZE = 5;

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
export const strike = (dependencies: DisasterDependencies = {}): void => {
  const {
      cityGrowthRegistry,
      cityRegistry,
      randomNumberGenerator,
      ruleRegistry,
    } = withDefaults(dependencies),
    cities = cityRegistry.entries().filter((city: City) => !city.destroyed());

  for (let slot = 0; slot < 2; slot++) {
    slot = Math.floor(randomNumberGenerator() * CITY_SLOTS);

    const city: City | undefined = cities[slot];

    if (
      city === undefined ||
      city.destroyed() ||
      cityRegistry.getByPlayer(city.player()).length <= 1 ||
      cityGrowthRegistry.getByCity(city).size() < MINIMUM_SIZE
    ) {
      continue;
    }

    ruleRegistry.process(
      CityDisaster,
      city,
      Math.floor(randomNumberGenerator() * 10)
    );
  }
};

export const getRules = (dependencies: DisasterDependencies = {}): Start[] => [
  new Start(
    DISASTER_RULE,
    new Criterion((turn: Turn): boolean => turnCount(turn) > QUIET_TURNS),
    new Effect((): void => strike(dependencies))
  ),
];

export default getRules;
