# Testes de navegador

Use Node.js 22, PHP 8.4 com `pdo_sqlite` e as dependências do backend instaladas via Composer. A partir da raiz do repositório:

```sh
cd frontend
npm ci
npx playwright install chromium
cd ../backend
e2e_dir="$(mktemp -d)"
trap 'rm -rf "$e2e_dir"' EXIT
touch "$e2e_dir/database.sqlite"
export APP_ENV=testing DB_CONNECTION=sqlite DB_DATABASE="$e2e_dir/database.sqlite"
export DB_URL= CACHE_STORE=array SESSION_DRIVER=array QUEUE_CONNECTION=sync
export APP_KEY="$(php artisan key:generate --show)"
php artisan migrate --seed
cd ../frontend
npm run e2e
```

`npm run e2e:ui` abre o modo interativo da mesma suíte. O Playwright inicia o Laravel em `127.0.0.1:8010` e serve os builds de API e Pages nas portas `4175` e `4176`. Use `E2E_EXTERNAL_API=1` se já tiver iniciado uma API **de teste**, com SQLite isolado e o `DatabaseSeeder`, nessa porta. Os relatórios HTML, capturas de falha e traces ficam em `frontend/e2e/.artifacts/`.
