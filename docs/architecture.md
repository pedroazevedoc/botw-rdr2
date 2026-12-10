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
| Tema | `next-themes` | `^0.4.6` |
| i18n | `next-intl` | `^4.17.2` |
| Estado (Fase 2) | `zustand` | `^5.1.0` |
| Busca (Fase 3) | `fuse.js` | `^7.5.0` |
| Lint | ESLint + `eslint-config-next` | `^10` / `16.5.1` |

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
    │       ├── catalog/page.tsx       # Rota do catálogo por vendedor (placeholder Fase 1)
    │       └── hunting-list/page.tsx  # Rota da lista de caça consolidada (placeholder Fase 1)
    ├── components/
    │   ├── layout/                    # SiteHeader, SiteFooter, PageHeader, LocaleSwitcher, ThemeToggle
    │   ├── providers/                 # ThemeProvider (wrapper de next-themes)
    │   └── ui/                        # Componentes shadcn/ui (badge, button, card, input, separator, sheet, skeleton, tabs)
    ├── config/
    │   └── navigation.ts              # Rotas primárias (/catalog, /hunting-list) e helper isRouteActive
    ├── i18n/
    │   ├── routing.ts                 # Locales suportados (pt, en), defaultLocale e localePrefix
    │   ├── request.ts                 # Resolução de locale via next/root-params e carga de messages/
    │   └── navigation.ts              # Wrappers de navegação tipados do next-intl
    ├── lib/
    │   └── utils.ts                   # Utilitário cn (clsx + tailwind-merge)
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
- **Tema:** `ThemeProvider` (`attribute="class"`, `defaultTheme="system"`, `enableSystem`) integrado ao `ThemeToggle` no cabeçalho.
- **Navegação:** centralizada em `src/config/navigation.ts` (`PRIMARY_NAV_ITEMS`) e consumida pelo `SiteHeader` (desktop e menu mobile com `Sheet`).

### 3. Contratos de Domínio e Estado (`src/types/game.ts`)

Tipos estritos já definidos para guiar a Fase 2 em diante:

- **Dados estáticos bilíngues:** `Material` (`id`, `name`, `animal?`, `aliases?`, `quality`, `deliveryType`, `recommendedWeapon?`, `region`, `notes?`) e `Recipe` (`id`, `name`, `vendor`, `category`, `outfitSet?`, `price`, `ingredients`, `prerequisiteRecipeIds?`, `notes?`), usando `LocalizedText = Record<"pt" | "en", string>`.
- **Progresso persistido (`PersistedProgressState`):** armazena apenas `version`, `completedRecipeIds` e `materials` (`inInventory` e `deliveredByVendor`), mantendo estoques de entregas independentes por vendedor (`pearson`, `trapper`, `fence`).
- **Contrato do Store (`ProgressStore`):** combina estado persistido, ações de mutação/importação e a flag não persistida `hasHydrated` para evitar erros de hidratação SSR.
- **Visão Reversa (`ConsolidatedMaterialNeed`):** define o formato calculado por funções puras (`totalRequired`, `inInventory`, `totalDelivered`, `remainingToDeliver`, `remainingToHunt`, `status`, `pendingRecipeIds`, `byVendor`).
- **Backup (`ProgressBackupFile`):** envelope versionado (`schemaVersion`, `exportedAt`, `data`) para exportar/importar progresso em `.json`.

## Camadas Previstas (Ainda Não Implementadas)

- `src/data/materials.json` e `src/data/recipes.json` (catálogo estático normalizado por ID).
- Store Zustand em `src/store/` com middleware `persist` sobre `localStorage`.
- Funções puras de cálculo da Lista de Caça Consolidada e busca bilíngue (Fuse.js) em `src/lib/`.

## Referências

- [Visão Geral do Projeto](./project-overview.md)
- [PRD](./PRD.md)
- [Roadmap](./ROADMAP.md)
