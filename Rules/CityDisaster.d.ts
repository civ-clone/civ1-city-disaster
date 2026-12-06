import City from '@civ-clone/core-city/City';
import Rule from '@civ-clone/core-rule/Rule';
/** A disaster for `city`, by v474.05's roll of 0 to 9 (civd `CITY.C` ~246 `switch (rand_scaled(10))`). */
export declare class CityDisaster extends Rule<[City, number], void> {}
export default CityDisaster;
