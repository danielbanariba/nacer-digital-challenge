# Visor de perfil de GitHub

Una API en NestJS que consulta la API pública de GitHub, y un frontend en
Next.js que renderiza el resultado. Desarrollado como reto técnico para
**Nacer Digital**.

| | |
|---|---|
| **Frontend** | https://nacer-digital-web.vercel.app |
| **API** | https://nacer-digital-api.vercel.app/user/danielbanariba |
| **Health** | https://nacer-digital-api.vercel.app/health |

```
apps/api   NestJS 11 · TypeScript strict · Jest — GET /user/:username
apps/web   Next.js 16 · React 19 · Tailwind 4 — interfaz con Server Components
```

El frontend consume **nuestra API**, nunca `api.github.com` directamente. Es un
requisito del reto y también el límite correcto: el backend es el dueño del
proveedor, su token, sus límites de uso y la forma de la respuesta.

---

## La API

### `GET /user/:username`

```bash
curl https://nacer-digital-api.vercel.app/user/danielbanariba
```

```json
{
  "username": "danielbanariba",
  "name": "Daniel Barrientos Anariba",
  "bio": "Software Engineer Full Stack",
  "avatarUrl": "https://avatars.githubusercontent.com/u/69573860?v=4",
  "profileUrl": "https://github.com/danielbanariba",
  "company": "Grupo Farinter",
  "location": "Honduras",
  "blog": "https://danielbanariba.dev",
  "twitterUsername": null,
  "publicRepos": 32,
  "publicGists": 1,
  "followers": 11,
  "following": 14,
  "createdAt": "2020-08-12T07:22:00Z",
  "updatedAt": "2026-07-16T20:07:41Z"
}
```

| Estado | Cuándo | Cuerpo |
|---|---|---|
| `200` | Perfil encontrado | El objeto de arriba |
| `400` | El username no es un handle válido de GitHub | Mensaje de validación |
| `404` | GitHub no tiene ese usuario | `{ statusCode, error, message, path, timestamp }` |
| `502` | GitHub inalcanzable, o respondió 5xx | El mismo sobre de error |
| `503` | Límite de peticiones de GitHub agotado | El mismo sobre + cabecera `Retry-After` |

Devolver `503` y no `429` ante un límite agotado es deliberado: quien llama no
excedió *nuestro* límite. La cuota de GitHub se agotó de nuestro lado, lo que
desde el punto de vista del cliente es una indisponibilidad temporal.

### `GET /health`

Sonda de vida. Nunca consulta a GitHub, de modo que un health check en rojo
significa que *nuestra* API está caída, y no que el proveedor externo está
teniendo un mal día.

---

## Arquitectura

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/architecture-dark.png">
  <img alt="Flujo de una petición y capas hexagonales de la API" src="docs/architecture.png">
</picture>

`apps/api` está organizado por capacidad de negocio, no por rol técnico, con
las dependencias apuntando hacia adentro:

```
presentación ──▶ aplicación ──▶ dominio ◀── infraestructura

src/github-profile/
├── domain/            entidad · puerto · errores de dominio  (sin framework)
├── application/       el caso de uso                          (solo el puerto)
├── infrastructure/    adaptador REST de GitHub                (implementa el puerto)
├── presentation/      controlador · DTO · filtro de excepciones
└── github-profile.module.ts   el único archivo que une puerto → adaptador
```

Lo que esto aporta, en concreto:

- **El dominio nunca importa `@nestjs/*`.** Es TypeScript puro.
- **Cambiar GitHub por otro proveedor es modificar una línea:** el `useClass`
  del módulo.
- **`GithubApiProfileRepository` es el único archivo que sabe que GitHub
  existe** — su payload, la semántica de sus códigos de estado y sus cabeceras
  de rate limit.
- **Hacia arriba viajan errores de dominio, no `HttpException`.** Un solo
  filtro los traduce a HTTP, así que cambiar un código de estado es editar una
  línea en un único lugar.

### Detalles deliberados

- Los parámetros de ruta se validan contra la gramática real de los usernames
  de GitHub. Además de rechazar entradas basura, eso impide que algo capaz de
  alterar la forma de la URL externa llegue al adaptador — y el adaptador
  aplica codificación por encima de esa validación.
- Toda petición saliente lleva un `AbortSignal.timeout`. Un proveedor colgado
  no debe mantener abierta una función serverless hasta que la plataforma la
  mate.
- GitHub devuelve `""` en los campos opcionales vacíos; el adaptador los
  normaliza a `null` para que el frontend tenga una sola comprobación de
  ausencia, no dos.

---

## Ejecutar en local

```bash
npm install     # workspaces: instala ambas aplicaciones
npm run dev     # api en :3101, web en :3100
```

Copiá las plantillas de entorno si necesitás cambiar los valores por defecto:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

El `GITHUB_TOKEN` es **opcional**. Sin token, GitHub permite 60 peticiones por
hora por IP; con token, 5000. Basta un token de permisos granulares **sin
ningún scope**, porque este servicio solo lee datos públicos.

> Los puertos son 3101 y 3100 en lugar de los habituales 3001 y 3000 porque ese
> rango suele estar ocupado en máquinas de desarrollo. En producción no aplica:
> Vercel inyecta `PORT` en la API y el frontend lee `API_BASE_URL` del entorno.

## Pruebas

```bash
npm test           # 16 pruebas unitarias
npm run test:e2e   # 8 pruebas end-to-end
```

Escritas antes del código y estructuradas por capa:

- **Caso de uso** — contra un doble en memoria escrito a mano, no contra un
  `jest.mock`. El compilador verifica ese doble contra el puerto, así que
  cambiar la interfaz rompe la prueba de forma evidente en lugar de dejarla
  pasar en silencio.
- **Adaptador** — contra un `fetch` sustituido, verificando la URL, las
  cabeceras, el mapeo y cada traducción de fallo (404, límite agotado, 5xx,
  error de red, timeout).
- **HTTP** — levanta la aplicación real de Nest sustituyendo el puerto por un
  doble. Ninguna prueba toca `api.github.com`, por lo que la suite es rápida,
  determinista e inmune a los límites de peticiones.

---

## Despliegue

Dos proyectos de Vercel a partir de un solo repositorio:

| Proyecto | Directorio raíz |
|---|---|
| API | `apps/api` |
| Web | `apps/web` |

NestJS se despliega en Vercel **sin configuración alguna**: no hace falta
`vercel.json`, ni un envoltorio `api/index.ts`, ni `serverless-express`. Vercel
detecta `src/main.ts` y convierte la aplicación entera en una única Function
sobre Fluid compute. La mayoría de las guías que circulan todavía describen el
enfoque antiguo del envoltorio; ya no es necesario.

El proyecto web necesita `API_BASE_URL` apuntando a la API desplegada. Hay que
definirla antes de construir, porque las variables de entorno se leen en tiempo
de build y un despliegue existente no recogerá una variable recién añadida.

---

## Diseño

El frontend está comprometido con una sola idea: **la antigüedad de la cuenta.**

Una tarjeta de perfil suele descartar la fecha de registro en un pie de página.
Acá la vida de la cuenta recibe el único color de acento de toda la página,
porque la duración es la única dimensión de estos datos donde el orden carga
información real. Los contadores se mantienen en silencio, los metadatos viven
en filas de una línea, y la página declara su propia fuente de datos al pie.

La tipografía se divide por rol — Space Grotesk para los pocos momentos de
titular y JetBrains Mono para todo lo demás, porque el tema son datos leídos por
una máquina. La animación es una sola secuencia de entrada, y queda desactivada
con `prefers-reduced-motion`.

---

## Trabajo asistido por IA

El repositorio lleva su propio *harness* de agentes, porque ambos frameworks
están en versiones mayores más nuevas que los datos de entrenamiento de la
mayoría de los modelos.

```
.claude/skills/nestjs-hexagonal/       reglas de capas, tokens de DI, estrategia de pruebas
.claude/skills/nextjs-app-router/      Server Components, el modelo de caché de Next 16
.claude/skills/vercel-monorepo-deploy/ NestJS sin configuración, variables, orden de depuración
.mcp.json                              next-devtools · context7 · GitHub
CLAUDE.md                              punto de entrada y reglas duras
```

La regla que este harness existe para hacer cumplir: **no escribir estos
frameworks de memoria.** Next.js 16 incluye documentación exacta de su versión
en `apps/web/node_modules/next/dist/docs/` y advierte explícitamente a los
agentes que sus APIs cambiaron; `next-devtools` expone errores de build y de
ejecución en vivo desde el servidor de desarrollo; `context7` sirve
documentación actual de NestJS.

Esa guía no es decorativa: durante este desarrollo evitó dos errores que el
conocimiento memorizado habría cometido. Que `fetch` ya no se cachea por
defecto en Next.js 16, y que NestJS en Vercel ya no necesita un envoltorio
serverless.

---

## Nota sobre el idioma

Esta documentación está en español. El código y sus comentarios están en inglés
de forma deliberada: es la convención predominante en bases de código y mantiene
los identificadores consistentes con las APIs de los frameworks que consumen.
