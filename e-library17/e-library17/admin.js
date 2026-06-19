import { collection, doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, query, orderBy, increment } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";
import { db } from "./firebase.js";

const ADMIN_EMAIL = "admin@elibrary.com";
const ADMIN_PASSWORD = "admin123";

let isAuthenticated = false;
let editingBookId = null;

function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    document.querySelectorAll('.nav-item').forEach(link => {
        link.classList.remove('active');
    });
    
    document.getElementById(sectionId).classList.add('active');
    
    const navItem = document.querySelector(`.nav-item[onclick="showSection('${sectionId}')"]`);
    if (navItem) {
        navItem.classList.add('active');
    }
    
    loadSectionData(sectionId);
}

async function loadSectionData(sectionId) {
    switch(sectionId) {
        case 'dashboard':
            await loadDashboardData();
            break;
        case 'books':
            await loadBooksTable();
            break;
        case 'users':
            await loadUsersTable();
            break;
        case 'premium':
            await loadPremiumTable();
            break;
        case 'transactions':
            await loadTransactionsTable();
            break;
        case 'analytics':
            await loadAnalytics();
            break;
    }
}

function adminLogout() {
    sessionStorage.removeItem('elibrary_admin_session');
    document.getElementById('loginSection').style.display = 'flex';
    document.getElementById('dashboardSection').style.display = 'none';
}

async function loadDashboardData() {
    try {
        const booksSnapshot = await getDocs(collection(db, "books"));
        const usersSnapshot = await getDocs(collection(db, "users"));
        const transactionsSnapshot = await getDocs(collection(db, "transactions"));
        
        const books = booksSnapshot.docs;
        const users = usersSnapshot.docs;
        const transactions = transactionsSnapshot.docs;
        
        document.getElementById('totalBooks').textContent = books.length;
        document.getElementById('totalUsers').textContent = users.length;
        
        const premiumUsers = users.filter(u => u.data().isPremium);
        document.getElementById('premiumUsers').textContent = premiumUsers.length;
        
        let totalRevenue = 0;
        transactions.forEach(t => {
            totalRevenue += t.data().amount || 0;
        });
        document.getElementById('totalRevenue').textContent = '₹' + totalRevenue;
        
        loadPopularBooks();
    } catch (error) {
        console.error("Error loading dashboard:", error);
        document.getElementById('totalBooks').textContent = '-';
        document.getElementById('totalUsers').textContent = '-';
        document.getElementById('premiumUsers').textContent = '-';
    }
}

async function loadPopularBooks() {
    const popularList = document.getElementById('popularBooks');
    if (!popularList) return;
    
    try {
        const booksSnapshot = await getDocs(collection(db, "books"));
        const books = booksSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        if (books.length === 0) {
            popularList.innerHTML = '<p style="text-align: center; padding: 20px; opacity: 0.6;">No books yet. Click "Add Sample Books" to get started.</p>';
            return;
        }
        
        const sortedBooks = books.sort((a, b) => (b.likes || 0) - (a.likes || 0)).slice(0, 5);
        
        popularList.innerHTML = sortedBooks.map(book => `
            <div class="popular-item">
                <div class="popular-item-info">
                    <strong>${book.title}</strong>
                    <br><small>by ${book.author}</small>
                </div>
                <div class="popular-item-stats">
                    <div>❤️ ${book.likes || 0}</div>
                    <div>⭐ ${book.rating || 0}</div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error("Error loading popular books:", error);
        popularList.innerHTML = '<p style="text-align: center; padding: 20px; color: #e74c3c;">Error loading books</p>';
    }
}

async function loadBooksTable() {
    const tbody = document.getElementById('booksTableBody');
    
    try {
        const booksSnapshot = await getDocs(collection(db, "books"));
        const books = booksSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        if (books.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; padding: 20px;">No books found. Click "Add Sample Books" to get started.</td></tr>';
            return;
        }
        
        tbody.innerHTML = books.map(book => `
            <tr>
                <td><img src="${book.coverImage || 'https://via.placeholder.com/50'}" style="width: 40px; height: 50px; object-fit: cover; border-radius: 4px;" alt="${book.title}"></td>
                <td><strong>${book.title}</strong></td>
                <td>${book.author}</td>
                <td><span class="category-badge">${book.category}</span></td>
                <td>${book.likes || 0}</td>
                <td>⭐ ${book.rating || 0}</td>
                <td>${book.isPremium ? '<span class="premium-badge">Premium</span>' : '<span style="color: #666;">Free</span>'}</td>
                <td>${book.pdfUrl ? '<a href="' + book.pdfUrl + '" target="_blank" style="color: #27ae60; text-decoration: none; font-size: 12px;">📄 View</a>' : '<span style="color: #999; font-size: 12px;">No PDF</span>'}</td>
                <td>
                    <button class="btn-edit" onclick="editBook('${book.id}')">Edit</button>
                    <button class="btn-delete" onclick="deleteBook('${book.id}')">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error("Error loading books:", error);
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: red;">Error loading books</td></tr>';
    }
}

function showUploadModal() {
    editingBookId = null;
    document.getElementById('uploadModal').style.display = 'block';
    document.getElementById('modalTitle').textContent = 'Upload New Book';
    document.getElementById('uploadForm').reset();
    document.getElementById('uploadProgress').style.display = 'none';
    document.getElementById('coverPreview').style.display = 'none';
}

// Image preview handler
document.addEventListener('DOMContentLoaded', function() {
    const coverFileInput = document.getElementById('bookCoverFile');
    const coverPreview = document.getElementById('coverPreview');
    const coverPreviewImg = document.getElementById('coverPreviewImg');
    const coverUrlInput = document.getElementById('bookCoverUrl');
    
    if (coverFileInput) {
        coverFileInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    coverPreviewImg.src = event.target.result;
                    coverPreview.style.display = 'block';
                };
                reader.readAsDataURL(file);
            } else {
                coverPreview.style.display = 'none';
            }
        });
    }
    
    if (coverUrlInput) {
        coverUrlInput.addEventListener('input', function(e) {
            const url = e.target.value;
            if (url) {
                coverPreviewImg.src = url;
                coverPreview.style.display = 'block';
            } else {
                coverPreview.style.display = 'none';
            }
        });
    }
});

async function uploadBook(event) {
    event.preventDefault();
    
    const title = document.getElementById('bookTitle').value;
    const author = document.getElementById('bookAuthor').value;
    const description = document.getElementById('bookDescription').value;
    const category = document.getElementById('bookCategory').value;
    const isPremium = document.getElementById('bookPremium').value === 'true';
    const coverFile = document.getElementById('bookCoverFile').files[0];
    const pdfFile = document.getElementById('bookPdf').files[0];
    const coverUrl = document.getElementById('bookCoverUrl').value;
    
    const progressDiv = document.getElementById('uploadProgress');
    progressDiv.style.display = 'block';
    progressDiv.innerHTML = 'Preparing upload...';
    
    try {
        let coverImageUrl = '';
        let pdfUrl = '';
        
        // Upload cover image (file upload takes priority)
        if (coverFile) {
            progressDiv.innerHTML = '📷 Uploading cover image to IMGBB...';
            try {
                const imageResult = await window.Storage.uploadImage(coverFile);
                coverImageUrl = imageResult.url;
            } catch (imgError) {
                console.error('Image upload failed:', imgError);
                progressDiv.innerHTML = '⚠️ Image upload failed, using URL...';
                if (coverUrl) {
                    coverImageUrl = coverUrl;
                } else {
                    coverImageUrl = `https://via.placeholder.com/250x350/654321/FFFFFF?text=${encodeURIComponent(title)}`;
                }
            }
        } else if (coverUrl) {
            progressDiv.innerHTML = '📷 Processing cover URL...';
            // If it's already a direct image URL, use it directly
            if (coverUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i) || coverUrl.startsWith('http')) {
                coverImageUrl = coverUrl;
            } else {
                coverImageUrl = coverUrl;
            }
        }
        
        if (!coverImageUrl) {
            coverImageUrl = `https://via.placeholder.com/250x350/654321/FFFFFF?text=${encodeURIComponent(title)}`;
        }
        
        // Upload PDF
        const bookId = editingBookId || `book_${Date.now()}`;
        
        if (pdfFile) {
            progressDiv.innerHTML = '📄 Uploading PDF to Supabase Storage...';
            console.log('Uploading PDF file:', pdfFile.name, pdfFile.size);
            try {
                const pdfResult = await window.Storage.uploadPdf(pdfFile);
                console.log('PDF upload result:', pdfResult);
                
                if (pdfResult && pdfResult.directLink) {
                    pdfUrl = pdfResult.directLink;
                } else if (pdfResult && pdfResult.downloadPage) {
                    pdfUrl = pdfResult.downloadPage;
                } else {
                    throw new Error('No URL returned from Supabase Storage');
                }
                
                console.log('PDF URL set to:', pdfUrl);
                
                if (!pdfUrl || pdfUrl.length < 10) {
                    throw new Error('Invalid PDF URL returned');
                }
                
                progressDiv.innerHTML = '✅ PDF uploaded successfully!';
            } catch (pdfError) {
                console.error('PDF upload failed:', pdfError);
                progressDiv.innerHTML = '<span style="color: orange;">⚠️ PDF upload failed: ' + pdfError.message + '. You can still save the book without PDF.</span>';
                pdfUrl = '';
                // Don't return - continue to save book without PDF
            }
        }
        
        // Get existing book data if editing
        let existingData = {};
        if (editingBookId) {
            const existingDoc = await getDoc(doc(db, "books", editingBookId));
            if (existingDoc.exists()) {
                existingData = existingDoc.data();
            }
        }
        
        const bookData = {
            title,
            author,
            description,
            category,
            isPremium,
            coverImage: coverImageUrl || existingData.coverImage || '',
            pdfUrl: pdfUrl || existingData.pdfUrl || '',
            likes: existingData.likes || 0,
            comments: existingData.comments || [],
            shares: existingData.shares || 0,
            followers: existingData.followers || 0,
            rating: existingData.rating || 4.0,
            uploadDate: existingData.uploadDate || new Date(),
            viewCount: existingData.viewCount || 0
        };
        
        progressDiv.innerHTML = '💾 Saving to database...';
        await setDoc(doc(db, "books", bookId), bookData);
        
        progressDiv.innerHTML = '<span style="color: green;">✅ Upload complete!</span>';
        
        setTimeout(() => {
            closeModal('uploadModal');
            alert(editingBookId ? 'Book updated successfully!' : 'Book uploaded successfully!');
            loadBooksTable();
            loadDashboardData();
        }, 500);
        
    } catch (error) {
        console.error("Error uploading book:", error);
        progressDiv.innerHTML = '<span style="color: red;">❌ Error: ' + error.message + '</span>';
        alert('Upload failed: ' + error.message);
    }
}

async function editBook(bookId) {
    try {
        const bookDoc = await getDoc(doc(db, "books", bookId));
        if (bookDoc.exists()) {
            const book = bookDoc.data();
            editingBookId = bookId;
            
            document.getElementById('bookTitle').value = book.title || '';
            document.getElementById('bookAuthor').value = book.author || '';
            document.getElementById('bookDescription').value = book.description || '';
            document.getElementById('bookCategory').value = book.category || 'fiction';
            document.getElementById('bookPremium').value = book.isPremium ? 'true' : 'false';
            document.getElementById('bookCoverUrl').value = book.coverImage || '';
            
            document.getElementById('modalTitle').textContent = 'Edit Book';
            document.getElementById('uploadModal').style.display = 'block';
            document.getElementById('uploadProgress').style.display = 'none';
        }
    } catch (error) {
        console.error("Error loading book:", error);
    }
}

async function deleteBook(bookId) {
    if (!confirm('Are you sure you want to delete this book?')) return;
    
    try {
        await deleteDoc(doc(db, "books", bookId));
        alert('Book deleted successfully!');
        loadBooksTable();
        loadDashboardData();
    } catch (error) {
        console.error("Error deleting book:", error);
        alert('Error deleting book: ' + error.message);
    }
}

async function filterBooks() {
    const searchTerm = document.getElementById('bookSearch').value.toLowerCase();
    const category = document.getElementById('categoryFilter').value;
    const tbody = document.getElementById('booksTableBody');
    
    try {
        let booksQuery = collection(db, "books");
        
        if (category !== 'all') {
            booksQuery = query(booksQuery, where("category", "==", category));
        }
        
        const booksSnapshot = await getDocs(booksQuery);
        let books = booksSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        if (searchTerm) {
            books = books.filter(book => 
                book.title.toLowerCase().includes(searchTerm) ||
                book.author.toLowerCase().includes(searchTerm)
            );
        }
        
        if (books.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; padding: 20px;">No books found</td></tr>';
            return;
        }
        
        tbody.innerHTML = books.map(book => `
            <tr>
                <td><img src="${book.coverImage || 'https://via.placeholder.com/50'}" style="width: 40px; height: 50px; object-fit: cover; border-radius: 4px;" alt="${book.title}"></td>
                <td><strong>${book.title}</strong></td>
                <td>${book.author}</td>
                <td><span class="category-badge">${book.category}</span></td>
                <td>${book.likes || 0}</td>
                <td>⭐ ${book.rating || 0}</td>
                <td>${book.isPremium ? '<span class="premium-badge">Premium</span>' : '<span style="color: #666;">Free</span>'}</td>
                <td>${book.pdfUrl ? '<a href="' + book.pdfUrl + '" target="_blank" style="color: #27ae60; text-decoration: none; font-size: 12px;">📄 View</a>' : '<span style="color: #999; font-size: 12px;">No PDF</span>'}</td>
                <td>
                    <button class="btn-edit" onclick="editBook('${book.id}')">Edit</button>
                    <button class="btn-delete" onclick="deleteBook('${book.id}')">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error("Error filtering books:", error);
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: red;">Error filtering books</td></tr>';
    }
}

async function loadUsersTable() {
    const tbody = document.getElementById('usersTableBody');
    
    try {
        const usersSnapshot = await getDocs(collection(db, "users"));
        const users = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        if (users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No users found</td></tr>';
            return;
        }
        
        tbody.innerHTML = users.map(user => {
            const joinDate = user.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A';
            return `
                <tr>
                    <td>${user.id.slice(0, 8)}...</td>
                    <td><strong>${user.name}</strong></td>
                    <td>${user.email}</td>
                    <td>${user.isPremium ? '<span class="premium-badge-table">Premium ✓</span>' : 'Free'}</td>
                    <td>${joinDate}</td>
                    <td class="action-buttons">
                        <button class="btn-view" onclick="viewUserDetails('${user.id}')">View</button>
                    </td>
                </tr>
            `;
        }).join('');
    } catch (error) {
        console.error("Error loading users:", error);
    }
}

async function viewUserDetails(userId) {
    try {
        const userDoc = await getDoc(doc(db, "users", userId));
        if (userDoc.exists()) {
            const user = userDoc.data();
            alert(`User Details:\n\nName: ${user.name}\nEmail: ${user.email}\nPremium: ${user.isPremium ? 'Yes' : 'No'}\nFavorites: ${user.favorites?.length || 0} books\nReading History: ${user.readingHistory?.length || 0} books`);
        }
    } catch (error) {
        console.error("Error loading user:", error);
    }
}

async function loadPremiumTable() {
    const tbody = document.getElementById('premiumTableBody');
    
    try {
        const usersSnapshot = await getDocs(collection(db, "users"));
        const premiumUsers = usersSnapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .filter(u => u.isPremium);
        
        if (premiumUsers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No premium members found</td></tr>';
            return;
        }
        
        tbody.innerHTML = premiumUsers.map(user => {
            const startDate = user.premiumStartDate?.toDate?.()?.toLocaleDateString() || 'N/A';
            const expiryDate = user.premiumExpiryDate?.toDate?.()?.toLocaleDateString() || 'N/A';
            const isActive = user.premiumExpiryDate?.toDate?.() > new Date();
            
            return `
                <tr>
                    <td><strong>${user.name}</strong></td>
                    <td>${user.email}</td>
                    <td><span class="book-category">${user.premiumPlan || 'Monthly'}</span></td>
                    <td>${startDate}</td>
                    <td>${expiryDate}</td>
                    <td><span class="status-badge ${isActive ? 'status-active' : 'status-expired'}">${isActive ? 'Active' : 'Expired'}</span></td>
                </tr>
            `;
        }).join('');
    } catch (error) {
        console.error("Error loading premium users:", error);
    }
}

async function loadTransactionsTable() {
    const tbody = document.getElementById('transactionsTableBody');
    
    try {
        const transactionsSnapshot = await getDocs(collection(db, "transactions"));
        const transactions = transactionsSnapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .reverse();
        
        if (transactions.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No transactions found</td></tr>';
            return;
        }
        
        tbody.innerHTML = transactions.map(t => {
            const date = t.date?.toDate?.()?.toLocaleDateString() || 'N/A';
            return `
                <tr>
                    <td>${t.id.slice(0, 8)}...</td>
                    <td><strong>${t.userName || 'Unknown'}</strong></td>
                    <td>${t.planName}</td>
                    <td style="font-weight: 700; color: var(--primary);">₹${t.amount}</td>
                    <td>${date}</td>
                    <td><span class="status-badge status-completed">${t.status}</span></td>
                </tr>
            `;
        }).join('');
    } catch (error) {
        console.error("Error loading transactions:", error);
    }
}

async function loadAnalytics() {
    const categoryStatsDiv = document.getElementById('categoryStats');
    
    try {
        const booksSnapshot = await getDocs(collection(db, "books"));
        const books = booksSnapshot.docs.map(doc => doc.data());
        
        const categoryStats = {};
        books.forEach(book => {
            if (!categoryStats[book.category]) {
                categoryStats[book.category] = 0;
            }
            categoryStats[book.category]++;
        });
        
        categoryStatsDiv.innerHTML = Object.entries(categoryStats)
            .sort((a, b) => b[1] - a[1])
            .map(([category, count]) => `
                <div class="category-stat-item">
                    <span style="text-transform: capitalize; font-weight: 600;">${category}</span>
                    <span style="font-weight: 700; color: var(--primary);">${count} books</span>
                </div>
            `).join('');
    } catch (error) {
        console.error("Error loading analytics:", error);
    }
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
    editingBookId = null;
}

async function addSampleBooks() {
    if (!confirm('This will add sample books to the database. Continue?')) return;
    
    const sampleBooks = [
        {
            title: 'The Great Gatsby',
            author: 'F. Scott Fitzgerald',
            category: 'fiction',
            description: 'A classic American novel set in the Jazz Age, exploring themes of wealth, love, and the American Dream. Set in the summer of 1922, the story follows the mysteriously wealthy Jay Gatsby and his obsession with Daisy Buchanan.',
            coverImage: 'https://upload.wikimedia.org/wikipedia/commons/7/7a/The_Great_Gatsby_Cover_1925_Retouched.jpg',
            pdfUrl: 'https://www.gutenberg.org/cache/epub/64301/pg64301-images.pdf',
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
            title: 'Pride and Prejudice',
            author: 'Jane Austen',
            category: 'romance',
            description: 'A timeless tale of love and society in Regency-era England. The story follows the main character Elizabeth Bennet as she deals with issues of manners, morality, and marriage.',
            coverImage: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/17/PrideAndPrejudice1898.gif/440px-PrideAndPrejudice1898.gif',
            pdfUrl: 'https://www.gutenberg.org/cache/epub/42671/pg42671-images.pdf',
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
            title: 'Alice\'s Adventures in Wonderland',
            author: 'Lewis Carroll',
            category: 'fiction',
            description: 'Follow young Alice down the rabbit hole into a whimsical world of talking animals, mad tea parties, and impossible transformations.',
            coverImage: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/31/Alice%E2%80%99s_Adventures_in_Wonderland_-_80th_edition.jpg/440px-Alice%E2%80%99s_Adventures_in_Wonderland_-_80th_edition.jpg',
            pdfUrl: 'https://www.gutenberg.org/cache/epub/11/pg11-images.pdf',
            likes: 312,
            comments: [],
            shares: 189,
            followers: 267,
            rating: 4.7,
            isPremium: false,
            uploadDate: new Date(),
            viewCount: 0
        },
        {
            title: 'The Adventures of Sherlock Holmes',
            author: 'Arthur Conan Doyle',
            category: 'fiction',
            description: 'A collection of twelve short stories featuring the world\'s most famous detective. Each mystery showcases Holmes\'s brilliant deductive reasoning.',
            coverImage: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/K Sidney_Adam patron001.jpg/440px-K_Sidney_Adam_patron001.jpg',
            pdfUrl: 'https://www.gutenberg.org/cache/epub/48320/pg48320-images.pdf',
            likes: 267,
            comments: [],
            shares: 134,
            followers: 198,
            rating: 4.6,
            isPremium: true,
            uploadDate: new Date(),
            viewCount: 0
        },
        {
            title: 'The Origin of Species',
            author: 'Charles Darwin',
            category: 'science',
            description: 'Darwin\'s groundbreaking work that introduced the theory of evolution by natural selection, changing our understanding of life on Earth.',
            coverImage: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/Origin_of_Species_title_page.jpg/440px-Origin_of_Species_title_page.jpg',
            pdfUrl: 'https://www.gutenberg.org/cache/epub/2009/pg2009-images.pdf',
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
            title: 'A Tale of Two Cities',
            author: 'Charles Dickens',
            category: 'fiction',
            description: 'A historical novel set during the French Revolution, following the lives of characters in London and Paris during one of the most turbulent periods in European history.',
            coverImage: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/A_Tale_of_Two_Cities_cover.jpg/440px-A_Tale_of_Two_Cities_cover.jpg',
            pdfUrl: 'https://www.gutenberg.org/cache/epub/98/pg98-images.pdf',
            likes: 289,
            comments: [],
            shares: 145,
            followers: 178,
            rating: 4.5,
            isPremium: false,
            uploadDate: new Date(),
            viewCount: 0
        },
        {
            title: 'Think and Grow Rich',
            author: 'Napoleon Hill',
            category: 'non-fiction',
            description: 'The landmark book that has helped millions around the world achieve their goals and reach their dreams. Based on interviews with successful people.',
            coverImage: 'https://m.media-amazon.com/images/I/71V1cgLOZdL._SL1500_.jpg',
            pdfUrl: 'https://www.gutenberg.org/cache/epub/29908/pg29908-images.pdf',
            likes: 445,
            comments: [],
            shares: 234,
            followers: 345,
            rating: 4.8,
            isPremium: true,
            uploadDate: new Date(),
            viewCount: 0
        },
        {
            title: 'Introduction to Computer Science',
            author: 'Various Authors',
            category: 'technology',
            description: 'A comprehensive guide to the fundamentals of computer science, programming concepts, and digital technologies.',
            coverImage: 'https://m.media-amazon.com/images/I/71SVDJ0dLvL._SL1500_.jpg',
            pdfUrl: 'https://www.gutenberg.org/cache/epub/19033/pg19033-images.pdf',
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
    
    try {
        for (const book of sampleBooks) {
            await setDoc(doc(collection(db, "books")), book);
        }
        alert('Sample books added successfully!');
        loadBooksTable();
        loadDashboardData();
    } catch (error) {
        console.error("Error adding sample books:", error);
        alert('Error adding sample books: ' + error.message);
    }
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
};

window.adminLogout = adminLogout;
window.showSection = showSection;
window.showUploadModal = showUploadModal;
window.uploadBook = uploadBook;
window.editBook = editBook;
window.deleteBook = deleteBook;
window.filterBooks = filterBooks;
window.closeModal = closeModal;
window.viewUserDetails = viewUserDetails;
window.addSampleBooks = addSampleBooks;
