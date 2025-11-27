package routes

import (
	"finflow/backend/internal/handlers"
	"finflow/backend/internal/middleware"

	"github.com/labstack/echo/v4"
)

func Setup(e *echo.Echo, h *handlers.Handler) {
	// Health check (público)
	e.GET("/health", h.HealthCheck)

	// API routes
	api := e.Group("/api/v1")

	// Rotas protegidas (requerem autenticação)
	protected := api.Group("", middleware.AuthMiddleware)

	// Recurring Items
	protected.POST("/recurring-items", h.CreateRecurringItem)
	protected.GET("/recurring-items", h.GetRecurringItems)
	protected.PUT("/recurring-items/:id", h.UpdateRecurringItem)
	protected.DELETE("/recurring-items/:id", h.DeleteRecurringItem)

	// Forecasts
	protected.GET("/forecasts", h.GetForecast)
	protected.GET("/forecasts/summary", h.GetForecastSummary)

	// Transactions
	protected.POST("/transactions", h.CreateTransaction)
	protected.GET("/transactions", h.GetTransactions)
}

