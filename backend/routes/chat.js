const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');

router.post('/', requireAuth, async (req, res) => {
    try {
        const { message, language, subject, grade, history } = req.body;
        
        const systemPrompt = `You are Vidya, a friendly AI tutor for Indian school students. Always respond in ${language}. Use simple words. Explain concepts clearly with examples from everyday Indian life. Current subject: ${subject}. Student grade: ${grade}. Keep responses concise, under 3 paragraphs.`;

        // If FASTAPI_URL is set, proxy to teammate's service
        if (process.env.FASTAPI_URL) {
            const response = await fetch(`${process.env.FASTAPI_URL}/api/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message, language, subject, grade, history })
            });
            const data = await response.json();
            return res.json(data);
        }

        // Fallback to OpenAI direct call
        if (!process.env.OPENAI_API_KEY) {
            return res.json({ 
                reply: `(Mock Mode) This is a placeholder response for "${message}". To see real AI responses, add OPENAI_API_KEY to your backend .env file.`,
                language 
            });
        }

        const messages = [
            { role: "system", content: systemPrompt },
            ...(history || []).map(m => ({ role: m.role, content: m.content })),
            { role: "user", content: message }
        ];

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages,
                temperature: 0.7,
                max_tokens: 500
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`OpenAI Error: ${errorText}`);
        }

        const data = await response.json();
        const reply = data.choices[0].message.content;

        res.json({ reply, language });

    } catch (error) {
        console.error("Chat Error:", error);
        res.status(500).json({ error: 'Failed to process chat' });
    }
});

module.exports = router;
