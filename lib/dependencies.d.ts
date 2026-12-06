import { CityBuildRegistry } from '@civ-clone/core-city-build/CityBuildRegistry';
import { CityGrowthRegistry } from '@civ-clone/core-city-growth/CityGrowthRegistry';
import { CityImprovementRegistry } from '@civ-clone/core-city-improvement/CityImprovementRegistry';
import { CityRegistry } from '@civ-clone/core-city/CityRegistry';
import { Engine } from '@civ-clone/core-engine/Engine';
import { PlayerResearchRegistry } from '@civ-clone/core-science/PlayerResearchRegistry';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import { SpecialistRegistry } from '@civ-clone/core-city/SpecialistRegistry';
/** What the disasters read and change. Each defaults to its registry's shared instance. */
export interface DisasterDependencies {
  cityBuildRegistry?: CityBuildRegistry;
  cityGrowthRegistry?: CityGrowthRegistry;
  cityImprovementRegistry?: CityImprovementRegistry;
  cityRegistry?: CityRegistry;
  engine?: Engine;
  playerResearchRegistry?: PlayerResearchRegistry;
  randomNumberGenerator?: () => number;
  ruleRegistry?: RuleRegistry;
  specialistRegistry?: SpecialistRegistry;
}
export declare const withDefaults: ({
  cityBuildRegistry,
  cityGrowthRegistry,
  cityImprovementRegistry,
  cityRegistry,
  engine,
  playerResearchRegistry,
  randomNumberGenerator,
  ruleRegistry,
  specialistRegistry,
}?: DisasterDependencies) => Required<DisasterDependencies>;
