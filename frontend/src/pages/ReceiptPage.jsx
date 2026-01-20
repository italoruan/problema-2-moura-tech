import React from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { formatMoney } from '../utils/formatters';
import { 
    Printer, ArrowLeft, Calendar, User, MapPin, 
    CreditCard, Package, ShieldCheck 
} from 'lucide-react';

const formatBatteryName = (item) => {
    if (!item) return "Produto";
    const parts = ["Bateria"];
    if (item.amperage) parts.push(item.amperage);
    if (item.technology) parts.push(item.technology);
    if (!item.amperage && !item.technology) return item.name;
    return parts.join(" "); 
};

export default function ReceiptPage() {
    const location = useLocation();
    const navigate = useNavigate();
    
    const { order, delivery } = location.state || {};
    const loggedInUser = JSON.parse(localStorage.getItem('@Moura:user') || '{}');

    if (!order) return <Navigate to="/meus-pedidos" replace />;

    const clientDoc = delivery?.document || order.userCpf || order.cpf || order.document || loggedInUser.cpf || "Não informado";
    const clientName = delivery?.fullName || order.userName || order.clientName || loggedInUser.name || "Cliente Consumidor";
    const clientPhone = delivery?.phone || order.phone || order.userPhone || "";
    const paymentMethod = delivery?.paymentMethod || order.paymentMethod || "Processado";
    const deliveryType = delivery?.deliveryType || order.deliveryType || "Retirada";
    
    const addr = delivery?.address || order.address;
    let addressString = "Endereço não registrado";
    if (typeof addr === 'string') {
        addressString = addr;
    } else if (addr) {
        addressString = `${addr.street || ''}, ${addr.number || ''} - ${addr.district || ''}, ${addr.city || ''}`;
    }

    return (
        <div className="min-h-screen bg-gray-50 p-6 md:p-12 font-sans print:bg-white print:p-0 print:min-h-0">
            {/* CSS Específico para Impressão */}
            <style>
                {`
                    @media print {
                        @page { size: auto; margin: 0mm; }
                        body { margin: 0; padding: 0; }
                        .print-container { 
                            box-shadow: none !important; 
                            border: none !important; 
                            border-radius: 0 !important;
                            width: 100% !important;
                            max-width: none !important;
                        }
                        /* Força caber em uma página reduzindo escala se necessário */
                        html, body {
                            height: 100%;
                            overflow: hidden;
                            page-break-after: avoid;
                            page-break-before: avoid;
                        }
                        .page-content {
                            transform: scale(0.95);
                            transform-origin: top center;
                        }
                    }
                `}
            </style>

            <div className="max-w-4xl mx-auto page-content">
                <div className="flex justify-between items-center mb-8 print:hidden">
                    <button onClick={() => navigate(-1)} className="flex items-center gap-3 text-[#00205B] font-black uppercase text-xs tracking-widest hover:underline"> 
                        <ArrowLeft size={18} strokeWidth={3}/> Voltar
                    </button>
                    <button onClick={() => window.print()} className="bg-[#00205B] text-white px-8 py-4 rounded-[20px] font-black uppercase text-xs shadow-xl flex items-center gap-3 hover:bg-blue-900 transition-all hover:scale-105">
                        <Printer size={18}/> Imprimir Comprovante
                    </button>
                </div>

                <div className="bg-white rounded-[40px] shadow-2xl overflow-hidden border border-gray-200 print-container">
                    <header className="bg-[#00205B] p-10 md:p-12 text-white flex flex-col md:flex-row justify-between items-start md:items-center border-b-[12px] border-[#FFCD00] print:bg-white print:text-black print:border-black print:p-6">
                        <div>
                            <h1 className="text-4xl font-black uppercase italic tracking-tighter mb-2">Energia <span className="text-[#FFCD00] print:text-black">Moura</span></h1>
                            <p className="text-sm font-medium opacity-80 uppercase tracking-[0.3em]">Comprovante Oficial</p>
                        </div>
                        <div className="mt-6 md:mt-0 text-right">
                            <span className="block text-4xl font-black italic opacity-100 text-[#FFCD00] print:text-black">#{String(order.id).padStart(4, '0')}</span>
                            <div className="flex items-center justify-end gap-2 text-sm font-mono opacity-80 mt-1">
                                <Calendar size={14}/> {new Date(order.createdAt).toLocaleDateString()} &bull; {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                        </div>
                    </header>

                    <div className="p-10 md:p-12 space-y-12 print:p-6 print:space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 pb-12 border-b border-gray-100 print:pb-6">
                            <div className="space-y-4">
                                <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] flex items-center gap-2"><User size={12} className="text-[#FFCD00] print:text-black"/> Dados do Cliente</h3>
                                <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100 print:bg-transparent print:border-black print:p-4">
                                    <p className="font-black text-[#00205B] uppercase text-lg leading-tight print:text-black">{clientName}</p>
                                    <div className="mt-2 text-xs font-bold text-gray-500 uppercase space-y-1 print:text-black">
                                        <p>Doc: {clientDoc}</p>
                                        {clientPhone && <p>Tel: {clientPhone}</p>}
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] flex items-center gap-2"><Package size={12} className="text-[#FFCD00] print:text-black"/> Detalhes do Pedido</h3>
                                <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100 print:bg-transparent print:border-black print:p-4">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-xs font-bold uppercase text-gray-500 print:text-black">Método:</span>
                                        <span className="font-black text-[#00205B] uppercase print:text-black">{deliveryType}</span>
                                    </div>
                                    {deliveryType.toLowerCase().includes('entrega') && (
                                        <div className="flex gap-2 items-start mb-4">
                                            <MapPin size={14} className="text-[#FFCD00] mt-0.5 shrink-0 print:text-black"/>
                                            <p className="text-xs font-bold text-gray-600 leading-snug print:text-black uppercase">{addressString}</p>
                                        </div>
                                    )}
                                    <div className="pt-3 border-t border-gray-200 flex justify-between items-center">
                                        <span className="text-xs font-bold uppercase text-gray-500 flex items-center gap-1 print:text-black"><CreditCard size={12}/> Pagamento:</span>
                                        <span className="font-black text-[#00205B] uppercase text-sm print:text-black">{paymentMethod}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2"><ShieldCheck size={12} className="text-[#FFCD00] print:text-black"/> Itens Adquiridos</h3>
                            <div className="space-y-3">
                                {order.items?.map((item, i) => {
                                    const realPrice = item.unitPrice !== undefined ? item.unitPrice : item.price;
                                    const totalItem = realPrice * item.quantity;
                                    return (
                                        <div key={i} className="flex justify-between items-center p-5 bg-gray-50 rounded-2xl border border-transparent hover:border-gray-200 transition-colors print:bg-transparent print:border-b print:border-black print:rounded-none print:p-2">
                                            <div className="flex items-center gap-4">
                                                <span className="w-8 h-8 rounded-lg bg-[#00205B] text-white flex items-center justify-center font-black text-xs print:bg-black print:text-white">{item.quantity}x</span>
                                                <div>
                                                    <p className="font-black text-[#00205B] uppercase text-sm print:text-black">{formatBatteryName(item)}</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-[9px] font-bold text-gray-400 bg-white border border-gray-200 px-2 py-0.5 rounded uppercase print:text-black print:border-black">{item.category || 'Peça Original'}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <p className="font-black text-[#00205B] print:text-black">{formatMoney(totalItem || 0)}</p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="bg-[#00205B] p-10 rounded-[30px] text-white flex justify-between items-center shadow-xl print:bg-white print:text-black print:border-2 print:border-black print:shadow-none print:p-6">
                            <div>
                                <span className="block text-[10px] font-black uppercase tracking-[0.3em] opacity-70 mb-1">Valor Total</span>
                                <span className="text-xs font-medium opacity-50 uppercase tracking-widest">Impostos Incluídos</span>
                            </div>
                            <span className="text-5xl font-black italic tracking-tighter text-[#FFCD00] print:text-black">{formatMoney(order.total)}</span>
                        </div>

                        <div className="text-center pt-8 border-t border-dashed border-gray-200 print:pt-4">
                            <p className="text-gray-400 text-xs font-bold uppercase print:text-black">Obrigado pela preferência!</p>
                            <p className="text-gray-300 text-[10px] uppercase mt-2 tracking-widest print:text-black">Revenda Oficial Moura &bull; Garantia de Qualidade</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}