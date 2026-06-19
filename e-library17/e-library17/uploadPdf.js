import { ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-storage.js";
import { doc, updateDoc } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";
import { storage, db } from "./firebase.js";

export async function uploadPdf(file, bookId) {
    if (!file || file.type !== 'application/pdf') {
        throw new Error('Please select a valid PDF file');
    }
    
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
        throw new Error('File size must be less than 50MB');
    }
    
    const fileName = `${Date.now()}_${file.name}`;
    const storageRef = ref(storage, `pdfs/${bookId}/${fileName}`);
    
    try {
        const snapshot = await uploadBytes(storageRef, file);
        const downloadUrl = await getDownloadURL(snapshot.ref);
        
        const bookRef = doc(db, "books", bookId);
        await updateDoc(bookRef, {
            pdfUrl: downloadUrl,
            pdfFileName: fileName,
            pdfUploadDate: new Date()
        });
        
        return downloadUrl;
    } catch (error) {
        console.error("Error uploading PDF:", error);
        throw error;
    }
}

export async function deletePdf(pdfUrl) {
    if (!pdfUrl) return;
    
    try {
        const fileRef = ref(storage, pdfUrl);
        await deleteObject(fileRef);
    } catch (error) {
        console.error("Error deleting PDF:", error);
    }
}

export function getPdfUrl(bookData) {
    return bookData.pdfUrl || '';
}

export function isPdfAvailable(bookData) {
    return !!bookData.pdfUrl;
}
