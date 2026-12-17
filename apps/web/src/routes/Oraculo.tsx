/** /oraculo — preguntarle al reglamento. */
import { CodexLayout } from '../components/codex/CodexLayout.js';
import { OraclePanel } from '../components/reglas/OraclePanel.js';
import { BolaDeCristal } from '../components/BolaDeCristal.js';
import { tx } from '../lib/idioma.js';

export function Oraculo() {
  return (
    <CodexLayout
      titulo={tx('Oráculo', 'Oracle')}
      descripcion={tx('Preguntas sobre las reglas de The Old World.', 'Questions about the rules of The Old World.')}
    >
      <div className="codex-narrow py-6">
        <h1 className="mb-4 flex items-center gap-3 font-serif text-3xl md:text-5xl">
          <BolaDeCristal size={32} className="codex-accent" />
          {tx('Oráculo', 'Oracle')}
        </h1>
        <OraclePanel />
      </div>
    </CodexLayout>
  );
}
