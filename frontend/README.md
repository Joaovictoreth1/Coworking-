# Frontend web do Coworking Brasil

A interface usa React, TypeScript e Vite. A página inicial, os filtros e o mapa
ficam em `src/pages/` e `src/components/`; as consultas à API ficam em `src/lib/`.

## Desenvolvimento local

Use uma versão atualizada da série 22 do Node.js (como na CI) e npm.
A partir deste diretório, instale as versões do lockfile e inicie o Vite:

```bash
npm ci
npm run dev
```

Abra [http://localhost:5173](http://localhost:5173). Para usar login, cadastro
e reservas, inicie também o [backend Laravel](../README.md#1-backend-laravel).
Por padrão, o frontend chama `http://localhost:8000/api`. Para apontar
para outro endereço, copie [.env.example](.env.example) para `.env.local`
e ajuste `VITE_API_URL`. O backend precisa autorizar a origem usada pelo
Vite em `CORS_ALLOWED_ORIGINS` (por exemplo, `http://localhost:5173`).

## Catálogo sem backend

Execute `VITE_STATIC_DATA=true npm run dev` para navegar com dados locais.
Nesse modo, login, cadastro e reservas reais não estão disponíveis. O GitHub
Pages publica esse modo com `VITE_BASE_PATH=/Coworking-/`.

Também é possível abrir [catalogo.html](public/catalogo.html) ou a
[versão compacta](public/catalogo-compacto.html) diretamente no navegador,
sem Vite. Os dois arquivos são independentes da interface React; fotos
remotas e links externos requerem acesso à internet.

## Verificação

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

O build gera `dist/`; use `npm run preview` para servi-lo localmente.
O Docker de produção usa a API na mesma origem (`/api`); veja o
[guia de deploy](../DEPLOY.md).
