/**
 * The ids of this package's rules, so a rule set can name them: civ1-enhanced's `NO_CITY_DISASTERS` set, on to start
 *  with, supersedes them all (civ-clone/web-renderer#150).
 */

/** Once every player has moved, from v474.05's 51st turn, a city may be struck (`Rules/Turn/start`). */
export const DISASTER_RULE = 'civ1-city-disaster:turn/start/disaster';

export const EARTHQUAKE_RULE = 'civ1-city-disaster:city/disaster/earthquake';
export const PLAGUE_RULE = 'civ1-city-disaster:city/disaster/plague';
export const FLOOD_RULE = 'civ1-city-disaster:city/disaster/flood';
export const VOLCANO_RULE = 'civ1-city-disaster:city/disaster/volcano';
export const FAMINE_RULE = 'civ1-city-disaster:city/disaster/famine';
export const FIRE_RULE = 'civ1-city-disaster:city/disaster/fire';
export const PIRATES_RULE = 'civ1-city-disaster:city/disaster/pirates';
export const DISCONTENT_RULE = 'civ1-city-disaster:city/disaster/discontent';

export const DISASTER_RULES: string[] = [
  DISASTER_RULE,
  EARTHQUAKE_RULE,
  PLAGUE_RULE,
  FLOOD_RULE,
  VOLCANO_RULE,
  FAMINE_RULE,
  FIRE_RULE,
  PIRATES_RULE,
  DISCONTENT_RULE,
];
