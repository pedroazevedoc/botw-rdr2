# Visão Geral do Projeto — The Best of the West

> Última atualização: 2026-12-11

## O que é

**The Best of the West** (`botw-rdr2`) é uma aplicação web client-side criada para ajudar jogadores de *Red Dead Redemption 2* (Modo História) a rastrear peles, carcaças, penas, chifres e itens únicos exigidos pelos três vendedores de fabricação do jogo:

- **Pearson:** bolsas (*Satchels*) e melhorias do acampamento.
- **Armadilheiro (*Trapper*):** trajes completos, peças avulsas e selas.
- **Receptador (*Fence*):** amuletos (*Trinkets*) e talismãs.

Todo o progresso do usuário reside no navegador (`localStorage`), sem backend, banco de dados ou autenticação no MVP.

## Estado atual da implementação

A base estrutural (**Fase 1**), o núcleo com dados do **Pearson** (**Fase 2**) e os recursos de busca, filtros e ficha rápida (**Fase 3**) estão implementados no código:

- **Identidade visual e temas:** design system *Wheeler, Rawson & Co.* com **Tema Catálogo (claro)** e **Tema Noturno (escuro)** via `@teispace/next-themes`, utilizando tipografia editorial (`Playfair Display` e `Source Sans 3`) e componentes `shadcn/ui`.
- **Internacionalização (PT-BR / EN):** roteamento com prefixo de idioma (`/pt` e `/en`) via `next-intl`, seletor de idioma no cabeçalho e dicionários em `messages/pt.json` e `messages/en.json`.
- **Dados do Pearson e validação:** dados estáticos bilíngues em `src/data/` (3 vendedores, 28 materiais e 24 receitas do Pearson), validados por funções puras e testes unitários (`npm test`).
- **Progresso persistido (Zustand):** store em `src/store/use-progress-store.ts` salvando apenas IDs e contadores em `localStorage`, com entregas independentes por vendedor e controle de hidratação (`hasHydrated`).
- **Catálogo e Lista de Caça Consolidada:** rotas funcionais `/[locale]/catalog` e `/[locale]/hunting-list` com cálculo puro da Visão Reversa, status em 3 níveis, ordenação estável dos cards e controles rápidos de inventário/entrega.
- **Busca bilíngue, filtros e ficha rápida:** busca cruzada PT/EN via Fuse.js (tolerante a erros e acentos), filtros combináveis em `Sheet` reutilizável com badges removíveis e ficha rápida do material (`MaterialDetailSheet`) com guia de caça, controles de progresso e receitas pendentes.

## Ainda não implementado (próxima fase)

- Expansão do catálogo de dados para **Receptador (Fence)** e **Armadilheiro (Trapper)** (Fase 4).
- Exportação e importação de backup do progresso em `.json` (Fase 4).

## Documentos relacionados

- [Arquitetura](./architecture.md) — stack, camadas implementadas e decisões técnicas.
- [PRD](./PRD.md) — requisitos detalhados de produto e escopo do MVP.
- [Roadmap](./ROADMAP.md) — plano de execução por fases.
- [README](../README.md) — guia rápido de setup e comandos locais.
