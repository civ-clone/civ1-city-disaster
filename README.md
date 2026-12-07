# civ1-city-disaster

Civilization I's random city disasters (civ-clone/web-renderer#150): earthquake, plague, flood, volcano, famine, fire, pirates and riots, each prevented by its own city improvement, as in v474.05.

A city struck by riots may then go over to another civilization, when its citizens admire a happier city of theirs (civ-clone/web-renderer#123): after the riot's own `city:disaster` it tells another with a `Defection`, is captured with civ1-unit's `Revolt` as the cause, and then tells `city:incited`, as a city a Diplomat incites does.
