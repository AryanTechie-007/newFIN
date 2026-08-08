import React, { useState } from 'react';
import { 
  ShieldAlert, 
  AlertOctagon, 
  CheckCircle2, 
  BellRing, 
  Plus, 
  Zap, 
  Clock,
  ShieldCheck,
  Sliders,
  Check,
  FolderPlus
} from 'lucide-react';
import { TRANSACTIONS } from '../data/mockFinancialData';
import { transactionService } from '../services/transactionService';

export default function NovaGuardianView({ budgets, setBudgets, userProfile, setUserProfile }) {
  const currency = userProfile?.currency || '₹';
  const [recentTxs, setRecentTxs] = useState(TRANSACTIONS);

  // New Quick Transaction logger state
  const [newDesc, setNewDesc] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCat, setNewCat] = useState(budgets[0]?.category || 'Food & Dining');

  // Custom Category Spending Limit Editor State
  const [editingLimits, setEditingLimits] = useState(() => 
    budgets.reduce((acc, b) => ({ ...acc, [b.category]: b.limit }), {})
  );
  const [isEditingLimits, setIsEditingLimits] = useState(false);
  const [newCustomCategory, setNewCustomCategory] = useState('');
  const [newCustomLimit, setNewCustomLimit] = useState('');

  // Handle adding a new transaction
  const handleAddTransaction = async (e) => {
    e.preventDefault();
    if (!newDesc || !newAmount) return;

    const amt = Number(newAmount);
    if (isNaN(amt) || amt <= 0) return;
    
    const selectedCategory = newCat || budgets[0]?.category || 'Food & Dining';

    const newTx = {
      id: `tx-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      description: newDesc,
      amount: amt,
      category: selectedCategory,
      merchant: newDesc.split(' ')[0],
      type: 'debit'
    };

    setRecentTxs(prev => [newTx, ...prev]);
    await transactionService.createTransaction(newTx);

    // Update total spent & surplus in user profile dynamically
    if (setUserProfile) {
      setUserProfile(prev => {
        const income = prev.monthlyIncome || 0;
        const newSpent = (prev.totalSpentThisMonth || 0) + amt;
        const newSurplus = Math.max(0, income - newSpent);
        const newRate = income > 0 ? Number(((newSurplus / income) * 100).toFixed(1)) : 0;
        return {
          ...prev,
          totalSpentThisMonth: newSpent,
          currentSavings: newSurplus,
          savingsRate: newRate
        };
      });
    }

    // Update budget category progress dynamically
    const updatedBudgets = budgets.map(b => {
      if (b.category === selectedCategory) {
        const newSpent = (b.spent || 0) + amt;
        const limit = b.limit || 1;
        const newPct = Math.round((newSpent / limit) * 100);
        let newStatus = 'normal';
        if (newPct >= 100) newStatus = 'exceeded';
        else if (newPct >= 80) newStatus = 'warning';
        return {
          ...b,
          spent: newSpent,
          percent: newPct,
          percentage: newPct,
          status: newStatus
        };
      }
      return b;
    });

    setBudgets(updatedBudgets);
    await transactionService.updateBudgets(updatedBudgets);

    setNewDesc('');
    setNewAmount('');
  };

  // Handle saving spending limits and new custom category inputs
  const handleSaveSpendingLimits = async (e) => {
    e.preventDefault();
    
    let updated = budgets.map(b => {
      const newLimit = Number(editingLimits[b.category] ?? b.limit);
      const limitVal = !isNaN(newLimit) && newLimit > 0 ? newLimit : b.limit;
      const spentVal = b.spent || 0;
      const pct = Math.round((spentVal / limitVal) * 100);
      let status = 'normal';
      if (pct >= 100) status = 'exceeded';
      else if (pct >= 80) status = 'warning';

      return {
        ...b,
        limit: limitVal,
        percent: pct,
        percentage: pct,
        status
      };
    });

    // Add new custom category if provided
    if (newCustomCategory.trim() && newCustomLimit) {
      const customLimitNum = Number(newCustomLimit);
      if (!isNaN(customLimitNum) && customLimitNum > 0) {
        const catName = newCustomCategory.trim();
        if (!updated.some(b => b.category.toLowerCase() === catName.toLowerCase())) {
          updated.push({
            category: catName,
            spent: 0,
            limit: customLimitNum,
            percent: 0,
            percentage: 0,
            status: 'normal',
            color: '#10b981'
          });
        }
      }
    }

    setBudgets(updated);
    await transactionService.updateBudgets(updated);
    setIsEditingLimits(false);
    setNewCustomCategory('');
    setNewCustomLimit('');
  };

  const handleAutoFillAiCaps = () => {
    const inc = userProfile?.monthlyIncome || 95000;
    setEditingLimits(prev => ({
      ...prev,
      'Food & Dining': Math.round(inc * 0.15),
      'Shopping & Lifestyle': Math.round(inc * 0.12),
      'Transport': Math.round(inc * 0.08),
      'Bills & Utilities': Math.round(inc * 0.10),
      'Subscriptions': Math.round(inc * 0.03)
    }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Title Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.02em' }}>
            Real-Time Budget Guardian
          </h1>
          <p style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>
            Nova streams transaction logs live and enforces category thresholds to protect cash flow surplus.
          </p>
        </div>

        <button 
          onClick={() => {
            setEditingLimits(budgets.reduce((acc, b) => ({ ...acc, [b.category]: b.limit }), {}));
            setIsEditingLimits(!isEditingLimits);
          }}
          className="btn btn-outline"
          style={{ fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <Sliders size={15} />
          <span>{isEditingLimits ? 'Close Limit Editor' : 'Customize Spending Limits'}</span>
        </button>
      </div>

      {/* Optional Spending Limits & Categories Customization Panel */}
      {isEditingLimits && (
        <div className="card" style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div className="card-title" style={{ margin: 0 }}>
              <Sliders size={18} color="#005f41" />
              <span>Customize Spending Caps & Add Categories</span>
            </div>
            <button 
              type="button"
              onClick={handleAutoFillAiCaps}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '11px', color: '#059669', gap: '4px' }}
              title="Auto-calculate category caps based on your monthly income"
            >
              <Zap size={13} color="#059669" /> Auto-Fill AI Recommended Caps (Food, Shopping, etc.)
            </button>
          </div>

          <form onSubmit={handleSaveSpendingLimits} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
              {budgets.map((b) => (
                <div key={b.category} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: '#334155' }}>
                    {b.category} Limit (₹)
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={editingLimits[b.category] ?? b.limit}
                    onChange={(e) => setEditingLimits({ ...editingLimits, [b.category]: e.target.value })}
                    min="1"
                    required
                  />
                </div>
              ))}
            </div>

            {/* Add Custom Category Row */}
            <div style={{ paddingTop: '12px', borderTop: '1px dashed #cbd5e1' }}>
              <div style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FolderPlus size={14} color="#059669" />
                <span>Add New Custom Category Limit</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <input
                  type="text"
                  className="input"
                  placeholder="New Category Name (e.g. Healthcare, Travel)"
                  value={newCustomCategory}
                  onChange={(e) => setNewCustomCategory(e.target.value)}
                />
                <input
                  type="number"
                  className="input"
                  placeholder="Monthly Cap Amount (₹)"
                  value={newCustomLimit}
                  onChange={(e) => setNewCustomLimit(e.target.value)}
                  min="1"
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
              <button 
                type="button" 
                className="btn btn-outline btn-sm"
                onClick={() => setIsEditingLimits(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-emerald btn-sm" style={{ gap: '6px' }}>
                <Check size={14} />
                <span>Save Spending Limits & Apply</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Grid: Category Limit Gauges + Transaction Stream & Alert System */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '24px' }}>
        
        {/* Left Column: Real-Time Budget Progress Meters */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="card-title" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={18} color="#059669" />
              <span>Category Spending Thresholds & Limits</span>
            </div>
            <span className="mono" style={{ fontSize: '11px', color: '#64748b' }}>
              {budgets.length} Active Categories
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {budgets.map((b, idx) => {
              const spent = b?.spent || 0;
              const limit = b?.limit || 1;
              const currentPct = Math.round((spent / limit) * 100);
              
              const isExceeded = currentPct >= 100;
              const isWarning = currentPct >= 80 && currentPct < 100;

              return (
                <div 
                  key={idx}
                  style={{
                    padding: '16px',
                    backgroundColor: '#ffffff',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid',
                    borderColor: isExceeded ? '#fecaca' : isWarning ? '#fde68a' : '#e2e8f0'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>
                        {b.category}
                      </span>
                      {isExceeded && <span className="badge badge-nova">LIMIT EXCEEDED</span>}
                      {isWarning && <span className="badge badge-iris">APPROACHING LIMIT</span>}
                      {!isExceeded && !isWarning && <span className="badge" style={{ backgroundColor: '#dcfce7', color: '#15803d' }}>HEALTHY</span>}
                    </div>

                    <span className="mono" style={{
                      fontSize: '13px',
                      fontWeight: '700',
                      color: isExceeded ? '#dc2626' : isWarning ? '#d97706' : '#059669'
                    }}>
                      {currentPct}%
                    </span>
                  </div>

                  <div className="progress-track" style={{ height: '8px', marginTop: '10px' }}>
                    <div 
                      className="progress-fill" 
                      style={{ 
                        width: `${Math.min(100, currentPct)}%`, 
                        backgroundColor: isExceeded ? '#dc2626' : isWarning ? '#d97706' : '#059669' 
                      }} 
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginTop: '8px' }}>
                    <span style={{ color: '#64748b' }}>
                      Spent: <strong className="mono" style={{ color: '#0f172a' }}>₹{spent.toLocaleString()}</strong>
                    </span>
                    <span style={{ color: '#64748b' }}>
                      Limit: <strong className="mono" style={{ color: '#0f172a' }}>₹{limit.toLocaleString()}</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Quick Expense Logger & Nova Stream */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Quick Expense Logger */}
          <div className="card">
            <div className="card-title">
              <Plus size={16} color="#059669" />
              <span>Log User Expense Input</span>
            </div>
            
            <form onSubmit={handleAddTransaction} style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input
                type="text"
                className="input"
                placeholder="Merchant / Expense Description (e.g. Swiggy Gourmet)"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                required
              />
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input
                  type="number"
                  className="input"
                  placeholder="Amount (₹)"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  required
                />
                
                <select 
                  className="input" 
                  value={newCat} 
                  onChange={(e) => setNewCat(e.target.value)}
                >
                  {budgets.map((b) => (
                    <option key={b.category} value={b.category}>
                      {b.category}
                    </option>
                  ))}
                </select>
              </div>

              <button type="submit" className="btn btn-emerald btn-sm" style={{ marginTop: '4px' }}>
                <Zap size={14} />
                <span>Log Expense & Check Nova</span>
              </button>
            </form>
          </div>

          {/* Streamed Log */}
          <div className="card" style={{ flex: 1 }}>
            <div className="card-title" style={{ justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={16} color="#64748b" />
                <span>Streamed Transactions</span>
              </div>
              <span className="mono" style={{ fontSize: '11px', color: '#64748b' }}>
                {recentTxs.length} Logged
              </span>
            </div>

            <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto' }}>
              {recentTxs.slice(0, 6).map((tx) => (
                <div 
                  key={tx.id}
                  style={{
                    padding: '8px 10px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '12px'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: '600', color: '#0f172a' }}>{tx.merchant}</div>
                    <div style={{ fontSize: '10px', color: '#64748b' }}>{tx.category} • {tx.date}</div>
                  </div>
                  <span className="mono" style={{ fontWeight: '600', color: tx.type === 'credit' ? '#059669' : '#dc2626' }}>
                    {tx.type === 'credit' ? '+' : '-'}₹{tx.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

