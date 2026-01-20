const express = require('express');
const fs = require('fs');
const path = require('path');
const { z } = require('zod');

const router = express.Router();
const { generateNotifications } = require('../../agents/notificationAgent');
const { DEFAULT_USER_ID } = require('../../constants');
const { getMemoryById } = require('../../services/mem0Service');

const logDir = path.resolve(__dirname, '../../../../logs/inputs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// Schema for the actual Mem0 webhook payload
const webhookSchema = z.object({
  event_details: z.object({
    id: z.string(),
    data: z.object({
      memory: z.string()
    }),
    event: z.string(),
    user_id: z.string()
  })
});

router.post('/mem0', async (req, res) => {
  const rawBody = req.rawBody ? req.rawBody.toString('utf8') : '';
  const parsedBody = req.body;
  const filename = path.join(logDir, `mem0-${Date.now()}.json`);

  const result = webhookSchema.safeParse(parsedBody);

  if (!result.success) {
    fs.writeFileSync(
      filename,
      JSON.stringify(
        {
          rawBody,
          parsedBody,
          parseError: result.error.format(),
        },
        null,
        2
      )
    );
    return res.status(400).json({ error: 'Invalid payload' });
  }

  const { event_details } = result.data;
  const memoryId = event_details.id;
  const userId = event_details.user_id || DEFAULT_USER_ID;

  let agentResult = null;
  let fullMemory = null;

  try {
    // Fetch full memory details from Mem0 to get category metadata
    fullMemory = await getMemoryById(memoryId);

    if (fullMemory) {
      const category = fullMemory.metadata?.category || fullMemory.category;
      
      // Only process if category is 'check_in'
      if (category === 'check_in') {
        const memoryContent = fullMemory.text || fullMemory.content || fullMemory.memory || event_details.data.memory;
        
        if (memoryContent) {
          agentResult = await generateNotifications(memoryContent, userId);
          console.log(`✅ Processed check_in memory ${memoryId} for user ${userId}`);
        }
      } else {
        console.log(`⏭️  Skipping memory ${memoryId} - category is '${category}', not 'check_in'`);
      }
    } else {
      console.log(`⚠️  Could not fetch memory ${memoryId} from Mem0`);
    }
  } catch (error) {
    console.error(`❌ Error processing memory ${memoryId}:`, error.message);
  }

  // Log everything for debugging
  fs.writeFileSync(
    filename,
    JSON.stringify(
      {
        rawBody,
        payload: result.data,
        fullMemory: fullMemory ? {
          id: fullMemory.id,
          category: fullMemory.metadata?.category || fullMemory.category,
          text: fullMemory.text || fullMemory.content,
        } : null,
        agentResult: agentResult ? {
          checkInsCount: agentResult.checkIns?.length || 0,
          personaInfo: agentResult.personaInfo,
        } : null,
      },
      null,
      2
    )
  );

  return res.json({ ok: true, processed: !!agentResult, memoryId, userId });
});

module.exports = router;
