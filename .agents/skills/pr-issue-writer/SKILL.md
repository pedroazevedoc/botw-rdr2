---
name: pr-issue-writer
description: >-
  Gera títulos e descrições prontas em Markdown (PT-BR) para Issues e Pull Requests
  a partir dos commits e arquivos modificados na branch atual (comparada à branch dev).
  Use sempre que o usuário pedir sugestão de título/descrição de Issue, Pull Request
  ou resumo de entrega da branch.
---

# PR & Issue Writer — The Best of the West

Esta skill padroniza a geração de **Issues** e **Pull Requests** em português, prontos para copiar e colar no GitHub, sempre baseados no histórico real do repositório.

## 1. Coleta de Contexto (obrigatória antes de redigir)

Execute os comandos de inspeção somente leitura na raiz do workspace:

```bash
git branch --show-current
git log dev..HEAD --oneline
git diff --stat dev..HEAD
git status --short
```

Regras de análise:
- Baseie o texto **exclusivamente** nos commits e arquivos reais da branch (`dev..HEAD`) — nunca invente alterações ou testes não executados.
- Se houver arquivos em `src/` alterados mas nenhum arquivo de documentação (`README.md`, `docs/`) no diff, inclua uma observação breve ao final sugerindo sincronizar a documentação (via skill `documentation-writer`) caso a mudança altere funcionalidades ou arquitetura.
- Nunca execute `git commit`, `git checkout`, `git push` ou `gh pr create` automaticamente — apenas entregue o Markdown pronto.

## 2. Formato da Issue

- **Título:** prefixo semântico entre colchetes + descrição objetiva em português.
  - Prefixos comuns: `[Feat]`, `[UX]`, `[UI]`, `[Bug]`, `[Refactor]`, `[Docs]`.
  - Exemplo: `[UX] Adicionar visualização alternativa em tabela (DataTable) na Lista de Caça e no Catálogo`
- **Descrição (para issue criada após/junto à entrega):**
  - `## Contexto` (ou `## Descrição do problema` em bugs)
  - `## Objetivo` (ou `## Comportamento esperado` em bugs)
  - `## Requisitos` (checklist `- [x] ...` cobrindo o que foi entregue)
- **Se o usuário pedir para detalhar uma issue futura (antes da implementação):** siga as seções de `docs/TEMPLATE.md` (*Contexto*, *Proposta de Solução*, *Debates a serem considerados*, *Funcionalidades adicionais*, *Boas práticas de desenvolvimento*, *Considerações finais*, *Dúvidas e sugestões*).

## 3. Formato do Pull Request

- **Título:** padrão Conventional Commits em português, iniciando com minúscula após `:`, sem ponto final.
  - Exemplo: `feat(ui): adiciona visualização em tabela (DataTable) na Lista de Caça e Catálogo`
- **Descrição (em bloco Markdown pronto para copiar):**
  - `## Resumo` (2–3 frases diretas + `> Closes #<numero-da-issue>` ou `> Closes #N` se o número da issue for conhecido)
  - `## O que foi feito` (agrupado por tema/camada em subseções numeradas `### 1. ...`, citando arquivos-chave)
  - `## Arquivos alterados` (opcional se o diff for pequeno; para diffs grandes, agrupar por categoria)
  - `## Como testar` (passos numerados práticos cobrindo desktop, mobile, temas Claro/Escuro e idiomas PT/EN quando aplicável)
  - `## Checklist de verificação` (refletindo apenas os comandos efetivamente validados na sessão, como `node --test src/lib/__tests__/*.test.ts`, `npx tsc --noEmit`, `npm run lint` e `npm run build`)
