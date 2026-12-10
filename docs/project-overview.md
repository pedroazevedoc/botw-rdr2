# Visão Geral do Projeto — The Best of the West

> Última atualização: 2026-12-10

## O que é

**The Best of the West** (`botw-rdr2`) é uma aplicação web client-side criada para ajudar jogadores de *Red Dead Redemption 2* (Modo História) a rastrear peles, carcaças, penas, chifres e itens únicos exigidos pelos três vendedores de fabricação do jogo:

- **Pearson:** bolsas (*Satchels*) e melhorias do acampamento.
- **Armadilheiro (*Trapper*):** trajes completos, peças avulsas e selas.
- **Receptador (*Fence*):** amuletos (*Trinkets*) e talismãs.

Todo o progresso do usuário reside no navegador (`localStorage`), sem backend, banco de dados ou autenticação no MVP.

## Estado atual da implementação

A base estrutural do projeto (**Fase 1**) está implementada no código:

- **Identidade visual e temas:** design system *Wheeler, Rawson & Co.* com **Tema Catálogo (claro)** e **Tema Noturno (escuro)** via `next-themes`, utilizando tipografia editorial (`Playfair Display` e `Source Sans 3`) e componentes `shadcn/ui`.
- **Internacionalização (PT-BR / EN):** roteamento com prefixo de idioma (`/pt` e `/en`) via `next-intl`, seletor de idioma no cabeçalho e dicionários em `messages/pt.json` e `messages/en.json`.
- **Layout responsivo:** cabeçalho com navegação desktop/mobile (`Sheet`), rodapé e páginas estruturais em `/[locale]`, `/[locale]/catalog` e `/[locale]/hunting-list`.
- **Contratos de domínio:** tipagem TypeScript estrita definida em `src/types/game.ts` cobrindo materiais, receitas, progresso por vendedor, Visão Reversa e backup `.json`.

## Ainda não implementado (próximas fases)

- Dados estáticos de materiais e receitas (`src/data/materials.json` e `src/data/recipes.json`).
- Store Zustand com persistência em `localStorage` e controle de hidratação.
- Cálculo da Lista de Caça Consolidada (Visão Reversa) e controles de progresso na UI.
- Busca bilíngue cruzada com Fuse.js, ficha rápida de caça e exportação/importação de backup `.json`.

## Documentos relacionados

- [Arquitetura](./architecture.md) — stack, camadas implementadas e decisões técnicas.
- [PRD](./PRD.md) — requisitos detalhados de produto e escopo do MVP.
- [Roadmap](./ROADMAP.md) — plano de execução por fases.
- [README](../README.md) — guia rápido de setup e comandos locais.
