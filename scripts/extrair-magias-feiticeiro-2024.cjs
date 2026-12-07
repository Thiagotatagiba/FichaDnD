// Utilitário pontual de conferência da lista oficial; não é executado no carregamento da ficha.
const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const url = 'https://www.dndbeyond.com/sources/dnd/br-2024/character-classes';
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error(`Falha ao consultar ${url}: ${resposta.status}`);
  const html = await resposta.text();
  const inicioFeiticeiro = html.indexOf('id="Sorcerer"');
  if (inicioFeiticeiro < 0) throw new Error('Seção Sorcerer não localizada');
  const listas = {};
  for (let nivel = 0; nivel <= 9; nivel++) {
    const ancora = nivel === 0 ? 'CantripsLevel0SorcererSpells' : `Level${nivel}SorcererSpells`;
    const inicio = html.indexOf(`id="${ancora}"`, inicioFeiticeiro);
    const fim = html.indexOf('</table>', inicio);
    if (inicio < 0 || fim < 0) throw new Error(`Tabela ${ancora} não localizada`);
    const ids = [...new Set([...html.slice(inicio, fim).matchAll(/href="\/spells\/\d+-([^"/]+)"/g)].map((item) => item[1]))].filter((id) => id !== 'tooltip');
    if (!ids.length) throw new Error(`Lista inválida: ${ancora}`);
    listas[nivel] = ids;
  }
  const destino = path.resolve(__dirname, '../assets/data/classes/feiticeiro-magias-2024.json');
  fs.writeFileSync(destino, `${JSON.stringify({ fonte: url, edicao: 2024, listas }, null, 2)}\n`);
  console.log(Object.values(listas).map((ids) => ids.length).join(','));
}
main().catch((erro) => { console.error(erro); process.exitCode = 1; });
