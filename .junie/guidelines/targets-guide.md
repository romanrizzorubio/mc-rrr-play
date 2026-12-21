# Guía de Objetivos (Skill)

Esta guía describe los selectores de objetivo disponibles para las capacidades y los efectos del motor.

## Fuente de verdad

- Usa constantes `TARGET_*` importadas desde `mc-shared`; no escribas sus strings directamente en los módulos de catálogo JavaScript.
- En cualquier campo llamado `target`, incluidos `params.target`, `limit.target` y `maximum.target`, usa una constante `TARGET_*`; no uses directamente constantes `PLACE_*`, `TIME_*` ni de otros espacios de nombres. Define el ámbito de `limit` y `maximum` con `target`, nunca con `time`. Si falta la constante `TARGET_*`, defínela en `mc-shared/constants/targets.js` como alias de la constante existente correspondiente.
- Los `params.target` de capacidades y efectos requieren un resolver en `targetMap`. `limit.target` y `maximum.target` son metadatos de ámbito y no requieren resolver; `limit` se aplica a la instancia de su capacidad y `maximum` agrupa todas las cartas con el mismo nombre.
- Las constantes declaradas en `packages/core/mc-shared/constants/targets.js` no son necesariamente selectores resolubles. El motor solo reconoce como `params.target` los valores registrados en `targetMap`, compuesto en `packages/back/mc-back/src/targets/index.js`.
- Cada resolver devuelve una lista de candidatos. Un resultado vacío significa que no hay objetivo disponible.
- El selector define el alcance de candidatos por tipo de carta, zona, control o relación; `condition` filtra ese resultado por nombre y otras características. Para buscar una carta por su nombre impreso exacto en ubicaciones conocidas, usa `TARGET_BY_TITLE` con `title` y una lista explícita de `locations`; `title` también aplica la prioridad referencial, así que no repitas el mismo nombre en `condition.name`. Usa `condition` solo para filtros adicionales. No prefiltre esa búsqueda con un selector de tipo como `TARGET_MINION`. `TARGET_CARD` solo resuelve la carta presente en el contexto y no busca por nombre. Reserva `TARGET_CONDITION_CARD` para búsquedas genéricas por condición cuyo alcance de tipos o ubicaciones no pueda representarse con un selector más estrecho o con `TARGET_BY_TITLE`.
- Todos los selectores resolubles deben aplicar la `condition` configurada a sus candidatos, incluido `TARGET_VILLAIN`. Mantén en `condition` los filtros de nombre, atributos y demás requisitos para que se evalúen junto con el selector.
- En escenarios con zonas separadas, los planes secundarios revelados o puestos en juego pertenecen a la zona del jugador que resuelve la entrada, no a la zona central del controlador del escenario. Las caras del Plan principal heredan la zona de su carta principal; solo su cara activa está en juego. La Crisis y los objetivos de intervención se calculan en esa zona.
- En escenarios con zonas separadas, los objetivos de Villano, enemigo, esbirro y plan, los cálculos de sus colecciones y los defensores ofrecidos durante un ataque se limitan a la zona del jugador afectado. Una zona general visible no convierte su Villano en objetivo de otra zona.
- Las validaciones de las capacidades constantes se aplican a cada candidato antes de mostrar o resolver objetivos, incluidos los objetivos múltiples y preseleccionados. Se consultan tanto las validaciones de la propia carta objetivo como las de capacidades constantes de cartas en juego; así, una carta fuente puede prohibir que otras cartas sean objetivos mientras permanezca en juego. `EFFECT_CANNOT_TARGET` puede filtrar por tipo/categoría de efecto, presencia de cartas en juego y propiedades de la carta objetivo.
- `TARGET_CARD` es la carta recibida en el contexto de resolución; `TARGET_TRIGGERED_CARD` es la carta del evento que activó la capacidad; `TARGET_THIS` es `ability.card`. No son intercambiables.
- `TARGET_PARENT` usa los candidatos resueltos por el efecto compuesto que contiene al efecto actual. Úsalo en los efectos hijos cuando comparten el objetivo definido por el grupo; el contexto se conserva al calcular objetivos de arrastre y al atravesar efectos anidados. Si se amplía a otro wrapper compuesto, pásale los candidatos validados del padre y haz que sus hijos usen esta misma referencia, en lugar de duplicar el selector.
- Si `params.target` se omite, `Effect` usa `TARGET_YOU`.
- Un array en `target` combina los resultados de sus selectores; no encadena selectores ni significa “elige la carta superior”.

## Selección de uno o varios candidatos

Que un selector devuelva varios candidatos no significa que el efecto se aplique a todos:

- Si devuelve cero, no hay objetivo válido.
- Si devuelve uno, el motor lo selecciona directamente.
- Si devuelve varios, normalmente se muestra el diálogo de selección de objetivo.
- En objetivos de doble cara, el diálogo devuelve el `id` del lado mostrado y su `parentId`; la selección se resuelve contra el candidato de la partida usando el ID directo o el ID del padre.
- `ValidTarget.isAllTarget()` identifica los selectores `TARGET_ALL_*` que resuelven todos los candidatos válidos sin pedir una selección.
- Usa `multipleTarget: true` para que una habilidad pueda seleccionar varios objetivos y no preseleccione uno antes de pagar costes. Limita la selección con `selectCount`, `selectUpTo` o un recuento dinámico; `selectUpTo` permite elegir entre 1 y el máximo indicado, y la confirmación permanece deshabilitada hasta elegir al menos un objetivo. Si no hay objetivos disponibles o el máximo es 0, la capacidad no puede ejecutarse. Sin un recuento explícito, sigue eligiendo un solo objetivo. Para afectar a todos los candidatos que cumplen los requisitos, usa un selector `TARGET_ALL_*` con `condition`, o un selector de grupo específico como `TARGET_ALL_ENGAGED_MINIONS`; no uses `multipleTarget` como sustituto de "todos".

Que un selector devuelva una colección de candidatos no significa por sí solo que el efecto se aplique a todos.

Todos los selectores resolubles `TARGET_ALL_*` aplican el efecto al conjunto completo que cumpla `condition`, sin elegir uno. Sus equivalentes `ANY` o singulares (`TARGET_CHARACTER`, `TARGET_ENEMY`, `TARGET_MINION`, `TARGET_SCHEME`, `TARGET_SIDE_SCHEME`, `TARGET_ALLY_YOU_CONTROL`, etc.) seleccionan uno del conjunto filtrado. Una condición puede combinar propiedades, rutas, negaciones y alternativas OR; las condiciones agregadas conservan los empates después de comprobar la elegibilidad. `selectCount` o `selectUpTo` explícitos permiten elegir un subconjunto cuando el texto lo indique.

`condition.sharedTraitsWith` restringe los candidatos a los que comparten al menos un rasgo efectivo con el objetivo indicado por un selector `TARGET_*` o una lista de selectores. Se aplica al filtrar objetivos de costes y efectos, después de resolver el selector principal; puede combinarse con otras propiedades de `condition`. Los rasgos efectivos incluyen cambios otorgados por capacidades, no solo los rasgos impresos.

`TARGET_ALLY` significa un aliado, no un grupo `ALL`; es el alias de `TARGET_ALLY_YOU_CONTROL`. Ambos selectores de aliados controlados, singular y plural, usan el controlador de la fuente cuando existe. `TARGET_ANY`, empleado como comodín de recursos, no es un selector de objetivos registrado en `targetMap`.

Para resolver un efecto individualmente por cada candidato, usa `EFFECT_FOR_EACH` con `target` y, cuando corresponda, `condition`. Este efecto filtra los candidatos y conserva el orden del selector y el contexto del candidato actual. Si `target` es `TARGET_ALL_PLAYERS`, las iteraciones siguen el orden de turno desde `match.initialPlayer`.

`TARGET_ALL_PLAYERS` aplica el efecto a todos los jugadores que cumplan `condition`, sin elegir un beneficiario. `TARGET_ANY_PLAYER` parte de ese mismo total filtrado, pero elige uno (automáticamente si solo queda uno). Ambos admiten condiciones sobre propiedades del jugador o rutas de su superhéroe, condiciones negativas y condiciones agregadas de selección. En escenarios con zonas de juego separadas, ambos selectores se limitan a los jugadores de la zona del jugador que inicia el efecto, incluso si la capacidad procede de una carta de la zona común del escenario o tiene `globalScope: true`. La excepción son `TARGET_INITIAL_PLAYER` y `TARGET_INITIAL_PLAYER_SUPERHERO`, que siempre resuelven al jugador inicial y su superhéroe, independientemente de la zona. Un robo para todos se configura directamente como `EFFECT_DRAW_CARD` con `target: TARGET_ALL_PLAYERS`; no necesita `EFFECT_FOR_EACH`. Reserva este último para composiciones que deban ejecutarse con un contexto distinto por jugador, como búsquedas o elecciones independientes.

`maximum.condition` permite que un máximo por jugador abarque cartas distintas que cumplan la misma condición; al jugar una carta, se comprueba tanto contra las cartas que ya controla el jugador como contra los máximos activos de esas cartas. Por ejemplo, `maximum: {count: 1, target: TARGET_PLAYER, condition: {traits: TRAIT_GROUP}}` limita a una carta con el rasgo Grupo, aunque sus nombres sean distintos.

Cuando una habilidad de carta identifica un objetivo por `condition.name` o `condition['card.name']`, el motor aplica automáticamente la regla de referencia a los candidatos válidos: primero la propia carta fuente, después las cartas asociadas al mismo superhéroe/conjunto y, por último, las cartas de la misma categoría que la fuente (jugador o encuentro). Solo permanecen las coincidencias del nivel más alto disponible, y se conservan todas las coincidencias de ese nivel. El conjunto asociado se obtiene de la carta fuente y su superhéroe, o del conjunto impreso para una fuente de encuentro; no lo repitas en la condición de la carta. En escenarios con zonas separadas, las coincidencias de la carta fuente y de su conjunto asociado también pueden resolverse en otras zonas; el nivel de categoría conserva el alcance normal del selector. Esta prioridad también se comprueba al validar objetivos preseleccionados.

Al resolver el objetivo de vinculación de un Accesorio, la carta que se está vinculando es la referencia para una condición `name`. No uses la carta o capacidad que inició la revelación como referencia; el motor conserva esta referencia al validar y seleccionar el objetivo.

Si un Accesorio debe vincularse a un superhéroe nombrado incluso fuera de la zona del jugador que lo revela, configura su destino con `TARGET_SOURCE`, `source: 'match.players.*.superhero'` y una condición `mainName`; el comodín incluye a los superhéroes de todas las zonas.

Si un efecto compuesto y varios hijos comparten el mismo selector, define el `target` y su condición en el efecto compuesto y configura `TARGET_PARENT` en esos hijos. Así comparten exactamente la selección validada del efecto principal, en vez de calcular cada uno una lista independiente. `TARGET_PARENT` también aplica la `condition` propia del efecto hijo a los candidatos heredados, lo que permite restringir una opción sin pedir otro objetivo.

## Selectores resolubles

### Básicos (`targets/basic.js`)

| Constante | Candidatos |
| :--- | :--- |
| `TARGET_ACTIVATION` | La activación actual. |
| `TARGET_CARD` | La carta de `params.card`. |
| `TARGET_EFFECT` | El efecto de `params.effect`. |
| `TARGET_EFFECT_PLAY_CARD` | El efecto de jugar una carta (`params.playCardEffect`). |
| `TARGET_INITIAL_PLAYER` | El jugador inicial de la partida, independientemente de la zona del jugador que inicia el efecto. |
| `TARGET_INITIAL_PLAYER_SUPERHERO` | El superhéroe del jugador inicial, en cualquiera de sus identidades e independientemente de la zona del jugador que inicia el efecto. |
| `TARGET_PARENT` | Los objetivos validados por el efecto compuesto superior. |
| `TARGET_PLAYER` | El jugador actual. |
| `TARGET_ROUND` | La ronda actual. |
| `TARGET_SCENARIO` | El escenario de la partida. |
| `TARGET_SOURCE` | El valor resuelto desde `params.source` como ruta sobre el contexto. La ruta puede producir un candidato o una colección; si se configura `condition`, solo devuelve los elementos que la cumplen. |
| `TARGET_THIS` | La carta de la capacidad: `ability.card`. |
| `TARGET_TRIGGERED_CARD` | La carta del evento que activó la capacidad, aunque `params.card` se reemplace por la carta que la posee. |
| `TARGET_TRIGGERED_TARGET` | El objetivo concreto del evento (`params.triggeredTarget`), conservado por el disparador; permite afectar al personaje que realmente sufrió daño, incluido el daño sobrante de Brutalidad. |
| `TARGET_YOU` | El jugador actual. |

### Grupos (`targets/groups.js`)

| Constante | Candidatos |
| :--- | :--- |
| `TARGET_ALL_CARDS` | Las cartas recibidas en `params.cards`. |
| `TARGET_ALL_ALLIES` | Todos los aliados en juego, controlados por cualquier jugador. |
| `TARGET_ALL_CHARACTERS` | Enemigos y personajes amigos de la partida. |
| `TARGET_ALL_ENEMIES` | Todos los enemigos. |
| `TARGET_ALL_FRIENDLY_CHARACTERS` | Los personajes amigos de todos los jugadores: superhéroes en su forma actual (héroe o alter ego) y aliados. |
| `TARGET_FRIENDLY_CHARACTER` | Un personaje amigo elegido entre los personajes de todos los jugadores. |
| `TARGET_ALL_HEROES` | Los jugadores de la zona del jugador que inicia el efecto cuyo superhéroe esté en forma de héroe; devuelve jugadores, no las cartas de héroe. |
| `TARGET_ALL_SUPERHEROES` | Los superhéroes (ambas identidades) de todos los jugadores de la zona del jugador que inicia el efecto; devuelve las cartas de superhéroe y resuelve todos los objetivos. |
| `TARGET_ALL_HEROES_ALLIES` | Los superhéroes en forma de héroe y los aliados de los jugadores de la zona del jugador que inicia el efecto. |
| `TARGET_ALL_PLAYERS` | Los jugadores de la zona del jugador que inicia el efecto que cumplen `condition`; resuelve todos sin selección. |
| `TARGET_PLAYER_FEWEST_MINIONS` | Los jugadores no derrotados de la zona del jugador que inicia el efecto que están enfrentados con el menor número de esbirros; devuelve todos los empatados. |
| `TARGET_PLAYER_LOWEST_HERO_LIFE` | Los jugadores de la zona del jugador que inicia el efecto en identidad de héroe cuyo superhéroe tenga la menor Vida restante; devuelve todos los empatados. |
| `TARGET_ALL_SIDE_SCHEMES` | Todos los planes secundarios; resuelve todos los resultados. |
| `TARGET_ENVIRONMENT` | Los entornos en juego en la zona del escenario; selecciona uno si hay varios. |
| `TARGET_SELECTED_PLAYER_CHARACTERS` | Los personajes controlados por el jugador elegido previamente con `TARGET_ANY_PLAYER` dentro de una cadena de efectos, si ese jugador está en la misma zona. |
| `TARGET_CHARACTER` | Todos los personajes. |
| `TARGET_ENEMY` | Todos los enemigos. |
| `TARGET_HERO` | Los lados de héroe de todos los jugadores que estén en forma de héroe; selecciona uno si hay varios. Úsalo cuando la condición deba leer los atributos de la carta de héroe. |
| `TARGET_YOUR_HERO` | El lado héroe del jugador actual, solo si está en forma de héroe. |
| `TARGET_MINION` | Todos los esbirros; selecciona uno si hay varios. |
| `TARGET_ALL_MINIONS` | Todos los esbirros; resuelve todos los resultados sin selección. |
| `TARGET_VILLAIN` | El Villano activo para cartas de Encuentro; en escenarios con pistas compartidas, las cartas de jugador permiten elegir entre los Villanos actualmente en juego. Se filtra por `condition` cuando se configure. |

### Cartas del jugador (`targets/player-controlled.js`)

| Constante | Candidatos |
| :--- | :--- |
| `TARGET_ALLY` | Los aliados del jugador actual. |
| `TARGET_ALLY_YOU_CONTROL` | Un aliado elegido entre los que controla el jugador actual. |
| `TARGET_ALL_ENGAGED_MINIONS` | Los esbirros enfrentados a `targetPlayer` cuando un efecto compuesto ha elegido un jugador; si no, los enfrentados al jugador actual. |
| `TARGET_ALL_ALLIES_YOU_CONTROL` | Todos los aliados controlados por el jugador actual. |
| `TARGET_ALL_CHARACTERS_YOU_CONTROL` | El superhéroe y los aliados controlados por el jugador actual. |
| `TARGET_ANY_CHARACTER_YOU_CONTROL` | Un personaje elegido entre el superhéroe y los aliados controlados por el jugador actual. |
| `TARGET_SUPPORT_YOU_CONTROL` | Los apoyos que controla el jugador actual. |
| `TARGET_ALL_UPGRADES_YOU_CONTROL` | Todas las mejoras que controla el jugador actual. |
| `TARGET_UPGRADE_YOU_CONTROL` | Las mejoras que controla el jugador actual. |
| `TARGET_UPGRADE_ATTACHED_TO_YOUR_SUPERHERO` | Las mejoras que controla el jugador actual y que están vinculadas a su superhéroe. Incluye las mejoras de su zona de juego sin vínculo físico y las vinculadas a cualquiera de sus identidades; excluye las vinculadas a aliados u otras cartas. |

`TARGET_ALL_CHARACTERS`, `TARGET_ALL_FRIENDLY_CHARACTERS`, `TARGET_FRIENDLY_CHARACTER`, `TARGET_ALL_CHARACTERS_YOU_CONTROL`, `TARGET_ANY_CHARACTER_YOU_CONTROL`, `TARGET_UPGRADE_YOU_CONTROL` y `TARGET_ALL_UPGRADES_YOU_CONTROL` aplican `condition` a sus candidatos cuando se especifica. `TARGET_FRIENDLY_CHARACTER` y `TARGET_ALL_FRIENDLY_CHARACTERS` comparten los personajes amigos de todos los jugadores; el primero selecciona uno y el segundo resuelve todos. `TARGET_ANY_CHARACTER_YOU_CONTROL` queda limitado al superhéroe y los aliados del jugador actual. Al comprobar objetivos de un evento (`playCardEffect`), los selectores de personajes comparan `condition.name` solo con el nombre de la representación activa en juego; no coinciden con `mainName` ni convierten una cara inactiva en objetivo. Otros personajes en juego con ese nombre siguen siendo candidatos, sujetos a la regla de referencia. Fuera de la comprobación de objetivos de evento, los selectores globales también pueden resolver el lado nombrado a través de `mainName`, por ejemplo para una modificación persistente ligada a ese lado.

`TARGET_UPGRADE_YOU_CONTROL` no implica que una mejora esté vinculada al superhéroe. Para cartas que exigen una mejora vinculada al superhéroe propio, usa `TARGET_UPGRADE_ATTACHED_TO_YOUR_SUPERHERO`; las mejoras vinculadas a aliados u otras cartas no son candidatas. Las mejoras de la zona de juego sin un vínculo físico se consideran una extensión del superhéroe en cualquiera de sus identidades.

### Condiciones agregadas durante la selección

Además de las condiciones que filtran cada candidato, `condition` puede limitar la lista ya resuelta por un selector usando `{operator: 'max'}` o `{operator: 'min'}` en una propiedad numérica del objetivo. Primero se aplican las restricciones de elegibilidad del efecto y luego se conservan los candidatos empatados en el máximo o mínimo. Si la propiedad no existe o es `null`, `max` usa 0 y `min` usa el mayor entero seguro; configura `defaultValue` para otro valor, como `cost: {operator: 'max', defaultValue: 0}` para costes impresos ausentes.

```javascript
condition: {
    traits: TRAIT_PREPARATION,
    cost: {operator: 'max', defaultValue: 0},
}
```

Usa una condición agregada para elegir candidatos según el valor mínimo o máximo de una propiedad numérica; por ejemplo, `attack: {operator: 'min'}` y `scheme: {operator: 'max'}` seleccionan los enemigos con menor ATQ y mayor PLA, conservando los empates. `TARGET_MINION` también puede comparar la Vida restante (`life`), los puntos de Vida del lado activo (`currentSide.hitPoints`) o la Vida impresa (`currentSide.card.hitPoints`). La agregación se calcula después de filtrar los candidatos no elegibles.

```javascript
target: TARGET_MINION,
condition: {
    life: {operator: 'max'},
}
```

### Personajes mencionados por nombre

Si el texto nombra al personaje que recibe una bonificación o palabra clave, filtra los candidatos por ese nombre/identidad; no infieras que es el héroe del jugador que controla la carta. Usa el `name` del lado activo cuando el efecto solo corresponda a esa forma y `mainName` cuando deba seguir al mismo superhéroe al cambiar entre héroe y alter ego. Para bonificaciones numéricas calculadas, condiciona el trigger admitido por el colector al `name` de `effect.selectedTarget`.

### Estado y lados de cartas (`targets/card-state.js`)

| Constante | Candidatos |
| :--- | :--- |
| `TARGET_ALTEREGO` | El jugador actual si está en forma de alter ego; en caso contrario, ninguno. |
| `TARGET_ALTEREGO_SIDE` | Los lados de alter ego de `params.card`. |
| `TARGET_ATTACHED` | La carta a la que está vinculada `ability.card`, si la hay. |
| `TARGET_ENGAGED` | El enemigo enfrentado a `params.card`. |
| `TARGET_ENGAGED_HERO` | El jugador enfrentado a `params.card`, solo si está en forma de héroe; devuelve ninguno si está en forma de alter ego. |
| `TARGET_HERO_SIDE` | Los lados de héroe de `params.card`. |
| `TARGET_OUTSIDE_NEMESIS` | Las cartas de archienemigo apartadas del juego del jugador actual. |
| `TARGET_SIDE` | Los otros lados de `params.card`, excluyendo el lado actual. |
| `TARGET_YOUR_SUPERHERO` | El superhéroe del jugador actual. |

### Objetivos en modificadores numéricos

En modificadores persistentes del personaje, usa `TARGET_YOUR_SUPERHERO` para ambas identidades del jugador actual, `TARGET_YOUR_HERO` para su lado héroe, `TARGET_HERO` para el lado héroe de cualquier jugador y `TARGET_ALTEREGO` para el alter ego del jugador actual. En cambio, `EFFECT_MODIFY_ATTACK_VALUE`, `EFFECT_MODIFY_THWART_VALUE` y `EFFECT_MODIFY_DEFENSE_VALUE` modifican un cálculo bajo demanda: configura `target: TARGET_EFFECT` para apuntar al colector en `params.effect`, que contiene `selectedTarget` y el acumulador `modifyAttack`, `modifyThwart` o `modifyDefense`. El trigger del colector determina cuándo aplica el cambio; no uses `TARGET_HERO` para apuntar al acumulador. Consulta la [guía de efectos](./effects-guide.md) para el flujo completo.

### Partida y encuentros (`targets/encounter.js`)

| Constante | Candidatos |
| :--- | :--- |
| `TARGET_ATTACKED` | El personaje atacado por el ataque actual, incluido el defensor elegido, solo si sigue en juego. Si se derrota una etapa del villano y la siguiente tiene el mismo título, apunta a la etapa activa nueva; si el objetivo queda fuera del juego sin reemplazo por una etapa del mismo villano, no devuelve candidatos. (La función auxiliar está en `utils/target-utils.js`.) |
| `TARGET_ATTACKER` | El personaje que inició el ataque actual, tomado de `attack.character`; no devuelve candidatos si el contexto no contiene un atacante. `TRIGGER_CHARACTER_TAKES_DAMAGE` aporta este contexto cuando el daño efectivo proviene de un ataque. |
| `TARGET_ALL_SCHEMES` | Todos los planes en juego, incluidos el principal y los secundarios. |
| `TARGET_CONDITION_CARD` | Las cartas de la partida que cumplen `condition`. |
| `TARGET_MAIN_SCHEME` | El plan principal. |
| `TARGET_ENEMY_HIGHEST_PRINTED_HP` | Los enemigos elegibles (Villano y esbirros) con el mayor valor impreso de Vida; puede devolver varios si hay empate. |
| `TARGET_SIDE_SCHEME` | Los planes secundarios; selecciona uno si hay varios. |
| `TARGET_SCHEME` | Los planes de la partida. |

### Mazos y descartes (`targets/deck.js`)

| Constante | Candidatos |
| :--- | :--- |
| `TARGET_ALL_DECKS` | El mazo de encuentros y el mazo de cada jugador, incluidos los vacíos; resuelve todos los que cumplen `condition`. La elegibilidad específica, como tener una carta superior que mirar, la comprueba el efecto. |
| `TARGET_ANY_DECK` | El mismo conjunto de mazos filtrado por `condition`, para elegir uno. Úsalo para mirar la carta superior de un mazo elegido, como la acción de Jessica Drew. |
| `TARGET_ENCOUNTER_DECK` | El mazo de encuentros como objeto de mazo. |
| `TARGET_ENCOUNTER_DECK_CARDS` | Las cartas del mazo de encuentros. |
| `TARGET_ENCOUNTER_DISCARD` | Las cartas del descarte de encuentros. |
| `TARGET_PLAYER_DISCARD` | Las cartas del descarte del jugador actual. |
| `TARGET_PLAYER_EXTRA_DECK` | El mazo auxiliar del jugador actual identificado por `effect.deckId`. |
| `TARGET_PLAYER_EXTRA_DECK_DISCARD` | Las cartas del descarte del mazo auxiliar del jugador actual identificado por `effect.deckId`. |
| `TARGET_ANY_PLAYER` | Los jugadores de la zona del jugador que inicia el efecto que cumplen `condition`, para seleccionar uno cuando corresponda. |

### Selector especial (`targets/special.js`)

| Constante | Candidatos |
| :--- | :--- |
| `TARGET_BY_TITLE` | Las cartas cuyo nombre coincide con `effect.title` y están en las ubicaciones indicadas por `effect.locations`; usa `effect.title` para la prioridad referencial. Si una carta está representada por un lado, devuelve su carta padre y elimina duplicados. |

Para usarlo, configura `title` y una lista no vacía `locations` en los parámetros del efecto. No busca en ninguna ubicación implícita. `name` no configura `effect.title` y no sirve para este selector. `title` limita los candidatos por nombre y activa la prioridad referencial; usa `condition` solo para filtros adicionales.

| Ubicación | Cartas consultadas |
| :--- | :--- |
| `PLACE_IN_PLAY` | Las cartas de las zonas de juego, planes y personajes de la partida. |
| `PLACE_SCENARIO_ZONE` | Las cartas de la zona del escenario, sus planes y el villano. |
| `PLACE_DECK` | Las cartas del mazo del jugador actual. |
| `PLACE_DISCARD_PILE` | Las cartas del descarte del jugador actual. |
| `PLACE_HAND` | Las cartas de la mano del jugador actual. |
| `PLACE_ENCOUNTER_DECK_CARDS` | Las cartas del mazo de encuentros. |
| `PLACE_ENCOUNTER_DISCARD` | Las cartas del descarte de encuentros. |
| `PLACE_PLAYER_ENCOUNTERS` | Las cartas de encuentro asignadas al jugador actual. |
| `PLACE_OUTSIDE_NEMESIS` | Las cartas de archienemigo apartadas del juego del jugador actual. |
| `PLACE_ASIDE_MATCH` | Las cartas apartadas por el escenario. |

```javascript
effect: {
    type: EFFECT_PLACE_THREAT,
    params: {
        target: TARGET_BY_TITLE,
        title: 'Legiones de Hydra',
        locations: [PLACE_SCENARIO_ZONE],
        threat: 2,
    }
}
```

## Posiciones de carta

`TARGET_TOP_CARD` no está registrado en `targetMap` y no debe usarse directamente como `params.target`. `GenerateResourcesFromCardEffect` lo acepta como `params.position` para seleccionar el último candidato del objetivo. Por ejemplo, para usar la carta superior del descarte como fuente de recursos:

```javascript
effect: {
    type: EFFECT_GENERATE_RESOURCES_FROM_CARD,
    params: {
        target: TARGET_PLAYER_DISCARD,
        position: TARGET_TOP_CARD,
    },
}
```

Los mazos auxiliares de jugador usan `TARGET_PLAYER_EXTRA_DECK` como `params.target` y `position: TARGET_TOP_CARD` cuando el efecto necesita seleccionar su carta superior.

`Deck.getDiscardTop()` devuelve `discardPile[discardPile.length - 1]`. `Deck.discard()` agrega una carta al final (o concatena al final el orden elegido cuando descarta varias), por lo que la última carta del array es la superior del descarte.

## Constantes sin resolver como `params.target`

Las siguientes constantes están declaradas en `mc-shared`, pero no tienen un resolver en `targetMap`. No las uses directamente como `params.target` hasta implementar y registrar su resolver:

`TARGET_ANY`, `TARGET_ATTACK_UNDEFENDED`, `TARGET_HAND_RANDOM`, `TARGET_IDENTITY`, `TARGET_OWNER`, `TARGET_RANDOM` y `TARGET_TREACHERY`.

`TARGET_DECK` tampoco tiene resolver: es un alias de `PLACE_DECK` para identificar el ámbito de mazo en `maximum.target`, no es un selector para `params.target`. `TARGET_PHASE` es un alias de `TIME_PHASE` para el ámbito de fase en `limit.target`/`maximum.target`, no un selector de efecto. `TARGET_ROUND` es un selector resoluble y también identifica el límite de una ronda; se define como alias de `TIME_ROUND` para que el cierre de ronda retire ese límite.

Algunas pueden tener significado en otros campos o condiciones. `TARGET_TOP_CARD` es la excepción documentada arriba: es un selector de posición para `GenerateResourcesFromCardEffect`, no un target general.

## Añadir un selector

1. Añade una constante estable `TARGET_*` en `packages/core/mc-shared/constants/targets.js`.
2. Implementa su resolver en el módulo apropiado de `packages/back/mc-back/src/targets/` y comprueba que devuelve una lista de candidatos.
3. Si debe resolver todos los candidatos, verifica si hace falta añadirlo a `ValidTarget.isMultipleTarget()`; no lo deduzcas únicamente por el nombre de la constante.
4. Documenta el selector aquí y úsalo en los catálogos mediante la constante importada de `mc-shared`.
