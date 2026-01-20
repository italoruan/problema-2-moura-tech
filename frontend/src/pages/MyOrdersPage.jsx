import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { formatMoney } from '../utils/formatters';
import { 
    Clock, ArrowRight, Trash2, Search, ChevronLeft, ChevronRight, 
    RefreshCcw, Calendar, Car, Bike, Truck, Anchor, Zap, ShoppingBag, 
    Tag, Eraser, AlertTriangle 
} from 'lucide-react';
import { useToast } from '../components/Toast';

const formatBatteryName = (item) => {
    if (!item) return "Produto";
    const parts = ["Bateria"];
    if (item.amperage) parts.push(item.amperage);
    if (item.technology) parts.push(item.technology);
    if (!item.amperage && !item.technology) return item.name;
    return parts.join(" "); 
};

// --- MODAL ---
const DecisionModal = ({ isOpen, onClose, onConfirm, title, message, type = 'info' }) => {
    if (!isOpen) return null;
    const isDestructive = type === 'destructive';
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

export default function MyOrdersPage() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Paginação
    const [searchParams, setSearchParams] = useSearchParams();
    const currentPage = parseInt(searchParams.get('page') || '1', 10);
    const [itemsPerPage] = useState(6);

    const [filters, setFilters] = useState({
        search: '',
        dateMode: 'period', 
        periodRange: '30',
        manualDate: ''
    });
    
    const [modalConfig, setModalConfig] = useState({ isOpen: false, title: '', message: '', action: null, type: 'info' });
    const navigate = useNavigate();
    const { addToast } = useToast();

    useEffect(() => { loadOrders(); }, []);

    const changePage = (newPage) => {
        setSearchParams({ page: newPage });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const loadOrders = () => {
        setLoading(true);
        api.get('/cart/orders')
            .then(response => {
                const sorted = (response.data || []).sort((a, b) => b.id - a.id);
                setOrders(sorted);
            })
            .catch(() => addToast('Erro ao carregar histórico.', 'error'))
            .finally(() => setLoading(false));
    };

    const isFiltersActive = filters.search !== '' || filters.manualDate !== '' || filters.periodRange !== 'all';

    const filteredOrders = useMemo(() => {
        if (!isFiltersActive) return orders;

        return orders.filter(order => {
            if (!order) return false;

            const term = filters.search.toLowerCase().trim();
            const matchesSearch = term === '' || 
                String(order.id).includes(term) ||
                order.items?.some(i => (
                    (i.name && i.name.toLowerCase().includes(term)) || 
                    (i.category && i.category.toLowerCase().includes(term)) ||
                    (i.technology && i.technology.toLowerCase().includes(term))
                ));

            let matchesDate = true;
            const orderDate = new Date(order.createdAt);
            
            if (filters.dateMode === 'period' && filters.periodRange !== 'all') {
                const limitDate = new Date();
                limitDate.setDate(limitDate.getDate() - parseInt(filters.periodRange));
                matchesDate = orderDate >= limitDate;
            } 
            else if (filters.dateMode === 'manual' && filters.manualDate) {
                const input = filters.manualDate.trim();
                const day = orderDate.getDate().toString().padStart(2, '0');
                const month = (orderDate.getMonth() + 1).toString().padStart(2, '0');
                const year = orderDate.getFullYear().toString();
                const fullDate = `${day}/${month}/${year}`; 
                const monthYear = `${month}/${year}`;       
                
                if (input.length === 4) matchesDate = year === input;
                else if (input.includes('/')) matchesDate = monthYear.includes(input) || fullDate.includes(input);
                else matchesDate = fullDate.includes(input);
            }

            return matchesSearch && matchesDate;
        });
    }, [orders, filters, isFiltersActive]);

    const currentOrders = filteredOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
    const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);

    // --- AÇÕES ---
    const handleResetFilters = () => {
        setFilters({ search: '', dateMode: 'period', periodRange: 'all', manualDate: '' });
        addToast('Filtros limpos.', 'info');
    };

    const handleBulkDelete = () => {
        if (filteredOrders.length === 0) return;
        const isPartialDelete = isFiltersActive;
        
        setModalConfig({
            isOpen: true,
            type: 'destructive',
            title: isPartialDelete ? 'Apagar Resultados?' : 'Limpar Histórico?',
            message: isPartialDelete 
                ? `Remover os ${filteredOrders.length} pedidos filtrados?` 
                : 'Apagar TODOS os registros?',
            action: async () => {
                try {
                    const idsToRemove = filteredOrders.map(o => o.id);
                    await Promise.all(idsToRemove.map(id => api.post(`/cart/orders/${id}/cancel`)));
                    setOrders(prev => prev.filter(o => !idsToRemove.includes(o.id)));
                    addToast('Registros removidos.', 'success');
                } catch (err) {
                    addToast('Erro ao remover.', 'error');
                } finally {
                    setModalConfig(prev => ({ ...prev, isOpen: false }));
                }
            }
        });
    };

    const handleDeleteSingle = (order) => {
        setModalConfig({
            isOpen: true,
            type: 'destructive',
            title: 'Excluir Registro?',
            message: `Remover registro #${String(order.id).padStart(4, '0')}?`,
            action: async () => {
                try {
                    await api.post(`/cart/orders/${order.id}/cancel`);
                    setOrders(prev => prev.filter(o => o.id !== order.id));
                    addToast('Registro removido.', 'success');
                } catch (err) {
                    addToast('Erro ao remover.', 'error');
                } finally {
                    setModalConfig(prev => ({ ...prev, isOpen: false }));
                }
            }
        });
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><RefreshCcw size={40} className="text-[#00205B] animate-spin"/></div>;

    return (
        <div className="min-h-screen bg-gray-50 p-6 md:p-12 font-sans">
            <div className="max-w-[1600px] mx-auto">
                <DecisionModal 
                    isOpen={modalConfig.isOpen}
                    onClose={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
                    onConfirm={modalConfig.action}
                    title={modalConfig.title}
                    message={modalConfig.message}
                    type={modalConfig.type}
                />

                <div className="mb-10 space-y-8">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                        <div>
                            <h1 className="text-4xl md:text-5xl font-black text-[#00205B] uppercase italic tracking-tighter leading-none">
                                Histórico de <span className="text-[#FFCD00]">Compras</span>
                            </h1>
                        </div>
                        
                        {orders.length > 0 && (
                            <button 
                                onClick={handleBulkDelete}
                                className={`px-6 py-3 rounded-2xl font-black uppercase text-xs flex items-center gap-2 transition-all shadow-sm ${
                                    isFiltersActive 
                                        ? 'bg-orange-100 text-orange-600 hover:bg-orange-200' 
                                        : 'bg-red-50 text-red-500 hover:bg-red-500 hover:text-white'
                                }`}
                            >
                                <Trash2 size={16}/>
                                {isFiltersActive ? 'Apagar Filtrados' : 'Limpar Histórico'}
                            </button>
                        )}
                    </div>

                    {/* BARRA DE FILTROS */}
                    <div className="bg-white p-4 rounded-[30px] shadow-sm border border-gray-200 flex flex-col xl:flex-row gap-4 items-center">
                        <div className="relative group w-full xl:flex-1">
                            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#FFCD00] transition-colors" size={20} />
                            <input placeholder="Buscar por ID, Nome..." className="w-full bg-gray-50 border border-transparent focus:border-[#00205B] rounded-2xl py-4 pl-12 pr-4 font-bold text-[#00205B] outline-none transition-all placeholder:text-gray-400" value={filters.search} onChange={e => setFilters({...filters, search: e.target.value})} />
                        </div>

                        {/* ESPAÇO VAZIO (Categoria Removida) */}
                        <div className="relative w-full xl:w-64"></div>

                        <div className="flex gap-2 w-full xl:w-auto bg-gray-50 p-1 rounded-2xl border border-gray-100">
                            <button onClick={() => setFilters({...filters, dateMode: 'period', manualDate: ''})} className={`px-4 py-3 rounded-xl text-xs font-black uppercase transition-all ${filters.dateMode === 'period' ? 'bg-[#00205B] text-white shadow-md' : 'text-gray-400 hover:text-[#00205B]'}`}>Período</button>
                            <button onClick={() => setFilters({...filters, dateMode: 'manual'})} className={`px-4 py-3 rounded-xl text-xs font-black uppercase transition-all ${filters.dateMode === 'manual' ? 'bg-[#00205B] text-white shadow-md' : 'text-gray-400 hover:text-[#00205B]'}`}>Manual</button>
                        </div>

                        <div className="w-full xl:w-64">
                            {filters.dateMode === 'period' ? (
                                <select className="w-full bg-gray-50 border border-transparent focus:border-[#00205B] rounded-2xl py-4 px-4 font-bold text-[#00205B] outline-none cursor-pointer" value={filters.periodRange} onChange={e => setFilters({...filters, periodRange: e.target.value})}>
                                    <option value="all">Todo o histórico</option>
                                    <option value="30">Últimos 30 dias</option>
                                    <option value="90">Últimos 3 meses</option>
                                    <option value="180">Últimos 6 meses</option>
                                    <option value="365">Últimos 12 meses</option>
                                </select>
                            ) : (
                                <input placeholder="Ex: 2026..." className="w-full bg-gray-50 border border-transparent focus:border-[#00205B] rounded-2xl py-4 px-4 font-bold text-[#00205B] outline-none" value={filters.manualDate} onChange={e => setFilters({...filters, manualDate: e.target.value})} />
                            )}
                        </div>

                        {isFiltersActive && (
                            <button onClick={handleResetFilters} className="p-4 rounded-2xl bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors" title="Limpar Filtros">
                                <Eraser size={24} />
                            </button>
                        )}
                    </div>
                </div>

                {/* LISTAGEM */}
                {currentOrders.length > 0 ? (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                        {currentOrders.map((order) => (
                            <div key={order.id} onClick={() => navigate('/recibo', { state: { order } })} className="bg-white rounded-[40px] p-6 md:p-8 border border-gray-100 hover:border-[#FFCD00] shadow-sm hover:shadow-2xl hover:shadow-[#FFCD00]/10 transition-all duration-300 cursor-pointer group flex flex-col md:flex-row gap-6 items-stretch">
                                <div className="flex flex-col justify-between min-w-[140px]">
                                    <div>
                                        <span className="inline-block bg-[#00205B] text-white text-xs font-black px-4 py-2 rounded-full uppercase mb-3 shadow-md">#{String(order.id).padStart(4, '0')}</span>
                                        <div className="flex items-center gap-2 text-gray-400 text-xs font-bold uppercase"><Calendar size={14} className="text-[#FFCD00]" /> {new Date(order.createdAt).toLocaleDateString()}</div>
                                    </div>
                                    <div className="mt-4 md:mt-0">
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total</p>
                                        <p className="text-2xl font-black text-[#00205B] italic tracking-tighter">{formatMoney(order.total)}</p>
                                    </div>
                                </div>

                                <div className="flex-1 bg-gray-50 rounded-3xl p-4 md:p-5 flex flex-col justify-center border border-gray-100 group-hover:border-[#00205B]/10 transition-colors">
                                    <div className="space-y-4">
                                        {order.items?.slice(0, 3).map((item, i) => (
                                            <div key={i} className="flex flex-col border-b border-gray-200 last:border-0 pb-3 last:pb-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[#00205B] font-black text-xs bg-white px-2 py-0.5 rounded border border-gray-200 shadow-sm">{item.quantity}x</span>
                                                    <p className="text-sm font-black text-[#00205B] uppercase leading-tight truncate">{formatBatteryName(item)}</p>
                                                </div>
                                                <div className="flex items-center gap-2 mt-1 pl-8">
                                                    <Tag size={10} className="text-gray-400"/>
                                                    <span className="text-[10px] font-bold uppercase text-gray-500 tracking-wide">{item.category || 'Geral'}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex flex-row md:flex-col justify-between gap-3 md:pl-6 md:border-l border-gray-100">
                                    <button className="w-14 h-14 bg-[#FFCD00] text-[#00205B] rounded-2xl flex items-center justify-center hover:scale-110 shadow-lg transition-transform"><ArrowRight size={24} strokeWidth={3} /></button>
                                    <button onClick={(e) => { e.stopPropagation(); handleDeleteSingle(order); }} className="w-14 h-14 bg-white border-2 border-red-50 text-red-400 rounded-2xl flex items-center justify-center hover:bg-red-50 hover:text-red-600 hover:border-red-100 transition-colors"><Trash2 size={24} /></button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-32 opacity-50">
                        <ShoppingBag size={60} className="text-gray-300 mb-4" />
                        <h2 className="text-2xl font-black text-[#00205B] uppercase italic">Nenhum pedido encontrado</h2>
                        <p className="text-gray-400 font-bold mt-2">{isFiltersActive ? 'Tente mudar os filtros de busca.' : 'Seu histórico está vazio.'}</p>
                    </div>
                )}

                {/* PAGINAÇÃO */}
                {totalPages > 1 && (
                    <div className="flex justify-center items-center gap-6 mt-16 pb-10">
                        <button onClick={() => changePage(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="w-12 h-12 flex items-center justify-center rounded-xl bg-white text-[#00205B] shadow-md border border-transparent hover:border-[#00205B] disabled:opacity-30 transition-all"><ChevronLeft size={24} /></button>
                        <span className="text-sm font-black text-[#00205B] bg-white px-6 py-3 rounded-xl shadow-sm">Página {currentPage} de {totalPages}</span>
                        <button onClick={() => changePage(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} className="w-12 h-12 flex items-center justify-center rounded-xl bg-white text-[#00205B] shadow-md border border-transparent hover:border-[#00205B] disabled:opacity-30 transition-all"><ChevronRight size={24} /></button>
                    </div>
                )}
            </div>
        </div>
    );
}