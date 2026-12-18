# The Best of the West

Aplicação web voltada para jogadores de *Red Dead Redemption 2* (Modo História) organizarem e acompanharem materiais de caça necessários para fabricação e melhorias com **Pearson**, **Armadilheiro (Trapper)** e **Receptador (Fence)**.

## Stack Principal

- **Framework:** Next.js 16 (App Router) + React 19
- **Linguagem:** TypeScript (modo estrito)
- **UI & Estilização:** Tailwind CSS 4 + `shadcn/ui` (`base-nova` / `@base-ui/react`) + `lucide-react` + `@teispace/next-themes`
- **Internacionalização:** `next-intl` (`pt` e `en`)
- **Estado & Persistência:** Zustand 5 (`persist` via `localStorage`)
- **Busca Bilíngue & Tabelas:** Fuse.js 7 e TanStack Table v9 (`@tanstack/react-table`)

## Pré-requisitos

- Node.js 20+
- npm

## Como executar localmente

```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000) (redireciona automaticamente para `/pt` ou `/en` conforme o locale).

### Variáveis de ambiente opcionais (`.env.example`)

- `NEXT_PUBLIC_SITE_URL`: URL pública usada em tags canônicas, `sitemap.xml`, `robots.txt` e Open Graph (padrão: `https://botw-rdr2.vercel.app`).
- `NEXT_PUBLIC_SUPPORT_URL`: URL de apoio voluntário (ex.: Buy Me a Coffee); quando definida, exibe o botão discreto no rodapé e na seção de contribuição da página inicial.
- `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`: token de verificação do Google Search Console (meta tag).

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o ambiente de desenvolvimento (`next dev`) |
| `npm run build` | Gera o build de produção (`next build`) |
| `npm run start` | Executa o servidor de produção (`next start`) |
| `npm run lint` | Executa a verificação de lint (`eslint`) |
| `npm test` | Executa os testes unitários nativos (`node --test src/lib/__tests__/*.test.ts`) |
| `npm run validate:data` | Valida integridade referencial, traduções bilíngues e higiene da base em `src/data/` (`node scripts/validate-data.ts`) |

## Estrutura principal

```text
├── .env.example           # Modelo de variáveis de ambiente opcionais
├── docs/                  # Documentação técnica e de produto
├── messages/              # Traduções da interface (pt.json, en.json)
├── scripts/               # Scripts utilitários (validate-data.ts)
└── src/
    ├── app/               # Rotas App Router ([locale]/, /catalog, /hunting-list), SEO (sitemap, robots, opengraph-image), ícones e manifest
    ├── components/        # Layout, providers, shadcn/ui, shared e módulos de domínio (home, catalog, hunting-list)
    ├── config/            # Configuração de navegação, links do projeto e URL pública (navigation.ts, site.ts)
    ├── data/              # Dados estáticos bilíngues (vendors.json, materials.json, recipes.json)
    ├── hooks/             # Hooks compartilhados no cliente (use-view-mode.ts)
    ├── i18n/              # Roteamento, navegação e request config do next-intl
    ├── lib/               # Utilitários, validação, dashboard inicial, Visão Reversa, sincronização rápida, busca bilíngue, filtros, ordenação, tabelas, backup, metadados e testes unitários
    ├── store/             # Store Zustand persistido em localStorage (use-progress-store.ts)
    ├── types/             # Tipagem central de domínio e estado (game.ts)
    └── proxy.ts           # Proxy de detecção e redirecionamento de locale
```

## Documentação

- [Visão Geral do Projeto](docs/project-overview.md) — resumo do produto e estado atual da implementação.
- [Arquitetura](docs/architecture.md) — stack, camadas, decisões técnicas e contratos de domínio.
- [PRD](docs/PRD.md) — requisitos e escopo completo do MVP.
- [Roadmap](docs/ROADMAP.md) — fases de entrega e progresso.

## Segurança e Licença

- **Segurança:** para reportar vulnerabilidades de forma privada, consulte [SECURITY.md](SECURITY.md).
- **Licença:** o código-fonte deste projeto está licenciado sob a [MIT License](LICENSE).
- **Aviso legal:** projeto independente feito por fã para *Red Dead Redemption 2*, sem vínculo oficial com a Rockstar Games ou Take-Two Interactive.
