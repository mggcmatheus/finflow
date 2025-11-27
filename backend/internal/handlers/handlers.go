package handlers

import (
	"database/sql"
	"finflow/backend/internal/models"
	"finflow/backend/internal/services"
	"net/http"
	"strconv"
	"time"

	"github.com/labstack/echo/v4"
)

type Handler struct {
	db       *sql.DB
	services *services.Service
}

func New(db *sql.DB) *Handler {
	return &Handler{
		db:       db,
		services: services.New(db),
	}
}

// Health check
func (h *Handler) HealthCheck(c echo.Context) error {
	return c.JSON(http.StatusOK, map[string]string{
		"status": "ok",
		"message": "FinFlow API is running",
	})
}

// Recurring Items
func (h *Handler) CreateRecurringItem(c echo.Context) error {
	// Struct temporário para receber o JSON com datas como string
	// Usar interface{} para amount para aceitar string ou número
	var request struct {
		Name        string      `json:"name"`
		Amount      interface{} `json:"amount"` // Pode ser string ou float64
		Type        string      `json:"type"`
		Category    string      `json:"category"`
		Frequency   string      `json:"frequency"`
		DayOfMonth  *int        `json:"day_of_month"`
		StartDate   string      `json:"start_date"`
		EndDate     *string     `json:"end_date"`
	}

	if err := c.Bind(&request); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": err.Error()})
	}

	// Converter amount para float64
	var amount float64
	switch v := request.Amount.(type) {
	case float64:
		amount = v
	case string:
		parsed, err := strconv.ParseFloat(v, 64)
		if err != nil {
			return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid amount format"})
		}
		amount = parsed
	case int:
		amount = float64(v)
	default:
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid amount type"})
	}

	// Parse das datas
	startDate, err := time.Parse("2006-01-02", request.StartDate)
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid start_date format. Use YYYY-MM-DD"})
	}

	var endDate *time.Time
	if request.EndDate != nil && *request.EndDate != "" {
		parsed, err := time.Parse("2006-01-02", *request.EndDate)
		if err != nil {
			return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid end_date format. Use YYYY-MM-DD"})
		}
		endDate = &parsed
	}

	// Criar o modelo
	item := models.RecurringItem{
		Name:       request.Name,
		Amount:     amount,
		Type:       request.Type,
		Category:   request.Category,
		Frequency:  request.Frequency,
		DayOfMonth: request.DayOfMonth,
		StartDate:  startDate,
		EndDate:    endDate,
	}

	userID := c.Get("user_id").(int)
	item.UserID = userID

	id, err := h.services.CreateRecurringItem(&item)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	item.ID = id
	return c.JSON(http.StatusCreated, item)
}

func (h *Handler) GetRecurringItems(c echo.Context) error {
	userID := c.Get("user_id").(int)
	itemType := c.QueryParam("type")

	items, err := h.services.GetRecurringItems(userID, itemType)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	// Garantir que sempre retorne um array, mesmo que vazio
	if items == nil {
		items = []models.RecurringItem{}
	}

	return c.JSON(http.StatusOK, items)
}

func (h *Handler) UpdateRecurringItem(c echo.Context) error {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid ID"})
	}

	// Struct temporário para receber o JSON com datas como string
	// Usar interface{} para amount para aceitar string ou número
	var request struct {
		Name        string      `json:"name"`
		Amount      interface{} `json:"amount"` // Pode ser string ou float64
		Type        string      `json:"type"`
		Category    string      `json:"category"`
		Frequency   string      `json:"frequency"`
		DayOfMonth  *int        `json:"day_of_month"`
		StartDate   string      `json:"start_date"`
		EndDate     *string     `json:"end_date"`
	}

	if err := c.Bind(&request); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": err.Error()})
	}

	// Converter amount para float64
	var amount float64
	switch v := request.Amount.(type) {
	case float64:
		amount = v
	case string:
		parsed, err := strconv.ParseFloat(v, 64)
		if err != nil {
			return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid amount format"})
		}
		amount = parsed
	case int:
		amount = float64(v)
	default:
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid amount type"})
	}

	// Parse das datas
	startDate, err := time.Parse("2006-01-02", request.StartDate)
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid start_date format. Use YYYY-MM-DD"})
	}

	var endDate *time.Time
	if request.EndDate != nil && *request.EndDate != "" {
		parsed, err := time.Parse("2006-01-02", *request.EndDate)
		if err != nil {
			return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid end_date format. Use YYYY-MM-DD"})
		}
		endDate = &parsed
	}

	// Criar o modelo
	item := models.RecurringItem{
		ID:         id,
		Name:       request.Name,
		Amount:     amount,
		Type:       request.Type,
		Category:   request.Category,
		Frequency:  request.Frequency,
		DayOfMonth: request.DayOfMonth,
		StartDate:  startDate,
		EndDate:    endDate,
	}

	item.UserID = c.Get("user_id").(int)

	if err := h.services.UpdateRecurringItem(&item); err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.JSON(http.StatusOK, item)
}

func (h *Handler) DeleteRecurringItem(c echo.Context) error {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid ID"})
	}

	userID := c.Get("user_id").(int)

	if err := h.services.DeleteRecurringItem(id, userID); err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.NoContent(http.StatusNoContent)
}

// Forecasts
func (h *Handler) GetForecast(c echo.Context) error {
	userID := c.Get("user_id").(int)
	
	monthStr := c.QueryParam("month")
	yearStr := c.QueryParam("year")

	var month, year int
	var err error

	if monthStr != "" && yearStr != "" {
		month, err = strconv.Atoi(monthStr)
		if err != nil {
			return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid month"})
		}
		year, err = strconv.Atoi(yearStr)
		if err != nil {
			return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid year"})
		}
	} else {
		now := time.Now()
		month = int(now.Month())
		year = now.Year()
	}

	forecast, err := h.services.GetOrCreateForecast(userID, month, year)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.JSON(http.StatusOK, forecast)
}

func (h *Handler) GetForecastSummary(c echo.Context) error {
	userID := c.Get("user_id").(int)
	monthsStr := c.QueryParam("months")
	
	months := 0 // 0 = calcular automaticamente baseado nos itens recorrentes
	if monthsStr != "" {
		var err error
		months, err = strconv.Atoi(monthsStr)
		if err != nil {
			return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid months parameter"})
		}
	}

	summary, err := h.services.GetForecastSummary(userID, months)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.JSON(http.StatusOK, summary)
}

// Transactions
func (h *Handler) CreateTransaction(c echo.Context) error {
	// Struct temporário para receber o JSON com data como string
	var request struct {
		Name            string  `json:"name"`
		Amount          float64 `json:"amount"`
		Type            string  `json:"type"`
		Category        string  `json:"category"`
		Date            string  `json:"date"`
		Notes           string  `json:"notes"`
		RecurringItemID *int    `json:"recurring_item_id"`
	}

	if err := c.Bind(&request); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": err.Error()})
	}

	// Parse da data
	date, err := time.Parse("2006-01-02", request.Date)
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid date format. Use YYYY-MM-DD"})
	}

	// Criar o modelo
	transaction := models.Transaction{
		Name:            request.Name,
		Amount:          request.Amount,
		Type:            request.Type,
		Category:        request.Category,
		Date:            date,
		Notes:           request.Notes,
		RecurringItemID: request.RecurringItemID,
	}

	userID := c.Get("user_id").(int)
	transaction.UserID = userID

	id, err := h.services.CreateTransaction(&transaction)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	transaction.ID = id
	return c.JSON(http.StatusCreated, transaction)
}

func (h *Handler) GetTransactions(c echo.Context) error {
	userID := c.Get("user_id").(int)
	startDate := c.QueryParam("start_date")
	endDate := c.QueryParam("end_date")

	var start, end time.Time
	var err error

	if startDate != "" {
		start, err = time.Parse("2006-01-02", startDate)
		if err != nil {
			return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid start_date"})
		}
	} else {
		start = time.Now().AddDate(0, -1, 0)
	}

	if endDate != "" {
		end, err = time.Parse("2006-01-02", endDate)
		if err != nil {
			return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid end_date"})
		}
	} else {
		end = time.Now()
	}

	transactions, err := h.services.GetTransactions(userID, start, end)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	// Garantir que sempre retorne um array, mesmo que vazio
	if transactions == nil {
		transactions = []models.Transaction{}
	}

	return c.JSON(http.StatusOK, transactions)
}

