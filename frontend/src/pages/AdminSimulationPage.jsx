import React, { useState, useEffect, useMemo } from 'react';
import { useCart } from '../context/CartContext';
import api from '../services/api';
import { formatMoney } from '../utils/formatters';
import { 
    ShoppingCart, Trash2, Zap, Printer, ArrowLeft, 
    ChevronRight, ChevronLeft, CreditCard, 
    Smartphone, Barcode, Search, Plus, Minus 
} from 'lucide-react';
import ProductList from '../components/ProductList';
import { useToast } from '../components/Toast';

// --- FUNÇÃO DE SEGURANÇA ---
const safeNumber = (value) => {
    if (value === undefined || value === null || value === '') return 0;
    const num = parseFloat(value);
    return isNaN(num) ? 0 : num;
};

// --- MÁSCARAS ---
const masks = {
    phone: (value) => value.replace(/\D/g, '').replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2').replace(/(-\d{4})\d+?$/, '$1'),
    cep: (value) => value.replace(/\D/g, '').replace(/(\d{5})(\d)/, '$1-$2').replace(/(-\d{3})\d+?$/, '$1'),
    cpfCnpj: (value) => {
        const clean = value.replace(/\D/g, '');
        if (clean.length <= 11) {
            return clean.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})/, '$1-$2').replace(/(-\d{2})\d+?$/, '$1');
        } else {
            return clean.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2').replace(/(-\d{2})\d+?$/, '$1');
        }
    },
    numbersOnly: (value) => value.replace(/\D/g, '')
};

// --- MODAL LIMPEZA ---
const ClearCartModal = ({ isOpen, onClose, onConfirm }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#00205B]/90 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white rounded-[30px] shadow-2xl w-full max-w-sm p-6 m-4 text-center animate-in zoom-in-95 duration-200">
                <div className="p-4 rounded-full bg-red-100 text-red-600 mb-4 inline-block"><Trash2 size={32} /></div>
                <h3 className="text-xl font-black text-[#00205B] mb-2 uppercase">Esvaziar Simulação?</h3>
                <div className="grid grid-cols-2 gap-3 mt-6">
                    <button onClick={onClose} className="py-3 rounded-xl text-gray-500 font-bold uppercase text-xs border border-gray-200 hover:bg-gray-50">Cancelar</button>
                    <button onClick={onConfirm} className="py-3 rounded-xl bg-red-600 text-white font-bold uppercase text-xs hover:bg-red-700">Sim, Limpar</button>
                </div>
            </div>
        </div>
    );
};

// --- RECIBO ---
const SimulatedReceiptView = ({ order, delivery, onBack }) => (
    <div className="min-h-screen bg-gray-100 p-4 md:p-10 flex justify-center items-start print:bg-white print:p-0">
        <div className="max-w-4xl w-full space-y-6 print:w-full print:max-w-none">
            <div className="flex gap-4 print:hidden">
                <button onClick={onBack} className="flex-1 bg-white border-2 border-[#00205B] text-[#00205B] py-4 rounded-[40px] font-black uppercase flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors">
                    <ArrowLeft size={20} /> Voltar
                </button>
                <button onClick={() => window.print()} className="flex-[2] bg-[#FFCD00] text-[#00205B] py-4 rounded-[40px] font-black uppercase flex items-center justify-center gap-2 hover:scale-[1.02] shadow-lg">
                    <Printer size={20}/> Imprimir
                </button>
            </div>
            <div className="bg-white rounded-[40px] overflow-hidden shadow-2xl border border-gray-200 print:shadow-none print:border-none print:rounded-none">
                <header className="bg-[#00205B] p-12 text-white flex justify-between items-center border-b-[12px] border-[#FFCD00] print:bg-white print:text-black print:border-black">
                    <div>
                        <h1 className="text-5xl font-black uppercase italic tracking-tighter mb-2">Energia <span className="text-[#FFCD00] print:text-black">Moura</span></h1>
                        <p className="text-sm font-medium opacity-80 uppercase tracking-widest">Simulação Oficial</p>
                    </div>
                    <div className="text-right"><span className="block text-4xl font-black italic opacity-50">#SIMULADO</span></div>
                </header>
                <div className="p-12 space-y-8">
                    <div className="grid grid-cols-2 gap-8 print:block print:space-y-6">
                        <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100 print:bg-transparent print:border-black print:border">
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 print:text-black">Cliente</p>
                            <p className="font-black text-[#00205B] uppercase italic text-xl print:text-black">{delivery.fullName}</p>
                            <p className="text-sm text-gray-600 mt-1 print:text-black">Doc: {delivery.document || 'Não informado'}</p>
                        </div>
                        <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100 print:bg-transparent print:border-black print:border">
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 print:text-black">Entrega</p>
                            <span className="font-bold text-[#00205B] uppercase text-sm print:text-black block mb-2">{delivery.deliveryType === 'entrega' ? '🚛 Entrega' : '🏭 Retirada'}</span>
                            {delivery.deliveryType === 'entrega' && (
                                <div className="text-xs text-gray-600 print:text-black">
                                    <p>{delivery.address.street}, {delivery.address.number}</p>
                                    <p>{delivery.address.district} - {delivery.address.city}</p>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="space-y-2">
                        <h3 className="font-black text-[#00205B] uppercase text-sm border-b pb-2 print:text-black">Itens</h3>
                        {order.items.map((item, i) => {
                            const unitPrice = safeNumber(item.price);
                            const qty = safeNumber(item.quantity) || 1;
                            return (
                                <div key={i} className="flex justify-between items-center py-3 border-b border-gray-100 last:border-0">
                                    <span className="font-bold text-gray-800 uppercase text-sm print:text-black">{qty}x {item.name}</span>
                                    <span className="font-black text-[#00205B] print:text-black">{formatMoney(unitPrice * qty)}</span>
                                </div>
                            );
                        })}
                    </div>
                    <div className="bg-[#00205B] p-8 rounded-[30px] text-white flex justify-between items-center shadow-lg print:bg-white print:text-black print:border-2 print:border-black print:shadow-none">
                        <span className="font-black uppercase text-sm tracking-widest">Total</span>
                        <span className="text-5xl font-black italic text-[#FFCD00] print:text-black">{formatMoney(safeNumber(order.total))}</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
);

// --- PÁGINA PRINCIPAL ---
export default function AdminSimulationPage() {
    const { items, clearCart, removeFromCart, updateQuantity } = useCart();
    const { addToast } = useToast();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showReceipt, setShowReceipt] = useState(false);
    
    const [isCartOpen, setIsCartOpen] = useState(true);
    const [filters, setFilters] = useState({ search: '' });
    const [showClearModal, setShowClearModal] = useState(false);
    const [errors, setErrors] = useState({});
    const [cartError, setCartError] = useState(false);

    const [formData, setFormData] = useState({ 
        fullName: '', document: '', phone: '', deliveryType: 'retirada', 
        address: { cep: '', street: '', number: '', district: '', city: '' },
        paymentMethod: 'PIX'
    });

    useEffect(() => {
        api.get('/products')
            .then(res => setProducts(res.data.content || res.data || []))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    const filteredProducts = useMemo(() => {
        return products.filter(p => p.name.toLowerCase().includes(filters.search.toLowerCase()));
    }, [products, filters]);

    // 🔥 CÁLCULO LOCAL DO TOTAL 
    const simulationTotal = useMemo(() => {
        return items.reduce((acc, item) => {
            const price = safeNumber(item.price);
            const qty = safeNumber(item.quantity) || 1;
            return acc + (price * qty);
        }, 0);
    }, [items]);

    // --- CONTROLE DE QUANTIDADE ---
    const getMaxStock = (item) => safeNumber(item.stock ?? item.inventory ?? 999);

    const handleManualChange = (item, value) => {
        if (value === '') return; 
        let newQty = parseInt(value, 10);
        const maxStock = getMaxStock(item);

        if (isNaN(newQty) || newQty < 1) newQty = 1;
        if (newQty > maxStock) {
            newQty = maxStock;
            addToast(`Estoque máximo: ${maxStock}`, 'error');
        }
        updateQuantity(item.id, newQty);
    };

    const handleBlur = (item, value) => {
        if (!value || value === '' || parseInt(value) < 1) updateQuantity(item.id, 1);
    };

    const handleIncrement = (item) => {
        const current = safeNumber(item.quantity) || 1;
        const max = getMaxStock(item);
        if (current >= max) {
            addToast(`Máximo disponível: ${max}`, 'error');
            return;
        }
        updateQuantity(item.id, current + 1);
    };

    const handleDecrement = (item) => {
        const current = safeNumber(item.quantity);
        if (current > 1) updateQuantity(item.id, current - 1);
        else removeFromCart(item.id);
    };

    // --- FORM HANDLERS ---
    const handleInput = (field, value, maskType) => {
        setFormData(prev => ({ ...prev, [field]: maskType ? masks[maskType](value) : value }));
        if (errors[field]) setErrors(prev => ({ ...prev, [field]: false }));
    };

    const handleAddressInput = (field, value, maskType) => {
        setFormData(prev => ({ ...prev, address: { ...prev.address, [field]: maskType ? masks[maskType](value) : value } }));
        if (errors[field]) setErrors(prev => ({ ...prev, [field]: false }));
    };

    const handleGenerate = () => {
        if (items.length === 0) {
            setCartError(true);
            if (!isCartOpen) setIsCartOpen(true);
            return;
        }
        setCartError(false);

        const newErrors = {};
        if (!formData.fullName.trim()) newErrors.fullName = true;
        
        const cleanDoc = formData.document.replace(/\D/g, '');
        if (cleanDoc && (cleanDoc.length !== 11 && cleanDoc.length !== 14)) newErrors.document = true;

        if (formData.deliveryType === 'entrega') {
            const cleanCep = formData.address.cep.replace(/\D/g, '');
            if (cleanCep.length !== 8) newErrors.cep = true;
            if (!formData.address.street.trim()) newErrors.street = true;
            if (!formData.address.number.trim()) newErrors.number = true;
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            if (!isCartOpen) setIsCartOpen(true);
            return;
        }
        setShowReceipt(true);
    };

    if (showReceipt) {
        return <SimulatedReceiptView order={{ total: simulationTotal, items }} delivery={formData} onBack={() => { setShowReceipt(false); setIsCartOpen(true); }} />;
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-row overflow-hidden relative font-sans">
            <ClearCartModal isOpen={showClearModal} onClose={() => setShowClearModal(false)} onConfirm={() => { clearCart(); setShowClearModal(false); }} />

            <div className={`flex-1 p-6 md:p-8 overflow-y-auto h-screen custom-scrollbar transition-all duration-300 ${isCartOpen ? 'mr-0' : ''}`}>
                <div className="max-w-[1600px] mx-auto">
                    <div className="bg-white p-8 rounded-[30px] shadow-sm border border-gray-100 mb-8 sticky top-0 z-10 flex justify-between items-center">
                        <div>
                            <h1 className="text-3xl font-black text-[#00205B] uppercase italic tracking-tighter">Simulação</h1>
                            <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Painel de Vendas</p>
                        </div>
                    </div>
                    <div className="pb-20">
                        <div className="flex justify-between items-center mb-6 px-2">
                            <h2 className="text-[#00205B] font-bold text-lg uppercase tracking-wide">Catálogo</h2>
                            <div className="relative group w-full max-w-md">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                <input placeholder="Buscar..." className="w-full bg-white border border-gray-200 focus:border-[#00205B] rounded-xl py-3 pl-12 pr-4 font-bold text-[#00205B] text-sm outline-none" value={filters.search} onChange={e => setFilters({...filters, search: e.target.value})} />
                            </div>
                        </div>
                        <ProductList products={filteredProducts} loading={loading} />
                    </div>
                </div>
            </div>

            <div className={`h-screen bg-[#00205B] shadow-2xl transition-all duration-500 ease-out border-l-[12px] border-[#FFCD00] flex flex-col z-20 sticky top-0 ${isCartOpen ? 'w-[550px] min-w-[550px]' : 'w-[90px] min-w-[90px]'}`}>
                <button onClick={() => setIsCartOpen(!isCartOpen)} className="absolute -left-5 top-24 bg-[#FFCD00] text-[#00205B] p-3 rounded-full shadow-lg hover:scale-110 transition-all z-30">
                    {isCartOpen ? <ChevronRight size={24} strokeWidth={3}/> : <ChevronLeft size={24} strokeWidth={3}/>}
                </button>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-8 flex flex-col">
                    <div className={`flex items-center justify-between mb-8 ${!isCartOpen && 'flex-col justify-center gap-4'}`}>
                        <div className="flex items-center gap-4">
                            <div className="relative">
                                <ShoppingCart size={32} className="text-[#FFCD00]"/>
                                {!isCartOpen && items.length > 0 && <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full font-bold">{items.length}</span>}
                            </div>
                            {isCartOpen && <h2 className="text-white font-black uppercase text-xl tracking-widest whitespace-nowrap">Orçamento</h2>}
                        </div>
                        {isCartOpen && items.length > 0 && (
                            <button onClick={() => setShowClearModal(true)} className="text-white/30 hover:text-red-400 transition-colors flex items-center gap-2 text-[10px] uppercase font-bold bg-white/5 px-3 py-2 rounded-lg border border-transparent hover:border-red-400/30">
                                <Trash2 size={14} /> Limpar
                            </button>
                        )}
                    </div>

                    {isCartOpen ? (
                        <div className="animate-in fade-in slide-in-from-right-8 duration-300 space-y-6">
                            <div className={`bg-white/5 rounded-2xl p-4 max-h-[300px] overflow-y-auto custom-scrollbar border ${cartError ? 'border-red-500 bg-red-500/10' : 'border-white/5'}`}>
                                {items.length === 0 ? (
                                    <div className="text-center py-4"><p className="text-white/30 italic text-sm">Carrinho vazio</p></div>
                                ) : items.map((item) => {
                                    // VARIÁVEIS SEGURAS
                                    const unitPrice = safeNumber(item.price);
                                    const qty = safeNumber(item.quantity) || 1;
                                    const subtotal = unitPrice * qty;

                                    return (
                                        <div key={item.id} className="flex justify-between items-center mb-4 pb-4 border-b border-white/5 last:border-0 last:mb-0 last:pb-0">
                                            <div className="flex-1 min-w-0 pr-4">
                                                <p className="text-xs font-black uppercase text-white line-clamp-1 mb-1">{item.name}</p>
                                                <div className="flex items-center gap-3">
                                                    <p className="text-[10px] text-[#FFCD00] font-bold">{formatMoney(subtotal)}</p>
                                                    <div className="flex items-center bg-black/20 rounded-lg p-1 border border-white/5">
                                                        <button onClick={() => handleDecrement(item)} className="w-6 h-6 flex items-center justify-center text-white/50 hover:text-white transition-colors">
                                                            <Minus size={12}/>
                                                        </button>
                                                        
                                                        <input 
                                                            type="number"
                                                            className="w-12 bg-transparent text-white text-xs font-bold text-center outline-none border-none focus:ring-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                            value={item.quantity || 1} // <--- AQUI ESTAVA A CORREÇÃO (|| 1)
                                                            onChange={(e) => handleManualChange(item, e.target.value)}
                                                            onBlur={(e) => handleBlur(item, e.target.value)}
                                                        />
                                                        
                                                        <button onClick={() => handleIncrement(item)} className="w-6 h-6 flex items-center justify-center text-white/50 hover:text-white transition-colors">
                                                            <Plus size={12}/>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                            <button onClick={() => removeFromCart(item.id)} className="text-white/20 hover:text-red-400 transition-colors"><Trash2 size={16}/></button>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* ... Resto do Formulário (Cliente/Entrega/Pagamento) ... */}
                            <div className="space-y-3">
                                <h3 className="text-[#FFCD00] text-[10px] font-black uppercase tracking-widest">Cliente</h3>
                                <input placeholder="Nome Completo *" className={`w-full bg-white/10 p-3 rounded-xl text-sm text-white font-bold outline-none border transition-all ${errors.fullName ? 'border-red-500' : 'border-transparent'}`} value={formData.fullName} onChange={e => handleInput('fullName', e.target.value)} />
                                <div className="grid grid-cols-2 gap-3">
                                    <input placeholder="CPF/CNPJ" maxLength={18} className={`w-full bg-white/10 p-3 rounded-xl text-sm text-white font-bold outline-none border ${errors.document ? 'border-red-500' : 'border-transparent'}`} value={formData.document} onChange={e => handleInput('document', e.target.value, 'cpfCnpj')} />
                                    <input placeholder="Celular" maxLength={15} className={`w-full bg-white/10 p-3 rounded-xl text-sm text-white font-bold outline-none border ${errors.phone ? 'border-red-500' : 'border-transparent'}`} value={formData.phone} onChange={e => handleInput('phone', e.target.value, 'phone')} />
                                </div>
                            </div>

                            <div className="space-y-3">
                                <h3 className="text-[#FFCD00] text-[10px] font-black uppercase tracking-widest">Entrega</h3>
                                <div className="flex bg-white/10 p-1 rounded-xl mb-3">
                                    {['retirada', 'entrega'].map(type => (
                                        <button key={type} onClick={() => setFormData({...formData, deliveryType: type})} className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${formData.deliveryType === type ? 'bg-[#FFCD00] text-[#00205B] shadow-md' : 'text-white/40 hover:text-white'}`}>{type}</button>
                                    ))}
                                </div>
                                {formData.deliveryType === 'entrega' && (
                                    <div className="grid grid-cols-6 gap-3 animate-in fade-in slide-in-from-top-2">
                                        <div className="col-span-2"><input placeholder="CEP *" maxLength={9} className={`w-full bg-white/10 p-3 rounded-xl text-xs text-white border ${errors.cep ? 'border-red-500' : 'border-transparent'}`} value={formData.address.cep} onChange={e => handleAddressInput('cep', e.target.value, 'cep')} /></div>
                                        <div className="col-span-4"><input placeholder="Cidade" className={`w-full bg-white/10 p-3 rounded-xl text-xs text-white border ${errors.city ? 'border-red-500' : 'border-transparent'}`} value={formData.address.city} onChange={e => handleAddressInput('city', e.target.value)} /></div>
                                        <div className="col-span-4"><input placeholder="Rua" className={`w-full bg-white/10 p-3 rounded-xl text-xs text-white border ${errors.street ? 'border-red-500' : 'border-transparent'}`} value={formData.address.street} onChange={e => handleAddressInput('street', e.target.value)} /></div>
                                        <div className="col-span-2"><input placeholder="Nº" maxLength={6} className={`w-full bg-white/10 p-3 rounded-xl text-xs text-white border ${errors.number ? 'border-red-500' : 'border-transparent'}`} value={formData.address.number} onChange={e => handleAddressInput('number', e.target.value, 'numbersOnly')} /></div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center gap-8 mt-10 opacity-50"><div className="w-[1px] h-20 bg-white/30"></div><span className="text-white [writing-mode:vertical-rl] rotate-180 uppercase font-black tracking-[0.5em] text-xs">Simulação</span></div>
                    )}
                </div>

                <div className="p-8 bg-black/20 backdrop-blur-md border-t border-white/10">
                    {isCartOpen ? (
                        <>
                            <div className="flex justify-between items-end mb-6">
                                <span className="text-xs font-bold text-white/50 uppercase">Total Estimado</span>
                                {/* USAMOS O CÁLCULO LOCAL (simulationTotal) */}
                                <span className="text-4xl font-black italic tracking-tighter text-white">{formatMoney(simulationTotal)}</span>
                            </div>
                            <button onClick={handleGenerate} className="w-full py-4 rounded-[20px] bg-[#FFCD00] text-[#00205B] font-black uppercase text-lg flex items-center justify-center gap-3 hover:bg-yellow-400 hover:scale-[1.02] shadow-[0_0_30px_rgba(255,205,0,0.3)] transition-all active:scale-95">
                                <Zap size={20} fill="currentColor"/> Gerar Orçamento
                            </button>
                        </>
                    ) : (
                        <div className="flex justify-center"><button onClick={() => setIsCartOpen(true)} className="p-3 bg-[#FFCD00] text-[#00205B] rounded-xl shadow-lg hover:scale-110 transition-transform"><Zap size={24} fill="currentColor"/></button></div>
                    )}
                </div>
            </div>
        </div>
    );
}