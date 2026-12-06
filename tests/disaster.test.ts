import {
  Aqueduct,
  Barracks,
  Cathedral,
  CityWalls,
  Courthouse,
  Granary,
  Library,
  ManufacturingPlant,
  Marketplace,
  Palace,
  PowerPlant,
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
  Discontent,
  Disaster,
  Earthquake,
  Famine,
  Fire,
  Flood,
  Pirates,
  Plague,
  Volcano,
} from '../Disasters';
import {
  Grassland,
  Hills,
  Mountains,
  Ocean,
  River,
} from '@civ-clone/civ1-world/Terrains';
import strikeRules, { strike, turnCount } from '../Rules/Turn/start';
import Advance from '@civ-clone/core-science/Advance';
import AdvanceRegistry from '@civ-clone/core-science/AdvanceRegistry';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import CityBuildRegistry from '@civ-clone/core-city-build/CityBuildRegistry';
import CityDisaster from '../Rules/CityDisaster';
import CityGrowthRegistry from '@civ-clone/core-city-growth/CityGrowthRegistry';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import CityImprovementRegistry from '@civ-clone/core-city-improvement/CityImprovementRegistry';
import CityRegistry from '@civ-clone/core-city/CityRegistry';
import Effect from '@civ-clone/core-rule/Effect';
import Engine from '@civ-clone/core-engine/Engine';
import Happiness from '@civ-clone/base-city-yield-happiness/Happiness';
import LandMassRegistry from '@civ-clone/core-world/LandMassRegistry';
import Loader from '@civ-clone/simple-world-generator/tests/lib/Loader';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerResearchRegistry from '@civ-clone/core-science/PlayerResearchRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Start from '@civ-clone/core-turn-based-game/Rules/Start';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Turn from '@civ-clone/core-turn-based-game/Turn';
import Unhappiness from '@civ-clone/base-city-yield-unhappiness/Unhappiness';
import World from '@civ-clone/core-world/World';
import Wonder from '@civ-clone/core-wonder/Wonder';
import disasterRules from '../Rules/City/disaster';
import { expect } from 'chai';
import setUpCity from '@civ-clone/civ1-city/tests/lib/setUpCity';

// civ-clone/web-renderer#150: v474.05's city disasters (civd `CITY.C` ~228 `city_disaster`, `TURN.C` ~140).

type SetUpOptions = {
  // The terrain at each square of a 7 × 7 world; the city stands at (3, 3).
  terrain?: (x: number, y: number) => typeof Terrain;
  size?: number;
  advances?: (typeof Advance)[];
  improvements?: (typeof CityImprovement)[];
  // What the random number generator returns, in turn, then 0.99 (a slot past every city, so the draw ends).
  rolls?: number[];
  happy?: number;
  unhappy?: number;
};

const setUp = async ({
  terrain = () => Grassland,
  size = 8,
  advances = [],
  improvements = [],
  rolls = [],
  happy = 0,
  unhappy = 0,
}: SetUpOptions = {}) => {
  const ruleRegistry = new RuleRegistry(),
    cityRegistry = new CityRegistry(),
    cityBuildRegistry = new CityBuildRegistry(),
    cityGrowthRegistry = new CityGrowthRegistry(),
    cityImprovementRegistry = new CityImprovementRegistry(),
    playerResearchRegistry = new PlayerResearchRegistry(),
    engine = new Engine(),
    world = await new World(
      new Loader(
        7,
        7,
        Array.from({ length: 49 }, (_, i): [Terrain] => [
          new (terrain(
            i % 7,
            Math.floor(i / 7)
          ) as unknown as new () => Terrain)(),
        ])
      ),
      ruleRegistry,
      new LandMassRegistry()
    ).build(),
    city = await setUpCity({
      size,
      world,
      tile: world.get(3, 3),
      ruleRegistry,
      cityGrowthRegistry,
    }),
    playerResearch = new PlayerResearch(
      city.player(),
      new AdvanceRegistry(),
      ruleRegistry
    ),
    cityBuild = new CityBuild(city, undefined, ruleRegistry),
    disasters: Disaster[] = [],
    dependencies = {
      cityBuildRegistry,
      cityGrowthRegistry,
      cityImprovementRegistry,
      cityRegistry,
      engine,
      playerResearchRegistry,
      randomNumberGenerator: (): number => rolls.shift() ?? 0.99,
      ruleRegistry,
    };

  cityRegistry.register(city);
  cityBuildRegistry.register(cityBuild);
  playerResearchRegistry.register(playerResearch);
  advances.forEach((AdvanceType) => playerResearch.addAdvance(AdvanceType));
  improvements.forEach((ImprovementType) =>
    cityImprovementRegistry.register(new ImprovementType(city, ruleRegistry))
  );

  // The citizens' moods, as civ1-city-happiness's yields would set them.
  Object.assign(city, {
    yields: () => [new Happiness(happy), new Unhappiness(unhappy)],
  });

  cityGrowthRegistry.getByCity(city).progress().set(12);
  cityBuild.progress().set(20);

  engine.on('city:disaster', (struck: City, disaster: Disaster) => {
    expect(struck).equal(city);
    expect(disaster.city()).equal(city);

    disasters.push(disaster);
  });

  ruleRegistry.register(...disasterRules(dependencies));

  return {
    city,
    cityBuild,
    cityGrowth: cityGrowthRegistry.getByCity(city),
    cityGrowthRegistry,
    cityImprovementRegistry,
    cityRegistry,
    dependencies,
    disasters,
    remaining: (): string[] =>
      cityImprovementRegistry
        .getByCity(city)
        .map((improvement) => improvement.constructor.name),
    roll: (roll: number) => ruleRegistry.process(CityDisaster, city, roll),
    ruleRegistry,
    world,
  };
};

const hillsBeside = (x: number, y: number) =>
  x === 4 && y === 3 ? Hills : Grassland;

describe('city disasters (civ-clone/web-renderer#150)', (): void => {
  describe('0: earthquake', (): void => {
    it('destroys an improvement near Hills, never the Palace, nor a Wonder or the Power Plant', async (): Promise<void> => {
      const { disasters, remaining, roll } = await setUp({
        terrain: hillsBeside,
        improvements: [Palace, Temple, PowerPlant, Library],
        // Of Temple and Library, in v474.05's order, the second.
        rolls: [0.9],
      });

      roll(0);

      expect(remaining()).deep.equal(['Palace', 'Temple', 'PowerPlant']);
      expect(disasters).length(1);
      expect(disasters[0]).instanceOf(Earthquake);
      expect((disasters[0] as Earthquake).improvement().constructor.name).equal(
        'Library'
      );
    });

    it('does nothing away from Hills, or with nothing to lose', async (): Promise<void> => {
      const away = await setUp({ improvements: [Temple] });

      away.roll(0);

      expect(away.remaining()).deep.equal(['Temple']);
      expect(away.disasters).length(0);

      const bare = await setUp({
        terrain: hillsBeside,
        improvements: [Palace, PowerPlant],
      });

      bare.roll(0);

      expect(bare.remaining()).deep.equal(['Palace', 'PowerPlant']);
      expect(bare.disasters).length(0);
    });

    it('takes the Manufacturing Plant alone, not everything above it as v474.05 did', async (): Promise<void> => {
      const { remaining, roll } = await setUp({
        terrain: hillsBeside,
        improvements: [ManufacturingPlant, PowerPlant],
      });

      roll(0);

      expect(remaining()).deep.equal(['PowerPlant']);
    });
  });

  describe('1: plague', (): void => {
    it('kills a quarter of the citizens with no Aqueduct, knowing Construction but not Medicine', async (): Promise<void> => {
      const { cityGrowth, disasters, roll } = await setUp({
        advances: [Construction],
        size: 9,
      });

      roll(1);

      expect(cityGrowth.size()).equal(7);
      expect(disasters[0]).instanceOf(Plague);
      expect((disasters[0] as Plague).lost()).equal(2);
    });

    it('spares a city with an Aqueduct, or whose player knows Medicine, or not yet Construction', async (): Promise<void> => {
      for (const options of [
        { advances: [Construction], improvements: [Aqueduct] },
        { advances: [Construction, Medicine] },
        { advances: [] },
      ]) {
        const { cityGrowth, disasters, roll } = await setUp(options);

        roll(1);

        expect(cityGrowth.size()).equal(8);
        expect(disasters).length(0);
      }
    });
  });

  describe('2: flood', (): void => {
    it('drowns a quarter of the citizens beside a River, with no City Walls, knowing Masonry', async (): Promise<void> => {
      const river = (x: number, y: number) =>
        x === 2 && y === 2 ? River : Grassland;

      const { cityGrowth, disasters, roll } = await setUp({
        terrain: river,
        advances: [Masonry],
      });

      roll(2);

      expect(cityGrowth.size()).equal(6);
      expect(disasters[0]).instanceOf(Flood);

      for (const options of [
        { terrain: river, advances: [Masonry], improvements: [CityWalls] },
        { terrain: river, advances: [] },
        { advances: [Masonry] },
      ]) {
        const spared = await setUp(options);

        spared.roll(2);

        expect(spared.cityGrowth.size()).equal(8);
      }
    });
  });

  describe('3: volcano', (): void => {
    it('kills a third of the citizens near Mountains, with no Temple, knowing Ceremonial Burial', async (): Promise<void> => {
      const mountains = (x: number, y: number) =>
        x === 3 && y === 4 ? Mountains : Grassland;

      const { cityGrowth, disasters, roll } = await setUp({
        terrain: mountains,
        advances: [CeremonialBurial],
        size: 7,
      });

      roll(3);

      expect(cityGrowth.size()).equal(5);
      expect(disasters[0]).instanceOf(Volcano);

      for (const options of [
        {
          terrain: mountains,
          advances: [CeremonialBurial],
          improvements: [Temple],
        },
        { terrain: mountains },
        // Two squares away is too far: only the city's own square and the 8 around it count.
        {
          terrain: (x: number, y: number) =>
            x === 3 && y === 5 ? Mountains : Grassland,
          advances: [CeremonialBurial],
        },
      ]) {
        const spared = await setUp({ size: 7, ...options });

        spared.roll(3);

        expect(spared.cityGrowth.size()).equal(7);
      }
    });
  });

  describe('4: famine', (): void => {
    it('empties the food store and starves a third of the citizens, with no Granary, knowing Pottery', async (): Promise<void> => {
      const { cityGrowth, disasters, roll } = await setUp({
        advances: [Pottery],
        size: 6,
      });

      roll(4);

      expect(cityGrowth.size()).equal(4);
      expect(cityGrowth.progress().value()).equal(0);
      expect(disasters[0]).instanceOf(Famine);

      const spared = await setUp({
        advances: [Pottery],
        improvements: [Granary],
      });

      spared.roll(4);

      expect(spared.cityGrowth.size()).equal(8);
      expect(spared.cityGrowth.progress().value()).equal(12);
    });
  });

  describe('5: fire', (): void => {
    it('burns down an improvement with no Aqueduct, knowing Construction', async (): Promise<void> => {
      const { disasters, remaining, roll } = await setUp({
        advances: [Construction],
        improvements: [Temple, Library],
        rolls: [0],
      });

      roll(5);

      expect(remaining()).deep.equal(['Library']);
      expect(disasters[0]).instanceOf(Fire);

      for (const options of [
        { advances: [Construction], improvements: [Temple, Aqueduct] },
        { improvements: [Temple] },
      ]) {
        const spared = await setUp(options);

        spared.roll(5);

        expect(spared.disasters).length(0);
      }
    });
  });

  describe('6: pirates', (): void => {
    it('plunder the food store and the production box on the coast, with no Barracks', async (): Promise<void> => {
      const coast = (x: number, y: number) => (x === 4 ? Ocean : Grassland);

      const { cityBuild, cityGrowth, disasters, roll } = await setUp({
        terrain: coast,
      });

      roll(6);

      expect(cityGrowth.progress().value()).equal(0);
      expect(cityBuild.progress().value()).equal(0);
      expect(cityGrowth.size()).equal(8);
      expect(disasters[0]).instanceOf(Pirates);

      for (const options of [
        { terrain: coast, improvements: [Barracks] },
        {},
      ]) {
        const spared = await setUp(options);

        spared.roll(6);

        expect(spared.cityBuild.progress().value()).equal(20);
      }
    });
  });

  describe('7 to 9: discontent', (): void => {
    it('loses the food and the production with more unhappy citizens than happy, and demands what is lacking', async (): Promise<void> => {
      for (const [roll, rng, kind] of [
        [7, 0, 'riot'],
        [8, 0.5, 'corruption'],
        [9, 0.9, 'scandal'],
      ] as [number, number, string][]) {
        const set = await setUp({ unhappy: 3, happy: 2, rolls: [rng] });

        set.roll(roll);

        expect(set.cityGrowth.progress().value()).equal(0);
        expect(set.cityBuild.progress().value()).equal(0);
        expect(set.disasters[0]).instanceOf(Discontent);
        expect((set.disasters[0] as Discontent).kind()).equal(kind);
        expect((set.disasters[0] as Discontent).demand()).equal(Temple);
      }
    });

    it('demands a Temple, a Courthouse, a Marketplace, a Cathedral once Religion is known, then lower taxes', async (): Promise<void> => {
      const demanded = async (
        improvements: (typeof CityImprovement)[],
        advances: (typeof Advance)[] = []
      ) => {
        const { disasters, roll } = await setUp({
          unhappy: 2,
          improvements,
          advances,
        });

        roll(7);

        return (disasters[0] as Discontent).demand();
      };

      expect(await demanded([Temple])).equal(Courthouse);
      expect(await demanded([Temple, Courthouse])).equal(Marketplace);
      expect(await demanded([Temple, Courthouse, Marketplace])).equal(null);
      expect(
        await demanded([Temple, Courthouse, Marketplace], [Religion])
      ).equal(Cathedral);
      expect(
        await demanded([Temple, Courthouse, Marketplace, Cathedral], [Religion])
      ).equal(null);
    });

    it('does nothing while the happy citizens are as many as the unhappy', async (): Promise<void> => {
      const { cityBuild, disasters, roll } = await setUp({
        unhappy: 2,
        happy: 2,
      });

      roll(8);

      expect(disasters).length(0);
      expect(cityBuild.progress().value()).equal(20);
    });
  });

  describe('the draw', (): void => {
    // Another `count` cities of the same player's, of size 1, founded after the first.
    const foundMore = async (
      set: Awaited<ReturnType<typeof setUp>>,
      count: number
    ): Promise<void> => {
      for (let i = 0; i < count; i++) {
        set.cityRegistry.register(
          await setUpCity({
            size: 1,
            world: set.world,
            tile: set.world.get(0, i),
            player: set.city.player(),
            ruleRegistry: set.ruleRegistry,
            cityGrowthRegistry: set.cityGrowthRegistry,
          })
        );
      }
    };

    const drawn = async (
      rolls: number[],
      { size = 8, cities = 2 }: { size?: number; cities?: number } = {}
    ) => {
      const set = await setUp({ size, rolls }),
        struck: [City, number][] = [];

      await foundMore(set, cities - 1);

      set.ruleRegistry.register(
        new CityDisaster(
          new Effect((city: City, roll: number): void => {
            struck.push([city, roll]);
          })
        )
      );

      strike(set.dependencies);

      return { ...set, struck };
    };

    it('strikes the city in the slot drawn, of 128, with a roll of 0 to 9', async (): Promise<void> => {
      // Slot 0 (the first city founded), then the roll: 0.75 is 7.
      const { city, struck } = await drawn([0.001, 0.75, 0.99]);

      expect(struck).deep.equal([[city, 7]]);
    });

    it('draws again only after slot 0, as the draw overwrites v474.05’s loop counter', async (): Promise<void> => {
      // Slot 0 and roll 0; then, the counter back at 1, slot 0 again and roll 5; then slot 126, empty, and the loop ends.
      const twice = await drawn([0, 0, 0, 0.5]);

      expect(twice.struck.map(([, roll]) => roll)).deep.equal([0, 5]);

      // Slot 1: a city of size 1, not struck, and the loop ends.
      const once = await drawn([1 / 128, 0, 0]);

      expect(once.struck).length(0);
    });

    it('strikes nothing in an empty slot, below size 5, or a player’s only city', async (): Promise<void> => {
      expect((await drawn([0.5])).struck).length(0);
      expect((await drawn([0, 0.1, 0.9], { size: 4 })).struck).length(0);
      expect((await drawn([0, 0.1, 0.9], { cities: 1 })).struck).length(0);
    });

    it('waits until more than 50 turns have been played', async (): Promise<void> => {
      const set = await setUp({ rolls: [0, 0.1, 0.9] }),
        struck: City[] = [],
        turn = (value: number) => ({ value: () => value } as unknown as Turn);

      await foundMore(set, 1);

      set.ruleRegistry.register(
        ...strikeRules(set.dependencies),
        new CityDisaster(
          new Effect((city: City): void => {
            struck.push(city);
          })
        )
      );

      expect(turnCount(turn(52))).equal(50);

      set.ruleRegistry.process(Start, turn(52));

      expect(struck).length(0);

      set.ruleRegistry.process(Start, turn(53));

      expect(struck).length(1);
    });
  });

  it('never destroys a Wonder', async (): Promise<void> => {
    class AWonder extends Wonder {}

    const { remaining, roll } = await setUp({
      terrain: hillsBeside,
      improvements: [AWonder as unknown as typeof CityImprovement, Temple],
      rolls: [0.99],
    });

    roll(0);

    expect(remaining()).deep.equal(['AWonder']);
  });
});
