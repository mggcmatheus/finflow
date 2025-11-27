.PHONY: help dev dev-frontend dev-backend stop stop-backend stop-frontend docker-up docker-down docker-logs install install-frontend install-backend db-up test test-frontend test-backend clean build

# Cores para output
GREEN  := \033[0;32m
YELLOW := \033[0;33m
BLUE   := \033[0;34m
NC     := \033[0m

help: ## Mostra esta mensagem de ajuda
	@echo "$(BLUE)💰 FinFlow - Comandos Disponíveis$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "$(GREEN)%-20s$(NC) %s\n", $$1, $$2}'

# ==================== Desenvolvimento ====================

dev: ## Inicia backend e frontend em modo desenvolvimento
	@echo "$(YELLOW)🚀 Iniciando ambiente de desenvolvimento...$(NC)"
	@echo "$(YELLOW)💡 Certifique-se de que o PostgreSQL está rodando (make db-up)$(NC)"
	@make -j2 dev-backend dev-frontend

dev-frontend: ## Inicia apenas o frontend
	@echo "$(BLUE)📱 Iniciando frontend...$(NC)"
	cd frontend && yarn dev

dev-backend: ## Inicia apenas o backend
	@echo "$(BLUE)⚙️  Iniciando backend...$(NC)"
	@echo "$(YELLOW)💡 Certifique-se de que o PostgreSQL está rodando (make db-up)$(NC)"
	cd backend && go run main.go

stop: ## Para backend e frontend
	@echo "$(YELLOW)🛑 Parando serviços...$(NC)"
	@make stop-backend
	@make stop-frontend

stop-backend: ## Para o backend
	@echo "$(BLUE)🛑 Parando backend...$(NC)"
	@pkill -f "go-build.*main" 2>/dev/null || true
	@pkill -f "go run main.go" 2>/dev/null || true

stop-frontend: ## Para o frontend
	@echo "$(BLUE)🛑 Parando frontend...$(NC)"
	@pkill -f "vite" 2>/dev/null || true

# ==================== Docker ====================

docker-up: ## Sobe todos os containers (PostgreSQL)
	@echo "$(YELLOW)🐳 Subindo containers...$(NC)"
	docker-compose up -d

docker-down: ## Para todos os containers
	@echo "$(YELLOW)🐳 Parando containers...$(NC)"
	docker-compose down

docker-logs: ## Mostra logs dos containers
	docker-compose logs -f

docker-build: ## Reconstrói as imagens
	docker-compose build --no-cache

# ==================== Instalação ====================

install: ## Instala dependências do frontend e backend
	@echo "$(YELLOW)📦 Instalando dependências...$(NC)"
	@make install-frontend
	@make install-backend

install-frontend: ## Instala dependências do frontend
	@echo "$(BLUE)📦 Instalando dependências do frontend...$(NC)"
	cd frontend && yarn install

install-backend: ## Instala dependências do backend
	@echo "$(BLUE)📦 Instalando dependências do backend...$(NC)"
	cd backend && go mod download
	cd backend && go mod tidy

# ==================== Banco de Dados ====================

db-up: ## Inicia apenas PostgreSQL
	docker-compose up -d postgres

# ==================== Testes ====================

test: ## Roda todos os testes
	@make test-frontend
	@make test-backend

test-frontend: ## Roda testes do frontend
	cd frontend && yarn test

test-backend: ## Roda testes do backend
	cd backend && go test ./...

# ==================== Limpeza ====================

clean: ## Remove artefatos de build
	@echo "$(YELLOW)🧹 Limpando artefatos...$(NC)"
	rm -rf frontend/dist
	rm -rf frontend/node_modules
	rm -rf backend/bin
	rm -f backend.log frontend.log backend.pid frontend.pid

# ==================== Produção ====================

build: ## Build para produção
	@echo "$(YELLOW)🏗️  Construindo para produção...$(NC)"
	cd frontend && yarn build
	cd backend && go build -o bin/finflow main.go
