package services

import (
	"database/sql"
	"finflow/backend/internal/models"
	"fmt"
	"time"
)

type Service struct {
	db *sql.DB
}

func New(db *sql.DB) *Service {
	return &Service{db: db}
}

// Recurring Items
func (s *Service) CreateRecurringItem(item *models.RecurringItem) (int, error) {
	query := `INSERT INTO recurring_items 
		(user_id, name, amount, type, category, frequency, day_of_month, start_date, end_date)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`

	var id int
	var endDate interface{}
	if item.EndDate != nil {
		endDate = *item.EndDate
	}

	err := s.db.QueryRow(query,
		item.UserID, item.Name, item.Amount, item.Type, item.Category,
		item.Frequency, item.DayOfMonth, item.StartDate, endDate,
	).Scan(&id)

	if err != nil {
		return 0, err
	}

	// Gerar previsões atualizadas
	go s.UpdateForecasts(item.UserID)

	return id, nil
}

func (s *Service) GetRecurringItems(userID int, itemType string) ([]models.RecurringItem, error) {
	query := `SELECT id, user_id, name, amount, type, category, frequency, 
		day_of_month, start_date, end_date, created_at, updated_at
		FROM recurring_items WHERE user_id = $1`
	args := []interface{}{userID}

	if itemType != "" {
		query += " AND type = $2"
		args = append(args, itemType)
	}

	query += " ORDER BY created_at DESC"

	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []models.RecurringItem
	for rows.Next() {
		var item models.RecurringItem
		var endDate sql.NullTime
		var dayOfMonth sql.NullInt64

		err := rows.Scan(
			&item.ID, &item.UserID, &item.Name, &item.Amount, &item.Type,
			&item.Category, &item.Frequency, &dayOfMonth, &item.StartDate,
			&endDate, &item.CreatedAt, &item.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}

		if endDate.Valid {
			item.EndDate = &endDate.Time
		}
		if dayOfMonth.Valid {
			day := int(dayOfMonth.Int64)
			item.DayOfMonth = &day
		}

		items = append(items, item)
	}

	// Sempre retornar um array, mesmo que vazio
	if items == nil {
		items = []models.RecurringItem{}
	}

	return items, nil
}

func (s *Service) UpdateRecurringItem(item *models.RecurringItem) error {
	query := `UPDATE recurring_items SET
		name = $1, amount = $2, type = $3, category = $4, frequency = $5,
		day_of_month = $6, start_date = $7, end_date = $8, updated_at = CURRENT_TIMESTAMP
		WHERE id = $9 AND user_id = $10`

	var endDate interface{}
	if item.EndDate != nil {
		endDate = *item.EndDate
	}

	result, err := s.db.Exec(query,
		item.Name, item.Amount, item.Type, item.Category, item.Frequency,
		item.DayOfMonth, item.StartDate, endDate, item.ID, item.UserID,
	)

	if err != nil {
		return err
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return fmt.Errorf("recurring item not found")
	}

	// Atualizar previsões
	go s.UpdateForecasts(item.UserID)

	return nil
}

func (s *Service) DeleteRecurringItem(id, userID int) error {
	query := `DELETE FROM recurring_items WHERE id = $1 AND user_id = $2`
	result, err := s.db.Exec(query, id, userID)
	if err != nil {
		return err
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return fmt.Errorf("recurring item not found")
	}

	// Atualizar previsões
	go s.UpdateForecasts(userID)

	return nil
}

// Forecasts
func (s *Service) GetOrCreateForecast(userID, month, year int) (*models.ForecastSummary, error) {
	// Buscar ou criar previsão
	forecast, err := s.getForecast(userID, month, year)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}

	if err == sql.ErrNoRows {
		// Calcular previsão baseada em itens recorrentes
		forecast, err = s.calculateForecast(userID, month, year)
		if err != nil {
			return nil, err
		}
	}

	// Calcular valores reais das transações
	actualIncome, actualExpenses, err := s.getActualAmounts(userID, month, year)
	if err != nil {
		return nil, err
	}

	summary := &models.ForecastSummary{
		Month:              month,
		Year:               year,
		ForecastedIncome:   forecast.ForecastedIncome,
		ForecastedExpenses:  forecast.ForecastedExpenses,
		ForecastedBalance:  forecast.ForecastedIncome - forecast.ForecastedExpenses,
		ActualIncome:       actualIncome,
		ActualExpenses:     actualExpenses,
		ActualBalance:      actualIncome - actualExpenses,
		Difference:         (actualIncome - actualExpenses) - (forecast.ForecastedIncome - forecast.ForecastedExpenses),
	}

	return summary, nil
}

func (s *Service) getForecast(userID, month, year int) (*models.Forecast, error) {
	query := `SELECT id, user_id, month, year, forecasted_income, forecasted_expenses,
		actual_income, actual_expenses, created_at, updated_at
		FROM forecasts WHERE user_id = $1 AND month = $2 AND year = $3`

	var forecast models.Forecast
	err := s.db.QueryRow(query, userID, month, year).Scan(
		&forecast.ID, &forecast.UserID, &forecast.Month, &forecast.Year,
		&forecast.ForecastedIncome, &forecast.ForecastedExpenses,
		&forecast.ActualIncome, &forecast.ActualExpenses,
		&forecast.CreatedAt, &forecast.UpdatedAt,
	)

	if err != nil {
		return nil, err
	}

	return &forecast, nil
}

func (s *Service) calculateForecast(userID, month, year int) (*models.Forecast, error) {
	// Buscar todos os itens recorrentes do usuário
	items, err := s.GetRecurringItems(userID, "")
	if err != nil {
		return nil, err
	}

	targetDate := time.Date(year, time.Month(month), 1, 0, 0, 0, 0, time.UTC)

	var forecastedIncome, forecastedExpenses float64

	for _, item := range items {
		// Verificar se o item se aplica a este mês
		if !s.appliesToMonth(&item, targetDate) {
			continue
		}

		if item.Type == "income" {
			forecastedIncome += item.Amount
		} else {
			forecastedExpenses += item.Amount
		}
	}

	// Salvar ou atualizar previsão
	query := `INSERT INTO forecasts (user_id, month, year, forecasted_income, forecasted_expenses)
		VALUES ($1, $2, $3, $4, $5)
		ON CONFLICT (user_id, month, year)
		DO UPDATE SET forecasted_income = $4, forecasted_expenses = $5, updated_at = CURRENT_TIMESTAMP
		RETURNING id, created_at, updated_at`

	var id int
	var createdAt, updatedAt time.Time
	err = s.db.QueryRow(query, userID, month, year, forecastedIncome, forecastedExpenses).Scan(
		&id, &createdAt, &updatedAt,
	)

	if err != nil {
		return nil, err
	}

	return &models.Forecast{
		ID:                id,
		UserID:            userID,
		Month:             month,
		Year:              year,
		ForecastedIncome:  forecastedIncome,
		ForecastedExpenses: forecastedExpenses,
		CreatedAt:         createdAt,
		UpdatedAt:         updatedAt,
	}, nil
}

func (s *Service) appliesToMonth(item *models.RecurringItem, targetDate time.Time) bool {
	// Verificar se está dentro do período de validade
	if item.StartDate.After(targetDate) {
		return false
	}
	if item.EndDate != nil && item.EndDate.Before(targetDate) {
		return false
	}

	// Verificar frequência
	switch item.Frequency {
	case "monthly":
		return true
	case "yearly":
		startMonth := int(item.StartDate.Month())
		targetMonth := int(targetDate.Month())
		return startMonth == targetMonth
	case "one_time":
		return int(item.StartDate.Month()) == int(targetDate.Month()) &&
			item.StartDate.Year() == targetDate.Year()
	default:
		return false
	}
}

func (s *Service) getActualAmounts(userID int, month, year int) (float64, float64, error) {
	startDate := time.Date(year, time.Month(month), 1, 0, 0, 0, 0, time.UTC)
	endDate := startDate.AddDate(0, 1, 0).Add(-time.Second)

	query := `SELECT 
		COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
		COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expenses
		FROM transactions
		WHERE user_id = $1 AND date >= $2 AND date <= $3`

	var income, expenses float64
	err := s.db.QueryRow(query, userID, startDate, endDate).Scan(&income, &expenses)
	if err != nil {
		return 0, 0, err
	}

	return income, expenses, nil
}

func (s *Service) GetForecastSummary(userID, months int) ([]models.ForecastSummary, error) {
	// Se months não foi especificado, calcular baseado nos itens recorrentes
	if months <= 0 {
		months = s.calculateMaxMonths(userID)
	}

	now := time.Now()
	var summaries []models.ForecastSummary

	for i := 0; i < months; i++ {
		targetDate := now.AddDate(0, i, 0)
		month := int(targetDate.Month())
		year := targetDate.Year()

		summary, err := s.GetOrCreateForecast(userID, month, year)
		if err != nil {
			return nil, err
		}

		summaries = append(summaries, *summary)
	}

	return summaries, nil
}

// Calcula o número máximo de meses necessário baseado nos itens recorrentes
func (s *Service) calculateMaxMonths(userID int) int {
	items, err := s.GetRecurringItems(userID, "")
	if err != nil {
		return 12 // Default para 12 meses se houver erro
	}

	if len(items) == 0 {
		return 12 // Se não há itens, mostrar 12 meses
	}

	now := time.Now()
	maxMonths := 12 // Mínimo de 12 meses

	for _, item := range items {
		// Se tem end_date, calcular quantos meses até lá
		if item.EndDate != nil && item.EndDate.After(now) {
			// Calcular diferença em meses de forma mais precisa
			yearsDiff := item.EndDate.Year() - now.Year()
			monthsDiff := int(item.EndDate.Month()) - int(now.Month())
			totalMonths := yearsDiff*12 + monthsDiff + 1 // +1 para incluir o mês final
			
			if totalMonths > maxMonths {
				maxMonths = totalMonths
			}
		} else if item.EndDate == nil {
			// Se não tem end_date, assumir pelo menos 48 meses (4 anos)
			if 48 > maxMonths {
				maxMonths = 48
			}
		}
	}

	// Limitar a 60 meses (5 anos) para não sobrecarregar
	if maxMonths > 60 {
		maxMonths = 60
	}

	return maxMonths
}

func (s *Service) UpdateForecasts(userID int) {
	// Atualizar previsões para os próximos 12 meses
	now := time.Now()
	for i := 0; i < 12; i++ {
		targetDate := now.AddDate(0, i, 0)
		month := int(targetDate.Month())
		year := targetDate.Year()

		_, err := s.calculateForecast(userID, month, year)
		if err != nil {
			// Log error but continue
			fmt.Printf("Error updating forecast for %d/%d: %v\n", month, year, err)
		}
	}
}

// Transactions
func (s *Service) CreateTransaction(transaction *models.Transaction) (int, error) {
	query := `INSERT INTO transactions 
		(user_id, recurring_item_id, name, amount, type, category, date, notes)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`

	var id int
	err := s.db.QueryRow(query,
		transaction.UserID, transaction.RecurringItemID, transaction.Name,
		transaction.Amount, transaction.Type, transaction.Category,
		transaction.Date, transaction.Notes,
	).Scan(&id)

	if err != nil {
		return 0, err
	}

	// Atualizar valores reais na previsão
	go s.updateActualAmounts(transaction.UserID, transaction.Date)

	return id, nil
}

func (s *Service) GetTransactions(userID int, startDate, endDate time.Time) ([]models.Transaction, error) {
	query := `SELECT id, user_id, recurring_item_id, name, amount, type, category, date, notes, created_at, updated_at
		FROM transactions
		WHERE user_id = $1 AND date >= $2 AND date <= $3
		ORDER BY date DESC`

	rows, err := s.db.Query(query, userID, startDate, endDate)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var transactions []models.Transaction
	for rows.Next() {
		var t models.Transaction
		var recurringItemID sql.NullInt64

		err := rows.Scan(
			&t.ID, &t.UserID, &recurringItemID, &t.Name, &t.Amount,
			&t.Type, &t.Category, &t.Date, &t.Notes,
			&t.CreatedAt, &t.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}

		if recurringItemID.Valid {
			id := int(recurringItemID.Int64)
			t.RecurringItemID = &id
		}

		transactions = append(transactions, t)
	}

	// Sempre retornar um array, mesmo que vazio
	if transactions == nil {
		transactions = []models.Transaction{}
	}

	return transactions, nil
}

func (s *Service) updateActualAmounts(userID int, date time.Time) {
	month := int(date.Month())
	year := date.Year()

	income, expenses, err := s.getActualAmounts(userID, month, year)
	if err != nil {
		return
	}

	query := `UPDATE forecasts SET actual_income = $1, actual_expenses = $2, updated_at = CURRENT_TIMESTAMP
		WHERE user_id = $3 AND month = $4 AND year = $5`

	s.db.Exec(query, income, expenses, userID, month, year)
}

