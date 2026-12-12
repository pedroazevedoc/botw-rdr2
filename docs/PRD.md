# PRD — The Best of the West

## 1. Visão Geral
**The Best of the West** é uma aplicação web focada em ajudar jogadores de *Red Dead Redemption 2* (Modo História) a organizar, rastrear e gerenciar materiais de caça (peles, carcaças, penas, chifres e itens únicos) necessários para fabricação e melhorias com o **Pearson**, **Armadilheiro (Trapper)** e **Receptador (Fence)**.

O projeto nasce para substituir planilhas manuais e sites de interface confusa por uma experiência temática, intuitiva, rápida e bilíngue (PT-BR / EN).

---

## 2. Funcionalidades do MVP

### 2.1. Catálogo por Vendedor
Visualização e filtragem de todas as receitas/itens agrupados por personagem e categoria:
- **Pearson:** Bolsas (Satchels) e Melhorias do Acampamento.
- **Armadilheiro (Trapper):** Trajes completos e peças avulsas (chapéus, casacos, botas, selas, etc.).
- **Receptador (Fence):** Amuletos (Trinkets) e Talismãs.

### 2.2. Lista de Caça Consolidada (Visão Reversa)
Painel "O que caçar agora" que calcula automaticamente o total pendente de cada material somando todas as receitas ainda não fabricadas em todos os vendedores.
- Exemplo: Se o jogador precisa de 3 peles perfeitas de cervo para o Pearson e 4 para o Armadilheiro, o painel exibe **7 no total** e abate automaticamente conforme itens são marcados como entregues ou fabricados.

### 2.3. Controle de Status em 3 Níveis
Separação clara do estado de cada material:
1. **Falta caçar:** Ainda necessário para receitas pendentes.
2. **No inventário / cavalo:** Já coletado pelo jogador, mas ainda não entregue ao vendedor (sujeito a perda).
3. **Entregue / Doado:** Já vendido ao Armadilheiro, doado ao Pearson ou disponível no inventário seguro para fabricação.

### 2.4. Guia Rápido na Ficha do Material/Animal
Ao inspecionar um material, exibir informações práticas de caça:
- Qualidade exigida (ex.: 3 estrelas / Perfeita, Lendária ou Qualquer).
- Tipo de entrega (Apenas pele vs. Carcaça inteira).
- Arma e munição ideais para preservar a qualidade.
- Região principal do mapa onde encontrar o animal.

### 2.5. Internacionalização e Busca Bilíngue Cruzada
- Suporte inicial a **Português (PT-BR)** e **Inglês (EN)**, preparado para expansão futura.
- **Busca cruzada:** Independentemente do idioma ativo na interface, a barra de busca deve pesquisar simultaneamente nos nomes em português e em inglês (ex.: buscar `"Cougar"` com o site em PT-BR deve retornar **Suçuarana**), tolerando erros de digitação e ausência de acentos.

### 2.6. Persistência Local e Backup
- Salvamento automático e transparente no `localStorage`.
- Botões de **Exportar** e **Importar** progresso em formato `.json` para backup e transferência entre dispositivos (ex.: PC e celular).

### 2.7. Identidade Visual (Wheeler, Rawson & Co.)
- **Tema Catálogo (Claro):** Inspirado no catálogo *Wheeler, Rawson & Co.* e no diário de Arthur Morgan (papel envelhecido `#F4ECD8`, pergaminho `#FAF5E8`, tinta sépia/carvão `#241914`, destaques em vermelho rústico `#8B1E1E`, tipografia serifada/editorial).
- **Tema Noturno (Escuro):** Fundo marrom-carvão escuro (`#1A1512`) com texto creme suave (`#E8DCC8`), pensado para conforto visual em segundo monitor ou celular à noite.

---

## 3. Fora de Escopo (Atual)
- Autenticação, contas de usuário e banco de dados em nuvem (planejado apenas para expansão futura com Supabase).
- Paywalls, assinaturas pagas ou bloqueio de funcionalidades (o núcleo do site é 100% gratuito).
- Conteúdo de *Red Dead Online* (foco exclusivo no Modo História).
- Mapas interativos completos ou checklists de desafios/colecionáveis (expansão futura).

---

## 4. Stack Técnica
- **Framework:** Next.js 16 (App Router, geração estática sempre que possível)
- **Linguagem:** TypeScript (modo estrito)
- **Estilização & UI:** TailwindCSS + `shadcn/ui` + `lucide-react`
- **Estado & Persistência:** Zustand (com middleware `persist`)
- **Busca:** Fuse.js
- **i18n:** `next-intl`

---

## 5. Modelo de Dados (Conceitual)
Os dados do jogo são estáticos, versionados no repositório e separados em entidades relacionais por ID:
- `src/data/materials.json`: Cadastro único de cada material (`id`, `name: { pt, en }`, `animal`, `quality`, `deliveryType`, `recommendedWeapon`, `region`).
- `src/data/recipes.json`: Cadastro de cada item fabricável (`id`, `name: { pt, en }`, `vendor`, `category`, `price`, `ingredients: [{ materialId, quantity }]`).
- **Progresso (`localStorage`):** Armazena apenas IDs de receitas concluídas e contadores de materiais (`inInventory`, `delivered`) indexados por `materialId`, garantindo que atualizações de texto ou novos idiomas não quebrem o progresso salvo.

---

## 6. Fases de Entrega
1. **Fase 1 (Base):** Setup das libs, Design System (claro/escuro), i18n (`next-intl`) e layout responsivo.
2. **Fase 2 (Core):** Tipagem TypeScript, dados iniciais do **Pearson**, Store (Zustand) e cálculo da Visão Reversa.
3. **Fase 3 (Busca & UX):** Busca bilíngue cruzada (Fuse.js), ficha rápida do animal e filtros.
4. **Fase 4 (Expansão & Backup):** Inclusão dos dados do **Receptador** e **Armadilheiro** + Exportar/Importar JSON.

### Pós-MVP (Novas Fases) 
5. **Fase 5 (Validação de Dados & Conteúdo Explicativo):** 
- Criar script de validação (`scripts/validate-data.ts\`) para checar IDs únicos em `kebab-case`, integridade de `materialId` entre `recipes.json` e `materials.json`, e campos `{ pt, en }` obrigatórios. 
- Revisar e validar todos os materiais, receitas, quantidades e traduções (Pearson, Armadilheiro e Receptador). 
- Criar banner introdutório recolhível na página inicial (`IntroBanner`) explicando o objetivo do site, o foco no Modo História de RDR2 e os 3 status de caça (salvando preferência no `localStorage`). 
- Adicionar modal/accordion **"Locais e Como Funciona"** na aba do Armadilheiro (bancas no mapa, estoque compartilhado entre bancas e independente do Pearson, risco de perda no cavalo e peles lendárias perdidas).

6. **Fase 6 (Identidade Visual, SEO & Feedback):** 
- Adicionar logotipo em SVG (`src/app/icon.svg`), imagem de compartilhamento (`opengraph-image.png`) e rodapé com aviso legal (fan-made - copyright (informando alguma informação sobre mim, sendo um link pro github ou pro meu portfolio), sem vínculo com a Rockstar Games). 
- Configurar SEO técnico no App Router: `generateMetadata` bilíngue (`pt-BR` / `en`), `src/app/sitemap.ts` e `src/app/robots.ts`. 
- Implementar canal de Feedback discreto (link no rodapé/cabeçalho e botão *"Reportar erro neste item"* no `Sheet` do material). 

7. **Fase 7 (Deploy, Domínio & Apoio Comunitário):** 
- Realizar deploy inicial na Vercel e validar responsividade, performance e indexação no Google Search Console. 
- Configurar domínio próprio na Vercel. 
- Adicionar botão discreto de apoio voluntário (**Buy Me a Coffee** no rodapé/sobre). 

8. **Fase 8 (Pós-Lançamento & Expansões Futuras):** 
- **Monetização (Google AdSense — apenas após tráfego orgânico):** Criar páginas de Política de Privacidade e Termos de Uso, banner de consentimento de cookies (LGPD/GDPR) e blocos manuais com altura fixa via `next/script`. 
- **Evoluções opcionais:** Fotos próprias otimizadas (`.webp`) no `Sheet` dos animais, PWA (`manifest.ts`) e novos módulos de progresso do jogo.