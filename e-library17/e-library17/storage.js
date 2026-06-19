// Free Storage Service using IMGBB (images) and Supabase Storage (PDFs)
// This script should be included before admin.js

const IMGBB_API_KEY = '3d490ec953f1f2cf58e877ebc6a4ebd8';

const SUPABASE_URL = 'https://voxbiswnebtskapgpgvt.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_IdMMg8oAQW035fuj1auu7g_yQf0jM_b';

const Storage = {
    // Upload image to IMGBB
    async uploadImage(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = async () => {
                try {
                    const formData = new FormData();
                    formData.append('image', reader.result.split(',')[1]);
                    formData.append('key', IMGBB_API_KEY);

                    const response = await fetch('https://api.imgbb.com/1/upload', {
                        method: 'POST',
                        body: formData
                    });

                    const data = await response.json();
                    
                    if (data.success) {
                        resolve({
                            url: data.data.url,
                            thumbnail: data.data.thumb?.url || data.data.url,
                            deleteUrl: data.data.delete_url
                        });
                    } else {
                        reject(new Error('IMGBB upload failed'));
                    }
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = () => reject(new Error('File read error'));
        });
    },

    // Upload PDF to Supabase Storage
    async uploadPdf(file) {
        try {
            console.log('Starting PDF upload to Supabase Storage...');
            console.log('File:', file.name, 'Size:', file.size);

            const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
            const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

            const fileName = `${Date.now()}_${file.name}`;
            
            const { data, error } = await supabase.storage
                .from('Pdfstoring')
                .upload(fileName, file, {
                    cacheControl: '3600',
                    upsert: false
                });

            if (error) {
                console.error('Supabase upload error:', error);
                throw error;
            }

            console.log('Supabase upload success:', data);

            const { data: urlData } = supabase.storage
                .from('Pdfstoring')
                .getPublicUrl(fileName);

            const downloadURL = urlData.publicUrl;
            console.log('Public URL:', downloadURL);
            
            return {
                downloadPage: downloadURL,
                directLink: downloadURL,
                name: file.name,
                size: file.size
            };
        } catch (error) {
            console.error('Supabase Storage upload error:', error);
            throw error;
        }
    },
    
    // Get direct URL for viewing
    getDirectPdfUrl(url) {
        if (!url) return null;
        return url;
    },
    
    // Create Google Docs viewer URL for a PDF
    getGoogleViewerUrl(pdfUrl) {
        if (!pdfUrl) return null;
        return `https://docs.google.com/gview?url=${encodeURIComponent(pdfUrl)}&embedded=true`;
    },

    // Upload from URL (for cover images)
    async uploadImageFromUrl(url) {
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const filename = url.split('/').pop() || 'image.jpg';
            const file = new File([blob], filename, { type: blob.type });
            return await this.uploadImage(file);
        } catch (error) {
            throw error;
        }
    },

    // Download PDF
    downloadPdf(url, filename) {
        const link = document.createElement('a');
        link.href = url;
        link.download = filename || url.split('/').pop();
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    },

    // Open PDF in new tab
    openPdf(url) {
        window.open(url, '_blank');
    },

    // Format file size
    formatSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
};

window.Storage = Storage;
