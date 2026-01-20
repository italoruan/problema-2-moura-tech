import React from 'react';
import { useCart } from '../context/CartContext';
import { formatMoney } from '../utils/formatters';
import { ShoppingCart, AlertCircle, PackageX } from 'lucide-react';
import { useToast } from './Toast';

export default function ProductCard({ product }) {
    const { addToCart, items } = useCart(); // Pegamos items para saber quantos já tem no carrinho
    const { addToast } = useToast();

    // Normaliza estoque
    const stockAmount = Number(product.stock ?? product.quantity ?? 0);
    const hasStock = stockAmount > 0;

    const handleAdd = () => {
        if (!hasStock) {
            addToast('Produto esgotado!', 'error');
            return;
        }

        // Verifica quanto já tem no carrinho
        const itemInCart = items.find(i => i.id === product.id);
        const currentQty = itemInCart ? Number(itemInCart.quantity) : 0;

        if (currentQty >= stockAmount) {
            addToast(`Você já tem todo o estoque disponível (${stockAmount} un) no carrinho.`, 'error');
            return;
        }

        addToCart(product);
        addToast(`${product.name} adicionado!`, 'success');
    };

    return (
        <div className={`bg-white rounded-[35px] p-6 shadow-sm border border-gray-100 flex flex-col h-full group relative overflow-hidden transition-all duration-300 ${hasStock ? 'hover:shadow-xl hover:scale-[1.02]' : 'opacity-60 grayscale'}`}>
            
            {/* FAIXA DE ESGOTADO */}
            {!hasStock && (
                <div className="absolute top-0 right-0 left-0 bg-gray-200 text-gray-500 text-[10px] font-black uppercase py-2 text-center tracking-[0.2em] z-20 shadow-sm">
                    Esgotado
                </div>
            )}

            {/* Imagem */}
            <div className={`h-48 rounded-[25px] flex items-center justify-center mb-6 p-4 transition-colors ${hasStock ? 'bg-gray-50 group-hover:bg-[#00205B]/5' : 'bg-gray-100'}`}>
                {product.image ? (
                    <img src={product.image} alt={product.name} className="h-full object-contain drop-shadow-md mix-blend-multiply" />
                ) : (
                    <div className="text-gray-300 font-bold uppercase text-xs">Sem Imagem</div>
                )}
            </div>

            {/* Conteúdo */}
            <div className="flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-black text-[#FFCD00] bg-[#00205B] px-2 py-1 rounded uppercase tracking-wide">
                        {product.category || 'Moura'}
                    </span>
                    
                    {hasStock ? (
                        <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-1 rounded border border-green-100">
                            {stockAmount} un
                        </span>
                    ) : (
                        <span className="text-[10px] font-bold text-red-400 bg-red-50 px-2 py-1 rounded flex items-center gap-1 border border-red-100">
                            <PackageX size={12}/> Indisponível
                        </span>
                    )}
                </div>

                <h3 className="text-lg font-black text-[#00205B] uppercase leading-tight mb-1 line-clamp-2">
                    {product.name}
                </h3>
                <p className="text-xs text-gray-400 font-bold uppercase mb-4">
                    {product.technology || 'Convencional'} &bull; {product.amperage || 'Standard'}
                </p>

                <div className="mt-auto flex items-end justify-between gap-4">
                    <div>
                        <p className="text-[10px] text-gray-400 font-bold uppercase line-through">
                            {formatMoney(product.price * 1.15)}
                        </p>
                        <p className="text-2xl font-black text-[#00205B] italic tracking-tighter">
                            {formatMoney(product.price)}
                        </p>
                    </div>

                    <button 
                        onClick={handleAdd}
                        disabled={!hasStock}
                        className={`
                            w-12 h-12 rounded-xl flex items-center justify-center transition-all shadow-lg
                            ${hasStock 
                                ? 'bg-[#FFCD00] text-[#00205B] hover:bg-[#00205B] hover:text-[#FFCD00] active:scale-90 cursor-pointer' 
                                : 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-300'
                            }
                        `}
                        title={hasStock ? "Adicionar ao Carrinho" : "Produto Esgotado"}
                    >
                        {hasStock ? <ShoppingCart size={20} strokeWidth={3} /> : <AlertCircle size={20} />}
                    </button>
                </div>
            </div>
        </div>
    );
}