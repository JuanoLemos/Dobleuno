/** Errores del modo local, con el estado HTTP que devolvería el servidor. */
export class ErrorLocal extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly cuerpo: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'ErrorLocal';
  }
}

export class NoEncontrado extends ErrorLocal {
  constructor(message: string) {
    super(404, message);
  }
}

/** Los parámetros de la URL de un pedido. */
export type Consulta = Record<string, string | undefined>;
