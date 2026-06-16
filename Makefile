.DEFAULT_GOAL := help
COMPOSE := docker compose
PNPM := pnpm

.PHONY: help install env up down stop ps logs reset-infra dev api web build lint migrate migrate-revert seed clean

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

install: ## Install workspace dependencies
	$(PNPM) install

env: ## Create local env files from examples
	@[ -f .env ] || cp .env.example .env
	@[ -f apps/api/.env ] || cp apps/api/.env.example apps/api/.env
	@[ -f apps/web/.env.local ] || cp apps/web/.env.example apps/web/.env.local
	@echo "Env files ready (edit AUTH_KEYCLOAK_SECRET in apps/web/.env.local)."

up: ## Start infrastructure (Postgres, Redis, MinIO, Keycloak)
	$(COMPOSE) up -d

down: ## Stop & remove infra containers (keeps volumes)
	$(COMPOSE) down

stop: ## Pause infra containers
	$(COMPOSE) stop

ps: ## Show infrastructure status
	$(COMPOSE) ps

logs: ## Tail infrastructure logs
	$(COMPOSE) logs -f

reset-infra: ## DANGER: remove infra AND volumes (wipes all data)
	$(COMPOSE) down -v

dev: ## Run both apps in dev mode (turbo)
	$(PNPM) dev

api: ## Run the API only (:3333)
	$(PNPM) --filter api start:dev

web: ## Run the web app only (:3000)
	$(PNPM) --filter web dev

build: ## Build both apps
	$(PNPM) build

lint: ## Lint both apps
	$(PNPM) lint

migrate: ## Apply database migrations
	$(PNPM) --filter api migration:run

migrate-revert: ## Revert the last migration
	$(PNPM) --filter api migration:revert

seed: ## Populate demo data (re-runnable; resets tables)
	$(PNPM) --filter api seed

clean: ## Remove node_modules, dist, .next, .turbo
	rm -rf node_modules apps/*/node_modules apps/*/dist apps/web/.next .turbo
