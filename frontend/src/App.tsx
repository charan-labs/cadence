import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { CalendarPreview } from './components/CalendarPreview';
import { Features } from './components/Features';
import { WhyChooseUs } from './components/WhyChooseUs';
import { GoogleCalendarSync } from './components/GoogleCalendarSync';
import { CallToAction } from './components/CallToAction';
import { Footer } from './components/Footer';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { CustomCursor } from './components/ui/CustomCursor';
import type { AuthUser } from './types/auth';

type RoutePath = '/' | '/login' | '/register' | '/dashboard';

const TOKEN_STORAGE_KEY = 'cadence_auth_token';

function getRouteFromLocation(): RoutePath {
  const path = window.location.pathname;
  if (path === '/login') return '/login';
  if (path === '/register') return '/register';
  if (path === '/dashboard') return '/dashboard';
  return '/';
}

export function App() {
  const [route, setRoute] = useState<RoutePath>(getRouteFromLocation);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );

  const navigate = (to: RoutePath) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
    }
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onPopState = () => setRoute(getRouteFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!savedToken) return;

    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${savedToken}` },
    })
      .then(async (res) => {
        if (!res.ok) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken(null);
          return;
        }
        const data = (await res.json()) as { user?: AuthUser };
        if (data.user) {
          setUser(data.user);
        }
      })
      .catch(() => {
        // Backend may be offline during static preview
      });
  }, []);

  const handleAuthSuccess = (authedUser: AuthUser, newToken: string) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    setUser(authedUser);
    navigate('/dashboard');
  };

  const handleLogout = () => {
    if (token) {
      void fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    navigate('/');
  };

  if (route === '/login') {
    return (
      <>
        <CustomCursor />
        <LoginPage
          onBackHome={() => navigate('/')}
          onSwitchToRegister={() => navigate('/register')}
          onAuthSuccess={handleAuthSuccess}
        />
      </>
    );
  }

  if (route === '/register') {
    return (
      <>
        <CustomCursor />
        <RegisterPage
          onBackHome={() => navigate('/')}
          onSwitchToLogin={() => navigate('/login')}
          onAuthSuccess={handleAuthSuccess}
        />
      </>
    );
  }

  if (route === '/dashboard') {
    if (!user || !token) {
      return (
        <>
          <CustomCursor />
          <LoginPage
            onBackHome={() => navigate('/')}
            onSwitchToRegister={() => navigate('/register')}
            onAuthSuccess={handleAuthSuccess}
          />
        </>
      );
    }
    return (
      <>
        <CustomCursor />
        <DashboardPage
          user={user}
          token={token}
          onBackHome={() => navigate('/')}
          onLogout={handleLogout}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9F6F0] text-[#171412]">
      <CustomCursor />
      <Navbar
        user={user}
        onLoginClick={() => navigate('/login')}
        onRegisterClick={() => navigate('/register')}
        onDashboardClick={() => navigate('/dashboard')}
        onLogout={handleLogout}
      />

      <main>
        <Hero />
        <CalendarPreview />
        <Features />
        <WhyChooseUs />
        <GoogleCalendarSync />
        <CallToAction />
      </main>

      <Footer />
    </div>
  );
}

export default App;
