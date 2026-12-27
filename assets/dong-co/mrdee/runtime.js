import {mount11 as mountBase} from './runtime-core.js';
import {installGarments} from './garments.js';

// Studio và lúc xuất phim đều vào từ đây.
export async function mount11(api,words){
 await mountBase(api,words);
 installGarments(api);
}
