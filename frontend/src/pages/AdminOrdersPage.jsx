import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { formatMoney } from '../utils/formatters';
import { 
    ShoppingBag, Search, Trash2, ArrowRight, User, 
    TrendingUp, DollarSign, Eraser, ChevronLeft, ChevronRight,
    Tag, Zap, Gauge, Cpu, AlertTriangle
} from 'lucide-react';
import { useToast } from '../components/Toast';

// --- CONSTANTES TÉCNICAS ---
const CATEGORIES = [
  "Automotiva (Carros)", "Motos", "Pesados (Caminhões/Ônibus)",
  "Náutica / Boats", "Estacionária / Solar / Nobreak"
];

const AMPERAGE_RULES = {
    "Motos": ["3Ah", "4Ah", "5Ah", "6Ah", "7Ah", "8Ah", "9Ah", "10Ah", "12Ah", "14Ah", "18Ah", "30Ah"],
    "Automotiva (Carros)": ["40Ah", "45Ah", "48Ah", "50Ah", "60Ah", "70Ah", "75Ah", "80Ah", "90Ah"],
    "Pesados (Caminhões/Ônibus)": ["100Ah", "150Ah", "170Ah", "180Ah", "220Ah"],
    "Náutica / Boats": ["40Ah", "60Ah", "100Ah", "150Ah"],
    "Estacionária / Solar / Nobreak": ["7Ah", "12Ah", "18Ah", "40Ah", "60Ah", "100Ah", "150Ah"]
};

const TECHNOLOGY_RULES = {
    "Motos": ["Ventilada", "AGM/VRLA"],
    "Automotiva (Carros)": ["Convencional", "EFB", "AGM"],
    "Pesados (Caminhões/Ônibus)": ["Convencional", "EFB"],
    "Náutica / Boats": ["Dual Purpose", "AGM"],
    "Estacionária / Solar / Nobreak": ["VRLA", "Ventilada"]
};

const safeNumber = (value) => {
    if (!value) return 0;
    const num = parseFloat(value);
    return isNaN(num) ? 0 : num;
};

// --- MODAL PERSONALIZADO ---
const DecisionModal = ({ isOpen, onClose, onConfirm, title, message, isDestructive = false }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-[#00205B]/90 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white rounded-[30px] shadow-2xl w-full max-w-md p-8 m-4 relative animate-in zoom-in-95 duration-200">
                <div className="flex flex-col items-center text-center mb-8">
                    <div className={`p-4 rounded-full mb-4 shadow-sm ${isDestructive ? 'bg-red-100 text-red-600' : 'bg-blue-50 text-[#00205B]'}`}>
                        {isDestructive ? <Trash2 size={40} /> : <AlertTriangle size={40} />}
                    </div>
                    <h3 className="text-2xl font-black text-[#00205B] mb-2 uppercase italic">{title}</h3>
                    <p className="text-gray-500 font-medium leading-relaxed">{message}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <button onClick={onClose} className="py-4 rounded-xl text-gray-500 font-bold uppercase text-xs tracking-wider border border-gray-200 hover:bg-gray-50 transition-colors">Cancelar</button>
                    <button onClick={onConfirm} className={`py-4 rounded-xl font-black uppercase text-xs tracking-wider shadow-lg transition-all hover:scale-[1.02] ${isDestructive ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-[#FFCD00] text-[#00205B] hover:bg-yellow-400'}`}>Confirmar</button>
                </div>
            </div>
        </div>
    );
};

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    // Paginação Persistente
    const [searchParams, setSearchParams] = useSearchParams();
    const currentPage = parseInt(searchParams.get('page') || '1', 10);
    const [itemsPerPage] = useState(8);

    // --- FILTROS TÉCNICOS ---
    const [filters, setFilters] = useState({
        search: '',
        category: 'Todos',
        amperage: '',
        technology: '',
        date: '',
        minPrice: '',
        maxPrice: ''
    });

    const [availableAmperages, setAvailableAmperages] = useState([]);
    const [availableTechnologies, setAvailableTechnologies] = useState([]);
    const [modalConfig, setModalConfig] = useState({ isOpen: false, title: '', message: '', action: null, isDestructive: false });
    
    const navigate = useNavigate();
    const { addToast } = useToast();

    useEffect(() => { loadOrders(); }, []);

    // Atualiza selects dinâmicos
    useEffect(() => {
        if (filters.category !== 'Todos') {
            setAvailableAmperages(AMPERAGE_RULES[filters.category] || []);
            setAvailableTechnologies(TECHNOLOGY_RULES[filters.category] || []);
        } else {
            const allAmps = [...new Set(Object.values(AMPERAGE_RULES).flat())].sort((a,b) => parseInt(a)-parseInt(b));
            const allTechs = [...new Set(Object.values(TECHNOLOGY_RULES).flat())];
            setAvailableAmperages(allAmps);
            setAvailableTechnologies(allTechs);
        }
    }, [filters.category]);

    const changePage = (newPage) => {
        setSearchParams({ page: newPage });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const loadOrders = () => {
        setLoading(true);
        api.get('/cart/orders') 
            .then(response => {
                const data = response.data || [];
                const sortedData = data.sort((a, b) => b.id - a.id);
                setOrders(sortedData);
                setLoading(false);
            })
            .catch(error => {
                console.error("Erro vendas:", error);
                addToast("Erro ao carregar vendas.", "error");
                setLoading(false);
            });
    };

    // --- LÓGICA DE FILTRAGEM ---
    const filteredOrders = useMemo(() => {
        let result = orders;

        if (filters.search) {
            const lower = filters.search.toLowerCase();
            result = result.filter(o => 
                (o.userName || o.user?.name || '').toLowerCase().includes(lower) || 
                String(o.id).includes(lower)
            );
        }

        if (filters.category !== 'Todos') {
            result = result.filter(o => o.items?.some(i => i.category === filters.category));
        }
        if (filters.amperage) {
            result = result.filter(o => o.items?.some(i => i.amperage === filters.amperage));
        }
        if (filters.technology) {
            result = result.filter(o => o.items?.some(i => (i.technology || i.model)?.includes(filters.technology)));
        }

        if (filters.date) {
            result = result.filter(o => {
                if (!o.createdAt) return false;
                const d = new Date(o.createdAt).toISOString().split('T')[0];
                return d === filters.date;
            });
        }

        if (filters.minPrice) result = result.filter(o => safeNumber(o.total) >= parseFloat(filters.minPrice));
        if (filters.maxPrice) result = result.filter(o => safeNumber(o.total) <= parseFloat(filters.maxPrice));

        return result;
    }, [orders, filters]);

    useEffect(() => { 
        if (!loading && filteredOrders.length < (currentPage - 1) * itemsPerPage) {
            setSearchParams({ page: 1 });
        }
    }, [filters]);

    // Totais e Paginação
    const activeOrders = filteredOrders.filter(o => o.status !== 'CANCELED');
    const totalRevenue = activeOrders.reduce((acc, o) => acc + safeNumber(o.total), 0);
    const totalOrdersCount = filteredOrders.length;

    const indexOfLast = currentPage * itemsPerPage;
    const indexOfFirst = indexOfLast - itemsPerPage;
    const currentOrders = filteredOrders.slice(indexOfFirst, indexOfLast);
    const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);

    // --- AÇÕES ---
    const triggerCancelOrder = (id) => {
        setModalConfig({
            isOpen: true,
            isDestructive: true,
            title: 'Cancelar Pedido?',
            message: `O pedido #${id} será cancelado e o estoque retornado.`,
            action: async () => {
                try {
                    const res = await api.post(`/cart/orders/${id}/cancel`);
                    setOrders(prev => prev.map(order => order.id === id ? res.data : order));
                    addToast('Pedido cancelado.', 'success');
                } catch (err) { addToast('Erro ao cancelar.', 'error'); }
                finally { setModalConfig(prev => ({...prev, isOpen: false})); }
            }
        });
    };

    const triggerBulkCancel = () => {
        if (filteredOrders.length === 0) return;
        setModalConfig({
            isOpen: true,
            isDestructive: true,
            title: 'Cancelar Filtrados?',
            message: `Deseja cancelar TODOS os ${filteredOrders.length} pedidos da lista atual?`,
            action: async () => {
                try {
                    await Promise.all(filteredOrders.map(o => api.post(`/cart/orders/${o.id}/cancel`)));
                    loadOrders();
                    addToast('Pedidos cancelados em massa.', 'success');
                } catch (err) { addToast('Erro no cancelamento.', 'error'); }
                finally { setModalConfig(prev => ({...prev, isOpen: false})); }
            }
        });
    };

    const handleOpenReceipt = (order) => {
        const receiptData = {
            order: order,
            delivery: { 
                fullName: order.userName || order.user?.name || 'Cliente',
                document: order.userCpf || order.cpf || '---', 
                address: order.address || 'Retirada', 
                phone: order.phone || '',
                paymentMethod: order.paymentMethod || 'PIX',
                deliveryType: (order.address && order.address.length > 5) ? 'entrega' : 'retirada'
            }
        };
        navigate('/recibo', { state: receiptData });
    };

    const handleClearFilters = () => {
        setFilters({ search: '', category: 'Todos', amperage: '', technology: '', date: '', minPrice: '', maxPrice: '' });
        addToast('Filtros limpos.', 'info');
    };

    const hasActiveFilters = filters.search || filters.category !== 'Todos' || filters.amperage || filters.technology || filters.date || filters.minPrice || filters.maxPrice;

    if (loading) return <div className="min-h-screen flex items-center justify-center text-[#00205B] font-bold uppercase tracking-widest animate-pulse">Carregando Vendas...</div>;

    return (
        <div className="min-h-screen bg-gray-50 p-4 md:p-8 font-sans">
            <DecisionModal 
                isOpen={modalConfig.isOpen}
                onClose={() => setModalConfig(prev => ({...prev, isOpen: false}))}
                onConfirm={modalConfig.action}
                title={modalConfig.title}
                message={modalConfig.message}
                isDestructive={modalConfig.isDestructive}
            />

            <div className="max-w-7xl mx-auto">
                
                {/* CABEÇALHO */}
                <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-6 border-b-4 border-[#FFCD00] pb-6">
                    <div className="flex items-center gap-4 w-full md:w-auto">
                        <div className="bg-[#00205B] text-[#FFCD00] p-3 rounded-xl shadow-lg border-2 border-[#FFCD00]">
                            <ShoppingBag size={28} />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-[#00205B] uppercase italic tracking-tighter">Gestão de Vendas</h1>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Painel Administrativo</p>
                        </div>
                    </div>
                    <div className="flex gap-4">
                        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 min-w-[160px]">
                            <p className="text-[10px] font-black text-gray-400 uppercase flex items-center gap-1 tracking-wider"><TrendingUp size={12} /> Listados</p>
                            <p className="text-2xl font-black text-[#00205B]">{totalOrdersCount}</p>
                        </div>
                        <div className="bg-[#00205B] p-4 rounded-xl shadow-lg min-w-[200px] text-white">
                            <p className="text-[10px] font-black text-[#FFCD00] uppercase flex items-center gap-1 opacity-90 tracking-wider"><DollarSign size={12} /> Faturamento</p>
                            <p className="text-2xl font-black tracking-tighter">{formatMoney(totalRevenue)}</p>
                        </div>
                    </div>
                </div>

                {/* --- ÁREA DE FILTROS --- */}
                <div className="bg-white p-6 rounded-[25px] shadow-sm border border-gray-100 mb-8 space-y-6">
                    
                    {/* Linha 1: Busca e Categoria */}
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input 
                                placeholder="Buscar por Cliente ou ID..." 
                                value={filters.search} 
                                onChange={e => setFilters({...filters, search: e.target.value})} 
                                className="w-full pl-12 p-3 bg-gray-50 border border-transparent focus:border-[#00205B] rounded-xl outline-none font-bold text-[#00205B] transition-all" 
                            />
                        </div>
                        <div className="w-full md:w-72">
                            <div className="relative">
                                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16}/>
                                <select 
                                    value={filters.category} 
                                    onChange={e => setFilters({...filters, category: e.target.value})} 
                                    className="w-full pl-10 p-3 bg-gray-50 border border-transparent focus:border-[#00205B] rounded-xl outline-none font-bold text-[#00205B] cursor-pointer appearance-none"
                                >
                                    <option value="Todos">Todas Aplicações</option>
                                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Linha 2: Filtros Técnicos + Data */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="relative">
                            <Gauge className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16}/>
                            <select value={filters.amperage} onChange={e => setFilters({...filters, amperage: e.target.value})} className="w-full pl-10 p-3 bg-gray-50 border border-transparent focus:border-[#00205B] rounded-xl outline-none font-bold text-[#00205B] cursor-pointer appearance-none">
                                <option value="">Amperagem (Todas)</option>
                                {availableAmperages.map(a => <option key={a} value={a}>{a}</option>)}
                            </select>
                        </div>
                        <div className="relative">
                            <Cpu className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16}/>
                            <select value={filters.technology} onChange={e => setFilters({...filters, technology: e.target.value})} className="w-full pl-10 p-3 bg-gray-50 border border-transparent focus:border-[#00205B] rounded-xl outline-none font-bold text-[#00205B] cursor-pointer appearance-none">
                                <option value="">Tecnologia (Todas)</option>
                                {availableTechnologies.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <input type="date" value={filters.date} onChange={e => setFilters({...filters, date: e.target.value})} className="w-full p-3 bg-gray-50 border border-transparent focus:border-[#00205B] rounded-xl outline-none font-bold text-[#00205B] text-sm" />
                    </div>

                    {/* Linha 3: Preço e Botões */}
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="flex gap-4 flex-1">
                            <div className="relative flex-1">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">Min</span>
                                <input type="number" placeholder="R$ 0,00" value={filters.minPrice} onChange={e => setFilters({...filters, minPrice: e.target.value})} className="w-full pl-10 p-3 bg-gray-50 rounded-xl outline-none font-bold text-[#00205B] text-sm border border-transparent focus:border-[#00205B]"/>
                            </div>
                            <div className="relative flex-1">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">Max</span>
                                <input type="number" placeholder="R$ 0,00" value={filters.maxPrice} onChange={e => setFilters({...filters, maxPrice: e.target.value})} className="w-full pl-10 p-3 bg-gray-50 rounded-xl outline-none font-bold text-[#00205B] text-sm border border-transparent focus:border-[#00205B]"/>
                            </div>
                        </div>

                        <div className="flex gap-2 w-full md:w-auto">
                            {hasActiveFilters && (
                                <button onClick={handleClearFilters} className="px-6 py-3 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-colors font-bold text-xs uppercase flex items-center gap-2" title="Limpar">
                                    <Eraser size={16}/> Limpar
                                </button>
                            )}
                            {hasActiveFilters && filteredOrders.length > 0 && (
                                <button onClick={triggerBulkCancel} className="px-6 py-3 bg-red-50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-colors font-bold text-xs uppercase flex items-center gap-2 border border-red-100" title="Cancelar Filtrados">
                                    <Trash2 size={16}/> Cancelar Filtrados
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* TABELA (SEM STATUS) */}
                <div className="bg-white rounded-[20px] shadow-lg overflow-hidden border border-gray-200">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-[#00205B] text-white uppercase text-[10px] font-black tracking-widest">
                                <tr>
                                    <th className="px-6 py-4">ID / Data</th>
                                    <th className="px-6 py-4">Cliente</th>
                                    <th className="px-6 py-4">Itens (Resumo)</th>
                                    <th className="px-6 py-4 text-right">Total</th>
                                    <th className="px-6 py-4 text-center">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {currentOrders.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-gray-400 font-bold uppercase tracking-widest">Nenhuma venda encontrada.</td>
                                    </tr>
                                ) : (
                                    currentOrders.map((order) => {
                                        const totalSafe = safeNumber(order.total);
                                        const firstItemName = order.items?.[0]?.name || order.items?.[0]?.product?.name || "Produto";

                                        return (
                                            <tr key={order.id} className={`hover:bg-blue-50/30 transition-colors group ${order.status === 'CANCELED' ? 'opacity-50 grayscale bg-gray-50' : ''}`}>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col">
                                                        <span className="bg-[#FFCD00] text-[#00205B] text-[10px] font-black px-2 py-0.5 rounded w-fit mb-1 shadow-sm">#{String(order.id).padStart(4, '0')}</span>
                                                        <span className="text-gray-400 text-[10px] font-bold flex items-center gap-1 uppercase">
                                                            {new Date(order.createdAt).toLocaleDateString('pt-BR')}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-[#00205B] border border-gray-200"><User size={14} /></div>
                                                        <div>
                                                            <p className="font-bold text-[#00205B] uppercase text-xs line-clamp-1">{order.userName || order.user?.name || 'Cliente'}</p>
                                                            <p className="text-[10px] text-gray-400 font-bold">Doc: {order.userCpf || order.cpf || '---'}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <p className="text-gray-600 font-medium text-xs truncate max-w-[200px]">
                                                        {order.items?.length}x <span className="text-[#00205B] font-bold">{firstItemName}</span>
                                                        {order.items?.length > 1 && ` +${order.items.length - 1}`}
                                                    </p>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <span className={`font-black text-sm px-3 py-1 rounded-lg border ${order.status === 'CANCELED' ? 'text-gray-400 border-gray-200 line-through' : 'text-[#00205B] bg-white border-gray-100'}`}>
                                                        {formatMoney(totalSafe)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button onClick={() => handleOpenReceipt(order)} className="p-2 text-[#00205B] hover:bg-[#00205B] hover:text-white rounded-lg transition-colors border border-transparent hover:border-[#00205B]" title="Ver Recibo">
                                                            <ArrowRight size={18} strokeWidth={2.5} />
                                                        </button>
                                                        
                                                        {order.status !== 'CANCELED' && (
                                                            <button onClick={() => triggerCancelOrder(order.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Cancelar Pedido">
                                                                <Trash2 size={18} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                    
                    {/* PAGINAÇÃO */}
                    {filteredOrders.length > itemsPerPage && (
                        <div className="bg-gray-50 border-t border-gray-200 p-4 flex justify-between items-center">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-2">Total: {filteredOrders.length}</span>
                            <div className="flex items-center gap-2">
                                <button onClick={() => changePage(Math.max(currentPage - 1, 1))} disabled={currentPage === 1} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-gray-200 text-[#00205B] disabled:opacity-30 hover:border-[#00205B] hover:shadow-sm transition-all"><ChevronLeft size={16} strokeWidth={3} /></button>
                                <span className="text-xs font-black text-[#00205B] px-3">{currentPage} / {totalPages}</span>
                                <button onClick={() => changePage(Math.min(currentPage + 1, totalPages))} disabled={currentPage === totalPages} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-gray-200 text-[#00205B] disabled:opacity-30 hover:border-[#00205B] hover:shadow-sm transition-all"><ChevronRight size={16} strokeWidth={3} /></button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}