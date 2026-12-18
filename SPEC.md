# SPEC — La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web interactiva con temática navideña en la que cualquier persona puede escribir y enviar su carta al Polo Norte (indicando su nombre, ciudad y mensaje) para recibir de inmediato una postal de respuesta personalizada por parte de Santa Claus, así como consultar las cartas enviadas recientemente en el buzón.

El proyecto está construido desde cero pensando en un despliegue sencillo y listo para producción en **Google Cloud Run**, manteniendo una arquitectura limpia que permita evolucionar la generación de respuestas hacia un modelo de IA y la persistencia hacia una base de datos.

---

## 2. Stack técnico

- **Framework**: Next.js 15 (App Router) con `output: "standalone"`
- **Lenguaje**: TypeScript (`strict: true`)
- **UI y Estilos**: React 19 + Tailwind CSS v4 (`@tailwindcss/postcss`)
- **Tipografías**: `Playfair Display` y `Plus Jakarta Sans` vía `next/font/google`
- **Runtime / Contenedor**: Node.js 22 (`node:22-alpine`) en `Dockerfile` multi-etapa escuchando en `0.0.0.0:8080`
- **Despliegue objetivo**: Google Cloud Run (con Cloud Build y Artifact Registry)

---

## 3. Funcionalidades

### Formulario de envío (Panel izquierdo)
- Campos requeridos:
  - **Tu nombre** (`nombre`)
  - **Tu ciudad** (`ciudad`)
  - **Tu carta para Santa** (`carta`, con límite de **500 caracteres** y contador en vivo)
- **Chips de sugerencias rápidas**: botones (`Paz y salud`, `Regalo creativo`, `Agradecer el año`, `Buena acción`) que insertan o completan texto en la carta respetando el límite de 500 caracteres.
- **Validación**: tanto en el cliente como en `POST /api/carta` (rechaza campos vacíos o cartas mayores a 500 caracteres con código `400`).
- **Estado de carga**: al enviar, el botón y el panel de respuesta muestran `"Los elfos están entregando tu carta..."`.

### Postal de Santa (Panel derecho — Pestaña `"Postal de Santa"`)
- Muestra la respuesta generada por Santa en formato de postal navideña con borde estilo correo aéreo, destinatario (`nombre` y `ciudad`), sello postal del Polo Norte con fecha/hora y un recuadro con la carta original enviada.
- La respuesta se genera con `generarRespuesta({ nombre, ciudad, carta })` en `src/lib/santa.ts`, eligiendo entre 4 plantillas cálidas en español que agradecen la carta y mencionan a los elfos, a Rodolfo y al trineo.

### Cartas recientes (Panel derecho — Pestaña `"Cartas recientes"`)
- Consulta `GET /api/carta` al cargar la página y se actualiza automáticamente al enviar una nueva carta.
- Lista las cartas más recientes con remitente, ciudad, hora, texto enviado y un botón `"Ver postal completa"` que abre la respuesta correspondiente en la pestaña `"Postal de Santa"`.

---

## 4. Estructura de archivos

```text
correspondencia-santa/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── carta/
│   │   │       └── route.ts    # Endpoints GET y POST /api/carta
│   │   ├── globals.css         # Estilos globales Tailwind v4 y borde correo aéreo
│   │   ├── layout.tsx          # Layout raíz, metadatos y Google Fonts
│   │   └── page.tsx            # Interfaz principal en dos paneles
│   └── lib/
│       └── santa.ts            # generarRespuesta(), tipos y almacén en memoria
├── Dockerfile                  # Build multi-etapa para Cloud Run (0.0.0.0:8080)
├── .dockerignore               # Excluye node_modules, .next, .git, .env*, etc.
├── .gcloudignore               # Excluye node_modules, .next, .git, .env*, etc.
├── .gitignore                  # Ignora dependencias, builds y archivos .env*
├── next.config.ts              # Configuración Next.js con output: "standalone"
├── postcss.config.mjs          # Plugin @tailwindcss/postcss
├── tsconfig.json               # Configuración TypeScript
├── package.json                # Dependencias y scripts
└── SPEC.md                     # Especificación del proyecto
```

---

## 5. Cómo correr en local

### Requisitos previos
- Node.js 22 o superior (verificado con `v24.18.0`).
- En Windows PowerShell, si la política de ejecución bloquea scripts `.ps1`, usa `npm.cmd` en lugar de `npm`.

### Pasos

1. Instalar dependencias:
   ```powershell
   npm.cmd install
   ```

2. Levantar el servidor de desarrollo:
   ```powershell
   npm.cmd run dev
   ```
   Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

3. Probar el build de producción (`standalone`) en local:
   ```powershell
   npm.cmd run build
   $env:PORT = "8080"
   $env:HOSTNAME = "127.0.0.1"
   node .next\standalone\server.js
   ```

---

## 6. Cómo desplegar en Cloud Run

Asegúrate de tener las APIs habilitadas en tu proyecto de Google Cloud (`run.googleapis.com`, `cloudbuild.googleapis.com`, `artifactregistry.googleapis.com`).

> Nota en Windows PowerShell: usa `gcloud.cmd` si `gcloud` está bloqueado por `ExecutionPolicy`.

```powershell
gcloud.cmd run deploy correspondencia-santa `
  --source . `
  --region us-central1 `
  --allow-unauthenticated
```

Cloud Build utilizará el `Dockerfile` multi-etapa y `.gcloudignore`, construirá la imagen con `output: "standalone"` y expondrá la aplicación en `0.0.0.0:8080`.

---

## 7. Decisiones tomadas

- **Respuestas prediseñadas por ahora**: `generarRespuesta({ nombre, ciudad, carta })` en `src/lib/santa.ts` selecciona entre 4 plantillas en español sin depender de APIs externas ni credenciales en esta primera versión. Su firma está desacoplada para reemplazarla fácilmente por una llamada a un modelo de IA.
- **Cartas guardadas en memoria**: el historial de cartas se almacena en una lista en memoria del servidor (anclada en `globalThis` para conservarse durante recargas en desarrollo y acotada a las últimas 30 cartas). Esto evita configurar una base de datos inicial, con la contrapartida de que los datos se reinician al redesplegar o escalar a cero en Cloud Run.
- **Next.js `output: "standalone"` y `Dockerfile` multi-etapa**: reduce el tamaño de la imagen final en Cloud Run al copiar únicamente `.next/standalone` y `.next/static` bajo un usuario sin privilegios (`nextjs`).
- **Estética cálida y alto contraste**: paleta en tonos crema, pergamino, verde pino y rojo carmesí con diseño adaptable a móvil y escritorio.

---

## 8. Pendientes

- **Conectar un modelo de IA (ej. Gemini)** dentro de `generarRespuesta()` en `src/lib/santa.ts` para que Santa responda de forma dinámica según el contenido real de cada carta.
- **Persistencia permanente**: reemplazar el almacén en memoria por una base de datos (por ejemplo, Cloud Firestore o Cloud SQL) para conservar las cartas entre reinicios e instancias de Cloud Run.
- **Pruebas automatizadas**: agregar pruebas unitarias para `generarRespuesta` y pruebas de integración para `/api/carta`.
