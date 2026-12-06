import { DisasterDependencies } from '../../lib/dependencies';
import CityDisaster from '../CityDisaster';
/**
 * Each of v474.05's disasters (civd `CITY.C` ~228 `city_disaster`, civ-clone/web-renderer#150), by the roll of 0 to 9
 *  that `Rules/Turn/start` makes. Each strikes only where its conditions hold; otherwise the roll does nothing. Each
 *  that strikes tells the client (`city:disaster`, with the city and the `Disaster`).
 *
 * The population disasters need the city's player to know the advance its preventing improvement needs, so that it
 *  could have built it, and to lack the improvement. Their losses come off a city of 5 or more, so always at least 1.
 */
export declare const getRules: (
  dependencies?: DisasterDependencies
) => CityDisaster[];
export default getRules;
