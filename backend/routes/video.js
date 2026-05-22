const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { YoutubeTranscript } = require('youtube-transcript');
const { supabase } = require('../lib/supabase');

const extractVideoId = (url) => {
    try {
        const urlObj = new URL(url);
        if (urlObj.hostname.includes('youtube.com')) {
            return urlObj.searchParams.get('v');
        } else if (urlObj.hostname.includes('youtu.be')) {
            return urlObj.pathname.slice(1);
        }
    } catch (e) {
        return null;
    }
    return null;
};

router.get('/info', async (req, res) => {
    try {
        const { url } = req.query;
        if (!url) return res.status(400).json({ error: "Missing url parameter" });

        const videoId = extractVideoId(url);
        if (!videoId) return res.status(400).json({ error: "Invalid YouTube URL" });

        const oembedRes = await fetch(`https://www.youtube.com/oembed?url=${url}&format=json`);
        if (!oembedRes.ok) throw new Error("Failed to fetch video info");

        const data = await oembedRes.json();
        
        res.json({
            videoId,
            title: data.title,
            authorName: data.author_name,
            thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
        });
    } catch (error) {
        console.error("Video Info Error:", error);
        res.status(500).json({ error: "Failed to fetch video info" });
    }
});

router.post('/analyse', requireAuth, async (req, res) => {
    try {
        const { youtubeUrl, language } = req.body;
        const videoId = extractVideoId(youtubeUrl);

        if (!videoId) return res.status(400).json({ error: "Invalid YouTube URL" });

        // Get Transcript
        let transcriptItems;
        try {
            transcriptItems = await YoutubeTranscript.fetchTranscript(youtubeUrl);
        } catch (e) {
            return res.status(400).json({ error: "This video doesn't have captions. Try a video with subtitles enabled, or paste the video link from a channel that provides transcripts." });
        }

        const fullTranscript = transcriptItems.map(t => t.text).join(' ');
        const truncatedTranscript = fullTranscript.slice(0, 8000); // Truncate to save tokens

        // Get video info for saving
        let videoTitle = "Unknown Video";
        try {
            const oembedRes = await fetch(`https://www.youtube.com/oembed?url=${youtubeUrl}&format=json`);
            if (oembedRes.ok) {
                const data = await oembedRes.json();
                videoTitle = data.title;
            }
        } catch (e) {}

        const systemPrompt = `You are an educational assistant. Given this YouTube video transcript, provide:
1. short_summary: 4-5 bullet points in ${language}
2. long_summary: detailed explanation in ${language}
3. key_topics: array of 6-8 important topics from the video

Respond ONLY as valid JSON matching this schema:
{ "short_summary": ["bullet 1", "bullet 2"], "long_summary": "detailed text", "key_topics": ["topic 1", "topic 2"] }`;

        let resultData = { short_summary: [], long_summary: "", key_topics: [] };

        if (!process.env.OPENAI_API_KEY) {
            resultData = {
                short_summary: ["Mock bullet 1", "Mock bullet 2", "Mock bullet 3"],
                long_summary: "This is a mock detailed summary because OPENAI_API_KEY is not set.",
                key_topics: ["Mock Topic 1", "Mock Topic 2", "Mock Topic 3"]
            };
        } else {
            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
                },
                body: JSON.stringify({
                    model: 'gpt-4o-mini',
                    response_format: { type: "json_object" },
                    messages: [
                        { role: "system", content: systemPrompt },
                        { role: "user", content: `Transcript: ${truncatedTranscript}` }
                    ]
                })
            });

            if (!response.ok) {
                throw new Error(await response.text());
            }

            const data = await response.json();
            resultData = JSON.parse(data.choices[0].message.content);
        }

        // Save to Supabase
        const { data: dbData, error: dbError } = await supabase.from('video_analyses').insert({
            user_id: req.user.id,
            youtube_url: youtubeUrl,
            video_title: videoTitle,
            summary_short: resultData.short_summary.join('\n'),
            summary_long: resultData.long_summary,
            key_topics: resultData.key_topics,
            transcript: truncatedTranscript,
            language: language
        }).select().single();

        if (dbError) {
            console.error("Supabase Error:", dbError);
        }

        res.json({
            ...resultData,
            videoId,
            title: videoTitle,
            thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
            transcript: truncatedTranscript
        });

    } catch (error) {
        console.error("Video Analyse Error:", error);
        res.status(500).json({ error: "Failed to analyze video" });
    }
});

router.post('/ask', requireAuth, async (req, res) => {
    try {
        const { question, videoId, language, transcript } = req.body;
        
        const systemPrompt = `You are a tutor. The student watched a YouTube video. Use the transcript context below to answer their question in ${language} using simple words. Context: ${transcript.slice(0, 4000)}`;

        if (!process.env.OPENAI_API_KEY) {
            return res.json({ answer: `Mock answer for "${question}" based on video ${videoId}. Add OPENAI_API_KEY to see real AI responses.` });
        }

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: question }
                ],
                temperature: 0.7,
                max_tokens: 300
            })
        });

        const data = await response.json();
        res.json({ answer: data.choices[0].message.content });

    } catch (error) {
        console.error("Video Ask Error:", error);
        res.status(500).json({ error: "Failed to answer question" });
    }
});

module.exports = router;
