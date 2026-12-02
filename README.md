# Coworking Brasil

Encontre coworkings, salas de reunião e outros espaços de trabalho. Na aplicação conectada à API, você pode consultar horários e preços, reservar, cancelar e acompanhar seu histórico. Os espaços de referência do catálogo não recebem reservas pela plataforma: confirme disponibilidade e condições com o próprio local.

## Qual versão abrir?

| Versão | Onde acessar | O que funciona |
| --- | --- | --- |
| **Aplicação com API** | [Desenvolvimento local](#inicio-rapido) ou seu domínio Docker | Catálogo, disponibilidade, orçamento, login, reservas, favoritos, avaliações e gestão. |
| **GitHub Pages** | [Abrir a versão estática](https://joaovictoreth1.github.io/Coworking-/) | Interface React com dados incluídos no build. Não exige backend; não oferece login ou reservas reais. |
| **HTML autônomo** | [Abrir no Pages](https://joaovictoreth1.github.io/Coworking-/catalogo.html) · [Código-fonte](frontend/public/catalogo.html) | Salve como `catalogo.html` e abra com dois cliques. Catálogo, comparação e simulações locais sem servidor. Mapas e links externos precisam de internet. |

### Funcionalidades

- Busca e filtros de cidade, capacidade, preço, comodidades e dias de locação, quando há dados.
- Agenda com horários livres e ocupados, retomada após login e orçamento calculado pela API. O backend impede reservas em conflito, inclusive entre os contratos `Booking` e `Reservation`.
- Histórico, comprovante e cancelamento; gestão de espaços e, para administradores, métricas de reservas ativas e de ocupação.
- Catálogo de referência do Brasil, com fontes e créditos nas fichas. Fotos ilustrativas não comprovam a estrutura do local.

## Arquitetura

```mermaid
flowchart LR
    Browser[Navegador] -->|React / TypeScript em dev| Vite[Vite]
    Browser -->|REST em dev| API[Laravel / PHP]
    Browser -->|React e REST em produção| Caddy[Caddy]
    Caddy -->|Proxy REST /api| API
    Mobile[Flutter / Dart] -->|REST / JSON| API
    API --> DB[(MySQL no Docker / SQLite local)]
    API -. produção .-> Redis[(Redis)]
    Browser --> Pages[GitHub Pages: React com dados estáticos]
    Browser --> HTML[catalogo.html: dados e lógica no arquivo]
```

## Início rápido

**Pré-requisitos:** Git, Docker com Compose v2 e, para os atalhos, GNU Make. PHP, Node e Flutter não são necessários no host para abrir a aplicação com Docker.

```bash
git clone https://github.com/Joaovictoreth1/Coworking-.git
cd Coworking-
make setup
# Sem Make: docker compose up -d --build --wait
```

O Compose instala as dependências, cria a chave local, aplica migrations e carrega dois conjuntos de dados: espaços e contas fictícios em endereços brasileiros (`DatabaseSeeder`) e fichas de referência de São Paulo (`CatalogEnrichmentSeeder`). Os dados persistem no volume MySQL. As contas abaixo são **exclusivas de desenvolvimento**; o seeder de demonstração é bloqueado em produção.

| Acesso | Endereço ou credencial |
| --- | --- |
| Aplicação web | <http://localhost:5173/> |
| API, catálogo e liveness | <http://localhost:8000/api/spaces> · <http://localhost:8000/up> |
| Administrador | `admin@teste.com` |
| Clientes | `ana@teste.com`, `bruno@teste.com`, `carla@teste.com` |
| Senha local das quatro contas | `12345678` |

`make dev` inicia os mesmos serviços no primeiro plano. Use `docker compose logs -f backend frontend` para acompanhar a inicialização e `docker compose down` para parar sem apagar o banco. Opcionalmente, `docker compose --profile tools up -d` habilita o phpMyAdmin em <http://localhost:8081/>. Se alguma porta estiver ocupada, copie [`.env.example`](.env.example) para `.env` **na raiz** e altere a porta correspondente.

### Sem Docker

Use PHP 8.4 com PDO SQLite, BCMath, Intl e Zip, Composer 2 e Node 22 (**22.13+**). O setup nativo instala dependências e prepara a chave; a primeira execução da aplicação também precisa do banco e dos seeders:

```bash
make setup-native
(cd backend && touch database/database.sqlite && php artisan migrate --seed && php artisan db:seed --class=CatalogEnrichmentSeeder && php artisan storage:link)
```

Depois, rode `cd backend && php artisan serve` e `cd frontend && npm run dev` **em terminais separados**. Para o app móvel, instale Flutter 3.50.1; a partir de `mobile/`, rode `flutter pub get` e `flutter run`. Veja [mobile/README.md](mobile/README.md) para as opções de emulador e dispositivo.

## Variáveis de ambiente

Copie apenas os exemplos necessários. Nunca faça commit das cópias preenchidas. As variáveis `VITE_*` usadas pelo frontend são públicas; não coloque chaves privadas nelas.

| Arquivo / variável | Uso |
| --- | --- |
| [`.env.example`](.env.example) → `.env` na raiz | Opcional. `COWORKING_API_PORT`, `COWORKING_WEB_PORT` e `COWORKING_PMA_PORT` configuram as portas locais. `DB_DATABASE` e `DB_PASSWORD` configuram o MySQL local; mudanças não reconfiguram um volume existente. |
| [`backend/.env.example`](backend/.env.example) → `backend/.env` | `APP_ENV`, `APP_DEBUG`, `APP_URL` e `APP_KEY` controlam ambiente, diagnóstico, URL e criptografia. Gere e preserve a chave do ambiente. |
| Backend: `DB_CONNECTION`, `DB_DATABASE`, `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD` | SQLite por padrão na execução nativa. O Compose local fornece a configuração MySQL dentro do container. |
| Backend: `COWORKING_TIMEZONE`, `CORS_ALLOWED_ORIGINS`, `TRUSTED_PROXIES` | Fuso padrão para horários sem offset (os instantes são persistidos em UTC), origens HTTP(S) exatas do frontend e IPs/CIDRs dos proxies confiáveis. Em produção, use HTTPS e não use curingas. |
| Backend: `CACHE_STORE`, `SESSION_DRIVER`, `QUEUE_CONNECTION`, `REDIS_*`, `MAIL_*`, `AWS_*` | Drivers e configurações dos serviços opcionais; consulte os comentários no exemplo. O login da API usa token Bearer, não a sessão interna do Laravel. |
| [`frontend/.env.example`](frontend/.env.example) → `frontend/.env` | `VITE_API_URL` termina em `/api` sem barra final. `VITE_STATIC_DATA=true` seleciona o catálogo estático. Passe `VITE_BASE_PATH` no ambiente do processo do Vite (por exemplo, `/Coworking-/`). |
| [`.env.production.example`](.env.production.example) → `.env.production` | `SITE_ADDRESS`, `HTTP_PORT` e `HTTPS_PORT` configuram o Caddy. Configure URL HTTPS, chave, senhas MySQL distintas, rede/IP do proxy e origens. `RUN_MIGRATIONS` controla migrations no startup; `COWORKING_ENV_FILE` altera o arquivo injetado no container. |
| Flutter: `API_URL` | Passe `--dart-define=API_URL=https://seu-dominio.example/api`; o padrão do emulador Android é `http://10.0.2.2:8000/api`. |

## Testes e qualidade

Com os pré-requisitos nativos e `make setup-native` executado:

| Comando | O que executa |
| --- | --- |
| `make test` | PHPUnit (SQLite em memória) e Vitest. |
| `make lint` | Pint, ESLint e TypeScript. |
| `make e2e` | Chromium headless, API Laravel com SQLite descartável e smokes de Pages/HTML. |
| `make quality` | Gate completo local: Pint, Larastan, backend com cobertura, frontend, Flutter e auditorias. Requer Flutter e PCOV ou Xdebug no modo coverage. |
| `make prod-build` | Valida a configuração e compila as duas imagens Docker de produção sem iniciar serviços. |

Antes do primeiro E2E, rode `cd frontend && npx playwright install chromium` (use `--with-deps` se faltarem bibliotecas no Linux). O E2E ocupa `8010`, `4175` e `4176` e não usa o banco de desenvolvimento. Veja [frontend/e2e/README.md](frontend/e2e/README.md) para modo interativo e relatórios.

A CI também roda PHPUnit com MySQL para exercitar o bloqueio de reservas concorrentes; esses cenários são ignorados no SQLite. Para repeti-los localmente, aponte `php artisan test` para um banco **dedicado a testes** com `DB_CONNECTION=mysql` e as variáveis de conexão corretas. O PHPUnit recria o esquema. O gate de cobertura exige 90% de linhas em `backend/app/Services`.

## Publicação

### GitHub Pages

Configure **Settings → Pages → Source → GitHub Actions**. O [workflow de Pages](.github/workflows/pages.yml) roda em pushes para `main` ou por execução manual. Ele usa `VITE_STATIC_DATA=true` e `VITE_BASE_PATH=/Coworking-/`; ajuste o caminho se mudar o nome do repositório. Para conferir o build local:

```bash
cd frontend
VITE_STATIC_DATA=true VITE_BASE_PATH=/Coworking-/ npm run build
VITE_BASE_PATH=/Coworking-/ npm run preview
```

O Vite copia `frontend/public/catalogo.html` sem processá-lo. O resultado fica em `frontend/dist/catalogo.html` e é publicado ao lado da SPA.

### Docker com API

Siga o [guia de produção](DEPLOY.md): copie o exemplo para `.env.production`, configure domínio HTTPS e segredos, gere a chave com Artisan, suba `docker-compose.prod.yml` e crie o primeiro administrador com `coworking:create-admin`. **Não use a stack local nem as credenciais de demonstração em produção.** Só o Caddy publica portas; a API Laravel, o MySQL e o Redis ficam na rede interna.

## API: pontos de entrada

| Método e rota | Uso |
| --- | --- |
| `POST /api/auth/login` | Login; envia o token Bearer para as chamadas autenticadas. |
| `GET /api/spaces`, `GET /api/spaces/{id}` | Catálogo e ficha. |
| `GET /api/spaces/{id}/availability?date=AAAA-MM-DD` | Intervalos de disponibilidade. |
| `POST /api/spaces/{id}/bookings/preview` | Orçamento sem criar reserva. |
| `POST /api/spaces/{id}/bookings`, `GET /api/bookings`, `POST /api/bookings/{id}/cancel` | Fluxo autenticado de reserva. |
| `GET /api/admin/metrics` | Métricas para administradores. |

Na web, o token fica na sessão da aba (`sessionStorage`) e continua acessível ao JavaScript. A política CSP da entrada React no Caddy é somente de relatório; ela não bloqueia recursos nem se aplica ao catálogo autônomo.

## Licença

Distribuído sob a licença MIT.
