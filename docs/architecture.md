# Arquitetura — The Best of the West

> Última atualização: 2026-12-10

## Stack e Dependências

Extraído de `package.json`:

| Camada | Tecnologia | Versão |
| --- | --- | --- |
| Framework | Next.js (App Router) | `16.5.1` |
| UI Runtime | React / React DOM | `19.3.1` |
| Linguagem | TypeScript (strict) | `^5` |
| Estilização | Tailwind CSS + `@tailwindcss/turbopack` | `4.3.3` |
| Componentes UI | `shadcn/ui` (`base-nova`) + `@base-ui/react` | `^4.24.1` / `^1.9.0` |
| Ícones | `lucide-react` | `^1.89.0` |
| Tema | `@teispace/next-themes` | `^3.1.1` |
| i18n | `next-intl` | `^4.17.2` |
| Estado & Persistência | `zustand` | `^5.1.0` |
| Busca (Fase 3) | `fuse.js` | `^7.5.0` |
| Lint & Testes | ESLint (`eslint-config-next`) + `node --test` | `^10` / `16.5.1` |

## Estrutura de Diretórios

```text
├── messages/
│   ├── pt.json                        # Mensagens da UI em português
│   └── en.json                        # Mensagens da UI em inglês
└── src/
    ├── proxy.ts                       # Middleware/proxy de roteamento de locale
    ├── app/
    │   ├── globals.css                # Tokens de tema Wheeler, Rawson & Co. (claro/escuro)
    │   └── [locale]/
    │       ├── layout.tsx             # Root layout por locale, fontes, ThemeProvider e NextIntlClientProvider
    │       ├── page.tsx               # Página inicial (overview dos vendedores e atalhos)
    │       ├── catalog/page.tsx       # Catálogo por vendedor (VendorCatalog)
    │       └── hunting-list/page.tsx  # Lista de caça consolidada (HuntingListBoard)
    ├── components/
    │   ├── catalog/                   # VendorCatalog, RecipeCard
    │   ├── hunting-list/              # HuntingListBoard, HuntingMaterialCard
    │   ├── layout/                    # SiteHeader, SiteFooter, PageHeader, LocaleSwitcher, ThemeToggle
    │   ├── providers/                 # ThemeProvider (wrapper de @teispace/next-themes)
    │   └── ui/                        # Componentes shadcn/ui (badge, button, card, input, separator, sheet, skeleton, tabs)
    ├── config/
    │   └── navigation.ts              # Rotas primárias (/catalog, /hunting-list) e helper isRouteActive
    ├── data/
    │   ├── vendors.json               # Cadastro dos 3 vendedores (pearson, trapper, fence)
    │   ├── materials.json             # 28 materiais bilíngues (Fase 2: Pearson)
    │   └── recipes.json               # 24 receitas bilíngues do Pearson (bolsas e acampamento)
    ├── i18n/
    │   ├── routing.ts                 # Locales suportados (pt, en), defaultLocale e localePrefix
    │   ├── request.ts                 # Resolução de locale via next/root-params e carga de messages/
    │   └── navigation.ts              # Wrappers de navegação tipados do next-intl
    ├── lib/
    │   ├── utils.ts                   # Utilitário cn (clsx + tailwind-merge)
    │   ├── game-data.ts               # Carga tipada dos JSONs e mapas ReadonlyMap por ID
    │   ├── validate-game-data.ts      # Validação pura de IDs, referências e traduções bilíngues
    │   ├── hunting-list.ts            # Lógica pura da Visão Reversa, resumo e progresso de receitas
    │   └── __tests__/                 # Testes unitários (hunting-list.test.ts, validate-game-data.test.ts)
    ├── store/
    │   └── use-progress-store.ts      # Store Zustand com persistência em localStorage e hasHydrated
    └── types/
        └── game.ts                    # Contratos centrais de domínio, progresso, Visão Reversa e backup
```

## Configuração do Next.js (`next.config.ts`)

- Envolto pelo plugin `createNextIntlPlugin("./src/i18n/request.ts")`.
- Flags habilitadas: `cacheComponents: true` e `partialPrefetching: true`.
- `allowedDevOrigins: ["127.0.0.1"]` liberado para desenvolvimento local.
- Loader `@tailwindcss/turbopack` configurado em `turbopack.rules` para arquivos `*.css`.

## Camadas Implementadas

### 1. Internacionalização e Roteamento (`src/proxy.ts` + `src/i18n/`)

- `src/i18n/routing.ts` define `locales: ["pt", "en"]`, `defaultLocale: "pt"` e `localePrefix: "always"`.
- `src/proxy.ts` intercepta rotas da aplicação (excluindo `api`, `trpc`, `_next`, `_vercel` e arquivos estáticos) usando `createMiddleware(routing)`.
- `src/i18n/request.ts` resolve o locale atual via `next/root-params` (`locale()`) com fallback para `defaultLocale` e carrega dinamicamente `messages/${locale}.json`.
- `src/app/[locale]/layout.tsx` gera parâmetros estáticos (`generateStaticParams`), valida o locale com `hasLocale` (retornando `notFound()` se inválido) e fornece `NextIntlClientProvider`.

### 2. UI, Tema e Navegação (`src/components/`, `src/config/`)

- **Design System:** `components.json` usa o estilo `base-nova` (`rsc: true`, `cssVariables: true`) sobre `@base-ui/react` com ícones `lucide-react`.
- **Tipografia:** `Playfair Display` (`--font-editorial`) para títulos e `Source Sans 3` (`--font-body`) para corpo, carregadas via `next/font/google`.
- **Tema:** `ThemeProvider` (`@teispace/next-themes`, compatível com React 19, `attribute="class"`, `defaultTheme="system"`, `enableSystem`) integrado ao `ThemeToggle` no cabeçalho.
- **Navegação:** centralizada em `src/config/navigation.ts` (`PRIMARY_NAV_ITEMS`) e consumida pelo `SiteHeader` (desktop e menu mobile com `Sheet`).
- **Módulos de domínio:** `VendorCatalog` + `RecipeCard` em `src/components/catalog/` e `HuntingListBoard` + `HuntingMaterialCard` em `src/components/hunting-list/`, protegidos com `Skeleton` enquanto `hasHydrated === false`.

### 3. Dados Estáticos, Domínio Puro e Testes (`src/data/`, `src/lib/`, `src/types/game.ts`)

- **Contratos (`src/types/game.ts`):** define `Material`, `Recipe`, `PersistedProgressState`, `ProgressStore`, `ConsolidatedMaterialNeed` e `ProgressBackupFile` com textos bilíngues (`LocalizedText = Record<"pt" | "en", string>`).
- **Dados e índices (`src/data/`, `src/lib/game-data.ts`):** expõe `VENDORS`, `MATERIALS`, `RECIPES`, mapas `ReadonlyMap` (`MATERIALS_BY_ID`, `RECIPES_BY_ID`, `VENDORS_BY_ID`) e `getRecipesByVendor`.
- **Validação (`src/lib/validate-game-data.ts`):** verifica unicidade e formato `kebab-case` dos IDs, integridade referencial de `materialId` e `prerequisiteRecipeIds` e completude bilíngue (`pt` e `en`).
- **Visão Reversa (`src/lib/hunting-list.ts`):** funções puras `calculateHuntingList`, `getHuntingListSummary` e `getRecipeProgress` (entregas independentes por vendedor, status `missing` / `in-inventory` / `delivered` e ordenação estável por `totalRequired` + `materialId`).
- **Testes (`src/lib/__tests__/`):** executados com `npm test` via runner nativo `node --test`.

### 4. Estado Persistido (`src/store/use-progress-store.ts`)

- Store Zustand `useProgressStore` com middleware `persist` na chave `botw-rdr2-progress` (`version: 1`).
- `clientStorage` retorna `undefined` no SSR (`typeof window === "undefined"`), evitando warnings de `localStorage` no Node e mantendo `hasHydrated = false` até `onRehydrateStorage`.
- `partialize` persiste apenas `version`, `completedRecipeIds` e `materials` (IDs e contadores sanitizados, removendo entradas zeradas).

## Camadas Previstas (Ainda Não Implementadas)

- Busca bilíngue cruzada com `Fuse.js`, filtros e ficha rápida de caça do animal (Fase 3).
- Expansão de `src/data/` com receitas e materiais do Armadilheiro e Receptador (Fase 4).
- Interface de exportação/importação de backup `.json` usando `ProgressBackupFile` (Fase 4).

## Referências

- [Visão Geral do Projeto](./project-overview.md)
- [PRD](./PRD.md)
- [Roadmap](./ROADMAP.md)
