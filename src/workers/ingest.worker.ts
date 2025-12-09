import { Worker } from 'bullmq';
import axios, { AxiosError } from 'axios';
import { parser } from 'stream-json';
import { streamArray } from 'stream-json/streamers/StreamArray';

const connection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
};

const config = {
  timeout: parseInt(process.env.REQUEST_TIMEOUT || '300000', 10), // 5 minutes
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '2147483648', 10), // 2GB
  batchSize: parseInt(process.env.BATCH_SIZE || '300', 10),
  maxRetries: parseInt(process.env.MAX_RETRIES || '3', 10),
};

function log(level: 'info' | 'error' | 'warn', message: string, meta?: any) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;

  if (level === 'error') {
    console.error(logMessage, meta || '');
  } else if (level === 'warn') {
    console.warn(logMessage, meta || '');
  } else {
    console.log(logMessage, meta || '');
  }
}

async function sendBatchWithRetry(
  webhookUrl: string,
  batch: any[],
  attempt: number = 1
): Promise<void> {
  try {
    await axios.post(
      webhookUrl,
      { rawDataBatch: batch },
      {
        timeout: 30000,
        headers: { 'Content-Type': 'application/json' },
      }
    );
    log('info', `✓ Batch of ${batch.length} records sent successfully`);
  } catch (error) {
    const axiosError = error as AxiosError;

    if (attempt < config.maxRetries) {
      return sendBatchWithRetry(webhookUrl, batch, attempt + 1);
    }

    throw new Error(`Webhook delivery failed after ${config.maxRetries} retries: ${axiosError.message}`);
  }
}

const worker = new Worker(
  'ingest',
  async (job) => {
    log('info', `➡ Job ${job.id} started - URL: ${job.data.fileUrl}`);

    const fileUrl = job.data.fileUrl;
    const webhookUrl = job.data.webhook;

    if (!fileUrl || !webhookUrl) {
      throw new Error('Missing required job data: fileUrl or webhook');
    }

    let response;
    let batch: any[] = [];
    let totalRecords = 0;
    let batchCount = 0;

    try {
      response = await axios.get(fileUrl, {
        responseType: 'stream',
        timeout: config.timeout,
        maxContentLength: config.maxFileSize,
        validateStatus: (status) => status === 200,
      });

      const jsonStream = response.data;
      const parsedStream = jsonStream.pipe(parser()).pipe(streamArray());

      for await (const { value } of parsedStream as any) {
        try {
          batch.push({
            source: fileUrl,
            rawData: value,
          });

          totalRecords++;

          if (batch.length >= config.batchSize) {
            await sendBatchWithRetry(webhookUrl, batch);
            batchCount++;
            batch = [];

            await job.updateProgress({
              processed: totalRecords,
              batches: batchCount,
            });
          }
        } catch (recordError) {
          log('warn', `Failed to process record at position ${totalRecords}`, recordError);
        }
      }

      if (batch.length > 0) {
        await sendBatchWithRetry(webhookUrl, batch);
        batchCount++;
      }

      return {
        totalRecords,
        batches: batchCount,
      };

    } catch (error) {
      throw error;
    }
  },
  {
    connection,
    concurrency: parseInt(process.env.WORKER_CONCURRENCY || '1', 10),
    limiter: {
      max: 10,
      duration: 1000,
    },
  }
);

worker.on('completed', (job) => {
  log('info', `✓ Worker completed job ${job.id}`);
});

worker.on('failed', (job, err) => {
  log('error', `✗ Worker failed job ${job?.id}`, {
    message: err.message,
    stack: err.stack,
  });
});

worker.on('error', (err) => {
  log('error', '✗ Worker error', err);
});

worker.on('ready', () => {
  log('info', '🚀 Worker is ready and waiting for jobs...');
});

