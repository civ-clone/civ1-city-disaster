import {
  CityBuildRegistry,
  instance as cityBuildRegistryInstance,
} from '@civ-clone/core-city-build/CityBuildRegistry';
import {
  CityGrowthRegistry,
  instance as cityGrowthRegistryInstance,
} from '@civ-clone/core-city-growth/CityGrowthRegistry';
import {
  CityImprovementRegistry,
  instance as cityImprovementRegistryInstance,
} from '@civ-clone/core-city-improvement/CityImprovementRegistry';
import {
  CityRegistry,
  instance as cityRegistryInstance,
} from '@civ-clone/core-city/CityRegistry';
import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import {
  PlayerResearchRegistry,
  instance as playerResearchRegistryInstance,
} from '@civ-clone/core-science/PlayerResearchRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  SpecialistRegistry,
  instance as specialistRegistryInstance,
} from '@civ-clone/core-city/SpecialistRegistry';
import { instance as rngInstance } from '@civ-clone/core-random';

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

export const withDefaults = ({
  cityBuildRegistry = cityBuildRegistryInstance,
  cityGrowthRegistry = cityGrowthRegistryInstance,
  cityImprovementRegistry = cityImprovementRegistryInstance,
  cityRegistry = cityRegistryInstance,
  engine = engineInstance,
  playerResearchRegistry = playerResearchRegistryInstance,
  randomNumberGenerator = rngInstance,
  ruleRegistry = ruleRegistryInstance,
  specialistRegistry = specialistRegistryInstance,
}: DisasterDependencies = {}): Required<DisasterDependencies> => ({
  cityBuildRegistry,
  cityGrowthRegistry,
  cityImprovementRegistry,
  cityRegistry,
  engine,
  playerResearchRegistry,
  randomNumberGenerator,
  ruleRegistry,
  specialistRegistry,
});
