require('dotenv').config();
const { MemoryClient } = require('mem0ai');

let memoryClient = null;

function getMemoryClient() {
  if (!memoryClient) {
    const apiKey = process.env.MEM0_API_KEY;
    if (!apiKey) {
      throw new Error('MEM0_API_KEY is not configured in environment variables');
    }
    memoryClient = new MemoryClient({ apiKey });
  }
  return memoryClient;
}

async function getMemoryById(memoryId) {
  try {
    const client = getMemoryClient();
    const memory = await client.get(memoryId);
    return memory;
  } catch (error) {
    console.error(`Failed to fetch memory ${memoryId} from Mem0:`, error.message);
    return null;
  }
}

module.exports = {
  getMemoryById,
};

