import { auth, db, storage } from "./firebase.js";
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { 
    doc, getDoc, setDoc, updateDoc, getDocs, collection, 
    query, where, arrayUnion, arrayRemove, increment 
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-storage.js";

const API = {
    currentUser: null,
    
    async init() {
        return new Promise((resolve) => {
            onAuthStateChanged(auth, async (user) => {
                if (user) {
                    try {
                        const userDoc = await getDoc(doc(db, "users", user.uid));
                        if (userDoc.exists()) {
                            this.currentUser = {
                                id: user.uid,
                                email: user.email,
                                ...userDoc.data()
                            };
                        } else {
                            this.currentUser = {
                                id: user.uid,
                                email: user.email,
                                name: user.displayName || "User"
                            };
                        }
                    } catch (e) {
                        this.currentUser = {
                            id: user.uid,
                            email: user.email
                        };
                    }
                } else {
                    this.currentUser = null;
                }
                resolve(this.currentUser);
            });
        });
    },
    
    getCurrentUser() {
        return this.currentUser;
    },
    
    async signup(name, email, password) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        await setDoc(doc(db, "users", user.uid), {
            name,
            email,
            isPremium: false,
            favorites: [],
            readingHistory: [],
            createdAt: new Date()
        });
        
        this.currentUser = {
            id: user.uid,
            name,
            email,
            isPremium: false
        };
        
        return this.currentUser;
    },
    
    async login(email, password) {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
            this.currentUser = {
                id: user.uid,
                email: user.email,
                ...userDoc.data()
            };
        } else {
            this.currentUser = {
                id: user.uid,
                email: user.email
            };
        }
        
        return this.currentUser;
    },
    
    async logout() {
        await signOut(auth);
        this.currentUser = null;
    },
    
    async getBooks(category = 'all') {
        try {
            let q = collection(db, "books");
            if (category && category !== 'all') {
                q = query(collection(db, "books"), where("category", "==", category));
            }
            
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error("Error getting books:", error);
            return [];
        }
    },
    
    async getBook(bookId) {
        const docRef = doc(db, "books", bookId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() };
        }
        return null;
    },
    
    async likeBook(bookId) {
        if (!this.currentUser) throw new Error("Not logged in");
        
        const bookRef = doc(db, "books", bookId);
        await updateDoc(bookRef, {
            likes: increment(1)
        });
    },
    
    async addFavorite(bookId) {
        if (!this.currentUser) throw new Error("Not logged in");
        
        const userRef = doc(db, "users", this.currentUser.id);
        await updateDoc(userRef, {
            favorites: arrayUnion(bookId)
        });
        
        this.currentUser.favorites = [...(this.currentUser.favorites || []), bookId];
    },
    
    async removeFavorite(bookId) {
        if (!this.currentUser) throw new Error("Not logged in");
        
        const userRef = doc(db, "users", this.currentUser.id);
        await updateDoc(userRef, {
            favorites: arrayRemove(bookId)
        });
        
        this.currentUser.favorites = (this.currentUser.favorites || []).filter(id => id !== bookId);
    },
    
    async getFavorites() {
        if (!this.currentUser) throw new Error("Not logged in");
        
        const userDoc = await getDoc(doc(db, "users", this.currentUser.id));
        const favoriteIds = userDoc.data()?.favorites || [];
        
        const books = [];
        for (const bookId of favoriteIds) {
            const book = await this.getBook(bookId);
            if (book) books.push(book);
        }
        
        return books;
    },
    
    async searchBooks(searchTerm, category) {
        let books = await this.getBooks(category === 'all' ? null : category);
        
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            books = books.filter(book => 
                book.title.toLowerCase().includes(term) ||
                book.author.toLowerCase().includes(term) ||
                book.description.toLowerCase().includes(term)
            );
        }
        
        return books;
    },
    
    async getTopRated() {
        const snapshot = await getDocs(collection(db, "books"));
        const books = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        return books.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    },
    
    async subscribePremium(planName, amount, paymentData) {
        if (!this.currentUser) throw new Error("Not logged in");
        
        if (!paymentData || !paymentData.razorpay_payment_id) {
            throw new Error("Payment verification failed");
        }
        
        const userRef = doc(db, "users", this.currentUser.id);
        const expiryDate = new Date();
        
        if (planName === 'monthly') expiryDate.setMonth(expiryDate.getMonth() + 1);
        else if (planName === 'quarterly') expiryDate.setMonth(expiryDate.getMonth() + 3);
        else if (planName === 'yearly') expiryDate.setFullYear(expiryDate.getFullYear() + 1);
        
        await updateDoc(userRef, {
            isPremium: true,
            premiumPlan: planName,
            premiumStartDate: new Date(),
            premiumExpiryDate: expiryDate
        });
        
        await setDoc(doc(collection(db, "transactions")), {
            userId: this.currentUser.id,
            userName: this.currentUser.name,
            planName,
            amount,
            razorpayOrderId: paymentData.razorpay_order_id,
            razorpayPaymentId: paymentData.razorpay_payment_id,
            status: 'completed',
            date: new Date()
        });
        
        this.currentUser.isPremium = true;
        this.currentUser.premiumExpiryDate = expiryDate;
    }
};

window.API = API;
export default API;
