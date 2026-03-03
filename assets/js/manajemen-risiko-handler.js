// manajemenrisk/manajemen-handler.js - REFACTORED VERSION
import { BaseCategoryPage } from '../js/utils/base-category-page.js';
import { db } from '../js/firebase-config.js';
import { collection, getDocs } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

class ManajemenPage extends BaseCategoryPage {
    constructor() {
        super('Manajemen Risiko');
        console.log('🚀 Manajemen Risiko Page Handler initialized');
    }

    // Override stats loading dengan data spesifik Manajemen Risiko
    async loadCollectionStats() {
        try {
            // Load specific collections for Manajemen Risiko
            // Sesuaikan dengan collection yang relevan di database Anda
            const risikoSnapshot = await getDocs(collection(db, 'risiko'));
            const parameterSnapshot = await getDocs(collection(db, 'parameter_risiko'));
            
            const totalRisiko = risikoSnapshot.size;
            const totalParameter = parameterSnapshot.size;
            const totalDokumen = totalRisiko + totalParameter;
            
            // Update UI
            const totalRegulasiEl = document.getElementById('totalRegulasi');
            const totalDokumenEl = document.getElementById('totalDokumen');
            const lastUpdateEl = document.getElementById('lastUpdate');
            
            if (totalRegulasiEl) {
                totalRegulasiEl.textContent = totalRisiko > 0 ? totalRisiko + '+' : '0';
            }
            
            if (totalDokumenEl) {
                totalDokumenEl.textContent = totalDokumen > 0 ? totalDokumen + '+' : '0';
            }
            
            if (lastUpdateEl) {
                lastUpdateEl.textContent = 'Hari ini';
            }
            
            console.log('✅ Manajemen Risiko stats loaded:', { 
                risiko: totalRisiko, 
                totalDokumen 
            });
            
        } catch (error) {
            console.error('❌ Error loading Manajemen stats:', error);
            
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
    console.log('🚀 Initializing Manajemen Risiko Page...');
    new ManajemenPage();
});