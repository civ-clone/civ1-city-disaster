import City from '@civ-clone/core-city/City';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';

/**
 * What struck a city (civ-clone/web-renderer#150): the cause of any population it loses (`CityGrowth.shrink`), and what
 *  `city:disaster` carries for the notice.
 */
export class Disaster {
  #city: City;

  constructor(city: City) {
    this.#city = city;
  }

  city(): City {
    return this.#city;
  }
}

/** A disaster that destroys one of the city's improvements. */
export class Destruction extends Disaster {
  #improvement: CityImprovement;

  constructor(city: City, improvement: CityImprovement) {
    super(city);

    this.#improvement = improvement;
  }

  improvement(): CityImprovement {
    return this.#improvement;
  }
}

/** A disaster that kills some of the city's citizens. */
export class Depopulation extends Disaster {
  #lost: number;

  constructor(city: City, lost: number) {
    super(city);

    this.#lost = lost;
  }

  /** How many citizens it killed. */
  lost(): number {
    return this.#lost;
  }
}

/** Near Hills: an improvement destroyed. */
export class Earthquake extends Destruction {}

/** With no Aqueduct, before Medicine: a quarter of the citizens die. */
export class Plague extends Depopulation {}

/** Beside a River, with no City Walls: a quarter of the citizens drown. */
export class Flood extends Depopulation {}

/** Near Mountains, with no Temple: a third of the citizens die. */
export class Volcano extends Depopulation {}

/** With no Granary: the food store is lost, and a third of the citizens starve. */
export class Famine extends Depopulation {}

/** With no Aqueduct: an improvement burns down. */
export class Fire extends Destruction {}

/** On the coast, with no Barracks: the food store and the production box are plundered. */
export class Pirates extends Disaster {}

/** How v474.05 words the unrest (`rand_scaled(3)`): "Rioting in…", "Corruption in…" or "Scandal in…". */
export type DiscontentKind = 'riot' | 'corruption' | 'scandal';

export const DISCONTENT_KINDS: DiscontentKind[] = [
  'riot',
  'corruption',
  'scandal',
];

/**
 * With more unhappy citizens than happy ones: the food store and the production box are lost, and the citizens demand
 *  an improvement, or lower taxes when `demand()` is `null`.
 */
export class Discontent extends Disaster {
  #demand: typeof CityImprovement | null;
  #kind: DiscontentKind;

  constructor(
    city: City,
    kind: DiscontentKind,
    demand: typeof CityImprovement | null
  ) {
    super(city);

    this.#demand = demand;
    this.#kind = kind;
  }

  demand(): typeof CityImprovement | null {
    return this.#demand;
  }

  kind(): DiscontentKind {
    return this.#kind;
  }
}

/**
 * Instead of the unrest: the citizens admire a happier city of another civilization, `admired()`, and the city goes
 *  over to that city's player (civ-clone/web-renderer#123).
 */
export class Defection extends Disaster {
  #admired: City;

  constructor(city: City, admired: City) {
    super(city);

    this.#admired = admired;
  }

  admired(): City {
    return this.#admired;
  }
}
