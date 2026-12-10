import type { Category } from "@/db/schema";

type Seed = {
  commonName: string;
  scientificName: string | null;
  category: Category;
  tip?: string | null;
};

/** Catálogo inicial (seção 10 da especificação). Nomes científicos a revisar. */
export const initialCatalog: Seed[] = [
  // Comuns
  { category: "comum", commonName: "Peixe-borboleta", scientificName: "Chaetodon striatus" },
  { category: "comum", commonName: "Coió", scientificName: "Dactylopterus volitans" },
  { category: "comum", commonName: "Verme árvore-de-natal", scientificName: "Spirobranchus giganteus" },
  { category: "comum", commonName: "Maria-da-toca", scientificName: "Parablennius pilicornis" },
  { category: "comum", commonName: "Frade", scientificName: "Pomacanthus paru" },
  { category: "comum", commonName: "Caranguejo-aranha", scientificName: "Stenorhynchus seticornis" },
  // Possíveis
  { category: "possivel", commonName: "Sabonete", scientificName: "Halichoeres poeyi" },
  { category: "possivel", commonName: "Salema", scientificName: "Anisotremus virginicus" },
  { category: "possivel", commonName: "Baiacu-de-espinho", scientificName: "Chilomycterus spinosus" },
  { category: "possivel", commonName: "Tartaruga marinha", scientificName: "Chelonia mydas / Eretmochelys imbricata" },
  { category: "possivel", commonName: "Polvo", scientificName: "Octopus sp." },
  { category: "possivel", commonName: "Pepino-do-mar", scientificName: "Isostichopus badionotus" },
  { category: "possivel", commonName: "Linguado", scientificName: "Bothus ocellatus", tip: "Procure olhos na areia." },
  { category: "possivel", commonName: "Peixe-trombeta", scientificName: "Aulostomus strigosus" },
  // Raras
  { category: "rara", commonName: "Lula", scientificName: "Doryteuthis plei" },
  { category: "rara", commonName: "Raia-manteiga", scientificName: "Hypanus sp." },
  { category: "rara", commonName: "Raia-borboleta", scientificName: "Gymnura altavela" },
  { category: "rara", commonName: "Raia-chita", scientificName: "Aetobatus narinari" },
  { category: "rara", commonName: "Moreia-pintada", scientificName: "Gymnothorax moringa" },
  { category: "rara", commonName: "Cavalo-marinho", scientificName: "Hippocampus reidi" },
  { category: "rara", commonName: "Peixe-escorpião", scientificName: "Scorpaena plumieri" },
];
