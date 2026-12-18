import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import {
  MAX_CARTA_LENGTH,
  guardarCarta,
  obtenerCartasRecientes,
} from "@/lib/santa";

const MODELO_GEMINI = "gemini-3.8-flash";
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || "gdp-event-exl6nd";
const LOCATION = "global";

const ai = new GoogleGenAI({
  vertexai: true,
  project: PROJECT_ID,
  location: LOCATION,
});

const INSTRUCCION_SANTA = `Eres Santa Claus respondiendo cartas desde tu taller en el Polo Norte.
Escribe una postal navideña cálida, mágica y personalizada en español.
- Dirígete a la persona por su nombre y menciona su ciudad.
- Responde de forma cercana y específica a lo que escribió en su carta.
- Incluye algún detalle encantador del Polo Norte (los elfos, Rodolfo, el trineo o la nieve).
- Mantén un tono alegre, respetuoso y apto para toda la familia (máximo 3 párrafos breves).
- Firma al final como "Santa Claus Roldan, Polo Norte".`;

export async function GET() {
  try {
    const cartas = await obtenerCartasRecientes();
    return NextResponse.json({ cartas }, { status: 200 });
  } catch (error) {
    console.error("Error al obtener cartas desde Firestore:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar las cartas recientes." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud debe ser JSON válido." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Datos inválidos en la solicitud." },
      { status: 400 }
    );
  }

  const { nombre, ciudad, carta } = body as Record<string, unknown>;

  const nombreLimpio = typeof nombre === "string" ? nombre.trim() : "";
  const ciudadLimpia = typeof ciudad === "string" ? ciudad.trim() : "";
  const cartaLimpia = typeof carta === "string" ? carta.trim() : "";

  if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
    return NextResponse.json(
      { error: "Por favor completa tu nombre, tu ciudad y tu carta para Santa." },
      { status: 400 }
    );
  }

  if (cartaLimpia.length > MAX_CARTA_LENGTH) {
    return NextResponse.json(
      {
        error: `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`,
      },
      { status: 400 }
    );
  }

  try {
    const promptUsuario = `Nombre: ${nombreLimpio}\nCiudad: ${ciudadLimpia}\nCarta:\n${cartaLimpia}`;

    const aiResponse = await ai.models.generateContent({
      model: MODELO_GEMINI,
      contents: promptUsuario,
      config: {
        systemInstruction: INSTRUCCION_SANTA,
      },
    });

    const respuesta = aiResponse.text?.trim();
    if (!respuesta) {
      return NextResponse.json(
        {
          error:
            "Santa no pudo redactar su respuesta en este momento. Intenta nuevamente.",
        },
        { status: 502 }
      );
    }

    const registro = await guardarCarta(
      {
        nombre: nombreLimpio,
        ciudad: ciudadLimpia,
        carta: cartaLimpia,
      },
      respuesta
    );

    return NextResponse.json({ respuesta, carta: registro }, { status: 201 });
  } catch (error) {
    console.error("Error al generar respuesta de Santa con Vertex AI:", error);
    return NextResponse.json(
      {
        error:
          "No fue posible conectar con el taller de Santa en Vertex AI. Verifica la configuración del proyecto y credenciales.",
      },
      { status: 500 }
    );
  }
}
