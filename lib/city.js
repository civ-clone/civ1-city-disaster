"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.destructible = exports.knows = exports.has = exports.near = void 0;
const captured_1 = require("@civ-clone/civ1-city-improvement/Rules/City/captured");
/**
 * Whether one of the 9 squares of `city`'s neighbourhood, its own and the 8 around it, is `TerrainType` (civd `CITY.C`
 *  ~240, `neighborhood |= 1 << terrain_at(…spiral_x[i], …spiral_y[i])` for `i` 0 to 8).
 */
const near = (city, TerrainType) => [city.tile(), ...city.tile().getNeighbours()].some((tile) => tile.terrain() instanceof TerrainType);
exports.near = near;
const has = (city, ImprovementType, cityImprovementRegistry) => cityImprovementRegistry
    .getByCity(city)
    .some((improvement) => improvement instanceof ImprovementType);
exports.has = has;
const knows = (city, AdvanceType, playerResearchRegistry) => playerResearchRegistry.getByPlayer(city.player()).completed(AdvanceType);
exports.knows = knows;
/**
 * The improvements an earthquake or a fire can destroy: those at v474.05's bits 1 to 15 (`buildings & 0xfffe`), from the
 *  Barracks to the Manufacturing Plant, in that order. Not the Palace (bit 0), nor anything from the SDI Defence on:
 *  with a 16-bit `int`, `1 << building` is 0 past bit 15, so v474.05's pick (`CITY.C` ~253) never lands on those. Nor a
 *  Wonder, which has no bit.
 */
const destructible = (city, cityImprovementRegistry) => cityImprovementRegistry
    .getByCity(city)
    .map((improvement) => [
    improvement,
    captured_1.BUILDING_BITS.findIndex((ImprovementType) => improvement instanceof ImprovementType),
])
    .filter(([, bit]) => bit >= 1 && bit <= 15)
    .sort(([, a], [, b]) => a - b)
    .map(([improvement]) => improvement);
exports.destructible = destructible;
//# sourceMappingURL=city.js.map