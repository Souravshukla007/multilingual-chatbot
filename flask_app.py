import os
from flask import Flask, request, render_template, jsonify, session, send_from_directory
from dotenv import load_dotenv
import google.generativeai as genai
import logging

# Load environment variables
load_dotenv()

app = Flask(__name__)
app.config['SECRET_KEY'] = 'multilingual-chatbot-secret-key'  # Change this in production
app.logger.setLevel(logging.INFO)

# Gemini AI setup
try:
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
    if not GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY not found in environment variables.")
    genai.configure(api_key=GEMINI_API_KEY)
    chat_model = genai.GenerativeModel('gemini-2.5-flash')
    app.logger.info("Gemini AI configured successfully.")
except Exception as e:
    app.logger.error(f"Failed to configure Gemini AI: {e}")
    chat_model = None

@app.route('/')
def index():
    return render_template('chat.html')

@app.route('/chat', methods=['POST'])
def chat():
    data = request.get_json()
    if not data or 'message' not in data:
        return jsonify({'error': 'Message is required.'}), 400

    user_message = data['message']
    chat_history = session.get('chat_history', [])

    # Prepare Gemini conversation history
    gemini_history = []
    system_instruction = ("You are a helpful AI assistant that can communicate in multiple languages.\n"
                         "Detect the language of the user's message and respond in the same language.\n"
                         "Be friendly, helpful, and informative in your responses.\n"
                         "You can discuss any topic the user wants.")

    for msg in chat_history:
        role = 'user' if msg['sender'] == 'user' else 'model'
        gemini_history.append({'role': role, 'parts': [{'text': msg['text']}]})

    # Start chat session with history
    chat_session = chat_model.start_chat(history=gemini_history)

    try:
        response = chat_session.send_message(user_message)
        ai_response = response.text

        # Update chat history
        chat_history.append({'sender': 'user', 'text': user_message})
        chat_history.append({'sender': 'ai', 'text': ai_response})

        # Keep only last 20 messages to manage session size
        if len(chat_history) > 20:
            chat_history = chat_history[-20:]

        session['chat_history'] = chat_history

        return jsonify({'response': ai_response})

    except Exception as e:
        app.logger.error(f"Gemini API error: {e}")
        return jsonify({'error': 'Sorry, there was an error processing your request.'}), 500

@app.route('/clear', methods=['POST'])
def clear_chat():
    session.pop('chat_history', None)
    return jsonify({'success': True})

@app.route('/static/<path:filename>')
def static_files(filename):
    return send_from_directory('static', filename)

if __name__ == '__main__':
    app.run(debug=True)
