"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import type { CartaRegistro } from "@/lib/santa";

const MAX_CARTA_LENGTH = 500;

const COPOS_NIEVE = [
  { left: "4%", size: 5, duration: "13s", delay: "-2s", opacity: 0.45, mobile: true },
  { left: "11%", size: 4, duration: "16s", delay: "-9s", opacity: 0.35, mobile: false },
  { left: "18%", size: 6, duration: "14s", delay: "-5s", opacity: 0.5, mobile: true },
  { left: "25%", size: 4, duration: "18s", delay: "-11s", opacity: 0.35, mobile: false },
  { left: "32%", size: 5, duration: "15s", delay: "-3s", opacity: 0.45, mobile: true },
  { left: "39%", size: 6, duration: "17s", delay: "-14s", opacity: 0.4, mobile: false },
  { left: "46%", size: 4, duration: "12s", delay: "-7s", opacity: 0.4, mobile: true },
  { left: "53%", size: 5, duration: "19s", delay: "-1s", opacity: 0.35, mobile: false },
  { left: "60%", size: 6, duration: "14s", delay: "-10s", opacity: 0.5, mobile: true },
  { left: "67%", size: 4, duration: "16s", delay: "-4s", opacity: 0.35, mobile: false },
  { left: "74%", size: 5, duration: "13s", delay: "-8s", opacity: 0.45, mobile: true },
  { left: "81%", size: 6, duration: "17s", delay: "-12s", opacity: 0.4, mobile: false },
  { left: "88%", size: 4, duration: "15s", delay: "-6s", opacity: 0.4, mobile: true },
  { left: "94%", size: 5, duration: "14s", delay: "-3s", opacity: 0.45, mobile: true },
];

const SUGERENCIAS_RAPIDAS = [
  {
    etiqueta: "Paz y salud",
    texto:
      "Este año quiero pedir salud, paz y muchos momentos felices junto a mi familia y amigos.",
  },
  {
    etiqueta: "Regalo creativo",
    texto:
      "Me gustaría recibir algo especial para aprender y crear cosas nuevas durante el próximo año.",
  },
  {
    etiqueta: "Agradecer el año",
    texto:
      "Gracias por toda la magia de esta temporada. ¡Espero que tú, los elfos y Rodolfo tengan un gran viaje!",
  },
  {
    etiqueta: "Buena acción",
    texto:
      "Este año me esforcé por ayudar a los demás y ser mejor persona cada día. ¡Te dejo galletas junto al árbol!",
  },
];

type TabActiva = "postal" | "recientes";

function formatearFecha(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export default function HomePage() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tabActiva, setTabActiva] = useState<TabActiva>("postal");
  const [postalActual, setPostalActual] = useState<CartaRegistro | null>(null);
  const [cartasRecientes, setCartasRecientes] = useState<CartaRegistro[]>([]);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);

  const cargarRecientes = useCallback(async () => {
    try {
      const res = await fetch("/api/cartas", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { cartas?: CartaRegistro[] };
      if (Array.isArray(data.cartas)) {
        setCartasRecientes(data.cartas);
      }
    } catch {
      // Silencioso en carga inicial; se reintenta al enviar
    } finally {
      setCargandoRecientes(false);
    }
  }, []);

  useEffect(() => {
    void cargarRecientes();
  }, [cargarRecientes]);

  const aplicarSugerencia = (textoSugerencia: string) => {
    setError(null);
    setCarta((prev) => {
      const base = prev.trim();
      const combinado = base ? `${base} ${textoSugerencia}` : textoSugerencia;
      return combinado.slice(0, MAX_CARTA_LENGTH);
    });
  };

  const manejarEnvio = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setError("Por favor completa tu nombre, tu ciudad y tu carta para Santa.");
      return;
    }

    if (cartaLimpia.length > MAX_CARTA_LENGTH) {
      setError(`Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`);
      return;
    }

    setEnviando(true);
    setTabActiva("postal");

    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombreLimpio,
          ciudad: ciudadLimpia,
          carta: cartaLimpia,
        }),
      });

      const data = (await res.json()) as {
        respuesta?: string;
        carta?: CartaRegistro;
        error?: string;
      };

      const respuestaTexto = data.respuesta ?? data.carta?.respuesta;

      if (!res.ok || !respuestaTexto) {
        setError(
          data.error ?? "No pudimos entregar tu carta. Intenta nuevamente."
        );
        return;
      }

      const postalRecibida: CartaRegistro = data.carta
        ? { ...data.carta, respuesta: respuestaTexto }
        : {
            id: crypto.randomUUID(),
            nombre: nombreLimpio,
            ciudad: ciudadLimpia,
            carta: cartaLimpia,
            respuesta: respuestaTexto,
            creadaEn: new Date().toISOString(),
          };

      setPostalActual(postalRecibida);
      setCartasRecientes((prev) => [
        postalRecibida,
        ...prev.filter((item) => item.id !== postalRecibida.id),
      ]);
      setCarta("");
    } catch {
      setError(
        "Hubo un problema de conexión con el Polo Norte. Intenta de nuevo."
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="aged-paper-bg relative min-h-screen overflow-x-hidden text-[#1f1712]">
      {/* Nieve sutil en el fondo */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        {COPOS_NIEVE.map((copo, idx) => (
          <span
            key={idx}
            className={`snowflake ${copo.mobile ? "" : "hidden sm:block"}`}
            style={{
              left: copo.left,
              width: `${copo.size}px`,
              height: `${copo.size}px`,
              opacity: copo.opacity,
              animationDuration: copo.duration,
              animationDelay: copo.delay,
            }}
          />
        ))}
      </div>

      {/* Encabezado festivo */}
      <header className="relative z-10 border-b-2 border-[#c89b3c]/70 bg-[#0f3325] text-[#fbf3e1] shadow-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#e7c675] uppercase">
              Oficina Postal del Polo Norte
            </p>
            <h1 className="font-serif-display mt-1 text-2xl font-bold tracking-tight text-[#fffaf0] sm:text-3xl">
              La Correspondencia de Santa
            </h1>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#e7c675]/45 bg-[#6e1118]/80 px-3.5 py-1.5 text-xs font-medium text-[#fbf3e1]">
            <span className="h-2 w-2 rounded-full bg-[#e7c675]" aria-hidden="true" />
            Taller de los elfos abierto
          </div>
        </div>
      </header>

      {/* Contenido principal en dos paneles */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Panel izquierdo: Formulario */}
          <section
            aria-labelledby="titulo-formulario"
            className="rounded-2xl border border-[#b8860b]/35 bg-[#fbf3e1] p-6 shadow-[0_10px_30px_rgba(62,42,18,0.12)] sm:p-8 lg:col-span-5"
          >
            <div className="mb-6">
              <span className="inline-block rounded-full border border-[#6e1118]/25 bg-[#6e1118] px-3 py-1 text-xs font-semibold text-[#fbf3e1]">
                Correo directo al Polo Norte
              </span>
              <h2
                id="titulo-formulario"
                className="font-serif-display mt-3 text-2xl font-bold text-[#1f1712]"
              >
                Escribe tu carta para Santa
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#524336]">
                Cuéntale a Santa quién eres, desde dónde escribes y tus mejores
                deseos para esta Navidad.
              </p>
            </div>

            <form onSubmit={manejarEnvio} className="space-y-5" noValidate>
              <div>
                <label
                  htmlFor="nombre"
                  className="block text-sm font-semibold text-[#1f1712]"
                >
                  Tu nombre
                </label>
                <input
                  id="nombre"
                  name="nombre"
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Sofía Ramírez"
                  disabled={enviando}
                  className="mt-1.5 w-full rounded-xl border border-[#b8860b]/40 bg-[#fffaf0] px-4 py-2.5 text-sm text-[#1f1712] placeholder:text-[#7c6a58] focus:border-[#0f3325] focus:ring-2 focus:ring-[#0f3325]/25 focus:outline-none disabled:bg-[#efe4cc]"
                />
              </div>

              <div>
                <label
                  htmlFor="ciudad"
                  className="block text-sm font-semibold text-[#1f1712]"
                >
                  Tu ciudad
                </label>
                <input
                  id="ciudad"
                  name="ciudad"
                  type="text"
                  required
                  value={ciudad}
                  onChange={(e) => setCiudad(e.target.value)}
                  placeholder="Ej. Guadalajara"
                  disabled={enviando}
                  className="mt-1.5 w-full rounded-xl border border-[#b8860b]/40 bg-[#fffaf0] px-4 py-2.5 text-sm text-[#1f1712] placeholder:text-[#7c6a58] focus:border-[#0f3325] focus:ring-2 focus:ring-[#0f3325]/25 focus:outline-none disabled:bg-[#efe4cc]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="carta"
                    className="block text-sm font-semibold text-[#1f1712]"
                  >
                    Tu carta para Santa
                  </label>
                  <span
                    className={`text-xs font-semibold ${
                      carta.length >= MAX_CARTA_LENGTH
                        ? "text-[#6e1118]"
                        : "text-[#524336]"
                    }`}
                  >
                    {carta.length} / {MAX_CARTA_LENGTH}
                  </span>
                </div>
                <textarea
                  id="carta"
                  name="carta"
                  rows={5}
                  required
                  maxLength={MAX_CARTA_LENGTH}
                  value={carta}
                  onChange={(e) => setCarta(e.target.value)}
                  placeholder="Querido Santa, este año..."
                  disabled={enviando}
                  className="mt-1.5 w-full resize-y rounded-xl border border-[#b8860b]/40 bg-[#fffaf0] px-4 py-3 text-sm leading-relaxed text-[#1f1712] placeholder:text-[#7c6a58] focus:border-[#0f3325] focus:ring-2 focus:ring-[#0f3325]/25 focus:outline-none disabled:bg-[#efe4cc]"
                />
              </div>

              {/* Chips de sugerencias rápidas */}
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#524336] uppercase">
                  Sugerencias rápidas
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                    <button
                      key={sugerencia.etiqueta}
                      type="button"
                      disabled={enviando}
                      onClick={() => aplicarSugerencia(sugerencia.texto)}
                      className="rounded-full border border-[#b8860b]/50 bg-[#f5e7c8] px-3 py-1.5 text-xs font-semibold text-[#4a3207] transition hover:border-[#0f3325]/50 hover:bg-[#0f3325] hover:text-[#fbf3e1] active:scale-[0.98] disabled:opacity-50"
                    >
                      + {sugerencia.etiqueta}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#6e1118]/40 bg-[#6e1118]/10 px-4 py-3 text-sm font-semibold text-[#5a0d13]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#c89b3c]/60 bg-[#6e1118] px-5 py-3.5 text-sm font-semibold text-[#fffaf0] shadow-sm transition hover:bg-[#540c12] focus:ring-2 focus:ring-[#b8860b] focus:ring-offset-2 focus:ring-offset-[#fbf3e1] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#6e1118]/60"
              >
                {enviando ? (
                  <>
                    <span
                      className="h-4 w-4 animate-spin rounded-full border-2 border-[#e7c675]/40 border-t-[#e7c675]"
                      aria-hidden="true"
                    />
                    Los elfos están entregando tu carta...
                  </>
                ) : (
                  "Enviar carta al Polo Norte"
                )}
              </button>
            </form>
          </section>

          {/* Panel derecho: Buzón postal navideño */}
          <section
            aria-label="Buzón postal navideño"
            className="rounded-2xl border border-[#b8860b]/35 bg-[#fbf3e1] shadow-[0_10px_30px_rgba(62,42,18,0.12)] lg:col-span-7"
          >
            {/* Pestañas */}
            <div className="flex border-b border-[#b8860b]/30 px-4 pt-4 sm:px-6">
              <button
                type="button"
                onClick={() => setTabActiva("postal")}
                className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
                  tabActiva === "postal"
                    ? "border-[#6e1118] text-[#6e1118]"
                    : "border-transparent text-[#524336] hover:text-[#1f1712]"
                }`}
              >
                Postal de Santa
              </button>
              <button
                type="button"
                onClick={() => setTabActiva("recientes")}
                className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                  tabActiva === "recientes"
                    ? "border-[#6e1118] text-[#6e1118]"
                    : "border-transparent text-[#524336] hover:text-[#1f1712]"
                }`}
              >
                Cartas recientes
                <span className="rounded-full bg-[#0f3325] px-2 py-0.5 text-xs font-semibold text-[#e7c675]">
                  {cartasRecientes.length}
                </span>
              </button>
            </div>

            <div className="p-6 sm:p-8">
              {tabActiva === "postal" ? (
                enviando ? (
                  <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-[#b8860b]/50 bg-[#f6ead0] p-8 text-center">
                    <div
                      className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#e7c675] bg-[#0f3325] text-2xl text-[#e7c675] shadow-inner"
                      aria-hidden="true"
                    >
                      ✉️
                    </div>
                    <p className="font-serif-display text-xl font-bold text-[#1f1712]">
                      Los elfos están entregando tu carta...
                    </p>
                    <p className="mt-2 max-w-sm text-sm text-[#524336]">
                      Tu sobre viaja rumbo al Polo Norte para que Santa pueda
                      leerlo y sellar tu postal de regreso.
                    </p>
                  </div>
                ) : postalActual ? (
                  <div className="postcard-stamp-frame rounded-xl shadow-[0_10px_28px_rgba(62,42,18,0.16)]">
                    <article className="overflow-hidden rounded-lg border border-[#b8860b]/50 bg-[#fffaf0]">
                      {/* Borde superior estilo correo aéreo */}
                      <div className="airmail-border h-2.5 w-full" aria-hidden="true" />

                      <div className="p-5 sm:p-8">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#b8860b]/30 pb-5">
                          <div>
                            <p className="text-xs font-bold tracking-[0.18em] text-[#0f3325] uppercase">
                              Correo Aéreo · Polo Norte
                            </p>
                            <h3 className="font-serif-display mt-1 text-xl font-bold text-[#1f1712]">
                              Para: {postalActual.nombre}
                            </h3>
                            <p className="text-sm font-medium text-[#524336]">
                              Destino: {postalActual.ciudad}
                            </p>
                          </div>

                          {/* Estampilla / sello postal dentado */}
                          <div className="flex items-center gap-3">
                            <div
                              className="hidden h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-[#0f3325]/45 text-center sm:flex"
                              aria-hidden="true"
                            >
                              <span className="text-[9px] font-bold tracking-wider text-[#0f3325] uppercase">
                                Oficial
                              </span>
                              <span className="text-[10px] font-semibold text-[#6e1118]">
                                24 DIC
                              </span>
                            </div>

                            <div className="stamp-perforated flex flex-col items-center bg-[#f8ecd4] px-3.5 py-2 text-center">
                              <span className="text-base leading-none text-[#6e1118]" aria-hidden="true">
                                ❄
                              </span>
                              <span className="mt-1 text-[10px] font-bold tracking-[0.16em] text-[#6e1118] uppercase">
                                Correo Polar
                              </span>
                              <span className="text-[11px] font-semibold text-[#0f3325]">
                                Polo Norte
                              </span>
                              <span className="mt-0.5 text-[10px] font-medium text-[#524336]">
                                {formatearFecha(postalActual.creadaEn)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="font-handwriting mt-6 space-y-4 text-[1.35rem] leading-[1.65] whitespace-pre-line text-[#1f1712] sm:text-[1.48rem]">
                          {postalActual.respuesta}
                        </div>

                        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#b8860b]/40 pt-4">
                          <span className="text-xs font-semibold tracking-wider text-[#0f3325] uppercase">
                            Sello de trineo certificado
                          </span>
                          <span className="text-xs font-medium text-[#6b4c11]">
                            Oficina Postal del Polo Norte
                          </span>
                        </div>

                        <div className="mt-5 rounded-xl border border-[#b8860b]/35 bg-[#f7ecd5] p-4">
                          <p className="text-xs font-semibold tracking-wide text-[#6b4c11] uppercase">
                            Tu carta original
                          </p>
                          <p className="mt-1 text-sm italic text-[#2f241c]">
                            &ldquo;{postalActual.carta}&rdquo;
                          </p>
                        </div>
                      </div>

                      <div className="airmail-border h-2.5 w-full" aria-hidden="true" />
                    </article>
                  </div>
                ) : (
                  <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-[#b8860b]/45 bg-[#f7ecd5]/75 p-8 text-center">
                    <div
                      className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#c89b3c]/60 bg-[#6e1118] text-2xl text-[#fbf3e1]"
                      aria-hidden="true"
                    >
                      🎄
                    </div>
                    <h3 className="font-serif-display text-xl font-bold text-[#1f1712]">
                      Tu postal de Santa aparecerá aquí
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-[#524336]">
                      Completa el formulario de la izquierda y presiona{" "}
                      <span className="font-semibold text-[#1f1712]">
                        &ldquo;Enviar carta al Polo Norte&rdquo;
                      </span>{" "}
                      para recibir la respuesta personalizada de Santa.
                    </p>
                  </div>
                )
              ) : cargandoRecientes ? (
                <div className="py-12 text-center text-sm text-[#524336]">
                  Cargando cartas recientes del buzón...
                </div>
              ) : cartasRecientes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#b8860b]/45 bg-[#f7ecd5]/75 p-8 text-center">
                  <p className="font-serif-display text-lg font-bold text-[#1f1712]">
                    El buzón aún está esperando la primera carta
                  </p>
                  <p className="mt-1.5 text-sm text-[#524336]">
                    Sé la primera persona en enviar sus deseos navideños al Polo
                    Norte.
                  </p>
                </div>
              ) : (
                <ul className="space-y-4">
                  {cartasRecientes.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-[#b8860b]/35 bg-[#fffaf0] p-4 shadow-xs transition hover:border-[#0f3325]/45"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold text-[#1f1712]">
                            {item.nombre}
                          </span>
                          <span className="mx-1.5 text-[#8c765c]">·</span>
                          <span className="text-sm text-[#524336]">
                            {item.ciudad}
                          </span>
                        </div>
                        <span className="text-xs text-[#524336]">
                          {formatearFecha(item.creadaEn)}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-[#2f241c]">
                        &ldquo;{item.carta}&rdquo;
                      </p>

                      <div className="mt-3 flex items-center justify-between border-t border-[#b8860b]/20 pt-2.5">
                        <span className="text-xs font-semibold text-[#0f3325]">
                          Respondida por Santa Claus
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setPostalActual(item);
                            setTabActiva("postal");
                          }}
                          className="text-xs font-semibold text-[#6e1118] hover:underline"
                        >
                          Ver postal completa
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
