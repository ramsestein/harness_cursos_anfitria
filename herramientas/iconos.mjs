/**
 * Los dibujos: emojis planos de Fluent (MIT) y banderas redondas (MIT). Se piden por su
 * nombre en inglés, como `delivery-truck`; las banderas, con el código del país: `bandera-es`.
 */
import { createRequire } from "node:module";
const pide = createRequire(import.meta.url);
const EMOJIS = pide("@iconify-json/fluent-emoji-flat/icons.json");
const BANDERAS = pide("@iconify-json/circle-flags/icons.json");

const de = (nombre) => {
  const b = /^bandera-([a-z]{2}(?:-[a-z]{2,3})?)$/.exec(nombre)?.[1];
  const [juego, n] = b ? [BANDERAS, b] : [EMOJIS, nombre];
  const alias = juego.aliases?.[n]?.parent ?? n;
  return juego.icons[alias] ? { ...juego.icons[alias], lado: juego.width ?? 32 } : null;
};
export const hayIcono = (nombre) => typeof nombre === "string" && de(nombre) !== null;
export function svgDeIcono(nombre) {
  const i = de(nombre);
  const [w, h] = [i.width ?? i.lado, i.height ?? i.lado];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${i.left ?? 0} ${i.top ?? 0} ${w} ${h}">${i.body}</svg>`;
}
/** Sin las variantes de tono de piel, que no añaden nada al buscar. */
export const NOMBRES = Object.keys(EMOJIS.icons).filter((n) => !/-(light|medium|medium-light|medium-dark|dark)$/.test(n)).sort();

// Lo que más se busca en español y no se parece a su nombre en inglés
const DICE = {
  guante: "gloves", queso: "cheese", arroz: "rice", hielo: "ice", yogur: "cup-with-straw glass-of-milk", pasta: "spaghetti", aceite: "olive oil", sal: "salt", azucar: "candy", cafe: "hot-beverage", te: "teacup", zumo: "beverage-box", patata: "potato", tomate: "tomato", cebolla: "onion", ajo: "garlic", limon: "lemon", naranja: "tangerine", platano: "banana", pollo: "poultry-leg", legumbre: "beans", galleta: "cookie", sopa: "bowl steaming", cuchillo: "knife", cuchara: "spoon", plato: "plate", vaso: "cup glass", olla: "pot", sarten: "cooking", cubo: "bucket", jabon: "soap", fregona: "sponge bucket", escoba: "broom", lavadora: "basket t-shirt", mascarilla: "medical-mask", venda: "bandage", tirita: "adhesive-bandage", fiebre: "thermometer", tos: "sneezing", gafas: "glasses", audifono: "hearing-aid", martillo: "hammer", destornillador: "screwdriver", tornillo: "nut-and-bolt", herramienta: "toolbox hammer wrench", sierra: "saw", pala: "shovel", ladrillo: "brick", obra: "construction", casco: "helmet", chaleco: "safety-vest", mochila: "backpack", maleta: "luggage", bolso: "handbag", bolsa: "shopping-bags", carro: "shopping-cart", tienda: "shop convenience-store", regalo: "wrapped-gift", moneda: "coin", billete: "banknote", cuenta: "abacus receipt", grafico: "chart bar-chart", lupa: "magnifying-glass", pregunta: "question", altavoz: "loudspeaker megaphone", noticia: "newspaper", television: "television", radio: "radio", juego: "game-die puzzle", sobre: "envelope", sello: "postage", bandera: "flag", corona: "crown", estrella: "star", fuego: "fire", bombero: "firefighter fire-engine", serpiente: "snake", perro: "dog", gato: "cat", pajaro: "bird", mariposa: "butterfly", caracol: "snail", gusano: "worm", hoja: "leaf", puno: "fist", pierna: "leg", rodilla: "leg", espalda: "bone lifting", cabeza: "head", boca: "mouth", nariz: "nose", oreja: "ear", brazo: "biceps", persona: "person bust", mujer: "woman", hombre: "man", cocinero: "cook", camarero: "bell", enfermera: "health-worker", limpiador: "broom", conductor: "automobile", carretera: "motorway", semaforo: "traffic-light", gasolina: "fuel", puerta: "door", ventana: "window", mesa: "chair", sofa: "couch", ducha: "shower", puente: "bridge", montana: "mountain", bosque: "tree", nube: "cloud", tormenta: "lightning", nieve: "snowflake", luna: "moon", mundo: "globe",
  comida: "food bread rice pot-of-food", leche: "milk", pan: "bread baguette", carne: "meat cut-of-meat", pescado: "fish", fruta: "apple banana grapes", verdura: "leafy-green broccoli carrot", huevo: "egg", lata: "canned-food", agua: "water droplet potable", nevera: "ice snowflake", cocina: "cooking", horno: "fire",
  medico: "health-worker stethoscope hospital", medicina: "pill syringe", pastilla: "pill", corazon: "heart anatomical", cerebro: "brain", dolor: "face-with-head-bandage", ambulancia: "ambulance", hueso: "bone", sangre: "drop-of-blood", ojo: "eye", oido: "ear", diente: "tooth", mano: "hand", pie: "foot", embarazo: "pregnant", bebe: "baby",
  dinero: "money euro coin", banco: "bank", factura: "receipt", ahorro: "piggy money-bag", tarjeta: "credit-card", ley: "balance-scale classical", juez: "judge", policia: "police", documento: "page memo", contrato: "page memo", firma: "writing-hand", dni: "identification-card", papeles: "page-facing-up clipboard", carta: "envelope", trabajo: "briefcase", oficina: "office",
  movil: "mobile-phone", telefono: "telephone", ordenador: "laptop computer", correo: "e-mail envelope", clave: "key locked", candado: "locked", red: "globe wireless", camara: "camera", impresora: "printer", raton: "computer-mouse", teclado: "keyboard", robot: "robot",
  casa: "house", cama: "bed", bano: "bathtub shower toilet", silla: "chair wheelchair", muleta: "crutch cane", baston: "white-cane", escalera: "ladder", llave: "key", limpieza: "broom soap sponge", basura: "wastebasket", reciclar: "recycling", luz: "light-bulb electric-plug", enchufe: "electric-plug",
  huerto: "seedling potted-plant", planta: "seedling herb", semilla: "seedling beans", tierra: "potted-plant", regar: "droplet shower", bicho: "bug lady-beetle", abeja: "honeybee", arbol: "tree", flor: "flower blossom", sol: "sun", lluvia: "rain", viento: "wind-face", calor: "hot-face thermometer", playa: "beach", volcan: "volcano", isla: "island", mar: "water-wave", barco: "ship boat", avion: "airplane", autobus: "bus", coche: "automobile", camion: "truck", furgoneta: "minibus delivery-truck", bici: "bicycle",
  escuela: "school", libro: "book", lapiz: "pencil", universidad: "graduation-cap", profesor: "teacher", nino: "child boy girl", mayor: "old", familia: "family", abuela: "old-woman", abuelo: "old-man", amigos: "people", grupo: "busts people", abrazo: "hugging", saludo: "waving-hand handshake", feliz: "smiling grinning", triste: "crying pensive sad", enfado: "angry pouting", miedo: "fearful anxious", calma: "relieved", dormir: "sleeping zzz", idea: "light-bulb", atencion: "warning", prohibido: "prohibited", bien: "check-mark", mal: "cross-mark", reloj: "clock alarm watch", calendario: "calendar", mapa: "map compass", premio: "trophy medal", fiesta: "party confetti", musica: "musical guitar", voluntario: "raised-hands raising-hand", caja: "package", almacen: "package", repartir: "delivery-truck", ropa: "t-shirt coat", violencia: "stop-sign shield", escudo: "shield", ayuda: "sos handshake",
};
const llano = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export function buscarIconos(palabras, tope = 40) {
  const pide = palabras.flatMap((p) => [llano(p), ...(DICE[llano(p).replace(/s$/, "")] ?? DICE[llano(p)] ?? "").split(" ").filter(Boolean)]);
  const puntos = NOMBRES.map((n) => [pide.reduce((s, p) => s + (n === p ? 5 : n.split("-").includes(p) ? 3 : n.includes(p) ? 1 : 0), 0), n]);
  return puntos.filter(([p]) => p).sort((a, b) => b[0] - a[0] || a[1].length - b[1].length).slice(0, tope).map(([, n]) => n);
}
/** Los que más se parecen a uno que no existe, para decirlo en el error. */
export function parecidos(nombre) {
  const trozos = llano(String(nombre)).split(/[-\s_]+/).filter((t) => t.length > 2);
  const hay = buscarIconos(trozos, 6);
  if (hay.length) return hay;
  const pares = (s) => new Set(Array.from({ length: s.length - 1 }, (_, i) => s.slice(i, i + 2)));
  const mio = pares(llano(String(nombre)));
  return NOMBRES.map((n) => { const p = pares(n); return [[...mio].filter((x) => p.has(x)).length / (mio.size + p.size), n]; }).sort((a, b) => b[0] - a[0]).slice(0, 6).map(([, n]) => n);
}
