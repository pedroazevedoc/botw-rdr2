# Política de Segurança / Security Policy

[Português (BR)](#português-br) · [English](#english)

---

## Português (BR)

### Versões Suportadas

Mantemos correções de segurança para a versão atualmente publicada em produção (`main`):

| Versão / Branch | Suportada |
| --- | --- |
| `main` (`0.1.x` — produção atual) | ✅ Sim |
| Versões anteriores | ❌ Não |

### Como Reportar uma Vulnerabilidade

**Não abra uma Issue pública** para reportar falhas de segurança.

Utilize o canal privado oficial do GitHub (**Private Vulnerability Reporting**):

- **Reportar vulnerabilidade:** https://github.com/pedroazevedoc/botw-rdr2/security/advisories/new

Ao enviar o reporte, inclua sempre que possível:
- Descrição clara do problema e do impacto potencial;
- Passos para reproduzir (ou prova de conceito);
- Navegador/ambiente afetado e sugestões de correção, se houver.

### Prazo e Divulgação

- **Confirmação inicial:** em até **7 dias** após o recebimento do reporte.
- **Divulgação coordenada:** pedimos que aguarde a publicação da correção antes de divulgar detalhes publicamente.

### Escopo de Segurança do Projeto

*The Best of the West* é uma aplicação web **100% client-side**, sem backend de persistência, autenticação, banco de dados ou coleta de dados pessoais sensíveis. Todo o progresso do jogador fica armazenado localmente no `localStorage` do navegador.

- **Dentro do escopo:**
  - Vulnerabilidades de XSS ou injeção de conteúdo (incluindo importação de backup `.json`);
  - Manipulação indevida de rotas/redirecionamentos (`[locale]`, `proxy.ts`);
  - Vulnerabilidades críticas em dependências do projeto (`npm`);
  - Exposição indevida de configurações ou cabeçalhos inseguros.
- **Fora do escopo:**
  - Erros em dados do jogo (nomes de animais, receitas, quantidades ou traduções) — para isso, abra uma [Issue normal](https://github.com/pedroazevedoc/botw-rdr2/issues/new);
  - Perda de progresso causada por limpeza manual do `localStorage` do navegador.

---

## English

### Supported Versions

Security updates are provided for the version currently deployed in production (`main`):

| Version / Branch | Supported |
| --- | --- |
| `main` (`0.1.x` — current production) | ✅ Yes |
| Older versions | ❌ No |

### Reporting a Vulnerability

Please **do not open a public GitHub Issue** for security vulnerabilities.

Instead, report vulnerabilities privately through **GitHub Private Vulnerability Reporting**:

- **Submit a private report:** https://github.com/pedroazevedoc/botw-rdr2/security/advisories/new

Please include as much of the following as possible:
- A clear description of the vulnerability and its potential impact;
- Steps to reproduce (or a minimal proof of concept);
- Affected browser/environment and any suggested remediation.

### Response Timeline & Disclosure

- **Initial acknowledgment:** within **7 days** of receiving the report.
- **Coordinated disclosure:** please allow time for a fix to be released before disclosing details publicly.

### Project Security Scope

*The Best of the West* is a **100% client-side** web application with no persistence backend, user authentication, database, or sensitive personal data collection. All user progress is stored locally in the browser's `localStorage`.

- **In scope:**
  - XSS or content injection vulnerabilities (including `.json` backup import handling);
  - Unsafe route/redirect handling (`[locale]`, `proxy.ts`);
  - Critical vulnerabilities in project dependencies (`npm`);
  - Misconfigured security headers or unintended exposure of configuration values.
- **Out of scope:**
  - In-game data inaccuracies (animal names, recipes, quantities, or translations) — please open a regular [GitHub Issue](https://github.com/pedroazevedoc/botw-rdr2/issues/new);
  - Progress loss caused by manually clearing browser `localStorage`.
