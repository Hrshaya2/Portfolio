/* ===================================
   Portfolio Website - Main JavaScript
   Author: Harsha Lakshitha
   Version: 1.0
   =================================== */

'use strict';

// ===================================
// DOM Elements
// ===================================
const loader = document.getElementById('loader');
const navbar = document.getElementById('navbar');
const navToggle = document.getElementById('nav-toggle');
const navMenu = document.getElementById('nav-menu');
const navLinks = document.querySelectorAll('.nav-link');
const themeToggle = document.getElementById('theme-toggle');
const backToTop = document.getElementById('back-to-top');
const tabBtns = document.querySelectorAll('.tab-btn');
const experiencePanels = document.querySelectorAll('.experience-panel');
const contactForm = document.getElementById('contact-form');
const cursorGlow = document.getElementById('cursor-glow');
const currentYear = document.getElementById('current-year');
const profileImg = document.getElementById('profile-img');

// ===================================
// Unique Cyber Binary Decode Preloader
// ===================================
function runBinaryBootLoader() {
    if (!loader || loader.classList.contains('hidden')) {
        initAnimations();
        return;
    }

    const decodeEl = document.getElementById('loader-decode');
    const barEl = document.getElementById('loader-progress-bar');
    const pctEl = document.getElementById('loader-percent');
    const targetText = 'HARSHA LAKSHITHA';
    const binaryChars = '01';
    const duration = 950; // Snappy ~0.95s boot decode
    const startTime = performance.now();

    function step(now) {
        if (loader.classList.contains('hidden')) return;
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        // Smooth ease-out curve
        const eased = 1 - Math.pow(1 - progress, 3);
        const pct = Math.round(eased * 100);

        if (barEl) barEl.style.width = `${pct}%`;
        if (pctEl) pctEl.textContent = `${String(pct).padStart(2, '0')}%`;

        if (decodeEl) {
            const revealedCount = Math.floor(eased * targetText.length);
            let output = '';
            for (let i = 0; i < targetText.length; i++) {
                if (targetText[i] === ' ') {
                    output += ' ';
                } else if (i < revealedCount) {
                    output += targetText[i];
                } else {
                    output += binaryChars[Math.floor(Math.random() * 2)];
                }
            }
            decodeEl.textContent = output;
        }

        if (progress < 1) {
            requestAnimationFrame(step);
        } else {
            if (decodeEl) decodeEl.textContent = targetText;
            setTimeout(() => {
                loader.classList.add('hidden');
                document.body.classList.remove('no-scroll');
                initAnimations();
            }, 180);
        }
    }

    requestAnimationFrame(step);
}

window.addEventListener('load', runBinaryBootLoader);

// ===================================
// Set Current Year in Footer
// ===================================
if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}

// ===================================
// Theme Toggle (Dark/Light Mode)
// ===================================
function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
        updateThemeIcon(savedTheme);
    } else if (!prefersDark) {
        document.documentElement.setAttribute('data-theme', 'light');
        updateThemeIcon('light');
    }
}

function updateThemeIcon(theme) {
    if (!themeToggle) return;
    const icon = themeToggle.querySelector('i');
    if (!icon) return;
    if (theme === 'light') {
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
    } else {
        icon.classList.remove('fa-sun');
        icon.classList.add('fa-moon');
    }
}
window.updateThemeIcon = updateThemeIcon;

themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
});

initTheme();

// ===================================
// Mobile Navigation
// ===================================
navToggle.addEventListener('click', () => {
    navToggle.classList.toggle('active');
    navMenu.classList.toggle('active');
    document.body.classList.toggle('no-scroll');
});

// Close mobile menu when clicking on a link
navLinks.forEach(link => {
    link.addEventListener('click', () => {
        navToggle.classList.remove('active');
        navMenu.classList.remove('active');
        document.body.classList.remove('no-scroll');
    });
});

// Close mobile menu when clicking outside
document.addEventListener('click', (e) => {
    if (!navMenu.contains(e.target) && !navToggle.contains(e.target)) {
        navToggle.classList.remove('active');
        navMenu.classList.remove('active');
        document.body.classList.remove('no-scroll');
    }
});

// ===================================
// Navbar Scroll Effect
// ===================================
let lastScrollTop = 0;

window.addEventListener('scroll', () => {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    
    // Add scrolled class
    if (scrollTop > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
    
    // Update active nav link based on scroll position
    updateActiveNavLink();
    
    // Show/hide back to top button
    if (scrollTop > 500) {
        backToTop.classList.add('visible');
    } else {
        backToTop.classList.remove('visible');
    }

    // Gently hide floating scroll indicator once user starts scrolling
    const scrollIndicator = document.getElementById('scroll-indicator');
    if (scrollIndicator) {
        if (scrollTop > 70) {
            scrollIndicator.classList.add('scrolled-away');
        } else {
            scrollIndicator.classList.remove('scrolled-away');
        }
    }
    
    lastScrollTop = scrollTop;
});

// ===================================
// iPhone Navbar Sliding Pill Indicator
// ===================================
const navPillIndicator = document.getElementById('nav-pill-indicator');

function updateNavPillIndicator(targetLink) {
    if (!navPillIndicator || !navMenu || window.innerWidth <= 992) return;
    const activeLink = targetLink || navMenu.querySelector('.nav-link.active');
    if (!activeLink || activeLink.offsetParent === null) {
        navPillIndicator.style.opacity = '0';
        return;
    }
    const menuRect = navMenu.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    const offsetX = linkRect.left - menuRect.left - 4;
    navPillIndicator.style.width = `${linkRect.width}px`;
    navPillIndicator.style.transform = `translateX(${offsetX}px)`;
    navPillIndicator.style.opacity = '1';
}
window.updateNavPillIndicator = updateNavPillIndicator;

navLinks.forEach(link => {
    link.addEventListener('mouseenter', () => updateNavPillIndicator(link));
});
if (navMenu) {
    navMenu.addEventListener('mouseleave', () => updateNavPillIndicator());
}
window.addEventListener('resize', () => updateNavPillIndicator());
window.addEventListener('load', () => setTimeout(() => updateNavPillIndicator(), 100));

// ===================================
// Active Navigation Link on Scroll
// ===================================
function updateActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const scrollPosition = window.scrollY + window.innerHeight / 3;
    
    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.offsetHeight;
        const sectionId = section.getAttribute('id');
        
        if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
            navLinks.forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('data-section') === sectionId) {
                    link.classList.add('active');
                }
            });
            updateNavPillIndicator();
        }
    });
}

// ===================================
// Smooth Scroll for Navigation Links
// ===================================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const targetId = this.getAttribute('href');
        const targetElement = document.querySelector(targetId);
        
        if (targetElement) {
            const headerOffset = 80;
            const elementPosition = targetElement.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
            
            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
        }
    });
});

// ===================================
// Back to Top Button
// ===================================
backToTop.addEventListener('click', () => {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
});

// ===================================
// Experience Tabs
// ===================================
function initExperienceTabs() {
    const currentTabBtns = document.querySelectorAll('.tab-btn');
    const currentPanels = document.querySelectorAll('.experience-panel');

    currentTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all buttons
            currentTabBtns.forEach(b => b.classList.remove('active'));
            // Add active class to clicked button
            btn.classList.add('active');
            
            // Hide all panels
            currentPanels.forEach(panel => panel.classList.remove('active'));
            
            // Show corresponding panel
            const targetTab = btn.getAttribute('data-tab');
            const targetPanel = document.getElementById(targetTab);
            if (targetPanel) {
                targetPanel.classList.add('active');
            }
        });
    });
}
window.initExperienceTabs = initExperienceTabs;
initExperienceTabs();

// ===================================
// Scroll Animations (Intersection Observer)
// ===================================
function initAnimations() {
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);
    
    // Observe all elements with fade-in class
    document.querySelectorAll('.fade-in').forEach(el => {
        observer.observe(el);
    });
}
window.initAnimations = initAnimations;

// ===================================
// Cursor Glow Effect (Desktop Only)
// ===================================
if (window.innerWidth > 992 && cursorGlow) {
    cursorGlow.classList.add('active');
    
    document.addEventListener('mousemove', (e) => {
        cursorGlow.style.left = e.clientX + 'px';
        cursorGlow.style.top = e.clientY + 'px';
    });
    
    document.addEventListener('mouseleave', () => {
        cursorGlow.classList.remove('active');
    });
    
    document.addEventListener('mouseenter', () => {
        cursorGlow.classList.add('active');
    });
}

// ===================================
// Contact Form Handling (Web3Forms)
// ===================================
if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const submitBtn = contactForm.querySelector('button[type="submit"]');
        const originalBtnText = submitBtn.innerHTML;
        
        // Get form data
        const name = contactForm.querySelector('#name').value.trim();
        const email = contactForm.querySelector('#email').value.trim();
        const subject = contactForm.querySelector('#subject').value.trim();
        const message = contactForm.querySelector('#message').value.trim();
        
        // Validate form
        if (!name || !email || !message) {
            showNotification('Please fill in all required fields', 'error');
            return;
        }
        
        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            showNotification('Please enter a valid email address', 'error');
            return;
        }
        
        // Show loading state
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
        submitBtn.disabled = true;
        
        // Create FormData object from the form (includes access_key)
        const formData = new FormData(contactForm);
        
        try {
            // Send to Web3Forms API
            const response = await fetch('https://api.web3forms.com/submit', {
                method: 'POST',
                body: formData
            });
            
            const result = await response.json();
            
            if (result.success) {
                showNotification('Message sent successfully! I\'ll get back to you soon.', 'success');
                contactForm.reset();
            } else {
                showNotification(result.message || 'Failed to send message. Please try again.', 'error');
            }
        } catch (error) {
            console.error('Form submission error:', error);
            showNotification('Failed to send message. Please try again or contact me directly.', 'error');
        } finally {
            submitBtn.innerHTML = originalBtnText;
            submitBtn.disabled = false;
        }
    });
}

// ===================================
// Notification System
// ===================================
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close" aria-label="Close notification">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        padding: 1rem 1.5rem;
        background-color: var(--color-bg-light);
        border-radius: 8px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
        display: flex;
        align-items: center;
        gap: 1rem;
        z-index: 9999;
        animation: slideIn 0.3s ease forwards;
        border-left: 4px solid ${type === 'success' ? '#22c55e' : type === 'error' ? '#ef4444' : '#3b82f6'};
    `;
    
    // Add animation keyframes
    const styleSheet = document.createElement('style');
    styleSheet.textContent = `
        @keyframes slideIn {
            from {
                opacity: 0;
                transform: translateX(100%);
            }
            to {
                opacity: 1;
                transform: translateX(0);
            }
        }
        @keyframes slideOut {
            from {
                opacity: 1;
                transform: translateX(0);
            }
            to {
                opacity: 0;
                transform: translateX(100%);
            }
        }
        .notification-content {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            color: var(--color-text);
        }
        .notification-content i {
            font-size: 1.25rem;
            color: ${type === 'success' ? '#22c55e' : type === 'error' ? '#ef4444' : '#3b82f6'};
        }
        .notification-close {
            background: none;
            border: none;
            color: var(--color-text-light);
            cursor: pointer;
            padding: 0.25rem;
            transition: color 0.2s;
        }
        .notification-close:hover {
            color: var(--color-text);
        }
    `;
    document.head.appendChild(styleSheet);
    
    // Add to document
    document.body.appendChild(notification);
    
    // Close button functionality
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        notification.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => notification.remove(), 300);
    });
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => notification.remove(), 300);
        }
    }, 5000);
}

// ===================================
// Profile Image Fallback
// ===================================
if (profileImg) {
    profileImg.addEventListener('error', function() {
        // Create a placeholder SVG
        this.src = 'data:image/svg+xml,' + encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" width="280" height="280" viewBox="0 0 280 280">
                <rect fill="#112240" width="280" height="280"/>
                <circle cx="140" cy="100" r="50" fill="#64ffda" opacity="0.3"/>
                <ellipse cx="140" cy="220" rx="70" ry="50" fill="#64ffda" opacity="0.3"/>
                <text x="140" y="150" font-family="Arial" font-size="20" fill="#64ffda" text-anchor="middle">Add Photo</text>
            </svg>
        `);
    });
}

// ===================================
// Lazy Loading Images
// ===================================
function initLazyLoading() {
    const lazyImages = document.querySelectorAll('img[data-src]');
    
    const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.removeAttribute('data-src');
                imageObserver.unobserve(img);
            }
        });
    });
    
    lazyImages.forEach(img => imageObserver.observe(img));
}

// Initialize lazy loading
initLazyLoading();

// ===================================
// Typing Effect for Hero Subtitle (Optional)
// ===================================
function typeWriter(element, text, speed = 50) {
    let i = 0;
    element.textContent = '';
    
    function type() {
        if (i < text.length) {
            element.textContent += text.charAt(i);
            i++;
            setTimeout(type, speed);
        }
    }
    
    type();
}

// ===================================
// Parallax Effect (Optional - for hero section)
// ===================================
function initParallax() {
    const hero = document.querySelector('.hero');
    
    if (hero && window.innerWidth > 768) {
        window.addEventListener('scroll', () => {
            const scrolled = window.pageYOffset;
            hero.style.backgroundPositionY = scrolled * 0.5 + 'px';
        });
    }
}

// ===================================
// Project Filter (Optional - can be expanded)
// ===================================
function initProjectFilter() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    const projects = document.querySelectorAll('.project-card');
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;
            
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            projects.forEach(project => {
                if (filter === 'all' || project.dataset.category === filter) {
                    project.style.display = 'block';
                    project.style.animation = 'fadeIn 0.5s ease forwards';
                } else {
                    project.style.display = 'none';
                }
            });
        });
    });
}

// ===================================
// Keyboard Navigation
// ===================================
document.addEventListener('keydown', (e) => {
    // Close mobile menu with Escape key
    if (e.key === 'Escape') {
        navToggle.classList.remove('active');
        navMenu.classList.remove('active');
        document.body.classList.remove('no-scroll');
    }
});

// ===================================
// Smooth Reveal Animation on Page Load
// ===================================
document.addEventListener('DOMContentLoaded', () => {
    // Add slight delay for hero elements
    const heroElements = document.querySelectorAll('.hero .fade-in');
    heroElements.forEach((el, index) => {
        el.style.transitionDelay = `${index * 0.1}s`;
    });
});

// ===================================
// Console Message (Easter Egg)
// ===================================
console.log('%c🚀 Portfolio Website', 'font-size: 24px; font-weight: bold; color: #64ffda;');
console.log('%cDesigned & Built with ❤️', 'font-size: 14px; color: #8892b0;');
console.log('%cLooking at the code? Feel free to reach out!', 'font-size: 12px; color: #a8b2d1;');
