import { User, LogOut, Sun, Moon, LayoutDashboard, Store, Package, ShoppingBag, Zap, ShoppingCart, ChevronLeft } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { Link, useLocation, useNavigate } from 'react-router-dom'; 
import { useMemo } from 'react';

export default function Header({ onCartClick }) {
  const { items } = useCart(); 
  const location = useLocation();
  const navigate = useNavigate(); 
  
  const cartCount = (items || []).reduce((acc, item) => acc + item.quantity, 0);
  const userData = JSON.parse(localStorage.getItem('@Moura:user'));
  const firstName = userData?.name ? userData.name.split(' ')[0] : 'Usuário';
  const isAdmin = userData?.role?.toUpperCase() === 'ADMIN';

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return { text: 'Bom dia', icon: Sun };
    if (hour >= 12 && hour < 18) return { text: 'Boa tarde', icon: Sun };
    return { text: 'Boa noite', icon: Moon };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('@Moura:user');
    navigate('/login');
  };

  return (
    <>
      {/* --- HEADER PRINCIPAL (Limpo, Cores Originais) --- */}
      <header className="sticky top-0 z-40 bg-[#00205B] text-white shadow-xl border-b-[6px] border-[#FFCD00]">
        <div className="container mx-auto px-4 h-24 flex items-center justify-between">
          
          {/* LOGO */}
          <Link to={isAdmin ? "/admin" : "/"} className="flex flex-col group shrink-0">
              <div className="flex items-center gap-3 group-hover:scale-105 transition-transform duration-300">
                  <img src="https://logodownload.org/wp-content/uploads/2017/08/moura-logo.png" alt="Moura" className="h-14 w-auto object-contain" />
              </div>
              <span className="text-[14px] font-black text-[#FFCD00] tracking-[0.2em] uppercase pl-1 mt-1 opacity-90 italic">Revenda Oficial</span>
          </Link>

          {/* MENU DE NAVEGAÇÃO */}
          <nav className="hidden lg:flex items-center bg-black/20 p-1.5 rounded-full backdrop-blur-sm">
              {isAdmin ? (
                  <>
                      <Link to="/admin/simular" className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold text-sm transition-all duration-300 ${location.pathname === '/admin/simular' ? 'bg-[#FFCD00] text-[#00205B]' : 'text-blue-100 hover:text-white hover:bg-white/10'}`}>
                          <Zap size={16} /> Simular Venda
                      </Link>
                      <Link to="/admin" className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold text-sm transition-all duration-300 ${location.pathname === '/admin' ? 'bg-[#FFCD00] text-[#00205B]' : 'text-blue-100 hover:text-white hover:bg-white/10'}`}>
                          <LayoutDashboard size={16} /> Estoque
                      </Link>
                      <Link to="/admin/vendas" className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold text-sm transition-all duration-300 ${location.pathname === '/admin/vendas' ? 'bg-[#FFCD00] text-[#00205B]' : 'text-blue-100 hover:text-white hover:bg-white/10'}`}>
                          <ShoppingBag size={16} /> Vendas
                      </Link>
                  </>
              ) : (
                  <>
                      <Link to="/" className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold text-sm transition-all duration-300 ${location.pathname === '/' ? 'bg-[#FFCD00] text-[#00205B]' : 'text-blue-100 hover:text-white hover:bg-white/10'}`}>
                          <Store size={16} /> Catálogo
                      </Link>
                      <Link to="/meus-pedidos" className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold text-sm transition-all duration-300 ${location.pathname === '/meus-pedidos' ? 'bg-[#FFCD00] text-[#00205B]' : 'text-blue-100 hover:text-white hover:bg-white/10'}`}>
                          <Package size={16} /> Meus Pedidos
                      </Link>
                  </>
              )}
          </nav>

          {/* ÁREA DO USUÁRIO (Sem o Carrinho aqui) */}
          <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-3 pl-4 border-l border-white/10 ml-2">
                  <div className="text-right">
                      <p className="text-[10px] text-blue-200 uppercase font-bold flex items-center justify-end gap-1 leading-tight"><greeting.icon size={10} /> {greeting.text}</p>
                      <p className="font-black text-white text-lg leading-none italic">Olá, {firstName}!</p>
                  </div>
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center text-[#00205B] shadow-md border-2 border-[#00205B] ${isAdmin ? 'bg-[#FFCD00]' : 'bg-green-400'}`}>
                      <User size={22} strokeWidth={3} />
                  </div>
                  <button onClick={handleLogout} className="text-blue-300 hover:text-red-400 transition p-1"><LogOut size={18} /></button>
              </div>
          </div>
        </div>
      </header>

      {/* --- BARRA LATERAL FIXA DO CARRINHO (Estilo Simulation) --- */}
      {!isAdmin && (
          <div className="fixed right-0 top-0 h-screen w-[90px] bg-[#00205B] border-l-[12px] border-[#FFCD00] z-30 shadow-2xl flex flex-col hidden md:flex">
              
              {/* Botão de Abrir (Seta Amarela) */}
              <button 
                  onClick={onCartClick} 
                  className="absolute -left-5 top-24 bg-[#FFCD00] text-[#00205B] p-3 rounded-full shadow-lg hover:scale-110 transition-transform z-40 group"
              >
                  <ChevronLeft size={24} strokeWidth={3} className="group-hover:-translate-x-1 transition-transform" />
              </button>

              {/* Conteúdo Vertical */}
              <div className="flex-1 flex flex-col items-center pt-32 pb-10 gap-8" onClick={onCartClick}>
                  
                  {/* Ícone do Carrinho + Contador */}
                  <div className="relative cursor-pointer hover:scale-110 transition-transform">
                      <ShoppingCart size={32} className="text-[#FFCD00]"/>
                      {cartCount > 0 && (
                          <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full font-bold border-2 border-[#00205B] animate-pulse">
                              {cartCount}
                          </span>
                      )}
                  </div>

                  <div className="w-[1px] h-20 bg-white/30"></div>
                  
                  {/* Texto Vertical */}
                  <span className="text-white [writing-mode:vertical-rl] rotate-180 uppercase font-black tracking-[0.4em] text-xs opacity-60 hover:opacity-100 transition-opacity cursor-pointer">
                      Meu Carrinho
                  </span>
              </div>
          </div>
      )}
    </>
  );
}