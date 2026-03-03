// Tracking Utility Functions - FIXED VERSION
import { getFirestore, collection, addDoc, serverTimestamp, query, where, getDocs } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

let db = null;

// Initialize Firestore
export function initTracking(firestore) {
    db = firestore;
    console.log('✅ Tracking initialized');
}

// ============================================
// GENERIC ACTIVITY TRACKER
// ============================================
export async function trackActivity(userId, userName, userEmail, activityData) {
    if (!db) {
        console.error('❌ Firestore not initialized. Call initTracking() first.');
        return false;
    }

    try {
        const activityLog = {
            userId: userId,
            userName: userName,
            userEmail: userEmail,
            action: activityData.action,
            page: activityData.page,
            description: activityData.description,
            documentTitle: activityData.documentTitle || null,
            documentId: activityData.documentId || null,
            category: activityData.category || null,
            fileType: activityData.fileType || null,
            userRole: activityData.userRole || null,
            timestamp: serverTimestamp(),
            userAgent: navigator.userAgent,
            deviceType: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
            pageUrl: activityData.pageUrl || window.location.href
        };

        await addDoc(collection(db, 'activity_logs'), activityLog);
        console.log('✅ Activity tracked:', activityData.action);
        return true;
    } catch (error) {
        console.error('❌ Error tracking activity:', error);
        return false;
    }
}

// ============================================
// PAGE VIEW TRACKING
// ============================================
export async function trackPageView(userId, userName, userEmail, pageData) {
    if (!db) {
        console.error('❌ Firestore not initialized. Call initTracking() first.');
        return false;
    }

    try {
        await addDoc(collection(db, 'activity_logs'), {
            userId: userId,
            userName: userName,
            userEmail: userEmail,
            action: 'page_view',
            page: pageData.pageName,
            description: `Mengakses halaman ${pageData.pageName}`,
            pageUrl: pageData.pageUrl || window.location.href,
            category: pageData.category || null,
            documentTitle: null,
            documentId: null,
            fileType: null,
            userRole: null,
            timestamp: serverTimestamp(),
            userAgent: navigator.userAgent,
            deviceType: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop'
        });
        console.log('✅ Page view tracked:', pageData.pageName);
        return true;
    } catch (error) {
        console.error('❌ Error tracking page view:', error);
        return false;
    }
}

// ============================================
// NAVIGATION TRACKING
// ============================================
export async function trackNavigation(userId, userName, userEmail, navigationData) {
    if (!db) {
        console.error('❌ Firestore not initialized.');
        return false;
    }

    try {
        await addDoc(collection(db, 'activity_logs'), {
            userId: userId,
            userName: userName,
            userEmail: userEmail,
            action: 'navigation_click',
            page: navigationData.fromPage,
            description: `Navigasi ke ${navigationData.targetPage || navigationData.category}`,
            category: navigationData.category,
            pageUrl: navigationData.targetUrl,
            documentTitle: null,
            documentId: null,
            fileType: null,
            userRole: null,
            timestamp: serverTimestamp(),
            userAgent: navigator.userAgent,
            deviceType: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop'
        });
        console.log('✅ Navigation tracked:', navigationData.category);
        return true;
    } catch (error) {
        console.error('❌ Error tracking navigation:', error);
        return false;
    }
}

// ============================================
// DOCUMENT ACCESS TRACKING (View/Open)
// ============================================
export async function trackDocumentAccess(userId, userName, userEmail, documentData) {
    if (!db) {
        console.error('❌ Firestore not initialized.');
        return false;
    }

    try {
        await addDoc(collection(db, 'activity_logs'), {
            userId: userId,
            userName: userName,
            userEmail: userEmail,
            action: 'document_access',
            page: documentData.page,
            description: `Membuka dokumen: ${documentData.documentTitle}`,
            documentId: documentData.documentId,
            documentTitle: documentData.documentTitle,
            category: documentData.category,
            fileType: documentData.fileType || null,
            pageUrl: documentData.pageUrl || window.location.href,
            userRole: null,
            timestamp: serverTimestamp(),
            userAgent: navigator.userAgent,
            deviceType: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop'
        });
        console.log('✅ Document access tracked:', documentData.documentTitle);
        return true;
    } catch (error) {
        console.error('❌ Error tracking document access:', error);
        return false;
    }
}

// ============================================
// DOCUMENT DOWNLOAD TRACKING
// ============================================
export async function trackDocumentDownload(userId, userName, userEmail, documentData) {
    if (!db) {
        console.error('❌ Firestore not initialized.');
        return false;
    }

    try {
        await addDoc(collection(db, 'activity_logs'), {
            userId: userId,
            userName: userName,
            userEmail: userEmail,
            action: 'document_download',
            page: documentData.page,
            description: `Download dokumen: ${documentData.documentTitle}`,
            documentId: documentData.documentId,
            documentTitle: documentData.documentTitle,
            category: documentData.category,
            fileType: documentData.fileType || null,
            pageUrl: documentData.pageUrl || window.location.href,
            userRole: null,
            timestamp: serverTimestamp(),
            userAgent: navigator.userAgent,
            deviceType: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop'
        });
        console.log('✅ Document download tracked:', documentData.documentTitle);
        return true;
    } catch (error) {
        console.error('❌ Error tracking document download:', error);
        return false;
    }
}

// ============================================
// LEGACY ALIASES (for backward compatibility)
// ============================================
export async function trackDocumentView(userId, userName, userEmail, documentData) {
    console.warn('⚠️ trackDocumentView is deprecated. Use trackDocumentAccess instead.');
    return await trackDocumentAccess(userId, userName, userEmail, {
        documentId: documentData.documentId,
        documentTitle: documentData.documentName || documentData.documentTitle,
        category: documentData.category,
        page: documentData.page,
        fileType: documentData.fileType || null
    });
}

// ============================================
// ANALYTICS FUNCTIONS
// ============================================

// Get user activity count
export async function getUserActivityCount(userId) {
    if (!db) {
        console.error('❌ Firestore not initialized.');
        return 0;
    }

    try {
        const activityQuery = query(
            collection(db, 'activity_logs'),
            where('userId', '==', userId)
        );
        const activitySnapshot = await getDocs(activityQuery);
        return activitySnapshot.size;
    } catch (error) {
        console.error('❌ Error getting activity count:', error);
        return 0;
    }
}

// Get user document views count
export async function getUserDocumentViewsCount(userId) {
    if (!db) {
        console.error('❌ Firestore not initialized.');
        return 0;
    }

    try {
        const viewsQuery = query(
            collection(db, 'activity_logs'),
            where('userId', '==', userId),
            where('action', 'in', ['document_access', 'document_download'])
        );
        const viewsSnapshot = await getDocs(viewsQuery);
        return viewsSnapshot.size;
    } catch (error) {
        console.error('❌ Error getting document views count:', error);
        return 0;
    }
}

// Get total page views
export async function getTotalPageViews() {
    if (!db) {
        console.error('❌ Firestore not initialized.');
        return 0;
    }

    try {
        const pageViewQuery = query(
            collection(db, 'activity_logs'),
            where('action', '==', 'page_view')
        );
        const snapshot = await getDocs(pageViewQuery);
        return snapshot.size;
    } catch (error) {
        console.error('❌ Error getting page views:', error);
        return 0;
    }
}

// Get total document downloads
export async function getTotalDownloads() {
    if (!db) {
        console.error('❌ Firestore not initialized.');
        return 0;
    }

    try {
        const downloadQuery = query(
            collection(db, 'activity_logs'),
            where('action', '==', 'document_download')
        );
        const snapshot = await getDocs(downloadQuery);
        return snapshot.size;
    } catch (error) {
        console.error('❌ Error getting downloads:', error);
        return 0;
    }
}

// ============================================
// EXPORT ALL FUNCTIONS
// ============================================
export {
    // Main exports are already named exports above
    // This section is for documentation purposes
};

console.log('📊 Tracking utility loaded - All functions available');