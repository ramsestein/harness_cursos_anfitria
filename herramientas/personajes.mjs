/**
 * La gente de los cursos: siempre las mismas personas inventadas, con diez caras cada una.
 * Se piden por su nombre («lola») o con otro nombre para esa historia («lola|Doña Pino»).
 * Dibujos: Avataaars, de Pablo Stanley, con DiceBear.
 */
import { createAvatar } from "@dicebear/core";
import * as avataaars from "@dicebear/avataaars";

const CARAS = {
  normal: ["default", "defaultNatural", "twinkle"], contento: ["happy", "raisedExcitedNatural", "smile"], triste: ["default", "sadConcernedNatural", "sad"],
  preocupado: ["side", "sadConcerned", "concerned"], enfadado: ["squint", "angryNatural", "grimace"], sorprendido: ["surprised", "raisedExcited", "disbelief"],
  serio: ["default", "flatNatural", "serious"], duda: ["side", "upDownNatural", "serious"], llora: ["cry", "sadConcernedNatural", "sad"], calma: ["closed", "defaultNatural", "smile"],
};
const [CLARA, MEDIA, MORENA, OSCURA, NEGRA] = ["ffdbb4", "edb98a", "d08b5b", "ae5d29", "614335"];

/** quién es, y cómo se le dibuja */
export const PERSONAJES = {
  lola: ["Lola", "mujer mayor, canaria, con moño gris", { top: ["bun"], hairColor: ["c9c9c9"], skinColor: [CLARA], clothing: ["collarAndSweater"], clothesColor: ["a7ffc4"], accessories: ["prescription02"], accessoriesProbability: 100 }],
  julio: ["Julio", "hombre mayor, calvo, con barba blanca", { topProbability: 0, facialHair: ["beardLight"], facialHairColor: ["ecdcbf"], facialHairProbability: 100, skinColor: [MEDIA], clothing: ["collarAndSweater"], clothesColor: ["65c9ff"], accessories: ["prescription01"], accessoriesProbability: 100 }],
  carmen: ["Carmen", "voluntaria de mediana edad, pelo castaño a media melena", { top: ["bob"], hairColor: ["724133"], skinColor: [MEDIA], clothing: ["shirtScoopNeck"], clothesColor: ["ffcf00"] }],
  paco: ["Paco", "hombre de mediana edad, bigote, trabajador", { top: ["theCaesar"], hairColor: ["4a312c"], facialHair: ["moustacheMagnum"], facialHairColor: ["4a312c"], facialHairProbability: 100, skinColor: [MEDIA], clothing: ["overall"], clothesColor: ["25557c"] }],
  yaiza: ["Yaiza", "mujer joven canaria, melena rizada", { top: ["curly"], hairColor: ["4a312c"], skinColor: [MEDIA], clothing: ["shirtCrewNeck"], clothesColor: ["ff5c5c"] }],
  dani: ["Dani", "chico joven con sudadera", { top: ["shaggyMullet"], hairColor: ["a55728"], skinColor: [CLARA], clothing: ["hoodie"], clothesColor: ["5199e4"] }],
  fatima: ["Fátima", "mujer joven con hiyab, madre", { top: ["hijab"], hatColor: ["00afcc"], skinColor: [MORENA], clothing: ["collarAndSweater"], clothesColor: ["2f3f63"] }],
  samir: ["Samir", "hombre joven marroquí, barba corta", { top: ["shortFlat"], hairColor: ["2c1b18"], facialHair: ["beardMedium"], facialHairColor: ["2c1b18"], facialHairProbability: 100, skinColor: [MORENA], clothing: ["shirtVNeck"], clothesColor: ["929598"] }],
  ousmane: ["Ousmane", "hombre joven senegalés", { top: ["shortCurly"], hairColor: ["2c1b18"], skinColor: [NEGRA], clothing: ["hoodie"], clothesColor: ["2c7a47"] }],
  aminata: ["Aminata", "mujer joven africana, pelo afro", { top: ["fro"], hairColor: ["2c1b18"], skinColor: [NEGRA], clothing: ["shirtScoopNeck"], clothesColor: ["ffafb9"] }],
  marisol: ["Marisol", "mujer latinoamericana de mediana edad, melena negra", { top: ["straight02"], hairColor: ["2c1b18"], skinColor: [OSCURA], clothing: ["shirtVNeck"], clothesColor: ["ffffb1"] }],
  andres: ["Andrés", "hombre latinoamericano, gorra y peto de trabajo", { top: ["shortRound"], hairColor: ["2c1b18"], skinColor: [OSCURA], clothing: ["overall"], clothesColor: ["ff5c5c"] }],
  vega: ["Vega", "profesional: médica, abogada o trabajadora social, con chaqueta y gafas", { top: ["straightAndStrand"], hairColor: ["2c1b18"], skinColor: [CLARA], clothing: ["blazerAndShirt"], clothesColor: ["50648c"], accessories: ["round"], accessoriesProbability: 100 }],
  tomas: ["Tomás", "profesional: médico, funcionario o jefe, con chaqueta", { top: ["shortWaved"], hairColor: ["724133"], facialHair: ["beardLight"], facialHairColor: ["724133"], facialHairProbability: 100, skinColor: [CLARA], clothing: ["blazerAndSweater"], clothesColor: ["3c4f5c"] }],
  lin: ["Lin", "mujer joven asiática, tendera o compañera de trabajo", { top: ["straight01"], hairColor: ["2c1b18"], skinColor: [CLARA], clothing: ["graphicShirt"], clothesColor: ["b1e2ff"], clothingGraphic: ["diamond"] }],
  nico: ["Nico", "adolescente, melena rubia y rapado a los lados", { top: ["shavedSides"], hairColor: ["b58143"], skinColor: [MEDIA], clothing: ["graphicShirt"], clothesColor: ["262e33"], clothingGraphic: ["skullOutline"] }],
  rosa: ["Rosa", "mujer mayor africana o caribeña, con turbante de colores", { top: ["turban"], hatColor: ["ffcf00"], skinColor: [NEGRA], clothing: ["shirtCrewNeck"], clothesColor: ["c8141e"] }],
  ivan: ["Iván", "hombre de mediana edad, serio, pelo muy corto", { top: ["sides"], hairColor: ["4a312c"], skinColor: [CLARA], clothing: ["hoodie"], clothesColor: ["262e33"], facialHair: ["beardLight"], facialHairColor: ["4a312c"], facialHairProbability: 100 }],
};

export function partes(pedido) {
  const [quien, nombre] = String(pedido).split("|").map((x) => x.trim());
  return { quien, nombre: nombre || PERSONAJES[quien]?.[0] };
}
export function dibujar(quien, animo) {
  const [eyes, eyebrows, mouth] = CARAS[animo];
  return createAvatar(avataaars, {
    seed: quien, style: ["default"], accessoriesProbability: 0, facialHairProbability: 0, ...PERSONAJES[quien][2], eyes: [eyes], eyebrows: [eyebrows], mouth: [mouth],
  }).toString().replace(/<metadata[\s\S]*?<\/metadata>/, "");
}
