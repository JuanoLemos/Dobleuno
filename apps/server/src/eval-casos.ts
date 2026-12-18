/**
 * Las preguntas con las que se mide la búsqueda del oráculo. Las usan
 * `eval-retrieval.ts` (servidor) y `apps/web/scripts/eval-local.ts` (modo local),
 * así los dos números se pueden comparar.
 */
import { DUDAS_DE_FOROS } from './dudas-de-foros.js';

export interface Caso {
  pregunta: string;
  /** El chunk que tendría que salir primero. */
  esperado: string;
  /**
   * `exacta`   el nombre de la regla, tal cual
   * `pregunta` el nombre adentro de una frase
   * `efecto`   describe qué hace, sin nombrarla — acá se ve si entiende
   * `objeto`   un item o una unidad, que el selector de reglas no conoce
   * `foro`     una duda real de un foro (dudas-de-foros.ts)
   */
  forma: 'exacta' | 'pregunta' | 'efecto' | 'objeto' | 'foro';
}

export const CASOS: Caso[] = [
  // ── El nombre exacto ──
  { pregunta: 'Killing Blow', esperado: 'chunk-rule-killing-blow', forma: 'exacta' },
  { pregunta: 'Flaming Attacks', esperado: 'chunk-rule-flaming-attacks', forma: 'exacta' },
  { pregunta: 'Poisoned Attacks', esperado: 'chunk-rule-poisoned-attacks', forma: 'exacta' },
  { pregunta: 'Stubborn', esperado: 'chunk-rule-stubborn', forma: 'exacta' },
  { pregunta: 'Swiftstride', esperado: 'chunk-rule-swiftstride', forma: 'exacta' },
  { pregunta: 'Frenzy', esperado: 'chunk-rule-frenzy', forma: 'exacta' },

  // ── El nombre en español, que es el que muestra la app ──
  { pregunta: 'Golpe Letal', esperado: 'chunk-rule-killing-blow', forma: 'exacta' },
  { pregunta: 'Impactos por Carga', esperado: 'chunk-rule-impact-hits', forma: 'exacta' },
  { pregunta: 'Furia', esperado: 'chunk-rule-frenzy', forma: 'exacta' },
  {
    pregunta: '¿qué reglas tienen los Caballeros de la Búsqueda?',
    esperado: 'chunk-unit-questing-knights-reglas',
    forma: 'objeto',
  },

  // ── El nombre adentro de una pregunta ──
  {
    pregunta: '¿cómo funciona Killing Blow?',
    esperado: 'chunk-rule-killing-blow',
    forma: 'pregunta',
  },
  {
    pregunta: '¿qué pasa cuando una unidad falla el Break Test?',
    esperado: 'chunk-rule-break-test',
    forma: 'pregunta',
  },
  {
    pregunta: 'una unidad con Stubborn, ¿cómo chequea la moral?',
    esperado: 'chunk-rule-stubborn',
    forma: 'pregunta',
  },
  {
    pregunta: '¿los Flaming Attacks afectan a las bestias de guerra?',
    esperado: 'chunk-rule-flaming-attacks',
    forma: 'pregunta',
  },
  {
    pregunta: '¿Frenzy me obliga a cargar?',
    esperado: 'chunk-rule-frenzy',
    forma: 'pregunta',
  },

  // ── El efecto, sin nombrar la regla ──
  {
    pregunta: 'saqué un 6 para herir y el modelo muere sin tirar salvación de armadura',
    esperado: 'chunk-rule-killing-blow',
    forma: 'efecto',
  },
  {
    pregunta: 'mi unidad tiene que hacer un chequeo de moral y no puede huir',
    esperado: 'chunk-rule-stubborn',
    forma: 'efecto',
  },
  {
    pregunta: 'ataques que prenden fuego y asustan a las bestias',
    esperado: 'chunk-rule-flaming-attacks',
    forma: 'efecto',
  },
  {
    pregunta: 'tirar 3D6 y descartar el dado más bajo al cargar o huir',
    esperado: 'chunk-rule-swiftstride',
    forma: 'efecto',
  },
  // Escritas antes de medir ninguna alternativa a lo léxico, para no elegir
  // preguntas que le convinieran a una.
  {
    pregunta: 'mi regimiento quiere cargar a un bicho enorme que asusta, ¿tengo que tirar algo antes?',
    esperado: 'chunk-rule-fear',
    forma: 'efecto',
  },
  {
    pregunta: 'el bicho me carga y tengo que chequear liderazgo o salgo corriendo',
    esperado: 'chunk-rule-terror',
    forma: 'efecto',
  },
  {
    pregunta: 'criatura que atraviesa paredes y solo la lastiman armas mágicas',
    esperado: 'chunk-rule-ethereal',
    forma: 'efecto',
  },
  {
    pregunta: 'dejar una unidad fuera de la mesa y que aparezca más tarde por un borde',
    esperado: 'chunk-rule-ambushers',
    forma: 'efecto',
  },
  {
    pregunta: 'desplegar último, después de que el rival ya puso todo, cerca de sus tropas',
    esperado: 'chunk-rule-scouts',
    forma: 'efecto',
  },
  {
    pregunta: 'perdí el combate pero mi unidad nunca se escapa, solo la empujan',
    esperado: 'chunk-rule-unbreakable',
    forma: 'efecto',
  },
  {
    pregunta: 'pegar antes que todos en el cuerpo a cuerpo aunque el otro sea más rápido',
    esperado: 'chunk-rule-strike-first',
    forma: 'efecto',
  },
  {
    pregunta: 'mis tropas lentas pegan al final de todo en la pelea',
    esperado: 'chunk-rule-strike-last',
    forma: 'efecto',
  },
  {
    pregunta: 'moverme gratis antes de que arranque el primer turno',
    esperado: 'chunk-rule-vanguard',
    forma: 'efecto',
  },
  {
    pregunta: 'volver a tirar un chequeo de liderazgo que me salió mal',
    esperado: 'chunk-rule-veteran',
    forma: 'efecto',
  },
  {
    pregunta: 'no-muertos que se desmoronan y pierden más heridas cuando pierden la pelea',
    esperado: 'chunk-rule-unstable',
    forma: 'efecto',
  },
  {
    pregunta: 'mis arqueros tiran y después se escapan cuando los cargan',
    esperado: 'chunk-rule-fire-and-flee',
    forma: 'efecto',
  },
  {
    pregunta: 'disparar a los que me vienen cargando antes de que lleguen',
    esperado: 'chunk-rule-stand-and-shoot',
    forma: 'efecto',
  },
  {
    pregunta: 'un ataque extra por venir corriendo de lejos en la carga',
    esperado: 'chunk-rule-furious-charge',
    forma: 'efecto',
  },
  {
    pregunta: 'el bicho tonto se queda babeando y no hace lo que le digo',
    esperado: 'chunk-rule-stupidity',
    forma: 'efecto',
  },
  {
    pregunta: 'el mago sacó dos unos al lanzar el hechizo, ¿qué le pasa?',
    esperado: 'chunk-rule-miscast',
    forma: 'efecto',
  },
  {
    pregunta: 'maté a toda la unidad enemiga y quiero seguir de largo hacia adelante',
    esperado: 'chunk-rule-overrun',
    forma: 'efecto',
  },
  {
    pregunta: 'sumar puntos por tener muchas líneas de soldados atrás',
    esperado: 'chunk-rule-rank-bonus',
    forma: 'efecto',
  },
  {
    pregunta: 'caminar por bosques y pantanos sin perder velocidad',
    esperado: 'chunk-rule-move-through-cover',
    forma: 'efecto',
  },
  {
    pregunta: 'golpe que liquida a un dragón de una si sale un seis',
    esperado: 'chunk-rule-monster-slayer',
    forma: 'efecto',
  },

  // ── Items y unidades ──
  { pregunta: '¿cuánto cuesta la Ogre Blade?', esperado: 'chunk-item-ogre-blade', forma: 'objeto' },
  {
    pregunta: '¿qué hace el Talisman of Protection?',
    esperado: 'chunk-item-talisman-of-protection',
    forma: 'objeto',
  },
  {
    pregunta: '¿qué perfil tienen los Grail Knights?',
    esperado: 'chunk-unit-grail-knights-perfil',
    forma: 'objeto',
  },
  {
    pregunta: '¿qué reglas especiales tiene un Black Orc Mob?',
    esperado: 'chunk-unit-black-orc-mob-reglas',
    forma: 'objeto',
  },
  {
    pregunta: '¿sirve la Dragonhide Cloak contra ataques de fuego?',
    esperado: 'chunk-item-dragonhide-cloak',
    forma: 'objeto',
  },
  {
    pregunta: '¿con qué armas vienen los Greatswords del Imperio?',
    esperado: 'chunk-unit-empire-greatswords-reglas',
    forma: 'objeto',
  },

  ...DUDAS_DE_FOROS.map(({ pregunta, esperado }) => ({ pregunta, esperado, forma: 'foro' as const })),
];

