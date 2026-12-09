--- 
trigger: always_on
---

# Regras do Projeto — The Best of the West

Siga estas regras rigorosamente em todas as alterações de código, componentes e arquivos de dados deste repositório.

## 1. Stack e Arquitetura (Next.js 16 + TypeScript)
- Utilize **Next.js App Router** e priorize Server Components; use `'use client'` apenas em componentes que precisem de interatividade, estado ou hooks do navegador.
- Escreva **TypeScript estrito**. Nunca utilize `any`; defina interfaces e tipos explícitos em `src/types/`.
- Mantenha a lógica de negócio (como o cálculo da Lista de Caça Consolidada / Visão Reversa) em funções puras e testáveis dentro de `src/lib/`, separada dos componentes de UI.
- Não implemente backend, rotas de API para persistência, banco de dados ou autenticação durante o MVP. Todo o estado do usuário deve residir no cliente via `localStorage`.

## 2. Estado e Hidratação (Zustand)
- Gerencie o progresso do usuário exclusivamente via **Zustand** com middleware `persist`.
- **Prevenção de erro de hidratação:** Nunca renderize valores dependentes do `localStorage` diretamente na primeira renderização SSR sem tratar o estado de hidratação (`hasHydrated` ou fallback/skeleton consistente).
- Salve no `localStorage` apenas IDs e contadores numéricos (nunca duplique nomes, descrições ou traduções dos arquivos JSON dentro do estado persistido).

## 3. Internacionalização (i18n) e Busca Bilíngue
- **Zero texto hardcoded na UI:** Todo rótulo, botão, título, placeholder ou mensagem visível ao usuário deve vir dos arquivos de tradução do `next-intl` (`pt` e `en`).
- Todo conteúdo de dados do jogo (`materials.json`, `recipes.json`) deve obrigatoriamente usar objetos bilíngues no formato `{ "pt": "...", "en": "..." }`.
- A busca via **Fuse.js** deve sempre indexar simultaneamente `name.pt` e `name.en` (e aliases/animal, se existirem), garantindo busca bilíngue cruzada independentemente do idioma ativo.

## 4. Integridade dos Dados do Jogo
- Mantenha os dados normalizados por ID: receitas em `recipes.json` devem referenciar materiais exclusivamente via `materialId` existente em `materials.json`.
- Use IDs em `kebab-case` em inglês, estáveis e descritivos (ex.: `perfect-buck-pelt`, `legend-of-the-east-satchel`). Nunca altere um ID já publicado sem migração do estado salvo.

## 5. UI, Design System e Responsividade
- Construa a interface priorizando componentes do **`shadcn/ui`** e ícones do **`lucide-react`**, estilizados com tokens CSS/Tailwind do tema **Wheeler, Rawson & Co.**
- Toda nova tela ou componente deve funcionar perfeitamente tanto no **Tema Catálogo (Claro)** quanto no **Tema Noturno (Escuro)**, mantendo contraste legível.
- Projete pensando em uso **mobile-first** e **segundo monitor** (layout limpo, cliques rápidos para incrementar/marcar peles sem modais desnecessários).