package database

import (
	"database/sql"
	"log"

	_ "github.com/lib/pq"
)

func Connect(databaseURL string) (*sql.DB, error) {
	db, err := sql.Open("postgres", databaseURL)
	if err != nil {
		return nil, err
	}

	if err := db.Ping(); err != nil {
		return nil, err
	}

	log.Println("✅ Conectado ao banco de dados PostgreSQL")

	// Criar tabelas se não existirem
	if err := createTables(db); err != nil {
		return nil, err
	}

	return db, nil
}

func createTables(db *sql.DB) error {
	queries := []string{
		`CREATE TABLE IF NOT EXISTS users (
			id SERIAL PRIMARY KEY,
			email VARCHAR(255) UNIQUE NOT NULL,
			password_hash VARCHAR(255) NOT NULL,
			name VARCHAR(255) NOT NULL,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)`,
		// Criar usuário padrão para desenvolvimento (id=1)
		`INSERT INTO users (id, email, password_hash, name) 
		 VALUES (1, 'dev@finflow.local', '$2a$10$placeholder', 'Usuário Desenvolvimento')
		 ON CONFLICT (id) DO NOTHING`,
		`CREATE TABLE IF NOT EXISTS recurring_items (
			id SERIAL PRIMARY KEY,
			user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			name VARCHAR(255) NOT NULL,
			amount DECIMAL(10,2) NOT NULL,
			type VARCHAR(20) NOT NULL CHECK (type IN ('income', 'expense')),
			category VARCHAR(100),
			frequency VARCHAR(20) NOT NULL CHECK (frequency IN ('monthly', 'weekly', 'yearly', 'one_time')),
			day_of_month INTEGER,
			start_date DATE NOT NULL,
			end_date DATE,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS transactions (
			id SERIAL PRIMARY KEY,
			user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			recurring_item_id INTEGER REFERENCES recurring_items(id),
			name VARCHAR(255) NOT NULL,
			amount DECIMAL(10,2) NOT NULL,
			type VARCHAR(20) NOT NULL CHECK (type IN ('income', 'expense')),
			category VARCHAR(100),
			date DATE NOT NULL,
			notes TEXT,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS forecasts (
			id SERIAL PRIMARY KEY,
			user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			month INTEGER NOT NULL,
			year INTEGER NOT NULL,
			forecasted_income DECIMAL(10,2) DEFAULT 0,
			forecasted_expenses DECIMAL(10,2) DEFAULT 0,
			actual_income DECIMAL(10,2) DEFAULT 0,
			actual_expenses DECIMAL(10,2) DEFAULT 0,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			UNIQUE(user_id, month, year)
		)`,
		`CREATE INDEX IF NOT EXISTS idx_recurring_items_user_id ON recurring_items(user_id)`,
		`CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id)`,
		`CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date)`,
		`CREATE INDEX IF NOT EXISTS idx_forecasts_user_id ON forecasts(user_id)`,
		`CREATE INDEX IF NOT EXISTS idx_forecasts_month_year ON forecasts(year, month)`,
	}

	for _, query := range queries {
		if _, err := db.Exec(query); err != nil {
			return err
		}
	}

	log.Println("✅ Tabelas criadas/verificadas com sucesso")
	return nil
}

