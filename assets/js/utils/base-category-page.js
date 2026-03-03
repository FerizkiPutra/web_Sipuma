// js/utils/base-category-page.js
import { auth, db } from '../firebase-config.js';
import { onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import { doc, getDoc, collection, query, where, getDocs } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { initTracking, trackPageView, trackNavigation } from './tracking.js';

// Initialize tracking
initTracking(db);

export class BaseCategoryPage {
    constructor(pageName) {
        this.pageName = pageName;
        this.currentUser = null;
        this.currentUserData = null;
        
        this.init();
    }

    // ============================================
    // INITIALIZATION
    // ============================================
    init() {
        this.setupAuth();
        this.setupGlobalNavigation();
    }

    // ============================================
    // AUTH HANDLER
    // ============================================
    setupAuth() {
        onAuthStateChanged(auth, async (user) => {
            if (!user) {
                window.location.href = '../login.html';
                return;
            }

            console.log('✅ User logged in:', user.email);

            try {
                const userDoc = await getDoc(doc(db, 'users', user.uid));
                
                if (!userDoc.exists()) {
                    console.error('❌ User document not found');
                    return;
                }

                const userData = userDoc.data();
                this.currentUser = user;
                this.currentUserData = userData;
                
                // Initialize UI
                this.updateUserProfile(userData, user);
                
                // Track page view
                await trackPageView(
                    user.uid,
                    userData.name || user.email,
                    user.email,
                    {
                        pageName: this.pageName,
                        pageUrl: window.location.href,
                        category: this.pageName
                    }
                );
                
                // Load stats
                await this.loadUserStats(user.uid);
                
                // Setup UI handlers
                this.setupLogoutButtons();
                
                console.log('✅ Page initialized successfully');
                
            } catch (error) {
                console.error('❌ Error loading user data:', error);
            }
        });
    }

    // ============================================
    // UPDATE USER PROFILE
    // ============================================
    updateUserProfile(userData, user) {
        const userNameEl = document.getElementById('userName');
        const userRoleEl = document.getElementById('userRole');
        const userAvatarEl = document.getElementById('userAvatar');
        
        if (userNameEl) {
            userNameEl.textContent = userData.name || user.email.split('@')[0];
        }
        
        if (userRoleEl) {
            const role = userData.jabatan || userData.role || 'User';
            userRoleEl.textContent = role.charAt(0).toUpperCase() + role.slice(1);
        }
        
        if (userAvatarEl) {
            userAvatarEl.textContent = (userData.name || user.email).charAt(0).toUpperCase();
        }
    }

    // ============================================
    // LOAD USER STATS
    // ============================================
    async loadUserStats(userId) {
        try {
            // Count user activities
            const activityQuery = query(
                collection(db, 'activity_logs'),
                where('userId', '==', userId)
            );
            const activitySnapshot = await getDocs(activityQuery);
            
            const yourActivityEl = document.getElementById('yourActivity');
            if (yourActivityEl) {
                yourActivityEl.textContent = activitySnapshot.size;
            }

            // Load collection counts
            await this.loadCollectionStats();
            
            console.log('✅ Stats loaded');
            
        } catch (error) {
            console.error('❌ Error loading stats:', error);
        }
    }

    // ============================================
    // LOAD COLLECTION STATS (Override in subclass if needed)
    // ============================================
    async loadCollectionStats() {
        try {
            const collections = ['regulasi', 'materi', 'opini', 'tatakelola', 'apu'];
            
            const collectionPromises = collections.map(collectionName => 
                getDocs(collection(db, collectionName))
            );
            
            const snapshots = await Promise.all(collectionPromises);
            const totalDocs = snapshots.reduce((sum, snapshot) => sum + snapshot.size, 0);
            
            // Update UI
            const totalRegulasiEl = document.getElementById('totalRegulasi');
            const totalDokumenEl = document.getElementById('totalDokumen');
            const lastUpdateEl = document.getElementById('lastUpdate');
            
            if (totalRegulasiEl) {
                totalRegulasiEl.textContent = snapshots[0].size + '+'; // regulasi count
            }
            
            if (totalDokumenEl) {
                totalDokumenEl.textContent = totalDocs + '+';
            }
            
            if (lastUpdateEl) {
                lastUpdateEl.textContent = 'Hari ini';
            }
            
        } catch (error) {
            console.error('❌ Error loading collection stats:', error);
        }
    }

    // ============================================
    // GLOBAL NAVIGATION WITH TRACKING
    // ============================================
    setupGlobalNavigation() {
        window.trackAndNavigate = async (url, categoryName) => {
            if (!this.currentUser) {
                window.location.href = url;
                return;
            }

            try {
                await trackNavigation(
                    this.currentUser.uid,
                    this.currentUserData?.name || this.currentUser.email,
                    this.currentUser.email,
                    {
                        category: categoryName,
                        fromPage: this.pageName,
                        targetUrl: url,
                        targetPage: categoryName
                    }
                );
                
                console.log('✅ Navigation tracked:', categoryName);
            } catch (error) {
                console.error('❌ Error tracking navigation:', error);
            }
            
            window.location.href = url;
        };
    }

    // ============================================
    // LOGOUT HANDLERS
    // ============================================
    setupLogoutButtons() {
        const logoutBtn = document.getElementById('logoutBtn');
        const logoutBtnMobile = document.getElementById('logoutBtnMobile');
        
        const handleLogout = async (e) => {
            e.preventDefault();
            
            if (!confirm('Yakin ingin keluar?')) {
                return;
            }
            
            try {
                // Track logout
                if (this.currentUser && this.currentUserData) {
                    await trackNavigation(
                        this.currentUser.uid,
                        this.currentUserData.name || this.currentUser.email,
                        this.currentUser.email,
                        {
                            category: 'authentication',
                            fromPage: this.pageName,
                            targetPage: 'Logout',
                            targetUrl: '../index.html'
                        }
                    );
                }
                
                await signOut(auth);
                console.log('✅ Logout successful');
                window.location.href = '../index.html';
                
            } catch (error) {
                console.error('❌ Logout error:', error);
                alert('Gagal logout. Silakan coba lagi.');
            }
        };
        
        if (logoutBtn) {
            logoutBtn.addEventListener('click', handleLogout);
        }
        
        if (logoutBtnMobile) {
            logoutBtnMobile.addEventListener('click', handleLogout);
        }
    }
}