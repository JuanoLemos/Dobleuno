/**
 * Una tabla de datos propios: listas, batallas, crónicas. Se guarda entera en
 * un archivo JSON y se tiene en memoria. Son pocas filas de una sola persona:
 * no hace falta una base de datos.
 *
 * Las escrituras van en fila, para que dos cambios seguidos de una batalla no
 * se pisen al guardar.
 */
import { escribir, leer } from './archivos.js';

/** Sube cuando cambia la forma de las filas; `migrar` lleva lo viejo a lo nuevo. */
export const VERSION_DE_DATOS = 1;

interface Guardado<T> {
  version: number;
  filas: T[];
}

export class Coleccion<T extends { id: string }> {
  private filas: Map<string, T> | null = null;
  private cola: Promise<void> = Promise.resolve();

  constructor(
    readonly nombre: string,
    private readonly migrar: (fila: unknown, version: number) => T = (f) => f as T,
  ) {}

  private archivo(): string {
    return `${this.nombre}.json`;
  }

  private async cargar(): Promise<Map<string, T>> {
    if (this.filas) return this.filas;
    const texto = await leer(this.archivo());
    const guardado = texto ? (JSON.parse(texto) as Guardado<unknown>) : { version: VERSION_DE_DATOS, filas: [] };
    const filas = guardado.filas.map((f) => this.migrar(f, guardado.version));
    this.filas = new Map(filas.map((f) => [f.id, f]));
    return this.filas;
  }

  private guardar(): Promise<void> {
    const filas = [...(this.filas?.values() ?? [])];
    const texto = JSON.stringify({ version: VERSION_DE_DATOS, filas } satisfies Guardado<T>);
    this.cola = this.cola.then(() => escribir(this.archivo(), texto));
    return this.cola;
  }

  async todas(): Promise<T[]> {
    return [...(await this.cargar()).values()];
  }

  async una(id: string): Promise<T | undefined> {
    return (await this.cargar()).get(id);
  }

  async poner(fila: T): Promise<T> {
    (await this.cargar()).set(fila.id, fila);
    await this.guardar();
    return fila;
  }

  async sacar(id: string): Promise<boolean> {
    const filas = await this.cargar();
    const estaba = filas.delete(id);
    if (estaba) await this.guardar();
    return estaba;
  }

  /** Después de restaurar un respaldo: que la próxima lectura vaya al archivo. */
  olvidar(): void {
    this.filas = null;
  }
}
