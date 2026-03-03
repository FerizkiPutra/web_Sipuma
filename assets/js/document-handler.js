// universal-document-handler.js (IMPROVED VERSION)
// Dynamic document rendering with folder grouping by category and year
// Features: Expand/collapse folders, dynamic grouping, proper icons

import { 
    getFirestore, 
    collection, 
    getDocs, 
    query, 
    orderBy, 
    where,
    doc,
    getDoc,
    updateDoc,
    increment,
    addDoc,
    serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';

let db, auth;

class DocumentHandler {
    constructor(config) {
        this.pageName       = config.pageName;
        this.tabs           = config.tabs || [];
        this.collectionName = config.collectionName || this.pageName;
        this.data           = {};
        this.elements       = {};

        auth = getAuth();
        db   = getFirestore();

        this.init();
    }

    // ============================================================
    // INIT
    // ============================================================
    async init() {
        this.initializeElements();
        await this.loadAllDocuments();
        this.setupEventListeners();
        this.updateStats();
    }

    initializeElements() {
        this.tabs.forEach(tab => {
            this.elements[`${tab}Grid`]                    = document.getElementById(`${tab}Documents`);
            this.elements[`search${this.capitalize(tab)}`] = document.getElementById(`search${this.capitalize(tab)}`);
            this.elements[`filter${this.capitalize(tab)}`] = document.getElementById(`filter${this.capitalize(tab)}`);
            this.elements[`sort${this.capitalize(tab)}`]   = document.getElementById(`sort${this.capitalize(tab)}`);
        });

        this.elements.statsElements = {
            total: document.getElementById('totalMateri') || document.getElementById('totalRegulasi'),
            ...this.tabs.reduce((acc, tab) => {
                acc[tab] = document.getElementById(`total${this.capitalize(tab)}`);
                return acc;
            }, {}),
            lastUpdate: document.getElementById('lastUpdate')
        };
    }

    setupEventListeners() {
        this.tabs.forEach(tab => {
            const search = this.elements[`search${this.capitalize(tab)}`];
            const filter = this.elements[`filter${this.capitalize(tab)}`];
            const sort   = this.elements[`sort${this.capitalize(tab)}`];

            search?.addEventListener('input',  () => this.filterAndDisplay(tab));
            filter?.addEventListener('change', () => this.filterAndDisplay(tab));
            sort?.addEventListener('change',   () => this.filterAndDisplay(tab));
        });
    }

    // ============================================================
    // DATA LOADING (Firebase)
    // ============================================================
    async loadAllDocuments() {
        try {
            if (db && auth.currentUser) {
                console.log(`📥 Loading ${this.pageName} documents from Firebase...`);
                const results = await Promise.all(
                    this.tabs.map(tab => this.fetchFromFirebase(tab))
                );
                results.forEach((docs, i) => {
                    this.data[this.tabs[i]] = docs;
                });
                console.log(results.some(d => d.length > 0)
                    ? '✅ Loaded documents from Firebase'
                    : '⚠️  No documents in Firebase');
            }
            this.tabs.forEach(tab => this.displayDocuments(tab, this.data[tab] || []));
        } catch (error) {
            console.error('Error loading documents:', error);
            this.tabs.forEach(tab => this.displayDocuments(tab, this.data[tab] || []));
        }
    }

    async fetchFromFirebase(tab) {
        try {
            const q        = query(
                collection(db, this.collectionName),
                where('type', '==', tab),
                orderBy('uploadedAt', 'desc')
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) {
            console.error(`Error fetching ${tab} from Firebase:`, e);
            return [];
        }
    }

    // ============================================================
    // RENDERING - Dynamic folder structure by category and year
    // ============================================================

    /**
     * Main render entry.
     * Builds: Folder (category) → Subfolder (year, desc) → list-item ×n
     */
    displayDocuments(tab, documentList) {
        const container = this.elements[`${tab}Grid`];
        if (!container) return;

        if (!documentList || documentList.length === 0) {
            container.innerHTML = this.createEmptyState(tab);
            return;
        }

        // 1) Group by category
        const byCategory = this.groupByCategory(documentList);

        let html = '';

        Object.keys(byCategory).sort().forEach(category => {
            const categoryItems = byCategory[category];
            const categoryIcon  = this.getCategoryIcon(category, tab);
            const categoryId    = this.slugify(`${category}-${tab}`);

            // 2) Inside each category, group by year (desc)
            const byYear = this.groupByYear(categoryItems);
            const years  = Object.keys(byYear).sort((a, b) => {
                // Sort: newest year first, but "Tanpa Tahun" goes last
                if (a === 'Tanpa Tahun') return 1;
                if (b === 'Tanpa Tahun') return -1;
                return b - a;
            });

            const totalInCategory = categoryItems.length;

            html += `
            <!-- ========== FOLDER: ${category} ========== -->
            <div class="folder-group" id="${categoryId}" data-category="${this.slugify(category)}">
                <div class="folder-header" onclick="window.documentHandler.toggleFolder('${categoryId}')">
                    <div class="folder-icon-wrap">
                        <span class="material-icons">${categoryIcon}</span>
                    </div>
                    <div class="folder-header-text">
                        <div class="folder-title">${this.escapeHtml(category)}</div>
                        <div class="folder-subtitle">${years.length} tahun · ${totalInCategory} dokumen</div>
                    </div>
                    <div class="folder-count">${totalInCategory}</div>
                    <span class="material-icons folder-chevron">expand_more</span>
                </div>

                <div class="folder-body">
            `;

            // 3) Render each year as a subfolder
            years.forEach(year => {
                const yearItems = byYear[year];
                const subId     = `${categoryId}-${year}`;
                const yearIcon  = this.getYearIcon(year);

                html += `
                    <!-- SUBFOLDER: ${year} -->
                    <div class="subfolder-group" id="${subId}" data-year="${year}">
                        <div class="subfolder-header" onclick="window.documentHandler.toggleSubfolder('${subId}')">
                            <span class="material-icons subfolder-chevron">chevron_right</span>
                            <span class="material-icons subfolder-icon">${yearIcon}</span>
                            <span class="subfolder-title">${year}</span>
                            <span class="subfolder-count">${yearItems.length}</span>
                        </div>
                        <div class="subfolder-body">
                `;

                // Sort items within year by date (newest first)
                const sortedItems = yearItems.sort((a, b) => {
                    const dateA = new Date(a.date || a.uploadedAt);
                    const dateB = new Date(b.date || b.uploadedAt);
                    return dateB - dateA;
                });

                sortedItems.forEach(item => {
                    html += this.createListItem(item, tab);
                });

                html += `
                        </div><!-- /subfolder-body -->
                    </div><!-- /subfolder-group -->
                `;
            });

            html += `
                </div><!-- /folder-body -->
            </div><!-- /folder-group -->
            `;
        });

        container.innerHTML = html;
    }

    /** Single document row */
    createListItem(item, tab) {
        const icon = this.getIconForType(item.fileType || tab);
        const meta = this.buildMetaString(item);

        return `
            <div class="list-item" data-doc-id="${item.id}">
                <div class="list-item-icon">
                    <span class="material-icons">${icon}</span>
                </div>
                <div class="list-item-text">
                    <div class="list-item-title">${this.escapeHtml(item.title)}</div>
                    <div class="list-item-meta">${meta}</div>
                </div>
                <div class="list-item-actions">
                    <a href="${item.fileUrl}"
                       target="_blank"
                       class="list-action-btn"
                       title="Lihat Dokumen"
                       onclick="window.documentHandler.trackDocumentView('${item.id}','${this.escapeAttr(item.title)}','${tab}'); return true;">
                        <span class="material-icons">visibility</span>
                    </a>
                    <button class="list-action-btn"
                            title="Download"
                            onclick="window.documentHandler.downloadDocument('${item.id}','${item.fileUrl}','${this.escapeAttr(item.title)}','${tab}')">
                        <span class="material-icons">download</span>
                    </button>
                </div>
            </div>
        `;
    }

    // ============================================================
    // GROUPING HELPERS
    // ============================================================

    /** Group flat array → { category: [...] } */
    groupByCategory(list) {
        return list.reduce((groups, item) => {
            const key = item.category || 'Lainnya';
            (groups[key] = groups[key] || []).push(item);
            return groups;
        }, {});
    }

    /**
     * Group array → { year: [...] }
     * Extracts year from item.date (ISO string or any Date-parseable value).
     * Falls back to "Tanpa Tahun" if date is missing/unparseable.
     */
    groupByYear(list) {
        return list.reduce((groups, item) => {
            let year = 'Tanpa Tahun';
            
            // Try to get year from date field
            if (item.date) {
                const parsed = new Date(item.date);
                if (!isNaN(parsed)) {
                    year = String(parsed.getFullYear());
                }
            }
            // Fallback to uploadedAt if date not available
            else if (item.uploadedAt) {
                try {
                    const uploadDate = item.uploadedAt.toDate ? item.uploadedAt.toDate() : new Date(item.uploadedAt);
                    if (!isNaN(uploadDate)) {
                        year = String(uploadDate.getFullYear());
                    }
                } catch (e) {
                    console.warn('Could not parse uploadedAt:', e);
                }
            }
            
            (groups[year] = groups[year] || []).push(item);
            return groups;
        }, {});
    }

    // ============================================================
    // FOLDER TOGGLE FUNCTIONALITY
    // ============================================================

    /** Toggle top-level category folder */
    toggleFolder(id) {
        const folder = document.getElementById(id);
        if (!folder) return;
        
        const isOpen = folder.classList.contains('open');
        
        if (isOpen) {
            // Close folder
            folder.classList.remove('open');
        } else {
            // Open folder
            folder.classList.add('open');
        }
    }

    /** Toggle year subfolder */
    toggleSubfolder(id) {
        const subfolder = document.getElementById(id);
        if (!subfolder) return;
        
        subfolder.classList.toggle('open');
    }

    // ============================================================
    // META STRING
    // ============================================================
    buildMetaString(item) {
        const parts = [];
        
        if (item.documentNumber) parts.push(item.documentNumber);
        if (item.date) parts.push(this.formatDate(item.date));
        if (item.author) parts.push(item.author);
        if (item.fileType) parts.push(item.fileType.toUpperCase());
        if (item.fileSize) parts.push(this.formatFileSize(item.fileSize));
        
        return parts.join(' · ');
    }

    formatFileSize(bytes) {
        if (!bytes) return '';
        const sizes = ['B', 'KB', 'MB', 'GB'];
        if (bytes === 0) return '0 B';
        const i = Math.floor(Math.log(bytes) / Math.log(1024));
        return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
    }

    // ============================================================
    // EMPTY STATE
    // ============================================================
    createEmptyState(tab) {
        const cfg = this.getEmptyStateConfig(tab);
        return `
            <div class="empty-state">
                <div class="empty-icon">
                    <span class="material-icons">${cfg.icon}</span>
                </div>
                <h3>${cfg.title}</h3>
                <p>${cfg.message}</p>
            </div>
        `;
    }

    getEmptyStateConfig(tab) {
        const configs = {
            internal:    { icon: 'business',    title: 'Belum Ada Dokumen Internal',  message: 'Dokumen akan muncul setelah admin mengupload.' },
            eksternal:   { icon: 'public',      title: 'Belum Ada Dokumen Eksternal', message: 'Dokumen akan muncul setelah admin mengupload.' },
            summary:     { icon: 'summarize',   title: 'Belum Ada Summary',           message: 'Summary akan muncul setelah admin mengupload.' },
            pelatihan:   { icon: 'school',      title: 'Belum Ada Materi Pelatihan',  message: 'Materi akan muncul setelah admin mengupload.' },
            sosialisasi: { icon: 'campaign',    title: 'Belum Ada Materi Sosialisasi',message: 'Materi akan muncul setelah admin mengupload.' },
            video:       { icon: 'play_circle', title: 'Belum Ada Video Tutorial',    message: 'Video akan muncul setelah admin mengupload.' }
        };
        return configs[tab] || { icon: 'folder_open', title: 'Belum Ada Dokumen', message: 'Dokumen akan muncul setelah admin mengupload.' };
    }

    // ============================================================
    // FILTER / SORT
    // ============================================================
    filterAndDisplay(tab) {
        const searchInput  = this.elements[`search${this.capitalize(tab)}`];
        const filterSelect = this.elements[`filter${this.capitalize(tab)}`];
        const sortSelect   = this.elements[`sort${this.capitalize(tab)}`];

        const searchTerm  = searchInput?.value.toLowerCase()  || '';
        const filterValue = filterSelect?.value               || 'all';
        const sortValue   = sortSelect?.value                 || 'newest';

        let list = [...(this.data[tab] || [])];

        // Search across multiple fields
        if (searchTerm) {
            list = list.filter(d =>
                (d.title          || '').toLowerCase().includes(searchTerm) ||
                (d.description    || '').toLowerCase().includes(searchTerm) ||
                (d.author         || '').toLowerCase().includes(searchTerm) ||
                (d.documentNumber || '').toLowerCase().includes(searchTerm) ||
                (d.category       || '').toLowerCase().includes(searchTerm)
            );
        }

        // Category filter (matches against category field)
        if (filterValue !== 'all') {
            list = list.filter(d =>
                (d.category || '').toLowerCase().includes(filterValue.toLowerCase())
            );
        }

        // Sort
        list = this.sortDocuments(list, sortValue);

        this.displayDocuments(tab, list);
    }

    sortDocuments(list, sortBy) {
        const sorted = [...list];
        switch (sortBy) {
            case 'newest': 
                return sorted.sort((a, b) => {
                    const dateA = new Date(a.date || a.uploadedAt);
                    const dateB = new Date(b.date || b.uploadedAt);
                    return dateB - dateA;
                });
            case 'oldest': 
                return sorted.sort((a, b) => {
                    const dateA = new Date(a.date || a.uploadedAt);
                    const dateB = new Date(b.date || b.uploadedAt);
                    return dateA - dateB;
                });
            case 'name':   
                return sorted.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
            default:       
                return sorted;
        }
    }

    // ============================================================
    // STATS
    // ============================================================
    updateStats() {
        let totalAll = 0;
        this.tabs.forEach(tab => {
            const count = this.data[tab]?.length || 0;
            totalAll += count;
            const el = this.elements.statsElements[tab];
            if (el) el.textContent = count;
        });

        if (this.elements.statsElements.total)
            this.elements.statsElements.total.textContent = totalAll;

        if (this.elements.statsElements.lastUpdate) {
            const allDates = this.tabs.flatMap(tab =>
                (this.data[tab] || []).map(d => d.date || d.uploadedAt)
            ).filter(Boolean);

            if (allDates.length > 0) {
                const mostRecent = allDates.sort((a, b) => {
                    const dateA = a.toDate ? a.toDate() : new Date(a);
                    const dateB = b.toDate ? b.toDate() : new Date(b);
                    return dateB - dateA;
                })[0];
                
                const recentDate = mostRecent.toDate ? mostRecent.toDate() : new Date(mostRecent);
                const days = Math.floor((new Date() - recentDate) / 86400000);
                
                this.elements.statsElements.lastUpdate.textContent =
                    days === 0 ? 'Hari ini' : `${days} hari lalu`;
            }
        }
    }

    // ============================================================
    // TRACKING
    // ============================================================
    async trackDocumentView(docId, docTitle, tab) {
        if (!auth.currentUser) return;
        try {
            const userDoc  = await getDoc(doc(db, 'users', auth.currentUser.uid));
            const userData = userDoc.data();
            await addDoc(collection(db, 'activity_logs'), {
                userId:       auth.currentUser.uid,
                userName:      userData?.name || auth.currentUser.email,
                userEmail:     auth.currentUser.email,
                action:        'document_access',
                page:          this.capitalize(this.pageName),
                description:   `Melihat dokumen: ${docTitle}`,
                documentTitle: docTitle,
                category:      tab,
                timestamp:     serverTimestamp(),
                userAgent:     navigator.userAgent
            });
            console.log('✅ Document view tracked');
        } catch (e) {
            console.error('❌ Error tracking view:', e);
        }
    }

    async downloadDocument(docId, fileUrl, docTitle, tab) {
        if (!auth.currentUser) return;
        try {
            const userDoc  = await getDoc(doc(db, 'users', auth.currentUser.uid));
            const userData = userDoc.data();
            await addDoc(collection(db, 'activity_logs'), {
                userId:       auth.currentUser.uid,
                userName:      userData?.name || auth.currentUser.email,
                userEmail:     auth.currentUser.email,
                action:        'document_download',
                page:          this.capitalize(this.pageName),
                description:   `Download dokumen: ${docTitle}`,
                documentTitle: docTitle,
                category:      tab,
                timestamp:     serverTimestamp(),
                userAgent:     navigator.userAgent
            });
            await updateDoc(doc(db, this.collectionName, docId), { downloads: increment(1) });

            const link       = document.createElement('a');
            link.href        = fileUrl;
            link.download    = docTitle;
            link.target      = '_blank';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            console.log('✅ Download tracked');
            setTimeout(() => this.loadAllDocuments(), 500);
        } catch (e) {
            console.error('❌ Error downloading:', e);
            alert('Gagal mendownload dokumen');
        }
    }

    // ============================================================
    // ICON MAPS
    // ============================================================

    /** Icon for the top-level category folder */
    getCategoryIcon(category, tab) {
        const lower = category.toLowerCase();
        
        // Specific category matching
        if (lower.includes('peraturan perusahaan'))              return 'business';
        if (lower.includes('pedoman'))                           return 'menu_book';
        if (lower.includes('sk') || lower.includes('se'))        return 'gavel';
        if (lower.includes('iso'))                               return 'verified';
        if (lower.includes('ojk'))                               return 'account_balance';
        if (lower.includes('bank indonesia') || lower.includes('bi')) return 'public';
        if (lower.includes('pemerintah'))                        return 'corporate_fare';
        if (lower.includes('undang'))                            return 'law';
        if (lower.includes('summary'))                           return 'summarize';
        
        // Tab-based fallback
        const fallbacks = {
            internal: 'business', 
            eksternal: 'public', 
            summary: 'summarize',
            pelatihan: 'school', 
            sosialisasi: 'campaign', 
            video: 'play_circle'
        };
        return fallbacks[tab] || 'folder';
    }

    /** Icon for year subfolders */
    getYearIcon(year) {
        if (year === 'Tanpa Tahun') return 'help_outline';
        
        const currentYear = new Date().getFullYear();
        const yearNum = parseInt(year);
        
        if (yearNum === currentYear) return 'today';
        if (yearNum === currentYear - 1) return 'history';
        if (yearNum < 2020) return 'folder_special';
        
        return 'calendar_month';
    }

    /** Icon for individual file rows */
    getIconForType(type) {
        if (!type) return 'insert_drive_file';
        
        const typeUpper = type.toUpperCase();
        const icons = {
            'PDF': 'picture_as_pdf', 
            'PPTX': 'slideshow', 
            'PPT': 'slideshow',
            'DOCX': 'description',
            'DOC': 'description',
            'XLSX': 'table_chart',
            'XLS': 'table_chart',
            'MP4': 'play_circle', 
            'AVI': 'play_circle',
            'MKV': 'play_circle',
            'VIDEO': 'play_circle',
            'ZIP': 'folder_zip',
            'RAR': 'folder_zip'
        };
        
        return icons[typeUpper] || 'insert_drive_file';
    }

    // ============================================================
    // SMALL HELPERS
    // ============================================================
    capitalize(str) {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    formatDate(dateString) {
        if (!dateString) return '';
        const date = dateString.toDate ? dateString.toDate() : new Date(dateString);
        return date.toLocaleDateString('id-ID', {
            year: 'numeric', month: 'long', day: 'numeric'
        });
    }

    slugify(str) {
        return str.toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');
    }

    escapeAttr(str) {
        return (str || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
    }

    escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
}

// ============================================================
// AUTO-INIT (detects current page and creates the handler)
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;
    let config;

    if (path.includes('regulasi')) {
        config = { 
            pageName: 'regulasi',  
            tabs: ['internal', 'eksternal', 'summary'], 
            collectionName: 'regulasi' 
        };
    } else if (path.includes('materi')) {
        config = { 
            pageName: 'materi',    
            tabs: ['pelatihan', 'sosialisasi', 'video'], 
            collectionName: 'materi' 
        };
    } else if (path.includes('opini')) {
        config = { 
            pageName: 'opini',     
            tabs: ['opini'],                            
            collectionName: 'opini' 
        };
    }

    if (config) {
        window.documentHandler = new DocumentHandler(config);
        console.log('✅ Document Handler initialized for:', config.pageName);
    }
});

export default DocumentHandler;