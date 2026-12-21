import type { Category, CreatureGroup } from "@/db/schema";

type Seed = {
  commonName: string;
  scientificName: string | null;
  category: Category;
  group: CreatureGroup;
  tip?: string | null;
};

/** Catálogo inicial (seção 10 da especificação). Nomes científicos e textos "Sobre o bicho" a revisar. */
export const initialCatalog: Seed[] = [
  // Comuns
  { category: "comum", group: "peixe", commonName: "Peixe-borboleta", scientificName: "Chaetodon striatus", tip: "Peixe achatado, branco com faixas escuras verticais e uma faixa preta que esconde o olho. Costuma nadar em casal, perto das pedras." },
  { category: "comum", group: "peixe", commonName: "Coió", scientificName: "Dactylopterus volitans", tip: "Vive sobre fundos de areia e cascalho. Quando se assusta, abre as nadadeiras peitorais enormes, com pintas azuis, como se fossem asas." },
  { category: "comum", group: "outro", commonName: "Verme árvore-de-natal", scientificName: "Spirobranchus giganteus", tip: "Verme que mora num tubo dentro do coral ou da pedra. Só aparecem dois \"pinheirinhos\" coloridos, que somem num piscar se você chegar perto." },
  { category: "comum", group: "peixe", commonName: "Maria-da-toca", scientificName: "Parablennius pilicornis", tip: "Peixinho que vive em buracos nas pedras e só põe a cabeça para fora para espiar. Tem pequenos tentáculos sobre os olhos." },
  { category: "comum", group: "peixe", commonName: "Frade", scientificName: "Pomacanthus paru", tip: "Peixe-anjo preto com escamas de borda amarela; o jovem é preto com faixas amarelas. Curioso, costuma chegar perto dos mergulhadores." },
  { category: "comum", group: "crustaceo", commonName: "Caranguejo-aranha", scientificName: "Stenorhynchus seticornis", tip: "Caranguejo pequeno, de pernas longas e finíssimas e corpo listrado em forma de seta. Procure nas frestas das pedras, muitas vezes junto a anêmonas." },
  // Possíveis
  { category: "possivel", group: "peixe", commonName: "Sabonete", scientificName: "Halichoeres poeyi", tip: "Bodião esverdeado, comprido e ágil, que nada sem parar perto do fundo. À noite, se enterra na areia para dormir." },
  { category: "possivel", group: "peixe", commonName: "Salema", scientificName: "Anisotremus virginicus", tip: "Peixe amarelo com listras azuis brilhantes e duas faixas pretas na cabeça. Costuma ficar em grupo, quase parado, perto das pedras." },
  { category: "possivel", group: "peixe", commonName: "Baiacu-de-espinho", scientificName: "Chilomycterus spinosus", tip: "Baiacu de olhos grandes, coberto de espinhos curtos. Quando ameaçado, incha e vira uma bola espinhosa. Gosta de ficar escondido sob as pedras." },
  { category: "possivel", group: "tartaruga", commonName: "Tartaruga marinha", scientificName: "Chelonia mydas / Eretmochelys imbricata", tip: "Vale a tartaruga-verde ou a de pente. Muitas vezes está comendo algas nas pedras ou subindo para respirar. Observe de longe, sem tocar." },
  { category: "possivel", group: "molusco", commonName: "Polvo", scientificName: "Octopus sp.", tip: "Mestre da camuflagem: muda de cor e de textura num instante. Procure tocas com conchas e restos de caranguejo na entrada e um par de olhos espiando." },
  { category: "possivel", group: "outro", commonName: "Pepino-do-mar", scientificName: "Isostichopus badionotus", tip: "Parente da estrela-do-mar, mole e alongado, que se arrasta devagar sobre a areia. Costuma ser alaranjado ou marrom, com manchas escuras." },
  { category: "possivel", group: "peixe", commonName: "Linguado", scientificName: "Bothus ocellatus", tip: "Peixe achatado que vive deitado na areia e muda de cor para sumir no fundo. Os dois olhos ficam do mesmo lado do corpo: procure olhos na areia." },
  { category: "possivel", group: "peixe", commonName: "Peixe-trombeta", scientificName: "Aulostomus strigosus", tip: "Peixe longo e fino, de focinho em forma de trombeta. Gosta de ficar parado na vertical, de cabeça para baixo, imitando um galho." },
  // Raras
  { category: "rara", group: "molusco", commonName: "Lula", scientificName: "Doryteuthis plei", tip: "Corpo alongado e quase transparente, com nadadeiras nas laterais. Nada em pequenos grupos na meia-água e muda de cor muito rápido." },
  { category: "rara", group: "raia", commonName: "Raia-manteiga", scientificName: "Hypanus sp.", tip: "Raia de disco em forma de losango e cauda longa com ferrão. Passa boa parte do tempo parada sobre a areia, às vezes meio enterrada." },
  { category: "rara", group: "raia", commonName: "Raia-borboleta", scientificName: "Gymnura altavela", tip: "Raia muito larga e achatada, de cauda curtinha. Fica enterrada na areia, então muitas vezes só se percebe o contorno do disco." },
  { category: "rara", group: "raia", commonName: "Raia-chita", scientificName: "Aetobatus narinari", tip: "Nada com elegância na meia-água, como se voasse. Tem o dorso escuro cheio de pintas brancas e uma cauda muito longa." },
  { category: "rara", group: "peixe", commonName: "Moreia-pintada", scientificName: "Gymnothorax moringa", tip: "Corpo de serpente, claro e cheio de pintas escuras. Fica na toca abrindo e fechando a boca: é assim que respira, não é ameaça." },
  { category: "rara", group: "peixe", commonName: "Cavalo-marinho", scientificName: "Hippocampus reidi", tip: "Nada em pé e se prende pela cauda em algas, gorgônias ou cordas. Muito bem camuflado: procure devagar, perto do fundo." },
  { category: "rara", group: "peixe", commonName: "Peixe-escorpião", scientificName: "Scorpaena plumieri", tip: "Imóvel e camuflado sobre as pedras, parece parte do fundo. Tem espinhos venenosos: nunca encoste. Ao nadar, mostra manchas escuras sob as nadadeiras." },
];
