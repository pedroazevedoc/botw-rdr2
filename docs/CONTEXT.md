# Contexto de Sessão & Handoff — The Best of the West

> Arquivo versionado para transferir o estado real, decisões técnicas e pendências do projeto entre máquinas e conversas com agentes de IA.

## 1. Estado Atual do Projeto

- **Branch ativa:** `feat/phase-4-expansion-backup`
- **Status do MVP:** **Todas as 4 fases do [ROADMAP.md](./ROADMAP.md) concluídas** + componente `Toast` (`shadcn/ui` Base UI) integrado.
- **Base de dados atual:** **68 materiais** bilíngues (`src/data/materials.json`) e **72 receitas** (`src/data/recipes.json`):
  - **Pearson:** 24 receitas (7 Bolsas + 17 Melhorias do Acampamento)
  - **Receptador (Fence):** 18 receitas (5 Talismãs + 13 Amuletos, incluindo 9 itens únicos fora de caça)
  - **Armadilheiro (Trapper):** 30 receitas (7 Selas + peças de conjuntos agrupadas por `outfitSet` + peças avulsas)
- **Verificação mais recente:**
  - `npm test`: **18/18 testes passando** (5 suítes: `backup`, `filters`, `hunting-list`, `search`, `validate-game-data`)
  - `npx tsc --noEmit`: **0 erros**
  - `npm run build`: **passando** (12 páginas estáticas `○` geradas + `Proxy`)

---

## 2. Documentação e Regras Já Versionadas

Não duplicar estas fontes; consulte-as diretamente quando necessário:
- **Produto e Escopo:** [docs/PRD.md](./PRD.md)
- **Checklist por Fase:** [docs/ROADMAP.md](./ROADMAP.md)
- **Visão Geral e Arquitetura:** [docs/project-overview.md](./project-overview.md) e [docs/architecture.md](./architecture.md)
- **Regras carregadas automaticamente pelo agente:**
  - [.agents/rules/project-rules.md](../.agents/rules/project-rules.md) (stack, i18n, integridade de dados, Conventional Commits e branches)
  - [.agents/rules/engineering-standards.md](../.agents/rules/engineering-standards.md) (SOLID, Clean Code e convenções específicas das versões instaladas)
- **Skills locais:** `.agents/skills/shadcn` (diretiva automática `!` removida de `SKILL.md` por segurança) e `.agents/skills/documentation-writer`.

---

## 3. Decisões Técnicas e Problemas Já Resolvidos (Não Regredir)

### Next.js 16.5 + `next-intl` v4.17
- Estrutura padronizada em `src/` (`src/app/[locale]/...`, alias `@/* -> ./src/*`).
- Interceptação de rotas via **`src/proxy.ts`** (convenção do Next.js 16, não `middleware.ts`).
- `src/i18n/request.ts` resolve o `locale` via **`next/root-params`** (`import { locale as rootLocale } from "next/root-params"`). **Nunca** usar as APIs depreciadas `requestLocale` ou `setRequestLocale`.
- `next.config.ts` inclui `allowedDevOrigins: ["127.0.0.1"]` para evitar bloqueio de chunks dev/HMR ao acessar por `127.0.0.1`.

### Tema Claro/Escuro (`@teispace/next-themes`)
- `next-themes` original foi substituído por **`@teispace/next-themes`** (`3.1.1`) para corrigir o erro do React 19 (*"Encountered a script tag while rendering React component"*) ao trocar de idioma (`pt` ↔ `en`).
- Em `src/app/[locale]/layout.tsx`, usar `<ThemeProvider {...THEME_CONFIG}>` **sem** `noScript` e **sem** `<script>` manual no `<head>` (o pacote injeta via `useServerInsertedHTML` no SSR e não renderiza `<script>` na remontagem do `[locale]` no cliente).
- **Não** chamar `getTheme()` (cookies dinâmicos) no `layout.tsx` para manter todas as rotas estaticamente geradas (SSG + `cacheComponents: true`).

### Estado Persistido (Zustand v5 + Node.js 26)
- Store em `src/store/use-progress-store.ts` persiste apenas `version`, `completedRecipeIds` e `materials` (`inInventory` + `deliveredByVendor`), sem duplicar textos ou traduções.
- No Node.js 26, acessar `localStorage` no SSR emite `ExperimentalWarning`. Por isso `clientStorage` retorna `undefined` quando `typeof window === "undefined"`, seguindo o contrato interno do `createJSONStorage` do Zustand e mantendo `hasHydrated = false` no SSR (renderizando `<Skeleton />`).

### Regras de Domínio (RDR2)
- **`deliveredByVendor: Partial<Record<VendorId, number>>`:** no RDR2, o estoque doado ao Pearson e o vendido ao Armadilheiro são independentes; excesso entregue em um vendedor nunca abate a demanda de outro.
- **Ordenação estável na Visão Reversa (`src/lib/hunting-list.ts`):** ordenada por `totalRequired` decrescente + `materialId` (nunca por `remainingToHunt` ou `status`), evitando que cards pulem de posição sob o cursor durante cliques rápidos em `+`, `-` ou `Entregar`.
- **`Material`:** `animal` e `recommendedWeapon` são opcionais para suportar itens únicos do Receptador.
- **`RecipeCategory`:** sem `"garment-set"`; cada peça do Armadilheiro mantém sua categoria específica e é agrupada pelo campo opcional `outfitSet`.

### `shadcn/ui` (Base UI — `base-nova`)
- Usar `render` + `nativeButton={false}` ao compor `Button` com `<Link>` ou elementos não-botão (nunca `asChild`).
- `ToggleGroup` no Base UI usa `value={[selected]}` (array), sem `type="single"`.
- `Toast` no Base UI usa `toast.add(...)` + `<Toaster />` (não `sonner`).
- **Atenção ao adicionar novos componentes via CLI (`npx shadcn@latest add`):** o gerador às vezes cria `import { cn } from "cn"`; sempre conferir e substituir por `import { cn } from "@/lib/utils"`.

### Testes Automatizados
- `npm test` executa `node --test src/lib/__tests__/*.test.ts` nativamente no Node 26 (suportado por `"allowImportingTsExtensions": true` em `tsconfig.json`), sem dependência de framework de teste extra.

---

## 4. Pendências Abertas e Próximos Passos

1. **Z-index do `Toast` sobre `Sheet`:** alterar `z-50` para `z-60` no `ToastViewport` em `src/components/ui/toast.tsx` (linha 25) para que notificações de exportação/importação apareçam **acima** do `Sheet` aberto.
2. **Limpeza menor de lint:** remover eventual import não utilizado (`Circle` em `src/components/catalog/recipe-card.tsx`) caso ainda presente.
3. **Finalização da branch:** revisar visualmente em `pt`/`en`, temas Claro/Escuro, desktop e mobile, e fazer merge de `feat/phase-4-expansion-backup` para `main`.
4. **Expansões futuras (pós-MVP):**
   - Expandir o restante das peças/conjuntos do Armadilheiro em `src/data/recipes.json` e `src/data/materials.json` (se desejado).
   - Autenticação e sincronização em nuvem (Supabase), conforme seção "Fora de Escopo do MVP" no `docs/PRD.md`.

---

## 5. Como Retomar em Outro Computador

Após `git pull` e `npm install`, basta iniciar a nova conversa com:

> Leia `@docs/CONTEXT.md` e `@docs/ROADMAP.md`. Vamos continuar a partir das pendências da seção 4.
