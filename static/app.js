document.addEventListener('DOMContentLoaded', function() {
    const chatBox = document.getElementById('chat-box');
    const messageInput = document.getElementById('message-input');
    const sendButton = document.getElementById('send-button');
    const clearButton = document.getElementById('clear-button');

    // Function to add message to chat
    function addMessage(content, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}`;

        const avatar = document.createElement('div');
        avatar.className = 'avatar';
        avatar.textContent = sender === 'ai' ? '🤖' : '👤';

        const textDiv = document.createElement('div');
        textDiv.className = 'text';
        textDiv.innerHTML = content.replace(/\n/g, '<br>');

        messageDiv.appendChild(avatar);
        messageDiv.appendChild(textDiv);
        chatBox.appendChild(messageDiv);
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    // Function to send message
    async function sendMessage() {
        const messageText = messageInput.value.trim();
        if (!messageText) return;

        // Add user message to chat
        addMessage(messageText, 'user');
        messageInput.value = '';

        // Show loading state
        sendButton.disabled = true;
        sendButton.classList.add('send-loading');
        sendButton.textContent = 'Sending...';

        try {
            const response = await fetch('/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ message: messageText })
            });

            const data = await response.json();

            if (response.ok) {
                addMessage(data.response, 'ai');
            } else {
                addMessage('Sorry, there was an error: ' + (data.error || 'Unknown error'), 'ai');
            }
        } catch (error) {
            addMessage('Network error. Please try again.', 'ai');
            console.error('Chat request failed:', error);
        } finally {
            // Reset send button
            sendButton.disabled = false;
            sendButton.classList.remove('send-loading');
            sendButton.textContent = 'Send';
        }
    }

    // Function to clear chat
    async function clearChat() {
        // Clear UI
        const messages = chatBox.querySelectorAll('.message');
        for (let i = 1; i < messages.length; i++) { // Keep the welcome message
            messages[i].remove();
        }

        // Clear server-side session
        try {
            await fetch('/clear', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
        } catch (error) {
            console.error('Clear chat request failed:', error);
        }
    }

    // Event listeners
    sendButton.addEventListener('click', sendMessage);

    messageInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && !sendButton.disabled) {
            sendMessage();
        }
    });

    clearButton.addEventListener('click', clearChat);

    // Focus input on load
    messageInput.focus();
});
