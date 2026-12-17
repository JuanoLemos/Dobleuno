/**
 * Dudas reales de jugadores de The Old World, para practicar con el oráculo.
 *
 * Salen de temas de foros, reescritas con palabras propias. `origen` es el tema
 * donde apareció la duda, no la fuente de la respuesta: `respuesta` se escribió
 * leyendo la regla en el corpus (2026-12-17), sin tomar lo que opina el foro.
 *
 * Los temas de Bugman's Brewery se leyeron enteros o en parte. DakkaDakka no
 * respondía ese día: de sus temas se usó el título y el resumen del buscador.
 */
export interface DudaDeForo {
  pregunta: string;
  /** El chunk que la responde. */
  esperado: string;
  origen: string;
  /** Lo que tiene que decir el oráculo, según el reglamento. */
  respuesta: string;
}

export const DUDAS_DE_FOROS: DudaDeForo[] = [
  {
    pregunta: 'mi unidad está trabada en combate, ¿la puedo mover para salir en la fase de movimiento?',
    esperado: 'chunk-rule-remaining-moves',
    origen: 'https://www.bugmansbrewery.com/d/43475-question-can-a-unit-leave-combat-in-the-movement-phase',
    respuesta: 'El texto sólo excluye a las que huyen, cargaron o ya hicieron movimientos obligatorios. No nombra a las trabadas: el reglamento cargado no cierra la duda, y el oráculo tiene que decirlo.',
  },
  {
    pregunta: '¿puedo girar la unidad 90 grados y después marchar con lo que me queda?',
    esperado: 'chunk-rule-marching',
    origen: 'https://www.bugmansbrewery.com/d/43495-old-world-rules-and-concepts-that-matter-andor-are-unclear',
    respuesta: 'No. Al marchar sólo se puede pivotar (wheel); ninguna otra maniobra.',
  },
  {
    pregunta: 'gané el combate pero quedé en columna, ¿puedo reordenar la formación en vez de perseguir?',
    esperado: 'chunk-rule-restrain-and-reform',
    origen: 'https://www.bugmansbrewery.com/d/43495-old-world-rules-and-concepts-that-matter-andor-are-unclear',
    respuesta: 'Sí, si pasa un chequeo de Liderazgo para contenerse. Si lo falla, tiene que seguir o perseguir.',
  },
  {
    pregunta: 'en un desafío, ¿es obligatorio mover a los dos modelos hasta que se toquen las peanas?',
    esperado: 'chunk-rule-fighting-a-challenge',
    origen: 'https://www.bugmansbrewery.com/d/43495-old-world-rules-and-concepts-that-matter-andor-are-unclear',
    respuesta: 'No. Se hace si se puede; si no es práctico, se dejan donde están.',
  },
  {
    pregunta: 'los golpes de un carro cuando embiste, ¿usan la Fuerza de la tripulación, de los caballos o del carro?',
    esperado: 'chunk-rule-split-profile-chariots',
    origen: 'https://www.bugmansbrewery.com/d/43495-old-world-rules-and-concepts-that-matter-andor-are-unclear',
    respuesta: 'La del carro.',
  },
  {
    pregunta: '¿cuántas veces por turno puedo intentar anular los hechizos del rival?',
    esperado: 'chunk-rule-dispel',
    origen: 'https://www.bugmansbrewery.com/d/43479-discussing-new-magic-phase-in-tow',
    respuesta: 'Una por cada hechizo que lance, salvo los de invocación perfecta. La disipación del destino sí es una por turno.',
  },
  {
    pregunta: 'si mi mago marchó, ¿igual puede tirar un proyectil mágico?',
    esperado: 'chunk-rule-marching',
    origen: 'https://www.bugmansbrewery.com/d/43479-discussing-new-magic-phase-in-tow',
    respuesta: 'No. Quien marchó no dispara, y eso incluye proyectiles y vórtices mágicos.',
  },
  {
    pregunta: 'el mago enemigo está a 22 pulgadas, ¿lo alcanza mi mago de nivel 2 para anularle el hechizo?',
    esperado: 'chunk-rule-wizardly-dispel',
    origen: 'https://www.bugmansbrewery.com/d/43479-discussing-new-magic-phase-in-tow',
    respuesta: 'No. Los niveles 1 y 2 llegan a 18 pulgadas; los niveles 3 y 4, a 24.',
  },
  {
    pregunta: '¿un mago que está peleando cuerpo a cuerpo puede seguir lanzando hechizos?',
    esperado: 'chunk-rule-casting-spells',
    origen: 'https://www.bugmansbrewery.com/d/43479-discussing-new-magic-phase-in-tow',
    respuesta: 'Sólo los de asalto y los de alcance "uno mismo", salvo que se indique otra cosa.',
  },
  {
    // "Cede terreno", no "retrocede": retroceder en buen orden lleva a otra regla, la de persecución.
    pregunta: 'el enemigo cede terreno, lo sigo y sin querer choco con otra unidad que estaba libre, ¿qué pasa?',
    esperado: 'chunk-rule-accidental-contact',
    origen: 'https://www.dakkadakka.com/dakkaforum/posts/list/816738.page',
    respuesta: 'Si la toca por el frente y no estaba peleando, esa unidad elige entre sumarse al combate o ceder terreno. Por el flanco o la retaguardia, o si ya peleaba, se la aparta hasta quedar a 1 pulgada.',
  },
  {
    pregunta: 'mi general va montado en un dragón, ¿se puede meter en un regimiento de infantería?',
    esperado: 'chunk-rule-lumbering',
    origen: 'https://www.dakkadakka.com/dakkaforum/posts/list/812841.page',
    respuesta: 'No. Cuenta como monstruo por su montura, los monstruos tienen Torpe (Lumbering), y esa regla no deja unirse a unidades.',
  },
  {
    pregunta: 'mi unidad puede salir al encuentro de la caballería que la carga, pero el personaje que va adentro no tiene esa regla, ¿pierde la reacción?',
    esperado: 'chunk-rule-counter-charge',
    origen: 'https://www.dakkadakka.com/dakkaforum/posts/list/813318.page',
    respuesta: 'Sí. Sólo la usan las unidades en las que todos los modelos tienen Contracarga.',
  },
  {
    pregunta: 'si un cañonazo saca 3 heridas, ¿tiro la salvación especial antes o después de multiplicar?',
    esperado: 'chunk-rule-multiple-wounds',
    origen: 'https://www.dakkadakka.com/dakkaforum/posts/list/812794.page',
    respuesta: 'Antes. Se multiplica cada herida que no se salvó.',
  },
];
