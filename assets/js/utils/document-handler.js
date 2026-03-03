// Document Handler Utility
import { getStorage, ref, getDownloadURL, listAll, getMetadata } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js';
import { trackDocumentView, trackDocumentDownload } from './tracking.js';

let storage = null;
let currentUser = null;
let currentUserData = null;

// Initialize document handler
export function initDocumentHandler(firebaseStorage, user, userData) {
    storage = firebaseStorage;
    currentUser = user;
    currentUserData = userData;
    console.log('✅ Document handler initialized');
}

// List documents from a specific folder
export async function listDocuments(folderPath) {
    if (!storage) {
        console.error('Storage not initialized');
        return [];
    }

    try {
        const folderRef = ref(storage, folderPath);
        const result = await listAll(folderRef);
        
        const documents = await Promise.all(
            result.items.map(async (itemRef) => {
                const metadata = await getMetadata(itemRef);
                const downloadURL = await getDownloadURL(itemRef);
                
                return {
                    id: itemRef.fullPath,
                    name: itemRef.name,
                    fullPath: itemRef.fullPath,
                    downloadURL: downloadURL,
                    size: metadata.size,
                    contentType: metadata.contentType,
                    timeCreated: metadata.timeCreated,
                    updated: metadata.updated,
                    metadata: metadata.customMetadata || {}
                };
            })
        );

        console.log(`✅ Found ${documents.length} documents in ${folderPath}`);
        return documents;
    } catch (error) {
        console.error('Error listing documents:', error);
        return [];
    }
}

// Get document by path
export async function getDocument(documentPath) {
    if (!storage) {
        console.error('Storage not initialized');
        return null;
    }

    try {
        const docRef = ref(storage, documentPath);
        const metadata = await getMetadata(docRef);
        const downloadURL = await getDownloadURL(docRef);
        
        const document = {
            id: documentPath,
            name: docRef.name,
            fullPath: documentPath,
            downloadURL: downloadURL,
            size: metadata.size,
            contentType: metadata.contentType,
            timeCreated: metadata.timeCreated,
            updated: metadata.updated,
            metadata: metadata.customMetadata || {}
        };

        console.log('✅ Document retrieved:', document.name);
        return document;
    } catch (error) {
        console.error('Error getting document:', error);
        return null;
    }
}

// View document (opens in new tab with tracking)
export async function viewDocument(document, category, page) {
    if (!currentUser || !currentUserData) {
        console.error('User not initialized');
        alert('Sesi Anda telah berakhir. Silakan login kembali.');
        return;
    }

    try {
        // Track view
        await trackDocumentView(
            currentUser.uid,
            currentUserData.name,
            currentUser.email,
            {
                documentId: document.id,
                documentName: document.name,
                documentPath: document.fullPath,
                documentUrl: document.downloadURL,
                category: category,
                page: page
            }
        );

        // Open in new tab
        window.open(document.downloadURL, '_blank');
        
        console.log('✅ Document viewed:', document.name);
        return true;
    } catch (error) {
        console.error('Error viewing document:', error);
        alert('Gagal membuka dokumen. Silakan coba lagi.');
        return false;
    }
}

// Download document (with tracking)
export async function downloadDocument(document, category, page) {
    if (!currentUser || !currentUserData) {
        console.error('User not initialized');
        alert('Sesi Anda telah berakhir. Silakan login kembali.');
        return;
    }

    try {
        // Track download
        await trackDocumentDownload(
            currentUser.uid,
            currentUserData.name,
            currentUser.email,
            {
                documentId: document.id,
                documentName: document.name,
                documentPath: document.fullPath,
                documentUrl: document.downloadURL,
                category: category,
                page: page,
                fileSize: document.size
            }
        );

        // Create temporary link and trigger download
        const link = document.createElement('a');
        link.href = document.downloadURL;
        link.download = document.name;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        console.log('✅ Document downloaded:', document.name);
        return true;
    } catch (error) {
        console.error('Error downloading document:', error);
        alert('Gagal mengunduh dokumen. Silakan coba lagi.');
        return false;
    }
}

// Format file size
export function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

// Format date
export function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Hari ini';
    if (days === 1) return 'Kemarin';
    if (days < 7) return `${days} hari yang lalu`;
    if (days < 30) return `${Math.floor(days / 7)} minggu yang lalu`;
    if (days < 365) return `${Math.floor(days / 30)} bulan yang lalu`;
    
    return date.toLocaleDateString('id-ID', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
    });
}

// Get file icon based on content type
export function getFileIcon(contentType) {
    if (contentType.includes('pdf')) return 'picture_as_pdf';
    if (contentType.includes('word') || contentType.includes('document')) return 'description';
    if (contentType.includes('excel') || contentType.includes('spreadsheet')) return 'table_chart';
    if (contentType.includes('powerpoint') || contentType.includes('presentation')) return 'slideshow';
    if (contentType.includes('image')) return 'image';
    if (contentType.includes('video')) return 'video_file';
    return 'insert_drive_file';
}

// Render document list
export function renderDocumentList(documents, containerId, category, page) {
    const container = document.getElementById(containerId);
    if (!container) {
        console.error('Container not found:', containerId);
        return;
    }

    if (documents.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">folder_open</span>
                <h3>Belum Ada Dokumen</h3>
                <p>Dokumen akan muncul di sini setelah diupload</p>
            </div>
        `;
        return;
    }

    container.innerHTML = documents.map(doc => `
        <div class="document-item" data-doc-id="${doc.id}">
            <div class="doc-icon">
                <span class="material-icons">${getFileIcon(doc.contentType)}</span>
            </div>
            <div class="doc-info">
                <h4 class="doc-name">${doc.name}</h4>
                <div class="doc-meta">
                    <span>${formatFileSize(doc.size)}</span>
                    <span>•</span>
                    <span>${formatDate(doc.timeCreated)}</span>
                </div>
            </div>
            <div class="doc-actions">
                <button class="btn-icon" onclick="viewDoc('${doc.id}')" title="Lihat">
                    <span class="material-icons">visibility</span>
                </button>
                <button class="btn-icon" onclick="downloadDoc('${doc.id}')" title="Unduh">
                    <span class="material-icons">download</span>
                </button>
            </div>
        </div>
    `).join('');

    // Store documents in global variable for access
    window._documentsList = documents;
    window._documentCategory = category;
    window._documentPage = page;

    console.log('✅ Document list rendered:', documents.length, 'documents');
}

// Global functions for onclick handlers
window.viewDoc = async function(docId) {
    const doc = window._documentsList.find(d => d.id === docId);
    if (doc) {
        await viewDocument(doc, window._documentCategory, window._documentPage);
    }
};

window.downloadDoc = async function(docId) {
    const doc = window._documentsList.find(d => d.id === docId);
    if (doc) {
        await downloadDocument(doc, window._documentCategory, window._documentPage);
    }
};