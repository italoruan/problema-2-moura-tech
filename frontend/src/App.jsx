import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Header from './components/Header';
import { ToastProvider } from './components/Toast';
import { CartProvider } from './context/CartContext';
import CartDrawer from './components/CartDrawer';
import AdminPage from './pages/AdminPage'; 
import ReceiptPage from './pages/ReceiptPage'; 
import LoginPage from './pages/LoginPage';
import MyOrdersPage from './pages/MyOrdersPage'; 
import AdminOrdersPage from './pages/AdminOrdersPage';
import AdminSimulationPage from './pages/AdminSimulationPage';
import ProductList from './components/ProductList';
import api from './services/api'; 

const ProtectedRoute = ({ children, isAdminRequired = false }) => {
  const userData = JSON.parse(localStorage.getItem('@Moura:user'));
  if (!userData) return <Navigate to="/login" />;
  if (isAdminRequired && userData.role?.toUpperCase() !== 'ADMIN') return <Navigate to="/" />;
  return children;
};

function StorePage() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/products')
            .then(res => {
                const data = res.data.content || res.data;
                setProducts(Array.isArray(data) ? data : []);
            })
            .catch(err => console.error("Erro ao carregar produtos:", err))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="p-8 bg-gray-50 min-h-screen">
             <div className="container mx-auto">
                <div className="mb-8 border-b border-gray-200 pb-6">
                    <h1 className="text-3xl font-black text-[#00205B] uppercase tracking-tighter italic">Loja Oficial Moura</h1>
                    <p className="text-gray-500 font-medium mt-1">Selecione as baterias abaixo para adicionar ao seu pedido.</p>
                </div>
                <ProductList products={products} loading={loading} />
             </div>
        </div>
    );
}

function AppContent() {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const location = useLocation();
  
  const isLoginPage = location.pathname === '/login';
  
  // 🔥 LÓGICA ATUALIZADA: Carrinho aparece no Catálogo ("/") OU em Meus Pedidos ("/meus-pedidos")
  // Se for Recibo ("/recibo") ou Admin, ele será falso.
  const showCart = ['/', '/meus-pedidos'].includes(location.pathname);

  // Fecha o carrinho automaticamente ao mudar de rota
  useEffect(() => {
    setIsCartOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      
      {!isLoginPage && (
          <Header 
            onCartClick={() => setIsCartOpen(true)} 
            // Controla se o ícone do carrinho aparece no topo
            showCartButton={showCart} 
          />
      )}
      
      <Routes>
        <Route path="/login" element={<LoginPage />} /> 
        
        <Route path="/" element={<ProtectedRoute><StorePage /></ProtectedRoute>} />
        
        {/* Rotas de Admin */}
        <Route path="/admin" element={<ProtectedRoute isAdminRequired={true}><AdminPage /></ProtectedRoute>} />
        <Route path="/admin/vendas" element={<ProtectedRoute isAdminRequired={true}><AdminOrdersPage /></ProtectedRoute>} />
        <Route path="/admin/simular" element={<ProtectedRoute isAdminRequired={true}><AdminSimulationPage /></ProtectedRoute>} />
        
        {/* Rotas de Cliente */}
        <Route path="/meus-pedidos" element={<ProtectedRoute><MyOrdersPage /></ProtectedRoute>} />
        <Route path="/recibo" element={<ProtectedRoute><ReceiptPage /></ProtectedRoute>} />
        
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      
      {/* O componente do carrinho só é montado se estiver nas páginas permitidas */}
      {showCart && (
        <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <CartProvider>
          <AppContent />
        </CartProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}