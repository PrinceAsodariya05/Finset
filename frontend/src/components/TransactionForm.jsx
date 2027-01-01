import { useState } from 'react'
import { Plus, X, TrendingUp, TrendingDown, CurrencyDollar, Shield, Menu } from 'lucide-react'

const TransactionForm = ({ onAddTransaction }) => {
  const [form, setForm] = useState({
    type: 'expense',
    name: '',
    amount: '',
    category: 'food',
    date: new Date().toISOString().split('T')[0],
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm({ ...form, [name]: value })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.amount) return

    const transaction = {
      id: Date.now(),
      type: form.type,
      name: form.name.trim(),
      amount: parseFloat(form.amount),
      category: form.category,
      date: form.date,
    }

    onAddTransaction(transaction)
    setForm({
      type: 'expense',
      name: '',
      amount: '',
      category: 'food',
      date: new Date().toISOString().split('T')[0],
    })
  }

  return (
    <div className="glass-card card p-6 mb-6">
      <h3 className="font-display font-semibold text-lg mb-4">Add Transaction</h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-secondary mb-2">Transaction Name</label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Zomato, Salary, Rent"
              required
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm text-secondary mb-2">Amount (₹)</label>
            <input
              type="number"
              name="amount"
              value={form.amount}
              onChange={handleChange}
              placeholder="0"
              required
              className="input-field"
              inputMode="numeric"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm text-secondary mb-2">Type</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="type"
                value="income"
                checked={form.type === 'income'}
                onChange={(e) => setForm({ ...form, type: 'income' })}
                className="rounded border-accent"
              />
              <span>Income</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="type"
                value="expense"
                checked={form.type === 'expense'}
                onChange={(e) => setForm({ ...form, type: 'expense' })}
                className="rounded border-pink"
              />
              <span>Expense</span>
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm text-secondary mb-2">Category</label>
          <select name="category" value={form.category} onChange={handleChange} className="input-field">
            <option value="food">Food</option>
            <option value="shopping">Shopping</option>
            <option value="transport">Transport</option>
            <option value="bills">Bills</option>
            <option value="others">Others</option>
          </select>
        </div>

        <div>
          <label className="block text-sm text-secondary mb-2">Date</label>
          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            className="input-field"
          />
        </div>

        <button
          type="submit"
          className="btn-primary w-full"
        >
          {form.type === 'income' ? 'Record Income' : 'Add Expense'}
        </button>
      </form>
    </div>
  )
}

export default TransactionForm
