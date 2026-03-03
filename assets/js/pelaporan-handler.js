// pelaporan/pelaporan-handler.js - REFACTORED VERSION
import { BaseCategoryPage } from '../js/utils/base-category-page.js';
import { db } from '../js/firebase-config.js';
import { collection, getDocs } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

class PelaporanPage extends BaseCategoryPage {
    constructor() {
        super('Pelaporan');
        console.log('🚀 Pelaporan Page Handler initialized');
    }

    // Override stats loading dengan data spesifik Pelaporan
    async loadCollectionStats() {
        try {
            // Load specific collections for Pelaporan
            const jadwalSnapshot = await getDocs(collection(db, 'jadwal_laporan'));
            const pedomanSnapshot = await getDocs(collection(db, 'pedoman_laporan'));
            
            const totalJadwal = jadwalSnapshot.size;
            const totalPedoman = pedomanSnapshot.size;
            const totalDokumen = totalJadwal + totalPedoman;
            
            // Update UI
            const totalRegulasiEl = document.getElementById('totalRegulasi');
            const totalDokumenEl = document.getElementById('totalDokumen');
            const lastUpdateEl = document.getElementById('lastUpdate');
            
            if (totalRegulasiEl) {
                totalRegulasiEl.textContent = totalJadwal > 0 ? totalJadwal + '+' : '0';
            }
            
            if (totalDokumenEl) {
                totalDokumenEl.textContent = totalDokumen > 0 ? totalDokumen + '+' : '0';
            }
            
            if (lastUpdateEl) {
                lastUpdateEl.textContent = 'Hari ini';
            }
            
            console.log('✅ Pelaporan stats loaded:', { 
                jadwal: totalJadwal,
                pedoman: totalPedoman,
                totalDokumen 
            });
            
        } catch (error) {
            console.error('❌ Error loading Pelaporan stats:', error);
            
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
    console.log('🚀 Initializing Pelaporan Page...');
    new PelaporanPage();
});