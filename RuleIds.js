"use strict";
/**
 * The ids of this package's rules, so a rule set can name them: civ1-enhanced's `NO_CITY_DISASTERS` set, on to start
 *  with, supersedes them all (civ-clone/web-renderer#150).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DISASTER_RULES = exports.DISCONTENT_RULE = exports.PIRATES_RULE = exports.FIRE_RULE = exports.FAMINE_RULE = exports.VOLCANO_RULE = exports.FLOOD_RULE = exports.PLAGUE_RULE = exports.EARTHQUAKE_RULE = exports.DISASTER_RULE = void 0;
/** Once every player has moved, from v474.05's 51st turn, a city may be struck (`Rules/Turn/start`). */
exports.DISASTER_RULE = 'civ1-city-disaster:turn/start/disaster';
exports.EARTHQUAKE_RULE = 'civ1-city-disaster:city/disaster/earthquake';
exports.PLAGUE_RULE = 'civ1-city-disaster:city/disaster/plague';
exports.FLOOD_RULE = 'civ1-city-disaster:city/disaster/flood';
exports.VOLCANO_RULE = 'civ1-city-disaster:city/disaster/volcano';
exports.FAMINE_RULE = 'civ1-city-disaster:city/disaster/famine';
exports.FIRE_RULE = 'civ1-city-disaster:city/disaster/fire';
exports.PIRATES_RULE = 'civ1-city-disaster:city/disaster/pirates';
exports.DISCONTENT_RULE = 'civ1-city-disaster:city/disaster/discontent';
exports.DISASTER_RULES = [
    exports.DISASTER_RULE,
    exports.EARTHQUAKE_RULE,
    exports.PLAGUE_RULE,
    exports.FLOOD_RULE,
    exports.VOLCANO_RULE,
    exports.FAMINE_RULE,
    exports.FIRE_RULE,
    exports.PIRATES_RULE,
    exports.DISCONTENT_RULE,
];
//# sourceMappingURL=RuleIds.js.map