"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.strike = exports.MINIMUM_SIZE = exports.CITY_SLOTS = exports.QUIET_TURNS = exports.turnCount = void 0;
const dependencies_1 = require("../../lib/dependencies");
const CityDisaster_1 = require("../CityDisaster");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const RuleIds_1 = require("../../RuleIds");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Start_1 = require("@civ-clone/core-turn-based-game/Rules/Start");
/**
 * v474.05's count of turns played (`turn_tick`) as a turn's `Start` rules run: they run as turn V begins, which plays
 *  count V − 1, so the count just completed is V − 2, as civ1-barbarians counts it.
 */
const turnCount = (turn) => turn.value() - 2;
exports.turnCount = turnCount;
/** Disasters start once more than this many turns have been played (civd `TURN.C` ~140, `if (turn_tick > 50)`). */
exports.QUIET_TURNS = 50;
/** v474.05 keeps 128 city slots, and draws one of them (`rand_scaled(128)`). */
exports.CITY_SLOTS = 128;
/** A struck city has at least this many citizens (`townbuf[i].size >= 5`). */
exports.MINIMUM_SIZE = 5;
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
const strike = (dependencies = {}) => {
    const { cityGrowthRegistry, cityRegistry, randomNumberGenerator, ruleRegistry, } = (0, dependencies_1.withDefaults)(dependencies), cities = cityRegistry.entries().filter((city) => !city.destroyed());
    for (let slot = 0; slot < 2; slot++) {
        slot = Math.floor(randomNumberGenerator() * exports.CITY_SLOTS);
        const city = cities[slot];
        if (city === undefined ||
            city.destroyed() ||
            cityRegistry.getByPlayer(city.player()).length <= 1 ||
            cityGrowthRegistry.getByCity(city).size() < exports.MINIMUM_SIZE) {
            continue;
        }
        ruleRegistry.process(CityDisaster_1.default, city, Math.floor(randomNumberGenerator() * 10));
    }
};
exports.strike = strike;
const getRules = (dependencies = {}) => [
    new Start_1.default(RuleIds_1.DISASTER_RULE, new Criterion_1.default((turn) => (0, exports.turnCount)(turn) > exports.QUIET_TURNS), new Effect_1.default(() => (0, exports.strike)(dependencies))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=start.js.map