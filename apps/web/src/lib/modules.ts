import type { LucideIcon } from 'lucide-react';
import { BookOpen, ScrollText, CalendarDays, Images } from 'lucide-react';
import { tx } from './idioma.js';

/**
 * Registro central de módulos del shell (Ola 8 — ADR-007).
 *
 * Cada módulo tiene:
 *   id       — string único (slug).
 *   label    — función que da el texto en el idioma elegido.
 *   route    — ruta de React Router.
 *   icon     — componente de lucide-react.
 *   requiresAuth — si true, muestra lock-screen al usuario no logueado.
 *
 * Solo listamos módulos IMPLEMENTADOS.
 */

export type ModuleId = 'codex' | 'listas' | 'mesas' | 'cronicas';

export interface ModuleDef {
  id: ModuleId;
  /** Se pide al renderizar: depende del idioma elegido. */
  label: () => string;
  route: string;
  icon: LucideIcon;
  /** Si true, el shell muestra lock-screen al usuario no logueado. */
  requiresAuth: boolean;
}

export const MODULES: ModuleDef[] = [
  {
    id: 'codex',
    label: () => 'Codex',
    route: '/reglas',
    icon: BookOpen,
    requiresAuth: false,
  },
  {
    id: 'listas',
    label: () => tx('Ejércitos', 'Armies'),
    route: '/listas',
    icon: ScrollText,
    requiresAuth: true,
  },
  {
    id: 'mesas',
    label: () => tx('Mesas', 'Tables'),
    route: '/mesas',
    icon: CalendarDays,
    requiresAuth: true,
  },
  {
    id: 'cronicas',
    label: () => tx('Crónicas', 'Chronicles'),
    route: '/cronicas',
    icon: Images,
    requiresAuth: true,
  },
];

export function getModule(id: ModuleId): ModuleDef {
  const m = MODULES.find((x) => x.id === id);
  if (!m) throw new Error(`Unknown module: ${id}`);
  return m;
}