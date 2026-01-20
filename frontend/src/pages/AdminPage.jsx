import { useEffect, useState, useMemo } from 'react';
import api from '../services/api'; 
import { 
    Trash2, Plus, Package, Pencil, Search, Car, Bike, Truck, Anchor, Zap, 
    Tag, Filter, Eraser, DollarSign, PackageX, CheckCircle, AlertTriangle 
} from 'lucide-react';
import ProductForm from '../components/ProductForm';
import ConfirmationModal from '../components/ConfirmationModal';
import { formatMoney } from '../utils/formatters';
import { useToast } from '../components/Toast';

// --- CONFIGURAÇÃO DE CATEGORIAS ---
const CATEGORIES = [
  "Automotiva (Carros)", "Motos", "Pesados (Caminhões/Ônibus)",
  "Náutica / Boats", "Estacionária / Solar / Nobreak"
];

// Regras para os selects dinâmicos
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

const getCategoryStyle = (catName) => {
    if (!catName) return { icon: Tag, label: 'Geral', style: 'bg-gray-100 text-gray-600' };
    if (catName.includes("Carros")) return { icon: Car, label: 'Auto', style: 'bg-blue-100 text-blue-700' };
    if (catName.includes("Motos")) return { icon: Bike, label: 'Moto', style: 'bg-orange-100 text-orange-700' };
    if (catName.includes("Pesados")) return { icon: Truck, label: 'Pesados', style: 'bg-slate-100 text-slate-700' };
    if (catName.includes("Boats")) return { icon: Anchor, label: 'Náutica', style: 'bg-cyan-100 text-cyan-700' };
    if (catName.includes("Solar")) return { icon: Zap, label: 'Solar', style: 'bg-yellow-100 text-yellow-700' };
    return { icon: Tag, label: catName, style: 'bg-gray-100 text-gray-600' };
};

export default function AdminPage() {
  const { addToast } = useToast();
  const [products, setProducts] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  
  // Modais
  const [modalConfig, setModalConfig] = useState({ isOpen: false, type: '', data: null });

  // --- FILTROS COMPLETOS ---
  const [filters, setFilters] = useState({ 
      search: '', 
      category: 'Todos', 
      amperage: '', 
      technology: '',
      stockStatus: 'all', // 'all', 'in_stock', 'out_of_stock'
      minPrice: '',
      maxPrice: ''
  });

  const [availableAmperages, setAvailableAmperages] = useState([]);
  const [availableTechnologies, setAvailableTechnologies] = useState([]);

  useEffect(() => { loadProducts(); }, []);

  // Atualiza selects baseados na categoria
  useEffect(() => {
    if (filters.category !== 'Todos') {
        setAvailableAmperages(AMPERAGE_RULES[filters.category] || []);
        setAvailableTechnologies(TECHNOLOGY_RULES[filters.category] || []);
    } else {
        // Se "Todos", junta tudo sem duplicatas
        const allAmps = [...new Set(Object.values(AMPERAGE_RULES).flat())].sort((a,b) => parseInt(a)-parseInt(b));
        const allTechs = [...new Set(Object.values(TECHNOLOGY_RULES).flat())];
        setAvailableAmperages(allAmps);
        setAvailableTechnologies(allTechs);
    }
  }, [filters.category]);

  async function loadProducts() {
    try {
      const response = await api.get('/products');
      const data = response.data.content || response.data;
      setProducts(Array.isArray(data) ? data : []);
    } catch (error) {
      addToast("Erro ao carregar produtos.", "error");
      setProducts([]);
    }
  }

  // --- LÓGICA DE FILTRAGEM ---
  const filteredProducts = useMemo(() => {
    return products.filter(product => {
        const nameLower = product.name.toLowerCase();
        const searchLower = filters.search.toLowerCase();
        
        // 1. Busca Texto
        const matchesSearch = nameLower.includes(searchLower) || String(product.id).includes(searchLower);
        
        // 2. Categoria
        const matchesCategory = filters.category === 'Todos' || product.category === filters.category;
        
        // 3. Amperagem e Tecnologia
        const matchesAmp = !filters.amperage || 
            (product.amperage && product.amperage === filters.amperage) || 
            nameLower.includes(filters.amperage.toLowerCase());
            
        const matchesTech = !filters.technology || 
            (product.model && product.model.toLowerCase().includes(filters.technology.toLowerCase())) ||
            nameLower.includes(filters.technology.split(' ')[0].toLowerCase());

        // 4. Status de Estoque
        let matchesStock = true;
        const stock = product.stock || 0;
        if (filters.stockStatus === 'out_of_stock') matchesStock = stock === 0;
        if (filters.stockStatus === 'in_stock') matchesStock = stock > 0;

        // 5. Faixa de Preço
        let matchesPrice = true;
        const price = parseFloat(product.price);
        if (filters.minPrice && price < parseFloat(filters.minPrice)) matchesPrice = false;
        if (filters.maxPrice && price > parseFloat(filters.maxPrice)) matchesPrice = false;

        return matchesSearch && matchesCategory && matchesAmp && matchesTech && matchesStock && matchesPrice;
    });
  }, [products, filters]);

  // --- AÇÕES ---
  const handleClearFilters = () => {
      setFilters({ 
          search: '', category: 'Todos', amperage: '', technology: '', 
          stockStatus: 'all', minPrice: '', maxPrice: '' 
      });
  };

  const handleBulkDelete = () => {
      if (filteredProducts.length === 0) return;
      setModalConfig({
          isOpen: true,
          type: 'BULK_DELETE',
          data: filteredProducts
      });
  };

  const confirmAction = async () => {
      if (modalConfig.type === 'SINGLE_DELETE') {
          try {
              await api.delete(`/products/${modalConfig.data.id}`);
              loadProducts();
              addToast('Produto excluído.', 'success');
          } catch (e) { addToast('Erro ao excluir.', 'error'); }
      } 
      else if (modalConfig.type === 'BULK_DELETE') {
          try {
              // Deleta um por um (ou endpoint bulk se tiver)
              const ids = modalConfig.data.map(p => p.id);
              await Promise.all(ids.map(id => api.delete(`/products/${id}`)));
              loadProducts();
              addToast(`${ids.length} produtos excluídos.`, 'success');
              handleClearFilters(); // Reseta filtros para evitar ver tela vazia
          } catch (e) { addToast('Erro na exclusão em massa.', 'error'); }
      }
      setModalConfig({ isOpen: false, type: '', data: null });
  };

  // Verifica se algum filtro está ativo
  const hasActiveFilters = 
    filters.search || filters.category !== 'Todos' || filters.amperage || 
    filters.technology || filters.stockStatus !== 'all' || filters.minPrice || filters.maxPrice;

  return (
    <div className="container mx-auto px-4 py-8 font-sans">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-black text-[#00205B] uppercase italic tracking-tighter">Painel Administrativo</h1>
          <p className="text-gray-500 font-bold text-xs uppercase tracking-widest">Gestão de Estoque</p>
        </div>
        <button 
          onClick={() => { setEditingProduct(null); setIsFormOpen(true); }}
          className="bg-[#00205B] hover:bg-blue-900 text-white px-6 py-3 rounded-xl flex items-center gap-2 font-black uppercase text-xs shadow-lg transition-all border-b-4 border-[#FFCD00] active:border-b-0 active:translate-y-1"
        >
          <Plus size={18} className="text-[#FFCD00]" /> Nova Bateria
        </button>
      </div>

      {/* ÁREA DE FILTROS AVANÇADA */}
      <div className="bg-white p-6 rounded-[25px] shadow-sm border border-gray-100 mb-8 space-y-6">
        
        {/* Linha 1: Busca e Categoria */}
        <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input 
                    placeholder="Buscar por nome, ID ou descrição..." 
                    value={filters.search} 
                    onChange={e => setFilters({...filters, search: e.target.value})} 
                    className="w-full pl-12 p-3 bg-gray-50 border border-transparent focus:border-[#00205B] rounded-xl outline-none font-bold text-[#00205B] transition-all" 
                />
            </div>
            <div className="w-full md:w-64">
                <select 
                    value={filters.category} 
                    onChange={e => setFilters({...filters, category: e.target.value})} 
                    className="w-full p-3 bg-gray-50 border border-transparent focus:border-[#00205B] rounded-xl outline-none font-bold text-[#00205B] cursor-pointer"
                >
                    <option value="Todos">Todas Categorias</option>
                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
            </div>
        </div>

        {/* Linha 2: Filtros Técnicos e Preço */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            
            {/* Status Estoque */}
            <select 
                value={filters.stockStatus} 
                onChange={e => setFilters({...filters, stockStatus: e.target.value})} 
                className={`p-3 rounded-xl outline-none font-bold cursor-pointer border border-transparent ${
                    filters.stockStatus === 'out_of_stock' ? 'bg-red-50 text-red-600' : 
                    filters.stockStatus === 'in_stock' ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-[#00205B]'
                }`}
            >
                <option value="all">Status: Todos</option>
                <option value="in_stock">Disponíveis</option>
                <option value="out_of_stock">Esgotados</option>
            </select>

            {/* Amperagem */}
            <select value={filters.amperage} onChange={e => setFilters({...filters, amperage: e.target.value})} className="p-3 bg-gray-50 border border-transparent focus:border-[#00205B] rounded-xl outline-none font-bold text-[#00205B] cursor-pointer">
                <option value="">Amperagem</option>
                {availableAmperages.map(a => <option key={a} value={a}>{a}</option>)}
            </select>

            {/* Tecnologia */}
            <select value={filters.technology} onChange={e => setFilters({...filters, technology: e.target.value})} className="p-3 bg-gray-50 border border-transparent focus:border-[#00205B] rounded-xl outline-none font-bold text-[#00205B] cursor-pointer">
                <option value="">Tecnologia</option>
                {availableTechnologies.map(t => <option key={t} value={t}>{t}</option>)}
            </select>

            {/* Preço Min */}
            <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">R$</span>
                <input type="number" placeholder="Min" value={filters.minPrice} onChange={e => setFilters({...filters, minPrice: e.target.value})} className="w-full pl-8 p-3 bg-gray-50 rounded-xl outline-none font-bold text-[#00205B] text-sm"/>
            </div>

            {/* Preço Max */}
            <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">R$</span>
                <input type="number" placeholder="Max" value={filters.maxPrice} onChange={e => setFilters({...filters, maxPrice: e.target.value})} className="w-full pl-8 p-3 bg-gray-50 rounded-xl outline-none font-bold text-[#00205B] text-sm"/>
            </div>
        </div>

        {/* Linha 3: Botões de Ação */}
        <div className="flex justify-between items-center pt-2 border-t border-gray-100">
            <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                {filteredProducts.length} Produtos encontrados
            </div>
            
            <div className="flex gap-3">
                {hasActiveFilters && (
                    <button 
                        onClick={handleClearFilters} 
                        className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors font-bold text-xs uppercase"
                    >
                        <Eraser size={14}/> Limpar Filtros
                    </button>
                )}
                
                {hasActiveFilters && filteredProducts.length > 0 && (
                    <button 
                        onClick={handleBulkDelete} 
                        className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-colors font-bold text-xs uppercase border border-red-100"
                    >
                        <Trash2 size={14}/> Excluir Filtrados
                    </button>
                )}
            </div>
        </div>
      </div>

      {/* TABELA */}
      <div className="bg-white rounded-[20px] shadow-xl overflow-hidden border border-gray-100">
        <div className="overflow-x-auto">
            <table className="w-full text-left">
            <thead className="bg-[#00205B] text-white uppercase text-[10px] font-black tracking-widest">
                <tr>
                    <th className="p-4 pl-6">Produto</th>
                    <th className="p-4">Categoria</th>
                    <th className="p-4">Preço</th>
                    <th className="p-4">Status de Estoque</th>
                    <th className="p-4 text-center">Ações</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {filteredProducts.map((product) => {
                    const catStyle = getCategoryStyle(product.category);
                    const stock = product.stock || 0;
                    const isOutOfStock = stock === 0;
                    const isLowStock = stock > 0 && stock < 5;

                    return (
                        <tr key={product.id} className={`hover:bg-blue-50/30 transition ${isOutOfStock ? 'bg-red-50/30' : ''}`}>
                            <td className="p-4 pl-6">
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-lg border flex items-center justify-center overflow-hidden shrink-0 bg-white ${isOutOfStock ? 'border-red-200 opacity-50 grayscale' : 'border-gray-200'}`}>
                                        {product.image ? <img src={product.image} className="w-full h-full object-contain p-1"/> : <Package className="text-gray-300"/>}
                                    </div>
                                    <div>
                                        <span className={`font-black uppercase text-xs block ${isOutOfStock ? 'text-red-400 line-through' : 'text-[#00205B]'}`}>{product.name}</span>
                                        <div className="flex gap-2 mt-1">
                                            {product.amperage && <span className="text-[9px] bg-gray-100 px-1.5 rounded text-gray-600 font-bold">{product.amperage}</span>}
                                            <span className="text-[9px] text-gray-400 font-bold">ID: {product.id}</span>
                                        </div>
                                    </div>
                                </div>
                            </td>
                            <td className="p-4">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${catStyle.style}`}>
                                    <catStyle.icon size={12} /> {catStyle.label}
                                </span>
                            </td>
                            <td className="p-4 font-black text-[#00205B] text-sm">{formatMoney(product.price)}</td>
                            
                            <td className="p-4">
                                {isOutOfStock ? (
                                    <div className="flex items-center gap-2 text-red-600 bg-red-100 px-3 py-1.5 rounded-lg w-fit border border-red-200">
                                        <PackageX size={16} />
                                        <span className="text-[10px] font-black uppercase">Esgotado</span>
                                    </div>
                                ) : (
                                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg w-fit border ${isLowStock ? 'bg-orange-100 text-orange-600 border-orange-200' : 'bg-green-100 text-green-700 border-green-200'}`}>
                                        {isLowStock ? <AlertTriangle size={16}/> : <CheckCircle size={16}/>}
                                        <span className="text-[10px] font-black uppercase">{stock} un.</span>
                                    </div>
                                )}
                            </td>

                            <td className="p-4 text-center">
                                <div className="flex justify-center gap-2">
                                    <button onClick={() => { setEditingProduct(product); setIsFormOpen(true); }} className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-[#00205B] hover:text-[#FFCD00] transition-colors" title="Editar">
                                        <Pencil size={16} strokeWidth={2.5}/>
                                    </button>
                                    <button onClick={() => setModalConfig({ isOpen: true, type: 'SINGLE_DELETE', data: product })} className="p-2 rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-colors" title="Excluir">
                                        <Trash2 size={16} strokeWidth={2.5}/>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
            </table>
        </div>
      </div>

      {isFormOpen && <ProductForm product={editingProduct} onCancel={() => setIsFormOpen(false)} onSuccess={() => { setIsFormOpen(false); loadProducts(); }} />}
      
      <ConfirmationModal 
        isOpen={modalConfig.isOpen} 
        onClose={() => setModalConfig({ isOpen: false, type: '', data: null })} 
        onConfirm={confirmAction}
        title={modalConfig.type === 'BULK_DELETE' ? 'Exclusão em Massa' : 'Excluir Produto'}
        message={modalConfig.type === 'BULK_DELETE' 
            ? `Tem certeza que deseja excluir os ${modalConfig.data?.length} produtos listados abaixo?` 
            : `Deseja remover "${modalConfig.data?.name}" permanentemente?`}
        confirmText="Sim, Excluir" 
        isDanger={true}
      />
    </div>
  );
}