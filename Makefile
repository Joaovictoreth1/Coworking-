.PHONY: setup setup-native dev test e2e lint backend web mobile audit quality prod-build

setup:
	docker compose up -d --build --wait

dev:
	docker compose up --build

setup-native:
	cd backend && composer install && { test -f .env || cp .env.example .env; } && { grep -q '^APP_KEY=.' .env || php artisan key:generate; }
	cd frontend && npm ci

test:
	cd backend && APP_ENV=testing DB_CONNECTION=sqlite DB_DATABASE=:memory: DB_URL= php artisan test
	cd frontend && npm test

e2e:
	cd frontend && npm run e2e

lint:
	cd backend && vendor/bin/pint --test
	cd frontend && npm run lint && npm run typecheck

backend:
	cd backend && vendor/bin/pint --test
	cd backend && vendor/bin/phpstan analyse --memory-limit=512M --no-progress
	cd backend && php artisan test --coverage --min=90

web:
	cd frontend && npm run lint && npm run typecheck && npm test && npm run build

mobile:
	cd mobile && flutter analyze && flutter test

audit:
	cd backend && composer audit --locked
	cd frontend && npm audit --audit-level=moderate

quality: backend web mobile audit

prod-build:
	COWORKING_ENV_FILE=.env.production.example docker compose --env-file .env.production.example -f docker-compose.prod.yml config -q
	COWORKING_ENV_FILE=.env.production.example docker compose --env-file .env.production.example -f docker-compose.prod.yml build
