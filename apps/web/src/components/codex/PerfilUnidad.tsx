/**
 * PerfilUnidad — la tabla de atributos, pensada para un celular en la mesa.
 *
 * Son nueve columnas. Con el nombre del perfil como primera columna, en 375 px
 * quedan números de 20 px o un scroll horizontal que esconde el Liderazgo, que es lo que
 * más se consulta. Por eso el nombre va en su propia fila, arriba de sus
 * números, y las nueve columnas se reparten el ancho completo.
 */
import { Fragment } from 'react';
import { lang, tx } from '../../lib/idioma.js';

/** Clave del corpus, y sigla y nombre en cada idioma. */
const ATRIBUTOS = [
  { clave: 'M', es: ['M', 'Movimiento'], en: ['M', 'Movement'] },
  { clave: 'WS', es: ['HA', 'Habilidad de Armas'], en: ['WS', 'Weapon Skill'] },
  { clave: 'BS', es: ['HP', 'Habilidad de Proyectiles'], en: ['BS', 'Ballistic Skill'] },
  { clave: 'S', es: ['F', 'Fuerza'], en: ['S', 'Strength'] },
  { clave: 'T', es: ['R', 'Resistencia'], en: ['T', 'Toughness'] },
  { clave: 'W', es: ['H', 'Heridas'], en: ['W', 'Wounds'] },
  { clave: 'I', es: ['I', 'Iniciativa'], en: ['I', 'Initiative'] },
  { clave: 'A', es: ['A', 'Ataques'], en: ['A', 'Attacks'] },
  { clave: 'Ld', es: ['L', 'Liderazgo'], en: ['Ld', 'Leadership'] },
] as const;

export function PerfilUnidad({ perfiles }: { perfiles: Array<Record<string, string>> }) {
  // El Herdstone tiene un perfil con los nueve atributos en "-": no es un dato.
  const conDatos = perfiles.filter((p) => ATRIBUTOS.some(({ clave }) => p[clave] && p[clave] !== '-'));
  if (conDatos.length === 0) {
    return <p className="text-sm codex-muted">{tx('Esta unidad no tiene perfil de atributos.', 'This unit has no characteristics profile.')}</p>;
  }

  return (
    <table className="codex-perfil">
      <caption className="sr-only">{tx('Perfil de atributos', 'Characteristics profile')}</caption>
      <thead>
        <tr>
          {ATRIBUTOS.map((a) => {
            const [sigla, nombre] = a[lang()];
            return (
              <th key={a.clave} scope="col">
                <abbr title={nombre}>{sigla}</abbr>
              </th>
            );
          })}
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
              {ATRIBUTOS.map(({ clave }) => {
                const valor = p[clave] || '-';
                return (
                  <td key={clave} className={valor === '-' ? 'codex-muted' : undefined}>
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
