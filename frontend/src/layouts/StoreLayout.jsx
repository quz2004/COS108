import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';

function StoreLayout() {
  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb' }}>
      <Navbar />
      <Outlet />
    </div>
  );
}

export default StoreLayout;
