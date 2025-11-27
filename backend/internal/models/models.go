package models

import "time"

type User struct {
	ID        int       `json:"id" db:"id"`
	Email     string    `json:"email" db:"email"`
	Name      string    `json:"name" db:"name"`
	CreatedAt time.Time `json:"created_at" db:"created_at"`
	UpdatedAt time.Time `json:"updated_at" db:"updated_at"`
}

type RecurringItem struct {
	ID            int       `json:"id" db:"id"`
	UserID        int       `json:"user_id" db:"user_id"`
	Name          string    `json:"name" db:"name"`
	Amount        float64   `json:"amount" db:"amount"`
	Type          string    `json:"type" db:"type"` // "income" ou "expense"
	Category      string    `json:"category" db:"category"`
	Frequency     string    `json:"frequency" db:"frequency"` // "monthly", "weekly", "yearly", "one_time"
	DayOfMonth    *int      `json:"day_of_month" db:"day_of_month"`
	StartDate     time.Time `json:"start_date" db:"start_date"`
	EndDate       *time.Time `json:"end_date" db:"end_date"`
	CreatedAt     time.Time `json:"created_at" db:"created_at"`
	UpdatedAt     time.Time `json:"updated_at" db:"updated_at"`
}

type Transaction struct {
	ID              int       `json:"id" db:"id"`
	UserID          int       `json:"user_id" db:"user_id"`
	RecurringItemID *int      `json:"recurring_item_id" db:"recurring_item_id"`
	Name            string    `json:"name" db:"name"`
	Amount          float64   `json:"amount" db:"amount"`
	Type            string    `json:"type" db:"type"` // "income" ou "expense"
	Category        string    `json:"category" db:"category"`
	Date            time.Time `json:"date" db:"date"`
	Notes           string    `json:"notes" db:"notes"`
	CreatedAt       time.Time `json:"created_at" db:"created_at"`
	UpdatedAt       time.Time `json:"updated_at" db:"updated_at"`
}

type Forecast struct {
	ID              int     `json:"id" db:"id"`
	UserID          int     `json:"user_id" db:"user_id"`
	Month           int     `json:"month" db:"month"`
	Year            int     `json:"year" db:"year"`
	ForecastedIncome   float64 `json:"forecasted_income" db:"forecasted_income"`
	ForecastedExpenses float64 `json:"forecasted_expenses" db:"forecasted_expenses"`
	ActualIncome       float64 `json:"actual_income" db:"actual_income"`
	ActualExpenses     float64 `json:"actual_expenses" db:"actual_expenses"`
	CreatedAt       time.Time `json:"created_at" db:"created_at"`
	UpdatedAt       time.Time `json:"updated_at" db:"updated_at"`
}

type ForecastSummary struct {
	Month              int     `json:"month"`
	Year               int     `json:"year"`
	ForecastedIncome   float64 `json:"forecasted_income"`
	ForecastedExpenses float64 `json:"forecasted_expenses"`
	ForecastedBalance  float64 `json:"forecasted_balance"`
	ActualIncome       float64 `json:"actual_income"`
	ActualExpenses     float64 `json:"actual_expenses"`
	ActualBalance      float64 `json:"actual_balance"`
	Difference         float64 `json:"difference"`
}

