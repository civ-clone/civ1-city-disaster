import City from '@civ-clone/core-city/City';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
/**
 * What struck a city (civ-clone/web-renderer#150): the cause of any population it loses (`CityGrowth.shrink`), and what
 *  `city:disaster` carries for the notice.
 */
export declare class Disaster {
  #private;
  constructor(city: City);
  city(): City;
}
/** A disaster that destroys one of the city's improvements. */
export declare class Destruction extends Disaster {
  #private;
  constructor(city: City, improvement: CityImprovement);
  improvement(): CityImprovement;
}
/** A disaster that kills some of the city's citizens. */
export declare class Depopulation extends Disaster {
  #private;
  constructor(city: City, lost: number);
  /** How many citizens it killed. */
  lost(): number;
}
/** Near Hills: an improvement destroyed. */
export declare class Earthquake extends Destruction {}
/** With no Aqueduct, before Medicine: a quarter of the citizens die. */
export declare class Plague extends Depopulation {}
/** Beside a River, with no City Walls: a quarter of the citizens drown. */
export declare class Flood extends Depopulation {}
/** Near Mountains, with no Temple: a third of the citizens die. */
export declare class Volcano extends Depopulation {}
/** With no Granary: the food store is lost, and a third of the citizens starve. */
export declare class Famine extends Depopulation {}
/** With no Aqueduct: an improvement burns down. */
export declare class Fire extends Destruction {}
/** On the coast, with no Barracks: the food store and the production box are plundered. */
export declare class Pirates extends Disaster {}
/** How v474.05 words the unrest (`rand_scaled(3)`): "Rioting in…", "Corruption in…" or "Scandal in…". */
export type DiscontentKind = 'riot' | 'corruption' | 'scandal';
export declare const DISCONTENT_KINDS: DiscontentKind[];
/**
 * With more unhappy citizens than happy ones: the food store and the production box are lost, and the citizens demand
 *  an improvement, or lower taxes when `demand()` is `null`.
 */
export declare class Discontent extends Disaster {
  #private;
  constructor(
    city: City,
    kind: DiscontentKind,
    demand: typeof CityImprovement | null
  );
  demand(): typeof CityImprovement | null;
  kind(): DiscontentKind;
}
/**
 * Instead of the unrest: the citizens admire a happier city of another civilization, `admired()`, and the city goes
 *  over to that city's player (civ-clone/web-renderer#123).
 */
export declare class Defection extends Disaster {
  #private;
  constructor(city: City, admired: City);
  admired(): City;
}
