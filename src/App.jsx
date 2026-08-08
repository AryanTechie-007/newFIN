import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import JohnCoachDashboard from './components/JohnCoachDashboard';
import SentinelPredictorView from './components/SentinelPredictorView';
import IrisAdvisorView from './components/IrisAdvisorView';
import AtlasStrategistView from './components/AtlasStrategistView';
import NovaGuardianView from './components/NovaGuardianView';
import SpendingAnalyserView from './components/SpendingAnalyserView';
import SettingsView from './components/SettingsView';
import AuthView from './components/AuthView';
import OnboardingView from './components/OnboardingView';
import { 
  USER_PROFILE, 
  BUDGET_BUDGETS, 
  INITIAL_SAVINGS_GOALS 
} from './data/mockFinancialData';
import { authService } from './services/authService';
import { profileService } from './services/profileService';
import { goalService } from './services/goalService';
import { transactionService } from './services/transactionService';
import { Target, Sparkles } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("FinMate UI ErrorBoundary caught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          backgroundColor: '#f4f6f8',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          fontFamily: 'var(--font-sans)'
        }}>
          <div style={{
            maxWidth: '480px',
            width: '100%',
            backgroundColor: '#ffffff',
            padding: '32px',
            borderRadius: '16px',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '36px', marginBottom: '12px' }}>🛡️</div>
            <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#0f172a', marginBottom: '8px', fontFamily: 'var(--font-serif)' }}>
              FinMate Command Center
            </h2>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px', lineHeight: '1.5' }}>
              {this.state.error?.message || 'A minor display formatting error occurred.'}
            </p>
            <button 
              onClick={() => { this.setState({ hasError: false }); window.location.reload(); }}
              style={{
                padding: '10px 20px',
                backgroundColor: '#005f41',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontWeight: '600',
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              Reload Command Center
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup' | 'onboarding' | 'authenticated'
  const [onboardingInitialData, setOnboardingInitialData] = useState(null);

  const [activeTab, setActiveTab] = useState('john');
  const [userProfile, setUserProfile] = useState(() => {
    try {
      const cached = localStorage.getItem('finmate_user_profile');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed.monthlyIncome === 'number' && parsed.monthlyIncome > 0) {
          return parsed;
        }
      }
    } catch (e) {}
    return USER_PROFILE;
  });
  const [budgets, setBudgets] = useState(BUDGET_BUDGETS);
  const [goals, setGoals] = useState(() => {
    try {
      const cachedProf = localStorage.getItem('finmate_user_profile');
      const parsedProf = cachedProf ? JSON.parse(cachedProf) : null;
      const uKey = parsedProf?.email ? parsedProf.email.toLowerCase().replace(/[^a-z0-9]/g, '_') : 'guest';
      const cachedGoals = localStorage.getItem('finmate_user_goals_' + uKey);
      if (cachedGoals) {
        const parsed = JSON.parse(cachedGoals);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return INITIAL_SAVINGS_GOALS;
  });
  const [toastMessage, setToastMessage] = useState(null);

  const showNotification = (title, detail) => {
    setToastMessage({ title, detail });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Persist userProfile changes to localStorage
  useEffect(() => {
    try {
      if (userProfile && userProfile.monthlyIncome > 0) {
        localStorage.setItem('finmate_user_profile', JSON.stringify(userProfile));
      }
    } catch (e) {}
  }, [userProfile]);

  // Persist goals changes to user-scoped localStorage
  useEffect(() => {
    try {
      if (goals && Array.isArray(goals) && goals.length > 0) {
        const uKey = userProfile?.email ? userProfile.email.toLowerCase().replace(/[^a-z0-9]/g, '_') : 'guest';
        localStorage.setItem('finmate_user_goals_' + uKey, JSON.stringify(goals));
      }
    } catch (e) {}
  }, [goals, userProfile?.email]);

  // Check authentication session on application startup
  useEffect(() => {
    async function checkAuthSession() {
      try {
        const authRes = await authService.getCurrentUser();
        if (authRes.success && authRes.user) {
          const sessionUser = authRes.user;
          const uKey = sessionUser.email ? sessionUser.email.toLowerCase().replace(/[^a-z0-9]/g, '_') : 'guest';

          // Fetch user profile from API
          const profRes = await profileService.getProfile();
          if (profRes.success && profRes.profile) {
            const apiIncome = Number(profRes.profile.monthlyIncome || profRes.profile.monthly_income || 0);
            setUserProfile(prev => {
              const finalIncome = apiIncome > 0 ? apiIncome : (prev?.monthlyIncome || 95000);
              const merged = {
                ...USER_PROFILE,
                ...prev,
                ...profRes.profile,
                monthlyIncome: finalIncome,
                name: profRes.profile.name || sessionUser.name || prev?.name || 'User',
                email: sessionUser.email || prev?.email
              };
              try {
                localStorage.setItem('finmate_user_profile', JSON.stringify(merged));
              } catch (e) {}
              return merged;
            });
          } else {
            setUserProfile(prev => ({ 
              ...(prev || USER_PROFILE), 
              name: sessionUser.name || 'User',
              email: sessionUser.email,
              monthlyIncome: prev?.monthlyIncome || USER_PROFILE.monthlyIncome || 95000
            }));
          }

          // Load cached goals for this user if available
          const cachedGoalsRaw = localStorage.getItem('finmate_user_goals_' + uKey);
          let localGoals = null;
          try {
            if (cachedGoalsRaw) {
              const parsed = JSON.parse(cachedGoalsRaw);
              if (Array.isArray(parsed) && parsed.length > 0) localGoals = parsed;
            }
          } catch (e) {}

          // Fetch user goals from API
          const goalsRes = await goalService.getGoals();
          if (goalsRes.success && Array.isArray(goalsRes.goals) && goalsRes.goals.length > 0) {
            setGoals(goalsRes.goals);
            try {
              localStorage.setItem('finmate_user_goals_' + uKey, JSON.stringify(goalsRes.goals));
            } catch (e) {}
          } else if (localGoals && localGoals.length > 0) {
            setGoals(localGoals);
            // Sync local goals back to backend
            for (const g of localGoals) {
              await goalService.createGoal(g);
            }
          } else {
            setGoals(INITIAL_SAVINGS_GOALS);
            try {
              localStorage.setItem('finmate_user_goals_' + uKey, JSON.stringify(INITIAL_SAVINGS_GOALS));
            } catch (e) {}
          }

          // Fetch category budgets from API
          const budgetRes = await transactionService.getBudgets();
          if (budgetRes.success && budgetRes.budgets.length > 0) {
            setBudgets(budgetRes.budgets);
          }

          setIsAuthenticated(true);
          setAuthMode('authenticated');
        } else {
          setIsAuthenticated(false);
          setAuthMode('login');
        }
      } catch (err) {
        setIsAuthenticated(false);
        setAuthMode('login');
      } finally {
        setIsLoadingAuth(false);
      }
    }
    checkAuthSession();
  }, []);

  const handleStartOnboarding = (initialData) => {
    setOnboardingInitialData(initialData);
    setAuthMode('onboarding');
  };

  const handleCompleteOnboarding = (newProfile, newGoal, newBudgets) => {
    setUserProfile(newProfile);
    const uKey = newProfile?.email ? newProfile.email.toLowerCase().replace(/[^a-z0-9]/g, '_') : 'guest';
    const initGoals = newGoal ? [newGoal, ...INITIAL_SAVINGS_GOALS] : INITIAL_SAVINGS_GOALS;
    setGoals(initGoals);
    try {
      localStorage.setItem('finmate_user_goals_' + uKey, JSON.stringify(initGoals));
    } catch (e) {}

    if (newBudgets && newBudgets.length > 0) {
      setBudgets(newBudgets);
    }
    setIsAuthenticated(true);
    setAuthMode('authenticated');
    showNotification("Account Setup Complete!", `Welcome to FinMate AI, ${newProfile.name}. John AI Coach is synced to your financial details.`);
  };

  const handleLoginSuccess = async (userObj) => {
    const uKey = userObj.email ? userObj.email.toLowerCase().replace(/[^a-z0-9]/g, '_') : 'guest';
    setUserProfile(prev => ({ 
      ...(prev || USER_PROFILE), 
      name: userObj.name || prev?.name || 'User', 
      email: userObj.email || prev?.email 
    }));

    // Fetch user profile & goals from backend API if available
    try {
      const profRes = await profileService.getProfile();
      if (profRes.success && profRes.profile) {
        setUserProfile(profRes.profile);
      }

      const cachedGoalsRaw = localStorage.getItem('finmate_user_goals_' + uKey);
      let localGoals = null;
      try {
        if (cachedGoalsRaw) {
          const parsed = JSON.parse(cachedGoalsRaw);
          if (Array.isArray(parsed) && parsed.length > 0) localGoals = parsed;
        }
      } catch (e) {}

      const goalsRes = await goalService.getGoals();
      if (goalsRes.success && Array.isArray(goalsRes.goals) && goalsRes.goals.length > 0) {
        setGoals(goalsRes.goals);
        try {
          localStorage.setItem('finmate_user_goals_' + uKey, JSON.stringify(goalsRes.goals));
        } catch (e) {}
      } else if (localGoals && localGoals.length > 0) {
        setGoals(localGoals);
      } else {
        setGoals(INITIAL_SAVINGS_GOALS);
      }
    } catch (e) {
      console.warn('Backend load on login fallback:', e.message);
    }

    setIsAuthenticated(true);
    setAuthMode('authenticated');
    showNotification("Welcome Back!", `Logged in successfully as ${userObj.name || 'User'}.`);
  };

  const handleLogout = async () => {
    await authService.logout();
    setIsAuthenticated(false);
    setAuthMode('login');
    setUserProfile(USER_PROFILE);
    setGoals(INITIAL_SAVINGS_GOALS);
    showNotification("Logged Out", "You have been logged out securely.");
  };

  const handleAddGoalFromJohn = async (newGoal) => {
    setGoals(prev => [newGoal, ...(prev || [])]);
    await goalService.createGoal(newGoal);
    showNotification('New Goal Created!', `Added "${newGoal.name}" (Target: ₹${newGoal.target.toLocaleString()}) to Atlas Strategist.`);
  };

  // Auth Loading Screen
  if (isLoadingAuth) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#f4f6f8',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: '16px',
        color: '#0f172a',
        fontFamily: 'var(--font-sans)'
      }}>
        <div style={{
          width: '52px',
          height: '52px',
          borderRadius: '14px',
          backgroundColor: '#005f41',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ffffff'
        }}>
          <Sparkles size={26} className="spin" />
        </div>
        <div style={{ fontWeight: '700', fontSize: '15px', color: '#0f172a', fontFamily: 'var(--font-serif)' }}>
          FinMate AI
        </div>
        <div style={{ fontSize: '13px', color: '#64748b' }}>
          Connecting to backend API & verifying session...
        </div>
      </div>
    );
  }

  // Render Auth screens if not authenticated
  if (!isAuthenticated) {
    if (authMode === 'onboarding') {
      return (
        <OnboardingView 
          initialData={onboardingInitialData}
          onCompleteOnboarding={handleCompleteOnboarding}
        />
      );
    }
    return (
      <AuthView 
        onLoginSuccess={handleLoginSuccess}
        onStartOnboarding={handleStartOnboarding}
      />
    );
  }

  const renderActiveView = () => {
    switch (activeTab) {
      case 'john':
        return (
          <JohnCoachDashboard 
            userProfile={userProfile}
            goals={goals} 
            onAcceptGoal={handleAddGoalFromJohn} 
            setActiveTab={setActiveTab}
          />
        );
      case 'sentinel':
        return <SentinelPredictorView userProfile={userProfile} />;
      case 'iris':
        return <IrisAdvisorView userProfile={userProfile} />;
      case 'atlas':
        return <AtlasStrategistView goals={goals} setGoals={setGoals} userProfile={userProfile} />;
      case 'nova':
        return <NovaGuardianView budgets={budgets} setBudgets={setBudgets} userProfile={userProfile} setUserProfile={setUserProfile} />;
      case 'analyser':
        return <SpendingAnalyserView userProfile={userProfile} />;
      case 'settings':
        return (
          <SettingsView 
            userProfile={userProfile}
            setUserProfile={setUserProfile}
            budgets={budgets}
            setBudgets={setBudgets}
            showNotification={showNotification}
          />
        );
      default:
        return (
          <JohnCoachDashboard 
            userProfile={userProfile}
            goals={goals} 
            onAcceptGoal={handleAddGoalFromJohn} 
            setActiveTab={setActiveTab} 
            budgets={budgets}
            setBudgets={setBudgets}
            showNotification={showNotification}
          />
        );
    }
  };

  return (
    <ErrorBoundary>
      <div className="app-container">
        {/* Navigation Sidebar */}
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} userProfile={userProfile} onLogout={handleLogout} />

        {/* Main Work Area */}
        <main className="main-content">
          <Header activeTab={activeTab} onSync={() => showNotification("Network Synced", "All agent states refreshed.")} />

          <div className="content-body">
            {renderActiveView()}
          </div>
        </main>

        {/* Toast Notification Banner */}
        {toastMessage && (
          <div style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            padding: '14px 20px',
            backgroundColor: '#ffffff',
            border: '1px solid #059669',
            borderRadius: 'var(--radius-md)',
            color: '#0f172a',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontSize: '13px',
            zIndex: 999
          }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: '#d1fae5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#059669'
            }}>
              <Target size={18} />
            </div>
            <div>
              <div style={{ fontWeight: '700', color: '#059669' }}>{toastMessage.title}</div>
              <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>{toastMessage.detail}</div>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
