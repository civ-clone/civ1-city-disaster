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
  Defection,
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
import Captured from '@civ-clone/core-city/Rules/Captured';
import CanGainCity from '@civ-clone/core-city/Rules/CanGainCity';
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
import { Revolt, isRevolt } from '@civ-clone/civ1-unit/lib/revolt';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Start from '@civ-clone/core-turn-based-game/Rules/Start';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Turn from '@civ-clone/core-turn-based-game/Turn';
import Unhappiness from '@civ-clone/base-city-yield-unhappiness/Unhappiness';
import World from '@civ-clone/core-world/World';
import Wonder from '@civ-clone/core-wonder/Wonder';
import PlayerWorldRegistry from '@civ-clone/core-player-world/PlayerWorldRegistry';
import SpecialistRegistry from '@civ-clone/core-city/SpecialistRegistry';
import WorkedTileRegistry from '@civ-clone/core-city/WorkedTileRegistry';
import {
  assignWorkers,
  citizenCount,
} from '@civ-clone/civ1-city/lib/assignWorkers';
import disasterRules from '../Rules/City/disaster';
import { getRules as shrinkRules } from '@civ-clone/civ1-city/Rules/City/shrink';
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
  // The world's width; 7 unless a test needs room.
  width?: number;
  // Whether civ1-city's Shrink rules run, and the city's citizens are placed on its tiles first.
  workers?: boolean;
};

const setUp = async ({
  terrain = () => Grassland,
  size = 8,
  advances = [],
  improvements = [],
  rolls = [],
  happy = 0,
  unhappy = 0,
  width = 7,
  workers = false,
}: SetUpOptions = {}) => {
  const ruleRegistry = new RuleRegistry(),
    playerWorldRegistry = new PlayerWorldRegistry(),
    specialistRegistry = new SpecialistRegistry(),
    workedTileRegistry = new WorkedTileRegistry(),
    cityRegistry = new CityRegistry(),
    cityBuildRegistry = new CityBuildRegistry(),
    cityGrowthRegistry = new CityGrowthRegistry(),
    cityImprovementRegistry = new CityImprovementRegistry(),
    playerResearchRegistry = new PlayerResearchRegistry(),
    engine = new Engine(),
    world = await new World(
      new Loader(
        7,
        width,
        Array.from({ length: width * 7 }, (_, i): [Terrain] => [
          new (terrain(
            i % width,
            Math.floor(i / width)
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
      playerWorldRegistry,
      workedTileRegistry,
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
      specialistRegistry,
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

  if (workers) {
    ruleRegistry.register(
      ...shrinkRules(
        cityGrowthRegistry,
        playerWorldRegistry,
        workedTileRegistry,
        specialistRegistry,
        engine
      )
    );

    assignWorkers(
      city,
      playerWorldRegistry,
      cityGrowthRegistry,
      workedTileRegistry,
      specialistRegistry,
      undefined,
      ruleRegistry
    );
  }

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
    citizens: (): number =>
      citizenCount(city, workedTileRegistry, specialistRegistry),
    roll: (roll: number) => ruleRegistry.process(CityDisaster, city, roll),
    workedTiles: (): number => workedTileRegistry.getByCity(city).length,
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

  describe('7 to 9: a city that admires another (civ-clone/web-renderer#123)', (): void => {
    type Founding = {
      at: [number, number];
      player?: Player;
      happy?: number;
      unhappy?: number;
    };

    // Founds the cities `before` the struck one and those `after` it, the latter its own player's unless said.
    const among = async (
      before: Founding[],
      after: Founding[] = [{ at: [0, 0] }, { at: [0, 1] }, { at: [0, 2] }],
      options: SetUpOptions = {}
    ) => {
      const set = await setUp({ unhappy: 3, happy: 2, ...options }),
        events: unknown[][] = [],
        causes: unknown[] = [],
        // Everything told and done, in order.
        order: string[] = [],
        found = async ({
          at: [x, y],
          player = set.city.player(),
          happy = 0,
          unhappy = 0,
        }: Founding): Promise<City> => {
          const city = await setUpCity({
            size: 4,
            world: set.world,
            tile: set.world.get(x, y),
            player,
            ruleRegistry: set.ruleRegistry,
            cityGrowthRegistry: set.cityGrowthRegistry,
          });

          Object.assign(city, {
            yields: () => [new Happiness(happy), new Unhappiness(unhappy)],
          });

          set.cityRegistry.register(city);

          return city;
        };

      set.cityRegistry.unregister(set.city);

      const earlier: City[] = [];

      for (const founding of before) {
        earlier.push(await found(founding));
      }

      set.cityRegistry.register(set.city);

      for (const founding of after) {
        await found(founding);
      }

      set.dependencies.engine.on(
        'city:disaster',
        (city: City, disaster: Disaster) =>
          order.push(disaster.constructor.name)
      );
      set.dependencies.engine.on('city:incited', (...args: unknown[]) => {
        events.push(args);
        order.push('city:incited');
      });
      set.ruleRegistry.register(
        new Captured(
          new Effect(
            (
              city: City,
              capturer: Player,
              player: Player,
              cause: unknown
            ): void => {
              causes.push(cause);
              order.push('captured');
            }
          )
        )
      );

      return {
        ...set,
        causes,
        earlier,
        events,
        order,
        owner: set.city.player(),
      };
    };

    it('goes over to the player of a happier city founded before it, after the unrest is told', async (): Promise<void> => {
      const rival = new Player(),
        {
          causes,
          city,
          cityBuild,
          cityGrowth,
          disasters,
          earlier,
          events,
          order,
          owner,
          roll,
        } = await among([{ at: [3, 1], player: rival, happy: 1 }]);

      roll(7);

      expect(city.player()).equal(rival);
      expect(disasters).length(2);
      expect(disasters[0]).instanceOf(Discontent);
      expect(disasters[1]).instanceOf(Defection);
      expect((disasters[1] as Defection).admired()).equal(earlier[0]);
      // Told while the city is still its old owner's, then handed over, then told as an incitement is.
      expect(order).eql([
        'Discontent',
        'Defection',
        'captured',
        'city:incited',
      ]);
      expect(events).deep.equal([[city, rival, owner, 0, false]]);
      expect(causes).length(1);
      expect(causes[0]).instanceOf(Revolt);
      expect(isRevolt(causes[0])).true;
      expect((causes[0] as Revolt).admired()).equal(earlier[0]);
      // The unrest's losses still fall.
      expect(cityGrowth.progress().value()).equal(0);
      expect(cityBuild.progress().value()).equal(0);
    });

    it('admires the city that weighs the most, its contentment over its distance, and the earlier of two as good', async (): Promise<void> => {
      const near = new Player(),
        far = new Player(),
        // 32 × 1 / 1 against 32 × 2 / 2, then 32 × 3 / 2.
        level = await among([
          { at: [3, 1], player: far, happy: 2 },
          { at: [3, 2], player: near, happy: 1 },
        ]),
        better = await among([
          { at: [3, 2], player: near, happy: 1 },
          { at: [3, 1], player: far, happy: 3 },
        ]);

      level.roll(8);
      better.roll(9);

      expect(level.city.player()).equal(far);
      expect(better.city.player()).equal(far);
    });

    const stays = async (
      set: Awaited<ReturnType<typeof among>>
    ): Promise<void> => {
      set.roll(7);

      expect(set.city.player()).equal(set.owner);
      expect(set.events).length(0);
      expect(set.causes).length(0);
      expect(set.disasters).length(1);
      expect(set.disasters[0]).instanceOf(Discontent);
    };

    it('admires no one who can’t have it, and the next best instead', async (): Promise<void> => {
      const held = new Player(),
        other = new Player(),
        set = await among([
          { at: [3, 2], player: other, happy: 1 },
          { at: [3, 1], player: held, happy: 3 },
        ]);

      set.ruleRegistry.register(
        new CanGainCity(
          new Effect((city: City, player: Player): boolean => player !== held)
        )
      );
      set.roll(9);

      expect(set.city.player()).equal(other);
    });

    it('stays with a Palace', async (): Promise<void> =>
      stays(
        await among(
          [{ at: [3, 1], player: new Player(), happy: 1 }],
          undefined,
          { improvements: [Palace] }
        )
      ));

    it('stays when its player has only 3 cities', async (): Promise<void> =>
      stays(
        await among(
          [{ at: [3, 1], player: new Player(), happy: 1 }],
          [{ at: [0, 0] }, { at: [0, 1] }]
        )
      ));

    it("stays when the city it admires most is its own player's", async (): Promise<void> =>
      stays(
        await among(
          [
            { at: [3, 1], player: new Player(), happy: 1 },
            { at: [3, 2], happy: 1 },
          ],
          [{ at: [0, 0] }, { at: [0, 1] }]
        )
      ));

    it('stays unless the best weighs more than 4, rounded down as v474.05 divides', async (): Promise<void> => {
      // One more happy citizen than unhappy, 32, over a distance of 8 is 4, and over 7 is 4 too (4.57 rounded down).
      for (const x of [11, 10]) {
        await stays(
          await among(
            [{ at: [x, 3], player: new Player(), happy: 1 }],
            undefined,
            { width: 30 }
          )
        );
      }

      // Over 6 it is 5.
      const rival = new Player(),
        near = await among(
          [{ at: [9, 3], player: rival, happy: 1 }],
          undefined,
          { width: 30 }
        );

      near.roll(7);

      expect(near.city.player()).equal(rival);
    });

    it('stays when no city has more happy citizens than unhappy', async (): Promise<void> =>
      stays(
        await among([
          { at: [3, 1], player: new Player(), happy: 2, unhappy: 2 },
        ])
      ));

    it('never looks to a city founded after it', async (): Promise<void> =>
      stays(
        await among(
          [],
          [
            { at: [0, 0] },
            { at: [0, 1] },
            { at: [0, 2] },
            { at: [3, 1], player: new Player(), happy: 3 },
          ]
        )
      ));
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

  // civ-clone/web-renderer#1657: through civ1-city's own Shrink rules, each citizen a disaster kills leaves their tile.
  it("frees each lost citizen's worked tile, with civ1-city's Shrink rules", async (): Promise<void> => {
    const { citizens, cityGrowth, roll, workedTiles } = await setUp({
      advances: [Construction],
      size: 9,
      workers: true,
    });

    const before = workedTiles();

    expect(citizens()).equal(10);

    roll(1);

    expect(cityGrowth.size()).equal(7);
    expect(citizens()).equal(8);
    expect(workedTiles()).equal(before - 2);
  });
});
