package middleware

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/golang-jwt/jwt/v5"
	"github.com/labstack/echo/v4"
)

// AuthMiddleware - Middleware simplificado para desenvolvimento
// TODO: Implementar autenticação JWT completa
func AuthMiddleware(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c echo.Context) error {
		// Por enquanto, aceita header X-User-ID para desenvolvimento
		// Em produção, usar JWT token
		userIDHeader := c.Request().Header.Get("X-User-ID")
		
		if userIDHeader == "" {
			// Tentar buscar do token JWT (quando implementado)
			authHeader := c.Request().Header.Get("Authorization")
			if authHeader == "" {
				return c.JSON(http.StatusUnauthorized, map[string]string{
					"error": "Unauthorized",
				})
			}

			// Extrair token
			tokenString := strings.TrimPrefix(authHeader, "Bearer ")
			if tokenString == authHeader {
				return c.JSON(http.StatusUnauthorized, map[string]string{
					"error": "Invalid token format",
				})
			}

			// TODO: Validar JWT token
			// Por enquanto, usar user_id = 1 como padrão
			c.Set("user_id", 1)
		} else {
			userID, err := strconv.Atoi(userIDHeader)
			if err != nil {
				return c.JSON(http.StatusBadRequest, map[string]string{
					"error": "Invalid user ID",
				})
			}
			c.Set("user_id", userID)
		}

		return next(c)
	}
}

// Função auxiliar para validar JWT (quando implementado)
func validateJWT(tokenString string) (*jwt.Token, error) {
	// TODO: Implementar validação JWT
	return nil, nil
}

