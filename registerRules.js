"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.dependenciesOf = void 0;
const core_game_1 = require("@civ-clone/core-game");
const disaster_1 = require("./Rules/City/disaster");
const start_1 = require("./Rules/Turn/start");
const dependenciesOf = (game) => ({
    cityBuildRegistry: game.cityBuilds,
    cityGrowthRegistry: game.cityGrowth,
    cityImprovementRegistry: game.cityImprovements,
    cityRegistry: game.cities,
    engine: game.engine,
    playerResearchRegistry: game.playerResearch,
    randomNumberGenerator: game.rng,
    ruleRegistry: game.rules,
    specialistRegistry: game.specialists,
});
exports.dependenciesOf = dependenciesOf;
const register = (game) => game.rules.register(...(0, disaster_1.default)((0, exports.dependenciesOf)(game)), ...(0, start_1.default)((0, exports.dependenciesOf)(game)));
exports.register = register;
// The plugin loader imports each package for this side effect, as it does `registerRules` elsewhere.
(0, exports.register)(core_game_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map