# FinFlow Backend

API REST desenvolvida em Go com Echo framework.

## 🚀 Como executar

### Pré-requisitos

- Go 1.21 ou superior
- PostgreSQL

### Configuração

1. Copie o arquivo `.env.example` para `.env`:
```bash
cp .env.example .env
```

2. Configure as variáveis de ambiente no arquivo `.env`

3. Certifique-se de que o PostgreSQL está rodando e crie o banco de dados:
```sql
CREATE DATABASE finflow;
```

4. Instale as dependências:
```bash
go mod download
```

5. Execute o servidor:
```bash
go run main.go
```

O servidor estará disponível em `http://localhost:8080`

## 📝 Endpoints

### Health Check
- `GET /health` - Verifica se a API está funcionando

### Recurring Items
- `POST /api/v1/recurring-items` - Criar item recorrente
- `GET /api/v1/recurring-items` - Listar itens recorrentes
- `PUT /api/v1/recurring-items/:id` - Atualizar item recorrente
- `DELETE /api/v1/recurring-items/:id` - Excluir item recorrente

### Forecasts
- `GET /api/v1/forecasts` - Obter previsão de um mês específico
- `GET /api/v1/forecasts/summary` - Obter resumo de previsões (12 meses)

### Transactions
- `POST /api/v1/transactions` - Criar transação
- `GET /api/v1/transactions` - Listar transações

## 🔐 Autenticação

Por enquanto, a autenticação está simplificada para desenvolvimento. Use o header:
```
X-User-ID: 1
```

Em produção, será implementado JWT completo.

