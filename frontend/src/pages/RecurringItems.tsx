import { useEffect, useState } from 'react'
import { recurringItemsApi, RecurringItem } from '../lib/api'
import { Plus, Edit, Trash2, DollarSign, TrendingUp, TrendingDown } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { format } from 'date-fns'

export default function RecurringItems() {
  const [items, setItems] = useState<RecurringItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingItem, setEditingItem] = useState<RecurringItem | null>(null)
  const [filterType, setFilterType] = useState<'income' | 'expense' | ''>('')

  const { register, handleSubmit, reset, formState: { errors } } = useForm<RecurringItem>({
    defaultValues: {
      type: 'expense',
      frequency: 'monthly',
      start_date: format(new Date(), 'yyyy-MM-dd'),
    },
  })

  useEffect(() => {
    loadItems()
  }, [filterType])

  const loadItems = async () => {
    try {
      setLoading(true)
      const response = await recurringItemsApi.getAll(filterType || undefined)
      setItems(response.data)
    } catch (error) {
      console.error('Erro ao carregar itens:', error)
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (data: RecurringItem) => {
    try {
      if (editingItem?.id) {
        await recurringItemsApi.update(editingItem.id, data)
      } else {
        await recurringItemsApi.create(data)
      }
      reset()
      setShowModal(false)
      setEditingItem(null)
      loadItems()
    } catch (error) {
      console.error('Erro ao salvar item:', error)
    }
  }

  const handleEdit = (item: RecurringItem) => {
    setEditingItem(item)
    reset({
      ...item,
      start_date: item.start_date.split('T')[0],
      end_date: item.end_date ? item.end_date.split('T')[0] : undefined,
    })
    setShowModal(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Tem certeza que deseja excluir este item?')) return

    try {
      await recurringItemsApi.delete(id)
      loadItems()
    } catch (error) {
      console.error('Erro ao excluir item:', error)
    }
  }

  const handleNew = () => {
    setEditingItem(null)
    reset({
      name: '',
      amount: 0,
      type: 'expense',
      category: '',
      frequency: 'monthly',
      day_of_month: null,
      start_date: format(new Date(), 'yyyy-MM-dd'),
      end_date: null,
    })
    setShowModal(true)
  }

  const incomeItems = (items || []).filter((i) => i.type === 'income')
  const expenseItems = (items || []).filter((i) => i.type === 'expense')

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
          <h2 className="text-2xl font-bold text-gray-900">Itens Recorrentes</h2>
          <p className="text-gray-600 mt-1">Gerencie suas receitas e despesas recorrentes</p>
        </div>
        <button onClick={handleNew} className="btn btn-primary flex items-center">
          <Plus className="w-4 h-4 mr-2" />
          Novo Item
        </button>
      </div>

      {/* Filtros */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilterType('')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filterType === '' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Todos
        </button>
        <button
          onClick={() => setFilterType('income')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filterType === 'income' ? 'bg-success-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Receitas
        </button>
        <button
          onClick={() => setFilterType('expense')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filterType === 'expense' ? 'bg-danger-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Despesas
        </button>
      </div>

      {/* Lista de Itens */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Receitas */}
        {(!filterType || filterType === 'income') && (
          <div className="card">
            <div className="flex items-center mb-4">
              <TrendingUp className="w-5 h-5 text-success-500 mr-2" />
              <h3 className="text-lg font-semibold">Receitas</h3>
              <span className="ml-auto text-sm text-gray-600">
                {incomeItems.length} {incomeItems.length === 1 ? 'item' : 'itens'}
              </span>
            </div>
            <div className="space-y-3">
              {incomeItems.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Nenhuma receita cadastrada</p>
              ) : (
                incomeItems.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))
              )}
            </div>
          </div>
        )}

        {/* Despesas */}
        {(!filterType || filterType === 'expense') && (
          <div className="card">
            <div className="flex items-center mb-4">
              <TrendingDown className="w-5 h-5 text-danger-500 mr-2" />
              <h3 className="text-lg font-semibold">Despesas</h3>
              <span className="ml-auto text-sm text-gray-600">
                {expenseItems.length} {expenseItems.length === 1 ? 'item' : 'itens'}
              </span>
            </div>
            <div className="space-y-3">
              {expenseItems.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Nenhuma despesa cadastrada</p>
              ) : (
                expenseItems.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-xl font-bold mb-4">
              {editingItem ? 'Editar Item' : 'Novo Item Recorrente'}
            </h3>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="label">Nome</label>
                <input
                  {...register('name', { required: 'Nome é obrigatório' })}
                  className="input"
                  placeholder="Ex: Salário, Aluguel..."
                />
                {errors.name && <p className="text-danger-500 text-sm mt-1">{errors.name.message}</p>}
              </div>

              <div>
                <label className="label">Valor</label>
                <input
                  type="number"
                  step="0.01"
                  {...register('amount', { 
                    required: 'Valor é obrigatório', 
                    min: 0.01,
                    valueAsNumber: true 
                  })}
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
                  placeholder="Ex: Trabalho, Moradia, Alimentação..."
                />
              </div>

              <div>
                <label className="label">Frequência</label>
                <select {...register('frequency', { required: true })} className="input">
                  <option value="monthly">Mensal</option>
                  <option value="weekly">Semanal</option>
                  <option value="yearly">Anual</option>
                  <option value="one_time">Uma vez</option>
                </select>
              </div>

              <div>
                <label className="label">Dia do Mês (opcional)</label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  {...register('day_of_month', { valueAsNumber: true })}
                  className="input"
                  placeholder="Ex: 5 (dia 5 de cada mês)"
                />
              </div>

              <div>
                <label className="label">Data de Início</label>
                <input
                  type="date"
                  {...register('start_date', { required: true })}
                  className="input"
                />
              </div>

              <div>
                <label className="label">Data de Término (opcional)</label>
                <input type="date" {...register('end_date')} className="input" />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    setEditingItem(null)
                    reset()
                  }}
                  className="btn btn-secondary flex-1"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary flex-1">
                  {editingItem ? 'Salvar' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function ItemCard({
  item,
  onEdit,
  onDelete,
}: {
  item: RecurringItem
  onEdit: (item: RecurringItem) => void
  onDelete: (id: number) => void
}) {
  const frequencyLabels: Record<string, string> = {
    monthly: 'Mensal',
    weekly: 'Semanal',
    yearly: 'Anual',
    one_time: 'Uma vez',
  }

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h4 className="font-semibold text-gray-900">{item.name}</h4>
            <span
              className={`px-2 py-1 rounded text-xs font-medium ${
                item.type === 'income'
                  ? 'bg-success-100 text-success-700'
                  : 'bg-danger-100 text-danger-700'
              }`}
            >
              {item.type === 'income' ? 'Receita' : 'Despesa'}
            </span>
          </div>
          <p className="text-lg font-bold mt-1">
            {item.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </p>
          <div className="mt-2 space-y-1 text-sm text-gray-600">
            {item.category && <p>Categoria: {item.category}</p>}
            <p>Frequência: {frequencyLabels[item.frequency]}</p>
            {item.day_of_month && <p>Dia: {item.day_of_month}</p>}
          </div>
        </div>
        <div className="flex gap-2 ml-4">
          <button
            onClick={() => onEdit(item)}
            className="p-2 text-gray-600 hover:text-primary-600 hover:bg-primary-50 rounded transition-colors"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => item.id && onDelete(item.id)}
            className="p-2 text-gray-600 hover:text-danger-600 hover:bg-danger-50 rounded transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

