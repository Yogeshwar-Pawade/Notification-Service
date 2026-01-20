require('dotenv').config();
const { MemoryClient } = require('mem0ai');

// Initialize Mem0 client
const client = new MemoryClient({
  apiKey: process.env.MEM0_API_KEY,
});

async function addTestMemory() {
  try {
    console.log('📝 Adding memory to Mem0...\n');

    // Check for required environment variables
    if (!process.env.MEM0_API_KEY) {
      console.error('❌ Error: MEM0_API_KEY is not set in .env file');
      console.log('\nPlease add to backend/.env:');
      console.log('MEM0_API_KEY=your_mem0_api_key');
      process.exit(1);
    }

    // Add memory using messages format (recommended by Mem0 docs)
    const messages = [
      {
        role: 'user',
        content: 'This is a webhook test memory. Remind me to drink water in 5 minutes.',
      },
      {
        role: 'assistant',
        content: "Got it! I'll remember that you have to drink water in 5 minutes.",
      },
    ];

    // Mem0 client.add() expects: (messages, options)
    const result = await client.add(messages, {
      user_id: 'test_user',
      metadata: {
        category: 'check_in',
        type: 'event',
        summary: 'Panel with Rob about Q3 roadmap',
        date: new Date().toISOString().slice(0, 10), // YYYY-MM-DD
        time: '15:00',
        status: 'pending',
        // Optional extras for tracing
        source: 'add-mem0-memory script',
      },
    });

    console.log('✅ Memory added successfully!');
    console.log('\n📊 Result:');
    console.log(JSON.stringify(result, null, 2));

    console.log('\n✨ Next steps:');
    console.log('1. Check your Mem0 dashboard to see the memory');
    console.log('2. Check your webhook logs: ls -lt logs/inputs/mem0-*.json');
    console.log('3. If webhook is configured, you should receive an event!');
  } catch (error) {
    console.error('❌ Error adding memory:', error.message);
    if (error.response) {
      console.error('Response:', error.response.data);
    }
    process.exit(1);
  }
}

// If run directly, add test memory
if (require.main === module) {
  addTestMemory();
}

module.exports = { addTestMemory };
