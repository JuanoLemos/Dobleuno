/**
 * Las secciones de la app, en el orden del menú (ADR-007: sólo lo que existe).
 *
 * `label` es una función porque el texto depende del idioma elegido.
 */
import type { ComponentType } from 'react';
import {
  BookOpen,
  CalendarDays,
  FileCheck,
  Gem,
  Images,
  Info,
  ScrollText,
  Search,
  Star,
  Swords,
  Users,
} from 'lucide-react';

import { BolaDeCristal } from '../components/BolaDeCristal.js';
import { tx } from './idioma.js';

export interface Seccion {
  label: () => string;
  route: string;
  icon: ComponentType<{ size?: number | string; className?: string }>;
  /** Pide cuenta: sin ingresar, lleva a la pantalla de ingreso. */
  requiresAuth?: boolean;
}

export interface GrupoDeSecciones {
  titulo: () => string;
  secciones: Seccion[];
}

export const MENU: GrupoDeSecciones[] = [
  {
    titulo: () => tx('Reglamento', 'Rulebook'),
    secciones: [
      { label: () => tx('Leer el reglamento', 'Read the rulebook'), route: '/libro', icon: BookOpen },
      { label: () => tx('Buscar una regla', 'Look up a rule'), route: '/reglas', icon: Search },
      { label: () => tx('Unidades', 'Units'), route: '/unidades', icon: Users },
      { label: () => tx('Objetos', 'Items'), route: '/items', icon: Gem },
      { label: () => tx('Erratas y preguntas', 'Errata and FAQ'), route: '/aclaraciones', icon: FileCheck },
      { label: () => tx('Favoritos', 'Favourites'), route: '/favoritos', icon: Star },
      { label: () => tx('Oráculo', 'Oracle'), route: '/oraculo', icon: BolaDeCristal },
    ],
  },
  {
    titulo: () => tx('Tu mesa', 'Your table'),
    secciones: [
      { label: () => tx('Ejércitos', 'Armies'), route: '/listas', icon: ScrollText, requiresAuth: true },
      { label: () => tx('Batallas', 'Battles'), route: '/batalla', icon: Swords, requiresAuth: true },
      { label: () => tx('Mesas del club', 'Club tables'), route: '/mesas', icon: CalendarDays, requiresAuth: true },
      { label: () => tx('Crónicas', 'Chronicles'), route: '/cronicas', icon: Images, requiresAuth: true },
    ],
  },
  {
    titulo: () => 'dobleUno',
    secciones: [{ label: () => tx('Sobre la app', 'About the app'), route: '/sobre', icon: Info }],
  },
];
