import { Game, defaultGame } from '@civ-clone/core-game';
import cityDisaster from './Rules/City/disaster';
import { DisasterDependencies } from './lib/dependencies';
import turnStart from './Rules/Turn/start';

export const dependenciesOf = (game: Game): DisasterDependencies => ({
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

export const register = (game: Game): void =>
  game.rules.register(
    ...cityDisaster(dependenciesOf(game)),
    ...turnStart(dependenciesOf(game))
  );

// The plugin loader imports each package for this side effect, as it does `registerRules` elsewhere.
register(defaultGame);

export default register;
