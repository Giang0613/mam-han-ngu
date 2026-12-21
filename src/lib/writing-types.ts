export type WritingSource='hanzi-writer-data'|'animcjk-hans'|'animcjk-hant'|'glyphwiki-components'|'stroke-order'|'rime-stroke';
export type WritingForm='simplified'|'traditional';
export type WritingCharacter={character:string;forms:WritingForm[];readings:string[];strokes:number;levels:number[];wordIds:string[];dictionaryIds:string[];mode:'animation'|'sequence'|'unavailable';source?:WritingSource;sequence?:string};
export type WritingExample={id:string;hanzi:string;pinyin:string;meaning:string;language?:'en'|'vi'};
export type WritingDetail=WritingCharacter&{examples:WritingExample[]};
export type WritingIndex={results:WritingCharacter[];total:number;corpus:number;animated:number;sequenced:number;unavailable:number;page:number;hasMore:boolean};
