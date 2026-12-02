# Testes de navegador

Use Node.js 22, PHP 8.4 com `pdo_sqlite` e as dependências do backend instaladas via Composer. A partir da raiz do repositório:

```sh
cd frontend
npm ci
npx playwright install chromium
npm run e2e
```

`npm run e2e:ui` abre o modo interativo da mesma suíte. O Playwright cria um SQLite temporário, executa `migrate:fresh --seed` e inicia o Laravel em `127.0.0.1:8010`, sem usar o banco do ambiente de desenvolvimento. Os builds de API e Pages são servidos nas portas `4175` e `4176`. Os relatórios HTML, capturas de falha e traces ficam em `frontend/e2e/.artifacts/`.
