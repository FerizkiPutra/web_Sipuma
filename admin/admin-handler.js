// admin-handler.js - Admin Page Handler for Document Upload with Activity Tracking
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import { 
    getFirestore, 
    collection, 
    addDoc, 
    getDocs, 
    doc, 
    getDoc,
    updateDoc, 
    deleteDoc,
    query,
    orderBy,
    where,
    limit,
    serverTimestamp,
    increment,
    Timestamp
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { 
    getStorage, 
    ref, 
    uploadBytesResumable, 
    getDownloadURL,
    deleteObject 
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js';

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyCDParj2BEvcd2K7eGr1_ZfeY4BpG5atcQ",
    authDomain: "visitbpr.firebaseapp.com",
    projectId: "visitbpr",
    storageBucket: "visitbpr.firebasestorage.app",
    messagingSenderId: "50375276690",
    appId: "1:50375276690:web:c3a1a86503b7880c390e4b",
    measurementId: "G-C8MBQLR751"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Global state
let currentDocuments = [];
let selectedFile = null;
let currentActivities = [];
let activityListener = null;

// Category mapping
const categoryMapping = {
    'regulasi-internal': { collection: 'regulasi', type: 'internal' },
    'regulasi-eksternal': { collection: 'regulasi', type: 'eksternal' },
    'regulasi-summary': { collection: 'regulasi', type: 'summary' },
    'materi-pelatihan': { collection: 'materi', type: 'pelatihan' },
    'materi-sosialisasi': { collection: 'materi', type: 'sosialisasi' },
    'materi-video': { collection: 'materi', type: 'video' },
    'opini': { collection: 'opini', type: 'opini' },
    'tatakelola': { collection: 'tatakelola', type: 'tatakelola' },
    'apu-ukk': { collection: 'apu', type: 'ukk' },
    'apu-dttot': { collection: 'apu', type: 'dttot' },
    'apu-pppspm': { collection: 'apu', type: 'pppspm' },
    'apu-pep': { collection: 'apu', type: 'pep' },
    'apu-laporan': { collection: 'apu', type: 'laporan' }
};

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Admin page loaded, initializing...');
    setupFileUpload();
    setupFormHandlers();
    checkAdminAuth();
});

// Check if user is admin
function checkAdminAuth() {
    console.log('🔐 Checking admin authentication...');
    
    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            console.log('❌ No user logged in, redirecting to login...');
            window.location.href = '../login.html';
            return;
        }

        console.log('✅ User authenticated:', user.email);

        try {
            const userDocRef = doc(db, 'users', user.uid);
            const userDoc = await getDoc(userDocRef);
            
            if (!userDoc.exists()) {
                console.error('❌ User document not found');
                alert('Data user tidak ditemukan!');
                window.location.href = '../app.html';
                return;
            }

            const userData = userDoc.data();
            console.log('👤 User data:', userData);

            // Check if user is admin
            if (userData.role !== 'admin' && userData.role !== 'superadmin') {
                console.log('❌ User is not admin, redirecting...');
                alert('Anda tidak memiliki akses ke halaman admin!');
                window.location.href = '../app.html';
                return;
            }

            console.log('✅ Admin access granted');

            // Update UI with user info
            const userNameEl = document.getElementById('userName');
            const userAvatarEl = document.getElementById('userAvatar');

            if (userNameEl) userNameEl.textContent = userData.name || user.email;
            if (userAvatarEl) userAvatarEl.textContent = (userData.name || user.email).charAt(0).toUpperCase();

            console.log('✅ UI updated with admin info');

            // Track admin login - CRITICAL TRACKING
            console.log('📊 Starting activity tracking...');
            try {
                // 1. Track admin login
                await trackActivity(user.uid, userData.name || user.email, user.email, {
                    action: 'admin_login',
                    page: 'Admin Upload',
                    description: `Admin ${userData.name || user.email} login ke halaman upload dokumen`,
                    category: 'authentication',
                    userRole: userData.role
                });
                console.log('✅ Admin login tracked successfully');

                // 2. Track page access
                await trackActivity(user.uid, userData.name || user.email, user.email, {
                    action: 'page_access',
                    page: 'Admin Upload',
                    description: 'Mengakses halaman admin upload dokumen',
                    category: 'navigation'
                });
                console.log('✅ Page access tracked successfully');

            } catch (trackError) {
                console.error('❌ Error tracking activities:', trackError);
                // Don't stop the page loading even if tracking fails
            }

            // Load documents and stats
            console.log('📂 Loading documents...');
            await loadAllDocuments();
            
            console.log('📊 Loading stats...');
            await loadStats();
            
            // Load and listen to activities
            console.log('📋 Setting up activity tracking...');
            setupActivityTracking();
            await loadActivities();

            console.log('✅ Admin page fully loaded');

        } catch (error) {
            console.error('❌ Error in checkAdminAuth:', error);
            alert('Error loading admin page: ' + error.message);
        }
    });
}

// ============================================================
// ACTIVITY TRACKING FUNCTIONS - ENHANCED
// ============================================================

// Track any activity
async function trackActivity(userId, userName, userEmail, activityData) {
    try {
        console.log('📝 Tracking activity:', activityData.action);
        
        const activityLog = {
            userId: userId,
            userName: userName,
            userEmail: userEmail,
            action: activityData.action,
            page: activityData.page,
            description: activityData.description,
            documentTitle: activityData.documentTitle || null,
            category: activityData.category || null,
            fileType: activityData.fileType || null,
            userRole: activityData.userRole || null,
            timestamp: serverTimestamp(),
            userAgent: navigator.userAgent,
            deviceType: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop'
        };

        // Save to activity_logs collection
        const docRef = await addDoc(collection(db, 'activity_logs'), activityLog);
        
        console.log('✅ Activity tracked with ID:', docRef.id);
        console.log('   Action:', activityData.action);
        console.log('   User:', userName);
        console.log('   Description:', activityData.description);
        
        return true;

    } catch (error) {
        console.error('❌ Error tracking activity:', error);
        console.error('   Activity data:', activityData);
        return false;
    }
}

// Setup file upload
function setupFileUpload() {
    const fileUploadDiv = document.getElementById('fileUpload');
    const fileInput = document.getElementById('docFile');
    const filePreview = document.getElementById('filePreview');
    const removeFileBtn = document.getElementById('removeFile');

    // Click to upload
    fileUploadDiv.addEventListener('click', () => {
        fileInput.click();
    });

    // File selected
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            handleFileSelect(file);
        }
    });

    // Drag & Drop
    fileUploadDiv.addEventListener('dragover', (e) => {
        e.preventDefault();
        fileUploadDiv.classList.add('dragover');
    });

    fileUploadDiv.addEventListener('dragleave', () => {
        fileUploadDiv.classList.remove('dragover');
    });

    fileUploadDiv.addEventListener('drop', (e) => {
        e.preventDefault();
        fileUploadDiv.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if (file) {
            handleFileSelect(file);
        }
    });

    // Remove file
    removeFileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedFile = null;
        fileInput.value = '';
        filePreview.classList.remove('show');
    });
}

function handleFileSelect(file) {
    // Validate file size (max 50MB)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
        showNotification('error', 'File terlalu besar', 'Maksimal ukuran file adalah 50MB');
        return;
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 
                          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                          'video/mp4'];
    
    if (!allowedTypes.includes(file.type)) {
        showNotification('error', 'Format file tidak valid', 'Hanya menerima PDF, DOCX, PPTX, XLSX, atau MP4');
        return;
    }

    selectedFile = file;

    // Show file preview
    const filePreview = document.getElementById('filePreview');
    const fileName = document.getElementById('fileName');
    const fileSize = document.getElementById('fileSize');

    fileName.textContent = file.name;
    fileSize.textContent = formatFileSize(file.size);
    filePreview.classList.add('show');
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Setup form handlers
function setupFormHandlers() {
    const form = document.getElementById('uploadForm');
    const resetBtn = document.getElementById('resetBtn');

    form.addEventListener('submit', handleFormSubmit);
    resetBtn.addEventListener('click', resetForm);

    // Auto-set today's date
    const docDate = document.getElementById('docDate');
    if (docDate) {
        docDate.value = new Date().toISOString().split('T')[0];
    }
}

async function handleFormSubmit(e) {
    e.preventDefault();

    if (!selectedFile) {
        showNotification('warning', 'File belum dipilih', 'Silakan pilih file yang akan diupload');
        return;
    }

    const formData = {
        category: document.getElementById('docCategory').value,
        subCategory: document.getElementById('docSubCategory').value,
        title: document.getElementById('docTitle').value,
        author: document.getElementById('docAuthor').value,
        description: document.getElementById('docDescription').value,
        date: document.getElementById('docDate').value,
        number: document.getElementById('docNumber').value
    };

    try {
        showLoading(true);

        // Upload file to Firebase Storage
        const fileUrl = await uploadFileToStorage(selectedFile, formData);

        // Save document metadata to Firestore
        await saveDocumentToFirestore(formData, fileUrl, selectedFile);

        // Track upload activity
        const user = auth.currentUser;
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        const userData = userDoc.data();
        
        await trackActivity(user.uid, userData.name || user.email, user.email, {
            action: 'document_upload',
            page: 'Admin Upload',
            description: `Upload dokumen: ${formData.title}`,
            documentTitle: formData.title,
            category: formData.category,
            fileType: getFileExtension(selectedFile.name).toUpperCase()
        });

        showNotification('success', 'Upload berhasil!', `Dokumen "${formData.title}" berhasil diupload`);
        
        // Reset form and reload documents
        resetForm();
        await loadAllDocuments();
        await loadStats();
        await loadActivities(); // Reload activities to show upload

    } catch (error) {
        console.error('Upload error:', error);
        showNotification('error', 'Upload gagal', error.message);
    } finally {
        showLoading(false);
    }
}

async function uploadFileToStorage(file, formData) {
    const mapping = categoryMapping[formData.category];
    const fileName = `${Date.now()}_${file.name}`;
    const storagePath = `documents/${mapping.collection}/${mapping.type}/${fileName}`;
    
    const storageRef = ref(storage, storagePath);
    const uploadTask = uploadBytesResumable(storageRef, file);

    return new Promise((resolve, reject) => {
        uploadTask.on('state_changed',
            (snapshot) => {
                // Progress monitoring
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                console.log('Upload progress:', progress + '%');
            },
            (error) => {
                reject(error);
            },
            async () => {
                // Upload completed
                const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                resolve(downloadURL);
            }
        );
    });
}

async function saveDocumentToFirestore(formData, fileUrl, file) {
    const mapping = categoryMapping[formData.category];
    
    const documentData = {
        type: mapping.type,
        title: formData.title,
        category: formData.subCategory || mapping.type,
        author: formData.author,
        description: formData.description,
        date: formData.date,
        documentNumber: formData.number || '',
        fileUrl: fileUrl,
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        fileType: getFileExtension(file.name).toUpperCase(),
        downloads: 0,
        uploadedAt: serverTimestamp(),
        uploadedBy: auth.currentUser.uid,
        status: 'active'
    };

    // Add duration for video files
    if (file.type === 'video/mp4') {
        documentData.duration = '00:00'; // Can be calculated if needed
    }

    await addDoc(collection(db, mapping.collection), documentData);
}

function getFileExtension(filename) {
    return filename.split('.').pop();
}

// Load all documents for table
async function loadAllDocuments() {
    try {
        currentDocuments = [];

        // Fetch from all collections
        const collections = ['regulasi', 'materi', 'opini', 'tatakelola', 'apu'];
        
        const promises = collections.map(async (collectionName) => {
            const q = query(collection(db, collectionName), orderBy('uploadedAt', 'desc'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({
                id: doc.id,
                collection: collectionName,
                ...doc.data()
            }));
        });

        const results = await Promise.all(promises);
        currentDocuments = results.flat();

        displayDocumentsTable(currentDocuments);

    } catch (error) {
        console.error('Error loading documents:', error);
    }
}

function displayDocumentsTable(documents) {
    const tbody = document.getElementById('documentTableBody');
    
    if (documents.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 2rem; color: var(--gray);">
                    <span class="material-icons" style="font-size: 48px; display: block; margin-bottom: 1rem;">folder_open</span>
                    Belum ada dokumen yang diupload
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = documents.map(doc => `
        <tr>
            <td>
                <strong>${doc.title}</strong>
                ${doc.documentNumber ? `<br><small style="color: var(--gray);">${doc.documentNumber}</small>` : ''}
            </td>
            <td><span class="badge ${doc.collection}">${doc.collection.toUpperCase()}</span></td>
            <td>${doc.author}</td>
            <td>${formatDate(doc.date)}</td>
            <td>${doc.downloads || 0}</td>
            <td>${doc.fileSize}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn-icon view" onclick="viewDocument('${doc.fileUrl}')" title="Lihat">
                        <span class="material-icons">visibility</span>
                    </button>
                    <button class="btn-icon edit" onclick="editDocument('${doc.id}', '${doc.collection}')" title="Edit">
                        <span class="material-icons">edit</span>
                    </button>
                    <button class="btn-icon delete" onclick="deleteDocument('${doc.id}', '${doc.collection}', '${doc.fileUrl}')" title="Hapus">
                        <span class="material-icons">delete</span>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Global functions for table actions
window.viewDocument = function(url) {
    window.open(url, '_blank');
};

window.editDocument = function(docId, collectionName) {
    // TODO: Implement edit modal
    alert('Fitur edit akan segera tersedia');
};

window.deleteDocument = async function(docId, collectionName, fileUrl) {
    if (!confirm('Yakin ingin menghapus dokumen ini?')) return;

    try {
        showLoading(true);

        // Get document data first for tracking
        const docRef = doc(db, collectionName, docId);
        const docSnap = await getDoc(docRef);
        const docData = docSnap.data();

        // Delete file from Storage
        const fileRef = ref(storage, fileUrl);
        await deleteObject(fileRef);

        // Delete document from Firestore
        await deleteDoc(docRef);

        // Track deletion activity
        const user = auth.currentUser;
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        const userData = userDoc.data();
        
        await trackActivity(user.uid, userData.name || user.email, user.email, {
            action: 'document_delete',
            page: 'Admin Upload',
            description: `Hapus dokumen: ${docData.title}`,
            documentTitle: docData.title,
            category: collectionName
        });

        showNotification('success', 'Dokumen terhapus', 'Dokumen berhasil dihapus dari sistem');
        
        await loadAllDocuments();
        await loadStats();
        await loadActivities(); // Reload activities

    } catch (error) {
        console.error('Delete error:', error);
        showNotification('error', 'Gagal menghapus', error.message);
    } finally {
        showLoading(false);
    }
};

// Load statistics
async function loadStats() {
    try {
        let totalDocs = 0;
        let totalDownloads = 0;
        let totalStorage = 0;

        // Calculate from all documents
        currentDocuments.forEach(doc => {
            totalDocs++;
            totalDownloads += doc.downloads || 0;
            // Parse file size (assumes format like "2.5 MB")
            const sizeMatch = doc.fileSize.match(/([\d.]+)\s*(KB|MB|GB)/);
            if (sizeMatch) {
                let size = parseFloat(sizeMatch[1]);
                const unit = sizeMatch[2];
                if (unit === 'KB') size = size / 1024;
                if (unit === 'GB') size = size * 1024;
                totalStorage += size;
            }
        });

        // Get uploads this month
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const uploadsThisMonth = currentDocuments.filter(doc => {
            const uploadDate = doc.uploadedAt?.toDate() || new Date(doc.date);
            return uploadDate >= startOfMonth;
        }).length;

        // Update UI
        document.getElementById('totalDocs').textContent = totalDocs;
        document.getElementById('totalUploads').textContent = uploadsThisMonth;
        document.getElementById('totalDownloads').textContent = totalDownloads;
        document.getElementById('totalStorage').textContent = totalStorage.toFixed(1) + ' MB';

    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Reset form
function resetForm() {
    document.getElementById('uploadForm').reset();
    selectedFile = null;
    document.getElementById('filePreview').classList.remove('show');
    
    // Reset date to today
    const docDate = document.getElementById('docDate');
    if (docDate) {
        docDate.value = new Date().toISOString().split('T')[0];
    }
}

// Show/Hide loading overlay
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.toggle('show', show);
    }
}

// Show notification
function showNotification(type, title, message) {
    const notification = document.getElementById('notification');
    const notificationTitle = document.getElementById('notificationTitle');
    const notificationMessage = document.getElementById('notificationMessage');

    notification.className = `notification ${type} show`;
    notificationTitle.textContent = title;
    notificationMessage.textContent = message;

    // Auto hide after 5 seconds
    setTimeout(() => {
        notification.classList.remove('show');
    }, 5000);
}

// Search documents
const searchInput = document.getElementById('searchInput');
searchInput?.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    
    if (!searchTerm) {
        displayDocumentsTable(currentDocuments);
        return;
    }

    const filtered = currentDocuments.filter(doc => 
        doc.title.toLowerCase().includes(searchTerm) ||
        doc.author.toLowerCase().includes(searchTerm) ||
        doc.description.toLowerCase().includes(searchTerm) ||
        doc.collection.toLowerCase().includes(searchTerm)
    );

    displayDocumentsTable(filtered);
});

// Helper function to format date
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('id-ID', options);
}

// Sidebar navigation
document.querySelectorAll('.sidebar-menu a').forEach(link => {
    link.addEventListener('click', function(e) {
        // Remove active from all
        document.querySelectorAll('.sidebar-menu a').forEach(a => a.classList.remove('active'));
        // Add active to clicked
        this.classList.add('active');
    });
});

// Setup activity tracking with real-time listener
function setupActivityTracking() {
    const activityFilter = document.getElementById('activityFilter');
    const activityTimeFilter = document.getElementById('activityTimeFilter');

    // Filter change listeners
    activityFilter?.addEventListener('change', () => loadActivities());
    activityTimeFilter?.addEventListener('change', () => loadActivities());
}

// Load activities from Firestore
async function loadActivities() {
    try {
        const activityList = document.getElementById('activityList');
        if (!activityList) return;

        console.log('📋 Loading activities...');

        const actionFilter = document.getElementById('activityFilter')?.value || 'all';
        const timeFilter = document.getElementById('activityTimeFilter')?.value || 'today';

        // Calculate date range
        const now = new Date();
        let startDate;
        
        switch(timeFilter) {
            case 'today':
                startDate = new Date(now.setHours(0, 0, 0, 0));
                break;
            case 'week':
                startDate = new Date(now.setDate(now.getDate() - 7));
                break;
            case 'month':
                startDate = new Date(now.setDate(now.getDate() - 30));
                break;
            default:
                startDate = new Date(0); // All time
        }

        console.log('Filter:', actionFilter, 'Time:', timeFilter, 'Start date:', startDate);

        // Build query
        let q;
        if (actionFilter === 'all') {
            q = query(
                collection(db, 'activity_logs'),
                where('timestamp', '>=', Timestamp.fromDate(startDate)),
                orderBy('timestamp', 'desc'),
                limit(50)
            );
        } else {
            q = query(
                collection(db, 'activity_logs'),
                where('action', '==', actionFilter),
                where('timestamp', '>=', Timestamp.fromDate(startDate)),
                orderBy('timestamp', 'desc'),
                limit(50)
            );
        }

        const snapshot = await getDocs(q);
        currentActivities = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        console.log(`✅ Loaded ${currentActivities.length} activities`);

        displayActivities(currentActivities);

    } catch (error) {
        console.error('❌ Error loading activities:', error);
        document.getElementById('activityList').innerHTML = `
            <div class="activity-empty">
                <span class="material-icons">error_outline</span>
                <p>Gagal memuat activity logs: ${error.message}</p>
            </div>
        `;
    }
}

// Display activities in the list
function displayActivities(activities) {
    const activityList = document.getElementById('activityList');
    
    if (!activities || activities.length === 0) {
        activityList.innerHTML = `
            <div class="activity-empty">
                <span class="material-icons">history</span>
                <p>Belum ada aktivitas untuk filter ini</p>
            </div>
        `;
        return;
    }

    activityList.innerHTML = activities.map(activity => {
        const iconClass = getActivityIconClass(activity.action);
        const icon = getActivityIcon(activity.action);
        const timeAgo = getTimeAgo(activity.timestamp?.toDate());

        return `
            <div class="activity-item">
                <div class="activity-icon ${iconClass}">
                    <span class="material-icons">${icon}</span>
                </div>
                <div class="activity-content">
                    <div class="activity-user">${activity.userName}</div>
                    <div class="activity-action">${activity.description}</div>
                    ${activity.documentTitle ? `<div class="activity-document">📄 ${activity.documentTitle}</div>` : ''}
                </div>
                <div class="activity-time">${timeAgo}</div>
            </div>
        `;
    }).join('');
}

// Get icon class based on action
function getActivityIconClass(action) {
    const mapping = {
        'document_access': 'access',
        'document_download': 'download',
        'document_upload': 'upload',
        'document_delete': 'delete',
        'page_view': 'view',
        'page_access': 'view',
        'admin_login': 'access'
    };
    return mapping[action] || 'view';
}

// Get icon based on action
function getActivityIcon(action) {
    const mapping = {
        'document_access': 'visibility',
        'document_download': 'download',
        'document_upload': 'cloud_upload',
        'document_delete': 'delete',
        'page_view': 'pageview',
        'page_access': 'login',
        'admin_login': 'admin_panel_settings'
    };
    return mapping[action] || 'info';
}

// Calculate time ago
function getTimeAgo(date) {
    if (!date) return 'Baru saja';
    
    const seconds = Math.floor((new Date() - date) / 1000);
    
    if (seconds < 60) return 'Baru saja';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} menit lalu`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} jam lalu`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} hari lalu`;
    
    return date.toLocaleDateString('id-ID');
}

// Export for use in download tracking
window.trackUserActivity = trackActivity;