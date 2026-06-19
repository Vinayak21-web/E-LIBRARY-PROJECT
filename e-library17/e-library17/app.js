import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, signInWithPopup } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { doc, setDoc, getDoc, getDocs, collection, query, where, updateDoc, arrayUnion, arrayRemove } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-storage.js";
import { auth, db, storage, googleProvider } from "./firebase.js";

const STORAGE_KEYS = {
    PRIVACY_ACCEPTED: 'elibrary_privacy_accepted'
};

let currentUser = null;

document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    checkPrivacyAcceptance();
    checkAuthStatus();
    loadFeaturedBooks();
}

onAuthStateChanged(auth, async (user) => {
    if (user) {
        try {
            const userDoc = await getDoc(doc(db, "users", user.uid));
            if (userDoc.exists()) {
                currentUser = {
                    id: user.uid,
                    email: user.email,
                    displayName: user.displayName,
                    ...userDoc.data()
                };
            } else {
                currentUser = {
                    id: user.uid,
                    email: user.email,
                    displayName: user.displayName,
                    isPremium: false
                };
            }
        } catch (e) {
            currentUser = user;
        }
    } else {
        currentUser = null;
    }
    checkAuthStatus();
});

function checkPrivacyAcceptance() {
    const accepted = localStorage.getItem(STORAGE_KEYS.PRIVACY_ACCEPTED);
    const banner = document.getElementById('privacy-banner');
    
    if (!accepted && banner) {
        banner.style.display = 'block';
        document.body.style.paddingTop = '80px';
    } else if (banner) {
        banner.style.display = 'none';
        document.body.style.paddingTop = '0';
    }
}

function acceptPrivacy() {
    localStorage.setItem(STORAGE_KEYS.PRIVACY_ACCEPTED, 'true');
    const banner = document.getElementById('privacy-banner');
    if (banner) {
        banner.style.display = 'none';
        document.body.style.paddingTop = '0';
    }
}

function checkAuthStatus() {
    const userSection = document.getElementById('userSection');
    const authSection = document.getElementById('authSection');
    const premiumBadge = document.getElementById('premiumBadge');
    
    if (currentUser && userSection && authSection) {
        userSection.style.display = 'flex';
        authSection.style.display = 'none';
        
        const userName = document.getElementById('userName');
        if (userName) {
            userName.textContent = currentUser.displayName || currentUser.email;
        }
        
        if (premiumBadge) {
            premiumBadge.style.display = currentUser.isPremium ? 'inline-block' : 'none';
        }
    } else if (userSection && authSection) {
        userSection.style.display = 'none';
        authSection.style.display = 'flex';
        if (premiumBadge) {
            premiumBadge.style.display = 'none';
        }
    }
}

function showLogin() {
    closeAllModals();
    document.getElementById('loginModal').classList.add('active');
    document.getElementById('loginModal').style.display = 'flex';
}

function showSignup() {
    closeAllModals();
    document.getElementById('signupModal').classList.add('active');
    document.getElementById('signupModal').style.display = 'flex';
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
        modal.style.display = 'none';
    }
}

function closeAllModals() {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        modal.classList.remove('active');
        modal.style.display = 'none';
    });
}

async function login(event) {
    event.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        currentUser = userCredential.user;
        closeModal('loginModal');
        checkAuthStatus();
        alert('Welcome back!');
        location.reload();
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

async function signup(event) {
    event.preventDefault();
    
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        await setDoc(doc(db, "users", user.uid), {
            name: name,
            email: email,
            isPremium: false,
            favorites: [],
            readingHistory: [],
            createdAt: new Date()
        });
        
        currentUser = user;
        closeModal('signupModal');
        checkAuthStatus();
        alert('Account created successfully!');
        location.reload();
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

async function logout() {
    try {
        await signOut(auth);
        currentUser = null;
        checkAuthStatus();
        alert('Logged out successfully');
        location.reload();
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

async function loadFeaturedBooks() {
    const booksGrid = document.getElementById('featuredBooks');
    if (!booksGrid) return;
    
    try {
        const booksSnapshot = await getDocs(collection(db, "books"));
        const books = booksSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        if (books.length === 0) {
            await loadSampleBooks();
            const newSnapshot = await getDocs(collection(db, "books"));
            const newBooks = newSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            booksGrid.innerHTML = newBooks.slice(0, 6).map(book => createBookCard(book)).join('');
        } else {
            booksGrid.innerHTML = books.slice(0, 6).map(book => createBookCard(book)).join('');
        }
    } catch (error) {
        console.error("Error loading books:", error);
    }
}

async function loadSampleBooks() {
    const sampleBooks = [
        {
            title: 'The Great Gatsby',
            author: 'F. Scott Fitzgerald',
            category: 'fiction',
            description: 'A classic American novel set in the Jazz Age, exploring themes of wealth, love, and the American Dream.',
            coverImage: 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1490528560i/40051.jpg',
            pdfUrl: 'https://www.englishgrammarexpress.com/PDF_Files/The_Great_Gatsby.pdf',
            likes: 152,
            comments: [],
            shares: 45,
            followers: 89,
            rating: 4.5,
            isPremium: false,
            uploadDate: new Date(),
            viewCount: 0
        },
        {
            title: 'Sapiens',
            author: 'Yuval Noah Harari',
            category: 'non-fiction',
            description: 'A brief history of humankind, from the Stone Age to the Silicon Age.',
            coverImage: 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1595674530i/23692271.jpg',
            pdfUrl: 'https://shuksghi.files.wordpress.com/2018/10/yuval-noah-harari-sapiens-a-brief-history-of-humankind.pdf',
            likes: 287,
            comments: [],
            shares: 134,
            followers: 201,
            rating: 4.8,
            isPremium: false,
            uploadDate: new Date(),
            viewCount: 0
        },
        {
            title: 'A Brief History of Time',
            author: 'Stephen Hawking',
            category: 'science',
            description: 'From the Big Bang to Black Holes - exploring the mysteries of the universe.',
            coverImage: 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1333578746i/3869.jpg',
            pdfUrl: 'https://www.thestudentworkshop.com/uploads/1/2/4/2/12429871/a_brief_history_of_time.pdf',
            likes: 198,
            comments: [],
            shares: 76,
            followers: 145,
            rating: 4.6,
            isPremium: true,
            uploadDate: new Date(),
            viewCount: 0
        },
        {
            title: 'Clean Code',
            author: 'Robert C. Martin',
            category: 'technology',
            description: 'A Handbook of Agile Software Craftsmanship - write code that lasts.',
            coverImage: 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1436202607i/3735293.jpg',
            pdfUrl: 'https://意境云图书馆.files.wordpress.com/2016/09/clean-code.pdf',
            likes: 312,
            comments: [],
            shares: 189,
            followers: 267,
            rating: 4.7,
            isPremium: true,
            uploadDate: new Date(),
            viewCount: 0
        },
        {
            title: 'Pride and Prejudice',
            author: 'Jane Austen',
            category: 'romance',
            description: 'A timeless tale of love and society in Regency-era England.',
            coverImage: 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1320399351i/1885.jpg',
            pdfUrl: 'https://www.planetarynews.org/pdfs/Pride_and_Prejudice.pdf',
            likes: 423,
            comments: [],
            shares: 234,
            followers: 389,
            rating: 4.9,
            isPremium: false,
            uploadDate: new Date(),
            viewCount: 0
        },
        {
            title: 'The Story of Civilization',
            author: 'Will Durant',
            category: 'history',
            description: 'An epic journey through human history from ancient times to modern era.',
            coverImage: 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1411763966i/24803884.jpg',
            pdfUrl: 'https://www.clayborne.com.au/downloads/story_of_civilization.pdf',
            likes: 167,
            comments: [],
            shares: 89,
            followers: 134,
            rating: 4.4,
            isPremium: true,
            uploadDate: new Date(),
            viewCount: 0
        }
    ];
    
    for (const book of sampleBooks) {
        await setDoc(doc(collection(db, "books")), book);
    }
}

function createBookCard(book) {
    const premiumBadge = book.isPremium ? '<span style="background: #FFD700; color: #2C1810; padding: 0.3rem 0.6rem; border-radius: 4px; font-size: 0.8rem; font-weight: bold;">Premium ✨</span>' : '';
    
    return `
        <div class="book-card" onclick="viewBook('${book.id}')">
            <img src="${book.coverImage}" alt="${book.title}" class="book-cover">
            <div class="book-info">
                <h3 class="book-title">${book.title}</h3>
                <p class="book-author">by ${book.author}</p>
                <span class="book-category">${book.category}</span>
                ${premiumBadge}
                <div class="book-stats">
                    <span>❤️ ${book.likes}</span>
                    <span>💬 ${book.comments?.length || 0}</span>
                    <span>⭐ ${book.rating}</span>
                </div>
                <div class="book-actions">
                    <button class="action-btn" onclick="event.stopPropagation(); likeBook('${book.id}')">Like</button>
                    <button class="action-btn" onclick="event.stopPropagation(); addToFavorites('${book.id}')">Save</button>
                    <button class="action-btn" onclick="event.stopPropagation(); shareBook('${book.id}')">Share</button>
                </div>
            </div>
        </div>
    `;
}

function viewBook(bookId) {
    localStorage.setItem('selectedBookId', bookId);
    window.location.href = 'book-detail.html';
}

async function likeBook(bookId) {
    if (!currentUser) {
        alert('Please sign in to like books');
        return;
    }
    
    try {
        const bookRef = doc(db, "books", bookId);
        await updateDoc(bookRef, {
            likes: increment(1)
        });
        loadFeaturedBooks();
        alert('Book liked!');
    } catch (error) {
        console.error("Error liking book:", error);
    }
}

async function addToFavorites(bookId) {
    if (!currentUser) {
        alert('Please sign in to save favorites');
        return;
    }
    
    try {
        const userRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userRef);
        const userData = userSnap.data();
        
        if (userData.favorites.includes(bookId)) {
            await updateDoc(userRef, {
                favorites: arrayRemove(bookId)
            });
            alert('Removed from favorites');
        } else {
            await updateDoc(userRef, {
                favorites: arrayUnion(bookId)
            });
            alert('Added to favorites!');
        }
    } catch (error) {
        console.error("Error updating favorites:", error);
    }
}

async function shareBook(bookId) {
    try {
        const bookRef = doc(db, "books", bookId);
        await updateDoc(bookRef, {
            shares: increment(1)
        });
        
        const bookSnap = await getDoc(bookRef);
        const book = bookSnap.data();
        
        const shareText = `Check out "${book.title}" by ${book.author} on E-Library!`;
        if (navigator.share) {
            navigator.share({
                title: book.title,
                text: shareText,
                url: window.location.href
            });
        } else {
            alert('Share: ' + shareText);
        }
    } catch (error) {
        console.error("Error sharing book:", error);
    }
}

function increment(n) {
    return { __type: 'increment', value: n };
}

function performSearch() {
    const searchInput = document.getElementById('searchInput').value.trim();
    const searchCategory = document.getElementById('searchCategory').value;

    const params = new URLSearchParams();

    if (searchInput) {
        params.set('q', searchInput);
    }

    if (searchCategory !== 'all') {
        params.set('cat', searchCategory);
    }

    window.location.href = 'categories.html?' + params.toString();
}
function browseAll() {
    window.location.href = 'categories.html?cat=all';
}

function goToCategories() {
    window.location.href = 'categories.html';
}

function goToAuthors() {
    window.location.href = 'authors.html';
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
};

window.showLogin = showLogin;
window.showSignup = showSignup;
window.closeModal = closeModal;
window.login = login;
window.signup = signup;
window.logout = logout;
window.acceptPrivacy = acceptPrivacy;
window.performSearch = performSearch;
window.browseAll = browseAll;
window.goToCategories = goToCategories;
window.goToAuthors = goToAuthors;
window.viewBook = viewBook;
window.likeBook = likeBook;
window.addToFavorites = addToFavorites;
window.shareBook = shareBook;
window.signInWithGoogle = signInWithGoogle;
window.goToAdminLogin = goToAdminLogin;
window.showEmailLogin = showEmailLogin;
window.showLoginOptions = showLoginOptions;
window.showEmailSignup = showEmailSignup;
window.showSignupOptions = showSignupOptions;

async function signInWithGoogle() {
    try {
        const result = await signInWithPopup(auth, googleProvider);
        const user = result.user;
        
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (!userDoc.exists()) {
            await setDoc(doc(db, "users", user.uid), {
                name: user.displayName || "User",
                email: user.email,
                isPremium: false,
                favorites: [],
                readingHistory: [],
                createdAt: new Date()
            });
        }
        
        currentUser = user;
        closeModal('loginModal');
        closeModal('signupModal');
        checkAuthStatus();
        alert('Welcome, ' + (user.displayName || user.email) + '!');
        location.reload();
    } catch (error) {
        if (error.code === 'auth/popup-closed-by-user') {
            return;
        }
        alert('Google sign-in failed: ' + error.message);
    }
}

function goToAdminLogin() {
    closeModal('loginModal');
    window.location.href = 'admin-dashboard.html';
}

function showEmailLogin() {
    document.getElementById('loginOptions').style.display = 'none';
    document.getElementById('emailLoginForm').style.display = 'block';
}

function showLoginOptions() {
    document.getElementById('loginOptions').style.display = 'block';
    document.getElementById('emailLoginForm').style.display = 'none';
    document.getElementById('loginEmail').value = '';
    document.getElementById('loginPassword').value = '';
}

function showEmailSignup() {
    document.getElementById('signupOptions').style.display = 'none';
    document.getElementById('emailSignupForm').style.display = 'block';
}

function showSignupOptions() {
    document.getElementById('signupOptions').style.display = 'block';
    document.getElementById('emailSignupForm').style.display = 'none';
    document.getElementById('signupName').value = '';
    document.getElementById('signupEmail').value = '';
    document.getElementById('signupPassword').value = '';
}
