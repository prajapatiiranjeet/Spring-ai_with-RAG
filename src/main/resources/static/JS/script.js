// ===== DOM ELEMENTS =====
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const uploadStatus = document.getElementById('uploadStatus');
const uploadSpinner = document.getElementById('uploadSpinner');
const fileNameDisplay = document.getElementById('fileNameDisplay');
const dropZone = document.getElementById('dropZone');
const questionInput = document.getElementById('questionInput');
const askBtn = document.getElementById('askBtn');
const askSpinner = document.getElementById('askSpinner');
const answerBox = document.getElementById('answerBox');
const answerContent = document.getElementById('answerContent');
const charCount = document.getElementById('charCount');
const toast = document.getElementById('toast');

let fileSelected = false;

// ===== TOAST NOTIFICATION =====
function showToast(message, type = 'info') {
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ===== NOTIFICATION IN CARD =====
function showStatus(message, type) {
    uploadStatus.textContent = message;
    uploadStatus.className = `notification ${type}`;
    uploadStatus.classList.remove('hidden');
}

function hideStatus() {
    uploadStatus.classList.add('hidden');
}

// ===== LOADING STATE =====
function setUploadLoading(loading) {
    if (loading) {
        uploadBtn.classList.add('loading');
        uploadBtn.disabled = true;
    } else {
        uploadBtn.classList.remove('loading');
        uploadBtn.disabled = false;
    }
}

function setAskLoading(loading) {
    if (loading) {
        askBtn.classList.add('loading');
        askBtn.disabled = true;
    } else {
        askBtn.classList.remove('loading');
        askBtn.disabled = false;
    }
}

// ===== FILE DRAG & DROP =====
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        fileInput.files = files;
        updateFileName(files[0]);
    }
});

fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
        updateFileName(fileInput.files[0]);
    }
});

function updateFileName(file) {
    const validTypes = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (!validTypes.includes(file.type) && 
        !file.name.endsWith('.pdf') && 
        !file.name.endsWith('.docx')) {
        showToast('⚠️ Please select a PDF or DOCX file', 'warning');
        fileInput.value = '';
        fileNameDisplay.textContent = 'Click to browse or drag & drop';
        fileSelected = false;
        return;
    }

    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
        showToast('⚠️ File too large. Max 100MB allowed', 'warning');
        fileInput.value = '';
        fileNameDisplay.textContent = 'Click to browse or drag & drop';
        fileSelected = false;
        return;
    }

    fileNameDisplay.textContent = `📎 ${file.name} (${formatFileSize(file.size)})`;
    fileSelected = true;
    hideStatus();
}

function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
}

// ===== UPLOAD =====
uploadBtn.addEventListener('click', async () => {
    if (!fileSelected || !fileInput.files[0]) {
        showToast('⚠️ Please select a file first', 'warning');
        showStatus('❌ No file selected', 'warning');
        return;
    }

    const file = fileInput.files[0];
    const formData = new FormData();
    formData.append('file', file);

    setUploadLoading(true);
    showStatus('⏳ Uploading and indexing document...', 'info');
    hideStatus();
    showStatus('⏳ Extracting text and generating embeddings...', 'info');

    try {
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        const resultText = await response.text();

        if (response.ok) {
            showStatus('✅ ' + resultText, 'success');
            showToast('🎉 Document indexed successfully!', 'success');
            answerBox.classList.add('hidden');
            answerContent.textContent = '';
        } else if (response.status === 413) {
            showStatus('❌ File too large for server', 'error');
            showToast('❌ File too large', 'error');
        } else if (response.status === 415) {
            showStatus('❌ Unsupported file type', 'error');
            showToast('❌ Only PDF & DOCX supported', 'error');
        } else if (response.status === 422) {
            showStatus('⚠️ Could not extract text from this document', 'warning');
            showToast('⚠️ No readable text found', 'warning');
        } else {
            showStatus('❌ Upload failed: ' + resultText, 'error');
            showToast('❌ Upload failed', 'error');
        }
    } catch (error) {
        if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
            showStatus('❌ Cannot connect to server. Is it running?', 'error');
            showToast('❌ Server unreachable', 'error');
        } else {
            showStatus('❌ Error: ' + error.message, 'error');
            showToast('❌ Something went wrong', 'error');
        }
    } finally {
        setUploadLoading(false);
    }
});

// ===== CHARACTER COUNT =====
questionInput.addEventListener('input', () => {
    const len = questionInput.value.length;
    charCount.textContent = `${len} / 500`;
    if (len > 400) charCount.style.color = '#f59e0b';
    else if (len > 480) charCount.style.color = '#dc2626';
    else charCount.style.color = '#64748b';
});

// ===== ASK QUESTION =====
askBtn.addEventListener('click', async () => {
    const question = questionInput.value.trim();
    
    if (!question) {
        showToast('⚠️ Please type a question', 'warning');
        answerBox.classList.remove('hidden');
        answerContent.innerHTML = '<span style="color:#dc2626;">⚠️ Please type a question first.</span>';
        return;
    }

    if (question.length > 500) {
        showToast('⚠️ Question too long (max 500 chars)', 'warning');
        return;
    }

    setAskLoading(true);
    answerBox.classList.remove('hidden');
    answerContent.innerHTML = '<span style="color:#64748b;">⏳ Searching document and generating answer...</span>';

    try {
        const response = await fetch('/api/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: question
        });

        const answer = await response.text();

        if (response.ok) {
            answerContent.textContent = answer;
            if (answer.toLowerCase().includes('not in the uploaded document') || 
                answer.toLowerCase().includes("don't have that information")) {
                showToast('ℹ️ No relevant info found in document', 'warning');
            } else {
                showToast('✅ Answer ready', 'success');
            }
        } else if (response.status === 404) {
            answerContent.innerHTML = '<span style="color:#f59e0b;">📭 No document has been uploaded yet. Please upload a document first.</span>';
            showToast('📭 Upload a document first', 'warning');
        } else {
            answerContent.innerHTML = '<span style="color:#dc2626;">❌ Failed to get answer.</span>';
            showToast('❌ Failed to get answer', 'error');
        }
    } catch (error) {
        if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
            answerContent.innerHTML = '<span style="color:#dc2626;">❌ Cannot connect to server. Is it running?</span>';
            showToast('❌ Server unreachable', 'error');
        } else {
            answerContent.innerHTML = '<span style="color:#dc2626;">❌ Error: ' + error.message + '</span>';
            showToast('❌ Something went wrong', 'error');
        }
    } finally {
        setAskLoading(false);
    }
});

// ===== KEYBOARD SHORTCUT: Enter to Ask =====
questionInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        askBtn.click();
    }
});

// ===== INITIAL STATE =====
console.log('📄 DocQ&A ready. Upload a document to get started.');