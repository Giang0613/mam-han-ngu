import type {Exercise} from './course';

export type PinyinPhone = {
  symbol: string;
  group: string;
  groupEn: string;
  zh: string;
  py: string;
  vi: string;
  en: string;
  tip: string;
  tipEn: string;
};

export type PinyinToneCard = {
  zh: string;
  py: string;
  title: string;
  titleEn: string;
  note: string;
  noteEn: string;
  mark: string;
  listenZh?: string;
  listenPy?: string;
  listenLabel?: string;
  listenLabelEn?: string;
};

export type PinyinSandhiRule = {
  id: string;
  title: string;
  titleEn: string;
  summary: string;
  summaryEn: string;
  examples: {
    zh: string;
    dictPy: string;
    spokenPy: string;
    vi: string;
    en: string;
  }[];
};

export type PinyinSetMeta = {
  id: 'tones' | 'initials' | 'finals' | 'sandhi';
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  tone: 'mint' | 'blue' | 'coral';
};

export const pinyinTones: PinyinToneCard[] = [
  {
    zh: '妈',
    py: 'mā',
    title: 'Thanh 1 · ngang cao',
    titleEn: 'Tone 1 · high and level',
    note: 'Giữ cao và đều.',
    noteEn: 'Stay high and steady.',
    mark: '—',
  },
  {
    zh: '麻',
    py: 'má',
    title: 'Thanh 2 · đi lên',
    titleEn: 'Tone 2 · rising',
    note: 'Đi từ giữa lên cao.',
    noteEn: 'Rise smoothly from mid to high.',
    mark: '↗',
  },
  {
    zh: '马',
    py: 'mǎ',
    title: 'Thanh 3 · thấp',
    titleEn: 'Tone 3 · low dipping',
    note: 'Đi xuống thấp; chỉ bật lên rõ khi đứng riêng hoặc ở cuối.',
    noteEn: 'Dip low; rise clearly only in isolation or phrase-final position.',
    mark: '⌄',
  },
  {
    zh: '骂',
    py: 'mà',
    title: 'Thanh 4 · đi xuống',
    titleEn: 'Tone 4 · falling',
    note: 'Bắt đầu cao, hạ xuống nhanh.',
    noteEn: 'Start high and drop sharply.',
    mark: '↘',
  },
  {
    zh: '吗',
    py: 'ma',
    title: 'Thanh nhẹ',
    titleEn: 'Neutral tone',
    note: 'Ngắn và nhẹ; cao độ phụ thuộc âm tiết trước. Nghe trong 好吗？ (hǎo ma).',
    noteEn: 'Short and light; pitch follows the preceding syllable, as in 好吗？ (hǎo ma).',
    mark: '·',
    listenZh: '好吗？',
    listenPy: 'hǎo ma',
    listenLabel: 'Nghe trong 好吗',
    listenLabelEn: 'Listen in 好吗',
  },
];

export const pinyinInitials: PinyinPhone[] = [
  {symbol: 'b', group: 'Âm hai môi', groupEn: 'Bilabial', zh: '爸爸', py: 'bàba', vi: 'bố', en: 'dad', tip: 'Mím hai môi bật nhẹ, không bật hơi (khác âm “b” hữu thanh tiếng Việt).', tipEn: 'Unaspirated voiceless bilabial stop; release gently without a puff of air.'},
  {symbol: 'p', group: 'Âm hai môi · bật hơi', groupEn: 'Bilabial · aspirated', zh: '朋友', py: 'péngyou', vi: 'bạn bè', en: 'friend', tip: 'Khẩu hình giống “b” nhưng đẩy một luồng hơi mạnh ra ngoài.', tipEn: 'Same lip closure as “b”, released with a strong burst of air.'},
  {symbol: 'm', group: 'Âm hai môi · mũi', groupEn: 'Bilabial · nasal', zh: '妈妈', py: 'māma', vi: 'mẹ', en: 'mom', tip: 'Giống “m” trong tiếng Việt, âm vang qua mũi.', tipEn: 'Pronounced cleanly like English/Vietnamese “m”.'},
  {symbol: 'f', group: 'Âm răng môi', groupEn: 'Labiodental', zh: '米饭', py: 'mǐfàn', vi: 'cơm', en: 'cooked rice', tip: 'Răng trên chạm nhẹ môi dưới, giống “ph” tiếng Việt.', tipEn: 'Upper teeth lightly touch lower lip, like “f” in English.'},
  {symbol: 'd', group: 'Âm đầu lưỡi', groupEn: 'Alveolar', zh: '大学', py: 'dàxué', vi: 'đại học', en: 'university', tip: 'Đầu lưỡi chạm chân răng trên rồi buông nhẹ, không bật hơi.', tipEn: 'Unaspirated stop against the upper alveolar ridge.'},
  {symbol: 't', group: 'Âm đầu lưỡi · bật hơi', groupEn: 'Alveolar · aspirated', zh: '天气', py: 'tiānqì', vi: 'thời tiết', en: 'weather', tip: 'Giống “t” nhưng bật hơi rõ (nhẹ gió hơn “th” kéo dài tiếng Việt).', tipEn: 'Strongly aspirated alveolar stop; emit a crisp puff of breath.'},
  {symbol: 'n', group: 'Âm đầu lưỡi · mũi', groupEn: 'Alveolar · nasal', zh: '牛奶', py: 'niúnǎi', vi: 'sữa bò', en: 'milk', tip: 'Đọc giống “n” tiếng Việt.', tipEn: 'Pronounced like English/Vietnamese “n”.'},
  {symbol: 'l', group: 'Âm đầu lưỡi · bên', groupEn: 'Alveolar · lateral', zh: '老师', py: 'lǎoshī', vi: 'giáo viên', en: 'teacher', tip: 'Đọc giống “l” tiếng Việt, không nhầm sang “n”.', tipEn: 'Clear lateral “l” sound.'},
  {symbol: 'g', group: 'Âm cuống lưỡi', groupEn: 'Velar', zh: '工作', py: 'gōngzuò', vi: 'công việc', en: 'work', tip: 'Cuống lưỡi nâng chạm vòm mềm rồi bật nhẹ như “c”/“k” không bật hơi.', tipEn: 'Unaspirated velar stop, softer than English “g” and without airflow.'},
  {symbol: 'k', group: 'Âm cuống lưỡi · bật hơi', groupEn: 'Velar · aspirated', zh: '咖啡', py: 'kāfēi', vi: 'cà phê', en: 'coffee', tip: 'Giống “g” nhưng bật luồng hơi mạnh từ cuống họng ra.', tipEn: 'Strongly aspirated velar stop with a clear burst of air.'},
  {symbol: 'h', group: 'Âm cuống lưỡi · xát', groupEn: 'Velar · fricative', zh: '汉语', py: 'Hànyǔ', vi: 'tiếng Hán', en: 'Chinese language', tip: 'Hơi sát nhẹ ở cuống họng, gần với “kh” nhẹ hoặc “h” ma sát.', tipEn: 'Gentle velar friction in the back of the mouth.'},
  {symbol: 'j', group: 'Âm mặt lưỡi', groupEn: 'Palatal', zh: '今天', py: 'jīntiān', vi: 'hôm nay', en: 'today', tip: 'Mặt lưỡi áp vòm cứng, không bật hơi, hơi giống “ch” tiếng Việt.', tipEn: 'Unaspirated palatal affricate with flat lips; tip behind lower teeth.'},
  {symbol: 'q', group: 'Âm mặt lưỡi · bật hơi', groupEn: 'Palatal · aspirated', zh: '请坐', py: 'qǐng zuò', vi: 'mời ngồi', en: 'please sit', tip: 'Khẩu hình giống “j” nhưng bật luồng hơi mạnh.', tipEn: 'Aspirated counterpart to “j”; press air cleanly past the palate.'},
  {symbol: 'x', group: 'Âm mặt lưỡi · xát', groupEn: 'Palatal · fricative', zh: '学校', py: 'xuéxiào', vi: 'trường học', en: 'school', tip: 'Mặt lưỡi sát vòm cứng, kéo khóe môi nhẹ như cười, không cong lưỡi.', tipEn: 'Light palatal “sh/s” sound with spread lips and lowered tongue tip.'},
  {symbol: 'zh', group: 'Âm uốn lưỡi', groupEn: 'Retroflex', zh: '中国', py: 'Zhōngguó', vi: 'Trung Quốc', en: 'China', tip: 'Cong đầu lưỡi chạm vòm cứng, gần giống “tr” nhưng không bật hơi.', tipEn: 'Unaspirated retroflex affricate; curl the tongue tip up cleanly.'},
  {symbol: 'ch', group: 'Âm uốn lưỡi · bật hơi', groupEn: 'Retroflex · aspirated', zh: '茶杯', py: 'chábēi', vi: 'cốc trà', en: 'teacup', tip: 'Cong đầu lưỡi như “zh” nhưng bật luồng hơi mạnh.', tipEn: 'Aspirated retroflex affricate; strongly release air over curled tongue.'},
  {symbol: 'sh', group: 'Âm uốn lưỡi · xát', groupEn: 'Retroflex · fricative', zh: '水果', py: 'shuǐguǒ', vi: 'trái cây', en: 'fruit', tip: 'Cong đầu lưỡi, thổi hơi ra đều như âm “s” nặng tiếng Việt.', tipEn: 'Retroflex fricative similar to English “sh” with curled tongue tip.'},
  {symbol: 'r', group: 'Âm uốn lưỡi · hữu thanh', groupEn: 'Retroflex · voiced', zh: '热闹', py: 'rènào', vi: 'náo nhiệt', en: 'lively', tip: 'Cong lưỡi giống “sh” nhưng rung nhẹ dây thanh, không rung lưỡi như “r” tiếng Việt.', tipEn: 'Voiced retroflex continuant without tongue trilling.'},
  {symbol: 'z', group: 'Âm đầu lưỡi trước', groupEn: 'Dental sibilant', zh: '再见', py: 'zàijiàn', vi: 'tạm biệt', en: 'goodbye', tip: 'Đầu lưỡi chạm mặt sau răng cửa trên, thẳng lưỡi, không bật hơi.', tipEn: 'Unaspirated dental “dz/ts” with a flat, relaxed tongue tip.'},
  {symbol: 'c', group: 'Âm đầu lưỡi trước · bật hơi', groupEn: 'Dental · aspirated', zh: '菜单', py: 'càidān', vi: 'thực đơn', en: 'menu', tip: 'Giống “z” nhưng bật hơi mạnh (nghe gần “x + th” ngắn).', tipEn: 'Aspirated dental affricate, like the “ts” burst in “cats”.'},
  {symbol: 's', group: 'Âm đầu lưỡi trước · xát', groupEn: 'Dental · fricative', zh: '水果伞', py: 'sǎn', vi: 'chiếc ô', en: 'umbrella', tip: 'Đầu lưỡi gần kẽ răng, thổi hơi đều như “x” tiếng Việt.', tipEn: 'Clean dental “s” with flat tongue behind front teeth.'},
];

export const pinyinFinals: PinyinPhone[] = [
  {symbol: 'a', group: 'Vận mẫu đơn', groupEn: 'Simple final', zh: '爸爸', py: 'bàba', vi: 'bố', en: 'dad', tip: 'Mở rộng miệng tự nhiên giống âm “a” tiếng Việt.', tipEn: 'Open vowel “a” as in “father”.'},
  {symbol: 'o', group: 'Vận mẫu đơn', groupEn: 'Simple final', zh: '菠萝', py: 'bōluó', vi: 'quả dứa', en: 'pineapple', tip: 'Tròn môi, hơi chuyển nhẹ giữa “u” và “ô” sau b/p/m/f.', tipEn: 'Rounded mid-back vowel; gently glides after bilabial initials.'},
  {symbol: 'e', group: 'Vận mẫu đơn', groupEn: 'Simple final', zh: '喝茶', py: 'hē chá', vi: 'uống trà', en: 'drink tea', tip: 'Kéo khóe môi nhẹ về sau, nghe như giữa “ơ” và “ưa”.', tipEn: 'Unrounded back vowel between “uh” and “er” with relaxed lips.'},
  {symbol: 'i', group: 'Vận mẫu đơn', groupEn: 'Simple final', zh: '医院', py: 'yīyuàn', vi: 'bệnh viện', en: 'hospital', tip: 'Đọc là “i” (trừ sau zh/ch/sh/r/z/c/s đọc giữ nguyên vị trí lưỡi của phụ âm).', tipEn: 'High front “ee” sound (except after retroflex/dental sibilants).'},
  {symbol: 'u', group: 'Vận mẫu đơn', groupEn: 'Simple final', zh: '读书', py: 'dú shū', vi: 'đọc sách', en: 'read books', tip: 'Chu tròn môi giống “u” tiếng Việt.', tipEn: 'Rounded back “oo” sound.'},
  {symbol: 'ü', group: 'Vận mẫu đơn', groupEn: 'Simple final', zh: '女儿', py: 'nǚ’ér', vi: 'con gái', en: 'daughter', tip: 'Lưỡi giữ vị trí đọc “i”, nhưng môi chu tròn như “u”; bỏ hai chấm sau j/q/x/y.', tipEn: 'Say “ee” inside while rounding lips tightly for “oo”.'},
  {symbol: 'ai', group: 'Vận mẫu kép', groupEn: 'Compound final', zh: '白色', py: 'báisè', vi: 'màu trắng', en: 'white', tip: 'Đi từ “a” rõ sang “i” nhẹ như “ai” tiếng Việt.', tipEn: 'Glide cleanly from open “a” to “i”.'},
  {symbol: 'ei', group: 'Vận mẫu kép', groupEn: 'Compound final', zh: '杯子', py: 'bēizi', vi: 'cái cốc', en: 'cup', tip: 'Gần như “ây” tiếng Việt.', tipEn: 'Similar to “ay” in “say”.'},
  {symbol: 'ao', group: 'Vận mẫu kép', groupEn: 'Compound final', zh: '苹果', py: 'hǎo', vi: 'tốt, ngon', en: 'good', tip: 'Từ “a” sâu trượt sang “o/u” tròn môi như “ao”.', tipEn: 'Like “ow” in “now”.'},
  {symbol: 'ou', group: 'Vận mẫu kép', groupEn: 'Compound final', zh: '走路', py: 'zǒu', vi: 'đi bộ', en: 'walk', tip: 'Bắt đầu từ “ô” rồi thu tròn miệng sang “u”.', tipEn: 'Glide cleanly from “o” toward “u”.'},
  {symbol: 'an', group: 'Vận mẫu mũi trước', groupEn: 'Front nasal', zh: '米饭', py: 'fàn', vi: 'cơm', en: 'meal', tip: 'Kết thúc bằng đầu lưỡi chạm lợi trên (-n).', tipEn: 'Close cleanly with the tongue tip on the alveolar ridge (-n).'},
  {symbol: 'en', group: 'Vận mẫu mũi trước', groupEn: 'Front nasal', zh: '我们', py: 'wǒmen', vi: 'chúng tôi', en: 'we', tip: 'Âm chính gần “ơ” ngắn khép lại bằng “-n”.', tipEn: 'Short schwa vowel closed by front “-n”.'},
  {symbol: 'ang', group: 'Vận mẫu mũi sau', groupEn: 'Back nasal', zh: '帮忙', py: 'bāngmáng', vi: 'giúp đỡ', en: 'help', tip: 'Mở rộng “a” rồi ngân vang ở cuống lưỡi (-ng).', tipEn: 'Resonant “a” closed deep in the throat with “-ng”.'},
  {symbol: 'eng', group: 'Vận mẫu mũi sau', groupEn: 'Back nasal', zh: '朋友', py: 'péngyou', vi: 'bạn bè', en: 'friend', tip: 'Khép âm mũi sâu ở cuống họng, ngân hơn “en”.', tipEn: 'Back nasal “-ng” distinguishes “eng” clearly from “en”.'},
  {symbol: 'ong', group: 'Vận mẫu mũi sau', groupEn: 'Back nasal', zh: '中文', py: 'Zhōngwén', vi: 'tiếng Trung', en: 'Chinese', tip: 'Tròn môi từ “u” chuyển vào âm mũi “-ng” (gần “ung”).', tipEn: 'Rounded vowel leading into deep back “-ng”.'},
  {symbol: 'ia', group: 'Vận mẫu kết hợp i', groupEn: 'Medial i final', zh: '回家', py: 'huí jiā', vi: 'về nhà', en: 'go home', tip: 'Lướt nhanh qua “i” sang “a”.', tipEn: 'Quick “i” glide into “a”.'},
  {symbol: 'ie', group: 'Vận mẫu kết hợp i', groupEn: 'Medial i final', zh: '姐姐', py: 'jiějie', vi: 'chị gái', en: 'older sister', tip: 'Chuyển từ “i” sang “ê” rõ miệng.', tipEn: 'Glide from “i” into clear “eh”.'},
  {symbol: 'iao', group: 'Vận mẫu kết hợp i', groupEn: 'Medial i final', zh: '学校', py: 'xuéxiào', vi: 'trường học', en: 'school', tip: 'Lướt “i” vào “ao” thật liền mạch.', tipEn: 'Combine quick “i” directly into “ao”.'},
  {symbol: 'iu', group: 'Vận mẫu kết hợp i', groupEn: 'Medial i final', zh: '牛奶', py: 'niúnǎi', vi: 'sữa bò', en: 'milk', tip: 'Dạng viết gọn của “iou”; dấu thanh luôn đặt trên chữ “u”.', tipEn: 'Shortened spelling of “iou”; tone marks always go on “u”.'},
  {symbol: 'ian', group: 'Vận mẫu kết hợp i', groupEn: 'Medial i final', zh: '今天', py: 'jīntiān', vi: 'hôm nay', en: 'today', tip: 'Nghe thiên về “i + en/iɛn”, tránh đọc nặng sang “ian” mở.', tipEn: 'Sounds like “yen” rather than broad open “yan”.'},
  {symbol: 'in', group: 'Vận mẫu kết hợp i', groupEn: 'Medial i final', zh: '音乐', py: 'yīnyuè', vi: 'âm nhạc', en: 'music', tip: 'Đầu lưỡi chạm lợi khi kết thúc, không ngân cuống họng.', tipEn: 'Clean “in” closed by tongue tip.'},
  {symbol: 'iang', group: 'Vận mẫu kết hợp i', groupEn: 'Medial i final', zh: '机场', py: 'jīchǎng', vi: 'sân bay', en: 'airport', tip: 'Lướt “i” sang “ang” ngân vang.', tipEn: 'Glide from “i” into back-nasal “ang”.'},
  {symbol: 'ing', group: 'Vận mẫu kết hợp i', groupEn: 'Medial i final', zh: '明天', py: 'míngtiān', vi: 'ngày mai', en: 'tomorrow', tip: 'Ngân âm mũi sau “-ng”, nghe rõ khác biệt với “in”.', tipEn: 'Held with back nasal resonance, distinct from “in”.'},
  {symbol: 'iong', group: 'Vận mẫu kết hợp i', groupEn: 'Medial i final', zh: '熊猫', py: 'xióngmāo', vi: 'gấu trúc', en: 'panda', tip: 'Chu môi từ “ü”/“i” vào âm mũi “-ng”.', tipEn: 'Rounded palatal glide into “-ng”.'},
  {symbol: 'ua', group: 'Vận mẫu kết hợp u', groupEn: 'Medial u final', zh: '画画儿', py: 'huà huàr', vi: 'vẽ tranh', en: 'draw', tip: 'Lướt từ môi tròn “u” mở rộng sang “a”.', tipEn: 'Smooth glide from “u” into open “a”.'},
  {symbol: 'uo', group: 'Vận mẫu kết hợp u', groupEn: 'Medial u final', zh: '水果', py: 'shuǐguǒ', vi: 'trái cây', en: 'fruit', tip: 'Từ “u” mở sang “ô”, không nhầm với “ou”.', tipEn: 'Glide from “u” to rounded “o”.'},
  {symbol: 'uai', group: 'Vận mẫu kết hợp u', groupEn: 'Medial u final', zh: '很快', py: 'hěn kuài', vi: 'rất nhanh', en: 'very fast', tip: 'Lướt “u” sang “ai” tự nhiên.', tipEn: 'Blend rounded “u” smoothly into “ai”.'},
  {symbol: 'ui', group: 'Vận mẫu kết hợp u', groupEn: 'Medial u final', zh: '对不起', py: 'duìbuqǐ', vi: 'xin lỗi', en: 'sorry', tip: 'Dạng viết gọn của “uei”; dấu thanh luôn nằm trên chữ “i”.', tipEn: 'Shortened spelling of “uei”; tone marks always go on “i”.'},
  {symbol: 'uan', group: 'Vận mẫu kết hợp u', groupEn: 'Medial u final', zh: '喜欢', py: 'xǐhuan', vi: 'thích', en: 'like', tip: 'Chú ý: sau j/q/x/y, “u” đọc là “ü” (“üan”).', tipEn: 'Note: after j/q/x/y, spelled “uan” is pronounced “üan”.'},
  {symbol: 'un', group: 'Vận mẫu kết hợp u', groupEn: 'Medial u final', zh: '春天', py: 'chūntiān', vi: 'mùa xuân', en: 'spring', tip: 'Dạng viết gọn của “uen”; sau j/q/x đọc là “ün”.', tipEn: 'Shortened spelling of “uen”; pronounced “ün” after j/q/x.'},
  {symbol: 'uang', group: 'Vận mẫu kết hợp u', groupEn: 'Medial u final', zh: '黄色', py: 'huángsè', vi: 'màu vàng', en: 'yellow', tip: 'Lướt “u” vào “ang” mở rộng miệng.', tipEn: 'Rounded “u” glide into resonant “ang”.'},
  {symbol: 'ueng', group: 'Vận mẫu kết hợp u', groupEn: 'Medial u final', zh: '老翁', py: 'wēng', vi: 'ông lão', en: 'old man', tip: 'Đứng độc lập viết là “weng”.', tipEn: 'Appears independently spelled as “weng”.'},
  {symbol: 'üe', group: 'Vận mẫu kết hợp ü', groupEn: 'Medial ü final', zh: '学习', py: 'xuéxí', vi: 'học tập', en: 'study', tip: 'Sau j/q/x/y lược hai chấm thành “ue” (như xué, yuè).', tipEn: 'Drops umlaut dots after j/q/x/y (as in xué, yuè).'},
  {symbol: 'üan', group: 'Vận mẫu kết hợp ü', groupEn: 'Medial ü final', zh: '公园', py: 'gōngyuán', vi: 'công viên', en: 'park', tip: 'Lướt từ tròn môi “ü” sang “en/-an”, viết là juan/quan/xuan/yuan.', tipEn: 'Written as juan/quan/xuan/yuan without dots.'},
  {symbol: 'ün', group: 'Vận mẫu kết hợp ü', groupEn: 'Medial ü final', zh: '白云', py: 'báiyún', vi: 'mây trắng', en: 'white cloud', tip: 'Tròn môi suốt khi kết thúc bằng “-n”, viết là jun/qun/xun/yun.', tipEn: 'Written as jun/qun/xun/yun without dots.'},
];

export const pinyinSandhiRules: PinyinSandhiRule[] = [
  {
    id: 'tone3',
    title: 'Hai thanh 3 liền nhau',
    titleEn: 'Two consecutive 3rd tones',
    summary: 'Khi hai thanh 3 đứng cạnh nhau trong cùng một cụm từ, âm tiết đầu tiên được đọc gần như thanh 2 để câu nói tự nhiên. Pinyin trên mặt chữ vẫn giữ thanh 3 gốc.',
    summaryEn: 'When two 3rd-tone syllables occur together in a word or phrase, the first sounds like a 2nd tone in natural speech while dictionary pinyin retains both 3rd-tone marks.',
    examples: [
      {zh: '你好', dictPy: 'nǐ hǎo', spokenPy: 'ní hǎo', vi: 'xin chào', en: 'hello'},
      {zh: '很好', dictPy: 'hěn hǎo', spokenPy: 'hén hǎo', vi: 'rất tốt', en: 'very good'},
      {zh: '水果', dictPy: 'shuǐguǒ', spokenPy: 'shuí guǒ', vi: 'trái cây', en: 'fruit'},
    ],
  },
  {
    id: 'bu',
    title: 'Biến điệu của 不 (bù)',
    titleEn: 'Tone sandhi of 不 (bù)',
    summary: 'Từ “不” vốn mang thanh 4 (bù), nhưng khi đứng trước một âm tiết thanh 4 khác sẽ đổi thành thanh 2 (bú). Trước thanh 1, 2, 3 vẫn đọc giữ nguyên bù.',
    summaryEn: 'The negation word 不 carries a 4th tone by default, shifts to a 2nd tone (bú) right before another 4th tone, and remains bù before tones 1, 2, and 3.',
    examples: [
      {zh: '不是', dictPy: 'bú shì', spokenPy: 'bú shì', vi: 'không phải', en: 'is not'},
      {zh: '不去', dictPy: 'bú qù', spokenPy: 'bú qù', vi: 'không đi', en: 'not going'},
      {zh: '不喝', dictPy: 'bù hē', spokenPy: 'bù hē', vi: 'không uống', en: 'do not drink'},
    ],
  },
  {
    id: 'yi',
    title: 'Biến điệu của 一 (yī)',
    titleEn: 'Tone sandhi of 一 (yī)',
    summary: 'Chữ “一” đọc yī khi đứng cuối, đếm số hoặc thứ tự (như 第一); đổi sang thanh 2 (yí) trước thanh 4; và đổi sang thanh 4 (yì) trước thanh 1, 2, 3.',
    summaryEn: 'Number 一 reads yī in counting or ordinals (e.g., 第一), shifts to yí (2nd tone) before a 4th tone, and shifts to yì (4th tone) before tones 1, 2, and 3.',
    examples: [
      {zh: '一个', dictPy: 'yí ge', spokenPy: 'yí ge', vi: 'một cái', en: 'one item'},
      {zh: '一起', dictPy: 'yìqǐ', spokenPy: 'yì qǐ', vi: 'cùng nhau', en: 'together'},
      {zh: '第一', dictPy: 'dìyī', spokenPy: 'dì yī', vi: 'thứ nhất', en: 'first'},
    ],
  },
];

export const pinyinSets: PinyinSetMeta[] = [
  {
    id: 'tones',
    title: 'Nhận diện 5 thanh điệu',
    titleEn: 'Recognize the 5 tones',
    description: 'Phân biệt thanh 1–4 và thanh nhẹ qua âm tiết quen thuộc.',
    descriptionEn: 'Distinguish tones 1–4 and the neutral tone on core syllables.',
    tone: 'mint',
  },
  {
    id: 'initials',
    title: 'Phân biệt thanh mẫu dễ nhầm',
    titleEn: 'Confusable initials',
    description: 'Luyện b/p, d/t, g/k, j/q/x và nhóm uốn lưỡi zh/ch/sh/r.',
    descriptionEn: 'Practice b/p, d/t, g/k, j/q/x, and retroflex initials zh/ch/sh/r.',
    tone: 'blue',
  },
  {
    id: 'finals',
    title: 'Vận mẫu & quy tắc ghép âm',
    titleEn: 'Finals & spelling rules',
    description: 'Cách lược dấu “ü”, vị trí dấu thanh trên “iu/ui” và âm mũi -n/-ng.',
    descriptionEn: 'Handling ü dots, tone placement on iu/ui, and -n/-ng endings.',
    tone: 'coral',
  },
  {
    id: 'sandhi',
    title: 'Biến điệu 一, 不 và thanh 3',
    titleEn: 'Tone sandhi in real speech',
    description: 'Nhận ra khi nào thanh điệu đổi âm trong cụm từ thực tế.',
    descriptionEn: 'Recognize when spoken tones shift in multi-syllable phrases.',
    tone: 'mint',
  },
];

type RawChoice = {
  id: string;
  set: PinyinSetMeta['id'];
  prompt: string;
  promptEn: string;
  zh?: string;
  pinyin?: string;
  options: {id: string; text: string; textEn?: string}[];
  answer: string;
  explanation: string;
  explanationEn: string;
  concept: string;
  legacy?: boolean;
};

const rawToneLegacy: RawChoice[] = [
  {zh: '妈', py: 'mā', tone: 1},
  {zh: '麻', py: 'má', tone: 2},
  {zh: '马', py: 'mǎ', tone: 3},
  {zh: '骂', py: 'mà', tone: 4},
  {zh: '你', py: 'nǐ', tone: 3},
  {zh: '好', py: 'hǎo', tone: 3},
  {zh: '是', py: 'shì', tone: 4},
  {zh: '书', py: 'shū', tone: 1},
  {zh: '人', py: 'rén', tone: 2},
  {zh: '吗', py: 'ma', tone: 5},
].map((x, i) => ({
  id: `tone-${i + 1}`,
  set: 'tones',
  prompt: `“${x.py}” mang thanh nào?`,
  promptEn: `Which tone does “${x.py}” have?`,
  zh: x.zh,
  pinyin: x.py,
  options: [
    {id: '1', text: 'Thanh 1 · cao và ngang', textEn: 'Tone 1 · high and level'},
    {id: '2', text: 'Thanh 2 · đi lên', textEn: 'Tone 2 · rising'},
    {id: '3', text: 'Thanh 3 · thấp', textEn: 'Tone 3 · dipping low'},
    {id: '4', text: 'Thanh 4 · đi xuống', textEn: 'Tone 4 · falling'},
    {id: '5', text: 'Thanh nhẹ', textEn: 'Neutral tone'},
  ],
  answer: String(x.tone),
  explanation: `${x.zh} (${x.py}) là ${x.tone === 5 ? 'thanh nhẹ' : `thanh ${x.tone}`}. Đây là bài nhận diện ký hiệu, chưa đánh giá âm thanh bạn phát ra.`,
  explanationEn: `${x.zh} (${x.py}) has ${x.tone === 5 ? 'a neutral tone' : `tone ${x.tone}`}. This checks tone-mark recognition, not the sound of your voice.`,
  concept: `tone-${x.tone}`,
  legacy: true,
}));

const extraChoices: RawChoice[] = [
  {
    id: 'pinyin-tone-11',
    set: 'tones',
    prompt: 'Âm tiết “fēi” trong “fēijī” (máy bay) mang thanh nào?',
    promptEn: 'Which tone does “fēi” carry in “fēijī” (airplane)?',
    options: [
      {id: '1', text: 'Thanh 1 · ngang cao', textEn: 'Tone 1 · high and level'},
      {id: '2', text: 'Thanh 2 · đi lên', textEn: 'Tone 2 · rising'},
      {id: '3', text: 'Thanh 3 · thấp', textEn: 'Tone 3 · dipping low'},
      {id: '4', text: 'Thanh 4 · đi xuống', textEn: 'Tone 4 · falling'},
    ],
    answer: '1',
    explanation: '飞机 (fēijī) gồm hai âm tiết đều ở thanh 1, đọc cao và đều.',
    explanationEn: '飞机 (fēijī) has two 1st-tone syllables kept high and level.',
    concept: 'tone-1',
  },
  {
    id: 'pinyin-tone-12',
    set: 'tones',
    prompt: 'Âm tiết “xué” trong “xuéxí” (học tập) mang thanh nào?',
    promptEn: 'Which tone does “xué” carry in “xuéxí” (study)?',
    options: [
      {id: '1', text: 'Thanh 1 · ngang cao', textEn: 'Tone 1 · high and level'},
      {id: '2', text: 'Thanh 2 · đi lên', textEn: 'Tone 2 · rising'},
      {id: '3', text: 'Thanh 3 · thấp', textEn: 'Tone 3 · dipping low'},
      {id: '4', text: 'Thanh 4 · đi xuống', textEn: 'Tone 4 · falling'},
    ],
    answer: '2',
    explanation: '学习 (xuéxí) có cả hai âm tiết ở thanh 2 đi lên mượt mà.',
    explanationEn: '学习 (xuéxí) uses rising 2nd tones on both syllables.',
    concept: 'tone-2',
  },
  {
    id: 'pinyin-init-1',
    set: 'initials',
    prompt: 'Chữ “怕” (sợ) dùng thanh mẫu bật hơi nào để phân biệt với “爸” (bà)?',
    promptEn: 'Which aspirated initial does “怕” (afraid) use to contrast with “爸” (dad)?',
    options: [
      {id: 'p', text: 'p · môi bật hơi mạnh', textEn: 'p · strongly aspirated bilabial'},
      {id: 'b', text: 'b · môi không bật hơi', textEn: 'b · unaspirated bilabial'},
      {id: 'm', text: 'm · âm mũi', textEn: 'm · nasal'},
      {id: 'f', text: 'f · răng môi', textEn: 'f · labiodental'},
    ],
    answer: 'p',
    explanation: '怕 (pà) đọc bật hơi với thanh mẫu p, còn 爸 (bà) không bật hơi.',
    explanationEn: '怕 (pà) starts with aspirated p, whereas 爸 (bà) uses unaspirated b.',
    concept: 'initial-p',
  },
  {
    id: 'pinyin-init-2',
    set: 'initials',
    prompt: 'Trong cặp d / t, chữ “他” (anh ấy) có bật hơi khi phát âm không?',
    promptEn: 'Between d and t, is “他” (he) pronounced with aspiration?',
    options: [
      {id: 't', text: 'Có bật hơi · thanh mẫu t', textEn: 'Yes, aspirated · initial t'},
      {id: 'd', text: 'Không bật hơi · thanh mẫu d', textEn: 'No aspiration · initial d'},
      {id: 'n', text: 'Âm mũi · thanh mẫu n', textEn: 'Nasal · initial n'},
    ],
    answer: 't',
    explanation: '他 (tā) bắt đầu bằng t bật hơi; còn 大 (dà) bắt đầu bằng d không bật hơi.',
    explanationEn: '他 (tā) begins with aspirated t, unlike unaspirated 大 (dà).',
    concept: 'initial-t',
  },
  {
    id: 'pinyin-init-3',
    set: 'initials',
    prompt: 'Chữ “开” (mở) bắt đầu bằng thanh mẫu bật hơi nào?',
    promptEn: 'Which aspirated initial begins “开” (to open)?',
    options: [
      {id: 'k', text: 'k · cuống lưỡi bật hơi', textEn: 'k · aspirated velar'},
      {id: 'g', text: 'g · cuống lưỡi không bật hơi', textEn: 'g · unaspirated velar'},
      {id: 'h', text: 'h · hơi xát ở họng', textEn: 'h · velar fricative'},
    ],
    answer: 'k',
    explanation: '开 (kāi) bật hơi ở cuống lưỡi với thanh mẫu k, phân biệt với 该 (gāi).',
    explanationEn: '开 (kāi) uses aspirated velar k, contrasting with unaspirated 该 (gāi).',
    concept: 'initial-k',
  },
  {
    id: 'pinyin-init-4',
    set: 'initials',
    prompt: 'Trong nhóm j / q / x, chữ “七” (số bảy) dùng thanh mẫu bật hơi nào?',
    promptEn: 'Within j / q / x, which aspirated initial starts “七” (seven)?',
    options: [
      {id: 'q', text: 'q · mặt lưỡi bật hơi', textEn: 'q · aspirated palatal'},
      {id: 'j', text: 'j · mặt lưỡi không bật hơi', textEn: 'j · unaspirated palatal'},
      {id: 'x', text: 'x · hơi xát nhẹ', textEn: 'x · palatal fricative'},
    ],
    answer: 'q',
    explanation: '七 (qī) bắt đầu bằng q bật hơi, khác với 鸡 (jī) không bật hơi và 西 (xī).',
    explanationEn: '七 (qī) uses aspirated q, distinct from unaspirated 鸡 (jī) and 西 (xī).',
    concept: 'initial-q',
  },
  {
    id: 'pinyin-init-5',
    set: 'initials',
    prompt: 'Chữ “学” (học) đứng trước mặt lưỡi và có luồng hơi xát êm, viết bằng thanh mẫu nào?',
    promptEn: 'Which smooth palatal fricative initial starts “学” (study)?',
    options: [
      {id: 'x', text: 'x · mặt lưỡi xát', textEn: 'x · palatal fricative'},
      {id: 'sh', text: 'sh · đầu lưỡi cong', textEn: 'sh · retroflex'},
      {id: 's', text: 's · răng thẳng lưỡi', textEn: 's · dental fricative'},
    ],
    answer: 'x',
    explanation: '学 (xué) dùng thanh mẫu x và không cong đầu lưỡi như sh.',
    explanationEn: '学 (xué) uses flat-tongue palatal x rather than retroflex sh.',
    concept: 'initial-x',
  },
  {
    id: 'pinyin-init-6',
    set: 'initials',
    prompt: 'Chữ “中” (trung tâm, trong 中国) yêu cầu cong đầu lưỡi là thanh mẫu nào?',
    promptEn: 'Which curled-tongue retroflex initial starts “中” (center, in 中国)?',
    options: [
      {id: 'zh', text: 'zh · cong lưỡi không bật hơi', textEn: 'zh · unaspirated retroflex'},
      {id: 'z', text: 'z · thẳng lưỡi không bật hơi', textEn: 'z · unaspirated dental'},
      {id: 'ch', text: 'ch · cong lưỡi bật hơi', textEn: 'ch · aspirated retroflex'},
    ],
    answer: 'zh',
    explanation: '中 (zhōng) dùng thanh mẫu cong lưỡi zh, khác với z thẳng lưỡi trong 早 (zǎo).',
    explanationEn: '中 (zhōng) uses retroflex zh, unlike flat-tongue z in 早 (zǎo).',
    concept: 'initial-zh',
  },
  {
    id: 'pinyin-init-7',
    set: 'initials',
    prompt: 'Chữ “茶” (trà) bật luồng hơi rõ khi đầu lưỡi cong lên là thanh mẫu nào?',
    promptEn: 'Which aspirated retroflex initial begins “茶” (tea)?',
    options: [
      {id: 'ch', text: 'ch · cong lưỡi bật hơi', textEn: 'ch · aspirated retroflex'},
      {id: 'c', text: 'c · thẳng lưỡi bật hơi', textEn: 'c · aspirated dental'},
      {id: 'zh', text: 'zh · cong lưỡi không bật hơi', textEn: 'zh · unaspirated retroflex'},
    ],
    answer: 'ch',
    explanation: '茶 (chá) đọc với ch cong lưỡi bật hơi, phân biệt với c thẳng lưỡi trong 菜 (cài).',
    explanationEn: '茶 (chá) starts with aspirated retroflex ch, unlike dental c in 菜 (cài).',
    concept: 'initial-ch',
  },
  {
    id: 'pinyin-init-8',
    set: 'initials',
    prompt: 'Để phân biệt “十” (số mười) với “四” (số bốn), chữ “十” dùng thanh mẫu nào?',
    promptEn: 'To contrast “十” (ten) from “四” (four), which initial does “十” use?',
    options: [
      {id: 'sh', text: 'sh · đầu lưỡi cong', textEn: 'sh · retroflex fricative'},
      {id: 's', text: 's · đầu lưỡi thẳng', textEn: 's · dental fricative'},
      {id: 'x', text: 'x · mặt lưỡi sát vòm cứng', textEn: 'x · palatal fricative'},
    ],
    answer: 'sh',
    explanation: '十 (shí) đọc cong lưỡi, khác rõ với 四 (sì) đọc thẳng lưỡi.',
    explanationEn: '十 (shí) curls the tongue tip (sh), contrasting with flat-tongue 四 (sì).',
    concept: 'initial-sh',
  },
  {
    id: 'pinyin-init-9',
    set: 'initials',
    prompt: 'Thanh mẫu “c” trong chữ “菜” (món ăn, rau) khác với “z” ở điểm nào?',
    promptEn: 'How does initial “c” in “菜” (dish; vegetable) differ from “z”?',
    options: [
      {id: 'asp', text: 'Thẳng lưỡi và bật luồng hơi mạnh', textEn: 'Flat tongue with strong aspiration'},
      {id: 'curl', text: 'Cong đầu lưỡi lên vòm cứng', textEn: 'Curled tongue tip against the palate'},
      {id: 'soft', text: 'Không bật hơi và khép hai môi', textEn: 'Unaspirated with closed lips'},
    ],
    answer: 'asp',
    explanation: 'c và z đều đặt đầu lưỡi thẳng sau răng cửa trên, nhưng c (cài) bật hơi còn z (zài) không bật hơi.',
    explanationEn: 'Both c and z are flat-tongue dental affricates, but c is strongly aspirated.',
    concept: 'initial-c',
  },
  {
    id: 'pinyin-init-10',
    set: 'initials',
    prompt: 'Khi phát âm thanh mẫu “r” trong chữ “热” (nóng), lưỡi đặt như thế nào?',
    promptEn: 'How is the tongue positioned for initial “r” in “热” (hot)?',
    options: [
      {id: 'curl', text: 'Cong đầu lưỡi lên vòm cứng, không rung mạnh lưỡi', textEn: 'Curl tongue tip near the hard palate without trilling'},
      {id: 'flat', text: 'Đặt phẳng đầu lưỡi sau răng dưới giống “l”', textEn: 'Rest flat behind lower teeth like “l”'},
      {id: 'lip', text: 'Chạm nhẹ hai môi vào nhau', textEn: 'Lightly press both lips together'},
    ],
    answer: 'curl',
    explanation: '热 (rè) dùng vị trí cong lưỡi giống sh nhưng rung nhẹ dây thanh, không rung đầu lưỡi.',
    explanationEn: '热 (rè) holds the curled sh position with gentle vocal voicing, not a trilled r.',
    concept: 'initial-r',
  },
  {
    id: 'pinyin-final-1',
    set: 'finals',
    prompt: 'Khi ghép q + ü (ví dụ chữ “去”, đi), quy tắc pinyin chuẩn viết thế nào?',
    promptEn: 'When combining q + ü (as in “去”, to go), how is standard pinyin written?',
    options: [
      {id: 'qu', text: 'qu · bỏ hai chấm trên ü', textEn: 'qu · drop the two dots on ü'},
      {id: 'qü', text: 'qü · giữ nguyên hai chấm', textEn: 'qü · keep both dots'},
      {id: 'qiu', text: 'qiu · đổi thành vần iu', textEn: 'qiu · switch to final iu'},
    ],
    answer: 'qu',
    explanation: 'Sau j, q, x, y, âm ü luôn lược bỏ hai dấu chấm nên q + ü viết là qu (去 qù), vẫn đọc tròn môi ü.',
    explanationEn: 'After j, q, x, y, ü always drops the two dots while keeping the rounded ü sound.',
    concept: 'final-u-umlaut',
  },
  {
    id: 'pinyin-final-2',
    set: 'finals',
    prompt: 'Vì sao “女” (nǚ, phụ nữ) và “绿” (lǜ, xanh lá) giữ nguyên dấu hai chấm trên “ü”?',
    promptEn: 'Why do “女” (nǚ) and “绿” (lǜ) keep the two dots over “ü”?',
    options: [
      {id: 'distinguish', text: 'Vì n và l ghép được với cả u lẫn ü nên phải giữ để phân biệt', textEn: 'Because n and l pair with both u and ü, so the dots prevent confusion'},
      {id: 'tone', text: 'Vì chỉ chữ mang thanh 3 và thanh 4 mới có hai chấm', textEn: 'Because only tones 3 and 4 require dots'},
      {id: 'decor', text: 'Chỉ là ký hiệu trang trí trong từ điển', textEn: 'It is purely decorative in dictionaries'},
    ],
    answer: 'distinguish',
    explanation: 'n và l có cặp đối lập thực sự như nǔ vs nǚ, lù (đường) vs lǜ (xanh lá), nên cần giữ dấu hai chấm.',
    explanationEn: 'Since n and l contrast u vs ü (such as lù road vs lǜ green), the two dots remain.',
    concept: 'final-u-umlaut',
  },
  {
    id: 'pinyin-final-3',
    set: 'finals',
    prompt: 'Trong âm tiết “liù” (chữ 六, số sáu), dấu thanh luôn đặt trên chữ cái nào của vần “iu”?',
    promptEn: 'In “liù” (六, six), which vowel carries the tone mark in final “iu”?',
    options: [
      {id: 'u', text: 'Đặt trên chữ “u” (chữ cái đứng sau)', textEn: 'On “u” (the second letter)'},
      {id: 'i', text: 'Đặt trên chữ “i” (chữ cái đứng đầu)', textEn: 'On “i” (the first letter)'},
      {id: 'none', text: 'Vần iu không đánh dấu thanh', textEn: 'The final iu takes no tone mark'},
    ],
    answer: 'u',
    explanation: 'Hai vần viết gọn “iu” và “ui” luôn đánh dấu thanh lên chữ cái đứng sau: liù, niú, duì, shuǐ.',
    explanationEn: 'In shortened finals “iu” and “ui”, the tone mark always sits on the second vowel.',
    concept: 'final-iu-ui',
  },
  {
    id: 'pinyin-final-4',
    set: 'finals',
    prompt: 'Với vần “ui” trong chữ “水” (nước), cách đánh dấu thanh đúng là gì?',
    promptEn: 'In “水” (water) with final “ui”, which spelling has the tone mark in the right place?',
    options: [
      {id: 'i', text: 'shuǐ · dấu thanh trên “i”', textEn: 'shuǐ · tone mark on “i”'},
      {id: 'u', text: 'shǔi · dấu thanh trên “u”', textEn: 'shǔi · tone mark on “u”'},
      {id: 'e', text: 'shuěi · ghi thêm chữ “e” ở giữa', textEn: 'shuěi · keep a written “e”'},
    ],
    answer: 'i',
    explanation: 'Vần “uei” viết gọn thành “ui” khi có thanh mẫu và đặt dấu thanh ở chữ cái sau: shuǐ.',
    explanationEn: 'Initial + uei simplifies to “ui” with the tone mark on the second letter: shuǐ.',
    concept: 'final-iu-ui',
  },
  {
    id: 'pinyin-final-5',
    set: 'finals',
    prompt: 'Chữ “i” trong “吃 (chī)”, “是 (shì)”, “四 (sì)” được phát âm thế nào?',
    promptEn: 'How is the vowel “i” pronounced in “吃 (chī)”, “是 (shì)”, and “四 (sì)”?',
    options: [
      {id: 'buzz', text: 'Giữ nguyên khẩu hình phụ âm đầu, nghe gần “ư” chứ không đọc là “i”', textEn: 'Keep the consonant tongue posture; it sounds buzzed rather than “ee”'},
      {id: 'ee', text: 'Đọc thành âm “i” rõ như trong “一 yī”', textEn: 'Read as a clear “ee” like in “yī”'},
      {id: 'oo', text: 'Chu tròn môi đọc như “u”', textEn: 'Round the lips like “oo”'},
    ],
    answer: 'buzz',
    explanation: 'Sau zh, ch, sh, r và z, c, s, chữ “i” chỉ dùng để kéo dài phần âm của phụ âm đầu.',
    explanationEn: 'After zh/ch/sh/r and z/c/s, written “i” voices the consonant position instead of “ee”.',
    concept: 'final-apical-i',
  },
  {
    id: 'pinyin-final-6',
    set: 'finals',
    prompt: 'Cặp vần “en” và “eng” khác nhau chủ yếu ở vị trí nào?',
    promptEn: 'What mainly distinguishes finals “en” and “eng”?',
    options: [
      {id: 'nasal', text: '“en” khép đầu lưỡi ở lợi trên (-n), còn “eng” ngân sâu ở cuống lưỡi (-ng)', textEn: '“en” closes with the tongue tip (-n), while “eng” resonates at the back (-ng)'},
      {id: 'lip', text: '“eng” phải chu tròn môi hơn “en”', textEn: '“eng” rounds the lips more tightly than “en”'},
      {id: 'tone', text: '“en” chỉ đi với thanh 1 và 2', textEn: '“en” only pairs with tones 1 and 2'},
    ],
    answer: 'nasal',
    explanation: 'Âm mũi trước -n kết thúc bằng đầu lưỡi, âm mũi sau -ng mở cuống họng và ngân vang hơn (như 朋友 péngyou).',
    explanationEn: 'Front nasal -n uses the tongue tip; back nasal -ng pulls back to resonate.',
    concept: 'final-nasal',
  },
  {
    id: 'pinyin-final-7',
    set: 'finals',
    prompt: 'Âm tiết “xuǎn” (trong 选, chọn) có chữ “u” thực chất đọc theo nguyên âm nào?',
    promptEn: 'In “xuǎn” (to choose), how is the written “u” pronounced?',
    options: [
      {id: 'umlaut', text: 'Đọc tròn môi “ü” (tức üan) vì x chỉ đi với nhóm ü', textEn: 'Pronounced as rounded “ü” (üan) since x never pairs with regular “u”'},
      {id: 'plain', text: 'Đọc giống chữ “u” trong “guān”', textEn: 'Pronounced like plain “u” in “guān”'},
      {id: 'o', text: 'Đọc thành âm “ô” như “zǒu”', textEn: 'Pronounced like “o” in “zǒu”'},
    ],
    answer: 'umlaut',
    explanation: 'j/q/x không bao giờ ghép với “u” thường, nên các vần juan/quan/xuan đều đọc tròn môi theo “üan”.',
    explanationEn: 'j/q/x never combine with regular “u”, so juan/quan/xuan always pronounce rounded “üan”.',
    concept: 'final-u-umlaut',
  },
  {
    id: 'pinyin-final-8',
    set: 'finals',
    prompt: 'Hai vần dễ nhầm là “uo” và “ou”. Trong chữ “都” (dōu, đều), âm cuối đi theo hướng nào?',
    promptEn: 'Between “uo” and “ou”, how does the final in “都” (dōu, all) glide?',
    options: [
      {id: 'ou', text: 'Bắt đầu từ “o” rồi khép nhẹ sang “u” (vần ou)', textEn: 'Starts from “o” and glides toward “u” (final ou)'},
      {id: 'uo', text: 'Bắt đầu từ “u” rồi mở sang “o” (vần uo)', textEn: 'Starts from “u” and opens toward “o” (final uo)'},
      {id: 'ao', text: 'Bắt đầu từ “a” mở rộng sang “o”', textEn: 'Starts from wide “a” toward “o”'},
    ],
    answer: 'ou',
    explanation: '都 (dōu) dùng vần “ou” (bắt đầu bằng o rồi thu về u), khác với 多 (duō) dùng vần “uo”.',
    explanationEn: '都 (dōu) glides from o to u, opposite to 多 (duō) which moves from u to o.',
    concept: 'final-ou-uo',
  },
  {
    id: 'pinyin-sandhi-1',
    set: 'sandhi',
    prompt: 'Khi nói tự nhiên cụm “你好” (hai thanh 3 liền nhau), âm tiết đầu “你” thường đọc thành thanh nào?',
    promptEn: 'In natural speech for “你好” (two 3rd tones), how does the first syllable “你” sound?',
    options: [
      {id: '2', text: 'Đọc như thanh 2 (đi lên)', textEn: 'Sounds like a rising 2nd tone'},
      {id: '3', text: 'Giữ cả hai âm thật thấp', textEn: 'Keep both syllables low dipping'},
      {id: '5', text: 'Đọc thành thanh nhẹ ngắn', textEn: 'Turns into a neutral tone'},
    ],
    answer: '2',
    explanation: 'Hai thanh 3 liền nhau: thanh 3 thứ nhất biến điệu đọc giống thanh 2, nên 你好 nghe như ní hǎo.',
    explanationEn: 'When two 3rd tones meet, the first shifts to sound like a 2nd tone (ní hǎo).',
    concept: 'sandhi-tone3',
  },
  {
    id: 'pinyin-sandhi-2',
    set: 'sandhi',
    prompt: 'Trong câu giao tiếp hằng ngày, cụm “很好” (hěn hǎo) được đọc biến điệu thế nào?',
    promptEn: 'In everyday conversation, how is “很好” (hěn hǎo) pronounced with tone sandhi?',
    options: [
      {id: 'h2', text: 'Chữ đầu đọc như thanh 2, chữ sau giữ thanh 3', textEn: 'First syllable sounds like tone 2, second stays tone 3'},
      {id: 'h4', text: 'Chữ đầu đổi thành thanh 4', textEn: 'First syllable shifts to tone 4'},
      {id: 'h1', text: 'Cả hai đổi thành thanh 1', textEn: 'Both shift to tone 1'},
    ],
    answer: 'h2',
    explanation: '很好 gồm hai thanh 3 liền nhau nên âm đầu chuyển nhẹ sang thanh 2 đi lên (nghe như hén hǎo).',
    explanationEn: 'Two 3rd tones side by side turn the first syllable into a rising tone (hén hǎo).',
    concept: 'sandhi-tone3',
  },
  {
    id: 'pinyin-sandhi-3',
    set: 'sandhi',
    prompt: 'Áp dụng quy tắc biến điệu hai thanh 3, từ “可以” (có thể) khi nói nhanh đọc thế nào?',
    promptEn: 'Applying 3rd-tone sandhi, how does “可以” (can; may) sound in normal speech?',
    options: [
      {id: 'ke2', text: 'Âm đầu “可” lên giọng như thanh 2, rồi hạ “以” xuống thanh 3', textEn: 'First syllable rises like tone 2, second dips into tone 3'},
      {id: 'ke4', text: 'Cả hai đều đọc mạnh thành thanh 4', textEn: 'Both read sharply as tone 4'},
      {id: 'ke5', text: 'Âm đầu đọc lướt thành thanh nhẹ', textEn: 'First syllable reduces to neutral'},
    ],
    answer: 'ke2',
    explanation: '可以 có hai thanh 3 (kě + yǐ), nên âm đầu được đọc như thanh 2 để tránh hụt hơi.',
    explanationEn: 'With kě + yǐ, the first syllable shifts toward tone 2 for smooth flow.',
    concept: 'sandhi-tone3',
  },
  {
    id: 'pinyin-sandhi-4',
    set: 'sandhi',
    prompt: 'Trong từ “不是” (không phải), “不” đứng trước thanh 4 (shì). “不” biến điệu thành thanh mấy?',
    promptEn: 'In “不是” (is not), “不” precedes a 4th tone (shì). Which tone does “不” take?',
    options: [
      {id: '2', text: 'Thanh 2 · đọc cao lên để nối vào shì', textEn: 'Tone 2 · rises cleanly into shì'},
      {id: '4', text: 'Giữ nguyên thanh 4', textEn: 'Stays tone 4'},
      {id: '1', text: 'Đổi thành thanh 1 ngang', textEn: 'Changes to level tone 1'},
    ],
    answer: '2',
    explanation: 'Quy tắc biến điệu của 不: trước một âm tiết thanh 4 (như 是 shì), 不 đổi từ thanh 4 sang thanh 2.',
    explanationEn: 'Before another 4th-tone syllable like shì, 不 always shifts to a 2nd tone.',
    concept: 'sandhi-bu',
  },
  {
    id: 'pinyin-sandhi-5',
    set: 'sandhi',
    prompt: 'Với cụm “不去” (không đi, gồm 不 + qù thanh 4), cách phát âm tự nhiên là gì?',
    promptEn: 'In “不去” (not going), combining 不 + 4th-tone qù, how is it spoken naturally?',
    options: [
      {id: '2-4', text: 'Chữ “不” đọc lên thành thanh 2, giữ “去” ở thanh 4', textEn: '“不” rises as tone 2 while “去” stays tone 4'},
      {id: '4-4', text: 'Cả hai giữ nguyên thanh 4 rời rạc', textEn: 'Keep both syllables in tone 4'},
      {id: '1-4', text: 'Chữ “不” đọc thành thanh 1', textEn: '“不” reads as tone 1'},
    ],
    answer: '2-4',
    explanation: 'Vì 去 mang thanh 4 nên 不 chuyển thành thanh 2 đi lên trước khi rơi nhanh xuống qù.',
    explanationEn: 'Because qù is 4th tone, 不 switches to a rising 2nd tone.',
    concept: 'sandhi-bu',
  },
  {
    id: 'pinyin-sandhi-6',
    set: 'sandhi',
    prompt: 'Khi “不” đứng trước thanh 1 như trong “不喝” (không uống), thanh điệu của “不” có đổi không?',
    promptEn: 'When “不” precedes a 1st tone as in “不喝” (not drinking), does its tone change?',
    options: [
      {id: 'stay4', text: 'Không đổi · giữ nguyên thanh 4 gốc', textEn: 'No change · remains 4th tone'},
      {id: 'turn2', text: 'Đổi thành thanh 2', textEn: 'Changes to 2nd tone'},
      {id: 'turn3', text: 'Đổi thành thanh 3', textEn: 'Changes to 3rd tone'},
    ],
    answer: 'stay4',
    explanation: '不 chỉ đổi thành thanh 2 trước thanh 4; trước thanh 1, 2, 3 (như 不喝, 不忙, 不好) vẫn giữ thanh 4 gốc.',
    explanationEn: '不 only shifts before 4th tones; before tones 1, 2, or 3 it retains its 4th tone.',
    concept: 'sandhi-bu',
  },
  {
    id: 'pinyin-sandhi-7',
    set: 'sandhi',
    prompt: 'Chữ “一” đứng trước thanh 4 như trong “一个” (một cái) biến điệu thành thanh nào?',
    promptEn: 'In “一个” (one item), before a 4th tone, which tone does “一” shift to?',
    options: [
      {id: '2', text: 'Thanh 2 đi lên (trước thanh 4 gè)', textEn: 'Rising 2nd tone (before 4th-tone gè)'},
      {id: '1', text: 'Thanh 1 ngang cao', textEn: 'Level 1st tone'},
      {id: '4', text: 'Thanh 4 đi xuống', textEn: 'Falling 4th tone'},
    ],
    answer: '2',
    explanation: 'Một chữ “一” đứng trước âm tiết thanh 4 (như 一个, 一样) luôn đổi sang thanh 2.',
    explanationEn: 'Before a 4th-tone syllable (such as 一个 or 一样), 一 shifts to a 2nd tone.',
    concept: 'sandhi-yi',
  },
  {
    id: 'pinyin-sandhi-8',
    set: 'sandhi',
    prompt: 'Trong từ “一起” (cùng nhau), “一” đứng trước thanh 3 (qǐ). Ta đọc “一” thành thanh gì?',
    promptEn: 'In “一起” (together), “一” precedes 3rd-tone qǐ. How is “一” pronounced?',
    options: [
      {id: '4', text: 'Thanh 4 đi xuống rõ ràng', textEn: 'Falling 4th tone'},
      {id: '2', text: 'Thanh 2 đi lên', textEn: 'Rising 2nd tone'},
      {id: '1', text: 'Giữ thanh 1 gốc', textEn: 'Keep base 1st tone'},
    ],
    answer: '4',
    explanation: 'Trước các thanh 1, 2 và 3 (như 一天, 一直, 一起), chữ “一” chuyển sang đọc thanh 4.',
    explanationEn: 'Before tones 1, 2, or 3 (as in 一起), 一 shifts to a falling 4th tone.',
    concept: 'sandhi-yi',
  },
  {
    id: 'pinyin-sandhi-9',
    set: 'sandhi',
    prompt: 'Trong “一天” (một ngày), “一” đứng trước thanh 1 (tiān). Vậy “一” đọc theo thanh nào?',
    promptEn: 'In “一天” (one day), “一” precedes 1st-tone tiān. Which tone does “一” use?',
    options: [
      {id: '4', text: 'Thanh 4 · hạ dứt khoát trước tiān', textEn: 'Tone 4 · drops cleanly before tiān'},
      {id: '2', text: 'Thanh 2 · đi lên', textEn: 'Tone 2 · rising'},
      {id: '1', text: 'Thanh 1 · giữ nguyên', textEn: 'Tone 1 · stays level'},
    ],
    answer: '4',
    explanation: 'Vì 天 mang thanh 1 nên “一” đứng trước chuyển sang thanh 4 (tương tự trước thanh 2, 3).',
    explanationEn: 'Since tiān is 1st tone, 一 shifts to 4th tone just as before tones 2 and 3.',
    concept: 'sandhi-yi',
  },
  {
    id: 'pinyin-sandhi-10',
    set: 'sandhi',
    prompt: 'Trong số thứ tự “第一” (thứ nhất), chữ “一” ở vị trí cuối dùng thanh nào?',
    promptEn: 'In the ordinal “第一” (first), which tone does “一” carry at the end?',
    options: [
      {id: '1', text: 'Giữ nguyên thanh 1 gốc', textEn: 'Retains its original 1st tone'},
      {id: '4', text: 'Đổi thành thanh 4', textEn: 'Changes to 4th tone'},
      {id: '2', text: 'Đổi thành thanh 2', textEn: 'Changes to 2nd tone'},
    ],
    answer: '1',
    explanation: 'Khi đếm số, đứng một mình, hoặc chỉ số thứ tự (như 第一, 一月, 星期一), 一 luôn giữ thanh 1 gốc.',
    explanationEn: 'In counting, standalone position, dates, or ordinals (like 第一), 一 keeps its 1st tone.',
    concept: 'sandhi-yi',
  },
];

const allRawChoices: RawChoice[] = [...rawToneLegacy, ...extraChoices];

export const pinyinExercisesBySet: Record<PinyinSetMeta['id'], Exercise[]> = {
  tones: [],
  initials: [],
  finals: [],
  sandhi: [],
};

export const pinyinExercises: Exercise[] = allRawChoices.map((item) => {
  const ex: Exercise = {
    id: item.id,
    lessonId: 'pinyin',
    kind: 'choice',
    skill: 'pinyin',
    prompt: item.prompt,
    ...(item.zh ? {zh: item.zh} : {}),
    ...(item.pinyin ? {pinyin: item.pinyin} : {}),
    options: item.options.map((o) => ({id: o.id, text: o.text})),
    answer: item.answer,
    ...(item.legacy ? {} : {answerPolicy: 'option-id' as const}),
    explanation: item.explanation,
    concept: item.concept,
  };
  pinyinExercisesBySet[item.set].push(ex);
  return ex;
});

export const pinyinEnglish: Record<string, string> = Object.fromEntries([
  ...pinyinTones.flatMap((t): [string, string][] => [
    [t.title, t.titleEn],
    [t.note, t.noteEn],
    ...(t.listenLabel && t.listenLabelEn ? [[t.listenLabel, t.listenLabelEn] as [string, string]] : []),
  ]),
  ...[...pinyinInitials, ...pinyinFinals].flatMap((p): [string, string][] => [
    [p.group, p.groupEn],
    [p.vi, p.en],
    [p.tip, p.tipEn],
  ]),
  ...pinyinSandhiRules.flatMap((r): [string, string][] => [
    [r.title, r.titleEn],
    [r.summary, r.summaryEn],
    ...r.examples.map((ex): [string, string] => [ex.vi, ex.en]),
  ]),
  ...pinyinSets.flatMap((s): [string, string][] => [
    [s.title, s.titleEn],
    [s.description, s.descriptionEn],
  ]),
  ...allRawChoices.flatMap((q): [string, string][] => [
    [q.prompt, q.promptEn],
    [q.explanation, q.explanationEn],
    ...q.options.flatMap((o): [string, string][] => (o.textEn ? [[o.text, o.textEn]] : [])),
  ]),
]);
