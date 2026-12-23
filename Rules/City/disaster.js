"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const CityImprovements_1 = require("@civ-clone/civ1-city-improvement/CityImprovements");
const Advances_1 = require("@civ-clone/civ1-science/Advances");
const Disasters_1 = require("../../Disasters");
const RuleIds_1 = require("../../RuleIds");
const dependencies_1 = require("../../lib/dependencies");
const Terrains_1 = require("@civ-clone/civ1-world/Terrains");
const calculateCitizenState_1 = require("@civ-clone/base-city-happiness/lib/calculateCitizenState");
const city_1 = require("../../lib/city");
const CityDisaster_1 = require("../CityDisaster");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const revolt_1 = require("@civ-clone/civ1-unit/lib/revolt");
const canGainCity_1 = require("@civ-clone/core-city/lib/canGainCity");
const civ1Distance_1 = require("@civ-clone/civ1-world/lib/civ1Distance");
/**
 * Each of v474.05's disasters (civd `CITY.C` ~228 `city_disaster`, civ-clone/web-renderer#150), by the roll of 0 to 9
 *  that `Rules/Turn/start` makes. Each strikes only where its conditions hold; otherwise the roll does nothing. Each
 *  that strikes tells the client (`city:disaster`, with the city and the `Disaster`).
 *
 * The population disasters need the city's player to know the advance its preventing improvement needs, so that it
 *  could have built it, and to lack the improvement. Their losses come off a city of 5 or more, so always at least 1.
 */
const getRules = (dependencies = {}) => {
    const { cityBuildRegistry, cityGrowthRegistry, cityImprovementRegistry, cityRegistry, engine, playerResearchRegistry, randomNumberGenerator, ruleRegistry, specialistRegistry, } = (0, dependencies_1.withDefaults)(dependencies);
    const rolled = (...rolls) => new Criterion_1.default((city, roll) => rolls.includes(roll)), lacks = (ImprovementType) => new Criterion_1.default((city) => !(0, city_1.has)(city, ImprovementType, cityImprovementRegistry)), knowing = (AdvanceType) => new Criterion_1.default((city) => (0, city_1.knows)(city, AdvanceType, playerResearchRegistry)), nearTo = (TerrainType) => new Criterion_1.default((city) => (0, city_1.near)(city, TerrainType)), tell = (city, disaster) => engine.emit('city:disaster', city, disaster), 
    // `size -= size / divisor`, one citizen at a time, so civ1-city's `Shrink` rules release each worker.
    depopulate = (city, divisor, DisasterType) => {
        const cityGrowth = cityGrowthRegistry.getByCity(city), disaster = new DisasterType(city, Math.floor(cityGrowth.size() / divisor));
        for (let i = 0; i < disaster.lost(); i++) {
            cityGrowth.shrink(disaster);
        }
        tell(city, disaster);
    }, 
    // v474.05 picks a random bit until it finds one the city has (`CITY.C` ~252); one draw among them is as likely.
    destroy = (city, DisasterType) => {
        const improvements = (0, city_1.destructible)(city, cityImprovementRegistry), improvement = improvements[Math.floor(randomNumberGenerator() * improvements.length)];
        improvement.destroy();
        tell(city, new DisasterType(city, improvement));
    }, hasDestructible = new Criterion_1.default((city) => (0, city_1.destructible)(city, cityImprovementRegistry).length > 0), plunder = (city) => {
        cityGrowthRegistry.getByCity(city).empty();
        cityBuildRegistry.getByCity(city).progress().set(0);
    }, 
    // `town_happy_ones_num - town_unhappy_counts`, from this turn's yields.
    contentment = (city) => {
        const [unhappy, , happy] = (0, calculateCitizenState_1.citizenSummary)((0, calculateCitizenState_1.calculateCitizenState)(cityGrowthRegistry.getByCity(city), city.yields(), specialistRegistry));
        return happy - unhappy;
    }, 
    /**
     * The city whose prosperity `city`'s citizens admire, if any (civd `CITY.C` ~381):
     *
     *     best_weight = 4;
     *     best_city = -1;
     *     if (town_happy_ones_num <= town_unhappy_counts) {
     *         if (!(townbuf[city].buildings & HAS_PALACE)) {
     *             if (city_count[townbuf[city].owner] > 3) {
     *                 other_city = 0;
     *                 goto check_city;
     *                 do {
     *                     dist = map_dist(…city…, …other_city…);
     *                     city_process(other_city, -1);
     *                     weight = ((town_happy_ones_num - town_unhappy_counts) << 5) / dist;
     *                     if (weight > best_weight) {
     *                         best_weight = weight;
     *                         best_city = other_city;
     *                     }
     *                     other_city++;
     *     check_city:     ;
     *                 } while (other_city < 128 && other_city != city && townbuf[other_city].status != -1);
     *
     * Only a city with no Palace, whose player has more than 3 cities, looks to another. It weighs the cities in the
     *  slots before its own, so those founded before it, its own player's among them: each by how many more happy
     *  citizens than unhappy it has, times 32, over its distance. The best must weigh more than 4, and of two as good
     *  the earlier is kept. v474.05 also stops at the first empty slot, which a removed city leaves until the next
     *  city founded fills it; here the cities that stand fill the slots in the order they were founded, as
     *  `Rules/Turn/start` draws them.
     */
    admired = (city) => {
        if ((0, city_1.has)(city, CityImprovements_1.Palace, cityImprovementRegistry) ||
            cityRegistry.getByPlayer(city.player()).length <= 3) {
            return null;
        }
        const cities = cityRegistry
            .entries()
            .filter((other) => !other.destroyed());
        let best = null, bestWeight = 4;
        for (const other of cities.slice(0, Math.max(cities.indexOf(city), 0))) {
            const weight = Math.trunc((contentment(other) * 32) / (0, civ1Distance_1.default)(city.tile(), other.tile()));
            // One whose player can't have the city (`CanGainCity`) isn't admired: with no such rule, any may be.
            if (weight > bestWeight &&
                (other.player() === city.player() ||
                    (0, canGainCity_1.default)(city, other.player(), ruleRegistry))) {
                best = other;
                bestWeight = weight;
            }
        }
        return best;
    };
    return [
        // 0: `if (neighborhood & 0x10)`, near Hills, and the city has an improvement to lose.
        new CityDisaster_1.default(RuleIds_1.EARTHQUAKE_RULE, rolled(0), nearTo(Terrains_1.Hills), hasDestructible, new Effect_1.default((city) => destroy(city, Disasters_1.Earthquake))),
        // 1: `if (!has_tech(owner, 10))`, not knowing Medicine, with no Aqueduct, once it could have built one.
        new CityDisaster_1.default(RuleIds_1.PLAGUE_RULE, rolled(1), new Criterion_1.default((city) => !(0, city_1.knows)(city, Advances_1.Medicine, playerResearchRegistry)), lacks(CityImprovements_1.Aqueduct), knowing(Advances_1.Construction), new Effect_1.default((city) => depopulate(city, 4, Disasters_1.Plague))),
        // 2: `if (neighborhood & 0x800)`, beside a River, with no City Walls, once it could have built them.
        new CityDisaster_1.default(RuleIds_1.FLOOD_RULE, rolled(2), nearTo(Terrains_1.River), lacks(CityImprovements_1.CityWalls), knowing(Advances_1.Masonry), new Effect_1.default((city) => depopulate(city, 4, Disasters_1.Flood))),
        // 3: `if (neighborhood & 0x20)`, near Mountains, with no Temple, once it could have built one.
        new CityDisaster_1.default(RuleIds_1.VOLCANO_RULE, rolled(3), nearTo(Terrains_1.Mountains), lacks(CityImprovements_1.Temple), knowing(Advances_1.CeremonialBurial), new Effect_1.default((city) => depopulate(city, 3, Disasters_1.Volcano))),
        // 4: with no Granary, once it could have built one: the food store is emptied first (`city_food(city) = 0;`).
        new CityDisaster_1.default(RuleIds_1.FAMINE_RULE, rolled(4), lacks(CityImprovements_1.Granary), knowing(Advances_1.Pottery), new Effect_1.default((city) => {
            cityGrowthRegistry.getByCity(city).empty();
            depopulate(city, 3, Disasters_1.Famine);
        })),
        // 5: an improvement to lose, and no Aqueduct, once it could have built one.
        new CityDisaster_1.default(RuleIds_1.FIRE_RULE, rolled(5), hasDestructible, lacks(CityImprovements_1.Aqueduct), knowing(Advances_1.Construction), new Effect_1.default((city) => destroy(city, Disasters_1.Fire))),
        // 6: `if (neighborhood & 0x400)`, on the coast, with no Barracks, whatever the city's player knows.
        new CityDisaster_1.default(RuleIds_1.PIRATES_RULE, rolled(6), nearTo(Terrains_1.Ocean), lacks(CityImprovements_1.Barracks), new Effect_1.default((city) => {
            plunder(city);
            tell(city, new Disasters_1.Pirates(city));
        })),
        // 7 to 9: more unhappy citizens than happy ones (`town_happy_ones_num < town_unhappy_counts`), from this turn's
        //  yields. The citizens demand the first of a Temple, a Courthouse, a Marketplace and, once the player knows
        //  Religion, a Cathedral that the city lacks, or else lower taxes.
        new CityDisaster_1.default(RuleIds_1.DISCONTENT_RULE, rolled(7, 8, 9), new Criterion_1.default((city) => contentment(city) < 0), new Effect_1.default((city) => {
            var _a;
            const kind = Disasters_1.DISCONTENT_KINDS[Math.floor(randomNumberGenerator() * 3)], lacking = (ImprovementType) => !(0, city_1.has)(city, ImprovementType, cityImprovementRegistry), demand = (_a = [CityImprovements_1.Temple, CityImprovements_1.Courthouse, CityImprovements_1.Marketplace].find(lacking)) !== null && _a !== void 0 ? _a : ((0, city_1.knows)(city, Advances_1.Religion, playerResearchRegistry) && lacking(CityImprovements_1.Cathedral)
                ? CityImprovements_1.Cathedral
                : null);
            plunder(city);
            // The unrest is told first, as v474.05 tells the city's own player before it weighs the other cities
            //  (`CITY.C` ~370). It then drops the one line it would have shown a player watching a rival's city
            //  (`msgtext[0] = 0`); here every disaster is told the same way, and the client decides who hears it.
            tell(city, new Disasters_1.Discontent(city, kind, demand));
            // `if (townbuf[best_city].owner != townbuf[city].owner)`: the city goes over to the player of the city it
            //  admires, as one a Diplomat incites does (`city_revolt(city, townbuf[best_city].owner)`, `DIPLOMAT.C` ~326).
            //  civ-clone/web-renderer#123.
            const best = admired(city);
            if (best === null || best.player() === city.player()) {
                return;
            }
            const player = city.player(), admirer = best.player();
            // "Residents of … admire the prosperity of …."
            tell(city, new Disasters_1.Defection(city, best));
            city.capture(admirer, new revolt_1.Revolt(city, best));
            // "… rebel! Civil War in …. … influence suspected.", as civ1-unit tells an incitement: nothing was paid, and
            //  the city wasn't subverted.
            engine.emit('city:incited', city, admirer, player, 0, false);
        })),
    ];
};
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=disaster.js.map