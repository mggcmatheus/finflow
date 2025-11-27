import { useEffect, useState } from 'react'
import { forecastsApi, ForecastSummary } from '../lib/api'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Calendar, TrendingUp, TrendingDown } from 'lucide-react'
import clsx from 'clsx'

export default function Forecasts() {
  const [forecasts, setForecasts] = useState<ForecastSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState(new Date())

  useEffect(() => {
    loadForecasts()
  }, [])

  const loadForecasts = async () => {
    try {
      setLoading(true)
      // Passar 0 para calcular automaticamente baseado nos itens recorrentes
      const response = await forecastsApi.getSummary(0)
      setForecasts(response.data)
    } catch (error) {
      console.error('Erro ao carregar previsões:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleMonthChange = async (month: number, year: number) => {
    try {
      const response = await forecastsApi.get(month, year)
      // Atualizar o forecast específico na lista
      setForecasts((prev) =>
        prev.map((f) =>
          f.month === month && f.year === year ? response.data : f
        )
      )
    } catch (error) {
      console.error('Erro ao carregar previsão:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Previsões Financeiras</h2>
        <p className="text-gray-600 mt-1">Visualize e gerencie suas previsões mensais</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de Meses */}
        <div className="lg:col-span-1">
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Próximos 12 Meses</h3>
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {forecasts.map((forecast) => {
                const date = new Date(forecast.year, forecast.month - 1, 1)
                const isSelected =
                  forecast.month === selectedMonth.getMonth() + 1 &&
                  forecast.year === selectedMonth.getFullYear()

                return (
                  <button
                    key={`${forecast.year}-${forecast.month}`}
                    onClick={() => {
                      setSelectedMonth(date)
                      handleMonthChange(forecast.month, forecast.year)
                    }}
                    className={clsx(
                      'w-full text-left p-4 rounded-lg border transition-colors',
                      isSelected
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">
                          {format(date, "MMM/yyyy", { locale: ptBR })}
                        </p>
                        <p
                          className={clsx(
                            'text-sm mt-1',
                            forecast.forecasted_balance >= 0
                              ? 'text-success-600'
                              : 'text-danger-600'
                          )}
                        >
                          {forecast.forecasted_balance >= 0 ? '+' : ''}
                          {forecast.forecasted_balance.toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          })}
                        </p>
                      </div>
                      <Calendar className="w-5 h-5 text-gray-400" />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Detalhes do Mês Selecionado */}
        <div className="lg:col-span-2">
          {(() => {
            const selectedForecast = forecasts.find(
              (f) =>
                f.month === selectedMonth.getMonth() + 1 &&
                f.year === selectedMonth.getFullYear()
            )

            if (!selectedForecast) {
              return (
                <div className="card">
                  <p className="text-gray-500">Selecione um mês para ver os detalhes</p>
                </div>
              )
            }

            return (
              <div className="space-y-6">
                {/* Card de Resumo */}
                <div className="card">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold">
                      {format(selectedMonth, "MMM/yyyy", { locale: ptBR })}
                    </h3>
                    <div
                      className={clsx(
                        'px-3 py-1 rounded-full text-sm font-medium',
                        selectedForecast.forecasted_balance >= 0
                          ? 'bg-success-100 text-success-700'
                          : 'bg-danger-100 text-danger-700'
                      )}
                    >
                      {selectedForecast.forecasted_balance >= 0 ? 'Positivo' : 'Negativo'}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Saldo Previsto</p>
                      <p
                        className={clsx(
                          'text-2xl font-bold mt-1',
                          selectedForecast.forecasted_balance >= 0
                            ? 'text-success-600'
                            : 'text-danger-600'
                        )}
                      >
                        {selectedForecast.forecasted_balance >= 0 ? '+' : ''}
                        {selectedForecast.forecasted_balance.toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Saldo Realizado</p>
                      <p
                        className={clsx(
                          'text-2xl font-bold mt-1',
                          selectedForecast.actual_balance >= 0
                            ? 'text-success-600'
                            : 'text-danger-600'
                        )}
                      >
                        {selectedForecast.actual_balance >= 0 ? '+' : ''}
                        {selectedForecast.actual_balance.toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        })}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Receitas */}
                <div className="card">
                  <div className="flex items-center mb-4">
                    <TrendingUp className="w-5 h-5 text-success-500 mr-2" />
                    <h3 className="text-lg font-semibold">Receitas</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Previsto</p>
                      <p className="text-xl font-semibold text-success-600 mt-1">
                        {selectedForecast.forecasted_income.toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Realizado</p>
                      <p className="text-xl font-semibold text-success-600 mt-1">
                        {selectedForecast.actual_income.toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        })}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Despesas */}
                <div className="card">
                  <div className="flex items-center mb-4">
                    <TrendingDown className="w-5 h-5 text-danger-500 mr-2" />
                    <h3 className="text-lg font-semibold">Despesas</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Previsto</p>
                      <p className="text-xl font-semibold text-danger-600 mt-1">
                        {selectedForecast.forecasted_expenses.toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Realizado</p>
                      <p className="text-xl font-semibold text-danger-600 mt-1">
                        {selectedForecast.actual_expenses.toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        })}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Diferença */}
                {selectedForecast.difference !== 0 && (
                  <div className="card">
                    <h3 className="text-lg font-semibold mb-2">Diferença (Realizado - Previsto)</h3>
                    <p
                      className={clsx(
                        'text-2xl font-bold',
                        selectedForecast.difference >= 0
                          ? 'text-success-600'
                          : 'text-danger-600'
                      )}
                    >
                      {selectedForecast.difference >= 0 ? '+' : ''}
                      {selectedForecast.difference.toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      })}
                    </p>
                    <p className="text-sm text-gray-600 mt-2">
                      {selectedForecast.difference >= 0
                        ? 'Você gastou menos do que o previsto!'
                        : 'Você gastou mais do que o previsto.'}
                    </p>
                  </div>
                )}
              </div>
            )
          })()}
        </div>
      </div>
    </div>
  )
}

