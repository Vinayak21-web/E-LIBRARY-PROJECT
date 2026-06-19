# E-Library - Complete Digital Library Management System

A full-featured e-library website with user authentication, premium subscriptions, admin dashboard, and comprehensive book management.

## 🌟 Features

### User Features
- **Authentication System**: Sign up, sign in, and secure logout
- **Book Browsing**: Search by title, author, or category
- **Categories**: Fiction, Non-Fiction, Science, Technology, History, Romance
- **Social Interactions**: Like, comment, share, and follow books
- **Favorites**: Save books to personal favorites list
- **Top Rated Books**: Discover highly-rated content
- **Premium Membership**: Subscription-based access to exclusive content
- **User Profiles**: Track reading history and preferences

### Premium Features
- Monthly (₹99), Quarterly (₹249), and Yearly (₹799) plans
- Unlimited access to premium books
- Ad-free reading experience
- Offline downloads capability
- Priority customer support
- Early access to new releases
- Premium badge for users
- Payment integration with UPI, Cards, and Net Banking

### Admin Features
- **Comprehensive Dashboard**: Overview of books, users, and revenue
- **Book Management**: Upload, edit, and delete books with cover images
- **User Management**: View and manage all registered users
- **Premium Members**: Track subscriptions and expiry dates
- **Transaction History**: Monitor all payment transactions
- **Analytics**: View statistics and trends
- **Content Control**: Full control over the entire website

### Legal & Compliance
- Privacy Policy page
- Community Guidelines
- Cookie consent banner
- GDPR-compliant data handling

## 🗂️ Project Structure

```
e-library/
├── index.html              # Home page
├── premium.html            # Premium subscription page
├── admin-login.html        # Admin login page
├── admin-dashboard.html    # Admin control panel
├── privacy.html            # Privacy policy
├── guidelines.html         # Community guidelines
├── styles.css              # Main stylesheet
├── premium-styles.css      # Premium page styles
├── admin-styles.css        # Admin dashboard styles
├── app.js                  # Main application logic
├── premium.js              # Premium features & payments
├── admin-login.js          # Admin authentication
├── admin.js                # Admin dashboard functionality
└── README.md               # This file
```

## 🚀 Quick Start

### 1. Setup
Simply open `index.html` in any modern web browser. No server installation required for basic functionality.

### 2. Default Credentials

**Admin Login:**
- Email: `admin@elibrary.com`
- Password: `admin123`

**Test User:**
- Create a new account or use the signup form

## 💾 Data Storage System

This application uses **LocalStorage** for data persistence. Here's how data is stored:

### Storage Keys

```javascript
// User Data
'elibrary_users'              // All registered users
'elibrary_current_user'       // Current logged-in user session

// Content Data
'elibrary_books'              // All books in the library

// Premium & Transactions
'elibrary_transactions'       // Payment transaction records

// Settings
'elibrary_privacy_accepted'   // Privacy banner acceptance
'elibrary_admin_session'      // Admin login session
```

### Data Structures

#### User Object
```javascript
{
  id: "unique-timestamp",
  name: "User Name",
  email: "user@example.com",
  password: "hashed-password",
  isPremium: false,
  premiumPlan: "monthly|quarterly|yearly",
  premiumStartDate: "ISO-date",
  premiumExpiryDate: "ISO-date",
  favorites: ["book-id-1", "book-id-2"],
  readingHistory: []
}
```

#### Book Object
```javascript
{
  id: "unique-timestamp",
  title: "Book Title",
  author: "Author Name",
  category: "fiction|non-fiction|science|technology|history|romance",
  description: "Book description",
  coverImage: "url-to-cover-image",
  isPremium: false,
  likes: 0,
  comments: [],
  shares: 0,
  followers: 0,
  rating: 4.5,
  uploadDate: "ISO-date"
}
```

#### Transaction Object
```javascript
{
  id: "unique-timestamp",
  userId: "user-id",
  planType: "monthly|quarterly|yearly",
  planName: "Plan Name",
  amount: 99,
  date: "ISO-date",
  status: "completed"
}
```

### Managing LocalStorage

#### View All Data (Browser Console)
```javascript
// View all stored data
console.log('Users:', localStorage.getItem('elibrary_users'));
console.log('Books:', localStorage.getItem('elibrary_books'));
console.log('Transactions:', localStorage.getItem('elibrary_transactions'));
```

#### Clear All Data
```javascript
// Clear all E-Library data
localStorage.removeItem('elibrary_users');
localStorage.removeItem('elibrary_books');
localStorage.removeItem('elibrary_transactions');
localStorage.removeItem('elibrary_current_user');
localStorage.removeItem('elibrary_admin_session');
```

#### Export Data
```javascript
// Export all data to JSON file
const data = {
  users: JSON.parse(localStorage.getItem('elibrary_users')),
  books: JSON.parse(localStorage.getItem('elibrary_books')),
  transactions: JSON.parse(localStorage.getItem('elibrary_transactions'))
};
const dataStr = JSON.stringify(data, null, 2);
const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
const exportFileDefaultName = 'elibrary-data.json';
const linkElement = document.createElement('a');
linkElement.setAttribute('href', dataUri);
linkElement.setAttribute('download', exportFileDefaultName);
linkElement.click();
```

## 📁 PDF Storage (Production Environment)

For production deployment with actual PDF storage, you'll need:

### Backend Requirements

#### Option 1: Node.js + Express
```javascript
// server.js
const express = require('express');
const multer = require('multer');
const path = require('path');

const app = express();

// Configure file upload
const storage = multer.diskStorage({
  destination: './uploads/books/',
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files allowed'));
    }
  }
});

// Upload endpoint
app.post('/api/upload-book', upload.single('bookPdf'), (req, res) => {
  res.json({ 
    success: true, 
    filePath: req.file.path,
    fileName: req.file.filename
  });
});

app.listen(3000);
```

#### Option 2: Python + Flask
```python
# app.py
from flask import Flask, request, jsonify
from werkzeug.utils import secure_filename
import os

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = './uploads/books'
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max

@app.route('/api/upload-book', methods=['POST'])
def upload_book():
    if 'bookPdf' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['bookPdf']
    if file.filename.endswith('.pdf'):
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        return jsonify({'success': True, 'filePath': filepath})
    
    return jsonify({'error': 'Invalid file type'}), 400

if __name__ == '__main__':
    app.run(debug=True)
```

### Database Setup (MySQL/PostgreSQL)

#### Database Schema
```sql
-- Users table
CREATE TABLE users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_premium BOOLEAN DEFAULT FALSE,
    premium_plan VARCHAR(20),
    premium_start_date DATETIME,
    premium_expiry_date DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Books table
CREATE TABLE books (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    description TEXT,
    cover_image VARCHAR(500),
    pdf_file_path VARCHAR(500),
    is_premium BOOLEAN DEFAULT FALSE,
    likes INT DEFAULT 0,
    shares INT DEFAULT 0,
    rating DECIMAL(3,2) DEFAULT 0,
    upload_date DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Transactions table
CREATE TABLE transactions (
    id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50),
    plan_type VARCHAR(20),
    plan_name VARCHAR(50),
    amount DECIMAL(10,2),
    transaction_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) DEFAULT 'completed',
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Favorites table
CREATE TABLE favorites (
    user_id VARCHAR(50),
    book_id VARCHAR(50),
    added_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, book_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (book_id) REFERENCES books(id)
);

-- Comments table
CREATE TABLE comments (
    id VARCHAR(50) PRIMARY KEY,
    book_id VARCHAR(50),
    user_id VARCHAR(50),
    comment_text TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (book_id) REFERENCES books(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### Cloud Storage Integration

#### AWS S3 (Recommended for PDFs)
```javascript
const AWS = require('aws-sdk');
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY,
  secretAccessKey: process.env.AWS_SECRET_KEY
});

async function uploadToS3(file, filename) {
  const params = {
    Bucket: 'elibrary-books',
    Key: `books/${filename}`,
    Body: file,
    ContentType: 'application/pdf'
  };
  
  return await s3.upload(params).promise();
}
```

## 🔐 Security Considerations

### For Production Deployment:

1. **Password Hashing**: Implement bcrypt for password storage
```javascript
const bcrypt = require('bcrypt');
const hashedPassword = await bcrypt.hash(password, 10);
```

2. **HTTPS**: Always use SSL certificates

3. **Environment Variables**: Store sensitive data securely
```bash
DATABASE_URL=your_database_url
JWT_SECRET=your_secret_key
RAZORPAY_KEY=your_payment_key
```

4. **Input Validation**: Sanitize all user inputs

5. **Rate Limiting**: Prevent abuse
```javascript
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use(limiter);
```

## 💳 Payment Integration

### Razorpay Integration (India)

```javascript
// Include Razorpay SDK
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>

// Create order
const options = {
  key: 'YOUR_RAZORPAY_KEY',
  amount: amount * 100, // Amount in paise
  currency: 'INR',
  name: 'E-Library',
  description: 'Premium Subscription',
  handler: function(response) {
    // Payment successful
    console.log(response.razorpay_payment_id);
  }
};

const rzp = new Razorpay(options);
rzp.open();
```

## 📱 Responsive Design

The website is fully responsive and works on:
- Desktop (1920px+)
- Laptop (1024px - 1919px)
- Tablet (768px - 1023px)
- Mobile (320px - 767px)

## 🎨 Customization

### Changing Colors
Edit the CSS variables in `styles.css`:
```css
:root {
    --primary: #8B4513;
    --secondary: #D4AF37;
    --accent: #C19A6B;
    /* ... more colors */
}
```

### Adding New Categories
1. Add to HTML select elements
2. Update `sampleBooks` array in `app.js`
3. Add to filter options in admin dashboard

## 🐛 Troubleshooting

### Data Not Persisting
- Check if LocalStorage is enabled in browser
- Check browser's storage quota (usually 5-10MB)
- Clear browser cache and reload

### Admin Login Issues
- Use exact credentials: `admin@elibrary.com` / `admin123`
- Check browser console for errors

### Books Not Displaying
- Open browser console (F12)
- Check LocalStorage: `localStorage.getItem('elibrary_books')`
- Reload sample data by clearing and refreshing

## 📊 Performance Optimization

### For Large Libraries:
1. Implement pagination (show 20 books per page)
2. Use lazy loading for images
3. Consider IndexedDB instead of LocalStorage for >5MB data
4. Implement virtual scrolling for long lists

## 🌐 Deployment Options

### Option 1: GitHub Pages (Static)
```bash
git init
git add .
git commit -m "Initial commit"
git push origin main
# Enable GitHub Pages in repository settings
```

### Option 2: Netlify
- Drag and drop the folder to Netlify
- Or connect GitHub repository

### Option 3: Vercel
```bash
npm i -g vercel
vercel
```

### Option 4: Traditional Hosting
- Upload all files via FTP
- Ensure index.html is in root directory

## 📞 Support

For issues or questions:
- Email: support@elibrary.com
- Phone: +91 1234567890

## 📄 License

This project is provided as-is for educational and commercial use.

## 🔄 Future Enhancements

Potential features to add:
- Reading progress tracking
- Book recommendations AI
- E-reader interface with PDF viewer
- Social features (friend system)
- Reading challenges and achievements
- Multi-language support
- Mobile apps (iOS/Android)
- Audio books integration
- Author profiles and verification

## 📚 Sample Data

The application comes pre-loaded with 6 sample books across different categories. More books can be added via the admin dashboard.

---

**Built with ❤️ for book lovers everywhere**
