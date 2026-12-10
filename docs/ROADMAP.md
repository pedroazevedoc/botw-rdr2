# Roadmap de Implementação — The Best of the West

Checklist detalhado e executável derivado de [docs/PRD.md](./PRD.md) e alinhado às regras em [.agents/rules/project-rules.md](../.agents/rules/project-rules.md).

---

## Pré-Fase — Fundação e Alinhamento

- [x] Definir visão de produto, escopo do MVP e stack em `docs/PRD.md`
- [x] Estabelecer regras de arquitetura, i18n, estado e design system em `.agents/rules/project-rules.md`
- [x] Criar checklist executável das 4 fases em `docs/ROADMAP.md`
- [x] Criar tipagem inicial em TypeScript estrito (`src/types/game.ts`) modelando `Material`, `Recipe`, `Vendor`, Visão Reversa e estado do Zustand

---

## Fase 1 — Base (Setup, Design System, i18n e Layout Responsivo)

### 1.1. Padronização da Estrutura `src/`
- [ ] Migrar o diretório `app/` da raiz para `src/app/`
- [ ] Atualizar `tsconfig.json` para mapear `"@/*": ["./src/*"]`
- [ ] Garantir que `next.config.ts`, `eslint.config.mjs` e imports internos funcionem com a estrutura padronizada em `src/`

### 1.2. Instalação de Dependências
- [ ] Instalar dependências de produção: `zustand`, `next-intl`, `fuse.js`, `lucide-react`, `next-themes`, `clsx`, `tailwind-merge`
- [ ] Inicializar `shadcn/ui` configurado para TailwindCSS v4 e diretório `src/` (`src/components/ui/` e `src/lib/utils.ts`)
- [ ] Instalar componentes base do `shadcn/ui` necessários para o shell (ex.: `button`, `badge`, `tabs`, `input`, `sheet`, `card`, `separator`, `skeleton`)

### 1.3. Internacionalização (`next-intl`)
- [ ] Configurar `next-intl` no App Router com suporte inicial a `pt` (PT-BR) e `en` (EN), preparado para novos idiomas
- [ ] Criar dicionários base em `messages/pt.json` e `messages/en.json` cobrindo navegação, vendedores, categorias, status, filtros e mensagens de interface
- [ ] Implementar seletor de idioma no header garantindo **zero texto hardcoded** na UI

### 1.4. Design System — Wheeler, Rawson & Co.
- [ ] Configurar tipografia editorial/serifada + sans de apoio via `next/font/google` no layout raiz
- [ ] Definir tokens semânticos em `src/app/globals.css` (Tailwind v4 `@theme` + variáveis CSS):
  - [ ] **Tema Catálogo (Claro):** papel envelhecido `#F4ECD8`, pergaminho `#FAF5E8`, tinta sépia/carvão `#241914`, destaque vermelho rústico `#8B1E1E`
  - [ ] **Tema Noturno (Escuro):** fundo marrom-carvão `#1A1512`, superfícies elevadas compatíveis, texto creme suave `#E8DCC8`
- [ ] Integrar `ThemeProvider` (`next-themes`) com alternância Claro/Escuro sem flash nem erro de hidratação

### 1.5. Layout Responsivo (Mobile-First e Segundo Monitor)
- [ ] Criar shell principal priorizando Server Components (`'use client'` apenas nos controles interativos)
- [ ] Construir header com identidade visual, navegação entre **Catálogo por Vendedor** e **Lista de Caça Consolidada**, seletor de idioma e alternador de tema
- [ ] Validar responsividade em viewport mobile e layout compacto para uso em segundo monitor

### 1.6. Critérios de Aceite da Fase 1
- [ ] `npx tsc --noEmit`, `npm run lint` e `npm run build` passando sem erros
- [ ] Contraste legível validado no Tema Catálogo (Claro) e no Tema Noturno (Escuro)
- [ ] Alternância de idioma (`pt`/`en`) e tema funcionando sem avisos de hidratação no console

---

## Fase 2 — Core (Dados do Pearson, Store Zustand e Visão Reversa)

### 2.1. Base de Dados Normalizada (Pearson)
- [ ] Criar `src/data/vendors.json` (ou constante tipada) com metadados bilíngues para `pearson`, `trapper` e `fence`
- [ ] Criar `src/data/materials.json` com todos os materiais exigidos pelo **Pearson**, usando:
  - [ ] IDs estáveis em `kebab-case` em inglês (ex.: `perfect-buck-pelt`)
  - [ ] Objetos bilíngues `{ "pt": "...", "en": "..." }` em `name`, `animal`, `recommendedWeapon`, `region` e `aliases`
  - [ ] `quality` (`perfect`, `legendary`, `any`) e `deliveryType` (`pelt`, `carcass`, `part`, `unique`)
- [ ] Criar `src/data/recipes.json` com todas as receitas do **Pearson**:
  - [ ] Bolsas (`satchel`) incluindo pré-requisitos (ex.: `legend-of-the-east-satchel`)
  - [ ] Melhorias do Acampamento (`camp-upgrade`)
  - [ ] Referências exclusivamente via `materialId` existente em `src/data/materials.json`
- [ ] Criar validação automatizada de integridade dos dados (garantindo IDs únicos, `materialId` válidos e traduções `pt`/`en` preenchidas)

### 2.2. Lógica Pura da Visão Reversa (`src/lib/`)
- [ ] Implementar funções puras em `src/lib/hunting-list.ts` para calcular a **Lista de Caça Consolidada**:
  - [ ] Somar quantidades necessárias de cada material considerando apenas receitas não concluídas
  - [ ] Calcular demanda e entregas **por vendedor** (`deliveredByVendor`), já que o estoque doado ao Pearson e o vendido ao Armadilheiro são independentes
  - [ ] Calcular `remainingToDeliver` por vendedor e abater `inInventory` para obter `remainingToHunt`
  - [ ] Determinar o status em 3 níveis (`missing` / `in-inventory` / `delivered`)
- [ ] Escrever testes unitários cobrindo cenários de múltiplas receitas, entregas independentes por vendedor, receitas concluídas e excesso de estoque

### 2.3. Store Zustand e Hidratação Segura (`src/store/`)
- [ ] Implementar `src/store/useProgressStore.ts` com middleware `persist` (`localStorage`)
- [ ] Persistir exclusivamente `version`, `completedRecipeIds` e `materials` (`inInventory` + `deliveredByVendor`), sem duplicar textos ou traduções
- [ ] Implementar controle de hidratação (`hasHydrated`) via `onRehydrateStorage` e fallback/skeleton consistente nos componentes cliente para evitar hydration mismatch no SSR
- [ ] Implementar todas as ações de progresso: alternar receita concluída, incrementar/decrementar `inInventory`, incrementar/decrementar entrega por vendedor, transferir do inventário para entregue por vendedor e resetar progresso

### 2.4. Telas do MVP Core
- [ ] Construir visualização do **Catálogo do Pearson** agrupada por categoria (`satchel` e `camp-upgrade`), com ingredientes, status e toggle rápido de fabricação
- [ ] Construir painel **"O que caçar agora" (Lista de Caça Consolidada)** exibindo totais pendentes, detalhamento por vendedor e botões rápidos (`+` / `-` / entregar) sem modais desnecessários

### 2.5. Critérios de Aceite da Fase 2
- [ ] Marcar uma receita como fabricada abate imediatamente os totais na Lista de Caça Consolidada
- [ ] Progresso persiste após recarregar a página sem erros de hidratação
- [ ] Testes unitários da lógica pura e integridade dos dados passando + `npm run build` limpo

---

## Fase 3 — Busca & UX (Busca Bilíngue Cruzada, Ficha Rápida e Filtros)

### 3.1. Busca Bilíngue Cruzada (`Fuse.js`)
- [ ] Implementar motor de busca puro em `src/lib/search.ts` usando `Fuse.js`
- [ ] Indexar simultaneamente `name.pt`, `name.en`, `animal.pt`, `animal.en` e `aliases` (`pt`/`en`), com normalização de acentos e tolerância a erros de digitação
- [ ] Validar busca cruzada (ex.: buscar `"Cougar"` com interface em PT-BR retorna **Suçuarana**; buscar `"Suçuarana"` em EN retorna **Cougar**)
- [ ] Integrar barra de busca global acessível no Catálogo e na Lista de Caça

### 3.2. Ficha Rápida do Material / Animal
- [ ] Criar componente responsivo de Ficha Rápida (`Sheet` / `Drawer` do `shadcn/ui`) ao clicar em um material
- [ ] Exibir qualidade exigida, tipo de entrega, arma e munição ideais (quando aplicável) e região principal no mapa
- [ ] Listar todas as receitas pendentes que utilizam aquele material, agrupadas por vendedor, com atalhos para atualizar o progresso

### 3.3. Filtros e Polimento de UX
- [ ] Adicionar filtros combináveis: vendedor, categoria, status de caça (`Falta caçar`, `No inventário`, `Entregue`), qualidade e tipo de entrega
- [ ] Otimizar interações de clique rápido para segundo monitor e mobile (alvos de toque adequados, feedback visual imediato, empty states traduzidos)

### 3.4. Critérios de Aceite da Fase 3
- [ ] Busca bilíngue cruzada testada em `pt` e `en` com typos e sem acentos
- [ ] Ficha rápida exibe corretamente tanto materiais de caça quanto itens únicos sem campos vazios quebrados
- [ ] Todos os textos de filtros, badges e estados vazios vêm dos arquivos do `next-intl`

---

## Fase 4 — Expansão & Backup (Receptador, Armadilheiro e Exportar/Importar JSON)

### 4.1. Expansão de Dados — Receptador (Fence)
- [ ] Adicionar em `src/data/materials.json` todos os materiais lendários e itens únicos necessários para o **Receptador** (com `animal` e `recommendedWeapon` omitidos quando não aplicáveis)
- [ ] Adicionar em `src/data/recipes.json` todos os **Amuletos (`trinket`)** e **Talismãs (`talisman`)** com preços e ingredientes normalizados

### 4.2. Expansão de Dados — Armadilheiro (Trapper)
- [ ] Adicionar em `src/data/materials.json` todos os materiais (peles, penas, carcaças e partes lendárias) exigidos pelo **Armadilheiro**
- [ ] Adicionar em `src/data/recipes.json` todas as peças avulsas e conjuntos do **Armadilheiro**, cada peça com sua própria categoria (`hat`, `coat`, `vest`, `chaps`, `boots`, `gloves`, `saddle`, `accessory`) agrupada via `outfitSet`
- [ ] Executar validação automatizada de integridade em 100% da base (`materials.json` + `recipes.json`)

### 4.3. Backup Local — Exportar e Importar `.json`
- [ ] Implementar lógica pura em `src/lib/backup.ts` para serializar (`ProgressBackupFile`) e validar rigorosamente arquivos `.json` importados (`schemaVersion`, IDs, contadores numéricos não negativos)
- [ ] Criar controles na interface para **Exportar progresso** (download de arquivo `.json` com data) e **Importar progresso** (upload com validação, feedback de erro traduzido e confirmação antes de sobrescrever)
- [ ] Garantir que arquivos corrompidos ou incompatíveis sejam rejeitados sem corromper o `localStorage` atual

### 4.4. Revisão Final e Entrega do MVP
- [ ] Revisar geração estática (SSG) das rotas, performance com a base completa e tamanho do bundle
- [ ] Verificar consistência visual em ambos os temas (Catálogo Claro e Noturno), em `pt` e `en`, no desktop e mobile
- [ ] Rodar suíte completa de verificação (`npx tsc --noEmit`, `npm run lint`, testes unitários e `npm run build`)
