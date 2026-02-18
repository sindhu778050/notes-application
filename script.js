// Notes storage and state management
let notes = JSON.parse(localStorage.getItem('notes')) || [];
let editingNoteId = null;
let currentFilter = 'all';
let recognition = null;

// DOM elements
const addNoteBtn = document.getElementById('addNoteBtn');
const noteModal = document.getElementById('noteModal');
const closeModal = document.querySelector('.close');
const saveNoteBtn = document.getElementById('saveNoteBtn');
const notesGrid = document.getElementById('notesGrid');
const searchBar = document.getElementById('searchBar');
const sortSelect = document.getElementById('sortSelect');
const themeToggle = document.getElementById('themeToggle');
const noteTitle = document.getElementById('noteTitle');
const noteContent = document.getElementById('noteContent');
const noteColor = document.getElementById('noteColor');
const noteFavorite = document.getElementById('noteFavorite');
const notePinned = document.getElementById('notePinned');
const noteTags = document.getElementById('noteTags');
const modalTitle = document.getElementById('modalTitle');
const voiceSearchBtn = document.getElementById('voiceSearchBtn');
const voiceInputBtn = document.getElementById('voiceInputBtn');
const exportBtn = document.getElementById('exportBtn');
const importFile = document.getElementById('importFile');
const tabBtns = document.querySelectorAll('.tab-btn');
const formatBtns = document.querySelectorAll('.format-btn');

// Initialize app
init();

function init() {
    loadTheme();
    initVoiceRecognition();
    renderNotes();
    attachEventListeners();
}

// Event listeners
function attachEventListeners() {
    addNoteBtn.addEventListener('click', openAddModal);
    closeModal.addEventListener('click', closeNoteModal);
    saveNoteBtn.addEventListener('click', saveNote);
    searchBar.addEventListener('input', handleSearch);
    sortSelect.addEventListener('change', renderNotes);
    themeToggle.addEventListener('click', toggleTheme);
    voiceSearchBtn.addEventListener('click', startVoiceSearch);
    voiceInputBtn.addEventListener('click', startVoiceInput);
    exportBtn.addEventListener('click', exportNotes);
    importFile.addEventListener('change', importNotes);
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderNotes();
        });
    });
    
    formatBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const cmd = btn.dataset.cmd;
            if (cmd) {
                document.execCommand(cmd, false, null);
                noteContent.focus();
            }
        });
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === noteModal) closeNoteModal();
    });
}

// Voice Recognition
function initVoiceRecognition() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
    }
}

function startVoiceSearch() {
    if (!recognition) {
        alert('Voice recognition not supported in this browser');
        return;
    }
    
    voiceSearchBtn.textContent = '🔴';
    recognition.start();
    
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        searchBar.value = transcript;
        handleSearch();
        voiceSearchBtn.textContent = '🎤';
    };
    
    recognition.onerror = () => {
        voiceSearchBtn.textContent = '🎤';
    };
}

function startVoiceInput() {
    if (!recognition) {
        alert('Voice recognition not supported in this browser');
        return;
    }
    
    voiceInputBtn.textContent = '🔴';
    recognition.start();
    
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        noteContent.innerHTML += transcript + ' ';
        voiceInputBtn.textContent = '🎤';
    };
    
    recognition.onerror = () => {
        voiceInputBtn.textContent = '🎤';
    };
}

// Open modal for adding new note
function openAddModal() {
    editingNoteId = null;
    modalTitle.textContent = 'Add Note';
    noteTitle.value = '';
    noteContent.innerHTML = '';
    noteTags.value = '';
    noteColor.value = '#fff';
    noteFavorite.checked = false;
    notePinned.checked = false;
    noteModal.style.display = 'block';
    noteTitle.focus();
}

// Open modal for editing existing note
function openEditModal(id) {
    const note = notes.find(n => n.id === id);
    if (!note) return;

    editingNoteId = id;
    modalTitle.textContent = 'Edit Note';
    noteTitle.value = note.title;
    noteContent.innerHTML = note.content;
    noteTags.value = note.tags ? note.tags.join(', ') : '';
    noteColor.value = note.color || '#fff';
    noteFavorite.checked = note.favorite || false;
    notePinned.checked = note.pinned || false;
    noteModal.style.display = 'block';
    noteTitle.focus();
}

// Close modal
function closeNoteModal() {
    noteModal.style.display = 'none';
    editingNoteId = null;
}

// Save note (add or update)
function saveNote() {
    const title = noteTitle.value.trim();
    const content = noteContent.innerHTML.trim();
    const tags = noteTags.value.split(',').map(t => t.trim()).filter(t => t);

    if (!title || !content) {
        alert('Please fill in both title and content');
        return;
    }

    if (editingNoteId) {
        const noteIndex = notes.findIndex(n => n.id === editingNoteId);
        notes[noteIndex] = {
            ...notes[noteIndex],
            title,
            content,
            tags,
            color: noteColor.value,
            favorite: noteFavorite.checked,
            pinned: notePinned.checked,
            updatedAt: new Date().toISOString()
        };
    } else {
        const newNote = {
            id: Date.now(),
            title,
            content,
            tags,
            color: noteColor.value,
            favorite: noteFavorite.checked,
            pinned: notePinned.checked,
            archived: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        notes.unshift(newNote);
    }

    saveToLocalStorage();
    renderNotes();
    closeNoteModal();
}

// Toggle archive
function toggleArchive(id) {
    const note = notes.find(n => n.id === id);
    if (note) {
        note.archived = !note.archived;
        saveToLocalStorage();
        renderNotes();
    }
}

// Duplicate note
function duplicateNote(id) {
    const note = notes.find(n => n.id === id);
    if (!note) return;
    
    const duplicate = {
        ...note,
        id: Date.now(),
        title: note.title + ' (Copy)',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    notes.unshift(duplicate);
    saveToLocalStorage();
    renderNotes();
}

// Delete note
function deleteNote(id) {
    if (!confirm('Are you sure you want to delete this note?')) return;
    
    notes = notes.filter(n => n.id !== id);
    saveToLocalStorage();
    renderNotes();
}

// Render notes to the grid
function renderNotes() {
    const searchTerm = searchBar.value.toLowerCase();
    let filteredNotes = notes.filter(note => {
        const matchesSearch = note.title.toLowerCase().includes(searchTerm) || 
                            note.content.toLowerCase().includes(searchTerm) ||
                            (note.tags && note.tags.some(tag => tag.toLowerCase().includes(searchTerm)));
        
        if (currentFilter === 'pinned') return matchesSearch && note.pinned;
        if (currentFilter === 'favorites') return matchesSearch && note.favorite;
        if (currentFilter === 'archived') return matchesSearch && note.archived;
        return matchesSearch && !note.archived;
    });

    const sortValue = sortSelect.value;
    filteredNotes.sort((a, b) => {
        if (sortValue === 'date-desc') return new Date(b.createdAt) - new Date(a.createdAt);
        if (sortValue === 'date-asc') return new Date(a.createdAt) - new Date(b.createdAt);
        if (sortValue === 'title') return a.title.localeCompare(b.title);
    });

    filteredNotes.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

    if (filteredNotes.length === 0) {
        notesGrid.innerHTML = `
            <div class="empty-state">
                <h2>📝 No notes found</h2>
                <p>${searchTerm ? 'Try a different search term' : 'Click "Add Note" to create your first note'}</p>
            </div>
        `;
        return;
    }

    notesGrid.innerHTML = filteredNotes.map(note => `
        <div class="note-card ${note.favorite ? 'favorite' : ''} ${note.pinned ? 'pinned' : ''}" style="background-color: ${note.color}">
            <div class="note-header">
                <div>
                    <div class="note-title">${escapeHtml(note.title)}</div>
                    <div class="note-date">${formatDate(note.createdAt)}</div>
                </div>
            </div>
            <div class="note-content">${note.content}</div>
            ${note.tags && note.tags.length ? `
                <div class="note-tags">
                    ${note.tags.map(tag => `<span class="tag">#${escapeHtml(tag)}</span>`).join('')}
                </div>
            ` : ''}
            <div class="note-actions">
                <button class="btn-icon" onclick="openEditModal(${note.id})" title="Edit">✏️</button>
                <button class="btn-icon" onclick="duplicateNote(${note.id})" title="Duplicate">📋</button>
                <button class="btn-icon" onclick="toggleArchive(${note.id})" title="${note.archived ? 'Unarchive' : 'Archive'}">📦</button>
                <button class="btn-icon" onclick="deleteNote(${note.id})" title="Delete">🗑️</button>
            </div>
        </div>
    `).join('');
}

// Search functionality
function handleSearch() {
    renderNotes();
}

// Theme toggle
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeToggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

function loadTheme() {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.textContent = '☀️';
    }
}

// Utility functions
function saveToLocalStorage() {
    localStorage.setItem('notes', JSON.stringify(notes));
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    
    return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined 
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Export notes as JSON
function exportNotes() {
    const dataStr = JSON.stringify(notes, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `notes-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
}

// Import notes from JSON
function importNotes(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const importedNotes = JSON.parse(e.target.result);
            if (confirm('This will replace all existing notes. Continue?')) {
                notes = importedNotes;
                saveToLocalStorage();
                renderNotes();
                alert('Notes imported successfully!');
            }
        } catch (error) {
            alert('Error importing notes. Please check the file format.');
        }
    };
    reader.readAsText(file);
}
