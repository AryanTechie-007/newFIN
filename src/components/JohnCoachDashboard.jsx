import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, 
  Send, 
  Sparkles, 
  ChevronDown, 
  ChevronUp, 
  TrendingUp, 
  Lightbulb, 
  Target, 
  ShieldAlert,
  ArrowRight,
  Tv,
  Utensils,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Plus,
  History,
  Globe,
  Sliders,
  Wallet,
  Zap
} from 'lucide-react';
import { 
  AGENTS, 
  runOrchestratorQuery 
} from '../data/mockFinancialData';
import { askGeminiJohn } from '../services/geminiService';
import { conversationService } from '../services/conversationService';
import FormattedText from './FormattedText';

import { transactionService } from '../services/transactionService';

export default function JohnCoachDashboard({ userProfile, goals, onAcceptGoal, setActiveTab, budgets, setBudgets, showNotification }) {
  const userName = userProfile?.name || 'User';
  const surplus = userProfile?.currentSavings || (userProfile?.monthlyIncome - userProfile?.fixedExpenses) || 0;
  const currency = userProfile?.currency || '₹';

  const userKey = userProfile?.email ? userProfile.email.toLowerCase().replace(/[^a-z0-9]/g, '_') : 'guest';
  const userChatMessagesKey = `finmate_chat_messages_${userKey}`;
  const userChatHistoryKey = `finmate_chat_history_sessions_${userKey}`;

  const getInitialMessages = () => [
    {
      id: 'init-1',
      sender: 'john',
      text: `Hello ${userName}! 👋 I am **John**, your Master AI Financial Coach.\n\nI have analyzed your cash flow alongside **Sentinel**, **Iris**, **Atlas**, and **Nova**:\n\n- **Monthly Net Income**: ${currency}${userProfile?.monthlyIncome?.toLocaleString() || '0'}\n- **Monthly Net Surplus**: ${currency}${surplus.toLocaleString()}\n\nHow can our team help guide your money decisions today?`,
      hasIntervenerCard: true,
      intervenerData: {
        agent: "INTERVENER AGENT",
        title: "Unused Subscriptions Detected",
        detail: "3 streaming services haven't been used in 45 days.",
        action: "Review & Cancel"
      },
      timestamp: 'Just now'
    }
  ];

  const [activeConversationId, setActiveConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [appliedCaps, setAppliedCaps] = useState({});
  
  const [messages, setMessages] = useState(() => {
    try {
      const cached = localStorage.getItem(userChatMessagesKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return getInitialMessages();
  });

  const [inputQuery, setInputQuery] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [expandedTraceId, setExpandedTraceId] = useState(null);
  const [acceptedGoals, setAcceptedGoals] = useState({});
  const [declinedGoals, setDeclinedGoals] = useState({});
  const chatEndRef = useRef(null);

  const [historySessions, setHistorySessions] = useState(() => {
    try {
      const cached = localStorage.getItem(userChatHistoryKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return [
      {
        id: 'session-default',
        title: 'Initial Financial Coaching Session',
        date: new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
        messages: messages
      }
    ];
  });

  // Reload user-scoped messages when switching logged-in user accounts
  useEffect(() => {
    try {
      const cachedMsgs = localStorage.getItem(userChatMessagesKey);
      if (cachedMsgs) {
        const parsed = JSON.parse(cachedMsgs);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        } else {
          setMessages(getInitialMessages());
        }
      } else {
        setMessages(getInitialMessages());
      }

      const cachedHistory = localStorage.getItem(userChatHistoryKey);
      if (cachedHistory) {
        const parsedHistory = JSON.parse(cachedHistory);
        if (Array.isArray(parsedHistory) && parsedHistory.length > 0) {
          setHistorySessions(parsedHistory);
          return;
        }
      }

      setHistorySessions([
        {
          id: 'session-default',
          title: 'Initial Financial Coaching Session',
          date: new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
          messages: getInitialMessages()
        }
      ]);
    } catch (e) {}
  }, [userKey]);

  // Sync active messages to current session in user-scoped historySessions and localStorage
  useEffect(() => {
    try {
      if (messages && messages.length > 0) {
        localStorage.setItem(userChatMessagesKey, JSON.stringify(messages));
        
        // Update current active session in historySessions list
        setHistorySessions(prev => {
          const currentId = activeConversationId || 'session-default';
          const existingIdx = prev.findIndex(s => s.id === currentId);
          const firstUserMsg = messages.find(m => m.sender === 'user')?.text;
          const sessionTitle = firstUserMsg ? (firstUserMsg.length > 30 ? firstUserMsg.slice(0, 30) + '...' : firstUserMsg) : 'Financial Coaching Session';

          const updatedSession = {
            id: currentId,
            title: sessionTitle,
            date: new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
            messages: messages
          };

          let newList;
          if (existingIdx >= 0) {
            newList = [...prev];
            newList[existingIdx] = updatedSession;
          } else {
            newList = [updatedSession, ...prev];
          }

          try {
            localStorage.setItem(userChatHistoryKey, JSON.stringify(newList));
          } catch (e) {}
          return newList;
        });
      }
    } catch (e) {
      console.warn('Failed to save chat to localStorage:', e.message);
    }
  }, [messages, activeConversationId, userChatMessagesKey, userChatHistoryKey]);

  const handleSelectSession = (session) => {
    setActiveConversationId(session.id);
    if (Array.isArray(session.messages) && session.messages.length > 0) {
      setMessages(session.messages);
    }
    setShowHistoryModal(false);
  };

  const handleDeleteSession = (sessionId, e) => {
    e.stopPropagation();
    setHistorySessions(prev => {
      const filtered = prev.filter(s => s.id !== sessionId);
      try {
        localStorage.setItem(userChatHistoryKey, JSON.stringify(filtered));
      } catch (err) {}
      return filtered;
    });
  };

  const handleClearAllHistory = () => {
    try {
      localStorage.removeItem(userChatHistoryKey);
      localStorage.removeItem(userChatMessagesKey);
      localStorage.removeItem('finmate_chat_history_sessions');
      localStorage.removeItem('finmate_chat_messages');
    } catch (e) {}

    setHistorySessions([]);
    setActiveConversationId(null);
    setMessages(getInitialMessages());
    setShowHistoryModal(false);
    if (showNotification) {
      showNotification('History Cleared!', 'All chat history for this account has been permanently cleared.');
    }
  };

  // Load conversation history on mount
  useEffect(() => {
    async function loadHistory() {
      try {
        const res = await conversationService.getConversations();
        if (res.success && res.conversations.length > 0) {
          setConversations(res.conversations);
        }
      } catch (err) {
        console.warn('Failed to load conversations from backend:', err);
      }
    }
    loadHistory();
  }, []);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isThinking]);

  const handleSend = async (textToSend) => {
    if (isThinking) return;
    const rawVal = textToSend || inputQuery;
    const queryText = typeof rawVal === 'string' ? rawVal : (rawVal?.query || rawVal?.label || '');
    if (!queryText || !queryText.trim()) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInputQuery('');
    setIsThinking(true);

    // Send through API service layer (which proxies to backend AI orchestrator)
    const geminiResult = await askGeminiJohn(queryText, userProfile, goals, activeConversationId);

    const johnText = geminiResult.text;
    const traces = geminiResult.traces || [];
    const proposedGoal = geminiResult.proposedGoal;

    const johnMsg = {
      id: `john-${Date.now()}`,
      sender: 'john',
      text: johnText,
      traces: traces.length > 0 ? traces : undefined,
      scrapedPriceInfo: geminiResult.scrapedPriceInfo || undefined,
      recommendedCaps: geminiResult.recommendedCaps || undefined,
      proposedGoal: proposedGoal || undefined,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    if (geminiResult.conversationId) {
      setActiveConversationId(geminiResult.conversationId);
    }

    setMessages(prev => [...prev, johnMsg]);
    setIsThinking(false);
    setExpandedTraceId(johnMsg.id);
  };

  const handleApplyRecommendedCaps = async (msgId, recCapsObj) => {
    if (!recCapsObj || !recCapsObj.caps) return;
    const caps = recCapsObj.caps;

    if (budgets && setBudgets) {
      const updatedBudgets = budgets.map(b => {
        const newCap = caps[b.category];
        if (newCap != null) {
          const pct = Math.round(((b.spent || 0) / (newCap || 1)) * 100);
          let status = 'normal';
          if (pct >= 100) status = 'exceeded';
          else if (pct >= 80) status = 'warning';

          return {
            ...b,
            limit: newCap,
            percent: pct,
            percentage: pct,
            status
          };
        }
        return b;
      });

      setBudgets(updatedBudgets);
      await transactionService.updateBudgets(updatedBudgets);
    }

    setAppliedCaps(prev => ({ ...prev, [msgId]: true }));
    if (showNotification) {
      showNotification("Nova Caps Updated!", "Nova & Iris category spending caps applied to your dashboard.");
    }
  };

  const handleAcceptProposal = (msgId, proposedGoal) => {
    const newGoalObj = {
      id: `goal-${Date.now()}`,
      name: proposedGoal.name,
      priority: proposedGoal.priority || "MEDIUM PRIORITY",
      current: 0,
      target: proposedGoal.target,
      targetDate: "Expected in 12 months",
      category: proposedGoal.category || "Asset",
      iconType: proposedGoal.iconType || "target",
      monthlyAdd: proposedGoal.monthlyAdd || 5000
    };

    onAcceptGoal(newGoalObj);
    setAcceptedGoals(prev => ({ ...prev, [msgId]: true }));
  };

  const handleDeclineProposal = (msgId) => {
    setDeclinedGoals(prev => ({ ...prev, [msgId]: true }));
  };

  const handleNewConversation = async () => {
    const newSessionId = `session-${Date.now()}`;
    setActiveConversationId(newSessionId);
    
    try {
      const res = await conversationService.createConversation('New Financial Session');
      if (res.success && res.conversation) {
        setConversations(prev => [res.conversation, ...prev]);
      }
    } catch (err) {}

    const freshMessages = [
      {
        id: `init-${Date.now()}`,
        sender: 'john',
        text: `Hello ${userName}! 👋 New coaching session started. How can John and the agent team assist you?`,
        timestamp: 'Just now'
      }
    ];

    setMessages(freshMessages);
    setShowHistoryModal(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Top Cash Flow Overview Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        {/* Monthly Income Card */}
        <div className="card" style={{ padding: '18px 20px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Monthly Net Income</span>
            <div style={{ padding: '6px', backgroundColor: '#ecfdf5', borderRadius: '8px', color: '#059669' }}>
              <Wallet size={16} />
            </div>
          </div>
          <div className="mono" style={{ fontSize: '22px', fontWeight: '800', color: '#0f172a', marginTop: '8px' }}>
            {currency}{(userProfile?.monthlyIncome || 95000).toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: '#059669', marginTop: '4px', fontWeight: '600' }}>
            Active Cash Flow Base
          </div>
        </div>

        {/* Fixed Expenses Card */}
        <div className="card" style={{ padding: '18px 20px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Fixed Housing & Bills</span>
            <div style={{ padding: '6px', backgroundColor: '#fff1f2', borderRadius: '8px', color: '#e11d48' }}>
              <ShieldAlert size={16} />
            </div>
          </div>
          <div className="mono" style={{ fontSize: '22px', fontWeight: '800', color: '#0f172a', marginTop: '8px' }}>
            {currency}{(userProfile?.fixedExpenses || 30000).toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
            Fixed Monthly Obligations
          </div>
        </div>

        {/* Net Monthly Surplus Card */}
        <div className="card" style={{ padding: '18px 20px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Net Monthly Surplus</span>
            <div style={{ padding: '6px', backgroundColor: '#eff6ff', borderRadius: '8px', color: '#2563eb' }}>
              <TrendingUp size={16} />
            </div>
          </div>
          <div className="mono" style={{ fontSize: '22px', fontWeight: '800', color: '#059669', marginTop: '8px' }}>
            {currency}{surplus.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: '#059669', marginTop: '4px', fontWeight: '600' }}>
            Available for Savings & Goals
          </div>
        </div>

        {/* Agent System Status Card */}
        <div className="card" style={{ padding: '18px 20px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', fontWeight: '600', color: '#64748b' }}>AI Multi-Agent Team</span>
            <div style={{ padding: '6px', backgroundColor: '#f5f3ff', borderRadius: '8px', color: '#7c3aed' }}>
              <Sparkles size={16} />
            </div>
          </div>
          <div style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block' }}></span>
            <span>4 Specialists Active</span>
          </div>
          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
            Sentinel, Iris, Nova, Atlas
          </div>
        </div>
      </div>

      {/* Quick AI Action Chips */}
      <div className="card" style={{ padding: '16px 20px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Lightbulb size={15} color="#059669" />
          <span>Interactive AI Coaching Prompts (Click chip to ask John & agents):</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {[
            { label: "📱 Can I afford an iPhone 16 on EMI?", query: "Can I afford buying an iPhone 16 on EMI or upfront this month?" },
            { label: "🍔 Recommend budget limits for Food & Dining", query: "How much money should I spend on Food & Dining?" },
            { label: "🎬 Audit my streaming subscriptions", query: "Audit my recurring subscriptions and recommend savings." },
            { label: "🛡️ How fast can I build an Emergency Fund?", query: "Atlas, how fast can I build a 6-month Emergency Fund?" }
          ].map((chip, idx) => (
            <button
              key={idx}
              onClick={() => {
                setIsChatOpen(true);
                handleSend(chip.query);
              }}
              className="btn btn-secondary btn-sm"
              style={{
                fontSize: '12px',
                padding: '6px 14px',
                backgroundColor: '#f8fafc',
                border: '1px solid #cbd5e1',
                color: '#1e293b',
                borderRadius: '20px',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              <span>{chip.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Layout Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px' }}>
         {/* Left Column: Coach AI Session */}
        {!isChatOpen ? (
          <div 
            onClick={() => setIsChatOpen(true)}
            className="card" 
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              padding: '24px', 
              backgroundColor: '#ffffff',
              border: '1.5px solid #059669',
              borderRadius: '16px',
              boxShadow: '0 4px 20px rgba(5, 150, 105, 0.08)',
              cursor: 'pointer',
              transition: 'all 0.25s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                backgroundColor: '#005f41',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                boxShadow: '0 4px 12px rgba(0, 95, 65, 0.2)'
              }}>
                <Bot size={26} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', fontFamily: 'var(--font-serif)' }}>
                    John — Master AI Financial Coach
                  </h3>
                  <span className="badge badge-emerald">INTERACTIVE CHATBOT</span>
                </div>
                <p style={{ fontSize: '13px', color: '#64748b', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={14} color="#059669" />
                  <span>Click panel to expand chatbot interface & talk directly with John and team.</span>
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button 
                onClick={(e) => { e.stopPropagation(); setShowHistoryModal(true); }}
                className="btn btn-secondary"
                style={{ fontSize: '12px', padding: '8px 14px', gap: '6px' }}
                title="View Chat History"
              >
                <History size={15} color="#059669" />
                <span>History</span>
              </button>
              <button 
                className="btn btn-emerald"
                style={{ gap: '8px', padding: '10px 18px', fontSize: '13px' }}
              >
                <span>Open Chatbot Interface</span>
                <ChevronDown size={16} />
              </button>
            </div>
          </div>
        ) : (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '670px', padding: 0 }}>
            
            {/* Header */}
            <div style={{
              padding: '16px 24px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#ffffff',
              borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: '#005f41',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff'
                }}>
                  <Bot size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a', fontFamily: 'var(--font-serif)' }}>
                    John — Master AI Coach
                  </h3>
                  <div style={{ fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Sparkles size={11} color="#059669" /> Backend Multi-Agent System Active
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button 
                  onClick={() => setShowHistoryModal(true)}
                  className="btn btn-secondary"
                  style={{ fontSize: '12px', padding: '6px 12px', gap: '4px' }}
                  title="View Chat History"
                >
                  <History size={14} color="#059669" /> History
                </button>
                <button 
                  onClick={handleNewConversation}
                  className="btn btn-secondary"
                  style={{ fontSize: '12px', padding: '6px 12px' }}
                  title="Start new conversation"
                >
                  <Plus size={14} /> New Chat
                </button>
                <button 
                  onClick={() => setIsChatOpen(false)}
                  className="btn btn-outline"
                  style={{ fontSize: '12px', padding: '6px 12px', gap: '4px' }}
                  title="Collapse Chatbot Panel"
                >
                  <ChevronUp size={14} /> Collapse Panel
                </button>
              </div>
            </div>

            {/* Chat Messages Body */}
            <div style={{
              flex: 1,
              overflowY: 'auto',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              backgroundColor: '#f8fafc'
            }}>
              {messages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div 
                    key={msg.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: isUser ? 'flex-end' : 'flex-start',
                      maxWidth: '85%',
                      alignSelf: isUser ? 'flex-end' : 'flex-start'
                    }}
                  >
                    {/* Sender Label */}
                    <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {!isUser && <Bot size={12} color="#059669" />}
                      <span>{isUser ? 'You' : 'John (Master Coach)'}</span>
                      <span>•</span>
                      <span>{msg.timestamp}</span>
                    </div>

                    {/* Message Bubble */}
                    <div style={{
                      padding: '14px 18px',
                      borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      backgroundColor: isUser ? '#005f41' : '#ffffff',
                      color: isUser ? '#ffffff' : '#0f172a',
                      border: isUser ? 'none' : '1px solid #e2e8f0',
                      boxShadow: isUser ? '0 4px 12px rgba(0, 95, 65, 0.15)' : '0 2px 4px rgba(0,0,0,0.02)',
                      fontSize: '13.5px',
                      lineHeight: '1.5'
                    }}>
                      <FormattedText text={msg.text} />
                    </div>

                    {/* Intervener Alert Banner Card */}
                    {msg.hasIntervenerCard && msg.intervenerData && (
                      <div style={{
                        marginTop: '8px',
                        padding: '12px 14px',
                        backgroundColor: '#fffbeb',
                        border: '1px solid #fef3c7',
                        borderRadius: 'var(--radius-md)',
                        color: '#92400e',
                        fontSize: '12px'
                      }}>
                        <div style={{ fontWeight: '700', color: '#b45309', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <ShieldAlert size={14} color="#d97706" />
                          <span>{msg.intervenerData.agent}: {msg.intervenerData.title}</span>
                        </div>
                        <div style={{ color: '#78350f', marginTop: '4px' }}>
                          {msg.intervenerData.detail}
                        </div>
                      </div>
                    )}
                    {/* Live Web Scraped Price Audit Card */}
                    {msg.scrapedPriceInfo && (
                      <div style={{
                        marginTop: '8px',
                        padding: '12px 14px',
                        backgroundColor: '#f0f9ff',
                        border: '1.5px solid #bae6fd',
                        borderRadius: 'var(--radius-md)',
                        fontSize: '12px',
                        maxWidth: '400px'
                      }}>
                        <div style={{ fontWeight: '700', color: '#0369a1', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Globe size={15} color="#0284c7" />
                          <span>Iris Web Scraper Price Audit</span>
                        </div>
                        <div style={{ color: '#0c4a6e', marginTop: '4px', fontWeight: '600' }}>
                          Live Market Price: <span className="mono" style={{ fontSize: '13px', color: '#0284c7', fontWeight: '700' }}>{msg.scrapedPriceInfo.formattedPrice}</span> for {msg.scrapedPriceInfo.item}
                        </div>
                        <div style={{ color: '#0284c7', fontSize: '11px', marginTop: '3px' }}>
                          Source: {msg.scrapedPriceInfo.source}
                        </div>
                      </div>
                    )}

                    {/* AI Recommended Category Budget Card */}
                    {msg.recommendedCaps && msg.recommendedCaps.caps && (
                      <div style={{
                        marginTop: '10px',
                        padding: '16px',
                        backgroundColor: '#eff6ff',
                        border: '1.5px solid #bfdbfe',
                        borderRadius: 'var(--radius-md)',
                        width: '100%',
                        maxWidth: '440px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '700', color: '#1e40af', fontSize: '13px' }}>
                          <Sliders size={16} color="#2563eb" />
                          <span>Nova & Iris Recommended Category Budget Caps</span>
                        </div>

                        <div style={{ fontSize: '11px', color: '#3b82f6', marginTop: '2px' }}>
                          Based on your monthly earnings of ₹{msg.recommendedCaps.income?.toLocaleString()}
                        </div>

                        <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {Object.entries(msg.recommendedCaps.caps).map(([cat, limit]) => (
                            <div key={cat} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#1e293b', padding: '6px 10px', backgroundColor: '#ffffff', borderRadius: '6px', border: '1px solid #dbeafe' }}>
                              <span style={{ fontWeight: '600' }}>{cat}</span>
                              <strong className="mono" style={{ color: '#2563eb' }}>₹{limit.toLocaleString()}/mo</strong>
                            </div>
                          ))}
                        </div>

                        <div style={{ marginTop: '12px' }}>
                          {appliedCaps[msg.id] ? (
                            <div style={{ fontSize: '12px', color: '#059669', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <CheckCircle2 size={15} /> Category Budget Caps Applied to Nova Guardian!
                            </div>
                          ) : (
                            <button 
                              onClick={() => handleApplyRecommendedCaps(msg.id, msg.recommendedCaps)}
                              className="btn btn-emerald btn-sm"
                              style={{ width: '100%', justifyContent: 'center' }}
                            >
                              ⚡ Apply Recommended Budget Caps to Nova
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Proposed Savings Goal Card */}
                    {msg.proposedGoal && (
                      <div style={{
                        marginTop: '16px',
                        padding: '16px',
                        backgroundColor: '#f0fdf4',
                        border: '1px solid #bbf7d0',
                        borderRadius: 'var(--radius-md)',
                        color: '#166534'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                          <Target size={18} color="#059669" />
                          <span style={{ fontWeight: '700', fontSize: '13px' }}>John Proposes a New Savings Objective</span>
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>
                          {msg.proposedGoal.name}
                        </div>
                        <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>
                          Target Amount: <strong>{currency}{msg.proposedGoal.target.toLocaleString()}</strong> • Priority: {msg.proposedGoal.priority || 'MEDIUM'}
                        </div>

                        {/* Proposal Actions */}
                        <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                          {acceptedGoals[msg.id] ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#059669', fontWeight: '700' }}>
                              <CheckCircle2 size={16} /> Goal Added to Atlas Strategist!
                            </div>
                          ) : declinedGoals[msg.id] ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#94a3b8' }}>
                              <XCircle size={16} /> Proposal Declined
                            </div>
                          ) : (
                            <>
                              <button
                                onClick={() => handleAcceptProposal(msg.id, msg.proposedGoal)}
                                className="btn btn-emerald"
                                style={{ fontSize: '12px', padding: '6px 12px' }}
                              >
                                Accept & Create Goal
                              </button>
                              <button
                                onClick={() => handleDeclineProposal(msg.id)}
                                className="btn btn-secondary"
                                style={{ fontSize: '12px', padding: '6px 12px' }}
                              >
                                Decline
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

            {/* Thinking Indicator */}
            {isThinking && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '13px' }}>
                <Bot size={18} color="#059669" />
                <span className="spin">⚡</span>
                <span>John (Master Coach) is synthesizing agent intelligence via backend API...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat Input Bar */}
          <div style={{ padding: '16px 24px', backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0' }}>
            <form 
              onSubmit={(e) => { e.preventDefault(); handleSend(); }}
              style={{ display: 'flex', gap: '10px' }}
            >
              <input
                type="text"
                className="input"
                placeholder="Ask John about your spending, budget, or savings goals..."
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                disabled={isThinking}
                style={{ flex: 1 }}
              />
              <button 
                type="submit" 
                className="btn btn-emerald"
                disabled={isThinking || !inputQuery.trim()}
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>
      )}

        {/* Right Column: Agent Overview & Live Intelligence */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Underlying Specialist Team */}
          <div className="card">
            <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', marginBottom: '12px', fontFamily: 'var(--font-serif)' }}>
              Specialist Agent Team
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {Object.values(AGENTS).filter(a => a.id !== 'john').map((agent) => (
                <div 
                  key={agent.id}
                  onClick={() => setActiveTab(agent.id)}
                  style={{
                    padding: '10px 12px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '18px' }}>{agent.avatar}</span>
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: '700', color: agent.color }}>
                        {agent.name}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        {agent.role}
                      </div>
                    </div>
                  </div>
                  <span className={`badge ${agent.badgeClass}`} style={{ fontSize: '10px' }}>
                    ACTIVE
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Sentinel Risk Forecast Card */}
          <div className="card" style={{ borderLeft: '4px solid #3b82f6' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <ShieldAlert size={16} color="#2563eb" />
              <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#1e40af', margin: 0 }}>
                Sentinel Risk Forecast
              </h4>
            </div>
            <p style={{ fontSize: '12px', color: '#334155', lineHeight: '1.4' }}>
              Predicted upcoming bill outlays: <strong>₹12,000 Insurance Premium</strong>. Cash outflow protection status is <strong>SECURE</strong>.
            </p>
            <button
              onClick={() => setActiveTab('sentinel')}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '11px', marginTop: '10px', width: '100%', justifyContent: 'center' }}
            >
              View Risk Radar →
            </button>
          </div>

          {/* Nova Budget Guardian Monitor Card */}
          <div className="card" style={{ borderLeft: '4px solid #dc2626' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <ShieldCheck size={16} color="#dc2626" />
              <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#991b1b', margin: 0 }}>
                Nova Budget Guardian
              </h4>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px' }}>
              {budgets?.slice(0, 3).map((b) => (
                <div key={b.category} style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>{b.category}</span>
                  <span style={{ fontWeight: '700', color: b.status === 'exceeded' ? '#ef4444' : '#059669' }}>
                    ₹{(b.spent || 0).toLocaleString()} / ₹{(b.limit || 0).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
            <button
              onClick={() => setActiveTab('nova')}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '11px', marginTop: '10px', width: '100%', justifyContent: 'center' }}
            >
              Manage Category Caps →
            </button>
          </div>

          {/* Atlas Wealth Objectives Card */}
          <div className="card" style={{ borderLeft: '4px solid #059669' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Target size={16} color="#059669" />
              <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#065f46', margin: 0 }}>
                Atlas Saving Objectives
              </h4>
            </div>
            <p style={{ fontSize: '12px', color: '#334155', lineHeight: '1.4' }}>
              Tracking <strong>{goals?.length || 0} active financial goals</strong>. Automated monthly contribution velocity is healthy.
            </p>
            <button
              onClick={() => setActiveTab('atlas')}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '11px', marginTop: '10px', width: '100%', justifyContent: 'center' }}
            >
              Open Saving Strategist →
            </button>
          </div>

        </div>

      </div>

      {/* Chat History Drawer / Modal */}
      {showHistoryModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 200
        }}>
          <div className="card" style={{ width: '520px', maxHeight: '80vh', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', padding: 0 }}>
            
            {/* Modal Header */}
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#ffffff',
              borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <History size={20} color="#059669" />
                <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', fontFamily: 'var(--font-serif)' }}>
                  Conversation History
                </h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {historySessions.length > 0 && (
                  <button 
                    onClick={handleClearAllHistory}
                    className="btn btn-outline"
                    style={{ fontSize: '11px', padding: '4px 10px', color: '#ef4444', borderColor: '#fca5a5' }}
                    title="Clear all chat history permanently"
                  >
                    <XCircle size={13} color="#ef4444" /> Clear All
                  </button>
                )}
                <button 
                  onClick={() => setShowHistoryModal(false)}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '4px 10px' }}
                >
                  ✕ Close
                </button>
              </div>
            </div>

            {/* Sessions List */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '10px', marginBottom: '8px' }}>
                <button
                  onClick={() => { handleNewConversation(); }}
                  className="btn btn-emerald"
                  style={{ flex: 1, padding: '10px', justifyContent: 'center' }}
                >
                  <Plus size={16} /> Start New Session
                </button>
                {historySessions.length > 0 && (
                  <button
                    onClick={handleClearAllHistory}
                    className="btn btn-outline"
                    style={{ padding: '10px 14px', color: '#ef4444', borderColor: '#fca5a5', fontSize: '12px', gap: '4px' }}
                  >
                    <XCircle size={14} color="#ef4444" /> Clear History
                  </button>
                )}
              </div>

              {historySessions.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#64748b', fontSize: '13px' }}>
                  No past coaching sessions found.
                </div>
              ) : (
                historySessions.map((session) => {
                  const isActive = activeConversationId === session.id;
                  const msgCount = session.messages?.length || 0;
                  const lastMsg = session.messages?.[session.messages.length - 1]?.text || 'No messages yet';

                  return (
                    <div 
                      key={session.id}
                      onClick={() => handleSelectSession(session)}
                      style={{
                        padding: '14px 16px',
                        borderRadius: '12px',
                        border: isActive ? '2px solid #059669' : '1px solid #e2e8f0',
                        backgroundColor: isActive ? '#f0fdf4' : '#ffffff',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '12px'
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: '700', fontSize: '14px', color: '#0f172a' }}>
                            {session.title || 'Financial Coaching Session'}
                          </span>
                          {isActive && <span className="badge badge-emerald">ACTIVE</span>}
                        </div>

                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {lastMsg}
                        </div>

                        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span>📅 {session.date || 'Recent'}</span>
                          <span>•</span>
                          <span>💬 {msgCount} message(s)</span>
                        </div>
                      </div>

                      <button
                        onClick={(e) => handleDeleteSession(session.id, e)}
                        style={{
                          backgroundColor: 'transparent',
                          border: 'none',
                          color: '#94a3b8',
                          cursor: 'pointer',
                          padding: '4px'
                        }}
                        title="Delete Session History"
                      >
                        <XCircle size={16} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
