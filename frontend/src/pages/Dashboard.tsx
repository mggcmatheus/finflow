import { useEffect, useState } from 'react'
import { forecastsApi, ForecastSummary } from '../lib/api'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { TrendingUp, TrendingDown, DollarSign, Calendar } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'

export default function Dashboard() {
  const [forecastSummary, setForecastSummary] = useState<ForecastSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [monthsToShow, setMonthsToShow] = useState(12)

  useEffect(() => {
    loadForecastSummary()
  }, [monthsToShow])

  const loadForecastSummary = async () => {
    try {
      setLoading(true)
      // Passar 0 para o backend calcular automaticamente baseado nos itens recorrentes
      const response = await forecastsApi.getSummary(monthsToShow || 0)
      setForecastSummary(response.data)
      
      // Se retornou mais de 12 meses, atualizar o estado
      if (response.data && response.data.length > 12) {
        setMonthsToShow(response.data.length)
      }
    } catch (error) {
      console.error('Erro ao carregar previsões:', error)
    } finally {
      setLoading(false)
    }
  }

  const currentForecast = (forecastSummary || []).find(
    (f) => f.month === currentMonth.getMonth() + 1 && f.year === currentMonth.getFullYear()
  ) || (forecastSummary || [])[0]

  const chartData = (forecastSummary || []).map((f) => {
    const date = new Date(f.year, f.month - 1, 1)
    return {
      month: format(date, 'MMM/yyyy', { locale: ptBR }),
      monthNum: f.month,
      year: f.year,
      previsto: f.forecasted_balance,
      realizado: f.actual_balance,
      receitas: f.forecasted_income,
      despesas: f.forecasted_expenses,
    }
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Carregando...</div>
      </div>
    )
  }

  if (!forecastSummary || forecastSummary.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
          <p className="text-gray-600 mt-1">Visão geral das suas finanças</p>
        </div>
        <div className="card text-center py-12">
          <p className="text-gray-500">Nenhuma previsão disponível ainda.</p>
          <p className="text-sm text-gray-400 mt-2">Comece adicionando receitas e despesas recorrentes.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
          <p className="text-gray-600 mt-1">Visão geral das suas finanças</p>
        </div>
      </div>

      {/* Cards de Resumo */}
      {currentForecast && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Saldo Previsto</p>
                <p className={`text-2xl font-bold mt-1 ${
                  currentForecast.forecasted_balance >= 0 ? 'text-success-600' : 'text-danger-600'
                }`}>
                  {currentForecast.forecasted_balance >= 0 ? '+' : ''}
                  {currentForecast.forecasted_balance.toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  })}
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-primary-500" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Receitas Previstas</p>
                <p className="text-2xl font-bold mt-1 text-success-600">
                  {currentForecast.forecasted_income.toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  })}
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-success-500" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Despesas Previstas</p>
                <p className="text-2xl font-bold mt-1 text-danger-600">
                  {currentForecast.forecasted_expenses.toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  })}
                </p>
              </div>
              <TrendingDown className="w-8 h-8 text-danger-500" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Diferença</p>
                <p className={`text-2xl font-bold mt-1 ${
                  currentForecast.difference >= 0 ? 'text-success-600' : 'text-danger-600'
                }`}>
                  {currentForecast.difference >= 0 ? '+' : ''}
                  {currentForecast.difference.toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  })}
                </p>
              </div>
              <Calendar className="w-8 h-8 text-gray-500" />
            </div>
          </div>
        </div>
      )}

      {/* Gráfico de Previsão */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">
            Previsão de Saldo ({forecastSummary.length} meses)
          </h3>
          {forecastSummary.length > 12 && (
            <p className="text-sm text-gray-500">
              ↻ Role horizontalmente para ver todos os meses
            </p>
          )}
        </div>
        <div className="overflow-x-auto -mx-6 px-6">
          <div style={{ minWidth: `${Math.max(1000, chartData.length * 100)}px` }}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData} margin={{ right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="month" 
                  angle={-45}
                  textAnchor="end"
                  height={100}
                  interval={0}
                />
                <YAxis />
                <Tooltip
                  formatter={(value: number) =>
                    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                  }
                />
                <Line
                  type="monotone"
                  dataKey="previsto"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  name="Previsto"
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="realizado"
                  stroke="#22c55e"
                  strokeWidth={2}
                  name="Realizado"
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Gráfico de Receitas vs Despesas */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Receitas vs Despesas Previstas</h3>
          {forecastSummary.length > 12 && (
            <p className="text-sm text-gray-500">
              ↻ Role horizontalmente para ver todos os meses
            </p>
          )}
        </div>
        <div className="overflow-x-auto -mx-6 px-6">
          <div style={{ minWidth: `${Math.max(1000, chartData.length * 100)}px` }}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} margin={{ right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="month"
                  angle={-45}
                  textAnchor="end"
                  height={100}
                  interval={0}
                />
                <YAxis />
                <Tooltip
                  formatter={(value: number) =>
                    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                  }
                />
                <Bar dataKey="receitas" fill="#22c55e" name="Receitas" />
                <Bar dataKey="despesas" fill="#ef4444" name="Despesas" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}

