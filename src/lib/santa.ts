import { randomUUID } from "node:crypto";
import { Firestore } from "@google-cloud/firestore";

export const MAX_CARTA_LENGTH = 500;
const MAX_CARTAS_RECIENTES = 30;
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || "gdp-event-exl6nd";
const DATABASE_ID =
  process.env.FIRESTORE_DATABASE_ID || "jr-12-dias-de-gemini-database";
const COLECCION_CARTAS = "cartas";

export interface DatosCarta {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface CartaRegistro extends DatosCarta {
  id: string;
  respuesta: string;
  creadaEn: string;
}

type PlantillaRespuesta = (datos: DatosCarta) => string;

const PLANTILLAS_SANTA: PlantillaRespuesta[] = [
  ({ nombre, ciudad }) =>
    `¡Jo, jo, jo! Querido/a ${nombre} en ${ciudad}:

Muchas gracias por tu hermosa carta; llegó directo a mi escritorio en el Polo Norte mientras nevaba suavemente sobre el taller. Los elfos la leyeron con una gran sonrisa y ya la guardaron en el libro dorado de esta Navidad.

Rodolfo acaba de asomarse por la ventana con su nariz brillante para recordarme que el trineo está casi listo para despegar rumbo a ${ciudad}. Sigue compartiendo alegría y buenos deseos con quienes te rodean.

Con mucho cariño navideño,
Santa Claus, Polo Norte`,

  ({ nombre, ciudad }) =>
    `¡Saludos mágicos desde el Polo Norte, ${nombre}!

Agradezco de corazón las palabras que me enviaste desde ${ciudad}. Tu carta me llenó de alegría en medio del ajetreo del taller, donde los elfos envuelven ilusiones y cantan villancicos sin parar.

Esta noche estaremos revisando la ruta del trineo junto a Rodolfo para asegurarnos de que la magia de la Navidad ilumine cada rincón de ${ciudad}. Nunca dejes de soñar en grande.

Un abrazo cálido junto a la chimenea,
Santa Claus, Polo Norte`,

  ({ nombre, ciudad }) =>
    `¡Ho, ho, ho! Hola, ${nombre}:

¡Qué alegría recibir tu carta desde ${ciudad}! En cuanto cayó en nuestro buzón mágico, los elfos la celebraron con chocolate caliente y galletas de jengibre. Gracias por tomarte el tiempo de escribirme con tanta sinceridad.

Rodolfo y el resto de los renos ya están practicando el vuelo para que el trineo cruce el cielo de ${ciudad} con puntualidad y mucha luz. Guarda siempre esa bondad en tu corazón.

Tu amigo del Polo Norte,
Santa Claus, Polo Norte`,

  ({ nombre, ciudad }) =>
    `Querido/a ${nombre}, hasta ${ciudad} te envío un saludo lleno de magia:

Muchas gracias por tu carta; cada línea llegó cargada de espíritu navideño. Aquí en el Polo Norte, los elfos trabajan con entusiasmo mientras yo preparo el mapa estelar para guiar el trineo en Nochebuena.

Rodolfo me prometió iluminar especialmente el camino hacia ${ciudad} para llevar esperanza, paz y buenos momentos a tu hogar. ¡Feliz Navidad!

Con afecto eterno,
Santa Claus, Polo Norte`,
];

/**
 * Genera la respuesta de Santa a partir de los datos de la carta.
 *
 * Punto de extensión: para conectar un modelo de IA (p. ej. Gemini),
 * basta con convertir esta función en `async` o reemplazar su cuerpo
 * manteniendo la firma de entrada y salida.
 */
export function generarRespuesta({ nombre, ciudad, carta }: DatosCarta): string {
  const semilla = `${nombre}:${ciudad}:${carta.length}`;
  let acumulador = 0;
  for (let i = 0; i < semilla.length; i += 1) {
    acumulador = (acumulador + semilla.charCodeAt(i)) % PLANTILLAS_SANTA.length;
  }

  const plantilla = PLANTILLAS_SANTA[acumulador] ?? PLANTILLAS_SANTA[0];
  return plantilla({ nombre, ciudad, carta });
}

const globalForSanta = globalThis as typeof globalThis & {
  __firestoreSanta?: Firestore;
  __firestoreDatabaseId?: string;
};

function obtenerFirestore(): Firestore {
  if (
    !globalForSanta.__firestoreSanta ||
    globalForSanta.__firestoreDatabaseId !== DATABASE_ID
  ) {
    globalForSanta.__firestoreSanta = new Firestore({
      projectId: PROJECT_ID,
      databaseId: DATABASE_ID,
    });
    globalForSanta.__firestoreDatabaseId = DATABASE_ID;
  }
  return globalForSanta.__firestoreSanta;
}

/**
 * Almacena la carta en Firestore junto con la respuesta de Santa.
 */
export async function guardarCarta(
  datos: DatosCarta,
  respuestaPersonalizada?: string
): Promise<CartaRegistro> {
  const registro: CartaRegistro = {
    id: randomUUID(),
    nombre: datos.nombre,
    ciudad: datos.ciudad,
    carta: datos.carta,
    respuesta: respuestaPersonalizada ?? generarRespuesta(datos),
    creadaEn: new Date().toISOString(),
  };

  await obtenerFirestore()
    .collection(COLECCION_CARTAS)
    .doc(registro.id)
    .set(registro);

  return registro;
}

/**
 * Devuelve la lista de cartas recientes ordenadas de más nueva a más antigua desde Firestore.
 */
export async function obtenerCartasRecientes(): Promise<CartaRegistro[]> {
  const snapshot = await obtenerFirestore()
    .collection(COLECCION_CARTAS)
    .orderBy("creadaEn", "desc")
    .limit(MAX_CARTAS_RECIENTES)
    .get();

  return snapshot.docs.map((doc) => doc.data() as CartaRegistro);
}
