import {
  Aqueduct,
  Barracks,
  Cathedral,
  CityWalls,
  Courthouse,
  Granary,
  Marketplace,
  Palace,
  Temple,
} from '@civ-clone/civ1-city-improvement/CityImprovements';
import {
  CeremonialBurial,
  Construction,
  Masonry,
  Medicine,
  Pottery,
  Religion,
} from '@civ-clone/civ1-science/Advances';
import {
  DISCONTENT_KINDS,
  Defection,
  Depopulation,
  Discontent,
  Disaster,
  Earthquake,
  Famine,
  Fire,
  Flood,
  Pirates,
  Plague,
  Volcano,
} from '../../Disasters';
import {
  DISCONTENT_RULE,
  EARTHQUAKE_RULE,
  FAMINE_RULE,
  FIRE_RULE,
  FLOOD_RULE,
  PIRATES_RULE,
  PLAGUE_RULE,
  VOLCANO_RULE,
} from '../../RuleIds';
import { DisasterDependencies, withDefaults } from '../../lib/dependencies';
import { Hills, Mountains, Ocean, River } from '@civ-clone/civ1-world/Terrains';
import {
  calculateCitizenState,
  citizenSummary,
} from '@civ-clone/base-city-happiness/lib/calculateCitizenState';
import { destructible, has, knows, near } from '../../lib/city';
import City from '@civ-clone/core-city/City';
import CityDisaster from '../CityDisaster';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import { Revolt } from '@civ-clone/civ1-unit/lib/revolt';
import canGainCity from '@civ-clone/core-city/lib/canGainCity';
import civ1Distance from '@civ-clone/civ1-world/lib/civ1Distance';

/**
 * Each of v474.05's disasters (civd `CITY.C` ~228 `city_disaster`, civ-clone/web-renderer#150), by the roll of 0 to 9
 *  that `Rules/Turn/start` makes. Each strikes only where its conditions hold; otherwise the roll does nothing. Each
 *  that strikes tells the client (`city:disaster`, with the city and the `Disaster`).
 *
 * The population disasters need the city's player to know the advance its preventing improvement needs, so that it
 *  could have built it, and to lack the improvement. Their losses come off a city of 5 or more, so always at least 1.
 */
export const getRules = (
  dependencies: DisasterDependencies = {}
): CityDisaster[] => {
  const {
    cityBuildRegistry,
    cityGrowthRegistry,
    cityImprovementRegistry,
    cityRegistry,
    engine,
    playerResearchRegistry,
    randomNumberGenerator,
    ruleRegistry,
    specialistRegistry,
  } = withDefaults(dependencies);

  const rolled = (...rolls: number[]): Criterion<[City, number]> =>
      new Criterion((city: City, roll: number): boolean =>
        rolls.includes(roll)
      ),
    lacks = (
      ImprovementType: typeof CityImprovement
    ): Criterion<[City, number]> =>
      new Criterion(
        (city: City): boolean =>
          !has(city, ImprovementType, cityImprovementRegistry)
      ),
    knowing = (
      AdvanceType: Parameters<typeof knows>[1]
    ): Criterion<[City, number]> =>
      new Criterion((city: City): boolean =>
        knows(city, AdvanceType, playerResearchRegistry)
      ),
    nearTo = (
      TerrainType: Parameters<typeof near>[1]
    ): Criterion<[City, number]> =>
      new Criterion((city: City): boolean => near(city, TerrainType)),
    tell = (city: City, disaster: Disaster): void =>
      engine.emit('city:disaster', city, disaster),
    // `size -= size / divisor`, one citizen at a time, so civ1-city's `Shrink` rules release each worker.
    depopulate = (
      city: City,
      divisor: number,
      DisasterType: new (city: City, lost: number) => Depopulation
    ): void => {
      const cityGrowth = cityGrowthRegistry.getByCity(city),
        disaster = new DisasterType(
          city,
          Math.floor(cityGrowth.size() / divisor)
        );

      for (let i = 0; i < disaster.lost(); i++) {
        cityGrowth.shrink(disaster);
      }

      tell(city, disaster);
    },
    // v474.05 picks a random bit until it finds one the city has (`CITY.C` ~252); one draw among them is as likely.
    destroy = (
      city: City,
      DisasterType: typeof Earthquake | typeof Fire
    ): void => {
      const improvements = destructible(city, cityImprovementRegistry),
        improvement =
          improvements[
            Math.floor(randomNumberGenerator() * improvements.length)
          ];

      improvement.destroy();

      tell(city, new DisasterType(city, improvement));
    },
    hasDestructible = new Criterion(
      (city: City): boolean =>
        destructible(city, cityImprovementRegistry).length > 0
    ),
    plunder = (city: City): void => {
      cityGrowthRegistry.getByCity(city).empty();
      cityBuildRegistry.getByCity(city).progress().set(0);
    },
    // `town_happy_ones_num - town_unhappy_counts`, from this turn's yields.
    contentment = (city: City): number => {
      const [unhappy, , happy] = citizenSummary(
        calculateCitizenState(
          cityGrowthRegistry.getByCity(city),
          city.yields(),
          specialistRegistry
        )
      );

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
    admired = (city: City): City | null => {
      if (
        has(city, Palace, cityImprovementRegistry) ||
        cityRegistry.getByPlayer(city.player()).length <= 3
      ) {
        return null;
      }

      const cities = cityRegistry
        .entries()
        .filter((other: City): boolean => !other.destroyed());

      let best: City | null = null,
        bestWeight = 4;

      for (const other of cities.slice(0, Math.max(cities.indexOf(city), 0))) {
        const weight = Math.trunc(
          (contentment(other) * 32) / civ1Distance(city.tile(), other.tile())
        );

        // One whose player can't have the city (`CanGainCity`) isn't admired: with no such rule, any may be.
        if (
          weight > bestWeight &&
          (other.player() === city.player() ||
            canGainCity(city, other.player(), ruleRegistry))
        ) {
          best = other;
          bestWeight = weight;
        }
      }

      return best;
    };

  return [
    // 0: `if (neighborhood & 0x10)`, near Hills, and the city has an improvement to lose.
    new CityDisaster(
      EARTHQUAKE_RULE,
      rolled(0),
      nearTo(Hills),
      hasDestructible,
      new Effect((city: City): void => destroy(city, Earthquake))
    ),

    // 1: `if (!has_tech(owner, 10))`, not knowing Medicine, with no Aqueduct, once it could have built one.
    new CityDisaster(
      PLAGUE_RULE,
      rolled(1),
      new Criterion(
        (city: City): boolean => !knows(city, Medicine, playerResearchRegistry)
      ),
      lacks(Aqueduct),
      knowing(Construction),
      new Effect((city: City): void => depopulate(city, 4, Plague))
    ),

    // 2: `if (neighborhood & 0x800)`, beside a River, with no City Walls, once it could have built them.
    new CityDisaster(
      FLOOD_RULE,
      rolled(2),
      nearTo(River),
      lacks(CityWalls),
      knowing(Masonry),
      new Effect((city: City): void => depopulate(city, 4, Flood))
    ),

    // 3: `if (neighborhood & 0x20)`, near Mountains, with no Temple, once it could have built one.
    new CityDisaster(
      VOLCANO_RULE,
      rolled(3),
      nearTo(Mountains),
      lacks(Temple),
      knowing(CeremonialBurial),
      new Effect((city: City): void => depopulate(city, 3, Volcano))
    ),

    // 4: with no Granary, once it could have built one: the food store is emptied first (`city_food(city) = 0;`).
    new CityDisaster(
      FAMINE_RULE,
      rolled(4),
      lacks(Granary),
      knowing(Pottery),
      new Effect((city: City): void => {
        cityGrowthRegistry.getByCity(city).empty();

        depopulate(city, 3, Famine);
      })
    ),

    // 5: an improvement to lose, and no Aqueduct, once it could have built one.
    new CityDisaster(
      FIRE_RULE,
      rolled(5),
      hasDestructible,
      lacks(Aqueduct),
      knowing(Construction),
      new Effect((city: City): void => destroy(city, Fire))
    ),

    // 6: `if (neighborhood & 0x400)`, on the coast, with no Barracks, whatever the city's player knows.
    new CityDisaster(
      PIRATES_RULE,
      rolled(6),
      nearTo(Ocean),
      lacks(Barracks),
      new Effect((city: City): void => {
        plunder(city);

        tell(city, new Pirates(city));
      })
    ),

    // 7 to 9: more unhappy citizens than happy ones (`town_happy_ones_num < town_unhappy_counts`), from this turn's
    //  yields. The citizens demand the first of a Temple, a Courthouse, a Marketplace and, once the player knows
    //  Religion, a Cathedral that the city lacks, or else lower taxes.
    new CityDisaster(
      DISCONTENT_RULE,
      rolled(7, 8, 9),
      new Criterion((city: City): boolean => contentment(city) < 0),
      new Effect((city: City): void => {
        const kind = DISCONTENT_KINDS[Math.floor(randomNumberGenerator() * 3)],
          lacking = (ImprovementType: typeof CityImprovement): boolean =>
            !has(city, ImprovementType, cityImprovementRegistry),
          demand =
            [Temple, Courthouse, Marketplace].find(lacking) ??
            (knows(city, Religion, playerResearchRegistry) && lacking(Cathedral)
              ? Cathedral
              : null);

        plunder(city);

        // The unrest is told first, as v474.05 tells the city's own player before it weighs the other cities
        //  (`CITY.C` ~370). It then drops the one line it would have shown a player watching a rival's city
        //  (`msgtext[0] = 0`); here every disaster is told the same way, and the client decides who hears it.
        tell(city, new Discontent(city, kind, demand));

        // `if (townbuf[best_city].owner != townbuf[city].owner)`: the city goes over to the player of the city it
        //  admires, as one a Diplomat incites does (`city_revolt(city, townbuf[best_city].owner)`, `DIPLOMAT.C` ~326).
        //  civ-clone/web-renderer#123.
        const best = admired(city);

        if (best === null || best.player() === city.player()) {
          return;
        }

        const player = city.player(),
          admirer = best.player();

        // "Residents of … admire the prosperity of …."
        tell(city, new Defection(city, best));

        city.capture(admirer, new Revolt(city, best));

        // "… rebel! Civil War in …. … influence suspected.", as civ1-unit tells an incitement: nothing was paid, and
        //  the city wasn't subverted.
        engine.emit('city:incited', city, admirer, player, 0, false);
      })
    ),
  ];
};

export default getRules;
