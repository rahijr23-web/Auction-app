import { useEffect, useState } from 'react';
import { useAuctionSync } from './hooks/useAuctionSync';
import { HostAdminView } from './components/HostAdminView';
import { LandingGatewayScreen } from './components/LandingGatewayScreen';
import { PublicViewerView } from './components/PublicViewerView';
import { RoleLoginScreen } from './components/RoleLoginScreen';
import { StageDisplayView } from './components/StageDisplayView';
import { StandaloneRegistrationPage } from './components/StandaloneRegistrationPage';
import { TeamManagerView } from './components/TeamManagerView';

type PublicRoute = 'landing' | 'register' | 'login';

function detectPublicRoute(): PublicRoute {
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash.toLowerCase();

  if (
    path === '/register' ||
    path.endsWith('/register') ||
    params.get('register') === '1' ||
    params.get('mode') === 'register' ||
    params.get('page') === 'register' ||
    hash === '#register' ||
    hash === '#/register'
  ) {
    return 'register';
  }

  if (
    path === '/login' ||
    path.endsWith('/login') ||
    params.get('login') === '1' ||
    params.get('mode') === 'login' ||
    params.get('page') === 'login' ||
    hash === '#login' ||
    hash === '#/login'
  ) {
    return 'login';
  }

  return 'landing';
}

export default function App() {
  const [publicRoute, setPublicRoute] = useState<PublicRoute>(() => detectPublicRoute());

  useEffect(() => {
    const syncRoute = () => setPublicRoute(detectPublicRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const openHomeGateway = () => {
    window.history.pushState({}, '', '/');
    setPublicRoute('landing');
  };

  const openStandaloneRegistration = () => {
    window.history.pushState({}, '', '/?register=1');
    setPublicRoute('register');
  };

  const openLoginScreen = () => {
    window.history.pushState({}, '', '/?login=1');
    setPublicRoute('login');
  };

  const {
    bootstrap,
    session,
    snapshot,
    connectionState,
    errorMessage,
    isLoggingIn,
    login,
    logout,
    sendAction,
    clearError,
  } = useAuctionSync();

  if (publicRoute === 'register') {
    return (
      <StandaloneRegistrationPage
        bootstrap={bootstrap}
        onExitToHome={openHomeGateway}
        onExitToLogin={openLoginScreen}
      />
    );
  }

  if (!session) {
    if (publicRoute === 'login') {
      return (
        <RoleLoginScreen
          bootstrap={bootstrap}
          isLoggingIn={isLoggingIn}
          errorMessage={errorMessage}
          onLogin={login}
          onClearError={clearError}
          onOpenRegistration={openStandaloneRegistration}
        />
      );
    }

    return (
      <LandingGatewayScreen
        bootstrap={bootstrap}
        onOpenRegistration={openStandaloneRegistration}
        onOpenLogin={openLoginScreen}
      />
    );
  }

  if (!snapshot) {
    return (
      <div className="min-h-screen bg-[#090C12] text-slate-100 flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-slate-300">Connecting to live auction room...</p>
          <button
            type="button"
            onClick={() => {
              logout();
              openLoginScreen();
            }}
            className="px-4 py-2 rounded-lg border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-200 hover:text-white transition-colors"
          >
            Switch Role / Back to Login
          </button>
        </div>
      </div>
    );
  }

  if (session.role === 'host') {
    return (
      <HostAdminView
        snapshot={snapshot}
        connectionState={connectionState}
        errorMessage={errorMessage}
        authToken={session?.token}
        onAction={sendAction}
        onLogout={() => {
          logout();
          openLoginScreen();
        }}
        onClearError={clearError}
        onOpenRegistrationPortal={openStandaloneRegistration}
      />
    );
  }

  if (session.role === 'manager' && session.teamId) {
    return (
      <TeamManagerView
        teamId={session.teamId}
        snapshot={snapshot}
        connectionState={connectionState}
        errorMessage={errorMessage}
        authToken={session.token}
        onAction={sendAction}
        onLogout={() => {
          logout();
          openLoginScreen();
        }}
        onClearError={clearError}
      />
    );
  }

  if (session.role === 'stage') {
    return (
      <StageDisplayView
        snapshot={snapshot}
        onLogout={() => {
          logout();
          openLoginScreen();
        }}
      />
    );
  }

  return (
    <PublicViewerView
      snapshot={snapshot}
      connectionState={connectionState}
      onLogout={() => {
        logout();
        openLoginScreen();
      }}
    />
  );
}
