require('dotenv').config();
const { MemoryClient } = require('mem0ai');

// Initialize Mem0 client
const client = new MemoryClient({
  apiKey: process.env.MEM0_API_KEY,
});

async function addCustomMemory(memoryText, userId = 'test_user', category = 'general') {
  try {
    console.log(`📝 Adding memory for user: ${userId}\n`);

    if (!process.env.MEM0_API_KEY) {
      console.error('❌ Error: MEM0_API_KEY is not set in .env file');
      process.exit(1);
    }

    const messages = [
      {
        role: 'user',
        content: memoryText,
      },
      {
        role: 'assistant',
        content: "I'll remember that.",
      },
    ];

    // Mem0 client.add() expects: (messages, options)
    const result = await client.add(messages, {
      user_id: userId,
      metadata: {
        category: category,
        source: 'script',
        timestamp: new Date().toISOString(),
      },
    });

    console.log('✅ Memory added successfully!');
    console.log('\n📊 Result:');
    console.log(JSON.stringify(result, null, 2));

    return result;
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response) {
      console.error('Details:', error.response.data);
    }
    throw error;
  }
}

// Command line usage
if (require.main === module) {
  const memoryText = process.argv[2];
  const userId = process.argv[3] || 'test_user';
  const category = process.argv[4] || 'general';

  if (!memoryText) {
    console.log('Usage: node add-custom-memory.js "memory text" [userId] [category]');
    console.log('\nExamples:');
    console.log('  node add-custom-memory.js "I have a therapy session tomorrow at 2pm"');
    console.log('  node add-custom-memory.js "I love sci-fi movies" user_123 preferences');
    console.log('  node add-custom-memory.js "Check-in: How am I feeling today?" alice check_in');
    process.exit(1);
  }

  addCustomMemory(memoryText, userId, category);
}

module.exports = { addCustomMemory };

