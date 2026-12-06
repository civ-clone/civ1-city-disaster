import { CityImprovementRegistry } from '@civ-clone/core-city-improvement/CityImprovementRegistry';
import Advance from '@civ-clone/core-science/Advance';
import { BUILDING_BITS } from '@civ-clone/civ1-city-improvement/Rules/City/captured';
import City from '@civ-clone/core-city/City';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import { PlayerResearchRegistry } from '@civ-clone/core-science/PlayerResearchRegistry';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';

/**
 * Whether one of the 9 squares of `city`'s neighbourhood, its own and the 8 around it, is `TerrainType` (civd `CITY.C`
 *  ~240, `neighborhood |= 1 << terrain_at(…spiral_x[i], …spiral_y[i])` for `i` 0 to 8).
 */
export const near = (city: City, TerrainType: typeof Terrain): boolean =>
  [city.tile(), ...city.tile().getNeighbours()].some(
    (tile: Tile): boolean => tile.terrain() instanceof TerrainType
  );

export const has = (
  city: City,
  ImprovementType: typeof CityImprovement,
  cityImprovementRegistry: CityImprovementRegistry
): boolean =>
  cityImprovementRegistry
    .getByCity(city)
    .some(
      (improvement: CityImprovement): boolean =>
        improvement instanceof ImprovementType
    );

export const knows = (
  city: City,
  AdvanceType: typeof Advance,
  playerResearchRegistry: PlayerResearchRegistry
): boolean =>
  playerResearchRegistry.getByPlayer(city.player()).completed(AdvanceType);

/**
 * The improvements an earthquake or a fire can destroy: those at v474.05's bits 1 to 15 (`buildings & 0xfffe`), from the
 *  Barracks to the Manufacturing Plant, in that order. Not the Palace (bit 0), nor anything from the SDI Defence on:
 *  with a 16-bit `int`, `1 << building` is 0 past bit 15, so v474.05's pick (`CITY.C` ~253) never lands on those. Nor a
 *  Wonder, which has no bit.
 */
export const destructible = (
  city: City,
  cityImprovementRegistry: CityImprovementRegistry
): CityImprovement[] =>
  cityImprovementRegistry
    .getByCity(city)
    .map((improvement: CityImprovement): [CityImprovement, number] => [
      improvement,
      BUILDING_BITS.findIndex(
        (ImprovementType: typeof CityImprovement): boolean =>
          improvement instanceof ImprovementType
      ),
    ])
    .filter(([, bit]): boolean => bit >= 1 && bit <= 15)
    .sort(([, a], [, b]): number => a - b)
    .map(([improvement]): CityImprovement => improvement);
