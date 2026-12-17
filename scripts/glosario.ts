/**
 * Glosario de traducción: cómo se llama cada cosa en castellano.
 *
 * El traductor manda el corpus en lotes que no se conocen entre sí. Sin un
 * glosario común, cada lote decide por su cuenta, y la misma regla terminaba
 * con tres nombres o directamente en inglés. Acá se fijan los términos de
 * juego; los nombres propios del corpus (reglas, items, unidades) se traducen
 * una sola vez, antes que los textos, y se suman a este mapa.
 */

/** Términos de juego con traducción fija. La clave va como aparece en inglés. */
export const TERMINOS: Record<string, string> = {
  // Como en el nombre de sus unidades: "Guardia del Mar de Lothern", "Tiradores Grulla".
  'Sea Guard': 'Guardia del Mar',
  'Crane Gun': 'Cañón Grulla',
  // Atributos
  Movement: 'Movimiento',
  'Weapon Skill': 'Habilidad de Armas',
  'Ballistic Skill': 'Habilidad de Proyectiles',
  Strength: 'Fuerza',
  Toughness: 'Resistencia',
  Wounds: 'Heridas',
  Initiative: 'Iniciativa',
  Attacks: 'Ataques',
  Leadership: 'Liderazgo',
  'Armour Value': 'Valor de Armadura',
  'Armour Piercing': 'Penetración de Armadura',
  // Magia
  Wizard: 'Hechicero',
  Wizards: 'Hechiceros',
  'Level of Wizardry': 'Nivel de Hechicería',
  spell: 'hechizo',
  'signature spell': 'hechizo característico',
  'Bound Spell': 'Hechizo Vinculado',
  dispel: 'dispersar',
  'Wizardly dispel': 'Dispersión de Hechicero',
  'Fated dispel': 'Dispersión del Destino',
  'casting roll': 'tirada de lanzamiento',
  'casting value': 'valor de lanzamiento',
  'Casting roll': 'tirada de lanzamiento',
  'Casting Value': 'Valor de Lanzamiento',
  Casting: 'lanzamiento',
  casting: 'lanzamiento',
  'Power Level': 'Nivel de Poder',
  'Bound spell': 'hechizo vinculado',
  'Bound spells': 'hechizos vinculados',
  'Winds of Magic': 'Vientos de la Magia',
  miscast: 'disfunción mágica',
  Miscast: 'Disfunción Mágica',
  'Lore of Magic': 'Saber de la Magia',
  'Lores of Magic': 'Saberes de la Magia',
  'Magic Missile': 'Proyectil Mágico',
  // Combate y psicología
  'roll To Hit': 'tirada para impactar',
  'To Hit': 'para impactar',
  'to hit': 'para impactar',
  'To Wound': 'para herir',
  'Characteristic test': 'chequeo de característica',
  'Leadership test': 'chequeo de Liderazgo',
  'Natural 6': '6 natural',
  'ward save': 'salvación especial',
  'Ward save': 'Salvación especial',
  'Ward Save': 'Salvación Especial',
  'armour save': 'salvación de armadura',
  'Break test': 'chequeo de Ruptura',
  'Panic test': 'chequeo de Pánico',
  'Rank Bonus': 'Bonificación por Filas',
  'Unit Strength': 'Potencia de Unidad',
  'Give Ground': 'Ceder Terreno',
  'Fall Back in Good Order': 'Retroceder en Buen Orden',
  'fighting rank': 'fila de combate',
  Disrupted: 'Desorganizada',
  misfire: 'problema',
  Misfire: 'Problema',
  'Stand & Shoot': 'Aguantar y Disparar',
  'Fire & Flee': 'Disparar y Huir',
  // Reglas especiales
  'Killing Blow': 'Golpe Letal',
  'Monster Slayer': 'Matamonstruos',
  'Impact Hits': 'Impactos por Carga',
  'Stomp Attacks': 'Ataques de Pisotón',
  'Armour Bane': 'Ruina de Armaduras',
  'Multiple Wounds': 'Heridas Múltiples',
  'Multiple Shots': 'Disparos Múltiples',
  'Flaming Attacks': 'Ataques Flamígeros',
  'Magical Attacks': 'Ataques Mágicos',
  'Poisoned Attacks': 'Ataques Envenenados',
  'Magic Resistance': 'Resistencia a la Magia',
  'Strike First': 'Ataca Primero',
  'Strike Last': 'Ataca Último',
  'Close Order': 'Orden Cerrado',
  'Open Order': 'Orden Abierto',
  Skirmishers: 'Hostigadores',
  Skirmish: 'Hostigamiento',
  'Forming Units': 'Formación de Unidades',
  'Warhammer Armies': 'Ejércitos de Warhammer',
  'Black Powder Misfire': 'Problema con la Pólvora',
  'Fall Back': 'Retroceder',
  'Falls Back': 'Retrocede',
  'Fast Cavalry': 'Caballería Rápida',
  Swiftstride: 'Zancada Veloz',
  Unbreakable: 'Indesmoralizable',
  Stubborn: 'Tozudo',
  'Immune to Psychology': 'Inmune a la Psicología',
  Frenzy: 'Furia Asesina',
  Hatred: 'Odio',
  Fear: 'Miedo',
  Terror: 'Terror',
  Stupidity: 'Estupidez',
  Regeneration: 'Regeneración',
  Fly: 'Volar',
  Scouts: 'Exploradores',
  Ambushers: 'Emboscadores',
  Vanguard: 'Vanguardia',
  Veteran: 'Veterano',
  Drilled: 'Instruidos',
  Warband: 'Partida de Guerra',
  Horde: 'Horda',
  Detachment: 'Destacamento',
  // Personajes y mando
  'Battle Standard Bearer': 'Portaestandarte de Batalla',
  'Battle Standard': 'Estandarte de Batalla',
  'standard bearer': 'portaestandarte',
  musician: 'músico',
  champion: 'campeón',
  'magic standard': 'estandarte mágico',
  'magic items': 'objetos mágicos',
  'Magic Items': 'Objetos Mágicos',
  // Equipo
  'hand weapon': 'arma de mano',
  'Hand weapon': 'Arma de mano',
  'great weapon': 'arma a dos manos',
  'Great Weapon': 'Arma a Dos Manos',
  'Additional Hand Weapon': 'Arma de Mano Adicional',
  halberd: 'alabarda',
  flail: 'mangual',
  'morning star': 'lucero del alba',
  lance: 'lanza de caballería',
  'cavalry spear': 'lanza de jinete',
  'thrusting spear': 'lanza de infantería',
  'throwing spear': 'lanza arrojadiza',
  'throwing axe': 'hacha arrojadiza',
  javelin: 'jabalina',
  shortbow: 'arco corto',
  longbow: 'arco largo',
  warbow: 'arco de guerra',
  crossbow: 'ballesta',
  handgun: 'arcabuz',
  pistol: 'pistola',
  sling: 'honda',
  shield: 'escudo',
  'light armour': 'armadura ligera',
  'heavy armour': 'armadura pesada',
  'full plate armour': 'armadura completa de placas',
  barding: 'barda',
  // Tipos de tropa
  'Regular Infantry': 'Infantería Regular',
  'Heavy Infantry': 'Infantería Pesada',
  'Monstrous Infantry': 'Infantería Monstruosa',
  'Light Cavalry': 'Caballería Ligera',
  'Heavy Cavalry': 'Caballería Pesada',
  'Monstrous Cavalry': 'Caballería Monstruosa',
  'Light Chariot': 'Carro Ligero',
  'Heavy Chariot': 'Carro Pesado',
  'Monstrous Creature': 'Criatura Monstruosa',
  Behemoth: 'Behemot',
  Swarm: 'Enjambre',
  'War Beast': 'Bestia de Guerra',
  'War Beasts': 'Bestias de Guerra',
  'War Machine': 'Máquina de Guerra',
  // Composición
  Core: 'Básicas',
  Special: 'Especiales',
  Rare: 'Singulares',
  Characters: 'Personajes',
  Mercenaries: 'Mercenarios',
  Allies: 'Aliados',
  'army list': 'lista de ejército',
  'Victory Points': 'Puntos de Victoria',
  // Ejércitos y lugares
  Warhammer: 'Warhammer',
  'Warhammer: the Old World': 'Warhammer: The Old World',
  'Warhammer: The Old World': 'Warhammer: The Old World',
  'Ravening Hordes': 'Ravening Hordes',
  'Forces of Fantasy': 'Forces of Fantasy',
  'Arcane Journal': 'Arcane Journal',
  'Axe Bite Pass': 'Paso Mordida de Hacha',
  'Path to Glory': 'Camino a la Gloria',
  'Priests of Sigmar': 'Sacerdotes de Sigmar',
  'Priests of Ulric': 'Sacerdotes de Ulric',
  'Lector of Sigmar': 'Lector de Sigmar',
  'Captains of the Empire': 'Capitanes del Imperio',
  'Flesh Hounds': 'Sabuesos de Carne',
  'Death Hags': 'Arpías de la Muerte',
  'Troll Hags': 'Brujas Troll',
  'Troll Mobs': 'Turbas de Trolls',
  'Troll Mob': 'Turba de Trolls',
  'Green Knight': 'Caballero Verde',
  'Grail Vow': 'Voto del Grial',
  "Knight's Vow": 'Voto del Caballero',
  'Questing Vow': 'Voto de la Búsqueda',
  'Orc and Goblin Tribes': 'Tribus de Orcos y Goblins',
  'Screaming Skull Catapults': 'Catapultas de Cráneos Chillones',
  'Handmaiden of the Thorn': 'Doncella de la Espina',
  'Death Globe': 'Globo de la Muerte',
  'Sword of Striking': 'Espada Certera',
  Fireball: 'Bola de Fuego',
  'Blessing of the Lady': 'Bendición de la Dama',
  'Chivalrous Vow': 'Voto Caballeresco',
  'Incantation Scroll': 'Pergamino de Conjuros',
  'Hold your Ground': 'Mantener la Posición',
  'Stomp Attack': 'Ataque de Pisotón',
  'Impact Hit': 'Impacto por Carga',
  'Old World': 'Viejo Mundo',
  'Empire of Man': 'Imperio de los Hombres',
  'The Empire': 'El Imperio',
  'Kingdom of Bretonnia': 'Reino de Bretonia',
  Bretonnia: 'Bretonia',
  Bretonnian: 'Bretoniano',
  'Orc & Goblin Tribes': 'Tribus de Orcos y Goblins',
  'Dwarfen Mountain Holds': 'Fortalezas Enanas',
  'High Elf Realms': 'Reinos de los Altos Elfos',
  'Wood Elf Realms': 'Reinos de los Elfos Silvanos',
  'Dark Elves': 'Elfos Oscuros',
  'Beastmen Brayherds': 'Manadas de Hombres Bestia',
  Beastmen: 'Hombres Bestia',
  'Warriors of Chaos': 'Guerreros del Caos',
  'Daemons of Chaos': 'Demonios del Caos',
  'Tomb Kings of Khemri': 'Reyes Funerarios de Khemri',
  'Vampire Counts': 'Condes Vampiro',
  Lizardmen: 'Hombres Lagarto',
  'Ogre Kingdoms': 'Reinos Ogros',
  'Chaos Dwarfs': 'Enanos del Caos',
  'Grand Cathay': 'Gran Catai',
  Cathay: 'Catai',
  Cathayan: 'Cataiano',
  Chaos: 'Caos',
};

/** 'Hatred (X)' → 'Hatred': el parámetro no es parte del nombre. */
export function sinParametro(nombre: string): string {
  return nombre.replace(/\s*\([^)]*\)\s*$/, '').trim();
}

const FIJOS = new Map(Object.entries(TERMINOS).map(([en, es]) => [en.toLowerCase(), es]));

/**
 * El nombre que el glosario fija para un título, si lo fija. Ignora mayúsculas:
 * "Thrusting Spear" es una ficha y "thrusting spear" su mención en un equipo, y
 * tienen que llamarse igual.
 */
export function terminoFijo(nombre: string): string | undefined {
  const base = sinParametro(nombre);
  const es = FIJOS.get(base.toLowerCase());
  return es && es[0]!.toUpperCase() + es.slice(1) + nombre.slice(base.length);
}

function escapar(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Los términos del glosario que aparecen en un texto, del más largo al más
 * corto: "Battle Standard Bearer" tiene que leerse antes que "Battle Standard".
 */
export function terminosEn(
  texto: string,
  glosario: ReadonlyMap<string, string>,
  maximo = 70,
): Array<[string, string]> {
  const hallados: Array<[string, string]> = [];
  for (const [en, es] of glosario) {
    // Filtro barato antes de armar la regex: son miles de términos por texto.
    if (!texto.includes(en)) continue;
    if (new RegExp(`(?<![\\p{L}\\d])${escapar(en)}s?(?![\\p{L}\\d])`, 'u').test(texto)) {
      hallados.push([en, es]);
    }
  }
  return hallados.sort((a, b) => b[0].length - a[0].length).slice(0, maximo);
}

/** Palabras inglesas que también son castellanas: reemplazarlas rompería prosa buena. */
const TAMBIEN_CASTELLANO = new Set(['lance', 'final', 'fin', 'mole', 'come', 'once', 'sale']);

/** Siglas y rótulos sueltos, que sólo son inglés según dónde aparecen. */
const SUELTOS: Array<[RegExp, string]> = [
  [/\bAP\b/g, 'PA'],
  [/\bWS\b/g, 'HA'],
  [/\bBS\b/g, 'HP'],
  [/\bLd\b/g, 'L'],
  [/\(S\)/g, '(F)'],
  [/\(T\)/g, '(R)'],
  [/\(W\)/g, '(H)'],
  [/Fuerza S\b/g, 'Fuerza F'],
  [/^Type$/gm, 'Tipo'],
  [/^Range$/gm, 'Alcance'],
  [/(^|Alcance )Self\b/gm, '$1Sí mismo'],
  [/^Magic Missile$/gm, 'Proyectil Mágico'],
  [/\bThe Viejo Mundo\b/g, 'The Old World'],
  [/\bLore of Magia\b/g, 'Saber de la Magia'],
  [/\bMark of Caos\b/g, 'Marca del Caos'],
  // Citas a medio traducir que dejó la versión anterior del pipeline.
  [/\bthe Hacedor de Cadenas\b/g, 'el Hacedor de Cadenas'],
  [/\b(?:Orco Negro War Boss|Warboss Orco Negro)\b/g, 'Jefe de Guerra Orco Negro'],
  [/\bOrco Negro Boss(es)?\b/g, 'Jefes Orcos Negros'],
  [/\bWarboss Orco\b/g, 'Jefe de Guerra Orco'],
  [/\bWarboss\b/g, 'Jefe de Guerra'],
  [/\bBig ?[Bb]oss\b/g, 'Gran Jefe'],
  [/\bBlack Orcs\b/g, 'Orcos Negros'],
  [/\bMando range\b/g, 'alcance de Mando'],
  [/\bCaos of War\b/g, 'Caos de la Guerra'],
  [/\bForce of Fantasy\b/g, 'Forces of Fantasy'],
  [/\bWound\b/g, 'Herida'],
  [/\bHuir roll\b/g, 'tirada de Huida'],
  [/\bLion Carros of Chrace\b/g, 'Carros de Leones de Chrace'],
  // Nombre ya en castellano con la preposición en inglés en el medio.
  [/(?<=[a-záéíóúñ]) of (?=(?:Khorne|Nurgle|Slaanesh|Tzeentch|Khaine|Ulric|Sigmar|Caledor|Talsyn|Nigromancia|Gran Catai|Bretonia|Caos|Elementalismo|Magia)\b)/g, ' de '],
];

/**
 * ¿La traducción es en realidad un texto en inglés?
 *
 * Pasarle el glosario a un párrafo sin traducir da una mezcla ilegible: es
 * mejor mostrar el original entero.
 */
export function quedoEnIngles(texto: string): boolean {
  const funcionales = texto.match(/\b(?:the|with|and|this|that|for|when|if|must|their)\b/gi);
  return (funcionales?.length ?? 0) > 20;
}

/**
 * Pasa al castellano los términos que una traducción dejó en inglés.
 *
 * Sólo toca lo que está tal cual en el original: si el texto inglés no dice
 * "Killing Blow", un "Killing Blow" en la traducción no es una cita.
 */
export function pasarAlGlosario(
  traduccion: string,
  original: string,
  glosario: ReadonlyMap<string, string>,
): string {
  const es = new Map(
    terminosEn(original, glosario, Infinity).filter(
      ([en]) => !TAMBIEN_CASTELLANO.has(en.toLowerCase()) && traduccion.includes(en),
    ),
  );
  let texto = traduccion;
  if (es.size > 0) {
    // Todos en una sola pasada, los largos primero: de a uno, "Old World" se
    // comía la mitad de "Warhammer: The Old World".
    const alternativas = [...es.keys()].map(escapar).join('|');
    texto = texto.replace(
      new RegExp(`(?<![\\p{L}\\d])(?:${alternativas})(?![\\p{L}\\d])`, 'gu'),
      (en) => es.get(en) ?? en,
    );
  }
  for (const [ingles, castellano] of SUELTOS) texto = texto.replace(ingles, castellano);
  return texto;
}

/**
 * ¿La traducción conserva los números?
 *
 * Es lo único verificable sin leer castellano, y lo que más daño hace si
 * falla: un "+2" que se vuelve "+1" es una regla distinta que se lee perfecta.
 */
export function conservaNumeros(original: string, traduccion: string): boolean {
  const numeros = (s: string): string =>
    (s.match(/\d+/g) ?? []).sort((a, b) => a.localeCompare(b)).join(' ');
  return numeros(original) === numeros(traduccion);
}
