import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import api from '../services/api';
import { formatMoney } from '../utils/formatters';
import { 
    Trash2, ShoppingCart, ArrowRight, 
    Minus, Plus, Smartphone, CreditCard, Barcode,
    MapPin, User, ChevronRight, AlertCircle, Loader2, Store, Lock 
} from 'lucide-react';
import { useToast } from './Toast';

// --- FUNÇÃO DE SEGURANÇA (Igual ao Admin) ---
const safeNumber = (value) => {
    if (value === undefined || value === null || value === '') return 0;
    const num = parseFloat(value);
    return isNaN(num) ? 0 : num;
};

// --- MÁSCARAS ---
const masks = {
    phone: (value) => value.replace(/\D/g, '').replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2').replace(/(-\d{4})\d+?$/, '$1'),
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

export default function CartDrawer({ isOpen, onClose }) {
    const { items, removeFromCart, updateQuantity, clearCart } = useCart();
    const navigate = useNavigate();
    const { addToast } = useToast();
    
    const [isConfirmingClear, setIsConfirmingClear] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    
    const userData = JSON.parse(localStorage.getItem('@Moura:user') || '{}');

    // Inicializa formulário (Sem campo nome, pois vem do userData)
    const [formData, setFormData] = useState({ 
        document: userData.cpf || userData.document || '', 
        phone: userData.phone || '', 
        deliveryType: 'retirada', 
        address: { cep: '', street: '', number: '', district: '', city: '' },
        paymentMethod: 'PIX'
    });

    // Atualiza dados se o usuário logar/mudar
    useEffect(() => {
        if (isOpen && userData.cpf) {
            setFormData(prev => ({
                ...prev,
                document: prev.document || userData.cpf || '',
                phone: prev.phone || userData.phone || ''
            }));
        }
    }, [isOpen]);

    // 🔥 CÁLCULO LOCAL DO TOTAL (Blindado contra 0)
    const cartTotal = useMemo(() => {
        return items.reduce((acc, item) => {
            const price = safeNumber(item.price || item.unitPrice);
            const qty = safeNumber(item.quantity) || 1;
            return acc + (price * qty);
        }, 0);
    }, [items]);

    if (!isOpen) return null;

    // --- MANIPULADORES DE QUANTIDADE ---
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
            addToast(`Estoque limite atingido.`, 'error');
            return;
        }
        updateQuantity(item.id, current + 1);
    };

    const handleDecrement = (item) => {
        const current = safeNumber(item.quantity);
        if (current > 1) updateQuantity(item.id, current - 1);
        else removeFromCart(item.id);
    };

    // --- FORMULÁRIO ---
    const handleInput = (field, value, maskType) => {
        setFormData(prev => ({ ...prev, [field]: maskType ? masks[maskType](value) : value }));
        if (errors[field]) setErrors(prev => ({ ...prev, [field]: false }));
    };

    const handleAddressInput = (field, value, maskType) => {
        setFormData(prev => ({ ...prev, address: { ...prev.address, [field]: maskType ? masks[maskType](value) : value } }));
        if (errors[field]) setErrors(prev => ({ ...prev, [field]: false }));
    };

    const handleCheckout = async () => {
        const newErrors = {};
        if (!formData.document || formData.document.length < 11) newErrors.document = true;
        if (!formData.phone || formData.phone.length < 10) newErrors.phone = true;
        
        if (formData.deliveryType === 'entrega') {
            if (!formData.address.street || !formData.address.number) newErrors.address = true;
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        setLoading(true);
        try {
            const payload = {
                items: items.map(item => ({ 
                    productId: Number(item.id), 
                    quantity: safeNumber(item.quantity) || 1
                })),
                clientName: userData.name, // Nome fixo do login
                cpf: formData.document,
                phone: formData.phone,
                address: formData.deliveryType === 'entrega' 
                    ? `${formData.address.street}, ${formData.address.number} - ${formData.address.district}, ${formData.address.city}`
                    : 'RETIRADA NA LOJA',
                paymentMethod: formData.paymentMethod
            };

            const response = await api.post('/cart/checkout', payload);
            
            clearCart();
            onClose();
            
            // Passa os dados para o Recibo
            navigate('/recibo', { 
                state: { 
                    order: response.data, 
                    delivery: { ...formData, fullName: userData.name } 
                } 
            });

        } catch (err) {
            console.error("Erro checkout:", err);
            addToast("Erro ao finalizar pedido. Tente novamente.", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed top-0 right-0 bottom-0 z-[60] flex justify-end pointer-events-none">
            <div className="absolute inset-0 bg-[#00205B]/40 backdrop-blur-sm transition-opacity duration-300 pointer-events-auto" onClick={onClose} />
            
            <div className="pointer-events-auto relative w-full max-w-[480px] h-full bg-[#00205B] shadow-2xl flex flex-col border-l-8 border-[#FFCD00] animate-in slide-in-from-right duration-500 ease-out">
                
                <button onClick={onClose} className="absolute -left-6 top-8 bg-[#FFCD00] text-[#00205B] p-3 rounded-full shadow-lg hover:scale-110 transition-transform z-50 border-2 border-[#00205B]">
                    <ChevronRight size={24} strokeWidth={3} />
                </button>

                {/* CABEÇALHO */}
                <div className="p-8 pb-6 flex items-center justify-between shrink-0 bg-[#00205B]">
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <ShoppingCart size={32} className="text-[#FFCD00]" />
                            <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full font-bold shadow-sm border border-[#00205B]">
                                {items.length}
                            </span>
                        </div>
                        <div>
                            <h2 className="text-white font-black uppercase text-2xl tracking-tighter italic">Seu Carrinho</h2>
                            <p className="text-white/40 text-xs font-bold uppercase tracking-widest">Resumo do Pedido</p>
                        </div>
                    </div>
                    {items.length > 0 && !isConfirmingClear && (
                        <button onClick={() => setIsConfirmingClear(true)} className="text-white/30 hover:text-red-400 transition-colors p-2 rounded-lg hover:bg-white/5" title="Esvaziar">
                            <Trash2 size={20} />
                        </button>
                    )}
                </div>

                {isConfirmingClear && (
                    <div className="mx-8 mb-4 p-4 bg-red-500/10 border border-red-500/30 rounded-2xl animate-in fade-in slide-in-from-top-2">
                        <div className="flex items-center gap-2 mb-3 text-red-200">
                            <AlertCircle size={16} className="text-red-400"/>
                            <p className="text-xs font-bold uppercase tracking-wide">Esvaziar carrinho?</p>
                        </div>
                        <div className="flex gap-3">
                            <button onClick={() => setIsConfirmingClear(false)} className="flex-1 py-2 bg-white/5 text-white/60 hover:text-white font-bold rounded-xl text-xs uppercase transition-colors">Cancelar</button>
                            <button onClick={() => { clearCart(); setIsConfirmingClear(false); }} className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl text-xs uppercase shadow-lg transition-colors">Sim, Limpar</button>
                        </div>
                    </div>
                )}

                {/* CONTEÚDO */}
                <div className="flex-1 overflow-y-auto p-8 pt-0 custom-scrollbar space-y-8 flex flex-col">
                    
                    {/* ESTADO VAZIO */}
                    {items.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-10 space-y-6 opacity-60">
                            <div className="w-32 h-32 bg-white/5 rounded-full flex items-center justify-center border-4 border-white/5">
                                <ShoppingCart size={48} className="text-white/20" />
                            </div>
                            <div>
                                <h3 className="text-white font-black uppercase text-xl italic tracking-tighter">Carrinho Vazio</h3>
                                <p className="text-white/40 font-bold uppercase text-xs tracking-widest mt-2">Adicione baterias para começar.</p>
                            </div>
                            <button onClick={onClose} className="px-8 py-3 bg-[#FFCD00] text-[#00205B] rounded-xl font-black uppercase text-xs hover:bg-yellow-400 transition-all flex items-center gap-2">
                                <Store size={16} /> Voltar à Loja
                            </button>
                        </div>
                    ) : (
                        <div className="bg-white/5 rounded-2xl p-4 border border-white/5 space-y-4">
                            {items.map((item) => {
                                const unitPrice = safeNumber(item.price || item.unitPrice);
                                const qty = safeNumber(item.quantity) || 1;
                                const subtotal = unitPrice * qty;

                                return (
                                    <div key={item.id} className="flex justify-between items-center pb-4 border-b border-white/5 last:border-0 last:pb-0">
                                        <div className="flex-1 min-w-0 pr-4">
                                            <h3 className="text-white font-black uppercase text-xs truncate mb-2">{item.name}</h3>
                                            <div className="flex items-center gap-3">
                                                <p className="text-[#FFCD00] font-bold text-xs">{formatMoney(subtotal)}</p>
                                                
                                                {/* CONTROLE QUANTIDADE BLINDADO (|| 1) */}
                                                <div className="flex items-center bg-black/20 rounded-lg p-1 border border-white/5">
                                                    <button onClick={() => handleDecrement(item)} className="w-7 h-7 flex items-center justify-center text-white/50 hover:text-white transition-colors">
                                                        <Minus size={12}/>
                                                    </button>
                                                    
                                                    <input 
                                                        type="number"
                                                        className="w-10 bg-transparent text-white text-xs font-bold text-center outline-none border-none focus:ring-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                        value={item.quantity || 1} // <-- AQUI ESTÁ A CORREÇÃO
                                                        onChange={(e) => handleManualChange(item, e.target.value)}
                                                        onBlur={(e) => handleBlur(item, e.target.value)}
                                                    />
                                                    
                                                    <button onClick={() => handleIncrement(item)} className="w-7 h-7 flex items-center justify-center text-white/50 hover:text-white transition-colors">
                                                        <Plus size={12}/>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                        <button onClick={() => removeFromCart(item.id)} className="text-white/20 hover:text-red-400 p-2 transition-colors"><Trash2 size={16}/></button>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {items.length > 0 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-4">
                            
                            {/* DADOS PESSOAIS - MODO VISUALIZAÇÃO */}
                            <div className="space-y-3">
                                <h3 className="text-[#FFCD00] text-[10px] font-black uppercase tracking-widest flex items-center gap-2 border-b border-white/10 pb-1"><User size={12}/> Dados do Cliente</h3>
                                
                                {/* CARD FIXO COM NOME DO LOGIN */}
                                <div className="bg-blue-500/20 border border-blue-400/30 rounded-xl p-3 flex items-center gap-3">
                                    <div className="bg-blue-500/20 p-2 rounded-full text-blue-200"><Lock size={16} /></div>
                                    <div>
                                        <p className="text-[10px] text-blue-200 uppercase font-bold tracking-wider">Comprando como</p>
                                        <p className="text-sm font-black text-white uppercase truncate">{userData.name || 'Cliente'}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <input placeholder="CPF/CNPJ *" maxLength={18} className={`w-full bg-white/10 p-3 rounded-xl text-sm text-white font-bold outline-none border ${errors.document ? 'border-red-500' : 'border-transparent'}`} value={formData.document} onChange={e => handleInput('document', e.target.value, 'cpfCnpj')} />
                                        {errors.document && <span className="text-[10px] text-red-400 font-bold">Obrigatório</span>}
                                    </div>
                                    <div>
                                        <input placeholder="Celular *" maxLength={15} className={`w-full bg-white/10 p-3 rounded-xl text-sm text-white font-bold outline-none border ${errors.phone ? 'border-red-500' : 'border-transparent'}`} value={formData.phone} onChange={e => handleInput('phone', e.target.value, 'phone')} />
                                        {errors.phone && <span className="text-[10px] text-red-400 font-bold">Obrigatório</span>}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <h3 className="text-[#FFCD00] text-[10px] font-black uppercase tracking-widest flex items-center gap-2 border-b border-white/10 pb-1"><MapPin size={12}/> Entrega</h3>
                                <div className="flex bg-white/10 p-1 rounded-xl mb-3">
                                    {['retirada', 'entrega'].map(type => (
                                        <button key={type} onClick={() => setFormData({...formData, deliveryType: type})} className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${formData.deliveryType === type ? 'bg-[#FFCD00] text-[#00205B] shadow-md' : 'text-white/40 hover:text-white'}`}>{type}</button>
                                    ))}
                                </div>
                                {formData.deliveryType === 'entrega' && (
                                    <div className="grid grid-cols-6 gap-3 animate-in fade-in slide-in-from-top-2">
                                        <div className="col-span-2"><input placeholder="CEP *" maxLength={9} className="w-full bg-white/10 p-3 rounded-xl text-xs text-white border border-transparent" value={formData.address.cep} onChange={e => handleAddressInput('cep', e.target.value, 'cep')} /></div>
                                        <div className="col-span-4"><input placeholder="Cidade *" className="w-full bg-white/10 p-3 rounded-xl text-xs text-white border border-transparent" value={formData.address.city} onChange={e => handleAddressInput('city', e.target.value)} /></div>
                                        <div className="col-span-4"><input placeholder="Rua *" className={`w-full bg-white/10 p-3 rounded-xl text-xs text-white border ${errors.address ? 'border-red-500' : 'border-transparent'}`} value={formData.address.street} onChange={e => handleAddressInput('street', e.target.value)} /></div>
                                        <div className="col-span-2"><input placeholder="Nº *" maxLength={6} className="w-full bg-white/10 p-3 rounded-xl text-xs text-white border border-transparent" value={formData.address.number} onChange={e => handleAddressInput('number', e.target.value, 'numbersOnly')} /></div>
                                        <div className="col-span-6"><input placeholder="Bairro *" className="w-full bg-white/10 p-3 rounded-xl text-xs text-white border border-transparent" value={formData.address.district} onChange={e => handleAddressInput('district', e.target.value)} /></div>
                                    </div>
                                )}
                            </div>

                            <div className="space-y-3">
                                <h3 className="text-[#FFCD00] text-[10px] font-black uppercase tracking-widest flex items-center gap-2 border-b border-white/10 pb-1"><CreditCard size={12}/> Pagamento</h3>
                                <div className="grid grid-cols-3 gap-2">
                                    {[{id:'PIX',icon:<Smartphone size={18}/>},{id:'Cartão',icon:<CreditCard size={18}/>},{id:'Boleto',icon:<Barcode size={18}/>}].map(m=>(
                                        <button key={m.id} onClick={()=>setFormData({...formData,paymentMethod:m.id})} className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${formData.paymentMethod===m.id?'bg-white border-[#FFCD00] text-[#00205B]':'bg-white/5 border-transparent text-white/40 hover:bg-white/10'}`}>
                                            {m.icon}<span className="text-[10px] font-bold mt-1 uppercase">{m.id}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="p-8 bg-black/20 backdrop-blur-xl border-t border-white/10 shrink-0 z-10">
                    <div className="flex justify-between items-end mb-6">
                        <div>
                            <p className="text-white/50 font-bold uppercase text-[10px] tracking-widest mb-1">Total a Pagar</p>
                            <div className="h-1 w-8 bg-[#FFCD00] rounded-full"></div>
                        </div>
                        {/* TOTAL BLINDADO */}
                        <span className="text-4xl font-black text-white italic tracking-tighter shadow-black drop-shadow-lg">
                            {formatMoney(cartTotal)}
                        </span>
                    </div>
                    
                    <button onClick={handleCheckout} disabled={items.length === 0 || loading} className={`w-full py-5 rounded-[20px] font-black uppercase text-lg flex items-center justify-center gap-3 transition-all transform ${items.length === 0 || loading ? 'bg-gray-600 text-gray-400 cursor-not-allowed opacity-50' : 'bg-[#FFCD00] text-[#00205B] hover:bg-yellow-400 hover:scale-[1.02] shadow-[0_0_30px_rgba(255,205,0,0.3)] active:scale-95'}`}>
                        {loading ? <Loader2 size={24} className="animate-spin" /> : <>Finalizar Compra <ArrowRight size={22} strokeWidth={3} /></>}
                    </button>
                </div>
            </div>
        </div>
    );
}