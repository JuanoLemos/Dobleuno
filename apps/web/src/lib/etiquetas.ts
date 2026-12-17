/**
 * Etiquetas del corpus en el idioma elegido.
 *
 * Secciones, tipos, listas y ejércitos llegan de la API como claves en inglés
 * ('the-combat-phase', 'Heavy Infantry'): son el valor por el que se filtra, y
 * no se traducen en los datos. Acá está cómo se muestran.
 *
 * Los nombres siguen el glosario del traductor (scripts/glosario.ts): si la
 * ficha dice "Caballería Pesada", el selector tiene que decir lo mismo.
 */
import type { Faceta } from './codex-api.js';
import { titulo, tituloDeLista } from './codex-titulos.js';
import { lang, localeActual } from './idioma.js';

const ES: Record<string, string> = {
  // Secciones del reglamento
  'battle-march': 'Marcha de Batalla',
  'battlefield-terrain': 'Terreno del campo de batalla',
  'campaign-battles': 'Batallas de campaña',
  characters: 'Personajes',
  'command-groups': 'Grupos de mando',
  'forming-units': 'Formación de unidades',
  'general-principles': 'Principios generales',
  magic: 'Magia',
  'magic-items': 'Objetos mágicos',
  'matched-play': 'Juego equilibrado',
  'model-and-unit-facing': 'Orientación de miniaturas y unidades',
  'model-profiles': 'Perfiles de miniaturas',
  'movement-in-detail': 'El movimiento en detalle',
  'narrative-battles': 'Batallas narrativas',
  'overview-of-the-game': 'Resumen del juego',
  'removing-casualties': 'Retirar bajas',
  'special-rules': 'Reglas especiales',
  'the-combat-phase': 'La fase de Combate',
  'the-lores-of-magic': 'Los saberes de la magia',
  'the-movement-phase': 'La fase de Movimiento',
  'the-psychology-of-war': 'La psicología de la guerra',
  'the-shooting-phase': 'La fase de Disparo',
  'the-strategy-phase': 'La fase de Estrategia',
  'the-turn-sequence': 'La secuencia del turno',
  'troop-types-at-a-glance': 'Tipos de tropa, resumen',
  'troop-types-in-detail': 'Tipos de tropa, en detalle',
  'unusual-formations': 'Formaciones inusuales',
  'war-machines': 'Máquinas de guerra',
  'warhammer-armies': 'Ejércitos de Warhammer',
  'warhammer-battles': 'Batallas de Warhammer',
  'weapons-of-war': 'Armas de guerra',

  // Tipos de objeto mágico
  Ability: 'Habilidad',
  'Arcane Item': 'Objeto Arcano',
  'Enchanted Item': 'Objeto Encantado',
  'Magic Armour': 'Armadura Mágica',
  'Magic Standard': 'Estandarte Mágico',
  'Magic Weapon': 'Arma Mágica',
  Talisman: 'Talismán',
  Unique: 'Único',

  // Categorías y tipos de tropa
  Behemoth: 'Behemot',
  Cavalry: 'Caballería',
  Character: 'Personaje',
  Chariot: 'Carro',
  'Heavy Cavalry': 'Caballería Pesada',
  'Heavy Chariot': 'Carro Pesado',
  'Heavy Infantry': 'Infantería Pesada',
  Infantry: 'Infantería',
  'Light Cavalry': 'Caballería Ligera',
  'Light Chariot': 'Carro Ligero',
  Monster: 'Monstruo',
  'Monstrous Cavalry': 'Caballería Monstruosa',
  'Monstrous Creature': 'Criatura Monstruosa',
  'Monstrous Infantry': 'Infantería Monstruosa',
  Mount: 'Montura',
  'Named Character': 'Personaje con Nombre',
  'Regular Infantry': 'Infantería Regular',
  Swarm: 'Enjambre',
  'War Beast': 'Bestia de Guerra',
  'War Machine': 'Máquina de Guerra',

  // Ejércitos
  'beastmen-brayherds': 'Manadas de Hombres Bestia',
  'chaos-dwarfs': 'Enanos del Caos',
  'daemons-of-chaos': 'Demonios del Caos',
  'dark-elves': 'Elfos Oscuros',
  'dwarfen-mountain-holds': 'Fortalezas Enanas',
  'empire-of-man': 'Imperio de los Hombres',
  'grand-cathay': 'Gran Catai',
  'high-elf-realms': 'Reinos de los Altos Elfos',
  'kingdom-of-bretonnia': 'Reino de Bretonia',
  lizardmen: 'Hombres Lagarto',
  'ogre-kingdoms': 'Reinos Ogros',
  'orc-and-goblin-tribes': 'Tribus de Orcos y Goblins',
  'realms-of-men': 'Reinos de los Hombres',
  skaven: 'Skaven',
  'tomb-kings-of-khemri': 'Reyes Funerarios de Khemri',
  'vampire-counts': 'Condes Vampiro',
  'warriors-of-chaos': 'Guerreros del Caos',
  'wood-elf-realms': 'Reinos de los Elfos Silvanos',

  // Listas de objetos que no son de un ejército
  'alter-kindreds': 'Linajes Alter',
  'arcane-items': 'Objetos Arcanos',
  'armour-runes': 'Runas de Armadura',
  'big-names': 'Grandes Nombres',
  'chaos-mutations': 'Mutaciones del Caos',
  'chaotic-gifts': 'Dones Caóticos',
  'chaotic-icons': 'Iconos Caóticos',
  'chaotic-traits': 'Rasgos Caóticos',
  'disciplines-of-the-old-ones': 'Disciplinas de los Antiguos',
  'elven-honours': 'Honores Élficos',
  'empire-of-grand-cathay': 'Imperio de Gran Catai',
  'enchanted-items': 'Objetos Encantados',
  'engineering-runes': 'Runas de Ingeniería',
  'engineers-weapon-runes': 'Runas de Arma de Ingeniero',
  'forest-spites': 'Espíritus del Bosque',
  'gifts-of-chaos': 'Dones del Caos',
  'gifts-of-khorne': 'Dones de Khorne',
  'gifts-of-nurgle': 'Dones de Nurgle',
  'gifts-of-slaanesh': 'Dones de Slaanesh',
  'gifts-of-tzeentch': 'Dones de Tzeentch',
  'icons-of-khorne': 'Iconos de Khorne',
  'icons-of-nurgle': 'Iconos de Nurgle',
  'icons-of-slaanesh': 'Iconos de Slaanesh',
  'icons-of-tzeentch': 'Iconos de Tzeentch',
  'incantations-scrolls': 'Pergaminos de Conjuros',
  'infamous-origins': 'Orígenes Infames',
  'knightly-orders-of-the-empire': 'Órdenes de Caballería del Imperio',
  'knightly-virtues': 'Virtudes Caballerescas',
  'magic-armour': 'Armaduras Mágicas',
  'magic-standards': 'Estandartes Mágicos',
  'magic-weapons': 'Armas Mágicas',
  'noble-kindreds': 'Linajes Nobles',
  'runic-tattoos': 'Tatuajes Rúnicos',
  'standard-runes': 'Runas de Estandarte',
  'talismanic-runes': 'Runas Talismánicas',
  talismans: 'Talismanes',
  'vampiric-powers': 'Poderes Vampíricos',
  'weapon-runes': 'Runas de Armas',

  // Categorías de una lista de ejército
  lord: 'Señores',
  hero: 'Héroes',
  core: 'Básicas',
  special: 'Especiales',
  rare: 'Singulares',
  empire: 'Imperio',
  bretonnia: 'Bretonia',
};

const EN: Record<string, string> = {
  lord: 'Lords',
  hero: 'Heroes',
  core: 'Core',
  special: 'Special',
  rare: 'Rare',
  empire: 'Empire',
  bretonnia: 'Bretonnia',
};

/** Las listas de objetos traen sufijos que no distinguen nada. */
const SUFIJO_DE_LISTA = /(-magic-items)?-type$/;

/** Cómo se lee un valor del corpus en el idioma elegido. */
export function etiqueta(valor: string): string {
  const clave = valor.replace(SUFIJO_DE_LISTA, '');
  const propia = (lang() === 'es' ? ES : EN)[clave];
  if (propia) return propia;
  // Los slugs están en minúscula; lo demás ya es legible como viene.
  if (valor !== valor.toLowerCase()) return valor;
  return SUFIJO_DE_LISTA.test(valor) ? tituloDeLista(valor) : titulo(valor);
}

/** Las facetas en el orden en que se leen, que no es el de sus claves. */
export function ordenarPorEtiqueta(facetas: Faceta[]): Faceta[] {
  return [...facetas].sort((a, b) =>
    etiqueta(a.valor).localeCompare(etiqueta(b.valor), localeActual()),
  );
}
