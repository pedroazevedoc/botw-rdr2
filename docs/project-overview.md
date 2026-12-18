# Visão Geral do Projeto — The Best of the West

> Última atualização: 2026-12-18

## O que é

**The Best of the West** (`botw-rdr2`) é uma aplicação web client-side criada para ajudar jogadores de *Red Dead Redemption 2* (Modo História) a rastrear peles, carcaças, penas, chifres e itens únicos exigidos pelos três vendedores de fabricação do jogo:

- **Pearson:** bolsas (*Satchels*) e melhorias do acampamento.
- **Armadilheiro (*Trapper*):** trajes completos, peças avulsas e selas.
- **Receptador (*Fence*):** amuletos (*Trinkets*) e talismãs.

Todo o progresso do usuário reside no navegador (`localStorage`), sem backend, banco de dados ou autenticação no MVP.

## Estado atual da implementação

A base estrutural (**Fase 1**), o núcleo com Visão Reversa (**Fase 2**), a busca bilíngue, filtros e ficha rápida (**Fase 3**), a expansão completa com backup local (**Fase 4**), a validação automatizada com conteúdo explicativo (**Fase 5**), a identidade visual/SEO/feedback (**Fase 6**) e a preparação de deploy com telemetria e apoio comunitário (**Fase 7**, parcial) estão implementados no código:

- **Identidade visual e temas:** design system *Wheeler, Rawson & Co.* com **Tema Catálogo (claro)** e **Tema Noturno (escuro)** via `@teispace/next-themes`, interface padronizada em `Source Sans 3` (mantendo `Playfair Display` apenas na marca), emblema `BrandMark`, ícones (`icon.svg`, `icon.tsx`, `apple-icon.tsx`), `manifest.ts` e componentes `shadcn/ui`.
- **Internacionalização (PT-BR / EN):** roteamento com prefixo de idioma (`/pt` e `/en`) via `next-intl`, seletor de idioma no cabeçalho e dicionários em `messages/pt.json` e `messages/en.json`.
- **Base completa e validação:** dados estáticos bilíngues em `src/data/` (**3 vendedores, 109 materiais e 165 receitas**: 24 do Pearson em 7 categorias, 18 do Receptador e 123 do Armadilheiro em 16 conjuntos + peças avulsas e selas), validados via `npm run validate:data` e `npm test` (48 testes em 9 arquivos de teste).
- **Progresso persistido, sincronização rápida e backup local:** store Zustand em `src/store/use-progress-store.ts` salvando apenas IDs e contadores em `localStorage` (com `hasHydrated`, entregas independentes por vendedor, consumo automático de estoque entregue ao fabricar receitas não-lendárias, teto de 1 unidade para materiais lendários e ações em lote), assistente em 3 passos `QuickSyncDialog` (Pearson, Animais Lendários e Armadilheiro, com *Desfazer* via `Toast` e atalho no `WelcomeDialog`, `HomeDashboard` e cabeçalho) e `BackupSheet` (`src/lib/backup.ts`) para exportar/importar `.json` com validação rigorosa.
- **Página inicial, Catálogo, Lista de Caça e conteúdo explicativo:** página inicial (`/[locale]`) com modal interativo de boas-vindas `WelcomeDialog` (exibido na primeira visita sem progresso salvo com acesso direto ao `QuickSyncDialog`, `BackupSheet` ou início do zero, reabrível por *"Como funciona"*), `HomeDashboard` (barra `<Progress />` global, 4 `MetricCard`s e cards interativos por vendedor), `HomeFeaturesSection` e `HomeContributeSection`; rotas `/[locale]/catalog` (alternância Grade/Tabela via `TanStack Table v9`, seções colapsáveis na grade via `CatalogSection`/`Collapsible` iniciando seções 100% concluídas minimizadas com expansão automática em busca e botão *Recolher/Expandir todas*, agrupamento por categoria/conjunto no Armadilheiro, ordenação, ações em lote por seção com auto-conclusão de pré-requisitos e guia `TrapperInfoSheet`) e `/[locale]/hunting-list` (Visão Reversa em Grade/Tabela com ordenação, paginação, menu de contexto e ações por vendedor, status em 3 níveis + filtro **Fabricado** com `CraftedMaterialCard`, `MetricCard` com ícones e popover explicativo, `QualityBadge` com 3 estrelas/coroa, exibição de notas, demanda não acumulativa e inferência automática de entrega de lendários).
- **Busca bilíngue, filtros, ergonomia e ficha rápida:** busca cruzada PT/EN via Fuse.js (tolerante a erros e acentos) com foco automático em desktop e atalhos de teclado (`/`, `Ctrl/Cmd+K` e `Esc`), filtros combináveis em `Sheet` reutilizável com badges removíveis, botão flutuante de voltar ao topo (`ScrollToTopButton`) e ficha rápida do material (`MaterialDetailSheet`) com guia de caça, controles de progresso, abas de receitas pendentes/fabricadas e link para reportar erro no item.
- **SEO, deploy, telemetria e comunidade:** `generateMetadata` bilíngue (`canonical`, `hreflang`, verificação do Google Search Console via `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, Open Graph e Twitter Cards), `opengraph-image.tsx`, `sitemap.ts`, `robots.ts`, deploy na Vercel com `@vercel/analytics` e `@vercel/speed-insights`, `.env.example`, rodapé *fan-made* com créditos, canal de feedback e botão opcional de apoio voluntário (`NEXT_PUBLIC_SUPPORT_URL`, também exibido na seção de contribuição da página inicial).

## Ainda não implementado (próximas fases)

- Submissão do `sitemap.xml` e verificação de indexação inicial no Google Search Console (Fase 7).
- Domínio próprio e evoluções pós-lançamento opcionais: monetização após tráfego orgânico, fotos otimizadas `.webp` e novos módulos de progresso (Fase 8).

## Documentos relacionados

- [Arquitetura](./architecture.md) — stack, camadas implementadas e decisões técnicas.
- [PRD](./PRD.md) — requisitos detalhados de produto e escopo do MVP.
- [Roadmap](./ROADMAP.md) — plano de execução por fases.
- [README](../README.md) — guia rápido de setup e comandos locais.
