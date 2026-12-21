export const FLASHCARD_PAGE_SIZE=20;
export type FlashcardMode='sequential'|'random';
export type FlashcardSelection={level:string;topic?:string};
export type FlashcardWord={
 id:string;hanzi:string;pinyin:string;meaning:string;meaningEn?:string;aliases?:string[];
 level:number;topic:string;topicTitle:string;language:'vi'|'en';
 translationStatus:'provided'|'adapted'|'draft';meaningStatus?:'dictionary'|'provided'|'draft';
};
export type FlashcardCatalog={
 total:number;
 levels:{level:number;count:number;preview:string[]}[];
 topics:{id:string;title:string;count:number;preview:string[]}[];
};
export type FlashcardDeck={cards:FlashcardWord[];total:number;offset:number;hasMore:boolean};
