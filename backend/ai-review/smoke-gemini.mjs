// Explicit opt-in live provider check: synthetic evidence, no publication or chain write.
import { askModel, validateFindings } from './review.mjs';
const { GEMINI_API_KEY: apiKey, GEMINI_MODEL: model = 'gemini-3.5-flash-lite' } = process.env;
const criteria = ['Cüzdan bağlantısı için kod eklenmesi'];
const files = [{path:'wallet.ts',status:'modified',patch:'+export const connect = () => wallet.connect();'}];
const evidenceUrl = 'https://github.com/example/demo/commit/' + 'a'.repeat(40);
const evidence = {files,url:evidenceUrl,limitation:'Synthetic smoke-test evidence; not an actual project.'};
try {
  const result = await askModel({criteria,evidence},{apiKey,model,fetchFn:async (...args)=>{
    const response = await fetch(...args);
    console.log('Gemini HTTP status:',response.status);
    return response;
  }});
  const validated = validateFindings(result,criteria,files,evidenceUrl);
  console.log('Gemini smoke test: PASS; validated findings:',validated.length);
} catch (error) {
  console.error('Gemini smoke test: FAIL;',error.code ?? 'UNKNOWN_ERROR');
  process.exitCode = 1;
}
