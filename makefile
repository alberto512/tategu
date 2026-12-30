.DEFAULT_GOAL := help

.PHONY: help install up dev down logs format docs look verify test

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-10s\033[0m %s\n", $$1, $$2}'

install: ## Install the dependencies on this machine
	pnpm install --frozen-lockfile

# Created again each time: the dependencies are installed when it starts.
up: ## See the catalogue at http://127.0.0.1:47910, as fast as it is when it is published
	docker compose up --build --force-recreate --detach --wait
	@echo 'http://127.0.0.1:47910'

dev: ## The same, and it changes while you work. It is slower
	MODE=dev docker compose up --build --force-recreate --detach --wait
	@echo 'http://127.0.0.1:47910'

down: ## Stop the catalogue
	docker compose down

logs: ## Follow the catalogue logs
	docker compose logs --follow

format: ## Format and fix what can be fixed
	pnpm format

docs: ## Write library/index.md and library/docs again
	pnpm run docs

look: ## One picture of a component in every theme and size: make look name=Button
	@node tools/look.ts $(name)

verify: ## Lint, types, docs, version, design rules and a catalogue build
	pnpm lint
	pnpm types
	pnpm verify:docs
	pnpm design
	pnpm build

test: ## What is not seen in the catalogue: keyboard, focus, what is sent and accessibility
	node --test tools/*.test.ts
	pnpm build
	pnpm exec playwright test
