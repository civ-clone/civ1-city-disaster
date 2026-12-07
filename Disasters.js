"use strict";
var __classPrivateFieldSet = (this && this.__classPrivateFieldSet) || function (receiver, state, value, kind, f) {
    if (kind === "m") throw new TypeError("Private method is not writable");
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
    return (kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value)), value;
};
var __classPrivateFieldGet = (this && this.__classPrivateFieldGet) || function (receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
};
var _Disaster_city, _Destruction_improvement, _Depopulation_lost, _Discontent_demand, _Discontent_kind, _Defection_admired;
Object.defineProperty(exports, "__esModule", { value: true });
exports.Defection = exports.Discontent = exports.DISCONTENT_KINDS = exports.Pirates = exports.Fire = exports.Famine = exports.Volcano = exports.Flood = exports.Plague = exports.Earthquake = exports.Depopulation = exports.Destruction = exports.Disaster = void 0;
/**
 * What struck a city (civ-clone/web-renderer#150): the cause of any population it loses (`CityGrowth.shrink`), and what
 *  `city:disaster` carries for the notice.
 */
class Disaster {
    constructor(city) {
        _Disaster_city.set(this, void 0);
        __classPrivateFieldSet(this, _Disaster_city, city, "f");
    }
    city() {
        return __classPrivateFieldGet(this, _Disaster_city, "f");
    }
}
exports.Disaster = Disaster;
_Disaster_city = new WeakMap();
/** A disaster that destroys one of the city's improvements. */
class Destruction extends Disaster {
    constructor(city, improvement) {
        super(city);
        _Destruction_improvement.set(this, void 0);
        __classPrivateFieldSet(this, _Destruction_improvement, improvement, "f");
    }
    improvement() {
        return __classPrivateFieldGet(this, _Destruction_improvement, "f");
    }
}
exports.Destruction = Destruction;
_Destruction_improvement = new WeakMap();
/** A disaster that kills some of the city's citizens. */
class Depopulation extends Disaster {
    constructor(city, lost) {
        super(city);
        _Depopulation_lost.set(this, void 0);
        __classPrivateFieldSet(this, _Depopulation_lost, lost, "f");
    }
    /** How many citizens it killed. */
    lost() {
        return __classPrivateFieldGet(this, _Depopulation_lost, "f");
    }
}
exports.Depopulation = Depopulation;
_Depopulation_lost = new WeakMap();
/** Near Hills: an improvement destroyed. */
class Earthquake extends Destruction {
}
exports.Earthquake = Earthquake;
/** With no Aqueduct, before Medicine: a quarter of the citizens die. */
class Plague extends Depopulation {
}
exports.Plague = Plague;
/** Beside a River, with no City Walls: a quarter of the citizens drown. */
class Flood extends Depopulation {
}
exports.Flood = Flood;
/** Near Mountains, with no Temple: a third of the citizens die. */
class Volcano extends Depopulation {
}
exports.Volcano = Volcano;
/** With no Granary: the food store is lost, and a third of the citizens starve. */
class Famine extends Depopulation {
}
exports.Famine = Famine;
/** With no Aqueduct: an improvement burns down. */
class Fire extends Destruction {
}
exports.Fire = Fire;
/** On the coast, with no Barracks: the food store and the production box are plundered. */
class Pirates extends Disaster {
}
exports.Pirates = Pirates;
exports.DISCONTENT_KINDS = [
    'riot',
    'corruption',
    'scandal',
];
/**
 * With more unhappy citizens than happy ones: the food store and the production box are lost, and the citizens demand
 *  an improvement, or lower taxes when `demand()` is `null`.
 */
class Discontent extends Disaster {
    constructor(city, kind, demand) {
        super(city);
        _Discontent_demand.set(this, void 0);
        _Discontent_kind.set(this, void 0);
        __classPrivateFieldSet(this, _Discontent_demand, demand, "f");
        __classPrivateFieldSet(this, _Discontent_kind, kind, "f");
    }
    demand() {
        return __classPrivateFieldGet(this, _Discontent_demand, "f");
    }
    kind() {
        return __classPrivateFieldGet(this, _Discontent_kind, "f");
    }
}
exports.Discontent = Discontent;
_Discontent_demand = new WeakMap(), _Discontent_kind = new WeakMap();
/**
 * Instead of the unrest: the citizens admire a happier city of another civilization, `admired()`, and the city goes
 *  over to that city's player (civ-clone/web-renderer#123).
 */
class Defection extends Disaster {
    constructor(city, admired) {
        super(city);
        _Defection_admired.set(this, void 0);
        __classPrivateFieldSet(this, _Defection_admired, admired, "f");
    }
    admired() {
        return __classPrivateFieldGet(this, _Defection_admired, "f");
    }
}
exports.Defection = Defection;
_Defection_admired = new WeakMap();
//# sourceMappingURL=Disasters.js.map