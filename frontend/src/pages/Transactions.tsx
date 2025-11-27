import { useEffect, useState } from 'react'
import { transactionsApi, Transaction } from '../lib/api'
import { Plus, Receipt } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export default function Transactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<Transaction>({
    defaultValues: {
      type: 'expense',
      date: format(new Date(), 'yyyy-MM-dd'),
      amount: 0,
    },
  })

  useEffect(() => {
    loadTransactions()
  }, [])

  const loadTransactions = async () => {
    try {
      setLoading(true)
      const response = await transactionsApi.getAll()
      setTransactions(response.data || [])
    } catch (error) {
      console.error('Erro ao carregar transações:', error)
      setTransactions([])
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (data: Transaction) => {
    try {
      await transactionsApi.create(data)
      reset()
      setShowModal(false)
      loadTransactions()
    } catch (error) {
      console.error('Erro ao criar transação:', error)
    }
  }

  const incomeTransactions = (transactions || []).filter((t) => t.type === 'income')
  const expenseTransactions = (transactions || []).filter((t) => t.type === 'expense')

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Transações</h2>
          <p className="text-gray-600 mt-1">Registre suas receitas e despesas</p>
        </div>
        <button
          onClick={() => {
            reset({
              type: 'expense',
              date: format(new Date(), 'yyyy-MM-dd'),
              amount: 0,
              name: '',
              category: '',
              notes: '',
            })
            setShowModal(true)
          }}
          className="btn btn-primary flex items-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nova Transação
        </button>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total de Receitas</p>
              <p className="text-2xl font-bold text-success-600 mt-1">
                {incomeTransactions
                  .reduce((sum, t) => sum + t.amount, 0)
                  .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </p>
            </div>
            <Receipt className="w-8 h-8 text-success-500" />
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total de Despesas</p>
              <p className="text-2xl font-bold text-danger-600 mt-1">
                {expenseTransactions
                  .reduce((sum, t) => sum + t.amount, 0)
                  .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </p>
            </div>
            <Receipt className="w-8 h-8 text-danger-500" />
          </div>
        </div>
      </div>

      {/* Lista de Transações */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Histórico</h3>
        {transactions.length === 0 ? (
          <p className="text-gray-500 text-center py-8">Nenhuma transação registrada</p>
        ) : (
          <div className="space-y-3">
            {transactions.map((transaction) => (
              <div
                key={transaction.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-gray-900">{transaction.name}</h4>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        transaction.type === 'income'
                          ? 'bg-success-100 text-success-700'
                          : 'bg-danger-100 text-danger-700'
                      }`}
                    >
                      {transaction.type === 'income' ? 'Receita' : 'Despesa'}
                    </span>
                  </div>
                  <div className="mt-1 text-sm text-gray-600">
                    {transaction.category && <span>{transaction.category} • </span>}
                    <span>{format(new Date(transaction.date), "dd 'de' MMM 'de' yyyy", { locale: ptBR })}</span>
                  </div>
                  {transaction.notes && (
                    <p className="text-sm text-gray-500 mt-1">{transaction.notes}</p>
                  )}
                </div>
                <div className="text-right">
                  <p
                    className={`text-lg font-bold ${
                      transaction.type === 'income' ? 'text-success-600' : 'text-danger-600'
                    }`}
                  >
                    {transaction.type === 'income' ? '+' : '-'}
                    {transaction.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-xl font-bold mb-4">Nova Transação</h3>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="label">Nome</label>
                <input
                  {...register('name', { required: 'Nome é obrigatório' })}
                  className="input"
                  placeholder="Ex: Compra no supermercado..."
                />
                {errors.name && <p className="text-danger-500 text-sm mt-1">{errors.name.message}</p>}
              </div>

              <div>
                <label className="label">Valor</label>
                <input
                  type="number"
                  step="0.01"
                  {...register('amount', { required: 'Valor é obrigatório', min: 0.01 })}
                  className="input"
                  placeholder="0.00"
                />
                {errors.amount && <p className="text-danger-500 text-sm mt-1">{errors.amount.message}</p>}
              </div>

              <div>
                <label className="label">Tipo</label>
                <select {...register('type', { required: true })} className="input">
                  <option value="income">Receita</option>
                  <option value="expense">Despesa</option>
                </select>
              </div>

              <div>
                <label className="label">Categoria</label>
                <input
                  {...register('category')}
                  className="input"
                  placeholder="Ex: Alimentação, Transporte..."
                />
              </div>

              <div>
                <label className="label">Data</label>
                <input
                  type="date"
                  {...register('date', { required: true })}
                  className="input"
                />
              </div>

              <div>
                <label className="label">Observações (opcional)</label>
                <textarea
                  {...register('notes')}
                  className="input"
                  rows={3}
                  placeholder="Adicione observações sobre esta transação..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    reset()
                  }}
                  className="btn btn-secondary flex-1"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary flex-1">
                  Criar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

