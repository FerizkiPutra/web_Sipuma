// apuppt/apu-ppt-handler.js - REFACTORED VERSION
import { BaseCategoryPage } from '../js/utils/base-category-page.js';
import { db } from '../js/firebase-config.js';
import { collection, getDocs } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

class ApuPptPage extends BaseCategoryPage {
    constructor() {
        super('APU PPT & P3SPM');
        console.log('🚀 APU PPT Page Handler initialized');
    }

    // Override stats loading dengan data spesifik APU-PPT
    async loadCollectionStats() {
        try {
            // Load specific collections for APU-PPT
            // Sesuaikan dengan collection yang relevan di database Anda
            const apuSnapshot = await getDocs(collection(db, 'apu'));
            const laporanSnapshot = await getDocs(collection(db, 'laporan_apu'));
            
            const totalApu = apuSnapshot.size;
            const totalLaporan = laporanSnapshot.size;
            const totalDokumen = totalApu + totalLaporan;
            
            // Update UI
            const totalRegulasiEl = document.getElementById('totalRegulasi');
            const totalDokumenEl = document.getElementById('totalDokumen');
            const lastUpdateEl = document.getElementById('lastUpdate');
            
            if (totalRegulasiEl) {
                totalRegulasiEl.textContent = totalApu > 0 ? totalApu + '+' : '0';
            }
            
            if (totalDokumenEl) {
                totalDokumenEl.textContent = totalDokumen > 0 ? totalDokumen + '+' : '0';
            }
            
            if (lastUpdateEl) {
                lastUpdateEl.textContent = 'Hari ini';
            }
            
            console.log('✅ APU-PPT stats loaded:', { 
                apu: totalApu, 
                totalDokumen 
            });
            
        } catch (error) {
            console.error('❌ Error loading APU-PPT stats:', error);
            
            // Fallback to dummy values jika collection belum ada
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
    console.log('🚀 Initializing APU-PPT Page...');
    new ApuPptPage();
});