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
- [x] Migrar o diretório `app/` da raiz para `src/app/`
- [x] Atualizar `tsconfig.json` para mapear `"@/*": ["./src/*"]`
- [x] Garantir que `next.config.ts`, `eslint.config.mjs` e imports internos funcionem com a estrutura padronizada em `src/`

### 1.2. Instalação de Dependências
- [x] Instalar dependências de produção: `zustand`, `next-intl`, `fuse.js`, `lucide-react`, `next-themes`, `clsx`, `tailwind-merge`
- [x] Inicializar `shadcn/ui` configurado para TailwindCSS v4 e diretório `src/` (`src/components/ui/` e `src/lib/utils.ts`)
- [x] Instalar componentes base do `shadcn/ui` necessários para o shell (ex.: `button`, `badge`, `tabs`, `input`, `sheet`, `card`, `separator`, `skeleton`)

### 1.3. Internacionalização (`next-intl`)
- [x] Configurar `next-intl` no App Router com suporte inicial a `pt` (PT-BR) e `en` (EN), preparado para novos idiomas
- [x] Criar dicionários base em `messages/pt.json` e `messages/en.json` cobrindo navegação, vendedores, categorias, status, filtros e mensagens de interface
- [x] Implementar seletor de idioma no header garantindo **zero texto hardcoded** na UI

### 1.4. Design System — Wheeler, Rawson & Co.
- [x] Configurar tipografia editorial/serifada + sans de apoio via `next/font/google` no layout raiz
- [x] Definir tokens semânticos em `src/app/globals.css` (Tailwind v4 `@theme` + variáveis CSS):
  - [x] **Tema Catálogo (Claro):** papel envelhecido `#F4ECD8`, pergaminho `#FAF5E8`, tinta sépia/carvão `#241914`, destaque vermelho rústico `#8B1E1E`
  - [x] **Tema Noturno (Escuro):** fundo marrom-carvão `#1A1512`, superfícies elevadas compatíveis, texto creme suave `#E8DCC8`
- [x] Integrar `ThemeProvider` (`next-themes`) com alternância Claro/Escuro sem flash nem erro de hidratação

### 1.5. Layout Responsivo (Mobile-First e Segundo Monitor)
- [x] Criar shell principal priorizando Server Components (`'use client'` apenas nos controles interativos)
- [x] Construir header com identidade visual, navegação entre **Catálogo por Vendedor** e **Lista de Caça Consolidada**, seletor de idioma e alternador de tema
- [x] Validar responsividade em viewport mobile e layout compacto para uso em segundo monitor

### 1.6. Critérios de Aceite da Fase 1
- [x] `npx tsc --noEmit`, `npm run lint` e `npm run build` passando sem erros
- [x] Contraste legível validado no Tema Catálogo (Claro) e no Tema Noturno (Escuro)
- [x] Alternância de idioma (`pt`/`en`) e tema funcionando sem avisos de hidratação no console

---

## Fase 2 — Core (Dados do Pearson, Store Zustand e Visão Reversa)

### 2.1. Base de Dados Normalizada (Pearson)
- [x] Criar `src/data/vendors.json` (ou constante tipada) com metadados bilíngues para `pearson`, `trapper` e `fence`
- [x] Criar `src/data/materials.json` com todos os materiais exigidos pelo **Pearson**, usando:
  - [x] IDs estáveis em `kebab-case` em inglês (ex.: `perfect-buck-pelt`)
  - [x] Objetos bilíngues `{ "pt": "...", "en": "..." }` em `name`, `animal`, `recommendedWeapon`, `region` e `aliases`
  - [x] `quality` (`perfect`, `legendary`, `any`) e `deliveryType` (`pelt`, `carcass`, `part`, `unique`)
- [x] Criar `src/data/recipes.json` com todas as receitas do **Pearson**:
  - [x] Bolsas (`satchel`) incluindo pré-requisitos (ex.: `legend-of-the-east-satchel`)
  - [x] Melhorias do Acampamento (`camp-upgrade`)
  - [x] Referências exclusivamente via `materialId` existente em `src/data/materials.json`
- [x] Criar validação automatizada de integridade dos dados (garantindo IDs únicos, `materialId` válidos e traduções `pt`/`en` preenchidas)

### 2.2. Lógica Pura da Visão Reversa (`src/lib/`)
- [x] Implementar funções puras em `src/lib/hunting-list.ts` para calcular a **Lista de Caça Consolidada**:
  - [x] Somar quantidades necessárias de cada material considerando apenas receitas não concluídas
  - [x] Calcular demanda e entregas **por vendedor** (`deliveredByVendor`), já que o estoque doado ao Pearson e o vendido ao Armadilheiro são independentes
  - [x] Calcular `remainingToDeliver` por vendedor e abater `inInventory` para obter `remainingToHunt`
  - [x] Determinar o status em 3 níveis (`missing` / `in-inventory` / `delivered`)
- [x] Escrever testes unitários cobrindo cenários de múltiplas receitas, entregas independentes por vendedor, receitas concluídas e excesso de estoque

### 2.3. Store Zustand e Hidratação Segura (`src/store/`)
- [x] Implementar `src/store/useProgressStore.ts` com middleware `persist` (`localStorage`)
- [x] Persistir exclusivamente `version`, `completedRecipeIds` e `materials` (`inInventory` + `deliveredByVendor`), sem duplicar textos ou traduções
- [x] Implementar controle de hidratação (`hasHydrated`) via `onRehydrateStorage` e fallback/skeleton consistente nos componentes cliente para evitar hydration mismatch no SSR
- [x] Implementar todas as ações de progresso: alternar receita concluída, incrementar/decrementar `inInventory`, incrementar/decrementar entrega por vendedor, transferir do inventário para entregue por vendedor e resetar progresso

### 2.4. Telas do MVP Core
- [x] Construir visualização do **Catálogo do Pearson** agrupada por categoria (`satchel` e `camp-upgrade`), com ingredientes, status e toggle rápido de fabricação
- [x] Construir painel **"O que caçar agora" (Lista de Caça Consolidada)** exibindo totais pendentes, detalhamento por vendedor e botões rápidos (`+` / `-` / entregar) sem modais desnecessários

### 2.5. Critérios de Aceite da Fase 2
- [x] Marcar uma receita como fabricada abate imediatamente os totais na Lista de Caça Consolidada
- [x] Progresso persiste após recarregar a página sem erros de hidratação
- [x] Testes unitários da lógica pura e integridade dos dados passando + `npm run build` limpo

---

## Fase 3 — Busca & UX (Busca Bilíngue Cruzada, Ficha Rápida e Filtros)

### 3.1. Busca Bilíngue Cruzada (`Fuse.js`)
- [x] Implementar motor de busca puro em `src/lib/search.ts` usando `Fuse.js`
- [x] Indexar simultaneamente `name.pt`, `name.en`, `animal.pt`, `animal.en` e `aliases` (`pt`/`en`), com normalização de acentos e tolerância a erros de digitação
- [x] Validar busca cruzada (ex.: buscar `"Cougar"` com interface em PT-BR retorna **Suçuarana**; buscar `"Suçuarana"` em EN retorna **Cougar**)
- [x] Integrar barra de busca global acessível no Catálogo e na Lista de Caça

### 3.2. Ficha Rápida do Material / Animal
- [x] Criar componente responsivo de Ficha Rápida (`Sheet` / `Drawer` do `shadcn/ui`) ao clicar em um material
- [x] Exibir qualidade exigida, tipo de entrega, arma e munição ideais (quando aplicável) e região principal no mapa
- [x] Listar todas as receitas pendentes que utilizam aquele material, agrupadas por vendedor, com atalhos para atualizar o progresso

### 3.3. Filtros e Polimento de UX
- [x] Adicionar filtros combináveis: vendedor, categoria, status de caça (`Falta caçar`, `No inventário`, `Entregue`), qualidade e tipo de entrega
- [x] Otimizar interações de clique rápido para segundo monitor e mobile (alvos de toque adequados, feedback visual imediato, empty states traduzidos)

### 3.4. Critérios de Aceite da Fase 3
- [x] Busca bilíngue cruzada testada em `pt` e `en` com typos e sem acentos
- [x] Ficha rápida exibe corretamente tanto materiais de caça quanto itens únicos sem campos vazios quebrados
- [x] Todos os textos de filtros, badges e estados vazios vêm dos arquivos do `next-intl`

---

## Fase 4 — Expansão & Backup (Receptador, Armadilheiro e Exportar/Importar JSON)

### 4.1. Expansão de Dados — Receptador (Fence)
- [x] Adicionar em `src/data/materials.json` todos os materiais lendários e itens únicos necessários para o **Receptador** (com `animal` e `recommendedWeapon` omitidos quando não aplicáveis)
- [x] Adicionar em `src/data/recipes.json` todos os **Amuletos (`trinket`)** e **Talismãs (`talisman`)** com preços e ingredientes normalizados

### 4.2. Expansão de Dados — Armadilheiro (Trapper)
- [x] Adicionar em `src/data/materials.json` todos os materiais (peles, penas, carcaças e partes lendárias) exigidos pelo **Armadilheiro**
- [x] Adicionar em `src/data/recipes.json` todas as peças avulsas e conjuntos do **Armadilheiro**, cada peça com sua própria categoria (`hat`, `coat`, `vest`, `chaps`, `boots`, `gloves`, `saddle`, `accessory`) agrupada via `outfitSet`
- [x] Executar validação automatizada de integridade em 100% da base (`materials.json` + `recipes.json`)

### 4.3. Backup Local — Exportar e Importar `.json`
- [x] Implementar lógica pura em `src/lib/backup.ts` para serializar (`ProgressBackupFile`) e validar rigorosamente arquivos `.json` importados (`schemaVersion`, IDs, contadores numéricos não negativos)
- [x] Criar controles na interface para **Exportar progresso** (download de arquivo `.json` com data) e **Importar progresso** (upload com validação, feedback de erro traduzido e confirmação antes de sobrescrever)
- [x] Garantir que arquivos corrompidos ou incompatíveis sejam rejeitados sem corromper o `localStorage` atual

### 4.4. Revisão Final e Entrega do MVP
- [x] Revisar geração estática (SSG) das rotas, performance com a base completa e tamanho do bundle
- [x] Verificar consistência visual em ambos os temas (Catálogo Claro e Noturno), em `pt` e `en`, no desktop e mobile
- [x] Rodar suíte completa de verificação (`npx tsc --noEmit`, `npm run lint`, testes unitários e `npm run build`)

---

## Fase 5 — Validação de Dados & Conteúdo Explicativo

### 5.1. Script de Validação da Base de Dados (`scripts/validate-data.ts`)
- [x] Criar script CLI `scripts/validate-data.ts` (e comando `npm run validate:data` no `package.json`) reutilizando a função pura `validateGameData` de `src/lib/validate-game-data.ts`
- [x] Garantir checagem de IDs únicos em `kebab-case`, integridade referencial de `materialId` e `prerequisiteRecipeIds` entre `recipes.json` e `materials.json`, e preenchimento obrigatório de `{ pt, en }`
- [x] Adicionar checagens extras de higiene de dados (ex.: materiais órfãos sem uso em nenhuma receita e nomes duplicados por idioma)

### 5.2. Auditoria Completa de Materiais, Receitas e Traduções
- [x] Revisar e validar todos os materiais, receitas, quantidades, pré-requisitos e traduções (`pt`/`en`) do **Pearson** (Bolsas e Melhorias do Acampamento)
- [x] Revisar e validar todos os materiais, receitas, categorias, `outfitSet`, preços e traduções (`pt`/`en`) do **Armadilheiro (Trapper)**
- [x] Revisar e validar todos os materiais lendários/únicos, receitas, preços e traduções (`pt`/`en`) do **Receptador (Fence)**
- [x] Validar 100% da base com `npm run validate:data` e `npm test`

### 5.3. Banner Introdutório Recolhível (`IntroBanner`)
- [x] Criar componente cliente `IntroBanner` na página inicial usando as traduções de `home.intro` (`next-intl`, zero texto hardcoded)
- [x] Apresentar objetivo do site, foco no Modo História de RDR2, resumo dos 3 status de caça (`Falta caçar` → `No cavalo` → `Entregue`) e nota de salvamento local/backup
- [x] Persistir preferência de ocultar/exibir o banner no `localStorage` com hidratação segura (sem mismatch no SSR) e botão discreto para reabrir a introdução

### 5.4. Guia do Armadilheiro — "Locais e Como Funciona"
- [x] Adicionar botão e modal/accordion acessível (`Dialog`/`Sheet` do `shadcn/ui` com título acessível) na aba do **Armadilheiro** (`VendorCatalog`) consumindo `vendors.trapper.info`
- [x] Exibir regras de funcionamento (estoque independente do Pearson, venda para evitar perda ao morrer, estoque compartilhado entre bancas e envio automático de peles lendárias perdidas)
- [x] Exibir a lista das 5 bancas do Armadilheiro no mapa (Saint Denis, Roanoke Ridge, Riggs Station, Big Valley e Tall Trees)

### 5.5. Critérios de Aceite da Fase 5
- [x] `npm run validate:data`, `npm test`, `npx tsc --noEmit`, `npm run lint` e `npm run build` passando sem erros
- [x] `IntroBanner` recolhe/reabre e persiste preferência no `localStorage` sem avisos de hidratação, em `pt`/`en` e nos temas Claro/Escuro
- [x] Modal/accordion do Armadilheiro renderiza todas as regras e os 5 locais corretamente em `pt`/`en` no mobile e desktop

---

## Fase 6 — Identidade Visual, SEO & Feedback

### 6.1. Identidade Visual e Rodapé Legal
- [ ] Criar logotipo em SVG (`src/app/icon.svg`) alinhado à identidade visual *Wheeler, Rawson & Co.*
- [ ] Criar imagem de compartilhamento social (`opengraph-image.png` ou rota `opengraph-image`) para pré-visualização em redes sociais e mensageiros
- [ ] Atualizar `SiteFooter` com aviso legal *fan-made* (sem vínculo com a Rockstar Games) e créditos/copyright com link para GitHub ou portfólio do autor (via `next-intl`)

### 6.2. SEO Técnico no App Router
- [ ] Implementar `generateMetadata` bilíngue (`pt-BR` / `en`) nas rotas de `[locale]` com `alternates` (`canonical` e `languages`), Open Graph e Twitter Cards
- [ ] Criar `src/app/sitemap.ts` listando todas as rotas públicas em `pt` e `en`
- [ ] Criar `src/app/robots.ts` definindo diretivas de rastreamento e URL do sitemap

### 6.3. Canal de Feedback Discreto
- [ ] Adicionar link discreto de feedback no rodapé/cabeçalho (`footer.feedback`) direcionando para o canal de reporte escolhido (ex.: GitHub Issues ou formulário)
- [ ] Adicionar botão discreto *"Reportar erro neste item"* no `MaterialDetailSheet` com contexto pré-preenchido do material (`id` e nome) para facilitar correções na base

### 6.4. Critérios de Aceite da Fase 6
- [ ] Metadados bilíngues, `icon.svg`, imagem Open Graph, `sitemap.xml` e `robots.txt` validados no build de produção
- [ ] Rodapé legal e fluxo de feedback funcionando em `pt`/`en` e nos temas Claro/Escuro sem poluir a interface

---

## Fase 7 — Deploy, Domínio & Apoio Comunitário

### 7.1. Deploy Inicial na Vercel e Validação em Produção
- [ ] Configurar projeto na Vercel com variável de URL pública (`NEXT_PUBLIC_SITE_URL`) e publicar a primeira versão em produção
- [ ] Validar responsividade (mobile e segundo monitor), performance (Lighthouse / Core Web Vitals), alternância de temas e idiomas em produção
- [ ] Submeter `sitemap.xml` e verificar indexação inicial no Google Search Console

### 7.2. Domínio Próprio
- [ ] Configurar domínio próprio na Vercel com registros DNS e certificado SSL/HTTPS ativos
- [ ] Atualizar `NEXT_PUBLIC_SITE_URL` para o domínio final e validar URLs canônicas, redirecionamentos e pré-visualização Open Graph

### 7.3. Apoio Voluntário Comunitário
- [ ] Adicionar botão discreto de apoio voluntário (**Buy Me a Coffee**) no rodapé/seção sobre usando `footer.support`, sem interferir na usabilidade das telas principais

### 7.4. Critérios de Aceite da Fase 7
- [ ] Site acessível no domínio próprio via HTTPS, indexado no Google Search Console e sem erros no console do navegador
- [ ] Link de apoio voluntário traduzido (`pt`/`en`) e legível em ambos os temas

---

## Fase 8 — Pós-Lançamento & Expansões Futuras

### 8.1. Monetização (Google AdSense — apenas após tráfego orgânico)
- [ ] Criar páginas estáticas traduzidas (`pt`/`en`) de **Política de Privacidade** e **Termos de Uso** com links no rodapé
- [ ] Implementar banner de consentimento de cookies (LGPD/GDPR) condicionando o carregamento de scripts de anúncios
- [ ] Integrar blocos manuais de anúncio com altura fixa (evitando CLS) via `next/script`, preservando a legibilidade no mobile e segundo monitor

### 8.2. Evoluções Opcionais
- [ ] Adicionar fotos próprias otimizadas (`.webp`) dos animais no `MaterialDetailSheet` com carregamento sob demanda e fallback limpo
- [ ] Configurar suporte a PWA (`src/app/manifest.ts` e ícones) para instalação rápida no celular
- [ ] Avaliar e planejar novos módulos de progresso do Modo História (ex.: desafios, colecionáveis ou sincronização opcional em nuvem)

### 8.3. Critérios de Aceite da Fase 8
- [ ] Conformidade com LGPD/GDPR e zero regressão relevante de CLS/performance caso a monetização seja ativada
- [ ] Evoluções opcionais preservando compatibilidade retroativa com o `localStorage` e backups `.json` existentes
