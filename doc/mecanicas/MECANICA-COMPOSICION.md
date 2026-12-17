# Mecánica — Composición de ejército (TOW)

> Implementada en `packages/shared/src/composicion.ts` (`validarLista`). La usan la app, mientras se
> arma la lista, y el server, al guardarla. Los textos de cada problema están en
> `apps/web/src/lib/problemas-de-lista.ts`.

## De dónde salen las reglas

Cada ejército tiene en el reglamento su lista de composición (`*-army-list`). `scripts/parse-listas.ts`
la convierte en datos, y el seed la guarda en la tabla `army_lists`. Son 17 ejércitos. Los Ejércitos de
Infamia y los aliados no están.

## Categorías

Los porcentajes se calculan sobre los **puntos acordados para la partida**, no sobre lo gastado.

| Categoría | Límite habitual |
|---|---|
| Personajes | hasta 50 % |
| Básicas | 25 % o más |
| Especiales | hasta 50 % |
| Singulares | hasta 25 % |
| Mercenarios | hasta 20 % |

"Señores" y "Héroes" son de otras ediciones. Las listas guardadas con esas categorías se leen como
personajes.

## Lo que se controla

- No pasarse de los puntos acordados.
- Un General: el personaje con más Liderazgo. Si hay empate, elige el jugador. Quien tiene la regla
  *Loner* no puede serlo.
- Tres unidades además de los personajes, sin contar enjambres, bestias ni máquinas de guerra.
- Máximos y mínimos de cada entrada, incluidos "por cada 1.000 puntos" y "por cada X elegido".
- Unidades que dependen del General o de que otra esté en la lista.
- Personajes con nombre: una sola vez.
- Tamaño de la unidad, opciones obligatorias y opciones limitadas a cierta cantidad de unidades.
- Objetos: puntos y cantidad que permite cada unidad. Cada objeto mágico, una vez por ejército, salvo
  los marcados como extremadamente comunes.

## Lo que controla el jugador

- 26 entradas traen una condición que el lector no pudo interpretar (`aRevisar`). La app avisa y
  enlaza la lista del ejército; no las da por cumplidas ni por violadas.
- Restricciones escritas en el texto de un objeto ("sólo modelos a pie").
- Reglas propias de las runas enanas.
- Las opciones que se pagan por tripulante o por frasco se cuentan una sola vez.
