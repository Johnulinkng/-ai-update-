export type Source = {title:string;url:string;date?:string};
export type NoteItem = {title:string;label?:string;body:string;meaning?:string;limit?:string;sources?:Source[]};
export type DailyRecord = {date:string;title:string;subtitle:string;tags:string[];summary:string[];sections:{id:string;title:string;kicker:string;items:NoteItem[]}[];glossary:{term:string;explanation:string}[]};
