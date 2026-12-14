// Opções canônicas compartilhadas pela ficha e pelo formulário de criação.
window.DND_PERSONAGEM_OPTIONS = {
 edicoesRegras: [["2024", "D&D 2024"], ["2014", "D&D 2014"]],
 especies2024: [["aasimar", "Aasimar"], ["dragonborn", "Draconato"], ["dwarf", "Anão"], ["elf", "Elfo"], ["gnome", "Gnomo"], ["goliath", "Golias"], ["halfling", "Halfling"], ["human", "Humano"], ["orc", "Orc"], ["tiefling", "Tiefling"]],
 linhagens2024: {
  dragonborn: [["black-dragon", "Dragão Negro"], ["blue-dragon", "Dragão Azul"], ["brass-dragon", "Dragão de Latão"], ["bronze-dragon", "Dragão de Bronze"], ["copper-dragon", "Dragão de Cobre"], ["gold-dragon", "Dragão de Ouro"], ["green-dragon", "Dragão Verde"], ["red-dragon", "Dragão Vermelho"], ["silver-dragon", "Dragão de Prata"], ["white-dragon", "Dragão Branco"]],
  elf: [["drow", "Drow"], ["high-elf", "Alto Elfo"], ["wood-elf", "Elfo Silvestre"]],
  gnome: [["forest-gnome", "Gnomo da Floresta"], ["rock-gnome", "Gnomo das Rochas"]],
  goliath: [["cloud-giant", "Gigante das Nuvens"], ["fire-giant", "Gigante do Fogo"], ["frost-giant", "Gigante do Gelo"], ["hill-giant", "Gigante das Colinas"], ["stone-giant", "Gigante da Pedra"], ["storm-giant", "Gigante da Tempestade"]],
  tiefling: [["abyssal", "Abissal"], ["chthonic", "Ctônico"], ["infernal", "Infernal"]],
 },
 classes: [["barbaro","Bárbaro"],["bardo","Bardo"],["bruxo","Bruxo"],["clerigo","Clérigo"],["druida","Druida"],["feiticeiro","Feiticeiro"],["guerreiro","Guerreiro"],["ladino","Ladino"],["mago","Mago"],["monge","Monge"],["paladino","Paladino"],["patrulheiro","Patrulheiro"]],
 races: [["Humano","Humano","humano"],["Elfo","Elfo","elfo"],["Anão","Anão","anao"],["Halfling","Halfling","halfling"],["Tiefling","Tiefling","tiefling"],["Draconato","Draconato","draconato"],["Gnomo","Gnomo","gnomo"],["Meio-Orc","Meio-Orc","meio_orc"],["Meio-Elfo","Meio-Elfo","meio_elfo"]],
 alignments: ["Leal e Bom (LB)","Neutro e Bom (NB)","Caótico e Bom (CB)","Leal e Neutro (LN)","Neutro (N)","Caótico e Neutro (CN)","Leal e Mau (LM)","Neutro e Mau (NM)","Caótico e Mau (CM)"],
 subclasses: {
  barbaro: [
    "Caminho do Berserker", "Caminho do Coração Selvagem", "Caminho da Árvore do Mundo", "Caminho do Zelote",
  ],
  bardo: [
    "Colégio da Dança", "Colégio do Glamour", "Colégio do Conhecimento", "Colégio da Bravura",
  ],
  clerigo: [
    "Domínio da Vida",
    "Domínio da Luz",
    "Domínio da Trapaça",
    "Domínio da Guerra",
  ],
  druida: [
    "Círculo da Terra", "Círculo da Lua", "Círculo do Mar", "Círculo das Estrelas",
  ],
  guerreiro: [
    "Mestre de Batalha",
    "Campeão",
    "Cavaleiro Arcano",
    "Guerreiro Psiônico",
  ],
  monge: [
    "Guerreiro da Misericórdia", "Guerreiro das Sombras", "Guerreiro dos Elementos", "Guerreiro da Mão Aberta",
  ],
  paladino: [
    "Juramento da Devoção", "Juramento da Glória", "Juramento dos Antigos", "Juramento da Vingança",
  ],
  patrulheiro: [
    "Mestre das Feras", "Andarilho Feérico", "Perseguidor Sombrio", "Caçador",
  ],
  ladino: [
    "Trapaceiro Arcano", "Assassino", "Lâmina Psiônica", "Ladrão",
  ],
  feiticeiro: [
    "Feitiçaria Aberrante",
    "Feitiçaria Mecânica",
    "Feitiçaria Dracônica",
    "Feitiçaria Selvagem",
  ],
  bruxo: [
    "Patrono Arquifada", "Patrono Celestial", "Patrono Infernal", "Patrono Grande Antigo",
  ],
  mago: [
    "Abjurador", "Adivinho", "Evocador", "Ilusionista",
  ],
},
 subclassesLegado2014: {
  barbaro: ["Caminho do Berserker", "Caminho do Totem Guerreiro", "Caminho do Arauto da Tempestade", "Caminho do Zelote", "Caminho do Guardião Ancestral", "Caminho da Besta", "Caminho da Magia Selvagem"],
  bardo: ["Colégio do Conhecimento", "Colégio da Bravura", "Colégio do Glamour", "Colégio das Espadas", "Colégio dos Sussurros", "Colégio da Eloquência", "Colégio da Criação"],
  bruxo: ["O Arquifada", "O Demônio", "O Grande Antigo", "O Imortal", "O Celestial", "A Lâmina Maldita", "O Gênio", "O Morto-Vivo", "O Indizível"],
  druida: ["Círculo da Terra", "Círculo da Lua", "Círculo dos Sonhos", "Círculo do Pastor", "Círculo dos Esporos", "Círculo das Estrelas", "Círculo do Fogo Selvagem"],
  ladino: ["Ladrão", "Assassino", "Trapaceiro Arcano", "Inquisitivo", "Mestre", "Batedor", "Fantasma", "Espadachim", "Soulknife"],
  mago: ["Abjuração", "Adivinhação", "Encantamento", "Evocação", "Ilusão", "Necromancia", "Transmutação", "Conjuração", "Lâmina Cantante", "Ordem dos Escribas", "Magia de Guerra", "Graviturgy", "Chronurgy"],
  monge: ["Caminho da Mão Aberta", "Caminho das Sombras", "Caminho dos Quatro Elementos", "Caminho da Alma Solar", "Caminho do Mestre Bêbado", "Caminho do Kensei", "Caminho da Misericórdia", "Caminho do Eu Astral"],
  paladino: ["Juramento da Devoção", "Juramento dos Antigos", "Juramento da Vingança", "Juramento da Conquista", "Juramento da Redenção", "Juramento da Glória", "Juramento da Coroa", "Juramento dos Vigias"],
  patrulheiro: ["Caçador", "Mestre das Feras", "Andarilho do Horizonte", "Matador de Monstros", "Caçador das Trevas", "Guardião do Enxame", "Andarilho Feérico"],
  clerigo: [
    "Domínio do Conhecimento",
    "Domínio da Vida",
    "Domínio da Luz",
    "Domínio da Natureza",
    "Domínio da Tempestade",
    "Domínio da Enganação",
    "Domínio da Guerra",
  ],
  feiticeiro: [
    "Linhagem Dracônica",
    "Magia Selvagem",
  ],
  guerreiro: [
    "Campeão",
    "Mestre de Batalha",
    "Cavaleiro Arcano",
  ],
 },
 regrasSubclasse: {
  barbaro: { nome: "Subclasse de Bárbaro", nivel: 3 },
  bardo: { nome: "Colégio de Bardo", nivel: 3 },
  bruxo: { nome: "Subclasse de Bruxo", nivel: 3 },
  clerigo: { nome: "Domínio Divino", nivel: 3 },
  druida: { nome: "Subclasse de Druida", nivel: 3 },
  feiticeiro: { nome: "Origem Feiticeira", nivel: 3 },
  guerreiro: { nome: "Arquétipo Marcial", nivel: 3 },
  ladino: { nome: "Subclasse de Ladino", nivel: 3 },
  mago: { nome: "Subclasse de Mago", nivel: 3 },
  monge: { nome: "Subclasse de Monge", nivel: 3 },
  paladino: { nome: "Juramento Sagrado", nivel: 3 },
  patrulheiro: { nome: "Arquétipo de Patrulheiro", nivel: 3 },
},
 regrasSubclasseLegado2014: {
  barbaro: { nome: "Caminho Primitivo", nivel: 3 },
  bardo: { nome: "Colégio de Bardo", nivel: 3 },
  bruxo: { nome: "Patrono Transmundano", nivel: 1 },
  clerigo: { nome: "Domínio Divino", nivel: 1 },
  druida: { nome: "Círculo Druídico", nivel: 2 },
  feiticeiro: { nome: "Origem Feiticeira", nivel: 1 },
  guerreiro: { nome: "Arquétipo Marcial", nivel: 3 },
  ladino: { nome: "Arquétipo Ladino", nivel: 3 },
  mago: { nome: "Tradição Arcana", nivel: 2 },
  monge: { nome: "Tradição Monástica", nivel: 3 },
  paladino: { nome: "Juramento Sagrado", nivel: 3 },
  patrulheiro: { nome: "Arquétipo de Patrulheiro", nivel: 3 },
 },
 subracas: {
  humano: null,
  elfo: ["Alto Elfo", "Elfo da Floresta", "Drow"],
  anao: ["Anão da Colina", "Anão da Montanha"],
  halfling: ["Pés-Leves", "Robusto"],
  tiefling: null,
  draconato: [
    "Negro (Ácido)",
    "Azul (Elétrico)",
    "Verde (Veneno)",
    "Vermelho (Fogo)",
    "Branco (Frio)",
  ],
  gnomo: ["Floresta", "Rochas"],
  meio_orc: null,
  meio_elfo: null,
}
};
function preencherOpcoesFicha(select, opcoes, placeholder) { if (!select || select.dataset.opcoesCompartilhadas === 'true') return; select.replaceChildren(); const p=document.createElement('option'); p.value=''; p.textContent=placeholder; select.appendChild(p); opcoes.forEach(item=>{const o=document.createElement('option');o.value=item[0];o.textContent=item[1];select.appendChild(o);});select.dataset.opcoesCompartilhadas='true';}
document.addEventListener('DOMContentLoaded',()=>{if(document.getElementById('formCriarPersonagem'))return;preencherOpcoesFicha(document.getElementById('classeNomeID'),window.DND_PERSONAGEM_OPTIONS.classes,'Selecione uma classe');preencherOpcoesFicha(document.getElementById('racaID'),window.DND_PERSONAGEM_OPTIONS.races.map(([v,l])=>[v,l]),'Selecione uma raça');const a=document.getElementById('alinhamentoID');if(a&&!a.dataset.opcoesCompartilhadas){a.innerHTML='';preencherOpcoesFicha(a,window.DND_PERSONAGEM_OPTIONS.alignments.map(v=>[v,v]),'Selecione um alinhamento');a.value='Neutro (N)';}});
