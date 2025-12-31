import React, { useState, useEffect, useRef } from 'react';
import { ProductService } from '../services/product.service';
import { ProductSearchResult } from '../types';
import './ProductSearch.css';

interface ProductSearchProps {
    onSelectProduct: (product: ProductSearchResult) => void;
    autoFocus?: boolean;
}

export const ProductSearch: React.FC<ProductSearchProps> = ({ onSelectProduct, autoFocus = true }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<ProductSearchResult[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    // Auto-focus on mount and when F2 is pressed
    useEffect(() => {
        const handleKeyPress = (e: KeyboardEvent) => {
            if (e.key === 'F2') {
                e.preventDefault();
                inputRef.current?.focus();
            }
        };

        window.addEventListener('keydown', handleKeyPress);
        if (autoFocus) {
            inputRef.current?.focus();
        }

        return () => window.removeEventListener('keydown', handleKeyPress);
    }, [autoFocus]);

    // Search products
    useEffect(() => {
        const searchProducts = async () => {
            setIsLoading(true);
            try {
                const products = await ProductService.searchProducts(query);
                setResults(products);
                setSelectedIndex(0);
            } catch (error) {
                console.error('Search error:', error);
                setResults([]);
            } finally {
                setIsLoading(false);
            }
        };

        const debounce = setTimeout(searchProducts, 300);
        return () => clearTimeout(debounce);
    }, [query]);

    // Keyboard navigation
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (results.length === 0) return;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev));
                break;
            case 'ArrowUp':
                e.preventDefault();
                setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
                break;
            case 'Enter':
                e.preventDefault();
                if (results[selectedIndex]) {
                    handleSelect(results[selectedIndex]);
                }
                break;
            case 'Escape':
                setQuery('');
                setResults([]);
                break;
        }
    };

    const handleSelect = (product: ProductSearchResult) => {
        onSelectProduct(product);
        setQuery('');
        setResults([]);
        inputRef.current?.focus();
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(price);
    };

    return (
        <div className="product-search">
            <div className="search-input-wrapper">
                <input
                    ref={inputRef}
                    type="text"
                    className="form-input search-input"
                    placeholder="Cari produk (SKU, nama) - Tekan F2 untuk fokus"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                />
                {isLoading && <div className="search-loading">Mencari...</div>}
            </div>

            {results.length > 0 && (
                <div className="search-results">
                    {results.map((product, index) => (
                        <div
                            key={product.id}
                            className={`search-result-item ${index === selectedIndex ? 'selected' : ''} ${product.stock_offline === 0 ? 'out-of-stock' : ''
                                }`}
                            onClick={() => handleSelect(product)}
                        >
                            <div className="result-main">
                                <div className="result-name">
                                    <span className="product-name">{product.name}</span>
                                    <span className="product-sku">{product.sku}</span>
                                </div>
                                <div className="result-price">{formatPrice(product.price)}</div>
                            </div>

                            <div className="result-footer">
                                <div className="stock-info">
                                    <span className={`stock-badge ${product.is_low_stock ? 'low-stock' : ''}`}>
                                        Toko: {product.stock_offline} {product.unit}
                                    </span>
                                    <span className="stock-badge">
                                        Online: {product.stock_online} {product.unit}
                                    </span>
                                </div>

                                {product.stock_offline === 0 && (
                                    <span className="badge badge-error">Stok Habis</span>
                                )}
                                {product.is_low_stock && product.stock_offline > 0 && (
                                    <span className="badge badge-warning">Stok Menipis</span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {query && results.length === 0 && !isLoading && (
                <div className="search-no-results">
                    <p>Tidak ada produk ditemukan untuk "{query}"</p>
                </div>
            )}
        </div>
    );
};
