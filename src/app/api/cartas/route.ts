import { NextResponse } from "next/server";
import { obtenerCartasRecientes } from "@/lib/santa";

export const dynamic = "force-dynamic";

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
