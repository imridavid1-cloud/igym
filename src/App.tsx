import { useEffect, type ReactNode } from 'react';
import { navigate, useRoute } from './router';
import { useAppState, useSaveFailed } from './store';
import { useWakeLock } from './hooks';
import { isFinished } from './workout';
import { BottomNav } from './components/BottomNav';
import { HomeScreen } from './screens/HomeScreen';
import { ExercisesScreen } from './screens/ExercisesScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { WarmupScreen } from './screens/WarmupScreen';
import { PlayerScreen } from './screens/PlayerScreen';
import { FinishScreen } from './screens/FinishScreen';
import { SwapScreen } from './screens/SwapScreen';
import { ExerciseEditScreen } from './screens/ExerciseEditScreen';

function Redirect({ to }: { to: string }) {
  useEffect(() => navigate(to), [to]);
  return null;
}

function Shell({ children, nav }: { children: ReactNode; nav?: ReactNode }) {
  const saveFailed = useSaveFailed();
  return (
    <div className="app">
      {saveFailed && (
        <p className="warning" role="alert">
          השמירה למכשיר נכשלה. ייתכן שהאחסון מלא. כדאי לייצא גיבוי ממסך ההיסטוריה.
        </p>
      )}
      <main className="screen">{children}</main>
      {nav}
    </div>
  );
}

export function App() {
  const route = useRoute();
  const active = useAppState((state) => state.active);

  useWakeLock(route.startsWith('/workout') && active !== null && !isFinished(active));

  // מסכי האימון: מסך מלא, בלי ניווט תחתון
  if (route === '/workout') {
    if (!active) return <Redirect to="/" />;
    return (
      <Shell>
        {isFinished(active) ? <FinishScreen active={active} /> : <PlayerScreen active={active} />}
      </Shell>
    );
  }
  if (route === '/workout/swap') {
    if (!active || isFinished(active)) return <Redirect to="/workout" />;
    return (
      <Shell>
        <SwapScreen active={active} />
      </Shell>
    );
  }
  if (route === '/start/A' || route === '/start/B') {
    if (active) return <Redirect to="/workout" />;
    return (
      <Shell>
        <WarmupScreen planId={route === '/start/A' ? 'A' : 'B'} />
      </Shell>
    );
  }

  if (route === '/exercises/new') {
    return (
      <Shell>
        <ExerciseEditScreen />
      </Shell>
    );
  }
  if (route.startsWith('/exercises/edit/')) {
    const id = decodeURIComponent(route.slice('/exercises/edit/'.length));
    return (
      <Shell>
        <ExerciseEditScreen key={id} exerciseId={id} />
      </Shell>
    );
  }

  let screen;
  switch (route) {
    case '/exercises':
      screen = <ExercisesScreen />;
      break;
    case '/history':
      screen = <HistoryScreen />;
      break;
    default:
      screen = <HomeScreen />;
  }

  return <Shell nav={<BottomNav current={route} />}>{screen}</Shell>;
}
