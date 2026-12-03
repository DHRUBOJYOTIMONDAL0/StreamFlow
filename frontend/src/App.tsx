import { useEffect, useState } from 'react';
import { Home } from './pages/Home';
import { WatchRoom } from './pages/WatchRoom';
import { socket } from './lib/socket';
import './styles/global.css';
export default function App() {
  const [route, setRoute] = useState(window.location.pathname);
  useEffect(() => { const onPop = () => setRoute(window.location.pathname); window.addEventListener('popstate', onPop); return () => window.removeEventListener('popstate', onPop); }, []);
  function navigate(path: string) { window.history.pushState({}, '', path); setRoute(path); }
  const match = route.match(/^\/room\/([A-Za-z0-9]+)\/?$/);
  if (match) return <WatchRoom key={match[1]} socket={socket} roomId={match[1].toUpperCase()} onExit={() => navigate('/')}/>;
  return <Home socket={socket} onRoom={(roomId) => navigate(`/room/${roomId}`)}/>;
}
