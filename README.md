# FinFlow - Controle Financeiro com Previsão Inteligente

App de controle financeiro pessoal com foco em **previsão de receitas e despesas futuras**.

## 🎯 Diferenciais

- ✅ Previsão de receitas e despesas futuras
- ✅ Planejamento financeiro mensal e anual
- ✅ Comparação previsto vs. realizado
- ✅ Interface moderna, clean e intuitiva
- ✅ Compartilhamento familiar (em breve)

## 🛠️ Stack Tecnológica

### Backend
- Go 1.21+
- Echo Framework
- PostgreSQL
- JWT para autenticação

### Frontend
- React 18
- TypeScript
- Tailwind CSS
- Recharts (gráficos)
- React Hook Form

## 📁 Estrutura do Projeto

```
finflow/
├── backend/          # API Go com Echo
├── frontend/         # App React
└── README.md
```

## 🚀 Como executar

### Pré-requisitos

- Go 1.21+
- Node.js 18+
- Yarn
- Docker e Docker Compose
- Make (opcional, mas recomendado)

### Usando Makefile (Recomendado)

O projeto inclui um Makefile para facilitar o gerenciamento:

```bash
# Ver todos os comandos disponíveis
make help

# Instalar todas as dependências
make install

# Subir PostgreSQL via Docker
make db-up

# Iniciar backend e frontend em desenvolvimento (sobe tudo de uma vez)
make dev

# Ou iniciar individualmente
make dev-backend   # Apenas backend
make dev-frontend  # Apenas frontend

# Parar tudo
make stop

# Docker
make docker-up     # Sobe PostgreSQL
make docker-down   # Para containers
make docker-logs   # Ver logs
```

### Manual

#### Backend

1. Configure o banco de dados PostgreSQL:
```sql
CREATE DATABASE finflow;
```

2. Configure as variáveis de ambiente:
```bash
cd backend
cp .env.example .env
# Edite o .env com suas configurações
```

3. Instale as dependências:
```bash
go mod download
```

4. Execute o servidor:
```bash
go run main.go
```

O servidor estará disponível em `http://localhost:8080`

### Frontend

1. Instale as dependências:
```bash
cd frontend
yarn install
```

2. Execute o servidor de desenvolvimento:
```bash
yarn dev
```

A aplicação estará disponível em `http://localhost:3000`

### Nota sobre Autenticação

Por enquanto, a autenticação está simplificada para desenvolvimento. O frontend envia o header `X-User-ID: 1` automaticamente. Em produção, será implementado JWT completo.

## 🛠️ Comandos Make Disponíveis

| Comando | Descrição |
|---------|-----------|
| `make help` | Mostra todos os comandos disponíveis |
| `make install` | Instala todas as dependências |
| `make dev` | Inicia backend e frontend em desenvolvimento |
| `make dev-backend` | Inicia apenas o backend |
| `make dev-frontend` | Inicia apenas o frontend |
| `make stop` | Para backend e frontend |
| `make db-up` | Sobe PostgreSQL via Docker |
| `make docker-up` | Sobe todos os containers |
| `make docker-down` | Para todos os containers |
| `make docker-logs` | Mostra logs dos containers |
| `make build` | Build de produção |
| `make clean` | Limpa arquivos gerados |
| `make test` | Roda todos os testes |

## 📝 Funcionalidades

### MVP
- [x] Cadastro de receitas e despesas
- [x] Receitas/despesas recorrentes
- [x] Previsão mensal automática
- [x] Dashboard de previsão
- [x] Categorização de gastos

### Próximas
- [ ] Integração com Open Banking
- [ ] OCR de notas fiscais
- [ ] Compartilhamento familiar
- [ ] App mobile (React Native)

