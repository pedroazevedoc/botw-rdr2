# Contexto de Sessão & Handoff — The Best of the West

> Arquivo versionado para transferir o estado real, decisões técnicas e pendências do projeto entre máquinas e conversas com agentes de IA.

## 1. Estado Atual do Projeto

- **Branch ativa:** `feat/phase-7-deploy-prep`
- **Status do MVP:** **Fases 1 a 6 concluídas** (`v0.1.0` publicada na `main`) e **Fase 7 quase concluída** (deploy na Vercel validado, `@vercel/analytics` + `@vercel/speed-insights`, `.env.example`, verificação do Google Search Console via env, fontes variáveis e botão opcional de apoio voluntário no rodapé).
- **Base de dados atual:** **109 materiais** bilíngues (`src/data/materials.json`) e **165 receitas** (`src/data/recipes.json`):
  - **Pearson:** 24 receitas em 7 categorias (7 Bolsas + 17 Melhorias do Acampamento)
  - **Receptador (Fence):** 18 receitas (5 Talismãs + 13 Amuletos, incluindo itens únicos fora de caça)
  - **Armadilheiro (Trapper):** 123 receitas (7 Selas + peças de 16 conjuntos agrupadas por `outfitSet` + peças avulsas)
- **Verificação mais recente:**
  - `npm test`: **23/23 testes passando** (5 suítes: `backup`, `filters`, `hunting-list`, `search`, `validate-game-data`)
  - `npm run validate:data`: **109 materiais e 165 receitas válidos** (sem órfãos, referências quebradas ou duplicidades)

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
- Interceptação de rotas via **`src/proxy.ts`** (convenção do Next.js 16, não `middleware.ts`), com matcher excluindo `icon` e `apple-icon` para não redirecionar rotas geradas via `ImageResponse`.
- `src/app/sitemap.ts` utiliza `"use cache"` + `cacheLife("max")` para compatibilidade com `cacheComponents: true` ao gerar `lastModified`.
- `Playfair_Display` e `Source_Sans_3` em `src/app/[locale]/layout.tsx` usam fontes variáveis (sem array fixo `weight`) para eliminar avisos de preload não utilizado, junto com `<Analytics />` e `<SpeedInsights />` da Vercel.
- Variáveis opcionais centralizadas em `.env.example` e lidas em `src/config/site.ts` (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPPORT_URL`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`).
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
- **Materiais lendários (`quality === "legendary"`):** animais lendários só podem ser caçados uma vez; na Visão Reversa (`src/lib/hunting-list.ts`), a demanda por vendedor usa `Math.max` (não acumula entre múltiplas receitas do mesmo vendedor).
- **Ordenação estável na Visão Reversa (`src/lib/hunting-list.ts`):** ordenada por `totalRequired` decrescente + `materialId` (nunca por `remainingToHunt` ou `status`), evitando que cards pulem de posição sob o cursor durante cliques rápidos em `+`, `-` ou `Entregar`.
- **`Material`:** `animal` e `recommendedWeapon` são opcionais para suportar itens únicos do Receptador.
- **`RecipeCategory`:** sem `"garment-set"`; cada peça do Armadilheiro mantém sua categoria específica e é agrupada pelo campo opcional `outfitSet`.
- **`IntroBanner` (`src/components/home/intro-banner.tsx`):** preferência de ocultar/exibir persistida em `localStorage` (`botw-rdr2-intro-dismissed`) via `useSyncExternalStore`, evitando warnings de `useEffect` e mismatch de hidratação no SSR.

### `shadcn/ui` (Base UI — `base-nova`)
- Usar `render` + `nativeButton={false}` ao compor `Button` com `<Link>` ou elementos não-botão (nunca `asChild`).
- `ToggleGroup` no Base UI usa `value={[selected]}` (array), sem `type="single"`.
- `Toast` no Base UI usa `toast.add(...)` + `<Toaster />` (não `sonner`).
- **Atenção ao adicionar novos componentes via CLI (`npx shadcn@latest add`):** o gerador às vezes cria `import { cn } from "cn"`; sempre conferir e substituir por `import { cn } from "@/lib/utils"`.

### Testes Automatizados
- `npm test` executa `node --test src/lib/__tests__/*.test.ts` nativamente no Node 26 (suportado por `"allowImportingTsExtensions": true` em `tsconfig.json`), sem dependência de framework de teste extra.

---

## 4. Pendências Abertas e Próximos Passos

1. **Finalização da Fase 7:**
   - Submeter `sitemap.xml` e verificar indexação inicial no Google Search Console.
   - Fazer merge da branch `feat/phase-7-deploy-prep` para `dev` / `main`.
2. **Fase 8 — Pós-Lançamento & Expansões Futuras:**
   - **Domínio próprio:** configurar DNS/SSL na Vercel e atualizar `NEXT_PUBLIC_SITE_URL`.
   - **Evoluções opcionais:** monetização (Google AdSense após tráfego orgânico), fotos `.webp` no `MaterialDetailSheet` e eventuais módulos extras (`manifest.ts` e ícones já implementados na Fase 6).

---

## 5. Como Retomar em Outro Computador

Após `git pull` e `npm install`, basta iniciar a nova conversa com:

> Leia `@docs/CONTEXT.md` e `@docs/ROADMAP.md`. Vamos continuar a partir das pendências da seção 4.
