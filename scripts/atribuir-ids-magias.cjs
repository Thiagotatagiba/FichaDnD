// Migração pontual do catálogo legado: preserva layout, nomes e IDs antigos dos truques.
const fs = require('node:fs');
const path = require('node:path');

const nomesSemIngles = {
  2: ['Invisibility', 'Misty Step', 'Scorching Ray'],
  3: ['Fireball', 'Dispel Magic', 'Fly'],
  4: ['Greater Invisibility', 'Dimension Door', 'Wall of Fire'],
  5: ['Cone of Cold', 'Hold Monster', 'Greater Restoration'],
  6: ['Chain Lightning', 'Disintegrate', 'Heal'],
  7: ['Teleport', 'Prismatic Spray', 'Resurrection'],
  8: ['Dominate Monster', 'Sunburst', 'Mind Blank'],
  9: ['Wish', 'Meteor Swarm', 'Imprisonment'],
};
const slug = (nome) => nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const pasta = path.join(__dirname, '..', 'assets', 'data', 'magias');
const ids = new Set();

for (let nivel = 0; nivel <= 9; nivel++) {
  const arquivo = path.join(pasta, `magias-nivel-${nivel}.json`);
  const original = fs.readFileSync(arquivo, 'utf8');
  const magias = JSON.parse(original);
  if (magias.every((magia) => magia.nomeOriginal && magia.id === slug(magia.nomeOriginal)
    && (nivel !== 0 || /^cantrip_\d{3}$/.test(magia.idLegado)))) {
    for (const magia of magias) {
      if (ids.has(magia.id)) throw new Error(`ID repetido: ${magia.id}`);
      ids.add(magia.id);
    }
    console.log(`${path.basename(arquivo)}: ${magias.length} IDs já migrados`);
    continue;
  }
  const finais = original.includes('\r\n') ? '\r\n' : '\n';
  let indice = 0;
  const linhas = original.split(/\r?\n/);
  for (let i = 0; i < linhas.length; i++) {
    const match = linhas[i].match(/^    "nome": ("(?:\\.|[^"\\])*")(,?)$/);
    if (!match) continue;
    const magia = magias[indice];
    if (!magia || JSON.parse(match[1]) !== magia.nome) throw new Error(`Ordem inesperada em ${arquivo}:${i + 1}`);
    const nomeOriginal = nomesSemIngles[nivel]?.[indice] || magia.nome.match(/\(([^()]*)\)$/)?.[1];
    if (!nomeOriginal) throw new Error(`Nome inglês ausente: ${magia.nome}`);
    const id = slug(nomeOriginal);
    if (ids.has(id)) throw new Error(`ID repetido: ${id}`);
    ids.add(id);
    if (nivel === 0) {
      const idAnterior = magia.id;
      if (!/^cantrip_\d{3}$/.test(idAnterior) || !linhas[i - 3]?.includes(`"id": "${idAnterior}"`)) {
        throw new Error(`ID legado inesperado: ${magia.nome}`);
      }
      linhas[i - 3] = `    "id": "${id}",`;
      linhas.splice(i - 2, 0, `    "idLegado": "${idAnterior}",`);
      i++;
    } else {
      linhas.splice(i, 0, `    "id": "${id}",`);
      i++;
    }
    linhas.splice(i + 1, 0, `    "nomeOriginal": ${JSON.stringify(nomeOriginal)},`);
    i++;
    indice++;
  }
  if (indice !== magias.length) throw new Error(`Quantidade inesperada em ${arquivo}: ${indice}/${magias.length}`);
  const atualizado = linhas.join(finais);
  JSON.parse(atualizado);
  fs.writeFileSync(arquivo, atualizado);
  console.log(`${path.basename(arquivo)}: ${indice} IDs`);
}
