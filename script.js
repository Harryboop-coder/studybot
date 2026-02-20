let conversationHistory = [];
let currentSubject = 'general';
let isTyping = false;

// ✅ YOUR API KEY IS SET!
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
    
    // Call OpenRouter API directly from browser
    try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY}`,
                'HTTP-Referer': window.location.href,
                'X-Title': 'StudyBot'
            },
            body: JSON.stringify({
                model: 'openai/gpt-3.5-turbo',
                messages: [
                    { role: 'system', content: getSystemPrompt(currentSubject) },
                    ...conversationHistory.slice(-10),
                    { role: 'user', content: message }
                ],
                temperature: 0.7,
                max_tokens: 2000
            })
        });
        
        const data = await response.json();
        removeTypingIndicator();
        
        if (data.choices && data.choices[0]) {
            const reply = data.choices[0].message.content;
            addMessage('bot', reply);
            conversationHistory.push({ role: 'assistant', content: reply });
            saveChatHistory();
        } else if (data.error) {
            addMessage('bot', `Error: ${data.error.message || 'Something went wrong'}`);
        } else {
            throw new Error('Invalid response');
        }
    } catch (error) {
        removeTypingIndicator();
        const fallback = getFallbackResponse(message);
        addMessage('bot', fallback);
        conversationHistory.push({ role: 'assistant', content: fallback });
        saveChatHistory();
    }
}

function getSystemPrompt(subject) {
    const prompts = {
        mathematics: "You are StudyBot, a math tutor. Show all steps clearly when solving problems. Be educational and encouraging.",
        physics: "You are StudyBot, a physics tutor. Use formulas and real-world examples. Explain concepts clearly.",
        chemistry: "You are StudyBot, a chemistry tutor. Use proper chemical notation and explain reactions.",
        biology: "You are StudyBot, a biology tutor. Explain biological processes clearly with examples.",
        history: "You are StudyBot, a history tutor. Provide accurate historical facts and context.",
        english: "You are StudyBot, an English tutor. Help with grammar, writing, and literature.",
        programming: "You are StudyBot, a programming tutor. Provide clear code examples with explanations.",
        general: "You are StudyBot, a helpful AI study assistant. Help students learn and understand any subject."
    };
    return prompts[subject] || prompts.general;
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
        return `**Photosynthesis:** Plants convert light into energy.\n\n6CO₂ + 6H₂O + Light → C₆H₁₂O₆ + 6O₂`;
    }
    
    if (lowerMsg.includes('newton')) {
        return `**Newton's Laws:**\n1. Inertia\n2. F=ma\n3. Action-Reaction`;
    }
    
    if (lowerMsg.includes('hello') || lowerMsg.includes('hi')) {
        return `Hello! 👋 I'm StudyBot with full AI power!\n\nAsk me anything - math, science, history, programming!`;
    }
    
    return `I'm StudyBot! 📚\n\nSomething went wrong with the AI connection. Try asking again!`;
}

function addMessage(role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    
    const avatar = role === 'user' ? 
        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>` :
        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>`;
    
    let formattedContent = content
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
    
    messageDiv.innerHTML = `<div class="message-avatar">${avatar}</div><div class="message-content">${formattedContent}</div>`;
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
        <div class="message-avatar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg></div>
        <div class="message-content"><div class="loading"><span></span><span></span><span></span></div></div>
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
            <div class="welcome-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg></div>
            <h1>New Chat!</h1>
            <p>Ask me anything!</p>
        </div>
    `;
    localStorage.removeItem('studyBotHistory');
    currentSubject = 'general';
    document.querySelectorAll('.subject-tag').forEach(t => t.classList.remove('active'));
}

function clearChat() {
    if (confirm('Clear chat?')) startNewChat();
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
            conversationHistory.forEach(msg => addMessage(msg.role, msg.content));
        } catch (e) {}
    }
}

document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 && !sidebar.contains(e.target) && !e.target.closest('.menu-toggle')) {
        sidebar.classList.remove('open');
    }
});