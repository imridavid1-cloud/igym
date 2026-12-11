import { useRoute } from './router';
import { BottomNav } from './components/BottomNav';
import { HomeScreen } from './screens/HomeScreen';
import { ExercisesScreen } from './screens/ExercisesScreen';
import { HistoryScreen } from './screens/HistoryScreen';

export function App() {
  const route = useRoute();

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

  return (
    <div className="app">
      <main className="screen">{screen}</main>
      <BottomNav current={route} />
    </div>
  );
}
