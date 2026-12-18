---
name: release-guide
description: >-
  Guia passo a passo e gera checklist, descrição de PR de release e Release Notes
  em Markdown (PT-BR) para lançar uma nova versão da branch dev para a main
  (bump de versão, branch release/vX.Y.Z, PR, tag anotada, GitHub Release e
  sincronização de volta para dev). Use sempre que o usuário pedir para preparar,
  revisar ou executar um lançamento de versão ou fechamento de milestone.
---

# Release Guide — The Best of the West

Esta skill padroniza o lançamento de versões (`dev` → `main`) seguindo SemVer, branches protegidas e histórico limpo entre `main` e `dev`.

## Regras de Segurança

- **Nunca** execute `git checkout`, `git commit`, `git tag`, `git merge`, `git push`, `npm version` ou `gh release create` automaticamente — apresente os comandos prontos para o usuário executar (ou execute somente passos explicitamente autorizados).
- **Nunca** commite bump de versão diretamente em `main` ou `dev` (ambas são branches protegidas); use uma branch `release/vX.Y.Z`.
- **Nunca** crie a tag antes do merge na `main` — a tag anotada deve apontar para o commit final em produção (`main`).
- **Prefira Merge commit** no PR `release/vX.Y.Z` → `main` (evite *Squash* ou *Rebase* entre `dev` e `main` para não gerar divergência de histórico).

## 1. Coleta de Contexto (somente leitura)

Antes de orientar o lançamento ou redigir Release Notes, execute na raiz do workspace:

```bash
git branch --show-current
git status --short
git tag --sort=-creatordate
git log --oneline <ultima-tag>..HEAD
git log dev..main --oneline
```

Confira também a versão atual em `package.json`.

## 2. Fluxo Padrão de Lançamento (`dev` → `main`)

### Etapa 1 — Pré-checagem na `dev`
1. Confirme que a árvore está limpa (`git status --short`), atualizada com `origin/dev` e sem commits faltantes da `main` (`git log dev..origin/main --oneline` vazio).
2. Execute a bateria completa de validação:
   ```bash
   npm run validate:data
   npm test
   npx tsc --noEmit
   npm run lint
   npm run build
   ```
3. Confirme se `README.md`, `docs/project-overview.md` e `docs/architecture.md` refletem as entregas da versão (use `/documentation-writer` se necessário).

### Etapa 2 — Branch de release e bump de versão
1. Crie a branch de release a partir da `dev` atualizada:
   ```bash
   git checkout dev
   git pull origin dev
   git checkout -b release/vX.Y.Z
   ```
2. Atualize **simultaneamente** `package.json` e `package-lock.json` sem criar tag prematura:
   ```bash
   npm version X.Y.Z --no-git-tag-version
   ```
3. Revise `git diff`, commite e envie a branch:
   ```bash
   git add package.json package-lock.json
   git commit -m "chore(release): prepara lançamento da versão X.Y.Z"
   git push -u origin release/vX.Y.Z
   ```

### Etapa 3 — Pull Request para `main`
1. Abra o PR no GitHub com base `main` ← compare `release/vX.Y.Z`.
   - **Título sugerido:** `chore(release): lançamento da versão X.Y.Z`
   - **Descrição:** resumo agrupado das entregas desde `<ultima-tag>` + checklist de validação.
2. Aguarde a validação dos checks (e preview da Vercel, se aplicável) e conclua usando **Create a merge commit** (sem squash/rebase).

### Etapa 4 — Tag anotada na `main`
Após o merge do PR na `main`, crie a tag anotada apontando para o commit de produção:

```bash
git checkout main
git pull origin main
git tag -a vX.Y.Z -m "Lançamento da versão X.Y.Z"
git push origin vX.Y.Z
```

### Etapa 5 — Release no GitHub e fechamento do Milestone
1. No GitHub, acesse **Releases → Draft a new release**:
   - **Tag:** selecione `vX.Y.Z`
   - **Title:** `vX.Y.Z`
   - **Description:** cole as Release Notes agrupadas por tema (opcionalmente inclua o link `Full Changelog: <ultima-tag>...vX.Y.Z`).
2. Publique a Release e feche o Milestone correspondente em **Issues → Milestones**.

### Etapa 6 — Sincronizar `dev` com `main` e limpar branch de release
Traga o merge commit e o bump de versão de volta para a `dev` para iniciar o próximo ciclo sem divergências:

```bash
git checkout dev
git pull origin dev
git merge main
git push origin dev
git branch -d release/vX.Y.Z
git push origin --delete release/vX.Y.Z
```

### Etapa 7 — Verificação pós-deploy
Abra o ambiente de produção (`/pt` e `/en`) após o deploy da Vercel concluir e faça um *smoke test* rápido (carregamento inicial, troca de idioma/tema, rotas `/catalog` e `/hunting-list`).
