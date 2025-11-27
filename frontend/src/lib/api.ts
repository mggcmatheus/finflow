import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
    // TODO: Substituir por JWT token quando autenticação estiver pronta
    'X-User-ID': '1',
  },
})

export interface RecurringItem {
  id?: number
  user_id?: number
  name: string
  amount: number
  type: 'income' | 'expense'
  category: string
  frequency: 'monthly' | 'weekly' | 'yearly' | 'one_time'
  day_of_month?: number | null
  start_date: string
  end_date?: string | null
}

export interface Transaction {
  id?: number
  user_id?: number
  recurring_item_id?: number | null
  name: string
  amount: number
  type: 'income' | 'expense'
  category: string
  date: string
  notes?: string
}

export interface ForecastSummary {
  month: number
  year: number
  forecasted_income: number
  forecasted_expenses: number
  forecasted_balance: number
  actual_income: number
  actual_expenses: number
  actual_balance: number
  difference: number
}

export const recurringItemsApi = {
  getAll: (type?: string) => api.get<RecurringItem[]>('/recurring-items', { params: { type } }),
  create: (item: RecurringItem) => api.post<RecurringItem>('/recurring-items', item),
  update: (id: number, item: RecurringItem) => api.put<RecurringItem>(`/recurring-items/${id}`, item),
  delete: (id: number) => api.delete(`/recurring-items/${id}`),
}

export const transactionsApi = {
  getAll: (startDate?: string, endDate?: string) => 
    api.get<Transaction[]>('/transactions', { params: { start_date: startDate, end_date: endDate } }),
  create: (transaction: Transaction) => api.post<Transaction>('/transactions', transaction),
}

export const forecastsApi = {
  get: (month?: number, year?: number) => 
    api.get<ForecastSummary>('/forecasts', { params: { month, year } }),
  getSummary: (months: number = 0) => 
    api.get<ForecastSummary[]>('/forecasts/summary', { params: { months: months || 0 } }),
}

export default api

