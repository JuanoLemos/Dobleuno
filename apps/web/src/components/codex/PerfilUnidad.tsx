/**
 * PerfilUnidad — la tabla de atributos, pensada para un celular en la mesa.
 *
 * Son nueve columnas. Con el nombre del perfil como primera columna, en 375 px
 * quedan números de 20 px o un scroll horizontal que esconde Ld, que es lo que
 * más se consulta. Por eso el nombre va en su propia fila, arriba de sus
 * números, y las nueve columnas se reparten el ancho completo.
 */
import { Fragment } from 'react';

const ATRIBUTOS = [
  ['M', 'Movement'],
  ['WS', 'Weapon Skill'],
  ['BS', 'Ballistic Skill'],
  ['S', 'Strength'],
  ['T', 'Toughness'],
  ['W', 'Wounds'],
  ['I', 'Initiative'],
  ['A', 'Attacks'],
  ['Ld', 'Leadership'],
] as const;

export function PerfilUnidad({ perfiles }: { perfiles: Array<Record<string, string>> }) {
  // El Herdstone tiene un perfil con los nueve atributos en "-": no es un dato.
  const conDatos = perfiles.filter((p) => ATRIBUTOS.some(([k]) => p[k] && p[k] !== '-'));
  if (conDatos.length === 0) {
    return <p className="text-sm codex-muted">Esta unidad no tiene perfil de atributos.</p>;
  }

  return (
    <table className="codex-perfil">
      <caption className="sr-only">Perfil de atributos</caption>
      <thead>
        <tr>
          {ATRIBUTOS.map(([k, nombre]) => (
            <th key={k} scope="col">
              <abbr title={nombre}>{k}</abbr>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {conDatos.map((p, i) => (
          <Fragment key={`${p.Name ?? ''}-${i}`}>
            <tr>
              <th scope="colgroup" colSpan={ATRIBUTOS.length} className="codex-perfil-nombre">
                {p.Name}
              </th>
            </tr>
            <tr>
              {ATRIBUTOS.map(([k]) => {
                const valor = p[k] || '-';
                return (
                  <td key={k} className={valor === '-' ? 'codex-muted' : undefined}>
                    {valor === '-' ? '–' : valor}
                  </td>
                );
              })}
            </tr>
          </Fragment>
        ))}
      </tbody>
    </table>
  );
}
