let conversationHistory = [];
let currentSubject = 'general';
let isTyping = false;

// Your API key (exposed, but GitHub Pages has no choice)
const API_KEY = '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';

const chatMessages = document.getElementById('chatMessages');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const sidebar = document.querySelector('.sidebar');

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
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY}`,
                'HTTP-Referer': 'https://oop-coder.github.io',
                'X-Title': 'HarrysBot'
            },
            body: JSON.stringify({
                model: 'openai/gpt-3.5-turbo',
                messages: [
                    { role: 'system', content: getSystemPrompt(currentSubject) },
                    ...conversationHistory.slice(-10)
                ],
                temperature: 0.7,
                max_tokens: 2000
            })
        });
        
        const data = await response.json();
        removeTypingIndicator();
        
        if (!response.ok) {
            throw new Error(data.error?.message || 'API Error');
        }
        
        const reply = data.choices[0].message.content;
        addMessage('bot', reply);
        conversationHistory.push({ role: 'assistant', content: reply });
        saveChatHistory();
        
    } catch (error) {
        removeTypingIndicator();
        console.error(error);
        
        // Smart fallback
        const fallback = getFallbackResponse(message);
        addMessage('bot', fallback);
        conversationHistory.push({ role: 'assistant', content: fallback });
        saveChatHistory();
    }
}

function getSystemPrompt(subject) {
    const prompts = {
        mathematics: "You are a math tutor. Show all steps clearly.",
        physics: "You are a physics tutor. Use formulas and examples.",
        chemistry: "You are a chemistry tutor. Use proper notation.",
        biology: "You are a biology tutor. Explain processes clearly.",
        history: "You are a history tutor. Provide accurate facts.",
        english: "You are an English tutor. Help with grammar and writing.",
        programming: "You are a programming tutor. Provide code examples.",
        general: "You are a helpful AI study assistant."
    };
    return prompts[subject] || prompts.general;
}

function getFallbackResponse(message) {
    const lower = message.toLowerCase();
    
    // Simple math
    if (message.match(/(\d+)\s*\+\s*(\d+)/)) {
        const nums = message.match(/(\d+)/g);
        if (nums) {
            const sum = nums.reduce((a, b) => parseInt(a) + parseInt(b), 0);
            return `**Answer:** ${nums.join(' + ')} = **${sum}**`;
        }
    }
    
    // Linear equations
    const match = message.match(/(\d+)x\s*([+\-])\s*(\d+)\s*=\s*(\d+)/);
    if (match) {
        const [_, a, op, b, c] = match;
        const result = op === '+' ? (c - b) / a : (parseInt(c) + parseInt(b)) / a;
        return `**Solution:** x = **${result}**`;
    }
    
    if (lower.includes('photosynthesis')) {
        return "**Photosynthesis:** 6CO₂ + 6H₂O + Light → C₆H₁₂O₆ + 6O₂";
    }
    
    if (lower.includes('newton')) {
        return "**Newton's Laws:**\n1. Inertia\n2. F=ma\n3. Action-Reaction";
    }
    
    return "**Offline Mode**\n\nI can solve basic math and science questions. For full AI power, the API needs to be configured.";
}

function addMessage(role, content) {
    const div = document.createElement('div');
    div.className = `message ${role}`;
    
    const avatar = role === 'user' 
        ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`
        : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>`;
    
    const formatted = content
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
    
    div.innerHTML = `<div class="message-avatar">${avatar}</div><div class="message-content">${formatted}</div>`;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function showTypingIndicator() {
    isTyping = true;
    sendBtn.disabled = true;
    const div = document.createElement('div');
    div.className = 'message bot typing-indicator';
    div.id = 'typingIndicator';
    div.innerHTML = `
        <div class="message-avatar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg></div>
        <div class="message-content"><div class="loading"><span></span><span></span><span></span></div></div>
    `;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function removeTypingIndicator() {
    isTyping = false;
    sendBtn.disabled = false;
    document.getElementById('typingIndicator')?.remove();
}

function toggleSidebar() {
    sidebar.classList.toggle('open');
}

function startNewChat() {
    conversationHistory = [];
    chatMessages.innerHTML = `
        <div class="welcome-message">
            <div class="welcome-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg></div>
            <h1>New Chat!</h1>
            <p>Ask me anything about your studies.</p>
        </div>
    `;
    localStorage.removeItem('studyBotHistory');
    currentSubject = 'general';
    document.querySelectorAll('.subject-tag').forEach(t => t.classList.remove('active'));
}

function clearChat() {
    if (confirm('Clear chat?')) startNewChat();
}

function askQuestion(q) {
    messageInput.value = q;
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
                conversationHistory.forEach(m => addMessage(m.role === 'assistant' ? 'bot' : 'user', m.content));
            }
        } catch (e) {}
    }
}

document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 && !sidebar.contains(e.target) && !e.target.closest('.menu-toggle')) {
        sidebar.classList.remove('open');
    }
});