
const { GoogleGenerativeAI } = require('@google/generative-ai');
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const model = genAI.getGenerativeModel({ 
  model: 'gemini-2.5-flash',
  generationConfig: { 
    temperature: 0.9, 
    topK: 40, 
    topP: 0.95,
    responseMimeType: 'application/json' 
  }
});
const prompt = 'Generate a JSON array with exactly 1 object representing a mock interview question.';
model.generateContent(prompt)
  .then(res => console.log('SUCCESS:', res.response.text()))
  .catch(err => console.error('ERROR:', err.message));

