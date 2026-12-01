/// <reference lib="webworker" />
import { t } from '../content/text';
import { env, pipeline } from '@huggingface/transformers';
import { MODEL_ID } from './config';
import { configureLocalModel } from './policy';
import { alignTokens, type NerEntity } from '../detection/ner';
import { mergeChunkEntities, planChunks } from '../detection/ner/chunks';
import type { TokenClassificationPipelineType } from '@huggingface/transformers';

let classifier: TokenClassificationPipelineType | undefined;
type Request = { kind:'analyze'; text:string; base:string; job:number };
self.onmessage = async (event: MessageEvent<Request>) => {
  const { text, base, job } = event.data;
  try {
    if (!classifier) {
      configureLocalModel(env,base);
      self.postMessage({kind:'status', job, message:t('ai.loading')});
      const create = pipeline as unknown as (task:'token-classification', model:string, options:object)=>Promise<TokenClassificationPipelineType>;
      classifier = await create('token-classification', MODEL_ID, {
        dtype: 'q8',
        progress_callback: (progress: { status:string; progress?:number }) => {
          if (progress.status === 'progress' && typeof progress.progress === 'number')
            self.postMessage({kind:'status', job, message:t('ai.downloadProgress',{percent:Math.round(progress.progress)})});
        }
      });
    }
    // Small overlapping chunks avoid tokenizer truncation without missing names cut at a chunk edge.
    const chunks = planChunks(text);
    const perChunk: NerEntity[][] = [];
    for (const chunk of chunks) {
      self.postMessage({kind:'status', job, message:t('ai.analysisProgress',{percent:Math.round(chunk.start / Math.max(text.length,1)*100)})});
      const segment=text.slice(chunk.start,chunk.end);
      const output = await classifier(segment, { ignore_labels: [] }) as NerEntity[];
      perChunk.push(alignTokens(segment,output));
    }
    const items = mergeChunkEntities(chunks,perChunk);
    self.postMessage({kind:'result', job, items});
  } catch {
    // Do not send exception details: third-party errors can contain the source text.
    self.postMessage({kind:'error', job, message:t('ai.failed')});
  }
};
