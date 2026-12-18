# Arquitetura — The Best of the West

> Última atualização: 2026-12-18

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
| Busca Bilíngue | `fuse.js` | `^7.5.0` |
| Tabelas | `@tanstack/react-table` | `^9.3.1` |
| Telemetria (Vercel) | `@vercel/analytics` + `@vercel/speed-insights` | `^2.0.1` / `^2.1.1` |
| Lint & Testes | ESLint (`eslint-config-next`) + `node --test` | `^10` / `16.5.1` |

## Estrutura de Diretórios

```text
├── .env.example                       # Modelo de variáveis de ambiente opcionais (URL, apoio, Search Console)
├── messages/
│   ├── pt.json                        # Mensagens da UI em português
│   └── en.json                        # Mensagens da UI em inglês
├── scripts/
│   └── validate-data.ts               # CLI de validação da base (`npm run validate:data`)
└── src/
    ├── proxy.ts                       # Middleware/proxy de roteamento de locale
    ├── app/
    │   ├── globals.css                # Tokens de tema Wheeler, Rawson & Co. (claro/escuro)
    │   ├── icon.svg                   # Logotipo/ícone vetorial da marca
    │   ├── icon.tsx                   # Ícone PNG 32x32 gerado via ImageResponse
    │   ├── apple-icon.tsx             # Ícone Apple Touch 180x180 gerado via ImageResponse
    │   ├── manifest.ts                # Web App Manifest (nome, tema e ícones)
    │   ├── robots.ts                  # Diretivas de rastreamento e URL do sitemap
    │   ├── sitemap.ts                 # Sitemap bilíngue com alternates ("use cache")
    │   └── [locale]/
    │       ├── layout.tsx             # Root layout por locale, generateMetadata, fontes, ThemeProvider e NextIntlClientProvider
    │       ├── opengraph-image.tsx    # Imagem Open Graph bilíngue 1200x630 via ImageResponse
    │       ├── page.tsx               # Página inicial (Hero editorial, WelcomeDialog, HomeDashboard, HomeFeaturesSection e HomeContributeSection)
    │       ├── catalog/page.tsx       # Catálogo por vendedor (VendorCatalog)
    │       └── hunting-list/page.tsx  # Lista de caça consolidada (HuntingListBoard)
    ├── components/
    │   ├── catalog/                   # VendorCatalog, CatalogSection, CatalogTable, RecipeCard, TrapperInfoSheet
    │   ├── home/                      # WelcomeDialog, HomeDashboard, HomeFeaturesSection, HomeContributeSection
    │   ├── hunting-list/              # HuntingListBoard, HuntingListTable, HuntingMaterialCard, CraftedMaterialCard
    │   ├── layout/                    # SiteHeader, SiteFooter, PageHeader, LocaleSwitcher, ThemeToggle, BackupSheet, ScrollToTopButton
    │   ├── providers/                 # ThemeProvider (wrapper de @teispace/next-themes)
    │   ├── shared/                    # BrandMark, GitHubIcon, QuickSyncDialog, SearchFilterBar, SearchInput, FilterChipGroup, SortSelect, ViewModeToggle, MetricCard, QualityBadge, MaterialDetailSheet, VendorDeliveryControls, data-table/
    │   └── ui/                        # Componentes shadcn/ui (badge, button, button-group, card, checkbox, collapsible, context-menu, dialog, dropdown-menu, empty, input, input-group, item, kbd, popover, progress, select, separator, sheet, skeleton, table, tabs, textarea, toast, toggle, toggle-group, tooltip)
    ├── config/
    │   ├── navigation.ts              # Rotas primárias (/catalog, /hunting-list) e helper isRouteActive
    │   └── site.ts                    # URL pública, links, rotas públicas, apoio, verificação Google e buildMaterialIssueUrl
    ├── data/
    │   ├── vendors.json               # Cadastro dos 3 vendedores (pearson, trapper, fence)
    │   ├── materials.json             # 109 materiais bilíngues (caça, lendários e itens únicos)
    │   └── recipes.json               # 165 receitas bilíngues (Pearson: 24, Fence: 18, Trapper: 123)
    ├── hooks/
    │   └── use-view-mode.ts           # Preferência Grade/Tabela persistida em localStorage via useSyncExternalStore
    ├── i18n/
    │   ├── routing.ts                 # Locales suportados (pt, en), defaultLocale e localePrefix
    │   ├── request.ts                 # Resolução de locale via next/root-params e carga de messages/
    │   └── navigation.ts              # Wrappers de navegação tipados do next-intl
    ├── lib/
    │   ├── utils.ts                   # Utilitário cn (clsx + tailwind-merge)
    │   ├── game-data.ts               # Carga tipada dos JSONs e mapas ReadonlyMap por ID
    │   ├── validate-game-data.ts      # Validação pura de IDs, referências, traduções e higiene de dados
    │   ├── home-dashboard.ts          # Cálculo puro de métricas globais e por vendedor para o dashboard da página inicial
    │   ├── hunting-list.ts            # Lógica pura da Visão Reversa, resumo e progresso de receitas
    │   ├── quick-sync.ts              # Pré-requisitos recursivos, ações em lote e payload do assistente de progresso
    │   ├── search.ts                  # Índices e busca bilíngue cruzada via Fuse.js (materiais e receitas)
    │   ├── filters.ts                 # Filtros combináveis puros para Lista de Caça e Catálogo
    │   ├── sorting.ts                 # Ordenação pura da Lista de Caça, materiais fabricados e Catálogo
    │   ├── table-rows.ts              # Builders puros de linhas para HuntingListTable e CatalogTable
    │   ├── backup.ts                  # Serialização e validação rigorosa de backup local (.json)
    │   ├── metadata.ts                # Builders de Metadata bilíngue (buildBaseMetadata, buildPageMetadata)
    │   └── __tests__/                 # 9 arquivos de testes unitários (backup, filters, home-dashboard, hunting-list, quick-sync, search, sorting, table-rows, validate-game-data)
    ├── store/
    │   └── use-progress-store.ts      # Store Zustand com persistência em localStorage e hasHydrated
    └── types/
        └── game.ts                    # Contratos centrais de domínio, progresso, Visão Reversa e backup
```

## Configuração do Next.js (`next.config.ts`)

- Envolto pelo plugin `createNextIntlPlugin("./src/i18n/request.ts")`.
- Flags habilitadas: `cacheComponents: true` e `partialPrefetching: true`.
- `allowedDevOrigins` liberado para desenvolvimento local e em rede (`["127.0.0.1", "192.168.1.11", "192.168.250.60"]`).
- Loader `@tailwindcss/turbopack` configurado em `turbopack.rules` para arquivos `*.css`.

## Camadas Implementadas

### 1. Internacionalização e Roteamento (`src/proxy.ts` + `src/i18n/`)

- `src/i18n/routing.ts` define `locales: ["pt", "en"]`, `defaultLocale: "pt"` e `localePrefix: "always"`.
- `src/proxy.ts` intercepta rotas da aplicação (excluindo `api`, `trpc`, `_next`, `_vercel`, `icon`, `apple-icon` e arquivos estáticos) usando `createMiddleware(routing)`.
- `src/i18n/request.ts` resolve o locale atual via `next/root-params` (`locale()`) com fallback para `defaultLocale` e carrega dinamicamente `messages/${locale}.json`.
- `src/app/[locale]/layout.tsx` gera parâmetros estáticos (`generateStaticParams`), valida o locale com `hasLocale` (retornando `notFound()` se inválido) e fornece `NextIntlClientProvider`.

### 2. UI, Tema e Navegação (`src/components/`, `src/config/`)

- **Design System:** `components.json` usa o estilo `base-nova` (`rsc: true`, `cssVariables: true`) sobre `@base-ui/react` com ícones `lucide-react`.
- **Tipografia e telemetria:** `Source Sans 3` (`--font-body`, aplicada em `--font-sans` e `--font-heading`) padroniza toda a interface e `Playfair Display` (`--font-editorial` / `--font-serif`) permanece restrita à identidade da marca — ambas como fontes variáveis via `next/font/google`; `<Analytics />` (`@vercel/analytics/next`) e `<SpeedInsights />` (`@vercel/speed-insights/next`) ficam em `src/app/[locale]/layout.tsx`.
- **Tema:** `ThemeProvider` (`@teispace/next-themes`, compatível com React 19, `attribute="class"`, `defaultTheme="system"`, `enableSystem`) integrado ao `ThemeToggle` no cabeçalho.
- **Navegação, marca e rodapé:** `PRIMARY_NAV_ITEMS` (`src/config/navigation.ts`) e `BrandMark` no `SiteHeader` (desktop e menu mobile organizado em seções dentro do `Sheet` lateral); `SiteFooter` exibe selo da marca, aviso legal *fan-made*, créditos, link de feedback e botão opcional de apoio voluntário (`getSupportUrl()` em `src/config/site.ts`); `ScrollToTopButton` (envolvido por `TooltipProvider` no layout) monitora o scroll via `useSyncExternalStore` (limiar de `400px`) respeitando `prefers-reduced-motion`.
- **Módulos de domínio, tabelas e compartilhados:** `VendorCatalog` + `CatalogSection` (seções colapsáveis com `Collapsible`, auto-colapso em seções 100% concluídas, expansão automática na busca e controle global *Recolher/Expandir todas*) + `CatalogTable` (7 categorias no Pearson, alternância categoria/`outfitSet` no Armadilheiro, ações em lote por seção e auto-conclusão de pré-requisitos) + `RecipeCard` + `TrapperInfoSheet` (`src/components/catalog/`), `WelcomeDialog` (modal interativo de boas-vindas persistido em `localStorage` via `useSyncExternalStore` na chave `botw-rdr2-intro-dismissed`, com atalhos para `QuickSyncDialog`, `BackupSheet` ou início do zero e reabertura por *"Como funciona"*) + `HomeDashboard` (barra `<Progress />` global, 4 `MetricCard`s e cards de progresso por vendedor) + `HomeFeaturesSection` + `HomeContributeSection` (`src/components/home/`), `HuntingListBoard` + `HuntingListTable` + `HuntingMaterialCard` + `CraftedMaterialCard` (`src/components/hunting-list/`), `BackupSheet` (`src/components/layout/`), `Toast` (`@base-ui/react/toast`, `z-60`) e componentes reutilizáveis em `src/components/shared/` (`DataTable` com `@tanstack/react-table` v9, ordenação, paginação e `ContextMenu`/`DropdownMenu` com ações agrupadas por vendedor, `ViewModeToggle` integrado ao hook `useViewMode`, `SortSelect`, `MetricCard` com ícones e popover explicativo, `QualityBadge` com 3 estrelas/coroa, `BrandMark`, `GitHubIcon`, `QuickSyncDialog` em 3 passos com undo via `Toast`, `SearchFilterBar`, `SearchInput` com foco automático em desktop via `pointer: fine`, atalhos `/`, `Ctrl/Cmd+K` e `Esc` + `<Kbd>`, `FilterChipGroup`, `VendorDeliveryControls` e `MaterialDetailSheet` com abas de receitas pendentes/fabricadas e reporte de erro via `buildMaterialIssueUrl`), protegidos com `Skeleton` enquanto `hasHydrated === false`.

### 3. Dados Estáticos, Domínio Puro e Testes (`src/data/`, `src/lib/`, `src/types/game.ts`)

- **Contratos (`src/types/game.ts`):** define `Material`, `Recipe`, `PersistedProgressState`, `BulkSyncPayload`, `ProgressStore`, `ConsolidatedMaterialNeed` e `ProgressBackupFile` com textos bilíngues (`LocalizedText = Record<"pt" | "en", string>`).
- **Dados e índices (`src/data/`, `src/lib/game-data.ts`):** expõe `VENDORS`, `MATERIALS`, `RECIPES`, mapas `ReadonlyMap` (`MATERIALS_BY_ID`, `RECIPES_BY_ID`, `VENDORS_BY_ID`) e `getRecipesByVendor`.
- **Validação (`src/lib/validate-game-data.ts` + `scripts/validate-data.ts`):** verifica unicidade e formato `kebab-case` dos IDs, integridade referencial de `materialId` e `prerequisiteRecipeIds`, completude bilíngue (`pt` e `en`) e higiene de dados (materiais órfãos e nomes duplicados por idioma); executável via `npm run validate:data`.
- **Dashboard inicial (`src/lib/home-dashboard.ts`):** função pura `calculateHomeDashboard` (`HomeDashboardSummary`, `VendorDashboardProgress`), consolidando progresso global, receitas prontas para fabricar, unidades faltantes, itens no cavalo, materiais fabricados e percentuais por vendedor.
- **Visão Reversa (`src/lib/hunting-list.ts`):** funções puras `calculateHuntingList`, `calculateCraftedMaterials`, `getHuntingListSummary`, `getRecipeProgress`, `getMaterialRecipesByStatus`, `getImpliedLegendaryDeliveries`, `calculateCraftMaterialConsumption`, `invertDeliveredAdjustments` e `getMaterialMaxUnits` (`LEGENDARY_MAX_UNITS = 1`), cobrindo entregas independentes por vendedor, consumo/estorno de estoque entregue de materiais não-lendários ao fabricar/desmarcar receitas, demanda não acumulativa com inferência automática e teto de 1 unidade para materiais `legendary`, status `missing` / `in-inventory` / `delivered` e ordenação estável por `totalRequired` + `materialId`.
- **Sincronização rápida e lote (`src/lib/quick-sync.ts`):** funções puras `collectRecipeWithPrerequisites`, `collectRecipesWithPrerequisites`, `getSectionBatchState`, agrupadores (`getLegendaryAnimalGroups`, `getPearsonQuickSyncGroups`, `getTrapperQuickSyncGroups`) e `buildBulkSyncPayload`.
- **Busca bilíngue (`src/lib/search.ts`):** índices Fuse.js (`createMaterialSearchIndex`, `createRecipeSearchIndex`) e buscas (`searchMaterialIds`, `searchRecipeIds`) com `ignoreDiacritics: true`, `ignoreLocation: true` e `threshold: 0.18`, indexando `pt`/`en` de nomes, animais, aliases, regiões, conjuntos e ingredientes.
- **Filtros, ordenação e linhas de tabela (`src/lib/filters.ts`, `sorting.ts`, `table-rows.ts`):** funções puras `filterHuntingList` (busca + status incluindo inventário parcial e `crafted`, qualidade, tipo de entrega e vendedor), `filterVendorRecipes` (busca + categoria e status `pending`/`ready`/`completed`), `sortHuntingList`, `sortCraftedMaterials`, `sortCatalogRecipes`, `buildHuntingTableRows` e `buildCatalogTableRows`.
- **Backup local (`src/lib/backup.ts`):** funções puras `serializeProgressBackup`, `buildBackupFilename` e `parseProgressBackup` (valida `schemaVersion`, estrutura, vendedores, contadores não negativos e descarta IDs desconhecidos sem corromper o estado atual).
- **Testes (`src/lib/__tests__/`):** 9 arquivos (`backup`, `filters`, `home-dashboard`, `hunting-list`, `quick-sync`, `search`, `sorting`, `table-rows`, `validate-game-data`, 48 testes) executados com `npm test` via `node --test`.

### 4. Estado Persistido (`src/store/use-progress-store.ts`)

- Store Zustand `useProgressStore` com middleware `persist` na chave `botw-rdr2-progress` (`version: 1`), incluindo mutações individuais e em lote (`setRecipesCompleted`, `applyBulkSync`), ajustes atômicos de consumo/estorno no estoque entregue ao concluir/reverter receitas e teto opcional (`maxUnits`) nos contadores de inventário/entrega para materiais lendários.
- `clientStorage` retorna `undefined` no SSR (`typeof window === "undefined"`), evitando warnings de `localStorage` no Node e mantendo `hasHydrated = false` até `onRehydrateStorage`.
- `partialize` persiste apenas `version`, `completedRecipeIds` e `materials` (IDs e contadores sanitizados, removendo entradas zeradas).

### 5. SEO, Metadados e Web App Manifest (`src/config/site.ts`, `src/lib/metadata.ts`, `src/app/`)

- **Metadados bilíngues (`src/lib/metadata.ts`):** `buildBaseMetadata` e `buildPageMetadata` geram `canonical`, `alternates.languages` (`pt-BR`, `en`, `x-default`), Open Graph, Twitter Cards e `verification.google` opcional (via `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`) usando `getSiteUrl()` (`NEXT_PUBLIC_SITE_URL` com fallback para `https://botw-rdr2.vercel.app`).
- **Rotas de SEO e assets (`src/app/`):** `sitemap.ts` (com `"use cache"` + `cacheLife("max")`), `robots.ts`, `manifest.ts`, `icon.svg`, além de `icon.tsx` (32x32), `apple-icon.tsx` (180x180) e `[locale]/opengraph-image.tsx` (1200x630 por locale) gerados via `ImageResponse`.

## Camadas Previstas (Ainda Não Implementadas)

- Submissão do `sitemap.xml` e validação de indexação inicial no Google Search Console (Fase 7).
- Domínio próprio e evoluções opcionais pós-lançamento: monetização após tráfego orgânico, fotos `.webp` e novos módulos de progresso (Fase 8).

## Referências

- [Visão Geral do Projeto](./project-overview.md)
- [PRD](./PRD.md)
- [Roadmap](./ROADMAP.md)
