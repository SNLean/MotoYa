# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

MotoYa is a community app for motorcycle riders in Argentina (Android, iOS and web from one codebase), built with **Expo SDK 58**, Expo Router, React Native 0.88, React 19 and TypeScript (strict). Current stage: Supabase is being wired in. Accounts are real (Supabase Auth: email + password or Google) and the private profile lives in the `perfiles` table; everything else (feed, market, pedidos, chats) is still **seed data persisted on the device**. Supabase is enabled by `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in a gitignored `.env.local`, copied from the committed template `.env.example` (values left empty; never put real values there, and add any new variable to it); without them, or with them empty, the app runs fully in local "modo de prueba". Next: move the rest of the data to Supabase and realtime chat, followed by photos, maps/location, push notifications and store publishing via EAS.

The codebase is written in **Spanish**: identifiers, types, store actions, comments and UI copy (Argentine Spanish, voseo: "publicás", "tenés"). Keep new code consistent with that — e.g. `publicarArticulo`, `useRelacion`, `MiPerfil`, not English equivalents.

## Commands

```bash
npm install
npm start                 # Expo dev server (scan QR with Expo Go)
npm run android | ios | web
npm test                  # Jest (jest-expo preset)
npx jest src/lib/__tests__/validacion.test.ts   # single test file
npx jest -t "cerrar sesión"                      # tests matching a name
npm run typecheck         # tsc --noEmit
npm run lint              # expo lint (eslint-config-expo flat config)
npm run format            # prettier on {src,scripts}/**/*.{ts,tsx}
npm run docs:check        # checks docs/ (links, anchors, Obsidian-only syntax, properties, indexes)
npm run iconos            # regenerates every icon/splash/favicon file from scripts/generar-iconos.ts
npx expo install <pkg>    # ALWAYS use this to add dependencies (SDK-compatible versions), never npm add
npx expo-doctor           # diagnose dependency/config issues
```

Run lint and typecheck before declaring a task done, and `npm run docs:check` whenever `docs/` changed. CI (`.github/workflows/ci.yml`, on PRs and pushes to `main`) runs `npm ci`, `npm run lint`, `npm run typecheck`, `npx jest --ci` and `npm run docs:check` on Node 24, all in the job `Lint, tipos y pruebas`, which `main`'s branch protection requires: don't rename it.

`npm run web` serves on `http://localhost:8081`, which is also the redirect URL registered in Supabase for web sign-in.

**Branches:** the user wants a PR's branch deleted every time the PR is merged. GitHub deletes the remote head branch automatically (repo setting *Automatically delete head branches*). Delete the local copy too, with `git fetch --prune` and then `git branch -d <branch>`. Leave it alone if another worktree has it checked out.

**Dependencies:** regenerate `package-lock.json` only with npm 11 (Node 24) — npm 10 resolves the `overrides` in `package.json` differently. Those overrides force patched `glob`/`minimatch` (decision `docs/decisiones/0005`) and `test-exclude` 7, so Jest coverage no longer pulls in `glob` 7 (decision `0009`); don't remove them or run `npm audit fix --force`, and re-check whether they're still needed when upgrading the Expo SDK or Jest.

## Expo-specific rules (from AGENTS.md)

- Expo ships breaking changes every SDK. Don't trust remembered APIs: check the `expo` major version in `package.json` and consult `https://docs.expo.dev/versions/v58.0.0/` or `https://docs.expo.dev/llms.txt` before touching Expo/EAS/React Native APIs.
- `ios/` and `android/` are generated (Continuous Native Generation). Never create or edit them; configure native behavior in `app.json` and config plugins.
- Expo Go only includes bundled native modules. A library with native code requires a development build (`npx expo run:ios|android` or `eas build --profile development`).
- Prefer official Expo modules over third-party libraries. Use EAS via `npx eas-cli@latest <command>`.
- `app.json` enables `typedRoutes` and `reactCompiler` experiments.

## Architecture

**Routing (Expo Router, `src/app/`)** — every file is a screen; keep non-route code outside `src/app/`. The root `src/app/_layout.tsx` waits for store hydration (keeps the splash screen up until `useHidratado()` is true) and for the Archivo fonts (or their load error, so a font failure never blocks the app), and, with Supabase, for the session state in `src/lib/sesion.ts` (`useSesion`), then uses `Stack.Protected` guards to switch between the `(auth)` group (welcome, 4-step registration, `ingresar`, `confirmar-mail`, `recuperar-contrasena`), the root `completar-perfil` screen (account without profile, e.g. first Google sign-in), the root `nueva-contrasena` screen (after the password-recovery link) and the `(app)` group; in modo de prueba the guard is just `yo !== null`. Every guard gets `redirectTo` pointing at `completar-perfil` / `nueva-contrasena` while one of those is active: without it Expo Router falls back to the first unguarded screen sorted by name length, which is `auth-callback`, and that loops. `auth-callback` receives the PKCE `code` from Google, the confirmation mail or the recovery mail (the latter also carries `tipo=recuperar`, from `direccionDeRegreso('recuperar')`, so a broken link gets its own error screen). Account operations live in `src/lib/cuenta.ts` (sign up, sign in, Google via `expo-web-browser`, password recovery mail and password change, sign out, perfil load/save; Supabase errors translated to Spanish by the exported `traducir`; asking for the recovery mail answers the same whether the account exists or not, see `errorDeRecuperacion`); the client is `src/lib/supabase.ts` (`null` without env vars). Setup steps are in `docs/cuentas-y-login.md`; the table is `supabase/schemas/perfiles.sql`. `(app)/_layout.tsx` is a Stack wrapping `(tabs)` (Inicio, Market, Viajes, Chats, Perfil) plus detail routes (`usuario/[id]`, `publicacion/[id]`, `articulo/[id]`, `chat/[id]`) and modal forms (`vender`, `nuevo-grupo`, `editar-moto`). Logging out (`cerrarSesion` in `src/lib/cuenta.ts`) signs out of Supabase and resets the store, which flips the guard back to `(auth)`.

**Session (`src/lib/sesion.ts`)** — a second, *non-persisted* Zustand store (`useSesion`) holding `estado`: `cargando | sin-sesion | completar-perfil | nueva-contrasena | error | lista`. The root layout calls `seguirSesion()` only after the app store hydrates; it subscribes to `onAuthStateChange` (ignoring `TOKEN_REFRESHED`) and runs `procesar()`, which loads the `perfiles` row, or creates it from the sign-up data stashed in `user_metadata.registro` (that's how the profile gets created after mail confirmation), then calls the app store's `iniciarSesion(perfil)` and, best-effort, `borrarDatosDeRegistro` to remove `registro` from the user metadata. A version counter drops stale results. If loading fails but the persisted `yo` is the same user, it stays `lista` (offline); a duplicate DNI routes to `completar-perfil` with the error; anything else shows the root `ErrorDeSesion` screen. A module-level listener (registered when the file loads, because on web supabase-js exchanges the recovery code during client init, before `seguirSesion` subscribes) sets an in-memory `recuperando` flag on `PASSWORD_RECOVERY`; while it is set, `procesar()` stops at `nueva-contrasena` without loading the profile, until `elegirContrasenaNueva()` saves the password (or the session ends). The flag is not persisted: closing the app mid-recovery enters with the link's session. Supabase errors become `ErrorCuenta` (with a `motivo`) in `cuenta.ts`.

**State (`src/store/app-store.ts`)** — a single Zustand store persisted through `src/lib/almacenamiento.ts`: everything goes to AsyncStorage except the own profile `yo` (DNI, phone, email, plate), which is split off into `expo-secure-store` (`sessionStorage` on web) and re-joined on load only if its id matches the `perfilId` left in AsyncStorage; the same file exports `almacenamientoDeSesion`, the Supabase auth storage on native (session AES-256-GCM-encrypted with `expo-crypto`, stored in AsyncStorage with a `cifrado-v1:` prefix, key in SecureStore; web keeps plain `localStorage`) — decision `docs/decisiones/0008` (key `motoya`, `version: 2`; bump the version if the persisted shape changes — the current `migrate` just resets older versions to `ESTADO_INICIAL`, wiping all local data (in modo de prueba that also means back to the welcome screen), so write a real migration if local data must survive). It holds the logged-in profile `yo` plus all community data (`usuarios`, `publicaciones`, `articulos`, `chats`, `amigos`, `solicitudes`, `pedidos`) and *all* mutations as actions. `registrar()` (modo de prueba) and `iniciarSesion(perfil)` (Supabase; keeps data if it is the same account) populate the store with seed data from `crearSemilla(id)` in `src/data/semilla.ts` (dates relative to signup). Actions are no-ops (or throw, for ones that must return an id) without a session. The file also exports derived hooks: `usePerfil(id)` (resolves own profile via `perfilPublicoDe`), `useRelacion(personaId)` (friendship state), `useHidratado()`.

**Data model (`src/types/models.ts`)** — field names are designed to map 1:1 onto future Supabase tables. Names are a single `nombreCompleto` field (use `primerNombre()` / `iniciales()` from `formato.ts`). Privacy invariant: `MiPerfil` holds DNI, `telefono`, `email` and the moto's `patente`; `PerfilPublico` never does. Anything shown to other users must go through `PerfilPublico` / `perfilPublicoDe` — there's a test asserting this. Domain rules enforced in the store: reposts always point to the original post (`repostDe`); only users with a moto can accept a `Pedido` (ride/delivery request), and not their own; only the requester can cancel a pedido while it's `buscando`.

**Validation & formatting (`src/lib/`)** — Argentine formats: DNI is 7–8 digits (dots accepted, stored digits-only); license plates are Mercosur `A123BCD` or legacy `123ABC`, normalized without spaces; moto year between 1950 and next year; phones are stored as 10 digits (area code + number, no `+54`/`9`/`0`/`15`); emails lowercased; passwords 8–72 chars with letters and digits. `formato.ts` handles `$` prices and dates. `ids.ts` generates local prefixed ids (Supabase will assign them later).

**UI** — the visual identity ("El saludo", decision `0011`) is specified in `docs/identidad-visual.md`: follow it for any new screen or piece (colors, type scale, pieces, motion, copy tone). Styling is `StyleSheet` + colors from `useTheme()` (`src/constants/theme.ts`, light/dark palettes following the system scheme; the root layout also maps them into the navigation theme). Green `primary` is for actions, lime `accent` (with `onAccent` on top, never as text on light backgrounds) for what needs attention, `danger` only for errors; inputs use `borderStrong` (3:1). Type is Archivo, loaded by the root layout with `useFonts` (files in `assets/fonts/`): each cut is its own family in the `Fuentes` map, so pick weight with `fontFamily`, never `fontWeight` (Android won't switch files); write text with `ThemedText` types and the wordmark with `Logotipo`. No shadows, no gradients. Press feedback is `usePresion` (`src/hooks/use-presion.ts`), haptics go through `src/lib/vibracion.ts`. App icons are generated by `npm run iconos`: never edit the PNGs. Base pieces live in `src/components/ui/` (button, text-field, chip, avatar, segmented-control, empty-state). Icons go through `src/components/ui/icon.tsx`, a named map of SF Symbols (iOS) / Material Symbols (Android & web) via `expo-symbols` — add new icons to that map rather than using `SymbolView` directly.

**Imports** use the `@/*` alias for `src/*` (and `@/assets/*` for `assets/`).

## Tests

Tests live in `__tests__/` folders next to the code (`src/lib`, `src/store`, `scripts`) and import `describe`/`it`/`expect` from `@jest/globals` (TypeScript 6 no longer loads `@types/*` automatically). `jest.setup.js` mocks AsyncStorage and `expo-secure-store` (in-memory) and `expo-crypto` (real AES-GCM via Node `crypto`). Store tests drive the store directly via `useAppStore.getState()` and call the store's synchronous `cerrarSesion()` action in `beforeEach` to reset (not the async one in `cuenta.ts`). There is no Supabase mock: tests cover only pure functions of `cuenta.ts` (`datosDeRegistro`, `nombreDeLaCuenta`), so keep Supabase-independent logic in pure, exported functions.

## Formatting

Prettier: single quotes, print width 100, trailing commas, `bracketSameLine: true`.

## ISO compliance

**IMPORTANT — main rule: the whole app must comply with ISO/IEC 27001:2022 (+ Amd 1:2024) and ISO/IEC 27701:2025 so the project can be certified** (decision `docs/decisiones/0010`). Ley 25.326 (Argentine personal data law) is the legal floor. These standards certify the organization, not the app; for the code it means following the Annex A controls (implemented per ISO/IEC 27002) and the 27701 privacy controls.

- Check every change against the controls it touches, especially: secure development, environment separation, change management and test data (8.25–8.33), cryptography (8.24), access control and authentication (5.15–5.18, 8.2–8.5), backups (8.13), logging and monitoring (8.15, 8.16), technical vulnerabilities (8.8), suppliers and cloud (5.19–5.23), incidents (5.24–5.28) and privacy/PII (5.34).
- Never weaken a control already in place (encrypted storage, RLS, `PerfilPublico`, dependency overrides). If a change can't meet a control, say so to the user and record the gap as a new pending roadmap note (see the roadmap bullet under Documentation).
- Background (which standards certify, costs, Ley 25.326 duties, the priority list): `docs/informe-normas-iso.md`. The certification track and its pending items live in the roadmap (`docs/roadmap.md` and `docs/roadmap/`).

## Documentation (`docs/`)

`docs/` is the project's documentation record, written in Spanish; `docs/README.md` is the index.

**IMPORTANT — the user requires that EVERYTHING done in the project is documented in `docs/`, with nothing missing.** That means every change, not only app code: config files, dependencies, CI, tooling, editor settings, agent files (`CLAUDE.md`, `AGENTS.md`, `.claude/`) and the docs themselves. Documentation goes in the same change, never "later". Before every commit, walk `git status` / `git diff` file by file and confirm each changed file is covered by the changelog entry and by the doc it belongs to; if something isn't, document it before committing.

- Add an entry at the top of `docs/registro-de-cambios.md` for each delivered change, listing every change it contains (including tooling and agent-file changes).
- Update the doc a change makes stale (`producto.md`, `arquitectura.md`, `modelo-de-datos.md`, `validaciones.md`, `cuentas-y-login.md`, `roadmap.md` and its notes in `roadmap/`). Environment/tooling changes (Node/npm versions, dependencies, env vars, CI, tests setup, config files, VS Code, agent files) go in `desarrollo.md`.
- Record significant technical decisions as a new numbered file in `docs/decisiones/` (copy `0000-plantilla.md`, add it to `docs/decisiones/README.md`). Date and status live in YAML frontmatter (`tipo: decision`, `estado`, `fecha`), which `docs/decisiones/decisiones.base` (Obsidian Bases) reads. Never delete a decision; set `estado: Reemplazada por 00XX`.
- The roadmap is one note per item in `docs/roadmap/` (stages and ISO items), with YAML frontmatter `tipo: roadmap`, `grupo` (`Etapas`, `Ley y tiendas`, `Seguridad técnica` or `SGSI y certificación`), `estado` (`Hecho`, `En curso` or `Pendiente`) and `orden` (position within its group), read by `docs/roadmap/roadmap.base`. `docs/roadmap.md` is the index for GitHub, listing every note with its state: when an item changes state, update both its `estado` and its line in `roadmap.md`; a new item is a new note added to that index.
- `docs/` is also read as an Obsidian vault: use relative Markdown links (`[texto](archivo.md)`), never `[[wikilinks]]`, embeds or other Obsidian-only syntax, so it still renders on GitHub.
- If the `obsidian` CLI is on PATH and Obsidian is open, use it to check docs as Obsidian sees them: `obsidian base:query path=<file>.base format=md`, `obsidian unresolved verbose` (broken links with their source notes), `obsidian properties path=<note>.md`. Paths are relative to the vault; without `vault=<name>` it uses the most recently focused vault. It only sees the checkout Obsidian has open: a worktree under `.claude/` is invisible to it (Obsidian ignores dot-folders), so it can't verify unmerged changes there.
- `npm run docs:check` (`scripts/verificar-docs.ts`, also in CI) enforces these rules: relative links and GitHub-style anchors resolve; no `[[…]]`, `![[…]]`, `==…==` or `%%…%%` outside code; frontmatter is flat `key: value`; decisions have a valid `estado` and `fecha` and are linked from `decisiones/README.md`; notes with `tipo: roadmap` (if any) live in `roadmap/` with valid `grupo`/`estado`/`orden` and appear exactly once in `roadmap.md` with the same state. If you add a property value or a note type, update the lists at the top of that script and its tests.
