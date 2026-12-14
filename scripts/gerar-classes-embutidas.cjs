// Regenera os catálogos de classes embutidos a partir dos JSONs ativos e backups 2014.
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.resolve(__dirname, '..');
const diretorio = path.join(raiz, 'assets/data/classes');
const slugs = [
  'barbaro', 'bardo', 'bruxo', 'clerigo', 'druida', 'feiticeiro',
  'guerreiro', 'ladino', 'mago', 'monge', 'paladino', 'patrulheiro',
];
const marcadorAtivo = 'window.CLASSES_EMBUTIDAS = ';
const marcadorLegado = 'window.CLASSES_LEGADAS_2014 = ';

function lerMapa(texto, marcador, proximoMarcador) {
  const inicioMarcador = texto.indexOf(marcador);
  if (inicioMarcador < 0) throw new Error(`Marcador ausente: ${marcador}`);
  const inicio = inicioMarcador + marcador.length;
  const fim = proximoMarcador
    ? texto.indexOf(proximoMarcador, inicio)
    : texto.lastIndexOf(';');
  if (fim < inicio) throw new Error(`Limites inválidos para: ${marcador}`);
  const trecho = texto.slice(inicio, fim).trim().replace(/;\s*$/, '');
  return JSON.parse(trecho);
}

const ativos = {};
const legados = {};
for (const slug of slugs) {
  ativos[slug] = JSON.parse(
    fs.readFileSync(path.join(diretorio, `caracteristica_${slug}.json`), 'utf8'),
  );
  legados[slug] = JSON.parse(
    fs.readFileSync(path.join(diretorio, `${slug}-2014.backup.json`), 'utf8'),
  );
  if (ativos[slug].sistema !== 'dnd5e-2024' || Number(ativos[slug].edicao) !== 2024) {
    throw new Error(`Catálogo ativo não está marcado como 2024: ${slug}`);
  }
}

for (const relativo of ['js/data/classes.js', 'assets/data/classes/classes-embutidas.js']) {
  const arquivo = path.join(raiz, relativo);
  const anterior = fs.readFileSync(arquivo, 'utf8');
  lerMapa(anterior, marcadorAtivo, marcadorLegado);
  lerMapa(anterior, marcadorLegado, null);
  fs.writeFileSync(
    arquivo,
    `${marcadorAtivo}${JSON.stringify(ativos, null, 2)};\n${marcadorLegado}${JSON.stringify(legados)};\n`,
    'utf8',
  );
}

console.log('Catálogos ativos 2024 e backups embutidos 2014 atualizados para as 12 classes.');
