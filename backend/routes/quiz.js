const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');

router.post('/generate', requireAuth, async (req, res) => {
    try {
        const { topic, language, grade, num_questions } = req.body;

        const systemPrompt = `You are a quiz generator for Indian school students. Generate ${num_questions} multiple choice questions about "${topic}". The student is in grade ${grade}. Respond ONLY with valid JSON matching this schema: { "questions": [ { "id": number, "q": "Question text in ${language}", "options": ["A", "B", "C", "D"], "answer": "The exact string of the correct option", "explanation": "Brief explanation in ${language}" } ] }`;

        // Mock fallback if no API Key
        if (!process.env.OPENAI_API_KEY) {
            return res.json({
                questions: Array(num_questions).fill(0).map((_, i) => ({
                    id: i + 1,
                    q: `[Mock] Question ${i + 1} about ${topic}?`,
                    options: ['Option A', 'Option B', 'Option C', 'Option D'],
                    answer: 'Option A',
                    explanation: `Explanation for Q${i+1} in ${language}`
                }))
            });
        }

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                response_format: { type: "json_object" },
                messages: [{ role: "system", content: systemPrompt }]
            })
        });

        const data = await response.json();
        const content = JSON.parse(data.choices[0].message.content);

        res.json(content);
    } catch (error) {
        console.error("Quiz Generate Error:", error);
        res.status(500).json({ error: 'Failed to generate quiz' });
    }
});

router.post('/evaluate', requireAuth, async (req, res) => {
    try {
        const { question, user_answer, correct_answer, language } = req.body;
        const isCorrect = user_answer === correct_answer;

        if (!process.env.OPENAI_API_KEY) {
            return res.json({
                correct: isCorrect,
                explanation: isCorrect ? `Correct! ${correct_answer} is right.` : `Incorrect. The right answer is ${correct_answer}.`
            });
        }

        const systemPrompt = `The user answered a quiz question. Question: "${question}". Correct Answer: "${correct_answer}". User Answer: "${user_answer}". Evaluate if correct. Provide a short, encouraging 1-sentence explanation in ${language}. Respond ONLY with valid JSON: { "correct": boolean, "explanation": "string" }`;

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                response_format: { type: "json_object" },
                messages: [{ role: "system", content: systemPrompt }]
            })
        });

        const data = await response.json();
        const content = JSON.parse(data.choices[0].message.content);

        res.json(content);
    } catch (error) {
        console.error("Quiz Evaluate Error:", error);
        res.status(500).json({ error: 'Failed to evaluate quiz' });
    }
});

module.exports = router;
