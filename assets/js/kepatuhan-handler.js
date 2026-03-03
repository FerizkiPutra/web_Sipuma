// kepatuhan/kepatuhan-handler.js - FIXED VERSION
import { BaseCategoryPage } from '../js/utils/base-category-page.js';
import { db } from '../js/firebase-config.js';
import { collection, getDocs } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

class KepatuhanPage extends BaseCategoryPage {
    constructor() {
        super('Kepatuhan');
        console.log('🚀 Kepatuhan Page Handler initialized');
    }

    // Override stats loading dengan data spesifik Kepatuhan
    async loadCollectionStats() {
        try {
            // Load regulasi & tata kelola counts
            const regulasiSnapshot = await getDocs(collection(db, 'regulasi'));
            const tataKelolaSnapshot = await getDocs(collection(db, 'tatakelola'));
            const materiSnapshot = await getDocs(collection(db, 'materi'));
            const opiniSnapshot = await getDocs(collection(db, 'opini'));
            
            const totalRegulasi = regulasiSnapshot.size;
            const totalDokumen = regulasiSnapshot.size + tataKelolaSnapshot.size + materiSnapshot.size + opiniSnapshot.size;
            
            // Update UI
            const totalRegulasiEl = document.getElementById('totalRegulasi');
            const totalDokumenEl = document.getElementById('totalDokumen');
            const lastUpdateEl = document.getElementById('lastUpdate');
            
            if (totalRegulasiEl) {
                totalRegulasiEl.textContent = totalRegulasi > 0 ? totalRegulasi + '+' : '0';
            }
            
            if (totalDokumenEl) {
                totalDokumenEl.textContent = totalDokumen > 0 ? totalDokumen + '+' : '0';
            }
            
            if (lastUpdateEl) {
                lastUpdateEl.textContent = 'Hari ini';
            }
            
            console.log('✅ Kepatuhan stats loaded:', { 
                regulasi: totalRegulasi, 
                totalDokumen 
            });
            
        } catch (error) {
            console.error('❌ Error loading Kepatuhan stats:', error);
            
            // Fallback to default values
            const totalRegulasiEl = document.getElementById('totalRegulasi');
            const totalDokumenEl = document.getElementById('totalDokumen');
            const lastUpdateEl = document.getElementById('lastUpdate');
            
            if (totalRegulasiEl) totalRegulasiEl.textContent = '-';
            if (totalDokumenEl) totalDokumenEl.textContent = '-';
            if (lastUpdateEl) lastUpdateEl.textContent = '-';
        }
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Initializing Kepatuhan Page...');
    new KepatuhanPage();
});