---
trigger: always_on
---

# Padrões de Engenharia, SOLID e Boas Práticas

Aplique estas diretrizes continuamente em todo código escrito ou refatorado neste repositório.

## 1. Princípios SOLID e Clean Code
- **Single Responsibility (SRP):** Separe claramente camadas — dados estáticos em `src/data/`, regras de negócio puras em `src/lib/`, estado persistido em `src/store/`, configurações/constantes em `src/config/`, e apresentação/UI em `src/components/`. Evite componentes inchados que misturam cálculo de domínio, formatação e marcação.
- **Open/Closed e DRY:** Extraia componentes reutilizáveis (ex.: `PageHeader`, cards e controles de contador) e funções puras configuráveis em vez de duplicar blocos de UI ou lógica entre páginas.
- **Dependency Inversion e Pureza:** Funções de domínio em `src/lib/` (como o cálculo da Visão Reversa e validações) devem receber dados e estado como parâmetros explícitos, sem depender diretamente de hooks React, `localStorage` ou do store Zustand — garantindo testabilidade isolada.
- **Nomenclatura e Legibilidade:** Prefira nomes descritivos e semânticos em inglês para código (tipos, funções, variáveis e arquivos em `kebab-case`), funções curtas com retorno antecipado (*early return*) e zero "números mágicos" ou `any`.

## 2. Alinhamento com as Versões do Projeto
- **Next.js 16.5 (App Router + Turbopack + Cache Components):**
  - Priorize **Server Components**; restrinja `'use client'` às folhas interativas.
  - Use `src/proxy.ts` (não `middleware.ts`) para interceptação de rotas.
  - Use `next/root-params` para ler o segmento `[locale]` no servidor. Nunca use APIs depreciadas do `next-intl` (`requestLocale`, `setRequestLocale`).
- **React 19:**
  - Evite `useEffect` para derivar estado ou detectar montagem quando CSS (`dark:hidden` / `hidden dark:block`), `useMemo` ou `useSyncExternalStore` resolverem de forma mais limpa e sem warnings do ESLint.
  - Use `useTransition` em navegações/ações não bloqueantes quando apropriado.
- **TailwindCSS v4 + `shadcn/ui` (Base UI — estilo `base-nova`):**
  - Siga rigorosamente a skill `.agents/skills/shadcn`:
    - Use `render` + `nativeButton={false}` ao compor `Button` com `<Link>` ou elementos não-botão (nunca `asChild`, que é do Radix).
    - Use `data-icon="inline-start"` ou `data-icon="inline-end"` em ícones dentro de `Button` e não adicione classes manuais de tamanho (`h-4 w-4`) neles.
    - Prefira `size-*` em vez de `w-* h-*` para dimensões iguais, e `gap-*` em vez de `space-x-*`/`space-y-*`.
    - Prefira variantes nativas (`variant`, `size`) e tokens semânticos (`bg-card`, `text-muted-foreground`, `text-status-*`) em vez de cores cruas ou overrides manuais de `dark:`.
    - Todo `Sheet`/`Dialog` deve conter `SheetTitle`/`DialogTitle` acessível.
    - Após adicionar componentes via `npx shadcn@latest add`, revise os arquivos gerados e substitua qualquer `import { cn } from "cn"` por `import { cn } from "@/lib/utils"`.
- **Zustand v5 (`persist`):**
  - Mantenha seletores granulares para evitar re-renderizações desnecessárias.
  - Sempre proteja leituras persistidas na UI com `hasHydrated` + `Skeleton` consistente no SSR.
  - Garanta invariantes nas mutações (ex.: contadores nunca negativos, remoção de entradas zeradas quando apropriado).

## 3. Uso de Skills e Documentação Oficial das Bibliotecas
Antes de implementar, corrigir ou refatorar qualquer código que dependa de um framework ou biblioteca do projeto (ex.: Next.js, React, `shadcn/ui`, `next-intl`, Zustand, Fuse.js):
1. **Verifique skills disponíveis:** se já houver uma skill instalada para a ferramenta (ex.: `.agents/skills/shadcn`), leia e siga suas instruções rigorosamente. Se não houver, verifique se existe uma skill relevante apenas quando fizer sentido — nunca instale skills automaticamente sem aprovação.
2. **Consulte a versão exata instalada:** confira a versão em `package.json` e priorize a documentação empacotada (ex.: `node_modules/next/dist/docs/`) e as definições de tipo (`.d.ts`) da biblioteca instalada como fonte da verdade.
3. **Siga os padrões oficiais:** na ausência de skill local, consulte a documentação oficial da versão em uso antes de escrever código. Prefira sempre as APIs, opções e padrões recomendados pela própria biblioteca em vez de APIs legadas ou workarounds manuais.

## 4. Checklist de Validação Antes de Encerrar Entregas
Antes de concluir qualquer implementação ou correção de código, valide sempre o que for aplicável:
- `node --test src/lib/__tests__/*.test.ts` (testes unitários de domínio)
- `npx tsc --noEmit` (tipagem estrita)
- `npm run lint` (ESLint sem erros/avisos)
- `npm run build` (build de produção Next.js)