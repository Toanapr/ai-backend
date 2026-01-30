const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Generate motivational quote endpoint
app.post('/api/quote', async (req, res) => {
  try {
    console.log('=== API Quote Request ===');
    console.log('Timestamp:', new Date().toISOString());
    console.log('Request Body:', JSON.stringify(req.body, null, 2));
    
    const {
      totalHabits,
      completedYesterday,
      bestStreak,
      bestStreakHabitName,
      averageStreak
    } = req.body;

    // Validate input
    if (
      totalHabits === undefined ||
      completedYesterday === undefined ||
      bestStreak === undefined ||
      !bestStreakHabitName ||
      averageStreak === undefined
    ) {
      console.log('❌ Validation failed - Missing required fields');
      return res.status(400).json({
        error: 'Missing required fields: totalHabits, completedYesterday, bestStreak, bestStreakHabitName, averageStreak'
      });
    }
    
    console.log('✓ Validation passed');
    console.log(`Stats: ${totalHabits} habits, ${completedYesterday}/${totalHabits} completed yesterday`);
    console.log(`Best streak: ${bestStreak} days (${bestStreakHabitName})`);
    console.log(`Average streak: ${averageStreak} days`);

    // Build the prompt for Gemini
    const prompt = `You are a creative and high-energy personal development coach. Create 1 unique, punchy inspirational quote (under 20 words) for a user's habit journey.

User Context:
- Habit with best streak: "${bestStreakHabitName}" (${bestStreak} days)
- Yesterday's progress: ${completedYesterday} out of ${totalHabits} habits completed.
- Overall performance: ${averageStreak} days average streak.

Strict Constraints:
1. TONE: Dynamic, surprising, Cheerful & Bright.
2. PERSONALIZATION:
   - If streak >= 3: Direct the spotlight to "${bestStreakHabitName}".
   - If yesterday was perfect: Use high-celebratory language (e.g., "Clean sweep!", "Masterclass").
   - If yesterday was 0: Gently motivate them .
   - If progress was partial: Focus on the "one more step" philosophy.
3. OUTPUT: 
   - Only 1 sentence.
   - No quotation marks.
   - No "Coach" prefix. 
   - No repetitive "Today is..." patterns.`;

    // Call Gemini API
    console.log('🤖 Calling Gemini API...');
    const model = genAI.getGenerativeModel({ model: 'gemini-3-flash-preview' });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const quote = response.text().trim();

    // Remove any quotation marks that might be in the response
    const cleanQuote = quote.replace(/^["']|["']$/g, '');

    console.log('✅ Quote generated successfully:');
    console.log(`"${cleanQuote}"`);
    console.log('========================\n');

    res.json({ quote: cleanQuote });
  } catch (error) {
    console.error('❌ Error generating quote:', error.message);
    console.error('Error details:', error);
    console.log('========================\n');
    res.status(500).json({
      error: 'Failed to generate quote',
      message: error.message
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Habit Tracker Quote API is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Quote API: POST http://localhost:${PORT}/api/quote`);
});
