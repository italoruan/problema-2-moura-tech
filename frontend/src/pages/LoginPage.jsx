import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowLeft, ShieldCheck, Users, AlertCircle, X } from 'lucide-react';
import api from '../services/api';

export default function LoginPage() {
  const navigate = useNavigate();
  const [view, setView] = useState(null); // 'admin', 'client' ou null
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [credentials, setCredentials] = useState({ email: '', password: '' });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setCredentials(prev => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await api.post('/auth/login', credentials);
      const user = response.data;

      localStorage.setItem('@Moura:user', JSON.stringify(user));

      const role = user.role ? user.role.toUpperCase() : 'CLIENT';

      // --- CORREÇÃO DO REDIRECIONAMENTO ---
      if (role === 'ADMIN') {
        navigate('/admin'); // Admin vai para o Dashboard
      } else {
        navigate('/');      // Cliente vai para a Loja (Raiz)
      }

    } catch (error) {
      console.error('Erro no login:', error);
      const message = error.response?.data || "E-mail ou senha incorretos!";
      setError(typeof message === 'string' ? message : JSON.stringify(message));
    } finally {
      setLoading(false);
    }
  };

  // TELA 1: Escolha do tipo de acesso
  if (!view) {
    return (
      <div className="min-h-screen bg-moura-blue flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md text-center border-t-8 border-moura-yellow">
          <img 
            src="https://logodownload.org/wp-content/uploads/2017/08/moura-logo.png" 
            alt="Moura" 
            className="h-16 mx-auto mb-8 object-contain"
          />
          <h2 className="text-2xl font-bold text-gray-800 mb-8">Como deseja acessar?</h2>
          <div className="space-y-4">
            <button 
              onClick={() => setView('admin')} 
              className="w-full bg-moura-blue text-white font-bold py-4 rounded-xl hover:bg-blue-900 transition-all shadow-lg flex items-center justify-center gap-3 active:scale-95"
            >
              <ShieldCheck size={24} /> Entrar como Administrador
            </button>
            <button 
              onClick={() => setView('client')} 
              className="w-full bg-moura-yellow text-moura-blue font-bold py-4 rounded-xl hover:bg-yellow-500 transition-all shadow-lg flex items-center justify-center gap-3 active:scale-95"
            >
              <Users size={24} /> Entrar como Cliente
            </button>
          </div>
        </div>
      </div>
    );
  }

  // TELA 2: Formulário de Login
  return (
    <div className="min-h-screen bg-moura-blue flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md border-t-8 border-moura-yellow relative overflow-hidden">
        
        <button 
          onClick={() => { setView(null); setCredentials({ email: '', password: '' }); setError(''); }} 
          className="flex items-center gap-2 text-gray-500 hover:text-moura-blue mb-6 transition-colors font-medium"
        >
          <ArrowLeft size={18} /> Voltar
        </button>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-800 uppercase tracking-tight">
            Login {view === 'admin' ? 'Administrativo' : 'do Cliente'}
          </h2>
          <p className="text-gray-500 text-sm mt-1">Informe suas credenciais para continuar</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
            <AlertCircle className="text-red-500 shrink-0" size={20} />
            <p className="text-red-800 text-sm font-semibold flex-1">{error}</p>
            <button onClick={() => setError('')} className="text-red-400 hover:text-red-600 transition-colors">
              <X size={18} />
            </button>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-xs font-black text-gray-700 mb-1.5 uppercase tracking-widest">E-mail</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="email"
                name="email"
                required
                value={credentials.email}
                onChange={handleInputChange}
                className={`w-full pl-11 pr-4 py-3.5 border-2 rounded-xl outline-none transition-all font-medium ${
                  error ? 'border-red-200 bg-red-50' : 'border-gray-100 focus:border-moura-blue'
                }`}
                placeholder="exemplo@moura.com.br"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-black text-gray-700 mb-1.5 uppercase tracking-widest">Senha</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="password"
                name="password"
                required
                value={credentials.password}
                onChange={handleInputChange}
                className={`w-full pl-11 pr-4 py-3.5 border-2 rounded-xl outline-none transition-all font-medium ${
                  error ? 'border-red-200 bg-red-50' : 'border-gray-100 focus:border-moura-blue'
                }`}
                placeholder="••••••••"
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className={`w-full py-4 rounded-xl font-black uppercase tracking-widest shadow-lg transition-all transform active:scale-95 flex items-center justify-center gap-2 ${
              loading ? 'opacity-50 cursor-not-allowed' : ''
            } ${
              view === 'admin' ? 'bg-moura-blue text-white hover:bg-blue-900' : 'bg-moura-yellow text-moura-blue hover:bg-yellow-500'
            }`}
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-3 border-t-transparent border-white rounded-full animate-spin"></div>
                Verificando...
              </>
            ) : 'Confirmar Acesso'}
          </button>
        </form>
      </div>
    </div>
  );
}