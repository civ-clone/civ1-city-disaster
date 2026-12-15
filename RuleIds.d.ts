/**
 * The ids of this package's rules, so a rule set can name them: civ1-enhanced's `NO_CITY_DISASTERS` set, on to start
 *  with, supersedes them all (civ-clone/web-renderer#150).
 */
/** Once every player has moved, from v474.05's 51st turn, a city may be struck (`Rules/Turn/start`). */
export declare const DISASTER_RULE = 'civ1-city-disaster:turn/start/disaster';
export declare const EARTHQUAKE_RULE =
  'civ1-city-disaster:city/disaster/earthquake';
export declare const PLAGUE_RULE = 'civ1-city-disaster:city/disaster/plague';
export declare const FLOOD_RULE = 'civ1-city-disaster:city/disaster/flood';
export declare const VOLCANO_RULE = 'civ1-city-disaster:city/disaster/volcano';
export declare const FAMINE_RULE = 'civ1-city-disaster:city/disaster/famine';
export declare const FIRE_RULE = 'civ1-city-disaster:city/disaster/fire';
export declare const PIRATES_RULE = 'civ1-city-disaster:city/disaster/pirates';
export declare const DISCONTENT_RULE =
  'civ1-city-disaster:city/disaster/discontent';
export declare const DISASTER_RULES: string[];
