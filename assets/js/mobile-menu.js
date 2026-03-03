// Mobile Menu Handler
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
const mobileMenuOverlay = document.getElementById('mobileMenuOverlay');
const mobileMenuClose = document.getElementById('mobileMenuClose');

function openMobileMenu() {
    mobileMenu.classList.add('active');
    mobileMenuOverlay.classList.add('active');
    hamburger.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeMobileMenu() {
    mobileMenu.classList.remove('active');
    mobileMenuOverlay.classList.remove('active');
    hamburger.classList.remove('active');
    document.body.style.overflow = '';
}

function toggleMobileDropdown(element) {
    event.preventDefault();
    const parent = element.parentElement;
    const isActive = parent.classList.contains('active');
    
    // Close all siblings
    const siblings = parent.parentElement.children;
    Array.from(siblings).forEach(sibling => {
        if (sibling !== parent && sibling.classList.contains('mobile-dropdown')) {
            sibling.classList.remove('active');
        }
    });
    
    // Toggle current
    if (isActive) {
        parent.classList.remove('active');
    } else {
        parent.classList.add('active');
    }
}

// Event Listeners
if (hamburger) {
    hamburger.addEventListener('click', openMobileMenu);
}
if (mobileMenuClose) {
    mobileMenuClose.addEventListener('click', closeMobileMenu);
}
if (mobileMenuOverlay) {
    mobileMenuOverlay.addEventListener('click', closeMobileMenu);
}

// Close mobile menu when clicking non-dropdown links
document.querySelectorAll('.mobile-menu-content a:not([onclick])').forEach(link => {
    link.addEventListener('click', () => {
        closeMobileMenu();
    });
});

// Make toggleMobileDropdown available globally
window.toggleMobileDropdown = toggleMobileDropdown;