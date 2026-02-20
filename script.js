let conversationHistory = [];
let currentSubject = 'general';
let isTyping = false;

const chatMessages = document.getElementById('chatMessages');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const sidebar = document.querySelector('.sidebar');

// Backend URL - Change this to your actual hosting URL
const API_URL = './chat.php'; // Same folder
// OR if hosted elsewhere: 'https://yourdomain.com/chat.php'

document.addEventListener('DOMContentLoaded', () => {
    setupSubjectTags();
    setupTextarea();
    loadChatHistory();
});

function setupSubjectTags() {
    document.querySelectorAll('.subject-tag').forEach(tag => {
        tag.addEventListener('click', () => {
            document.querySelectorAll('.subject-tag').forEach(t => t.classList.remove('active'));
            tag.classList.add('active');
            currentSubject = tag.dataset.subject;
        });
    });
}

function setupTextarea() {
    messageInput.addEventListener('input', () => {
        messageInput.style.height = 'auto';
        messageInput.style.height = Math.min(messageInput.scrollHeight, 150) + 'px';
    });
}

function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
}

async function sendMessage() {
    const message = messageInput.value.trim();
    if (!message || isTyping) return;
    
    messageInput.value = '';
    messageInput.style.height = 'auto';
    
    addMessage('user', message);
    conversationHistory.push({ role: 'user', content: message });
    
    showTypingIndicator();
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                message: message,
                subject: currentSubject,
                history: conversationHistory.slice(-10)
            })
        });
        
        const data = await response.json();
        removeTypingIndicator();
        
        if (data.success) {
            addMessage('bot', data.response);
            conversationHistory.push({ role: 'assistant', content: data.response });
            saveChatHistory();
            
            // Show fallback warning if needed
            if (data.fallback) {
                console.warn('Using fallback response. Error:', data.error);
            }
        } else {
            throw new Error(data.error || 'Unknown error');
        }
    } catch (error) {
        removeTypingIndicator();
        console.error('Error:', error);
        
        const fallback = getFallbackResponse(message);
        addMessage('bot', `**Connection Error**\n\n${fallback}`);
        conversationHistory.push({ role: 'assistant', content: fallback });
        saveChatHistory();
    }
}

function getFallbackResponse(message) {
    const lowerMsg = message.toLowerCase();
    
    const mathMatch = message.match(/(\d+)x\s*([+\-])\s*(\d+)\s*=\s*(\d+)/);
    if (mathMatch) {
        const a = parseInt(mathMatch[1]);
        const op = mathMatch[2];
        const b = parseInt(mathMatch[3]);
        const c = parseInt(mathMatch[4]);
        const result = op === '+' ? (c - b) / a : (c + b) / a;
        return `**Solution:**\n\n${a}x ${op} ${b} = ${c}\nx = **${result}**`;
    }
    
    if (lowerMsg.includes('photosynthesis')) {
        return '**Photosynthesis:** 6CO₂ + 6H₂O + Light → C₆H₁₂O₆ + 6O₂';
    }
    
    return "Sorry, I can't connect to the server. Please check your internet connection or try again later.";
}

function addMessage(role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    
    const avatar = role === 'user' ? 
        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>` :
        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>`;
    
    // Format content
    let formattedContent = content
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code style="background:#f1f5f9;padding:2px 4px;border-radius:4px;">$1</code>')
        .replace(/\n/g, '<br>');
    
    messageDiv.innerHTML = `
        <div class="message-avatar">${avatar}</div>
        <div class="message-content">${formattedContent}</div>
    `;
    
    chatMessages.appendChild(messageDiv);
    scrollToBottom();
}

function showTypingIndicator() {
    isTyping = true;
    sendBtn.disabled = true;
    
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message bot typing-indicator';
    typingDiv.id = 'typingIndicator';
    typingDiv.innerHTML = `
        <div class="message-avatar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                <path d="M2 17l10 5 10-5"/>
                <path d="M2 12l10 5 10-5"/>
            </svg>
        </div>
        <div class="message-content">
            <div class="loading"><span></span><span></span><span></span></div>
        </div>
    `;
    chatMessages.appendChild(typingDiv);
    scrollToBottom();
}

function removeTypingIndicator() {
    isTyping = false;
    sendBtn.disabled = false;
    const indicator = document.getElementById('typingIndicator');
    if (indicator) indicator.remove();
}

function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function toggleSidebar() {
    sidebar.classList.toggle('open');
}

function startNewChat() {
    conversationHistory = [];
    chatMessages.innerHTML = `
        <div class="welcome-message">
            <div class="welcome-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                    <path d="M2 17l10 5 10-5"/>
                    <path d="M2 12l10 5 10-5"/>
                </svg>
            </div>
            <h1>New Chat!</h1>
            <p>Ask me anything about your studies.</p>
        </div>
    `;
    localStorage.removeItem('studyBotHistory');
    currentSubject = 'general';
    document.querySelectorAll('.subject-tag').forEach(t => t.classList.remove('active'));
}

function clearChat() {
    if (confirm('Clear this conversation?')) startNewChat();
}

function askQuestion(question) {
    messageInput.value = question;
    sendMessage();
}

function saveChatHistory() {
    localStorage.setItem('studyBotHistory', JSON.stringify(conversationHistory));
}

function loadChatHistory() {
    const saved = localStorage.getItem('studyBotHistory');
    if (saved) {
        try {
            conversationHistory = JSON.parse(saved);
            if (conversationHistory.length > 0) {
                chatMessages.innerHTML = '';
                conversationHistory.forEach(msg => {
                    addMessage(msg.role === 'assistant' ? 'bot' : 'user', msg.content);
                });
            }
        } catch (e) {
            console.error('Failed to load history');
        }
    }
}

document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 && !sidebar.contains(e.target) && !e.target.closest('.menu-toggle')) {
        sidebar.classList.remove('open');
    }
});