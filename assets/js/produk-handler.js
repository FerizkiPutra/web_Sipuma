// produk/produk-handler.js - REFACTORED VERSION
import { BaseCategoryPage } from '../js/utils/base-category-page.js';
import { db } from '../js/firebase-config.js';
import { collection, getDocs } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

class ProdukPage extends BaseCategoryPage {
    constructor() {
        super('Produk');
        console.log('🚀 Produk Page Handler initialized');
    }

    // Override stats loading dengan data spesifik Produk
    async loadCollectionStats() {
        try {
            // Load specific collections for Produk
            const kreditSnapshot = await getDocs(collection(db, 'produk_kredit'));
            const danaSnapshot = await getDocs(collection(db, 'produk_dana'));
            
            const totalKredit = kreditSnapshot.size;
            const totalDana = danaSnapshot.size;
            const totalProduk = totalKredit + totalDana;
            
            // Update UI
            const totalRegulasiEl = document.getElementById('totalRegulasi');
            const totalDokumenEl = document.getElementById('totalDokumen');
            const lastUpdateEl = document.getElementById('lastUpdate');
            
            if (totalRegulasiEl) {
                totalRegulasiEl.textContent = totalProduk > 0 ? totalProduk + '+' : '0';
            }
            
            if (totalDokumenEl) {
                totalDokumenEl.textContent = totalProduk > 0 ? totalProduk + '+' : '0';
            }
            
            if (lastUpdateEl) {
                lastUpdateEl.textContent = 'Hari ini';
            }
            
            console.log('✅ Produk stats loaded:', { 
                kredit: totalKredit,
                dana: totalDana,
                totalProduk 
            });
            
        } catch (error) {
            console.error('❌ Error loading Produk stats:', error);
            
            // Fallback to dummy values
            const totalRegulasiEl = document.getElementById('totalRegulasi');
            const totalDokumenEl = document.getElementById('totalDokumen');
            const lastUpdateEl = document.getElementById('lastUpdate');
            
            if (totalRegulasiEl) totalRegulasiEl.textContent = '150+';
            if (totalDokumenEl) totalDokumenEl.textContent = '350+';
            if (lastUpdateEl) lastUpdateEl.textContent = 'Hari ini';
        }
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Initializing Produk Page...');
    new ProdukPage();
});