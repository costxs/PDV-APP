import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';



// cartCounts: { [productId]: quantidade no carrinho }. resetKey: muda ao trocar de mesa.
export const ProductSelectorModal = ({
    isVisible, onClose, onSelectProduct, onQuickAdd, onReviewCart,
    products = [], cartCounts = {}, cartTotal = 0, resetKey
}) => {
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [filteredProducts, setFilteredProducts] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        // Extrai categorias unicas baseadas nos produtos recebidos
        const catsMap = new Map();
        products.forEach(p => {
            if (p.categoryId && p.category) {
                catsMap.set(p.categoryId, p.category.name);
            }
        });
        setCategories(Array.from(catsMap, ([id, name]) => ({ id, name })));
    }, [products]);

    useEffect(() => {
        setSearchTerm('');
        setSelectedCategory(null);
    }, [resetKey]);

    useEffect(() => {
        filterProducts();
    }, [searchTerm, selectedCategory, products]);

    const filterProducts = () => {
        let filtered = products;

        if (selectedCategory) {
            filtered = filtered.filter(p => p.categoryId === selectedCategory);
        }

        if (searchTerm) {
            filtered = filtered.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
        }

        setFilteredProducts(filtered);
    };

    if (!isVisible) return null;

    const renderCategoryItem = ({ item }) => (
        <TouchableOpacity
            style={[styles.categoryBtn, selectedCategory === item.id && styles.categoryBtnActive]}
            onPress={() => setSelectedCategory(selectedCategory === item.id ? null : item.id)}
        >
            <Text style={[styles.categoryText, selectedCategory === item.id && styles.categoryTextActive]}>{item.name}</Text>
        </TouchableOpacity>
    );

    const cartItems = Object.values(cartCounts).reduce((n, q) => n + q, 0);

    // Toque no produto: escolhe quantidade e observação. Botão +: soma 1 direto.
    const renderProductItem = ({ item }) => {
        const inCart = cartCounts[item.id] || 0;
        return (
            // Dois botões lado a lado (um dentro do outro faz o toque cair no errado no navegador).
            <View style={[styles.productCard, inCart > 0 && styles.productCardSelected]}>
                <TouchableOpacity style={styles.productInfo} onPress={() => onSelectProduct(item)} accessibilityLabel={`Escolher quantidade e observação: ${item.name}`}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.productName}>{item.name}</Text>
                        <Text style={styles.productPrice}>R$ {parseFloat(item.price).toFixed(2).replace('.', ',')}</Text>
                    </View>
                    {inCart > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{inCart}</Text></View>}
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickAdd} onPress={() => onQuickAdd ? onQuickAdd(item) : onSelectProduct(item)} accessibilityLabel={`Adicionar 1 ${item.name}`}>
                    <Ionicons name="add-circle" size={36} color="#5A18E6" />
                </TouchableOpacity>
            </View>
        );
    };

    return (
        <Modal visible={isVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
            <View style={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.title}>Cardápio</Text>
                    <TouchableOpacity onPress={onClose}><Ionicons name="close" size={28} color="#333" /></TouchableOpacity>
                </View>

                <View style={styles.searchContainer}>
                    <Ionicons name="search" size={20} color="#888" />
                    <TextInput style={styles.searchInput} placeholder="Buscar..." value={searchTerm} onChangeText={setSearchTerm} />
                </View>

                <View style={{ height: 60 }}>
                    <FlatList data={categories} renderItem={renderCategoryItem} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 15, gap: 10 }} />
                </View>

                <FlatList
                    data={filteredProducts}
                    renderItem={renderProductItem}
                    keyExtractor={item => String(item.id)}
                    contentContainerStyle={{ padding: 15, paddingBottom: 100 }}
                    keyboardShouldPersistTaps="handled"
                    ListEmptyComponent={<Text style={styles.empty}>Nenhum produto encontrado</Text>}
                />

                {cartItems > 0 && (
                    <TouchableOpacity style={styles.cartBar} onPress={onReviewCart || onClose} activeOpacity={0.85}>
                        <View style={styles.cartBarCount}><Text style={styles.cartBarCountText}>{cartItems}</Text></View>
                        <Text style={styles.cartBarText}>REVISAR E LANÇAR</Text>
                        <Text style={styles.cartBarTotal}>R$ {cartTotal.toFixed(2).replace('.', ',')}</Text>
                    </TouchableOpacity>
                )}
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8F9FA' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#FFF' },
    title: { fontSize: 20, fontWeight: 'bold' },
    searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', margin: 15, paddingHorizontal: 15, borderRadius: 10, height: 45 },
    searchInput: { flex: 1, marginLeft: 10, fontSize: 16 },
    categoryBtn: { paddingHorizontal: 20, height: 40, justifyContent: 'center', borderRadius: 20, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#DDD' },
    categoryBtnActive: { backgroundColor: '#5A18E6', borderColor: '#5A18E6' },
    categoryText: { fontWeight: '600', color: '#666' },
    categoryTextActive: { color: '#FFF' },
    productCard: { backgroundColor: '#FFF', borderRadius: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center', elevation: 2 },
    productInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', padding: 15 },
    quickAdd: { paddingVertical: 12, paddingHorizontal: 14, borderLeftWidth: 1, borderLeftColor: '#EEE' },
    productName: { fontSize: 16, fontWeight: 'bold' },
    productPrice: { color: '#5A18E6', fontWeight: 'bold', marginTop: 4 },
    productCardSelected: { borderWidth: 2, borderColor: '#5A18E6' },
    badge: { minWidth: 26, height: 26, borderRadius: 13, backgroundColor: '#5A18E6', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, marginRight: 10 },
    badgeText: { color: '#FFF', fontWeight: 'bold' },
    empty: { textAlign: 'center', color: '#888', marginTop: 40, fontSize: 16 },
    cartBar: { position: 'absolute', left: 15, right: 15, bottom: 20, backgroundColor: '#5A18E6', borderRadius: 14, paddingVertical: 16, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
    cartBarCount: { backgroundColor: '#FFF', borderRadius: 12, minWidth: 24, height: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
    cartBarCountText: { color: '#5A18E6', fontWeight: 'bold' },
    cartBarText: { flex: 1, color: '#FFF', fontWeight: 'bold', fontSize: 15, marginLeft: 12 },
    cartBarTotal: { color: '#FFF', fontWeight: 'bold', fontSize: 15 }
});
